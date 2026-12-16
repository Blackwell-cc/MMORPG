import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Hunt} from './room.mjs'
import {range,ground,period,launch,muzzle,skeleton} from './motion.mjs'
import {MonsterBrain} from '../../packages/server/src/rooms/monsters.ts'
import {PLAYER} from '@upclass/shared/data/player.ts'
import {isBlocked} from '@upclass/shared/rules/collision.ts'
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,a+' versus '+b)
const lock=(s,id='bun-1@1')=>s.input({op:'lock',id})
const dir=(s,x,y)=>s.input({op:'dir',x,y})
test('same server brains and homes, six species, aggro on damage only',()=>{
 const s=new Hunt()
 assert.equal(s.mobs.size,24)
 assert.equal(new Set(s.snapshot().targets.map(t=>t.kind)).size,6)
 for(const m of s.mobs.values())assert.ok(m instanceof MonsterBrain)
 s.advance(5000);assert.ok([...s.mobs.values()].every(m=>!m.targetSession))
})
test('no aim at empty ground, client hit or stale lock, no cast outside range',()=>{
 const s=new Hunt()
 for(const msg of [{op:'fire',x:3456,y:2100},{op:'hit',damage:999},{op:'lock',x:0,y:0},{op:'lock',id:'bun-1@0'}])s.input(msg)
 s.advance(500);assert.equal(s.lock,null)
 lock(s,'slime-4@1');assert.equal(s.snapshot().reason,'far')
 s.advance(1000);assert.equal(s.fired,0);assert.equal(s.hits,0)
})
test('range rechecked at release and automatically resumed on return',()=>{
 const s=new Hunt()
 lock(s);s.advance(200)
 s.hero.x+=125;s.advance(540)
 assert.equal(s.fired,0);assert.equal(s.snapshot().reason,'far')
 s.hero.x-=125;s.advance(1000);assert.equal(s.fired,1)
})
for(const hz of [30,60,144])test('exactly 20% higher basic frequency at '+hz+' Hz',()=>{
 const s=new Hunt(),times=[]
 lock(s)
 for(let i=0;i<7*hz;i++){
   const before=s.fired;s.advance(1000/hz)
   if(s.fired>before)times.push(s.last.at)
 }
 assert.equal(times.length,7)
 close(times[0],500/1.2)
 for(let i=1;i<times.length;i++)close(times[i]-times[i-1],1250/1.2)
})
for(const x of [-1,1])test('cast and step together / walking direction '+x,()=>{
 const s=new Hunt()
 lock(s);dir(s,x,0)
 const start={...s.hero};s.advance(launch-.5)
 assert.equal(s.fired,0)
 const leg=skeleton(s).near.ankle.x
 s.advance(.5)
 close(ground(s.hero,start),launch/1000*PLAYER.walkSpeed*PLAYER.attackMoveFactor)
 assert.equal(s.hero.side,-1);assert.ok(s.moving)
 assert.equal(s.fired,1);close(ground(s.last,muzzle(s)),0)
 s.advance(90);assert.notEqual(skeleton(s).near.ankle.x,leg)
 assert.ok(!isBlocked(s.collision,s.hero.x,s.hero.y,PLAYER.bodyRadius))
})
test('right click movement while locked keeps shooting',()=>{
 const s=new Hunt();lock(s)
 s.input({op:'walkTo',x:3680,y:2210})
 s.advance(800);assert.ok(s.moving);assert.equal(s.fired,1)
 s.advance(1200);assert.equal(s.fired,2);assert.equal(s.goal,null)
})
test('released bolt follows its target, never retargets or deals damage twice',()=>{
 const s=new Hunt()
 lock(s);s.advance(launch)
 const original=s.shots[0],b={...original}
 const m=s.living(b.target),other=s.mobs.get('puffcap-1')
 const before=m.state.shield,spare=other.state.shield
 lock(s,'puffcap-1@1')
 m.state.y-=90;other.state.x=b.x;other.state.y=b.y+30
 s.advance(520)
 assert.equal(s.hits,1);assert.ok(m.state.shield<before);assert.equal(other.state.shield,spare)
 s.hit(m,b);assert.equal(s.hits,1)
})
test('no hit after target disappears and its respawn has a new identity',()=>{
 const s=new Hunt();lock(s);s.advance(launch)
 const m=s.living(s.lock);m.die(s.time)
 s.advance(8500);assert.equal(s.hits,0);assert.equal(s.lock,null)
 assert.equal(m.spawnSeq,2);assert.equal(s.living('bun-1@1'),undefined)
})
test('retreat, dash, cancel and gear changes cannot duplicate a shot',()=>{
 for(const op of ['unlock','dash','gear']){
   const s=new Hunt();lock(s);s.advance(launch-10)
   s.input({op,slot:'right-hand',value:'none'});s.advance(250)
   assert.equal(s.fired,0)
 }
 const s=new Hunt();lock(s);s.advance(launch)
 s.input({op:'gear',slot:'right-hand',value:'blade'})
 s.advance(2400);assert.equal(s.hits,1);assert.equal(s.fired,1);assert.equal(s.lock,null)
})
test('server chase, warning, strike, shield break, death, release and respawn',()=>{
 const s=new Hunt(),mob=s.mobs.get('bun-1'),seen=new Set()
 lock(s)
 for(let n=0;n<760;n++){s.advance(1000/60);seen.add(mob.state.mode)}
 for(const mode of ['chase','windup','stunned','dead'])assert.ok(seen.has(mode),mode)
 assert.ok(s.hero.hp<100);assert.equal(s.kills,1);assert.equal(s.lock,null)
 const n=s.fired;s.advance(8000);assert.equal(s.fired,n);assert.equal(mob.state.hp,mob.def.maxHp)
})
test('dash dodges real attack and turns off after its window',()=>{
 const s=new Hunt();lock(s)
 for(let i=0;i<800&&!s.mobs.get('bun-1').attack;i++)s.advance(10)
 const hit=s.mobs.get('bun-1').attack
 assert.ok(hit)
 s.advance(hit.resolvesAt-s.time-20)
 s.input({op:'dash'});s.advance(30)
 assert.equal(s.hero.hp,100)
})
test('one session never changes another, reset restores the field',()=>{
 const s=new Hunt(),other=new Hunt()
 s.input({op:'nearest'});s.advance(period*3)
 assert.ok(s.hits>0);assert.equal(other.hits,0)
 s.input({op:'reset'});assert.equal(s.lock,null);assert.equal(s.shots.length,0)
 assert.equal(s.hits,0);assert.equal(s.hero.hp,100);assert.equal(s.revision,2)
 assert.equal(range,500)
})

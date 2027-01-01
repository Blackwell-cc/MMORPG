import test from 'node:test'
import assert from 'node:assert/strict'
import {emptyCollisionWorld} from '@upclass/shared/rules/collision.ts'
import {Thunder,tick,roll,contact,request} from './stone-server.mjs'
import {key,kit,interval} from './stone-kit.mjs'
function setup(count=1){
 const hits=[],mobs=new Map()
 for(let i=0;i<count;i++){
  const id='mob'+i
  mobs.set(id,{id,alive:true,spawnSeq:1,def:{bodyRadius:12},state:{x:320+i*38,y:300,hp:10000,shield:0},
   shieldedFrom:()=>false,root(until){this.rootUntil=until}})
 }
 let seq=0
 const room={monsterBrains:mobs,now:1000,cfg:{collision:emptyCollisionWorld(1200,900)},
  newActionId:()=>String(++seq),hitMonster(rt,m,h){
   m.state.hp-=h.baseDamage;hits.push([m.id,h.actionId,h.baseDamage])
  }}
 const p={x:200,y:300,hp:200,maxHp:200},t=new Thunder(room,{state:p})
 t.matk=100
 const cast=(i,x=320)=>t.release({i,id:t.id(),aim:{x,y:300},side:1})
 return {p,room,t,hits,cast,m:mobs.get('mob0')}
}
test('Five active slots follow the max ranks and resource costs of G5.206',()=>{
 assert.deepEqual(kit.map(k=>[k.rank,k.cost,k.cd]),[[10,16,1200],[10,22,2500],[5,25,5000],[5,35,25000],[5,65,30000]])
})
test('Pierce six, prime with basic, root 1.5s and break once. Marks are scoped to a spawn.',()=>{
 const {room,t,hits,cast,m}=setup(7)
 cast(0);assert.equal(hits.length,6);assert.ok(hits.every(h=>h[2]===250))
 assert.equal(t.marks.get(key(m)).count,2)
 t.normal(m,{actionId:'a'});cast(1)
 assert.equal(m.rootUntil,2500);assert.equal(t.weak(m),true)
 assert.equal(t.marks.get(key(m)).count,0)
 assert.deepEqual(hits.filter(h=>h[0]===m.id).map(h=>h[2]),[250,320,150])
 m.spawnSeq++;assert.equal(t.weak(m),false)
 m.spawnSeq--;room.now+=5000;assert.equal(t.weak(m),false)
})
test('Chain on third confirmed attack, three unique secondary targets',()=>{
 const {t,hits,m}=setup(6)
 for(const id of ['a','a','b'])t.normal(m,{actionId:id})
 assert.equal(t.pending.length,0)
 t.normal(m,{actionId:'c'});t.chain(t.pending[0])
 assert.equal(t.charge,0);assert.equal(hits.length,3)
 assert.ok(hits.every(h=>h[0]!==m.id&&h[2]===100))
 assert.equal(new Set(hits.map(h=>h[0])).size,3)
})
test('Weakness applies the spell multiplier and crit bonuses only for this player and spawn',()=>{
 const {p,room,m}=setup()
 Object.assign(p,{mageTrial:true,level:10,facing:0,gear:new Map()})
 const rt={state:p,sessionId:'self',actionEndsAt:0,death:{},growth:{mp:132,jobId:'mage',
  record:{statsAdded:{},skillsLearned:{}},gearBonus:{matk:0,atk:0,def:0,maxHp:0},markDirty(){}}}
 const client={sessionId:'self',send(){}}
 Object.assign(room,{runtimes:new Map([['self',rt]]),clients:{getById:()=>client},isGettingUp:()=>false,
  exits:{isFrozen:()=>false},arrival:{loading:()=>false},pinched:()=>false,syncDuel:()=>false})
 p.hp=0;tick(room,rt);p.hp=200
 const h={move:{moveId:'mage.basic'}}
 for(let i=0;i<3;i++)contact(rt,m,{...h,actionId:String(i)})
 const stats=actor=>roll(actor,m,h,v=>v,{attackFactor:1,criticalChance:.1,criticalMultiplier:1.5})
 const before=stats(rt)
 request(room,client,{i:1,x:320,y:300})
 assert.equal(rt.growth.mp,110)
 room.now+=500;tick(room,rt)
 const after=stats(rt)
 assert.equal(after.attackFactor,1.15);assert.ok(Math.abs(after.criticalChance-.3)<1e-6)
 assert.equal(after.criticalMultiplier,1.75)
 assert.deepEqual(stats({}),before)
 room.now+=5000;assert.deepEqual(stats(rt),before)
})
test('Lightning step cannot cross solid terrain, trail and arrival hit once each',()=>{
 const {t,hits,room,p}=setup()
 t.world.rects.push({x0:420,x1:450,y0:200,y1:400})
 t.eligible=()=>true
 Object.assign(t.rt,{actionEndsAt:room.now+300,growth:{mp:100,markDirty(){}},death:{}})
 t.request({i:2,x:640,y:300})
 assert.ok(p.x<420&&p.x>360);assert.equal(t.cast,null);assert.equal(t.queue,null)
 assert.deepEqual(t.fx.map(e=>[e.kind,e.at]),[['path',1000],['arrival',1000]])
 t.request({i:2,x:200,y:300})
 assert.equal(t.rt.growth.mp,75)
 assert.deepEqual(hits.map(h=>h[2]),[120,180])
})
test('Instant step damages monsters in transit outside the arrival radius, excludes bystanders',()=>{
 const {t,p,hits,m}=setup(2)
 t.eligible=()=>true
 Object.assign(t.rt,{growth:{mp:100,markDirty(){}},death:{}})
 t.mobs.get('mob1').state.y+=110
 t.request({i:2,x:720,y:300})
 assert.equal(p.x,620)
 assert.deepEqual(hits.map(h=>[h[0],h[2]]),[[m.id,120]])
})
test('Lightning step follows each skill rank diagonally and respects close aim',()=>{
 for(const [index,d] of [260,300,340,380,420].entries()){
  const {t,p,room}=setup(0)
  t.eligible=()=>true;t.stepLevel=index+1
  Object.assign(t.rt,{growth:{mp:100,markDirty(){}},death:{}})
  t.request({i:2,x:1400,y:1200})
  assert.ok(Math.abs(p.x-200-d*.8)<.001&&Math.abs(p.y-300-d*.6)<.001)
  assert.equal(t.ready[2],room.now+5000)
  room.now+=5000
  const x=p.x-40,y=p.y-80
  t.request({i:2,x,y})
  assert.equal(p.x,x);assert.equal(p.y,y)
 }
})
test('Max step hits distant mobs and follows facing without a pointer, ignoring nearby lock',()=>{
 const {t,p,hits}=setup(3)
 t.eligible=()=>true;p.facing=0
 t.mobs.get('mob1').state.x=470;t.mobs.get('mob2').state.x=775
 Object.assign(t.rt,{growth:{mp:100,markDirty(){}},death:{}})
 t.request({i:2})
 assert.equal(p.x,620)
 assert.deepEqual(hits.map(h=>[h[0],h[2]]),[['mob0',120],['mob1',120],['mob1',180]])
})
test('A cursor at the feet cannot accidentally trigger a full-length warp',()=>{
 const {t,p}=setup(0)
 t.eligible=()=>true;p.facing=0
 Object.assign(t.rt,{growth:{mp:100,markDirty(){}},death:{}})
 t.request({i:2,x:200,y:300})
 assert.equal(p.x,200);assert.equal(t.ready[2],0);assert.equal(t.rt.growth.mp,100)
 t.request({i:2,x:212,y:300})
 assert.equal(p.x,212)
})
test('Counter is once per hostile action even when shield absorbs all damage',()=>{
 const {t,m,cast,room}=setup()
 cast(3);assert.equal(t.armor.hp,40)
 assert.deepEqual(t.defend(25),{amount:0,absorbed:25})
 t.hurt(m,'a',25);t.hurt(m,'a',25)
 assert.equal(t.pending.length,1)
 assert.deepEqual(t.defend(19),{amount:4,absorbed:15})
 room.now+=12000;t.hurt(m,'b',9);assert.equal(t.pending.length,1)
})
test('Core only below 30%, shields 20%, reduces 5s, cooldown 40s, no revival',()=>{
 const {p,t,room}=setup()
 p.hp=60;t.protect();assert.equal(t.core.hp,0)
 p.hp=59;t.protect();assert.equal(t.core.hp,40)
 assert.deepEqual(t.defend(100),{amount:40,absorbed:40})
 room.now+=5000;t.protect();assert.deepEqual(t.defend(100),{amount:100,absorbed:0})
 room.now+=35000;p.hp=0;t.protect();assert.equal(t.core.hp,0)
 p.hp=59;t.protect();assert.equal(t.core.hp,40)
})
test('Judgment keeps its target and cast clock when the caster walks through the volley',()=>{
 const {t,room,p}=setup(0)
 t.eligible=()=>true
 Object.assign(t.rt,{growth:{mp:100,markDirty(){}},death:{}})
 t.request({i:4,x:460,y:300})
 p.y+=50;room.now+=470;t.release(t.cast)
 assert.equal(t.ult.start,1000)
 for(let i=0;i<6;i++){
  p.y+=20;t.judgment();room.now+=interval
 }
 assert.equal(t.fx.length,6)
 assert.ok(t.fx.every(e=>e.x===460&&e.y===300))
})
test('Judgment resolves five bolts, one stone finisher, and +250 only to weakened primary',()=>{
 const {t,m,hits,cast,room}=setup(2)
 t.marks.set(key(m),{weak:6000,count:0})
 cast(4)
 for(let i=0;i<6;i++){t.judgment();t.judgment();room.now+=interval}
 const phases=id=>hits.filter(h=>h[0]===id).map(h=>h[2])
 assert.deepEqual(phases('mob0'),[100,100,100,100,100,600,150])
 assert.deepEqual(phases('mob1'),[100,100,100,100,100,350,150])
 t.reset();assert.equal(t.marks.size,0);assert.equal(t.ult,null)
})

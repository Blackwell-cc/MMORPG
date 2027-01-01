import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Hunt} from './room.mjs'
import {styles,ground} from './motion.mjs'

function start(style){
 const g=new Hunt()
 g.input({op:'style',value:style})
 g.input({op:'nearest'})
 assert.ok(g.lock);assert.equal(g.reason(g.living(g.lock)),'')
 return g
}
for(const [style,{release,period}] of Object.entries(styles)){
 test(style+' moving backwards does not unlock, damage only on arrival',()=>{
   const g=start(style),key=g.lock,mob=g.living(key)
   const hp=mob.state.hp,total=hp+mob.state.shield,origin={...g.hero}
   const side=Math.sign(mob.state.x-g.hero.x)
   g.input({op:'dir',x:-side,y:0})
   g.advance(release-1)
   assert.equal(g.fired,0);assert.equal(g.hero.side,side)
   assert.ok(g.moving&&g.walked<0&&ground(g.hero,origin)>30)
   g.input({op:'hit',damage:9999})
   g.advance(1)
   assert.equal(g.fired,1);assert.equal(g.lock,key)
   const shot=g.shots[0]
   assert.equal(shot.at,release)
   g.input({op:'dir',x:0,y:1})
   g.advance(shot.travel-1)
   assert.equal(g.hits,0);assert.equal(mob.state.hp,hp)
   g.advance(1)
   assert.equal(g.hits,1);assert.ok(shot.hit)
   assert.ok(mob.state.hp+mob.state.shield<total)
   g.resolve(shot);assert.equal(g.hits,1)
 })
 test(style+' cancel before release, class swap, wrong equipment and reset',()=>{
   const g=start(style),other=style==='fire'?'stone':'fire'
   g.advance(release-10);g.input({op:'unlock'});g.advance(100)
   assert.equal(g.fired,0)
   g.input({op:'style',value:other})
   assert.equal(g.style,other);assert.equal(g.kit.main,other)
   g.input({op:'gear',slot:'main',value:style})
   g.input({op:'nearest'});g.advance(period);assert.equal(g.fired,0)
   g.input({op:'outfit'});g.input({op:'nearest'});g.advance(styles[other].release)
   assert.equal(g.fired,1);g.input({op:'reset'})
   assert.equal(g.shots.length,0);assert.equal(g.style,other)
 })
 test(style+' walk-to, dash, reach and stale locks',()=>{
   const g=start(style),key=g.lock,m=g.living(key),h=g.hero
   g.input({op:'walkTo',x:h.x+95,y:h.y})
   g.advance(100);assert.ok(g.moving);assert.equal(g.lock,key)
   g.input({op:'dash'});assert.ok(!g.cast&&g.dash);assert.equal(g.lock,key)
   g.input({op:'unlock'});g.advance(1000);assert.equal(g.fired,0)
   g.input({op:'lock',id:key+'9'});assert.equal(g.lock,null)
   Object.assign(h,{x:m.state.x+600,y:m.state.y})
   assert.equal(g.reason(m),'far')
 })
 test(style+' sustained lock, pursuit and kill',()=>{
   const g=start(style),key=g.lock,m=g.living(key),distance=ground(m.state,g.hero)
   g.advance(period*3)
   assert.ok(g.hits>=2);assert.ok(ground(m.state,g.hero)<distance)
   for(let j=0;j<140&&!g.kills;j++)g.advance(100)
   assert.ok(g.kills>0);assert.equal(g.lock,null)
   assert.equal(g.living(key),undefined)
 })
}

function lane(points,profile=true){
 const g=new Hunt(profile)
 const list=[...g.mobs.values()].slice(0,points.length)
 g.mobs=new Map(list.map((m,i)=>{
  m.update=()=>{}
  Object.assign(m.state,{x:g.hero.x+points[i][0],y:g.hero.y+points[i][1]})
  return [m.id,m]
 }))
 g.collision={width:7680,height:4320,circles:[],rects:[]}
 return g
}
function fire(g){g.input({op:'wing',x:g.hero.x+500,y:g.hero.y,power:9999,rank:500})}
test('Phoenix sweeps each target in order once, capped at seven, while walking',()=>{
 const g=lane([[330,0],[95,0],[155,55],[191,-91],[276,99],[375,0],[421,50],[513,0],[520,200]])
 fire(g);g.input({op:'dir',x:0,y:1})
 g.advance(379);assert.equal(g.hits,0);assert.ok(g.moving)
 g.input({op:'dir',x:0,y:0});g.advance(111)
 assert.equal(g.hits,1);assert.equal(g.wing.wave.power,101)
 g.advance(550)
 assert.equal(g.wing.lastCount,7)
 assert.equal(g.wing.burns.size,7)
 assert.equal(g.mobs.get('slime-8').state.hp,120)
 assert.equal(g.mobs.get('slime-9').state.hp,120)
})
test('Phoenix rank, MP, cooldown, burn ticks, equipment and cancellation',()=>{
 const g=lane([[155,0]])
 for(let i=0;i<12;i++)g.input({op:'rank',by:-1})
 assert.equal(g.wing.percent,160);fire(g);assert.equal(g.wing.mp,162)
 g.advance(650);assert.equal(g.hits,1);assert.equal(g.wing.wave.power,58)
 g.advance(849);fire(g);assert.equal(g.fired,1);assert.equal(g.cast,null)
 g.advance(650);assert.equal(g.hits,4);assert.equal(g.wing.burns.size,0)
 fire(g);g.input({op:'dash'});g.advance(600);assert.equal(g.fired,1)
 g.input({op:'reset'});g.input({op:'gear',slot:'off',value:'stone'});fire(g);assert.ok(!g.cast)
 g.input({op:'outfit'});g.wing.mp=17;fire(g);assert.ok(!g.cast)
 g.wing.mp=18;fire(g);assert.ok(g.cast);assert.equal(g.wing.mp,0)
})
test('Phoenix stops at solid terrain, never strikes behind, outside or past range',()=>{
 const g=lane([[-50,0],[115,0],[180,165],[270,0],[700,0]])
 g.collision.rects.push({x0:g.hero.x+210,x1:g.hero.x+230,y0:g.hero.y-90,y1:g.hero.y+90})
 fire(g);g.advance(740)
 assert.equal(g.wing.lastCount,1)
 assert.ok(g.wing.wave.length<=210)
 const k=lane([[700,0],[650,0],[100,145],[-20,0]])
 fire(k);k.advance(1200);assert.equal(k.hits,0)
})
test('Phoenix skips stale spawn and reset clears residual damage',()=>{
 const g=lane([[135,0]])
 fire(g);g.advance(680);assert.equal(g.hits,1)
 const m=g.mobs.get('slime-1');m.spawnSeq++
 g.advance(950);assert.equal(g.hits,1)
 g.input({op:'reset'});assert.equal(g.wing.burns.size,0);assert.equal(g.wing.wave,null)
})
function ice(g,x=310){g.input({op:'ice',x:g.hero.x+x,y:g.hero.y,power:50000})}
test('Fang hits on three separate beats, slows once, restores speed and excludes outsiders',()=>{
 const g=lane([[310,0],[300,100],[520,0]],'frostfire')
 const m=g.mobs.get('slime-1'),speed=m.def.chaseSpeed
 ice(g);assert.equal(g.wing.mp,160);assert.equal(g.wing.iceReady,2000)
 g.advance(379);assert.equal(g.hits,0)
 g.advance(2);assert.equal(g.hits,2);assert.equal(g.wing.zone.power,38)
 assert.equal(m.def.chaseSpeed,speed*.6)
 g.advance(390);assert.equal(g.hits,4)
 g.advance(390);assert.equal(g.hits,6);assert.equal(g.wing.zone.beat,3)
 ice(g);assert.equal(g.cast,null);assert.equal(m.def.chaseSpeed,speed*.6)
 g.advance(3050);assert.equal(g.hits,6);assert.equal(m.def.chaseSpeed,speed)
})
for(const [first,second] of [[fire,ice],[ice,fire]])test('Frostfire '+first.name+' first, shared splash and single stack',()=>{
 const g=lane([[310,0],[300,58],[300,180]],'frostfire')
 for(const m of g.mobs.values())m.state.hp=m.state.maxHp=1000
 first(g);second(g);g.advance(3300)
 assert.equal(g.fired,2);assert.equal(g.wing.stacks,1)
 const [batch]=g.wing.reacted.values()
 assert.equal(batch.power,29);assert.equal(batch.hits.size,3)
 assert.equal(g.hits,6+2+3+6) // three ice beats, direct fire, splash, three burn ticks
 g.input({op:'reset'});assert.equal(g.wing.stacks,0);assert.equal(g.wing.chill.size,0)
})
test('Fang checks terrain, mana, cancellation and independent rank',()=>{
 const g=lane([[300,0]],'frostfire')
 ice(g,660);assert.ok(!g.cast)
 g.collision.rects.push({x0:g.hero.x+210,x1:g.hero.x+230,y0:g.hero.y-90,y1:g.hero.y+90})
 ice(g);assert.ok(!g.cast);g.collision.rects.length=0
 for(let i=0;i<12;i++)g.input({op:'rank',skill:'ice',by:-1})
 assert.equal(g.wing.icePercent,60);assert.equal(g.wing.rank,10)
 g.wing.mp=19;ice(g);assert.ok(!g.cast)
 g.wing.mp=180;ice(g);fire(g);g.input({op:'dash'});g.advance(1500)
 assert.equal(g.fired,0);assert.equal(g.wing.zone,null)
})
test('Reaction caps at five stacks and boosts subsequent casts, expired chill cannot trigger',()=>{
 const g=lane([[310,0]],'frostfire')
 const m=g.mobs.get('slime-1')
 m.state.hp=m.state.maxHp=5000
 ice(g);g.advance(4300);fire(g);g.advance(2600)
 assert.equal(g.wing.stacks,0)
 for(let i=0;i<6;i++){
  g.wing.mp=180;ice(g);fire(g);g.advance(3300)
  assert.equal(g.wing.stacks,Math.min(i+1,5))
 }
 ice(g);assert.equal(g.cast.power,Math.round(36*1.05*1.1))
})

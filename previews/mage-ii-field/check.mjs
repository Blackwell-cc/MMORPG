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

import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Hunt} from './room.mjs'
import {styles,ground} from './motion.mjs'

function engaged(style){
 const g=new Hunt()
 g.input({op:'style',value:style});g.input({op:'nearest'})
 for(let i=0;i<500&&!g.cast;i++)g.advance(10)
 assert.ok(g.cast);assert.ok(ground(g.hero,g.living(g.lock).state)<=styles[style].range)
 return g
}
for(const style of ['wolf','lion']){
 const other=style==='wolf'?'lion':'wolf'
 const {beats,frames}=styles[style]
 test(style+' — three server beats, one hit per beat and a fixed finisher decal',()=>{
   const g=engaged(style),start=g.cast.start
   g.input({op:'gear',slot:'body',value:other})
   for(const [i,beat] of beats.entries()){
     g.advance(start+beat-g.time-1)
     g.input({op:'lock',id:g.lock})
     g.input({op:'hit',damage:9999})
     assert.equal(g.hits,i)
     g.advance(1)
     assert.equal(g.hits,i+1)
     assert.equal(g.cast.landed[frames[i]],true)
     assert.equal(g.scars.length,Number(i===2))
   }
   const x=g.hero.x
   g.input({op:'dir',x:1,y:0});g.advance(130)
   assert.notEqual(g.hero.x,x);assert.equal(g.scars[0].x,x)
   g.advance(600);assert.equal(g.scars.length,0)
 })
 test(style+' — interruption cancels pending cuts',()=>{
   for(const op of [{op:'gear',slot:'main',value:other},{op:'gear',slot:'off',value:other},
     {op:'dir',x:1,y:0},{op:'style',value:other},{op:'dash'},{op:'clear'}]){
     const g=engaged(style)
     g.advance(beats[0]+10);g.input(op);g.advance(2200)
     assert.ok(!g.cast&&!g.lock);assert.equal(g.hits,1);assert.equal(g.scars.length,0)
   }
 })
 test(style+' — out-of-range and stale targets do not take another hit',()=>{
   const g=engaged(style),target=g.lock,m=g.living(target)
   g.advance(beats[0]+10)
   m.state.x-=300;g.advance(beats[1]-beats[0])
   assert.equal(g.hits,1);assert.equal(g.cast.landed[frames[1]],undefined)
   m.spawnSeq++;g.advance(2200);g.input({op:'lock',id:target})
   assert.equal(g.hits,1);assert.ok(!g.lock)
 })
 test(style+' — reachable meadow species, kills, counter-attacks and respawn',()=>{
   const actors=new Hunt().mobs,types=new Set()
   assert.equal(actors.size,24)
   let returned=false
   for(const m of actors.values()){
     const g=new Hunt()
     if(ground(g.hero,m.state)>1100)continue
     types.add(m.def.typeId)
     g.input({op:'style',value:style});g.input({op:'lock',id:m.id+'@1'})
     for(let i=0;i<200&&!g.kills;i++)g.advance(100)
     assert.equal(g.kills,1,m.id);assert.equal(g.lock,null)
     if(g.hero.hp<100)returned=true
     const hits=g.hits;g.advance(m.def.respawnMs+200)
     assert.equal(g.hits,hits);assert.ok(g.mobs.get(m.id).alive)
   }
   assert.ok(returned);assert.equal(types.size,6)
 })
}

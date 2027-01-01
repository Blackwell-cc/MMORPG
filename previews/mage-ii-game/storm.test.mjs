import test from 'node:test'
import assert from 'node:assert/strict'
import {gather,vortexStep} from './storm.mjs'
import {emptyCollisionWorld} from '@upclass/shared/rules/collision.ts'
function room(positions){
 const g={hero:{x:200,y:300},mobs:new Map(),time:0,collision:emptyCollisionWorld(1000,900)}
 for(const [i,[x,y=300]] of positions.entries()){
  const id='mob'+i
  g.mobs.set(id,{id,alive:true,spawnSeq:1,state:{x,y},def:{bodyRadius:10},shieldedFrom:()=>false})
 }
 const z=gather(g,{id:'cast',point:{x:500,y:300},power:44})
 const events=[]
 function run(ms){
  while(g.time<ms){
   g.time+=50
   vortexStep(g,z,50,(m,id,power)=>{events.push([m.id,id,power]);return true})
  }
 }
 return {g,z,run,events}
}
test('Pull nearest eight, damaging them exactly four separate times',()=>{
 const {g,z,run,events}=room([700,680,660,390,400,410,420,430,440,900].map(x=>[x]))
 run(250);assert.equal(events.length,0)
 assert.equal(g.mobs.get('mob0').state.x,700)
 assert.equal(g.mobs.get('mob1').state.x,600)
 run(300);assert.equal(z.hits,8)
 run(2300);assert.equal(z.hits,32)
 assert.equal(new Set(events.map(([id,cast])=>id+cast)).size,32)
 assert.ok(events.every(([,,power])=>power===44))
 assert.equal(g.mobs.get('mob1').state.x,532)
})
test('Boss takes hits without displacement, no pulls through walls or on dead targets',()=>{
 const {g,z,run}=room([[620],[350],[610]])
 g.collision.rects.push({x0:400,x1:425,y0:200,y1:500})
 g.mobs.get('mob0').def.boss=true
 g.mobs.get('mob2').alive=false
 run(2000)
 assert.deepEqual([...g.mobs.values()].map(m=>m.state.x),[620,350,610])
 assert.equal(z.hits,4)
})
test('Leaving the storm ends damage and new arrivals can take the next pulse',()=>{
 const {g,run,events}=room([[660],[850]])
 run(400);g.mobs.get('mob0').state.x=810;g.mobs.get('mob1').state.x=650
 run(2300)
 assert.deepEqual(events.map(e=>e[0]),['mob0','mob1','mob1','mob1'])
})

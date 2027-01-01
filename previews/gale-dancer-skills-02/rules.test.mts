import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as sw from './rules.mjs'
await import('./hooks.mts')
const {BaseFieldRoom}=await import('../../packages/server/src/rooms/FieldRoom.ts')

test('tree caps, locked nodes, base and class 2 budget',()=>{
 assert.equal(sw.sum(sw.preset),27)
 assert.ok(sw.allowed(sw.firstPreset,sw.preset))
 assert.ok(!sw.allowed(sw.firstPreset,sw.preset.with(1,2)))
 assert.ok(!sw.allowed(sw.firstPreset.with(8,4),sw.preset))
 assert.ok(!sw.allowed(sw.firstPreset,sw.preset.with(0,10)))
 assert.ok(!sw.allowed(sw.firstPreset,[3,3,5,3,0,0,0,1]))
 assert.ok(!sw.allowed(sw.firstPreset,sw.preset.with(5,-1)))
 assert.ok(sw.allowed(sw.firstPreset,sw.empty()))
})
test('shadow and cage beats, thread limits, clipping and swept area',()=>{
 assert.deepEqual(sw.hitPlan(1,10,true),[[300,280],[610,110]])
 assert.deepEqual(sw.hitPlan(7,5,true),[[240,200],[800,620],[950,180]])
 const t={count:new Map(),next:new Map()}
 for(let i=0;i<8;i++)assert.ok(sw.canThread(t,i,0,false))
 assert.ok(!sw.canThread(t,8,10,false))
 assert.ok(!sw.canThread(t,0,610,false))
 assert.ok(sw.canThread(t,0,700,false))
 assert.ok(!sw.canThread(t,0,1600,false))
 assert.ok(sw.canThread(t,0,2000,true))
 const start={x:0,y:0}
 const end=sw.dash(start,{x:0,y:1},0,q=>q.y>90)
 assert.deepEqual(end,{x:90*Math.cos(Math.PI/2),y:90})
 assert.ok(Math.abs(sw.lineDistance({x:20,y:40},start,end)-20)<1e-8)
 const poly=sw.triangle(start,0)
 assert.ok(sw.inside(start,poly,0))
 assert.ok(!sw.inside({x:280,y:0},poly,10))
})
function setup(){
 const room=Object.create(BaseFieldRoom.prototype),events=[]
 room.now=100;room.isHittablePlayer=()=>true
 room.galeSend=(_,msg)=>events.push(msg)
 const g={b:sw.preset,wings:0,recent:[],cd:Array(8).fill(0),buff:0,fast:0,
   shadow:{x:0,y:0,until:4100},jobs:[]}
 const rt={state:{x:150,y:0},gale:g,growth:{mp:30,maxMp:100,markDirty(){}}}
 return {room,rt,g,events}
}
test('mask only on a monster miss at the decoy and 4 second lockout',()=>{
 const {room,rt,g,events}=setup()
 room.galeMask(rt,q=>q.x<=155)
 room.galeMask(rt,q=>q.x>80)
 assert.equal(events.length,0)
 room.galeMask(rt,q=>q.x<80)
 assert.equal(g.crit,3100)
 assert.equal(g.cd[5],4100)
 room.galeMask(rt,q=>q.x<80)
 assert.equal(events.length,1)
 room.now=4200;room.galeMask(rt,()=>true)
 assert.equal(events.length,1)
})
test('alternating contacts, empowered lock, haste uses the higher value',()=>{
 const {room,rt,g,events}=setup()
 const m={state:{x:10,y:0},id:'slime'}
 const move={actionId:'s',gale:{i:1}}
 room.galeHit(rt,move,m);room.galeHit(rt,move,m)
 assert.equal(g.wings,1)
 room.now=1100
 room.galeHit(rt,{actionId:'d',gale:{i:0}},m)
 assert.equal(g.wings,3);assert.equal(g.fast,4100)
 assert.equal(rt.growth.mp,34);assert.equal(g.cd[6],4100)
 assert.equal(events.at(-1).restored,4)
 g.wings=0
 room.galeHit(rt,{actionId:'e',gale:{i:1,empowered:true}},m)
 assert.equal(g.wings,0)
 rt.state.stepUntil=5000;rt.state.stepRank=5;g.buff=13000;g.buffRank=5
 assert.equal(room.galeSpeed(rt),1.25)
 assert.equal(room.galeSpeed(rt,true),1.20)
 room.now=14000;assert.equal(room.galeSpeed(rt),1)
})

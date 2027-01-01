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
 assert.deepEqual(sw.hitPlan(7,5,true),[[960,200],[1520,620],[1670,180]])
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

function arena(){
 const {room,rt,g,events}=setup()
 const m={alive:true,id:'slime',state:{x:-200,y:0},def:{bodyRadius:12},shieldedFrom:()=>false}
 room.cfg={collision:{circles:[],rects:[]}}
 room.duels=new Map();room.exits={isFrozen:()=>false}
 room.targets=()=>new Map([[m.id,m]])
 const hits=[]
 room.galeStrike=(_,monster,action,damage)=>hits.push([monster.id,damage])
 const step=t=>{room.now=t;return room.galeStep(rt,false)}
 return {rt,g,events,m,hits,step}
}
test('a late arrival wakes the shadow, dodge, re-entry, cap and expiry',()=>{
 const {g,events,m,hits,step}=arena()
 Object.assign(g.shadow,{action:{i:1,rank:10,start:{x:0,y:0}},next:1000,slashes:0})
 step(1000);assert.equal(events.length,0)
 m.state.x=-80;step(1100);assert.equal(events[0].guard.side,-1)
 m.state.x=-170;step(1250);assert.equal(hits.length,0)
 m.state.x=70;step(1999);assert.equal(events.length,1)
 step(2000);assert.equal(events[1].guard.side,1)
 step(2150);assert.deepEqual(hits,[['slime',100]])
 step(2900);step(3050);step(3800);step(4000)
 assert.equal(hits.length,2)
 step(4100);assert.equal(g.shadow,null)
})
test('pulse grants full 12s only after 2s, cancels on death',()=>{
 const {g,rt,events,step}=arena()
 g.casting={i:3,rank:3,until:100+sw.PULSE}
 assert.equal(step(2099),true);assert.equal(g.buff,0)
 step(2100);assert.equal(g.buff,14100);assert.equal(events.at(-1).released,3)
 g.casting={i:3,rank:5,until:4200}
 rt.state.hp=0;step(2700);rt.state.hp=100;step(4300)
 assert.equal(g.buff,0);assert.equal(g.casting,null)
})
test('thread cannot hurt before landing',()=>{
 const {g,step,m,hits}=arena()
 m.state.x=60
 g.thread={action:{i:2,rank:1},anchor:{x:0,y:0},count:new Map(),next:new Map(),begin:100+sw.THROW,until:2520}
 step(519);assert.equal(hits.length,0)
 step(520);assert.deepEqual(hits,[['slime',110]])
})

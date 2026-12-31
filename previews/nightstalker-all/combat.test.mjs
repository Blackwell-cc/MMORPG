import test from 'node:test'
import assert from 'node:assert/strict'
import {caps,change,keys,mp} from './book.mjs'
import {setup,contact,launch,roll,speed} from './combat.mjs'

function field(){
 const rt={sessionId:'a',state:{x:0,y:0,hp:90,maxHp:100},growth:{record:{skillsLearned:{}},mp:30}}
 setup(rt)
 const list=Array.from({length:12},(_,id)=>({id:String(id),alive:true,spawnSeq:1,def:{boss:id===1},
   state:{x:60+id,y:0,hp:1000},shieldedFrom:()=>false,root(end){this.until=end},nightSlow(end,pct){this.slow=pct}}))
 const hits=[],events=[]
 const room={now:0,rng:()=>.34,nightSight:()=>true,pendingHits:[],targets:()=>new Map(list.map(m=>[m.id,m])),
  clients:{getById:()=>({send:(_,e)=>events.push(e)})},restoreMp:(_,mp)=>rt.growth.mp+=mp,
  hitMonster:(_,m,h)=>{hits.push(h);contact(room,rt,m,h,{damage:10,critical:false},false)}}
 const run=to=>{
  while(room.pendingHits.sort((a,b)=>a.at-b.at)[0]?.at<=to){
   const task=room.pendingHits.shift();room.now=task.at;task.nightTask()
  }
  room.now=to
 }
 const h={beat:{damage:100},cast:{},move:{moveId:'archer.basic'},actionId:'first'}
 const fire=i=>launch(room,rt,h,list[0],i,caps[i])
 return {room,rt,list,hits,events,run,h,fire}
}
test('trial levels follow the board and apply dependent locks',()=>{
 assert.equal(caps.reduce((a,b)=>a+b),75)
 assert.deepEqual(keys.map(i=>mp(i,caps[i])),[19,40,22,44,21,42,35])
 const r=change(caps,0,4)
 assert.deepEqual(r.slice(0,3),[4,0,0]);assert.equal(r[11],5)
 assert.equal(change(r,1,1),r);assert.equal(change(r,4,6),r)
})
test('echo follows a critical once, respects cooldown, never jumps to a respawn',()=>{
 const {room,rt,h,list,hits,events,run}=field()
 const hit=(critical,shot=h)=>contact(room,rt,list[0],shot,{damage:9,critical},false)
 hit(false);assert.equal(events.length,0)
 hit(true);hit(true);run(409);assert.equal(hits.length,0)
 run(410);assert.equal(hits[0].baseDamage,140)
 run(600);hit(true,hits[0]);assert.deepEqual(events.map(e=>e.kind),['echo','echoHit'])
 hit(true);list[0].spawnSeq++;run(1200);assert.equal(hits.length,1)
 rt.night[1]=0;hit(true);assert.equal(events.length,3)
})
test('five volleys, one finisher, maximum eight targets',()=>{
 const {fire,run,hits}=field()
 fire(2);run(2000);assert.equal(hits.length,48)
 assert.equal(hits.filter(h=>h.lunarFinal&&h.baseDamage===220).length,8)
})
test('fuse follows early death, spread to four, no second generation',()=>{
 const {fire,room,rt,h,list,run,hits,events}=field()
 const kill=m=>{m.alive=false;contact(room,rt,m,h,{damage:9},true)}
 fire(3);run(400);kill(list[0]);run(450);assert.equal(hits.length,6)
 kill(list[1]);run(1600);assert.equal(events.find(e=>e.kind==='spark').points.length,4)
 kill(list[2]);run(4000)
 assert.equal(events.filter(e=>e.kind==='spark').length,1)
 assert.equal(events.filter(e=>e.kind==='blast').length,1);assert.equal(rt.fires.size,0)
})
test('rain has three waves and a final blast, trap pulses four times',()=>{
 const rain=field();rain.fire(5);rain.run(3000);assert.equal(rain.hits.length,40)
 assert.equal(rain.hits.at(-1).baseDamage,285)
 const trap=field();trap.fire(6);trap.run(3000);assert.equal(trap.hits.length,25)
 assert.equal(trap.list[0].slow,45);assert.equal(trap.rt.state.hp,93);assert.equal(trap.rt.growth.mp,34)
})
test('garden damages bosses without binding them, restores once',()=>{
 const {fire,list,run,events,hits}=field()
 fire(8);run(3000);assert.equal(hits.length,50);assert.ok(list[0].until);assert.equal(list[1].until,undefined)
 assert.equal(events.filter(e=>e.kind==='drain').length,1)
})
test('sight, night buff and next attack after the fourth set',()=>{
 const {room,rt,h,list}=field()
 assert.deepEqual(roll(rt,h,0),{extra:.1,mult:.2})
 Object.assign(rt.state,{wingUntil:12000,wingRank:5})
 assert.equal(speed(rt,0),1.25);assert.equal(speed(rt,12000),1)
 contact(room,rt,list[0],h,{damage:20,huntMark:{bonusPct:100}},false)
 assert.deepEqual(roll(rt,h,50),{extra:.1,mult:.5})
 h.actionId='next';assert.equal(roll(rt,h,100).extra,1);assert.equal(h.executeNight,100)
 assert.equal(roll(rt,h,120).extra,.1)
})

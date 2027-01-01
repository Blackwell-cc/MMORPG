import {test} from 'node:test'
import assert from 'node:assert/strict'
import {emptyCollisionWorld} from '@upclass/shared/rules/collision.ts'
import {Mastery,twins,calamity} from './mastery.mjs'
import {wing} from '../mage-ii-field/phoenix.mjs'

function field(count=1){
 const mobs=new Map(),hits=[],stuns=[],marks=[]
 for(let i=0;i<count;i++){
  const id='m'+i
  mobs.set(id,{id,spawnSeq:1,alive:true,state:{x:500+i*10,y:300},def:{bodyRadius:10},
   shieldedFrom:()=>false,skillStun:(...args)=>stuns.push([id,...args])})
 }
 let seq=0
 const g={hero:{hp:213,maxHp:213,x:200,y:300},time:1000,mobs,collision:emptyCollisionWorld(1400,950),
  rt:{growth:{mp:80,maxMp:132}},room:{newActionId:()=>String(++seq),restoreMp:(rt,n)=>rt.growth.mp+=n},
  wing:{validSpot:()=>true,stacks:0,burns:new Map(),mark:(_,m,type)=>marks.push(type),slow:()=>{},
   damage:(_,m,id,power,from,type)=>{hits.push({id,m:m.id,type,power});return true}},
  living:token=>[...mobs.values()].find(m=>m.alive&&token===m.id+'@'+m.spawnSeq)}
 const a=new Mastery()
 const advance=t=>{g.time=1000+t;a.tick(g)}
 return {a,g,advance,hits,marks,stuns,m:mobs.get('m0')}
}
test('Dual crystals last 12s, alternate elements on basic hits, skip respawns and stop on death',()=>{
 const {a,g,m,marks,advance,hits}=field()
 const basic=()=>a.contact(g,m,{move:{moveId:'mage.basic'}},{})
 basic();assert.equal(a.shots.length,0)
 a.release(g,{buff:true})
 a.contact(g,m,{move:{moveId:'frostII.wing'}},{})
 basic();advance(239);assert.equal(hits.length,0)
 advance(240);basic();advance(500)
 assert.deepEqual(marks,['fire','ice'])
 assert.deepEqual(hits.map(h=>h.power),[wing.matk*.6,wing.matk*.6])
 basic();m.spawnSeq++;advance(800);assert.equal(hits.length,2)
 advance(twins.duration);basic();assert.equal(a.shots.length,0)
 a.release(g,{buff:true});basic();a.reset()
 assert.equal(a.active(g.time),false);assert.equal(a.shots.length,0)
})
test('Shield and mana recovery throttle separately at 8 and 3 seconds',()=>{
 const {a,g,advance}=field()
 a.reaction(g);a.reaction(g)
 assert.equal(g.hero.rootShield,18);assert.equal(g.rt.growth.mp,83)
 advance(3000);a.reaction(g);assert.equal(g.rt.growth.mp,86)
 advance(5000);a.reaction(g);assert.equal(a.snapshot(g.hero,g.time).shield,0)
 advance(8000);a.reaction(g);assert.equal(a.snapshot(g.hero,g.time).shield,18)
})
test('A death on fire bursts once, excludes distant and protected targets',()=>{
 const {a,g,m,advance,hits}=field(4)
 const kill=()=>a.contact(g,m,{move:{moveId:'frostII.burn'}},{killed:true})
 m.alive=false;kill();assert.equal(a.deaths.length,0)
 g.mobs.get('m2').state.x=900;g.mobs.get('m3').shieldedFrom=()=>true
 g.wing.burns.set('m0@1',{});kill();kill()
 assert.equal(hits.length,0);advance(50);advance(100)
 assert.deepEqual(hits.map(h=>[h.m,h.type,h.power]),[['m1','nova',wing.matk]])
})
test('Cataclysm locks 12 targets and deals 900% once over three phases',()=>{
 const {a,g,advance,hits,stuns}=field(16)
 a.release(g,{point:{x:500,y:300},id:'cast',power:100})
 assert.equal(stuns.length,calamity.capacity)
 advance(649);assert.equal(hits.length,12)
 advance(650);advance(1119);assert.equal(hits.length,24)
 advance(1120);advance(1200);advance(1750)
 assert.equal(a.ultimate,null);assert.equal(hits.length,36)
 assert.deepEqual(hits.filter(h=>h.m==='m0').map(h=>h.power),[150,300,450])
 assert.equal(new Set(hits.map(h=>h.m+h.id)).size,36)
})

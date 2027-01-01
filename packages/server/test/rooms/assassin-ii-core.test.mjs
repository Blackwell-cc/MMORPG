import {test} from 'node:test'
import assert from 'node:assert/strict'
import {ITEM} from '@upclass/shared/data/items.ts'
import {rankedSkill,paths,assassinIIPlayable} from '@upclass/shared/data/assassin-ii.ts'
import {DaggerCombat,initialState} from '../../src/rooms/assassin-ii/combat.mjs'
import * as F from '../../src/rooms/assassin-ii/fang.mjs'
import * as sw from '../../src/rooms/assassin-ii/gale.mjs'

test('G5.223 rank ranges and mark scaling',()=>{
 assert.equal(assassinIIPlayable,false)
 for(const path of ['gale','fang'])for(const s of paths[path]){
   assert.throws(()=>rankedSkill(path,s.index,0))
   assert.throws(()=>rankedSkill(path,s.index,s.max+1))
   for(let r=1;r<=s.max;r++){
     const v=rankedSkill(path,s.index,r)
     assert.ok(v.cost<=s.cost && v.cost>=0)
     if(path==='fang'&&[0,1,2,7].includes(s.index)){
       const [base,step]=v.value.split(' · ').map(x=>Number(x.match(/[0-9]+/)[0]))
       for(let n=0;n<=3;n++)assert.equal(F.pct(s.index,r,n),base+([1,7].includes(s.index)?step*n:0))
     }
   }
 }
 assert.equal(F.pct(7,5,3),1000)
 assert.deepEqual(F.rewards(1,[0,0,0,0,0,3,2,0],18,true,true,217),{mp:4,cut:350,guard:11})
 const shield={shield:11,until:3000}
 assert.equal(F.absorb(shield,100,5),5)
 assert.equal(F.absorb(shield,110,12),6)
 assert.equal(F.absorb(shield,130,1),0)
})

for(const path of ['gale','fang'])for(const index of [0,1,2,3,7]){
 const skill=paths[path][index]
 test('isolated cast without a live route · '+skill.name,()=>{
   const gear=new Map([['right-hand',ITEM.shadeDagger],['left-hand',ITEM.shadeOffhand]])
   const state={assassinTrial:true,hp:100,maxHp:100,gear,dashUntil:0,x:1000,y:800,facing:0}
   const rt={state,move:{x:1,y:0},death:{},requests:{remember:()=>true},growth:{mp:100,maxMp:100,markDirty(){}}}
   const targets=new Map(Array.from({length:12},(_,i)=>['m'+i,{
     id:'m'+i,state:{x:1044+i,y:800},def:{bodyRadius:15},alive:true,spawnSeq:1,shieldedFrom:()=>false
   }]))
   const hits=[],events=[]
   const field={
     now:10000,cfg:{collision:{width:4000,height:3000,circles:[],rects:[]}},
     duels:new Map(),exits:{isFrozen:()=>false},pinched:()=>false,isGettingUp:()=>false,
     cancelWindup(){},newActionId:()=>'action',targets:()=>targets,
     hitMonster(rt,m,h){
       hits.push(h)
       if(h.gale)core.galeHit(rt,h,m)
       if(h.fang)core.fangHit(rt,h,m,false)
     }
   }
   const core=new DaggerCombat(field,(_,event)=>events.push(event))
   const holder=path==='gale'?'gale':'fangs'
   const g=rt[holder]=initialState(path,paths[path].map(x=>x.max))
   if(g.marks)for(const m of targets.values())g.marks.set(m.id,{count:3,spawn:1,until:16000})
   const msg={type:'cast',index,id:'request',angle:0,target:'m0',side:1}
   core[path+'Turn'](rt,msg)
   assert.equal(rt.growth.mp,100-skill.cost,JSON.stringify(events))
   assert.equal(g.cd[index],10000+skill.cd*1000)
   for(field.now+=20;field.now<=13000;field.now+=20)core[path+'Step'](rt,false)
   if(index===3)assert.ok(g.buff>field.now)
   else assert.ok(hits.length>0)
   if(path==='fang'&&index===7){
     assert.equal(hits.length,10)
     assert.equal(g.marks.size,2)
     assert.equal(g.shield,8)
   }
   if(path==='gale'&&index===7)assert.equal(hits.length,20)
 })
}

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

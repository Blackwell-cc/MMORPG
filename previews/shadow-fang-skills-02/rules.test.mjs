import test from 'node:test'
import assert from 'node:assert/strict'
import {allowed,preset,playable,firstPreset,skills,absorb,rewards,pct,timings,victims,val,sum} from './rules.mjs'

test('all eight learning requirements and active slots',()=>{
 assert.equal(sum(preset),30)
 assert(allowed(firstPreset,preset))
 assert(!allowed(firstPreset,preset.map((n,i)=>i===0?n+1:n)))
 for(const i of [0,1,2,3]){
   const bad=preset.slice();bad[i]=i===2?4:2
   assert(!allowed(firstPreset,bad))
 }
 assert(allowed(firstPreset,[3,3,5,3,0,0,1,1]))
 assert(!allowed(firstPreset,[3,3,5,3,0,0,0,1]))
 assert(!allowed(firstPreset.map((n,i)=>i===7||i===11?0:n),preset))
 assert.deepEqual(playable,[0,1,2,3,7])
 assert.equal(timings[7][0],650)
})
test('shadow and eclipse consume the pre-hit count without multiplying refunds',()=>{
 assert.equal(pct(7,5,3),1000)
 assert.equal(pct(1,10,3),340)
 assert.equal(pct(7,1,0),390)
 for(const i of [0,1,2,7])for(let r=1;r<=skills[i].max;r++){
   const [base,step]=skills[i].value(r).split('|').map(v=>Number(v.match(/[0-9]+/)[0]))
   for(let n=0;n<=3;n++)assert.equal(pct(i,r,n),base+([1,7].includes(i)?step*n:0))
 }
 assert.deepEqual(rewards(1,preset,18,true,true,217),{mp:4,cut:350,guard:11})
 assert.deepEqual(rewards(7,preset,9,true,true,217),{mp:0,cut:0,guard:11})
 assert.deepEqual(rewards(1,preset,3,false,false,217),{mp:0,cut:0,guard:0})
 assert.deepEqual(rewards(1,preset,3,false,true,217),{mp:0,cut:0,guard:11})
})
test('shield spends only remaining damage, expires and cannot go negative',()=>{
 const g={until:3000,shield:11}
 assert.equal(absorb(g,100,5),5)
 assert.equal(absorb(g,102,10),6)
 assert.equal(absorb(g,103,12),0)
 assert.equal(absorb({...g,shield:15},3000,7),0)
 assert.equal(val(3,8,12),10)
})
test('independent victim caps and stale target fallback',()=>{
 const pool=Array.from({length:12},(_,id)=>({id,state:{x:id*10,y:0},spawnSeq:1}))
 const job={focus:{x:10,y:0},target:11,spawn:1}
 for(const [i,n] of [[1,6],[2,8],[7,10]]){
   const v=victims(pool,{...job,i})
   assert.equal(v.length,n)
   assert.equal(v[0].id,11)
   assert.equal(victims(pool,{...job,i,spawn:0})[0].id,1)
 }
})

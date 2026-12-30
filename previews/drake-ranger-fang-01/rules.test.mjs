import test from 'node:test'
import assert from 'node:assert/strict'
import {fan,stacks,mark,stats,penetration,adjusted,trialRank} from './rules.mjs'
const mob=(id,x,y)=>({id,spawnSeq:1,state:{x,y},def:{bodyRadius:16},alive:true,shieldedFrom:()=>false})
const flight=()=>({pierced:new Set(),ray:{x:0,y:0,length:760,dx:1,dy:0}})
test('board rank endpoints and curve',()=>{
  assert.deepEqual(stats(1),{main:180,side:30,limit:5,mp:13})
  assert.deepEqual(stats(10),{main:315,side:75,limit:7,mp:19})
  assert.equal(stats(5).limit,6)
})
test('two wings, corridor priority, no duplicate, wall and death checks',()=>{
  const f=flight(),a=mob(1,125,0),b=mob(2,135,10)
  const mobs=[a,b,mob(3,132,-104),mob(4,132,109),mob(5,181,2),mob(6,140,90),mob(7,123,77),mob(8,144,95)]
  mobs[6].alive=false;mobs[7].shieldedFrom=()=>true
  const rows=[],go=direct=>fan(f,direct,mobs,1,(_,p)=>p.y!==90,(m,i,p)=>rows.push([m.id,i,p]))
  go([{m:a},{m:b}]);go([{m:mobs[4]}])
  assert.deepEqual(rows,[[1,0,180],[2,1,180],[3,2,30],[4,3,30],[5,4,180]])
})
test('pierce cap includes wings and is shared between sweeps',()=>{
  for(const level of [1,5,10]){
    const f=flight(),hits=[]
    for(let i=0;i<12;i++)fan(f,[{m:mob(i,40*i,0)}],[],level,()=>true,m=>hits.push(m.id))
    assert.equal(hits.length,stats(level).limit)
  }
})
test('fractures refresh, saturate, expire, and never cross spawns or owners',()=>{
  const a={},b={},m=mob('m',0,0)
  assert.equal(mark(a,m,0).count,1)
  assert.equal(stacks(b,m,1),0)
  assert.equal(mark(a,m,4999).count,2)
  assert.equal(mark(a,m,5010).count,3)
  assert.equal(mark(a,m,7020).count,3)
  assert.equal(stacks(a,m,12019),3)
  assert.equal(stacks(a,m,12020),0)
  assert.equal(mark(a,m,15000).count,1)
  m.spawnSeq++
  assert.equal(stacks(a,m,15001),0)
})

test('penetration scales by rank, resets each shot and caps after three passes',()=>{
  for(let rank=0;rank<=5;rank++){
    assert.ok(trialRank(rank))
    const ray=flight()
    for(let i=0;i<7;i++){
      const hit=penetration(ray,rank)
      assert.equal(hit.order,i+1)
      assert.equal(adjusted(100,hit.pct),100+rank*2*Math.min(3,i))
    }
    assert.equal(penetration(flight(),rank).pct,0)
  }
  for(const bad of [null,undefined,5.5,'5',-1,6,{},NaN])assert.equal(trialRank(bad),false)
})
test('a wing cannot advance the shaft or receive a penetration bonus',()=>{
  const f=flight(),a=mob('a',100,0),b=mob('b',230,0),c=mob('c',100,100)
  const result=[]
  for(const m of [a,b])fan(f,[{m}],[a,b,c],5,()=>true,(victim,index,pct,wing)=>{
    result.push([victim.id,wing?null:penetration(f,5).pct])
  })
  assert.deepEqual(result,[['a',0],['c',null],['b',10]])
})

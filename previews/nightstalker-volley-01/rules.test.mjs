import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mark,stacks,split,crit,cost} from './rules.mjs'
const m={id:'a',spawnSeq:1},next={id:'b',spawnSeq:1}
test('three bolts and secondary victims give only one stack per cast',()=>{
 const r={},cast={}
 for(let i=0;i<3;i++)mark(r,m,cast,300+i,true,false)
 mark(r,next,cast,405,false,false)
 assert.equal(stacks(r,m,406),1);assert.equal(stacks(r,next,406),0)
 for(let i=2;i<=3;i++)assert.equal(mark(r,m,{},450*i,true,false).count,i)
 const final={}
 assert.equal(mark(r,m,final,2000,true,false).burst,true)
 assert.equal(mark(r,m,final,2100,true,false),undefined)
 assert.equal(stacks(r,m,2150),0)
})
test('transfer to one victim, never beyond three, owner, expiry and spawn guarded',()=>{
 const r={}
 mark(r,m,{},0,true,false)
 mark(r,next,{},1,true,false)
 assert.deepEqual(mark(r,m,{},20,true,true,()=>[next]),{count:3,to:'b'})
 assert.equal(stacks(r,m,21),0);assert.equal(stacks(r,next,21),3)
 assert.equal(stacks({},next,21),0);assert.equal(stacks(r,{...next,spawnSeq:2},21),0)
 assert.equal(stacks(r,next,6020),0)
 assert.deepEqual([0,1,2,3].map(crit),[0,.03,.06,.1])
})
test('fan out once to each of up to four distinct neighbours',()=>{
 const c={},pack=['b','c','d','e','f'].map(id=>({id}))
 const hits=[0,1,2].flatMap(i=>split(c,pack,i))
 assert.deepEqual(hits.map(x=>x.index),[3,4,5,6])
 assert.deepEqual(hits.map(x=>x.m.id),['b','c','d','e'])
 assert.deepEqual(split({},[],0),[])
 assert.equal(cost(1),13);assert.equal(cost(10),19)
})

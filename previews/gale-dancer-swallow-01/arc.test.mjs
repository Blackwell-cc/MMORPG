import {test} from 'node:test'
import assert from 'node:assert/strict'
import {at,curve,damage,cost,decay,earn,sweep,range} from './arc.mjs'
test('both flanks, no tunneling, even at point blank',()=>{
  for(let r=0;r<=range;r+=5)for(const side of [-1,1]){
    const path=curve({x:0,y:0,facing:0},{x:r,y:0},side)
    let last=at(path,0),nearest=Infinity
    assert.deepEqual(last,{x:0,y:0})
    sweep(path,0,1,p=>{
      assert.ok(Math.hypot(p.x-last.x,p.y-last.y)<3)
      nearest=Math.min(nearest,Math.hypot(p.x-r,p.y))
      last=p
    })
    assert.ok(nearest<57)
    assert.ok(Math.abs(last.y-60*side)<1e-6)
    assert.equal(sweep(path,0,1,p=>Math.abs(p.x-22)>2),false)
  }
})
test('one feather per action, cap and idle decay',()=>{
  const g={wings:0,recent:[]}
  for(let i=0;i<6;i++)earn(g,'first',10)
  assert.equal(g.wings,1)
  for(let i=0;i<5;i++)earn(g,i,500)
  decay(g,10499);assert.equal(g.wings,3)
  decay(g,10500);assert.equal(g.wings,2)
  decay(g,13500);assert.equal(g.wings,1)
  decay(g,16500);assert.equal(g.wings,0)
})
test('approved ranks',()=>{
  assert.deepEqual([cost(1),cost(10),damage(1),damage(10)],[12,18,150,255])
})

test('empty pack can reverse to takeoff with a curved path',()=>{
  const origin={x:0,y:0},back=curve({x:210,y:0},origin,1)
  const path={...back,distance:back.distance-38,returning:true}
  const end=at(path,1)
  assert.ok(Math.hypot(end.x,end.y)<1e-6)
  assert.ok(Math.abs(at(path,.45).y)>54)
})

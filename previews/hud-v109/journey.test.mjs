import test from 'node:test'
import assert from 'node:assert/strict'
import {funds,items,initial,next,inTown,objective,huntGoal,jellyId} from './journey.mjs'

const amount=(s,id)=>items(s).find(([k])=>k===id)?.[1]??0

// Fixtures follow the normal confirmed sequence, including the inventory close.
function recruit(){return next(initial(),'name','ใบชา')}
function shopping(){return next(next(next(recruit(),'join'),'equip'),'close')}
function hunting(){return next(next(shopping(),'buy',1),'depart')}

test('Create a character, join at the guild, equip, then buy before leaving',()=>{
  const blank=initial()
  assert.equal(next(blank,'name','   '),blank)
  const recruit=next(blank,'name','  ใบชา ')
  assert.equal(recruit.name,'ใบชา')
  assert(inTown(recruit.stage))
  assert.deepEqual(items(recruit),[])
  assert.equal(funds(recruit),0)
  for(const op of ['equip','buy','depart','hit','report'])assert.equal(next(recruit,op,1),recruit)
  const member=next(recruit,'join')
  assert.equal(amount(member,'traveler-sword'),1)
  assert.equal(funds(member),12)
  assert.equal(next(member,'join'),member)
  assert.equal(next(member,'close'),member)
  const armed=next(member,'equip')
  assert.equal(armed.equipped,true)
  assert.equal(amount(armed,'traveler-sword'),0)
  assert.equal(next(armed,'equip'),armed)
  const shopping=next(armed,'close')
  for(const q of [0,2,-1])assert.equal(next(shopping,'buy',q),shopping)
  assert.equal(next(shopping,'depart'),shopping)
  const supplied=next(shopping,'buy',1)
  assert.equal(funds(supplied),0)
  assert.equal(amount(supplied,'hp-s'),1)
  assert.equal(next(supplied,'buy',1),supplied)
  assert.deepEqual(next(supplied,'depart'),{stage:5,name:'ใบชา',kills:0,loot:{},sold:0,equipped:true})
})
const jelly={id:jellyId,name:'เยลลี่สไลม์',qty:3,icon:'jelly'}
const win={monsterId:'slime-1'}
test('Progress measures the current task. A hit, a miss and a non-slime reward never count',()=>{
  assert.deepEqual(objective(recruit()),[0,1])
  assert.deepEqual(objective(shopping()),[0,1])
  const s=hunting()
  assert.equal(next(s,'hit'),s)
  assert.equal(next(s,'reward',{monsterId:'puffcap-1'}),s)
  assert.equal(next(s,'pickup',{...jelly,qty:0}),s)
  assert.deepEqual(objective(next(s,'reward',win)),[1,9])
})
test('Early pickups count once the hunt is complete. Keep partial sales and other drops',()=>{
  let s=next(hunting(),'pickup',{...jelly,qty:1})
  s=next(s,'pickup',{...jelly,id:'herb',icon:'leaf',qty:2})
  for(let i=0;i<huntGoal;i++)s=next(s,'reward',win)
  assert.equal(s.stage,7)
  s=next(s,'pickup',jelly)
  assert.equal(amount(s,'jelly'),4)
  s=next(next(s,'return'),'sell',2)
  assert.equal(amount(s,'jelly'),2)
  assert.equal(amount(s,'leaf'),2)
  assert.equal(next(s,'pickup',jelly),s)
})
test('Nine rewards, actual jelly pickup, return through the gate, sell, report exactly once',()=>{
  let s=hunting()
  assert(!inTown(s.stage))
  for(let i=0;i<huntGoal;i++){
    assert.equal(next(s,'take'),s)
    assert.equal(next(s,'return'),s)
    s=next(s,'reward',win)
  }
  assert.equal(next(s,'hit'),s)
  assert.equal(amount(s,'jelly'),0)
  assert.equal(s.stage,6)
  assert.equal(next(s,'reward',win),s)
  s=next(s,'pickup',jelly)
  assert.equal(amount(s,'jelly'),3)
  assert.equal(next(s,'take'),s)
  assert.equal(next(s,'sell',3),s)
  s=next(s,'return')
  assert(inTown(s.stage))
  assert.equal(next(s,'report'),s)
  for(const bad of [0,-1,1.2,4,NaN])assert.equal(next(s,'sell',bad),s)
  for(const n of [1,2,3]){
    const sale=next(s,'sell',n)
    assert.equal(sale.stage,9)
    assert.equal(funds(sale),2*n)
    assert.equal(amount(sale,'jelly'),3-n)
    assert.equal(amount(sale,'hp-s'),1)
    assert.equal(next(sale,'close'),sale)
    assert.equal(next(sale,'sell',n),sale)
    const finished=next(sale,'report')
    assert.equal(finished.stage,10)
    assert.equal(next(finished,'report'),finished)
    assert.equal(next(finished,'close'),finished)
  }
})

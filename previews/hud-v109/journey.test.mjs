import test from 'node:test'
import assert from 'node:assert/strict'
import {funds,items,initial,next} from './journey.mjs'

test('A fresh name, three hits and pickup are separate transitions',()=>{
  const newPlayer=initial()
  assert.equal(next(newPlayer,'name',' '),newPlayer)
  let s=next(newPlayer,'name','  ใบชา ')
  assert.equal(s.name,'ใบชา')
  for(let i=0;i<3;i++){
    assert.equal(next(s,'take'),s)
    s=next(s,'hit')
  }
  assert.equal(s.stage,2)
  assert.equal(next(s,'hit'),s)
  assert.equal(items(s).length,1)
  s=next(s,'take')
  assert.equal(items(s).length,2)
  assert.equal(next(s,'take'),s)
  assert.deepEqual(next(s,'enter'),initial(4,'ใบชา'))
})
test('Only the affordable demo purchase, then one completion on close',()=>{
  const start=initial(4)
  for(const invalid of [-1,0,1,5,6.5,8,NaN])assert.equal(next(start,'sell',invalid),start)
  for(const n of [6,7]){
    const sale=next(start,'sell',n)
    assert.equal(funds(sale),2*n)
    assert.equal(next(sale,'sell',n),sale)
    assert.equal(next(sale,'buy',2),sale)
    const bag=next(sale,'buy',1)
    assert.equal(funds(bag),2*n-12)
    assert.equal(next(bag,'buy',1),bag)
    assert.equal(next(bag,'close'),bag)
    const on=next(bag,'equip')
    assert(!items(on).some(([key])=>key==='traveler-sword'))
    assert.equal(next(on,'equip'),on)
    const done=next(on,'close')
    assert.equal(done.stage,7)
    assert.equal(next(done,'close'),done)
  }
})

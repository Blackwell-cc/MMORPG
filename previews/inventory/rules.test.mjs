import test from 'node:test';
import assert from 'node:assert/strict';
import {capacityFor,ordered,totalWeight,discard} from './rules.mjs';
const list=[
 {id:'a',name:'A',qty:1,wt:90,cat:1,level:12,tier:'rare'},
 {id:'b',name:'B',qty:37,wt:3,cat:5,tier:'common'},
 {id:'c',name:'C',qty:1,wt:20,cat:1,level:3,tier:'common'}
];
test('order is reversible, unlevelled loot stays last, weight uses whole stacks',()=>{
 for(const [mode,ids] of Object.entries({low:'cab',high:'acb',rare:'abc',heavy:'bac',auto:'acb',name:'abc',original:'abc'}))
   assert.equal(ordered(list,mode).map(i=>i.id).join(''),ids);
});
test('integer load and partial discard',()=>{
 const bag=structuredClone(list);
 assert.equal(capacityFor(18),3000);
 assert.equal(totalWeight(bag),221);
 assert.ok(discard(bag[1],{},10));
 assert.equal(totalWeight(bag),191);
 assert.ok(discard(bag[1],{},27));
 assert.equal(discard(bag[1],{},1),false);
});
test('invalid quantities, protected and equipped items stay intact',()=>{
 const it={...list[0]};
 for(const n of [-1,0,0.5,2,NaN,Infinity,'1'])assert.equal(discard(it,{},n),false);
 assert.equal(discard(it,{weapon:'a'},1),false);
 it.protected=true;
 assert.equal(discard(it,{},1),false);
 assert.equal(it.qty,1);
});

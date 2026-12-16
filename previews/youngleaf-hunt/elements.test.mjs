import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {elementKey,elementLabel} from './elements.mjs';
import {Meadow} from './room.mjs';

const root=new URL('../../data/Monster/',import.meta.url);
test('each element in the design table has a distinct SVG, including fire',()=>{
  const keys=JSON.parse(readFileSync(new URL('standard/elements-v1.json',root))).defenderColumns.map(elementKey);
  assert.equal(new Set(keys).size,6);
  for(const key of keys)assert.match(readFileSync(new URL('meadow-levels/elements/'+key+'.svg',root),'utf8'),/<svg/);
  for(const v of [null,undefined,'','ปกติ','ธรรมดา','Normal']){
    assert.equal(elementKey(v),'normal');
    assert.equal(elementLabel(v),'ปกติ');
  }
  assert.throws(()=>elementKey('typo'));
});
test('every catalog record and parked concept has an explicit valid element',()=>{
  for(const dir of [root,new URL('hollowwood-v1/',root)]){
    for(const file of readdirSync(dir).filter(f=>f.endsWith('.json'))){
      const r=JSON.parse(readFileSync(new URL(file,dir)));
      if(!r.design)continue;
      assert(r.design.element,file);
      assert(elementKey(r.design.element));
    }
  }
});
test('the 32 published spawns always use their species element regardless of level',()=>{
  const expected={'leaf-slime':'water',puffcap:'plant','sprout-bun':'wind','pebble-crab':'earth','acorn-beetle':'plant','rookie-goblin':'normal'};
  const room=new Meadow(()=>{});
  assert.equal(room.monsters.size,32);
  for(const m of room.monsters.values())assert.equal(m.element,expected[m.typeId]);
});

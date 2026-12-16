import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {roster,goblin,trial} from '../../hollowwood-levels/encounter.mjs';
import {ITEM_TYPES} from '@upclass/shared/data/items.ts';
import {sellPriceOf,buyPriceOf} from '@upclass/shared/data/shop.ts';
import {equipmentOf} from '@upclass/shared/data/equipment.ts';
import './loot.js';
const {roller,economy}=globalThis.HollowLoot;
const recipes=JSON.parse(readFileSync(new URL('recipes.json',import.meta.url))).recipes;
const all=roster.flatMap(m=>m.design.drops);
const catalog=new Map(all.map(r=>[r.catalogKey,r]));
test('36 designs, 26 unregistered and 10 consistent with shop, slot and level',()=>{
  assert.equal(roster.length,6);
  assert.equal(catalog.size,36);
  assert.equal([...catalog.values()].filter(r=>r.itemTypeId===null).length,26);
  for(const r of all){
    // Rates belong to the source species, not to the shared item.
    assert.deepEqual({...catalog.get(r.catalogKey),chance:r.chance},r);
    assert.equal(r.min,1);
    assert.equal(r.max,1);
    assert.ok(Number.isInteger(r.sellPrice)&&r.sellPrice>0);
    if(!r.itemTypeId){assert.match(r.catalogKey,/^hw-/);continue}
    assert.equal(r.catalogKey,r.itemTypeId);
    assert.equal(ITEM_TYPES[r.itemTypeId].name,r.name);
    assert.equal(sellPriceOf(r.itemTypeId),r.sellPrice);
    const e=equipmentOf(r.itemTypeId);
    assert.equal(e?.slot,r.slot);
    assert.equal(e?.minLevel,r.minLevel);
  }
});
for(const m of roster)test(m.key+' · per-kill distribution across all 10,000 ticks',()=>{
  const rows=m.design.drops;
  assert.equal(new Set(rows.map(r=>r.catalogKey)).size,rows.length);
  assert.deepEqual(rows.filter(r=>r.pool==='mapRare').map(r=>[r.exclusiveGroup,r.chance]),
    [['forest-relic',.0005],['forest-relic',.0001]]);
  const get=roller(rows),counts=new Map();
  for(let tick=0;tick<10000;tick++){
    let calls=0;
    const hits=get(()=>{calls++;return (tick+.5)/10000});
    assert.equal(calls,rows.length-1);
    const rare=hits.filter(r=>r.pool==='mapRare').map(r=>r.slot);
    assert.deepEqual(rare,tick<5?['head']:tick===5?['right-hand']:[]);
    for(const r of hits)counts.set(r,(counts.get(r)??0)+1);
  }
  for(const r of rows)assert.equal(counts.get(r)/10000,r.chance);
  assert.deepEqual(get(()=>.99999),[]);
  const mixed=[.999,0,...rows.map(()=>.999)];
  assert.deepEqual(get(()=>mixed.shift()).map(r=>r.pool),['herb']);
});
test('8 optional crafts use all materials and cannot generate vendor profit',()=>{
  const outputs=all.filter(r=>r.pool==='equipment').map(r=>r.itemTypeId);
  assert.equal(outputs.length,8);
  assert.deepEqual(recipes.map(r=>r.output).sort(),outputs.sort());
  const used=new Set();
  for(const r of recipes){
    assert.equal(r.quantity,1);
    const cost=r.ingredients.reduce((s,i)=>{
      const mat=catalog.get(i.catalogKey);
      assert.equal(mat.pool,'material');
      assert.ok(i.qty>0&&Number.isInteger(i.qty));
      used.add(mat.name);
      return s+mat.sellPrice*i.qty;
    },0);
    assert.ok(cost>sellPriceOf(r.output)&&cost<buyPriceOf('smith',r.output));
  }
  assert.equal(used.size,6);
});
test('gross value per kill and per fighting minute increase from the Meadow',()=>{
  const base=economy(goblin.design.drops).expected;
  assert.equal(Math.round(base*1000),7305);
  assert.ok(economy(roster[0].design.drops).expected<base*1.05);
  let prev=0,prevTime=0;
  for(const m of [goblin,...roster]){
    const {expected,empty}=economy(m.design.drops);
    const levels=m.design.levelProfiles.filter(p=>p.level>=10);
    const ms=levels.reduce((s,p)=>s+trial(m,p.level).ms,0)/levels.length;
    assert.ok(empty>0&&empty<.16);
    assert.ok(expected>prev&&expected/ms>prevTime);
    prev=expected;prevTime=expected/ms;
  }
});

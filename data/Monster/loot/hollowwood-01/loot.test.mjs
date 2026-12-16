import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {roster,goblin,trial} from '../../hollowwood-levels/encounter.mjs';
import {STAT_IDS} from '@upclass/shared/data/growth.ts';
import {EQUIP_SLOTS} from '@upclass/shared/data/equipment.ts';
import './loot.js';
const {roller,economy}=globalThis.HollowLoot;
const read=name=>JSON.parse(readFileSync(new URL(name,import.meta.url),'utf8'));
const {recipes,herbSubstitutions}=read('recipes.json');
const all=roster.flatMap(m=>m.design.drops);
const catalog=new Map(Object.entries(read('catalog.json').items));
test('36 new regional items with matching sources, rates and prices',()=>{
  assert.equal(roster.length,6);
  assert.equal(catalog.size,36);
  assert.equal(new Set(all.map(r=>r.catalogKey)).size,36);
  assert.doesNotMatch(JSON.stringify([all,recipes,[...catalog]]),/หมาป่า|จ่าฝูง|wolf|moon-alpha/i);
  for(const [id,item] of catalog){
    const entries=roster.flatMap(m=>m.design.drops.filter(r=>r.catalogKey===id).map(r=>({monster:m.key,chance:r.chance})));
    assert.deepEqual(item.sources,entries);
    assert.equal(item.itemTypeId,null);
    assert.match(id,/^hw-/);
    assert.equal(item.catalogKey,id);
    assert.ok(item.description.length>5);
  }
  for(const r of all){
    const item=catalog.get(r.catalogKey);
    for(const k of ['name','slot','minLevel','pool','sellPrice','itemTypeId'])assert.equal(r[k],item[k]);
    assert.equal(r.min,1);assert.equal(r.max,1);
    assert.ok(Number.isInteger(r.sellPrice)&&r.sellPrice>0);
  }
});
test('36 distinct PNGs and source frames',()=>{
  const frames=read('art/frames.json');
  const paths=new Set([...catalog.values()].map(r=>r.icon));
  assert.equal(paths.size,36);
  for(const path of paths){
    const png=readFileSync(new URL(path,import.meta.url));
    const {source,xywh:[x,y,w,h]}=frames[path];
    const atlas=readFileSync(new URL(source,import.meta.url));
    assert.equal(png.toString('ascii',1,4),'PNG');
    assert.equal(png[25],6);
    assert.equal(png.readUInt32BE(16),w);
    assert.equal(png.readUInt32BE(20),h);
    assert.ok(x+w<=atlas.readUInt32BE(16)&&y+h<=atlas.readUInt32BE(20));
  }
});
test('class-neutral gear and six stat budgets, no passive carry bonuses',()=>{
  const gear=[...catalog.values()].filter(r=>r.slot);
  assert.equal(gear.length,10);
  for(const r of catalog.values()){
    assert.deepEqual(Object.keys(r.stats),STAT_IDS);
    assert.equal(r.maxStack,r.slot?1:99);
    const total=Object.values(r.stats).reduce((a,b)=>a+b,0);
    if(!r.slot){assert.equal(total,0);continue}
    assert.ok(EQUIP_SLOTS.includes(r.slot));
    assert.equal(r.classes,'all');
    const budget=r.minLevel===10?{legs:2,body:3,head:3,'left-hand':3,'right-hand':3}:{legs:3,body:4,'left-hand':4,'right-hand':5};
    assert.equal(total,budget[r.slot]);
    assert.ok(Object.values(r.stats).every(n=>Number.isInteger(n)&&n>=0&&n<=3));
  }
});
test('both herb alternatives retain original unit cost',()=>{
  assert.equal(herbSubstitutions.length,2);
  for(const s of herbSubstitutions){
    assert.equal(s.ratio,1);
    assert.equal(catalog.get(s.catalogKey).sellPrice,2);
    assert.equal(catalog.get(s.catalogKey).pool,'herb');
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
  const outputs=all.filter(r=>r.pool==='equipment').map(r=>r.catalogKey);
  assert.equal(outputs.length,8);
  assert.deepEqual(recipes.map(r=>r.output).sort(),outputs.sort());
  const used=new Set();
  for(const r of recipes){
    assert.equal(r.quantity,1);
    const source=catalog.get(r.output).sources[0].monster;
    assert.ok(r.ingredients.some(i=>catalog.get(i.catalogKey).sources[0].monster===source));
    const cost=r.ingredients.reduce((s,i)=>{
      const mat=catalog.get(i.catalogKey);
      assert.equal(mat.pool,'material');
      assert.ok(i.qty>0&&Number.isInteger(i.qty));
      used.add(mat.name);
      return s+mat.sellPrice*i.qty;
    },0);
    assert.ok(cost>catalog.get(r.output).sellPrice);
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

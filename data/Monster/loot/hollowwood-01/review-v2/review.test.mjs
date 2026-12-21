import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {render} from './render.mjs';

process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const json=f=>JSON.parse(readFileSync(f,'utf8'));
const data=json('catalog.json');
const {items,monsters,report}=data;
const legacy=json('../catalog.json').items;
const list=Object.values(items);
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-11,a+' != '+b);
test('preserve 36 sources and prices, six new drawings, 16 equipment items',()=>{
  assert.equal(list.length,42);
  assert.equal(monsters.length,6);
  assert.equal(list.filter(i=>i.slot).length,16);
  assert.equal(list.filter(i=>i.added).length,6);
  assert.equal(new Set(list.map(i=>i.icon)).size,42);
  for(const i of list){
    assert.ok(existsSync(i.icon)&&i.description&&i.sources.length);
    assert.equal(i.itemTypeId,null);
    if(i.slot) near(Object.values(i.grades).reduce((a,b)=>a+b),1);
    for(const s of i.sources)assert.ok(monsters.some(m=>m.key===s.monster));
  }
  for(const [k,i] of Object.entries(legacy)){
    const v=items[k];
    assert.equal(i.sellPrice,v.sellPrice);
    assert.deepEqual(i.sources.map(s=>s.monster),v.sources.map(s=>s.monster));
    if(i.pool!=='equipment')i.sources.forEach((s,j)=>near(s.chance,v.sources[j].chance));
  }
  assert.equal(readFileSync('index.html','utf8'),render(data));
});
test('hand limits and equal total base points for each tier',()=>{
  for(const [level,target] of [[10,6],[15,9]]){
    for(const [role,kinds] of Object.entries({warrior:['shield','sword'],mage:['spellbook','staff'],archer:['bow']})){
      const hands=list.filter(i=>i.classes?.[0]===role&&i.minLevel===level&&i.pool==='equipment');
      assert.deepEqual(hands.map(i=>i.kind).sort(),kinds);
      assert.equal(hands.flatMap(i=>Object.values(i.stats)).reduce((a,b)=>a+b),target);
    }
  }
  for(const i of list.filter(i=>i.kind)){
    assert.equal(i.slot,['staff','sword'].includes(i.kind)?'right-hand':'left-hand');
    assert.equal(i.classes.length,1);
    assert.ok(i.minLevel>=10);
  }
});
for(const m of monsters)test(m.key+' shared relic draw, enumerate all normal roll outcomes',()=>{
  const rows=list.flatMap(i=>i.sources.filter(s=>s.monster===m.key).map(s=>({...s,...i})));
  const relics=rows.filter(i=>i.pool==='mapRare');
  assert.deepEqual(relics.map(i=>i.winnerChance).sort(),[.0001,.0005]);
  const regular=rows.filter(i=>i.pool!=='mapRare').sort((a,b)=>a.chance-b.chance);
  const odds=regular.map(()=>0);
  let empty=0;
  for(let mask=0;mask<2**regular.length;mask++){
    let p=1-.0006,winner=-1;
    regular.forEach((i,j)=>{
      const hit=mask&(1<<j);
      p*=hit?i.chance:1-i.chance;
      if(hit&&winner===-1)winner=j;
    });
    if(winner===-1)empty+=p;
    else odds[winner]+=p;
  }
  odds.forEach((p,j)=>near(p,regular[j].winnerChance));
  near(odds.reduce((a,b)=>a+b)+empty+.0006,1);
  near(report.zones.find(z=>z.key===m.key).after,rows.reduce((a,r)=>a+r.sellPrice*r.winnerChance,0));
});
test('192 kills, paired odds, all loot and individual zone sale bands',()=>{
  assert.deepEqual(monsters.map(m=>m.kills),[35,34,33,31,30,29]);
  for(const c of ['warrior','mage','archer']){
    const p=1-monsters.reduce((a,m)=>a*(1-list.filter(i=>i.classes?.[0]===c&&i.role==='primary')
      .flatMap(i=>i.sources).filter(s=>s.monster===m.key).reduce((b,s)=>b+s.winnerChance,0))**m.kills,1);
    near(p,report.after.roles.warrior.primary);
  }
  near(report.after.roles.warrior.secondary,report.after.roles.mage.secondary);
  assert.ok(Math.abs(report.after.coins/report.before.coins-1)<.01);
  assert.ok(report.zones.every(z=>Math.abs(z.after/z.before-1)<.10));
});

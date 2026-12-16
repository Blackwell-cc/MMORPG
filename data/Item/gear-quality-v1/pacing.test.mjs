import assert from 'node:assert/strict';
import test from 'node:test';
import './pacing.js';
import './route.js';
import './book.js';
const d=globalThis.LevelRoute;
const {derive,evaluate,seen,perKill}=globalThis.Pacing;
const route=derive(d);
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-10);
test('EXP carries through the six submissions once and reaches level 10',()=>{
 const m=evaluate(d,route,0,30);
 assert.equal(m.rows.reduce((s,r)=>s+r.reward,0),800);
 assert.deepEqual(m.rows.map(r=>r.n),[3,9,18,20,11,10]);
 assert.equal(m.rows.at(-1).threshold,2460);
 for(const r of m.rows){
   assert.ok(r.end>=r.threshold);
   assert.ok(r.n===r.required||r.end-r.xp<r.threshold);
 }
 assert.equal(evaluate(d,route,0,30,true).total,27);
});
test('G7.23 comparison still matches the item and grade tables',()=>{
 for(const r of route)for(const g of r.gear){
  const {items,rules}=globalThis.GearBook;
  const item=items.find(i=>i.catalogKey===g.key);
  assert.equal(item.chance,g.oldBase);
  const band=rules.bands.find(b=>b.entry===rules.maps[item.mapId].entry);
  close(g.oldBlue,g.oldBase*band.normal[2]/10000);
  close(r.grades.reduce((a,b)=>a+b),1);
  assert.ok(g.blue>g.oldBlue);
 }
});
test('sword proposal is fixed by monster even when minutes vary',()=>{
 const sword=route[5].gear[0];
 close(sword.oldBlue,1/40000);close(sword.blue,.01);
 close(seen(sword.blue,10),1-.99**10);
 close(seen(perKill(.1,10),10),.1);
 close(evaluate(d,route,0,60).rows.at(-1).gear[0].blue,.01);
 close(seen(sword.blue,0),0);
});
test('both forest double drops, exclusive relics and time sensitivity',()=>{
 assert.equal(route.flatMap(r=>r.gear).length,14);
 close(d.relicBlue,.00006);
 const forest=evaluate(d,route,1,70);
 assert.equal(forest.total,192);
 assert.equal(forest.rows.filter(r=>r.gear.length===2).length,2);
 close(forest.now,1-forest.rows.flatMap(r=>r.gear).reduce((v,g)=>v*(1-g.after),1)*(1-.00006)**192);
 for(const i of [0,1]){
   const a=evaluate(d,route,i,d.minutes[i]);
   assert.ok(a.old<a.now&&a.now<evaluate(d,route,i,2*d.minutes[i]).now);
   assert.ok(a.extra>0);
 }
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import './quality.js';
import './book.js';
const {items,rules}=globalThis.GearBook;
const engine=globalThis.createGearQuality(rules);
const source=it=>({mapId:it.mapId,kind:'normal'});
const seq=(...numbers)=>{let i=0;return ()=>numbers[i++]??0};
test('All drops use current rules and maps, never including trade items',()=>{
 assert.deepEqual(rules,JSON.parse(readFileSync(new URL('rules.json',import.meta.url))));
 assert.equal(items.length,16);
 assert.deepEqual(new Set(items.map(r=>r.mapId)),new Set(Object.keys(rules.maps)));
 assert.equal(rules.strength.reduce((a,b)=>a+b),10000);
 assert.deepEqual(rules.grades.map(g=>g.rows),[0,1,2,3,3]);
 for(const w of Object.values(rules.slots)){
   assert.equal(Object.keys(w).length,4);
   assert.equal(Object.values(w).reduce((x,y)=>x+y),100);
   for(const id in w)assert.ok(rules.affixes[id]);
 }
});
for(const it of items)test(it.catalogKey+' · exhaust grade ticks and check instance invariants',()=>{
 const input=source(it),w=engine.table(it,input);
 const counts=[0,0,0,0,0];
 for(let i=0;i<10000;i++){
   const c=engine.roll(it,input,seq((i+.5)/10000,.35,.95,.5,.1));
   const k=rules.grades.findIndex(g=>g.key===c.grade);
   counts[k]++;
   assert.equal(c.minLevel,it.minLevel);
   assert.equal(c.options.length,k);
   assert.equal(new Set(c.options.map(x=>x.id)).size,k);
   for(const a of c.options)assert.ok(a.id in rules.slots[it.slot]);
 }
 assert.deepEqual(counts,w);assert.deepEqual(w.slice(3),[0,0]);
 assert.equal(w[2],rules.relics.includes(it.catalogKey)?1000:it.mapId==='meadow-01'?50:200);
});
test('level 5 sword rate and independent options at the same level and grade',()=>{
 const it=items.find(i=>i.catalogKey==='weapon.tracker-sword'),src=source(it);
 assert.equal(it.chance*engine.table(it,src)[2]/10000,1/40000);
 const first=engine.roll(it,src,seq(.999,0,.6499,0,.65));
 const second=engine.roll(it,src,seq(.999,.5,.95,.8,.5));
 assert.equal(first.grade,'rare');
 assert.equal(second.grade,'rare');
 assert.deepEqual(first.options,[{id:'damage',strength:0,value:35},{id:'crit',strength:1,value:40}]);
 assert.notDeepEqual(first.options,second.options);
 assert.deepEqual(JSON.parse(JSON.stringify(first)),first);
 assert.throws(()=>engine.totals([first,second]));
});
test('late bands are explicit, only registered effects in gated sources',()=>{
 const item={...items[0],uniqueEffect:'test-only'};
 for(const entry of [1,9,10,19,20,39,40,79,80,99]){
   for(const kind of ['normal','boss','dungeon','rareMonster']){
     const w=engine.table(item,{entry,kind});
     assert.equal(w.reduce((a,b)=>a+b),10000);
     assert.equal(w[3]>0,entry>=20&&kind!=='normal');
     assert.equal(w[4]>0,entry>=80&&kind!=='normal');
   }
 }
 const src={entry:80,kind:'boss'};
 assert.equal(engine.roll(items[0],src,seq(.99999)).grade,'epic');
 const legendary=engine.roll(item,src,seq(.99999));
 assert.equal(legendary.uniqueEffect,item.uniqueEffect);
 assert.equal(legendary.options.length,3);
 assert.throws(()=>engine.table(item,{mapId:'unregistered',kind:'normal'}));
 assert.throws(()=>engine.table(item,{mapId:'meadow-01',entry:80,kind:'boss'}));
 assert.throws(()=>engine.roll(item,src,()=>1));
});
test('sum only equipped items, cap percent bonuses in basis points',()=>{
 const equipped=['head','body','right-hand'].map(slot=>({slot,options:[{id:'damage',value:200}]}));
 assert.deepEqual(engine.totals(equipped),{damage:500});
 assert.deepEqual(engine.totals([]),{});
});

import assert from 'node:assert/strict';
import {ITEM_TYPES} from '../../packages/shared/src/data/items.ts';
import {equipmentOf} from '../../packages/shared/src/data/equipment.ts';
import {sellPriceOf} from '../../packages/shared/src/data/shop.ts';
import {rollMeadowQuality,rollForestQuality} from '../../packages/shared/src/data/meadow-quality.ts';
import './design.js';
const D=globalThis.meadowMini, roll=globalThis.rollMini;
let ev=0;
assert.equal(new Set([...D.hands,...D.extras].map(r=>r[0])).size,13);
for(const [id,name] of [...D.hands,...D.extras]){
 assert.equal(ITEM_TYPES[id]?.name,name);
 assert(Number.isFinite(sellPriceOf(id)));
}
for(const [id,,chance,a,b] of D.extras)ev+=sellPriceOf(id)*chance*(a+b)/200;
for(const role of ['Warrior','Mage','Cleric','Archer','Assassin']){
 const rows=D.hands.filter(r=>r[2].includes(role));
 assert.deepEqual(rows.map(r=>r[3]),[4,2]);
}
let total=0;
for(const [id,,,chance] of D.hands){
 ev+=sellPriceOf(id)*chance/100;
 assert.ok(equipmentOf(id));
 for(let p=0;p<100;p++){
  let i=0;const rng=()=>i++===0?(total+chance/2)/100:(p+.5)/100;
  const q=rollMeadowQuality(id,id,()=> (p+.5)/100)??rollForestQuality(id,id,()=> (p+.5)/100);
  const item=roll(rng)[0];
  assert.equal(item.id,id);
  assert.equal(item.grade,q.options.length+1);
 }
 total+=chance;
}
assert.equal(total,24);
assert.deepEqual(roll(()=>.999).map(i=>i.id),['mat.slime-jelly']);
assert.equal(roll(()=>0).length,6);
for(const [n,want] of [[.00499,true],[.005,false]]) {
 let i=0;assert.equal(roll(()=>i++?n:.99).some(i=>i.id==='ring.amber'),want);
}
console.log({items:13,hands:total,tenFights:1-.94**10,ringTen:1-.995**10,averageCoins:ev});

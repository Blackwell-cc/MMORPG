import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {test} from 'node:test';
import boss from './boss.json' with {type:'json'};
import {createLoot} from './loot.mjs';
import {EQUIP_SLOTS,allowsEquipment} from '../../../../packages/shared/src/data/equipment.ts';
import {OPTIONS} from '../../../../packages/shared/src/data/meadow-quality.ts';
import {consumableOf} from '../../../../packages/shared/src/data/consumables.ts';
import {SELL_PRICES} from '../../../../packages/shared/src/data/shop.ts';
import {noviceCombat} from '../../../../packages/shared/src/rules/novice.ts';
const rules=rng=>createLoot(boss.reward,OPTIONS,rng);
const all=rules(()=>0);
test('all 13 distinct results can coincide, fragment always present',()=>{
 assert.equal(new Set(all.roll("max").map(l=>l.itemTypeId)).size,13);
 assert.deepEqual(rules(()=>.999999).roll('min').map(l=>l.key),['fragment']);
 for(const item of all.items){
  if(item.icon)assert(existsSync(new URL(item.icon,import.meta.url)));
  else assert.equal(SELL_PRICES[item.id],item.sell);
  if(item.chancePct===100)continue;
  const threshold=item.chancePct/100;
  const found=x=>rules(()=>x).roll("edge").some(l=>l.key===item.key);
  assert(found(threshold-.000001));assert(!found(threshold+.000001));
 }
});
test('existing slots, roles and level checks, actual character stats',()=>{
 for(const job of ['warrior','archer','mage','novice']){
  const worn={};
  for(const line of all.roll(job).filter(l=>l.quality)){
   const d=all.byKey[line.key];
   assert(EQUIP_SLOTS.includes(d.slot));
   assert(!all.canEquip(line.key,job,9));
   if(!all.canEquip(line.key,job,10))continue;
   assert(allowsEquipment(d,job));assert(!worn[d.slot]);worn[d.slot]=line;
  }
  const base=noviceCombat(12,job,{}),stats=noviceCombat(12,job,{},all.totals(worn));
  assert(stats.maxHp>base.maxHp && stats.def>base.def);
  if(job==='novice')assert(!worn['right-hand']);
  else {
   assert.equal(all.byKey[worn['right-hand'].key].role,job);
   assert(job==='mage'?stats.matk>base.matk:stats.atk>base.atk);
  }
 }
});
test('each exchange deducts its cost and rolls unique affixes',()=>{
 for(const d of all.items.filter(x=>x.slot)){
  assert.equal(all.exchange(d.key,d.exchangeCost-1,'bad'),null);
  for(const [i,r] of [0,.60,.85].entries()){
   const {remaining,line}=rules(()=>r).exchange(d.key,d.exchangeCost,'sample');
   assert.equal(remaining,0);assert.equal(line.quality.options.length,i);
   assert.equal(new Set(line.quality.options.map(o=>o.id)).size,i);
  }
 }
});
test('boss conversion recipes produce actual medium potions',()=>{
 for(const [key,prop,amount] of [['berry','heal',100],['bell','mp',80]]){
  assert.equal(all.brew(key,0),null);
  const result=all.brew(key,2);assert.equal(result.remaining,1);
  assert.equal(consumableOf(result.output)[prop],amount);
 }
});

import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {test} from 'node:test';
import boss from './boss.json' with {type:'json'};
import {createLoot} from './loot.mjs';
import {EQUIP_SLOTS,allowsEquipment} from '../../../../packages/shared/src/data/equipment.ts';
import {OPTIONS,CAPS} from '../../../../packages/shared/src/data/meadow-quality.ts';
import {consumableOf} from '../../../../packages/shared/src/data/consumables.ts';
import {SELL_PRICES} from '../../../../packages/shared/src/data/shop.ts';
import {noviceCombat} from '../../../../packages/shared/src/rules/novice.ts';
const rules=rng=>createLoot(boss.reward,OPTIONS,rng,CAPS);
const all=rules(()=>0);
test('all 12 distinct results can coincide, fragment always present',()=>{
 assert.equal(new Set(all.roll("max").map(l=>l.itemTypeId)).size,12);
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
   assert(EQUIP_SLOTS.includes(d.slot)||d.slot==='accessory'&&d.key==='ring');
   assert(!all.canEquip(line.key,job,19));
   if(!all.canEquip(line.key,job,20))continue;
   assert(allowsEquipment(d,job));assert(!worn[d.slot]);worn[d.slot]=line;
  }
  const base=noviceCombat(20,job,{}),stats=noviceCombat(20,job,{},all.totals(worn));
  assert(stats.maxHp>base.maxHp && stats.def>base.def);
  if(job==='novice')assert(!worn['right-hand']);
  else {
   assert.equal(all.byKey[worn['right-hand'].key].role,job);
   assert(job==='mage'?stats.matk>base.matk:stats.atk>base.atk);
  }
 }
});
test('each exchange deducts its cost and rolls unique affixes',()=>{
 for(const d of all.items.filter(x=>x.exchangeCost)){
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

test('only boss-specific drops, rare accessory cannot be exchanged',()=>{
  const ring=all.byKey.ring;
  assert.equal(ring.chancePct,.05);
  assert.equal(all.exchange("ring",99999,"attempt"),null);
  assert(!all.items.some(x=>["mat.slime-jelly","ring.amber"].includes(x.id)));
  assert.equal(all.items.filter(x=>x.slot).length,7);
  assert(all.items.filter(x=>x.slot).every(x=>x.itemLevel===20));
  assert(all.items.filter(x=>x.hand).every(x=>x.chancePct===5));
  assert.deepEqual(all.totals({accessory:all.sample('ring')}),{stats:{vit:4,luk:3},hp:60,mp:35,bonus:{break:300}});
});
test('armor, weapon and ring use distinct slots, thresholds and caps',()=>{
  const worn={accessory:all.sample("ring")};
  assert.equal(all.setCount(worn),0);
  for(const key of ["crown","cuirass","breeches","bow"]){
    worn[all.byKey[key].slot]=all.sample(key);
    const n=all.setCount(worn);
    assert.deepEqual(all.totals(worn).bonus,{break:n>=4?450:300,...n>=2&&{guard:100},...n>=3&&{damage:100}});
  }
  worn["right-hand"]=all.sample("staff");
  assert.equal(all.setCount(worn),4);
  delete worn.accessory;
  assert.equal(all.totals(worn).bonus.break,150);
  delete worn.legs;
  assert.equal(all.totals(worn).bonus.break,undefined);
  worn.head.quality.options=[{id:'damage',value:480}];
  assert.equal(all.totals(worn).bonus.damage,CAPS.damage);
});
test('boss premium compared to Level 20 standard gear',async()=>{
 const {FOREST_GEAR}=await import('../../../../packages/shared/src/data/field-catalog.ts');
 for(const [key,id,stat,extra] of [
  ['crown','fs-slate-helm','def',1],['cuirass','fs-slate-vest','def',1],['breeches','fs-slate-legs','def',1],
  ['sword','fs-ember-blade','atk',2],['staff','fs-ember-staff','matk',2],['bow','fs-ember-bow','atk',2]
 ]){
   const base=FOREST_GEAR.find(x=>x.id===id);
   assert.equal(base.level,20);
   assert.equal(all.byKey[key].bonus[stat],base.bonus[stat]+extra);
 }
});

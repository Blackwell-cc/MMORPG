// Deterministic interval checks. This is NOT a live loot grant.
import {rollDrops,dropOdds} from '../../../packages/shared/src/rules/combat.ts';
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const file=p=>new URL(p,import.meta.url),json=p=>JSON.parse(readFileSync(file(p)));
const {profiles,gear,sets}=json('../drops/plan.json'),bindings=json('../fit/bindings.json');
const records=[],byId=new Map(bindings.map(b=>[b.id,b]));
assert.equal(byId.size,10);assert.equal(profiles.length,21);
for(const p of profiles){
 const odds=dropOdds(p.table,p.level);
 let sum=0;
 for(const row of p.table){
  const id=row.itemTypeId,rate=p.results.find(v=>v.id===id).rate;
  assert.ok(Math.abs(odds.get(id)-rate)<1e-10);
  const mid=sum+row.chance/2;sum+=row.chance;
  const rolls=[mid,0];
  const loot=rollDrops(p.table,()=>rolls.shift(),p.level);
  assert.deepEqual(loot,[{itemTypeId:id,qty:1}]);
  const b=byId.get(loot[0].itemTypeId);
  if(row.pool==='equipment'){
   assert.ok(b&&p.level>=50);
   const item=gear.find(g=>g.id===id);
   assert.equal(item.classTier,2);
   for(const key of ['slot','branch','level','name'])assert.equal(item[key],b[key]);
   for(const part of b.parts)assert.ok(readFileSync(file('../fit/parts/'+part+'.png')).length>100);
  }
  records.push({monster:p.monster,level:p.level,id,rate,...(b?{branch:b.branch,slot:b.slot}:{})});
 }
 assert.ok(sum<1);
 assert.deepEqual(rollDrops(p.table,()=>.999999,p.level),[]);
}
assert.equal(new Set(records.filter(v=>v.slot).map(v=>v.id)).size,10);
const loadouts=sets.map(s=>{
 const collected=records.filter(r=>r.branch===s.branch);
 const worn=Object.fromEntries(collected.map(v=>[v.slot,v.id]));
 assert.equal(Object.keys(worn).length,5);
 assert.deepEqual(s.tiers.map(t=>t.count),[3,4,5]);
 return {branch:s.branch,worn};
});
writeFileSync(file('loot.json'),JSON.stringify({profiles:profiles.length,loadouts,records},null,2)+'\n');
console.log(profiles.length+' profiles / '+records.length+' picks / 10 gear bindings');

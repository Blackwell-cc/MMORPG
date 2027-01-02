import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {SUN_TYPES,SUN_SPECIES} from '@upclass/shared/data/sun-monsters.ts';
import {SUN_GEAR,SUN_ITEMS} from '@upclass/shared/data/sun-gear.ts';
import {wildCrowdPlans} from '@upclass/shared/data/wild-crowd.ts';
import {fieldDrops} from '@upclass/shared/rules/assassin-drops.ts';
import {dropOdds} from '@upclass/shared/rules/combat.ts';
import {allowsEquipment,activeEquipment,equipmentOf} from '@upclass/shared/data/equipment.ts';
import {gearSets} from '@upclass/shared/rules/gear-sets.ts';
import {rollForestQuality} from '@upclass/shared/data/meadow-quality.ts';

const plan=JSON.parse(fs.readFileSync(new URL('../../../../coord/sun-ruins-52/balance.json',import.meta.url),'utf8'));
const drops=JSON.parse(fs.readFileSync(new URL('../../../../coord/sun-ruins-52/drops/plan.json',import.meta.url),'utf8'));
const map='sun-ruins-01';

test('W-02 · roster and unique homes',()=>{
 const sites=wildCrowdPlans(map);
 assert.equal(sites.length,246);
 assert.equal(new Set(sites.map(s=>s.id)).size,246);
 assert.deepEqual(new Set(sites.map(s=>s.def.typeId)),new Set(SUN_TYPES.map(t=>t.typeId)));
 assert.equal(SUN_SPECIES.length,6);
 assert.equal(SUN_TYPES.length,18);
});
test('W-02 · exact approved health shield hit EXP and final odds for all 18 levels',()=>{
 const found=new Set();
 for(const def of SUN_TYPES){
  const row=plan.rows.find(r=>'sr-'+r.key===def.codexKey&&r.level===def.level);
  assert.deepEqual([def.maxHp,def.shield.max,def.exp,def.shield.stunMs,def.shield.bonusPct],[row.hp,row.shield,row.exp,row.stunMs,row.bonusPct],def.typeId);
  assert.deepEqual(def.attackCycle[0].move.beats.map(b=>b.damage),row.beats);
  const expected=drops.profiles.find(p=>SUN_SPECIES[p.i].key===def.codexKey&&p.level===def.level).results;
  const odds=dropOdds(fieldDrops(map,def),def.level);
  assert.equal(odds.size,expected.length);
  for(const r of expected){const id=r.id.replace(/^draft-/,'');found.add(id);assert.ok(Math.abs(odds.get(id)-r.rate)<1e-10,id)}
 }
 assert.equal(found.size,35);assert.equal(SUN_ITEMS.length,34);
});


test('W-02 · set thresholds, classes, random options and grades',()=>{
 for(const [idx,role] of ['mage','lion-knight'].entries()){
  const gear=SUN_GEAR.filter(g=>g.level===45+5*idx),family=idx?'solarlion':'solarscribe';
  assert.equal(gear.length,5);
  for(const g of gear){
   assert.equal(equipmentOf(g.id).minLevel,g.level);
   for(const who of ['mage','cleric','warrior','archer','assassin','lion-knight','berserker','novice']){
    assert.equal(!!activeEquipment(g.slot,g.id,who),who===role || (who==='cleric'&&!idx&&g.slot.endsWith('hand')),who+' '+g.id);
   }
   const counts={};
   for(let i=0;i<100;i++){
    const q=rollForestQuality(g.id,'test',()=>(i+.5)/100);
    counts[q.grade]=(counts[q.grade]??0)+1;
    assert.equal(q.options.length,new Set(q.options.map(o=>o.id)).size);
   }
   assert.deepEqual(counts,{common:59,uncommon:25,rare:11,epic:3,legendary:2});
  }
  for(let mask=0;mask<32;mask++){
   const worn=gear.filter((_,j)=>mask&(1<<j)).map(g=>({slot:g.slot,itemTypeId:g.id}));
   const count=worn.length-(!idx&&(mask&24)===24?1:0);
   const set=gearSets(worn,family,role);
   assert.equal(set.counts[family],count);
   assert.equal(set.active,count>=2+idx?family:null);
   if(mask===31)assert.deepEqual(set.bonus,drops.sets[idx].total);
  }
 }
});
test('W-02 · saved bag survives a SQLite reopen, exclusive equipment stays locked',async t=>{
 const {tempSaves}=await import('../persistence/temp-save.ts');
 const {rollDropQuality}=await import('@upclass/shared/data/meadow-quality.ts');
 const temp=tempSaves(t);
 let svc=temp.open({sqlite:{checkpointWorker:false}});
 const playerId=(await svc.save.loadOrCreatePlayer('sun-stone-save-probe','Probe')).playerId;
 const ids=['sr-50-head','sr-50-right-hand','sr-45-body','sr-45-left-hand','sr-vine-0','acc-sun-stone'];
 for(const id of ids){
  const quality=rollDropQuality(id,'wc-test:'+id,()=>.995);
  const [drop]=svc.loot.spawnDrops({monsterId:'save:'+id,x:10,y:10,topDamagePlayerId:playerId,now:0,drops:[{itemTypeId:id,qty:1,...(quality?{quality}:{})}]});
  const got=await svc.loot.pickup({requestId:'pick:'+id,playerId,playerX:10,playerY:10,dropId:drop.dropId,now:1});
  assert.ok(got.ok&&got.stack,id);
  if(id.startsWith('sr-50-')||id.startsWith('sr-45-')){
   const denied=await svc.equipment.answer({requestId:'equip:'+id,playerId,kind:'equip',level:99,role:id.startsWith('sr-50-')?'warrior':'archer',stackId:got.stack.stackId,dead:false});
   assert.equal(denied.ok,false,id);
  }
 }
 const before=(await svc.save.getInventory(playerId)).filter(s=>ids.includes(s.itemTypeId));
 assert.equal(before.length,ids.length);
 await svc.save.close();
 svc=temp.open({sqlite:{checkpointWorker:false}});
 const after=(await svc.save.getInventory(playerId)).filter(s=>ids.includes(s.itemTypeId));
 assert.deepEqual(after,before);
 assert.ok(after.filter(s=>s.itemTypeId!=='sr-vine-0').every(s=>s.quality?.grade==='legendary'));
});

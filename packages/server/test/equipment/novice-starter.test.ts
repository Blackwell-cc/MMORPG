import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createDurableServices} from '../../src/persistence/index.ts';
import {ITEM} from '@upclass/shared/data/items.ts';
import {DatabaseSync} from 'node:sqlite';
import {gearStatTotals,emptyGearTotals} from '@upclass/shared/rules/gear-stats.ts';

test('G7.98 default appearance consumes no slot or inventory even on repeat login',async()=>{
 const s=createDurableServices(':memory:');
 try{
  const {playerId}=await s.save.loadOrCreatePlayer('kit','Kit');
  await s.save.loadOrCreatePlayer('kit','Kit');
  const worn=await s.save.getEquipped(playerId);
  assert.deepEqual(gearStatTotals(worn),emptyGearTotals());
  assert.deepEqual(worn,[]);
  assert.deepEqual(await s.save.getInventory(playerId),[]);
 }finally{await s.save.close()}
});

test('G7.98 retire only verified starter rows, once, preserving real equipment and ordinary drops',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'kit-archive-')),file=join(dir,'trial.sqlite');
 let s=createDurableServices(file);
 try{
  const {playerId}=await s.save.loadOrCreatePlayer('old','Old');
  await s.save.close();
  const db=new DatabaseSync(file);
  db.prepare("INSERT INTO applied_rewards VALUES(?, 'starter-kit:novice-b:v1',0,99)").run(playerId);
  const wear=db.prepare("INSERT INTO equipped_items(player_id,slot,stack_id,item_type_id,created_at,equipped_at) VALUES(?,?,?,?,99,100)");
  wear.run(playerId,'legs','baseLegs',ITEM.novicePants);
  wear.run(playerId,'body','real',ITEM.travelerOutfit);
  const bag=db.prepare("INSERT INTO item_stacks(stack_id,player_id,item_type_id,qty,created_at) VALUES(?,?,?,1,?)");
  bag.run('baseShirt',playerId,ITEM.noviceShirt,99);
  bag.run('other',playerId,ITEM.noviceShirt,120);
  db.close();
  s=createDurableServices(file);
  for(let i=0;i<2;i++)await s.save.loadOrCreatePlayer('old','Old');
  assert.deepEqual((await s.save.getEquipped(playerId)).map(i=>i.stackId),['real']);
  assert.deepEqual((await s.save.getInventory(playerId)).map(i=>i.stackId),['other']);
  const audit=new DatabaseSync(file,{readOnly:true});
  try{assert.deepEqual(audit.prepare("SELECT original_row FROM novice_outfit_archive ORDER BY stack_id").all().map(x=>JSON.parse(String(x.original_row)).stack_id),['baseLegs','baseShirt'])}finally{audit.close()}
 }finally{await s.save.close();rmSync(dir,{recursive:true,force:true})}
});

test('G7.89: the same garments can be picked up as real drops and equipped by every class',async()=>{
 const s=createDurableServices(':memory:');
 try{
  for(const role of ['novice','warrior','mage','archer'] as const){
   const {playerId}=await s.save.loadOrCreatePlayer(role,role);
   for(const itemTypeId of [ITEM.noviceShirt,ITEM.novicePants]){
    const [drop]=s.loot.spawnDrops({monsterId:'qa',x:0,y:0,topDamagePlayerId:playerId,now:0,drops:[{itemTypeId,qty:1}]});
    assert.equal((await s.loot.pickup({requestId:crypto.randomUUID(),playerId,playerX:0,playerY:0,dropId:drop!.dropId,now:1})).ok,true);
    const item=(await s.save.getInventory(playerId)).find(x=>x.itemTypeId===itemTypeId)!;
    assert.equal((await s.equipment.answer({requestId:crypto.randomUUID(),playerId,role,kind:'equip',stackId:item.stackId,level:1,dead:false})).ok,true);
   }
   assert.equal((await s.save.getEquipped(playerId)).length,2);
   assert.deepEqual(await s.save.getInventory(playerId),[]);
  }
 }finally{await s.save.close()}
});

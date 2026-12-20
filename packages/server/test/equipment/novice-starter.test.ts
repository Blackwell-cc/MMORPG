import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createDurableServices} from '../../src/persistence/index.ts';
import {ITEM} from '@upclass/shared/data/items.ts';
import {DatabaseSync} from 'node:sqlite';
import {BAG_MAX_STACKS} from '@upclass/shared/data/bag-cap.ts';
import {gearStatTotals,emptyGearTotals} from '@upclass/shared/rules/gear-stats.ts';

test('G7.89: starter kit is opt-in, consists of two actual equipped items, survives reopen without regrant',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'novice-kit-')),file=join(dir,'save.sqlite');
 let s=createDurableServices(file);
 try{
  const {playerId}=await s.save.loadOrCreatePlayer('kit','Kit');
  assert.deepEqual(await s.save.getEquipped(playerId),[]);
  await s.save.close();s=createDurableServices(file,{sqlite:{noviceStarterKit:true}});
  await s.save.loadOrCreatePlayer('kit','Kit');
  const worn=await s.save.getEquipped(playerId);
  assert.deepEqual(gearStatTotals(worn),emptyGearTotals());
  assert.deepEqual(worn.map(x=>[x.slot,x.itemTypeId]),[['body',ITEM.noviceShirt],['legs',ITEM.novicePants]]);
  assert.deepEqual(await s.save.getInventory(playerId),[]);
  await s.save.commitUnequip({playerId,requestId:'off',slot:'body',maxBagStacks:100});
  await s.save.close();s=createDurableServices(file,{sqlite:{noviceStarterKit:true}});
  await s.save.loadOrCreatePlayer('kit','Kit');
  assert.equal((await s.save.getEquipped(playerId)).length,1);
  assert.equal((await s.save.getInventory(playerId))[0]?.stackId,worn[0]?.stackId);
  await s.save.loadOrCreatePlayer('kit','Kit');
  assert.equal((await s.save.getInventory(playerId)).length,1);
 }finally{await s.save.close();rmSync(dir,{recursive:true,force:true})}
});

test('G7.89: a full old bag defers the complete kit until space is available',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'novice-full-')),file=join(dir,'save.sqlite');
 let s=createDurableServices(file);
 try{
  const {playerId}=await s.save.loadOrCreatePlayer('full','Full');
  await s.save.commitBuy({requestId:'give',playerId,npcId:'qa',itemTypeId:ITEM.travelerOutfit,qty:1,unitPrice:0,bagRules:{maxBagStacks:200,maxStackQty:1,stackable:true}});
  const [item]=await s.save.getInventory(playerId);
  await s.save.commitEquip({requestId:'wear',playerId,stackId:item!.stackId,judge:()=> 'body',maxBagStacks:200});
  await s.save.close();
  const fixture=new DatabaseSync(file);
  try{const q=fixture.prepare('INSERT INTO item_stacks(stack_id,player_id,item_type_id,qty,created_at) VALUES(?,?,?,?,?)');for(let i=0;i<BAG_MAX_STACKS;i++)q.run('full-'+i,playerId,ITEM.slimeJelly,1,0)}finally{fixture.close()}
  s=createDurableServices(file,{sqlite:{noviceStarterKit:true}});
  await s.save.loadOrCreatePlayer('full','Full');
  assert.equal((await s.save.getEquipped(playerId)).length,1,'no partial pants grant');
  assert.equal((await s.save.getInventory(playerId)).length,BAG_MAX_STACKS);
  await s.save.close();
  const free=new DatabaseSync(file);try{free.prepare('DELETE FROM item_stacks WHERE stack_id=?').run('full-0')}finally{free.close()}
  s=createDurableServices(file,{sqlite:{noviceStarterKit:true}});
  await s.save.loadOrCreatePlayer('full','Full');
  assert.equal((await s.save.getInventory(playerId)).length,BAG_MAX_STACKS);
  assert.ok((await s.save.getInventory(playerId)).some(x=>x.itemTypeId===ITEM.noviceShirt));
  assert.ok((await s.save.getEquipped(playerId)).some(x=>x.itemTypeId===ITEM.novicePants));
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

test('G7.89: an occupied body slot is preserved and the starter shirt goes into the bag',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'novice-old-')),file=join(dir,'save.sqlite');
 let s=createDurableServices(file);
 try{
  const {playerId}=await s.save.loadOrCreatePlayer('old','Old');
  await s.save.commitBuy({requestId:'give',playerId,npcId:'qa',itemTypeId:ITEM.travelerOutfit,qty:1,unitPrice:0,bagRules:{maxBagStacks:100,maxStackQty:1,stackable:true}});
  const [item]=await s.save.getInventory(playerId);
  await s.save.commitEquip({requestId:'wear',playerId,stackId:item!.stackId,judge:()=> 'body',maxBagStacks:100});
  await s.save.close();s=createDurableServices(file,{sqlite:{noviceStarterKit:true}});
  await s.save.loadOrCreatePlayer('old','Old');
  assert.equal((await s.save.getEquipped(playerId)).find(x=>x.slot==='body')?.itemTypeId,ITEM.travelerOutfit);
  assert.equal((await s.save.getInventory(playerId))[0]?.itemTypeId,ITEM.noviceShirt);
  assert.equal((await s.save.getEquipped(playerId)).find(x=>x.slot==='legs')?.itemTypeId,ITEM.novicePants);
 }finally{await s.save.close();rmSync(dir,{recursive:true,force:true})}
});

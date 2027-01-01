import { test } from "node:test";
import assert from "node:assert/strict";
import { Accounts } from "../../src/auth/accounts.ts";
import { ITEM } from "@upclass/shared/data/items.ts";
import { boostId } from "@upclass/shared/boosts.ts";
import { equipmentOf } from "@upclass/shared/data/equipment.ts";
import { ACCOUNT_STORAGE_FEE, ACCOUNT_STORAGE_SLOTS } from "@upclass/shared/data/storage.ts";
import { rollForestQuality } from "@upclass/shared/data/meadow-quality.ts";
import { tempSaves } from "../persistence/temp-save.ts";

const near={place:null} as const;
test("G8.48 account storage quest, fee, sharing, isolation, item rules, concurrent revisions, capacity and persistence",async t=>{
  const f=tempSaves(t);let s=f.open({sqlite:{checkpointWorker:false}});let accounts=new Accounts(f.file);const db=accounts.db;
  for(const id of ["family","stranger"])db.prepare("INSERT INTO login_accounts VALUES(?,?,?,?)").run(id,id,"unused",1);
  const player=async(key:string,level:number,job:string)=>{
    const row=await s.save.loadOrCreatePlayer(key,key);
    db.prepare("UPDATE players SET name_chosen=1,level=?,job_id=? WHERE player_id=?").run(level,job,row.playerId);
    return row.playerId;
  };
  const a=await player("account.family.main",30,"warrior"),b=await player("account.family.extra",30,"mage"),low=await player("account.family.third",1,"novice"),other=await player("account.stranger.main",35,"warrior");
  const legacy=await player("legacy-vault",30,"warrior");db.prepare("INSERT INTO login_characters VALUES(?,?,?,?,?)").run("family","warrior","main","legacy-vault","legacy-vault");
  let seq=0;
  const give=(id:string,type:string,qty:number,locked=0,quality?:unknown,forge=0)=>{
    const stack=`vault-item-${++seq}`;
    db.prepare("INSERT INTO item_stacks(stack_id,player_id,item_type_id,qty,created_at,locked,quality_json) VALUES(?,?,?,?,?,?,?)").run(stack,id,type,qty,Date.now(),locked,quality?JSON.stringify(quality):null);
    if(forge)db.prepare("INSERT INTO forge_levels VALUES(?,?)").run(stack,forge);
    return stack;
  };
  const access=(id:string,action:"start"|"unlock",requestId=`access-${++seq}`,place=near.place)=>s.storage.answer({requestId,playerId:id,kind:"access",action,qty:0,place});
  const snap=async(id:string)=>(await s.storage.snapshot(id)).account!;
  const deposit=async(id:string,stackId:string,qty:number,scope:"character"|"account"="account",requestId=`deposit-${++seq}`,rev?:number)=>s.storage.answer({requestId,playerId:id,kind:"deposit",stackId,qty,scope,expectedRevision:rev??(await snap(id)).revision,...near});
  const withdraw=async(id:string,slot:number,qty:number,scope:"character"|"account"="account",requestId=`withdraw-${++seq}`,rev?:number)=>s.storage.answer({requestId,playerId:id,kind:"withdraw",slot,qty,scope,expectedRevision:rev??(await snap(id)).revision,...near});
  const wallet=async(id:string)=>(await s.save.getInventory(id)).find(i=>i.itemTypeId===ITEM.coin)?.qty??0;
  const count=async(id:string,type:string)=>(await s.save.getInventory(id)).filter(i=>i.itemTypeId===type).reduce((sum,i)=>sum+i.qty,0);
  try{
    assert.equal((await snap(a)).maxSlots,ACCOUNT_STORAGE_SLOTS);
    assert.equal((await access(low,"start")).reason,"account-level");
    assert.equal((await access(a,"unlock")).reason,"account-quest");
    const starter=give(a,ITEM.slimeJelly,3);
    assert.equal(await s.storage.introduce(a),true);
    assert.equal((await deposit(a,starter,1)).reason,"account-locked");
    assert.equal((await access(a,"start")).ok,true);
    assert.equal((await snap(a)).quest,1);
    assert.equal((await deposit(a,starter,1,"character")).ok,true);
    assert.equal((await snap(a)).quest,2);
    assert.equal((await withdraw(a,0,1,"character")).ok,true);
    assert.equal((await snap(a)).quest,3);
    await s.save.refundCoins!(a,"coins1",ACCOUNT_STORAGE_FEE-1);
    assert.equal((await access(a,"unlock")).reason,"account-coins");
    assert.equal(await wallet(a),ACCOUNT_STORAGE_FEE-1);
    await s.save.refundCoins!(a,"coins2",1);
    assert.equal((await access(a,"unlock","unlock-once")).ok,true);
    assert.equal((await access(a,"unlock","unlock-once")).ok,true);
    assert.equal(await wallet(a),0);
    assert.equal((await snap(b)).unlocked,true);assert.equal((await snap(legacy)).unlocked,true);
    assert.equal((await snap(other)).unlocked,false);
    const potion=give(a,ITEM.hpPotionM,10);
    const r=await snap(a);
    assert.equal((await deposit(a,potion,10,"account","potion-once",r.revision)).ok,true);
    assert.equal((await deposit(a,potion,10,"account","potion-once",r.revision)).ok,true);
    assert.equal((await snap(b)).stacks[0]!.qty,10);
    assert.equal((await withdraw(low,0,1)).reason,"account-level");
    assert.equal((await withdraw(other,0,1)).reason,"account-locked");
    assert.equal((await withdraw(b,0,1,"account","stale",r.revision)).reason,"account-stale");
    const current=await snap(b);assert.equal((await withdraw(b,0,5,"account","withdraw-once",current.revision)).ok,true);
    assert.equal((await withdraw(b,0,5,"account","withdraw-once",current.revision)).ok,true);
    assert.equal(await count(a,ITEM.hpPotionM),0);assert.equal(await count(b,ITEM.hpPotionM),5);assert.equal((await snap(a)).stacks[0]!.qty,5);
    assert.equal((await deposit(a,give(a,boostId("base",true),1),1)).reason,"bound");
    assert.equal((await deposit(a,give(a,ITEM.hpPotionS,1),1)).reason,"account-item");
    assert.equal((await deposit(a,give(a,ITEM.hpPotionM,1,1),1)).reason,"locked");
    const sword="wtfb-sword";assert.ok(equipmentOf(sword)!.minLevel>30);
    const quality=rollForestQuality(sword,"vault-quality",()=>0);
    const gear=give(a,sword,1,0,quality,4);
    assert.equal((await deposit(a,gear,1)).ok,true);
    const gearSlot=(await snap(a)).stacks.find(i=>i.itemTypeId===sword)!;
    assert.equal(gearSlot.forgeLevel,4);assert.deepEqual(gearSlot.quality,quality);
    assert.equal((await withdraw(b,gearSlot.slot,1)).reason,"item-level");
    db.prepare("UPDATE players SET level=40 WHERE player_id IN (?,?)").run(a,b);
    assert.equal((await withdraw(b,gearSlot.slot,1)).reason,"item-class");
    assert.equal((await withdraw(a,gearSlot.slot,1)).ok,true);
    const returned=(await s.save.getInventory(a)).find(i=>i.itemTypeId===sword)!;
    assert.equal(returned.forgeLevel,4);assert.deepEqual(returned.quality,quality);
    for(let i=1;i<ACCOUNT_STORAGE_SLOTS;i++)assert.equal((await deposit(a,give(a,ITEM.travelerSword,1),1)).ok,true);
    assert.equal((await snap(a)).stacks.length,ACCOUNT_STORAGE_SLOTS);
    assert.equal((await deposit(a,give(a,ITEM.travelerSword,1),1)).reason,"storage-full");
    accounts.close();await s.save.close();s=f.open({sqlite:{checkpointWorker:false}});accounts=new Accounts(f.file);
    assert.equal((await snap(a)).stacks.length,ACCOUNT_STORAGE_SLOTS);assert.equal((await snap(b)).quest,3);assert.equal((await snap(legacy)).unlocked,true);assert.equal(await wallet(a),0);
  }finally{accounts.close();await s.save.close();}
});

test("G8.48 account storage refuses a full bag without consuming the vault item or revision",async t=>{
  const f=tempSaves(t),s=f.open({loot:{maxBagStacks:1},sqlite:{checkpointWorker:false}}),accounts=new Accounts(f.file),db=accounts.db;
  try{
    db.prepare("INSERT INTO login_accounts VALUES(?,?,?,?)").run("capacity","capacity","unused",1);
    const id=(await s.save.loadOrCreatePlayer("account.capacity.main","Capacity")).playerId;
    db.prepare("UPDATE players SET name_chosen=1,level=30,job_id='warrior' WHERE player_id=?").run(id);
    db.prepare("INSERT INTO account_storage_access(account_id,quest,unlocked) VALUES(?,3,1)").run("capacity");
    db.prepare("INSERT INTO account_storage_stacks(account_id,slot,item_type_id,qty,created_at,updated_at) VALUES(?,0,?,1,1,1)").run("capacity",ITEM.travelerSword);
    db.prepare("INSERT INTO item_stacks(stack_id,player_id,item_type_id,qty,created_at) VALUES(?,?,?,?,1)").run("capacity-full",id,ITEM.travelerShield,1);
    const msg={kind:"withdraw" as const,scope:"account" as const,playerId:id,slot:0,qty:1,requestId:"full-bag",expectedRevision:0,...near};
    assert.equal((await s.storage.answer(msg)).reason,"bag-full");
    const before=(await s.storage.snapshot(id)).account!;assert.equal(before.revision,0);assert.equal(before.stacks[0]!.qty,1);
    db.prepare("DELETE FROM item_stacks WHERE stack_id=?").run("capacity-full");
    assert.equal((await s.storage.answer(msg)).ok,true);assert.equal((await s.storage.answer(msg)).ok,true);
    const after=(await s.storage.snapshot(id)).account!;assert.equal(after.revision,1);assert.equal(after.stacks.length,0);
    assert.equal((await s.save.getInventory(id)).filter(i=>i.itemTypeId===ITEM.travelerSword).length,1);
  }finally{accounts.close();await s.save.close();}
});

test("Lv10 class introduction and permanent expansions are atomic, one-time and survive restart",async t=>{
  const f=tempSaves(t);let s=f.open({sqlite:{checkpointWorker:false}});let accounts=new Accounts(f.file);
  try{
    const db=accounts.db;
    db.prepare("INSERT INTO login_accounts VALUES(?,?,?,?)").run("expand","expand","unused",1);
    const id=(await s.save.loadOrCreatePlayer("account.expand.main","Expand")).playerId;
    db.prepare("UPDATE players SET name_chosen=1,level=9,job_id='warrior' WHERE player_id=?").run(id);
    const put=(key:string,type:string,qty=1)=>db.prepare("INSERT INTO item_stacks(stack_id,player_id,item_type_id,qty,created_at) VALUES(?,?,?,?,1)").run(key,id,type,qty);
    put("intro-deposit",ITEM.slimeJelly);
    const deposit=()=>s.storage.answer({kind:"deposit",playerId:id,requestId:"intro-deposit",stackId:"intro-deposit",qty:1,...near});
    assert.equal((await deposit()).reason,"personal-locked");
    assert.equal(await s.storage.introduce(id),false);
    db.prepare("UPDATE players SET level=10,job_id='novice' WHERE player_id=?").run(id);
    assert.equal(await s.storage.introduce(id),false);
    db.prepare("UPDATE players SET job_id='warrior' WHERE player_id=?").run(id);
    assert.deepEqual(await Promise.all([s.storage.introduce(id),s.storage.introduce(id)]),[true,false]);
    assert.equal(s.mailbox.summary(id).pending,1);
    const letter=s.mailbox.act(id,{action:"list"})!.page!.messages[0]!;
    assert.deepEqual(letter.items,[{itemTypeId:ITEM.storageExpansion,qty:1}]);
    assert.equal(s.mailbox.act(id,{action:"claim",id:letter.id})!.result!.status,"claimed");
    assert.equal(s.mailbox.act(id,{action:"claim",id:letter.id})!.result!.status,"already-claimed");
    assert.equal((await deposit()).ok,true);
    const use=(itemTypeId:string,requestId:string)=>s.items.use({playerId:id,itemTypeId,requestId,healed:0,hpAfter:100,readyAt:0});
    assert.equal((await s.storage.snapshot(id)).maxSlots,40);
    assert.equal(typeof await use(ITEM.storageExpansion,"expand-storage"),"object");
    assert.equal(typeof await use(ITEM.storageExpansion,"expand-storage"),"object");
    assert.equal((await s.storage.snapshot(id)).maxSlots,45);
    assert.equal((await s.storage.snapshot(id)).account!.maxSlots,20);
    assert.equal(s.save.capacity!(id).bagSlots,150);
    put("bag-expand",ITEM.bagExpansion);
    assert.equal(typeof await use(ITEM.bagExpansion,"expand-bag"),"object");
    assert.equal(typeof await use(ITEM.bagExpansion,"expand-bag"),"object");
    assert.equal(s.save.capacity!(id).bagSlots,155);
    // Existing excess stacks remain readable; adding another equipment slot is refused.
    for(let i=0;i<156;i++)put("old-"+i,ITEM.travelerSword);
    const before=(await s.save.getInventory(id)).filter(i=>i.itemTypeId!==ITEM.coin).length;
    assert.equal(before,156);
    const buy=await s.save.commitBuy({playerId:id,requestId:"overflow",npcId:"qa",itemTypeId:ITEM.travelerSword,qty:1,unitPrice:0,bagRules:{maxStackQty:1,stackable:false,maxBagStacks:150}});
    assert.equal(buy,"bag-full");
    assert.equal((await s.save.getInventory(id)).filter(i=>i.itemTypeId!==ITEM.coin).length,before);
    accounts.close();await s.save.close();s=f.open({sqlite:{checkpointWorker:false}});accounts=new Accounts(f.file);
    assert.deepEqual(s.save.capacity!(id),{bagSlots:155,storageSlots:45,storageIntro:true});
    assert.equal(await s.storage.introduce(id),false);
    assert.equal(s.mailbox.summary(id).pending,0);
  }finally{accounts.close();await s.save.close();}
});

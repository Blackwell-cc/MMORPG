import {DatabaseSync} from "node:sqlite";
import {test} from "node:test";
import assert from "node:assert/strict";
import {tempSaves,memorySaves} from "../persistence/temp-save.ts";
import {ITEM} from "@upclass/shared/data/items.ts";
const town="town-01",field="meadow-01";
const join={kind:"confirm",step:"join-guild"} as const;
const report={kind:"confirm",step:"report-guild"} as const;
async function start(s:any,key="one"){const p=(await s.save.loadOrCreatePlayer(key,"A")).playerId;await s.tutorial.apply(p,join,town);return p;}
async function ready(s:any,p:string){
 for(let i=1;i<=5;i++)await s.tutorial.apply(p,{kind:"kill",typeId:"slime.leaf",key:"kill"+i},field);
 await s.save.commitPickup({playerId:p,requestId:"jelly",dropId:"jelly",itemTypeId:ITEM.slimeJelly,qty:1},{maxBagStacks:40,maxStackQty:99,stackable:true});
 await s.tutorial.apply(p,{kind:"pickup",itemTypeId:ITEM.slimeJelly,qty:1,key:"jelly"},field);
 await s.tutorial.apply(p,{kind:"sell",itemTypeId:ITEM.slimeJelly,qty:1,key:"sale"},town);
}
const qty=(bag:any[],id:string)=>bag.filter(x=>x.itemTypeId===id).reduce((n,x)=>n+x.qty,0);
test("approved rewards persist once under simultaneous turn-ins and restart",async t=>{
 const db=tempSaves(t);let s=db.open(),p=await start(s);await ready(s,p);
 const results=await Promise.all([s.tutorial.apply(p,report,town),s.tutorial.apply(p,report,town)]);
 assert.equal(results.filter(x=>x.kind==="advanced").length,1);
 const state=await s.tutorial.progress(p);assert.deepEqual(state,{level:1,exp:30,jobLevel:1,jobExp:15});
 const bag=await s.save.getInventory(p);assert.equal(qty(bag,ITEM.coin),60);assert.equal(qty(bag,ITEM.hpPotionS),10);assert.equal(qty(bag,ITEM.mpPotionS),10);
 await s.save.close();s=db.open();assert.equal((await s.tutorial.apply(p,report,town)).kind,"none");
 assert.deepEqual(await s.tutorial.progress(p),state);assert.deepEqual(await s.save.getInventory(p),bag);
});
test("full bag rolls back coins EXP and completion; free capacity then retry once",async t=>{
 const db=tempSaves(t);const s=db.open({loot:{maxBagStacks:2}}),p=await start(s);await ready(s,p);
 const before=await s.tutorial.progress(p),bag=await s.save.getInventory(p);
 assert.equal((await s.tutorial.apply(p,report,town)).kind,"bag-full");
 assert.deepEqual(await s.tutorial.progress(p),before);assert.deepEqual(await s.save.getInventory(p),bag);
 assert.equal((await s.tutorial.view(p,town)).step,"report-guild");
 await s.shop.sell({requestId:"sell-jelly",playerId:p,npcId:"town-buyer",itemTypeId:ITEM.slimeJelly,qty:1});
 assert.equal((await s.tutorial.apply(p,report,town)).kind,"advanced");
 assert.equal((await s.tutorial.apply(p,report,town)).kind,"none");
 const granted=await s.save.getInventory(p);
 assert.equal(qty(granted,ITEM.hpPotionS),10);assert.equal(qty(granted,ITEM.mpPotionS),10);assert.equal(qty(granted,ITEM.coin),62);
});
for(const naturalAt of [0,1,3])test("guarantee with natural at "+naturalAt+" credits before equip/buy and resumes after restart",async t=>{
 const db=tempSaves(t);let s=db.open(),p=await start(s);
 for(let i=1;i<=3;i++){const natural=i===naturalAt?2:0;
   const r=await s.tutorial.killLoot(p,"kill"+i,natural);
   if(i===naturalAt){assert.equal(r.consumedNatural,true);assert.equal((await s.tutorial.killLoot(p,"kill"+i,natural)).consumedNatural,true);}
   await s.save.close();s=db.open();
 }
 const drop=await s.tutorial.pendingLoot(p);assert.ok(drop);assert.equal(drop.qty,naturalAt?2:1);
 const other=await start(s,"other");
 const rejected=await s.save.commitPickup({playerId:other,requestId:"steal",dropId:drop.dropId,itemTypeId:ITEM.slimeJelly,qty:drop.qty},{maxBagStacks:40,maxStackQty:99,stackable:true});
 assert.equal(rejected.ok,false);
 const spawn=()=>s.loot.spawnDrops({monsterId:"test",x:0,y:0,topDamagePlayerId:p,now:0,drops:[{itemTypeId:ITEM.slimeJelly,qty:drop.qty,persistentId:drop.dropId,exclusive:true}]});
 spawn();
 const input={playerId:p,requestId:"claim",dropId:drop.dropId,playerX:0,playerY:0,now:1};
 assert.equal((await s.loot.pickup(input)).ok,true);
 // Simulate loss of room's tutorial-fact callback after the durable claim.
 await s.save.close();s=db.open();
 assert.equal(await s.tutorial.pendingLoot(p),undefined);
 assert.equal((await s.save.getQuests(p)).find(x=>x.questId==="guild-journey.picked")?.progress,undefined);
 await s.tutorial.view(p,field);
 assert.equal((await s.save.getQuests(p)).find(x=>x.questId==="guild-journey.picked")?.progress,1);
 assert.equal((await s.loot.pickup(input)).ok,true);
 assert.equal(qty(await s.save.getInventory(p),ITEM.slimeJelly),drop.qty);
 assert.equal((await s.tutorial.killLoot(p,"kill4",0)).pending,undefined);
});
test("before acceptance and duplicate kills cannot advance first three",async t=>{
 const s=memorySaves(t),p=(await s.save.loadOrCreatePlayer("p","A")).playerId;
 assert.equal((await s.tutorial.killLoot(p,"old",2)).pending,undefined);
 await s.tutorial.apply(p,join,town);
 for(let i=0;i<5;i++)await s.tutorial.killLoot(p,"same",0);
 assert.equal(await s.tutorial.pendingLoot(p),undefined);
 await s.tutorial.killLoot(p,"second",0);assert.equal(await s.tutorial.pendingLoot(p),undefined);
 await s.tutorial.killLoot(p,"third",0);assert.equal((await s.tutorial.pendingLoot(p))?.qty,1);
});
test("full bag pickup retains original entitlement across restart and rollback",async t=>{
 const db=tempSaves(t);let s=db.open({loot:{maxBagStacks:1}}),p=await start(s);
 assert.equal((await s.save.commitPickup({playerId:p,requestId:"full-bag",dropId:"filler",itemTypeId:ITEM.hpPotionS,qty:1},{maxBagStacks:1,maxStackQty:99,stackable:true})).ok,true);
 for(let i=0;i<3;i++)await s.tutorial.killLoot(p,"k"+i,0);
 const d=(await s.tutorial.pendingLoot(p))!;
 s.loot.spawnDrops({monsterId:"x",x:0,y:0,topDamagePlayerId:p,now:0,drops:[{itemTypeId:ITEM.slimeJelly,qty:d.qty,persistentId:d.dropId,exclusive:true}]});
 const r=await s.loot.pickup({playerId:p,requestId:"full",dropId:d.dropId,playerX:0,playerY:0,now:1});assert.equal(r.ok,false);
 await s.save.close();s=db.open();assert.deepEqual(await s.tutorial.pendingLoot(p),d);
 assert.equal(qty(await s.save.getInventory(p),ITEM.slimeJelly),0);
});


test("SQLite second-item MP insert failure rolls back HP EXP coins milestone and permits safe retry",async t=>{
 const db=tempSaves(t),s=db.open(),p=await start(s);await ready(s,p);
 const sql=new DatabaseSync(db.file);
 sql.exec("CREATE TRIGGER fail_tutorial_potion BEFORE INSERT ON item_stacks WHEN NEW.item_type_id='potion.mp-s' BEGIN SELECT RAISE(ABORT,'injected reward failure'); END");
 const before=await s.save.getInventory(p);
 await assert.rejects(()=>s.tutorial.apply(p,report,town),/injected reward failure/);
 assert.deepEqual(await s.save.getInventory(p),before);
 assert.deepEqual(await s.tutorial.progress(p),{level:1,exp:0,jobLevel:1,jobExp:0});
 assert.equal((await s.tutorial.view(p,town)).step,"report-guild");
 sql.exec("DROP TRIGGER fail_tutorial_potion");sql.close();
 assert.equal((await s.tutorial.apply(p,report,town)).kind,"advanced");
 assert.equal(qty(await s.save.getInventory(p),ITEM.hpPotionS),10);
 assert.equal(qty(await s.save.getInventory(p),ITEM.mpPotionS),10);
 assert.equal(qty(await s.save.getInventory(p),ITEM.coin),60);
 assert.equal((await s.tutorial.apply(p,report,town)).kind,"none");
});


test("G10.53 incomplete quest grants nothing; legacy completed reward cannot be topped up after restart",async t=>{
 const db=tempSaves(t);let s=db.open(),p=await start(s,"legacy-completed");
 const initial=await s.save.getInventory(p);
 assert.equal((await s.tutorial.apply(p,report,town)).kind,"none");
 assert.deepEqual(await s.save.getInventory(p),initial);
 await ready(s,p);
 const step={playerId:p,questId:"guild-journey",goal:3,bagRules:()=>({maxBagStacks:40,maxStackQty:9999,stackable:true})};
 assert.equal(await s.save.commitQuestStep({...step,expectProgress:1,eventId:"step:hunt-ready"}),"advanced");
 assert.equal(await s.save.commitQuestStep({...step,expectProgress:2,eventId:"step:report-guild",grant:{coins:8,baseExp:30,jobExp:15,items:[{itemTypeId:ITEM.hpPotionS,qty:2}]}}),"advanced");
 const oldBag=await s.save.getInventory(p),oldProgress=await s.tutorial.progress(p);
 assert.equal(qty(oldBag,ITEM.coin),8);assert.equal(qty(oldBag,ITEM.hpPotionS),2);assert.equal(qty(oldBag,ITEM.mpPotionS),0);
 await s.save.close();s=db.open();
 assert.equal((await s.tutorial.view(p,town)).step,"done");
 const attempts=await Promise.all(Array.from({length:5},()=>s.tutorial.apply(p,report,town)));
 assert.ok(attempts.every(r=>r.kind==="none"));
 assert.deepEqual(await s.save.getInventory(p),oldBag);assert.deepEqual(await s.tutorial.progress(p),oldProgress);
});

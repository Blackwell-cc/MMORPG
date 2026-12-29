import {test} from "node:test";
import assert from "node:assert/strict";
import {ITEM} from "@upclass/shared/data/items.ts";
import {TUTORIAL_GOALS,TUTORIAL_QUEST_ID,tutorialCounterId,POTION_SHOP_INTRO_ID,POTION_SHOP_INTRO_ENROLLED} from "@upclass/shared/data/tutorial.ts";
import {SLIME_LEAF} from "@upclass/shared/data/slime.ts";
import type {DurableServices} from "../../src/persistence/index.ts";
import {memorySaves,tempSaves} from "../persistence/temp-save.ts";
const town="town-01",field="meadow-01";
async function ready(s:DurableServices,key:string){
 const id=(await s.save.loadOrCreatePlayer(key,"Tester")).playerId;
 await s.tutorial.apply(id,{kind:"confirm",step:"join-guild"},town);
 for(let n=0;n<TUTORIAL_GOALS.defeat;n++)await s.tutorial.apply(id,{kind:"kill",typeId:SLIME_LEAF.typeId,key:key+n},field);
 // Trusted persisted pickup/sale fixture; this is not a browser hunt.
 for(const counter of ["picked","sold"] as const)await s.save.advanceQuest({playerId:id,questId:tutorialCounterId(counter),goal:1,eventId:key+counter});
 return id;
}
test("G10.72 after first reward: introduce Prim without buying or granting another starter kit",async t=>{
 const s=memorySaves(t),id=await ready(s,"intro");
 assert.equal((await s.tutorial.view(id,town)).potionShopIntro,undefined);
 assert.deepEqual(await s.tutorial.apply(id,{kind:"open-shop",npcId:"potion-seller",key:"before-report"},town),{kind:"none"});
 const report=await s.tutorial.apply(id,{kind:"confirm",step:"report-guild"},town);
 assert.equal(report.kind,"advanced");if(report.kind!=="advanced")throw Error("report");
 assert.equal(report.granted,true);assert.equal(report.completedNow,true);assert.equal(report.view.step,"done");assert.equal(report.view.potionShopIntro,"active");
 const before=await s.save.getInventory(id),growth=await s.tutorial.progress(id);
 const qty=(item:string)=>before.filter(x=>x.itemTypeId===item).reduce((n,x)=>n+x.qty,0);
 assert.equal(qty(ITEM.hpPotionS),10);assert.equal(qty(ITEM.mpPotionS),10);assert.equal(qty(ITEM.coin),60);
 assert.ok(s.mainQuest);assert.notEqual((await s.mainQuest.view(id)).status,"locked","intro never gates main story");
 assert.deepEqual(await s.tutorial.apply(id,{kind:"open-shop",npcId:"town-buyer",key:"wrong-shop"},town),{kind:"none"});
 assert.deepEqual(await s.tutorial.apply(id,{kind:"open-shop",npcId:"potion-seller",key:"wrong-map"},field),{kind:"none"});
 const results=await Promise.all(Array.from({length:5},(_,n)=>s.tutorial.apply(id,{kind:"open-shop",npcId:"potion-seller",key:"visit"+n},town)));
 assert.equal(results.filter(x=>x.kind==="counted").length,1);
 assert.equal((await s.tutorial.view(id,town)).potionShopIntro,"complete");
 assert.deepEqual(await s.save.getInventory(id),before);assert.deepEqual(await s.tutorial.progress(id),growth);
 assert.equal((await s.save.getQuests(id)).find(q=>q.questId===POTION_SHOP_INTRO_ID)?.progress,1);
 assert.deepEqual(await s.tutorial.apply(id,{kind:"confirm",step:"report-guild"},town),{kind:"none"});
});
test("G10.72 active and completed introduction persist through SQLite restart; old completion stays final",async t=>{
 const saves=tempSaves(t);let s=saves.open();const id=await ready(s,"restart");
 await s.tutorial.apply(id,{kind:"confirm",step:"report-guild"},town);const before=await s.save.getInventory(id);
 await s.save.close();s=saves.open();assert.equal((await s.tutorial.view(id,town)).potionShopIntro,"active");
 await s.tutorial.apply(id,{kind:"open-shop",npcId:"potion-seller",key:"first-open"},town);
 await s.save.close();s=saves.open();const view=await s.tutorial.view(id,town);
 assert.equal(view.potionShopIntro,"complete");assert.equal(view.justFinished,undefined);
 assert.deepEqual(await s.tutorial.apply(id,{kind:"open-shop",npcId:"potion-seller",key:"first-open"},town),{kind:"none"});
 assert.deepEqual(await s.save.getInventory(id),before);
 const old=(await s.save.loadOrCreatePlayer("legacy","Old")).playerId;
 for(let n=0;n<3;n++)await s.save.advanceQuest({playerId:old,questId:TUTORIAL_QUEST_ID,goal:3,eventId:"old"+n});
 assert.equal((await s.tutorial.view(old,town)).step,"done");assert.equal((await s.tutorial.view(old,town)).potionShopIntro,undefined);
 assert.ok(!(await s.save.getQuests(old)).some(q=>q.questId===POTION_SHOP_INTRO_ENROLLED));
});

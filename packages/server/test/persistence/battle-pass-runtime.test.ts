import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync,rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { ITEM } from "@upclass/shared/data/items.ts";
import { BP_DAY,type BattlePassState } from "@upclass/shared/battle-pass.ts";
import { ROOM_TOWN,TOWN_MAP_ID } from "@upclass/shared/data/world.ts";
import { createDurableServices } from "../../src/persistence/durable-services.ts";
import { bagRulesOf } from "../../src/shop/shop-service.ts";
import { createServer } from "../../src/app.ts";
import { bootFreePort } from "../rooms/boot-free-port.ts";
import { until } from "../rooms/helpers.ts";

test("Battle Pass durable room: actual kill reward and ground pickup commits, all tiers, bag-full mail and login persistence",async t=>{
 const start=Date.parse("2027-01-04T00:00:00+07:00");let now=start+1000;t.mock.method(Date,"now",()=>now);
 const prior=process.env.UPCLASS_BATTLE_PASS_START;process.env.UPCLASS_BATTLE_PASS_START=new Date(start).toISOString();
 const folder=mkdtempSync(join(tmpdir(),"upclass-pass-test-")),file=join(folder,"save.sqlite");
 let services=createDurableServices(file,{sqlite:{checkpointWorker:false}});const pass=services.battlePass!;
 const db=new DatabaseSync(file);let server:Awaited<ReturnType<typeof bootFreePort>>|undefined;
 try {
   const key="account.battle-qa.main",a=await services.save.loadOrCreatePlayer(key,"BattleQA"),b=await services.save.loadOrCreatePlayer("account.battle-qa.alt","BattleAlt");
   const set=db.prepare("UPDATE players SET level=20,job_id='warrior',job_level=10,name_chosen=1 WHERE player_id=?");set.run(a.playerId);set.run(b.playerId);
   await services.world!.setLastMap(a.playerId,TOWN_MAP_ID);
   for(let week=0;week<4;week++)for(let day=0;day<7;day++){
     now=start+(week*7+day)*BP_DAY+1000;
     for(let i=0;i<40;i++){const key=`pass-${week}-${day}-${i}`,input={playerId:a.playerId,rewardId:key,expGained:1,newLevel:20,newExp:0,battlePassKill:{eventId:key,species:`mob-${i%20}`,monsterLevel:20}};await services.save.applyKillReward(input);if(i===0)await services.save.applyKillReward(input);}
     const pick={playerId:a.playerId,requestId:`req-${week}-${day}`,dropId:`drop-${week}-${day}`,itemTypeId:ITEM.shellShard,qty:15};
     const result=await (services.save as import("../../src/persistence/types.ts").SaveBackend).commitPickup(pick,bagRulesOf()(ITEM.shellShard));assert.equal(result.ok,true);
   }
   assert.equal(pass.state(a.playerId).level,30);assert.equal(pass.state(b.playerId).level,30);
   server=await bootFreePort(createServer(services));const room=await server.createRoom(ROOM_TOWN,{});const sdk=await server.sdk.joinById(room.roomId,{playerKey:key,name:"BattleQA"});const states:BattlePassState[]=[];sdk.onMessage("battlePassState",e=>states.push(e));await sdk.waitForInitialState();sdk.send("battlePassAction",{action:"status"});await until(()=>states.some(s=>s.level===30),"real room pass state");
   sdk.send("battlePassAction",{action:"claim",level:1});await until(()=>states.some(s=>s.result?.levels.includes(1)),"direct claim");
   assert.equal((await services.save.getInventory(a.playerId)).filter(i=>i.itemTypeId===ITEM.hpPotionM).reduce((n,i)=>n+i.qty,0),20);
   await sdk.leave();
   // Fill the other character's weight limit: reward must deliver through mail, with no partial grant.
   db.prepare("INSERT INTO item_stacks(stack_id,player_id,item_type_id,qty,created_at) VALUES(?,?,?,?,?)").run("pass-full",b.playerId,ITEM.shellShard,9999,now);
   const all=pass.act(b.playerId,{action:"claim-all"});assert.equal(all.result!.levels.length,28);assert.equal(all.result!.status,"mailed");assert.equal(pass.act(b.playerId,{action:"claim",level:15,choice:"skill"}).result!.levels[0],15);
   assert.equal(pass.state(a.playerId).claimed.length,30);assert.equal(pass.act(a.playerId,{action:"claim-all"}).result!.status,"already-claimed");
   assert.ok(services.mailbox!.summary(b.playerId).pending>0);assert.equal(pass.act(a.playerId,{action:"premium"}).result!.status,"premium-locked");
   await server.cleanup();await server.shutdown();server=undefined;
   await services.save.close();
   services=createDurableServices(file,{sqlite:{checkpointWorker:false}});
   assert.equal(services.battlePass!.state(a.playerId).claimed.length,30);
   assert.equal(services.battlePass!.state(b.playerId).level,30);
   assert.equal(services.battlePass!.act(b.playerId,{action:"claim-all"}).result!.status,"already-claimed");
 }finally{if(server){await server.cleanup();await server.shutdown();}db.close();await services.save.close();if(prior===undefined)delete process.env.UPCLASS_BATTLE_PASS_START;else process.env.UPCLASS_BATTLE_PASS_START=prior;rmSync(folder,{recursive:true,force:true});}
});

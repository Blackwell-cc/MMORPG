import {test} from "node:test";
import assert from "node:assert/strict";
for(const key of ["UPCLASS_HOLLOWWOOD","UPCLASS_WEST_FIELDS","UPCLASS_CARAVAN_CAMP","UPCLASS_WINDMILL","UPCLASS_AMBER_BRIDGE","UPCLASS_CRYSTAL_CAVERN"])process.env[key]="1";
const [{C2S,S2C},{MAIN_QUEST_DATA,MAIN_QUEST_ACTION},{NPC_BY_ID},{EXP_TO_NEXT},{createServer},{createDurableServices},{bootFreePort},{until},{resetPresence},{resetTransferDesk},{configureTownRoom,resetTownRoomConfig}]=await Promise.all([
 import("@upclass/shared"),import("@upclass/shared/data/main-quests.ts"),import("@upclass/shared/data/npcs.ts"),import("@upclass/shared/data/progression.ts"),
 import("../../src/app.ts"),import("../../src/persistence/index.ts"),import("../rooms/boot-free-port.ts"),import("../rooms/helpers.ts"),import("../../src/world/presence.ts"),import("../../src/world/transfer-desk.ts"),import("../../src/town/config.ts")
]);
test("G10.73 actual Room/SDK routes: select without rewards, require NPC range to accept, retain progress and selection after rejoin",async t=>{
 resetPresence();resetTransferDesk();configureTownRoom({manualClock:{t:3000000},playerSpawnJitter:0});
 const services=createDurableServices(":memory:");const server=await bootFreePort(createServer(services));let sdk:any;
 t.after(async()=>{if(sdk){sdk.reconnection.enabled=false;await sdk.leave(true).catch(()=>{});}await server.shutdown();await services.save.close();resetTownRoomConfig();resetPresence();resetTransferDesk();});
 const key="regional-network",id=(await services.save.loadOrCreatePlayer(key,"Tester")).playerId;
 const legacy=(MAIN_QUEST_DATA as readonly any[]).filter(q=>q.episode<=6);
 for(const [questId,goal]of [["guild-journey",3],...legacy.map(q=>[q.id,2])] as [string,number][])for(let i=0;i<goal;i++)await services.save.advanceQuest({playerId:id,questId,goal,eventId:"fixture"+i});
 await services.save.applyKillReward({playerId:id,rewardId:"level-fixture",expGained:EXP_TO_NEXT.reduce((a,b)=>a+b,0),newLevel:50,newExp:0});await services.world.setLastMap(id,"town-01");
 let room:any=await server.createRoom("town",{});const views:any[]=[],results:any[]=[];
 async function join(){const client:any=await server.sdk.joinById(room.roomId,{playerKey:key,name:"Tester"});client.onMessage("*",(type:any,msg:any)=>{if(type==="mainQuest")views.push(msg);if(type==="mainQuestResult")results.push(msg);});await client.waitForInitialState();await until(()=>views.length>0,"quest join snapshot");return client;}
 sdk=await join();const side=views.at(-1).routes.find((r:any)=>r.category==="regional");assert.ok(side);
 const before=await services.save.getInventory(id),growth=await services.tutorial.progress(id);
 async function action(questId:string,kind:string,requestId:string){const handled=room.waitForMessage(MAIN_QUEST_ACTION);sdk.send(MAIN_QUEST_ACTION,{requestId,questId,action:kind});await handled;await until(()=>results.some(r=>r.requestId===requestId),"result "+requestId);return results.find(r=>r.requestId===requestId);}
 assert.equal((await action(side.questId,"track","choose-side")).ok,true);await until(()=>views.at(-1).lane===side.lane,"selected region");
 assert.deepEqual(await services.save.getInventory(id),before);assert.deepEqual(await services.tutorial.progress(id),growth);
 const me=room.state.players.get(sdk.sessionId);me.x=0;me.y=0;
 assert.equal((await action(side.questId,"accept","far-accept")).reason,"too-far");
 // (G10.97) the quest person stands in the region itself; the guild clerk in town still takes it, as before.
 const v=views.at(-1);assert.equal(NPC_BY_ID.get(v.npc.id)?.mapId,v.npc.mapId);assert.notEqual(v.npc.mapId,"town-01");const npc=NPC_BY_ID.get("guild-clerk")!;me.x=npc.x;me.y=npc.y;
 assert.equal((await action(side.questId,"accept","near-accept")).ok,true);await until(()=>views.at(-1).status==="active","accepted region");
 const accepted=await services.save.getInventory(id);assert.deepEqual(accepted,before,"accept has no early reward");
 sdk.reconnection.enabled=false;await sdk.leave(true);sdk=undefined;await until(()=>room.state.players.size===0,"left");
 room=await server.createRoom("town",{});const seen=views.length;sdk=await join();await until(()=>views.length>seen,"rejoin snapshot");
 assert.equal(views.at(-1).lane,side.lane);assert.equal(views.at(-1).status,"active");assert.equal(views.at(-1).objective.progress,0);
 assert.equal((await action("unknown-region","track","bad-lane")).ok,false);
 assert.deepEqual(await services.save.getInventory(id),before);
});

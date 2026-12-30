import {test} from "node:test";
import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
for(const key of ["UPCLASS_TUTORIAL","UPCLASS_HOLLOWWOOD","UPCLASS_WEST_FIELDS","UPCLASS_CARAVAN_CAMP","UPCLASS_WINDMILL","UPCLASS_AMBER_BRIDGE","UPCLASS_CRYSTAL_CAVERN"])process.env[key]="1";
const [{C2S,S2C},{MAIN_QUEST_ACTION},{FORGE_TUTORIAL_ID:Q},{NPC_BY_ID},{EXP_TO_NEXT},{createServer},{bootFreePort},{until},{resetPresence},{resetTransferDesk},{configureTownRoom,resetTownRoomConfig},{tempSaves}]=await Promise.all([
 import("@upclass/shared"),import("@upclass/shared/data/main-quests.ts"),import("@upclass/shared/data/forge-tutorial.ts"),import("@upclass/shared/data/npcs.ts"),import("@upclass/shared/data/progression.ts"),
 import("../../src/app.ts"),import("../rooms/boot-free-port.ts"),import("../rooms/helpers.ts"),import("../../src/world/presence.ts"),import("../../src/world/transfer-desk.ts"),import("../../src/town/config.ts"),import("../persistence/temp-save.ts")]);
test("G10.80 real TownRoom/SDK: class unlock, NPC range, actual shop forge, refresh, reconnect and reward replay",async t=>{
 resetPresence();resetTransferDesk();configureTownRoom({manualClock:{t:4000000},playerSpawnJitter:0});
 let sdk:any,server:any,raw:DatabaseSync|undefined;
 t.after(async()=>{if(sdk){sdk.reconnection.enabled=false;await sdk.leave(true).catch(()=>{});}await server?.shutdown();raw?.close();resetTownRoomConfig();resetPresence();resetTransferDesk();});
 const saves=tempSaves(t),services=saves.open();raw=new DatabaseSync(saves.file);
 const key="forge-network",id=(await services.save.loadOrCreatePlayer(key,"ForgeTester")).playerId;
 await services.save.applyKillReward({playerId:id,rewardId:"class-level",expGained:EXP_TO_NEXT.slice(0,10).reduce((a,b)=>a+b,0),newLevel:10,newExp:0});
 assert.equal((await services.save.changeFirstClass({playerId:id,requestId:"class",jobId:"warrior",level:10})).ok,true);
 raw.prepare("UPDATE players SET coins=100 WHERE player_id=?").run(id);
 const give=raw.prepare("INSERT INTO item_stacks(stack_id,player_id,item_type_id,qty,created_at) VALUES(?,?,?,?,1)");
 for(const[stack,item,qty]of [["network-sword","weapon.training-sword",1],["network-ore","cv-moss-scarab-material",1],["network-a","hw-thorn-chestnut-material",3],["network-b","hw-longwing-hornet-material",5]] as const)give.run(stack,id,item,qty);
 await services.world.setLastMap(id,"town-01");server=await bootFreePort(createServer(services));let room:any=await server.createRoom("town",{});
 const views:any[]=[],results:any[]=[],forges:any[]=[],interactions:any[]=[];
 async function join(){const c=await server.sdk.joinById(room.roomId,{playerKey:key,name:"ForgeTester"});c.onMessage("*",(type:string,msg:any)=>{if(type==="mainQuest")views.push(msg);if(type==="mainQuestResult")results.push(msg);if(type===S2C.forgeResult)forges.push(msg);if(type===S2C.interaction)interactions.push(msg);});await c.waitForInitialState();await until(()=>views.length>0,"initial forge offer");return c;}
 sdk=await join();assert.equal(views.at(-1).questId,Q);assert.equal(views.at(-1).status,"available");
 const smith=NPC_BY_ID.get("smith")!;const me=room.state.players.get(sdk.sessionId);
 async function action(action:string,requestId:string){const handled=room.waitForMessage(MAIN_QUEST_ACTION);sdk.send(MAIN_QUEST_ACTION,{requestId,questId:Q,action,objectiveKey:"forge-first"});await handled;await until(()=>results.some(r=>r.requestId===requestId),requestId);return results.find(r=>r.requestId===requestId);}
 me.x=0;me.y=0;assert.equal((await action("accept","far")).reason,"too-far");me.x=smith.x;me.y=smith.y;
 assert.equal((await action("accept","accept")).ok,true);assert.equal((await action("interact","fake-success")).reason,"use-forge");
 const open=room.waitForMessage(C2S.interact);sdk.send(C2S.interact,{requestId:"open-smith",targetId:"smith"});await open;await until(()=>interactions.some(e=>e.requestId==="open-smith"),"real smith interaction");
 const paid={requestId:"real-paid",npcId:"smith",stackId:"network-sword",level:0};
 async function forge(){const old=forges.length,handled=room.waitForMessage(C2S.forgeItem);sdk.send(C2S.forgeItem,paid);await handled;await until(()=>forges.length>old,"forge result");return forges.at(-1);}
 const result=await forge();assert.ok(result.ok&&result.success&&result.after===1);await until(()=>views.at(-1).status==="ready","paid forge refreshes quest");
 const bag=await services.save.getInventory(id);assert.equal(bag.find(s=>s.itemTypeId==="currency.coin")?.qty,50);await forge();assert.deepEqual(await services.save.getInventory(id),bag);
 sdk.reconnection.enabled=false;await sdk.leave(true);sdk=undefined;await until(()=>room.state.players.size===0,"leave");room=await server.createRoom("town",{});const prior=views.length;sdk=await join();await until(()=>views.length>prior,"rejoin");assert.equal(views.at(-1).status,"ready");
 const returned=room.state.players.get(sdk.sessionId);returned.x=smith.x;returned.y=smith.y;await forge();assert.deepEqual(await services.save.getInventory(id),bag);
 assert.equal((await action("submit","reward")).ok,true);const after=await services.save.getInventory(id);assert.equal(after.find(s=>s.itemTypeId==="currency.coin")?.qty,110);
 assert.equal((await action("submit","reward-again")).repeated,true);assert.deepEqual(await services.save.getInventory(id),after);
});

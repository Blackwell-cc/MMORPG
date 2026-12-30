import {test,before,after,afterEach} from "node:test";
import assert from "node:assert/strict";
import type {ColyseusTestServer} from "@colyseus/testing";
import {C2S,S2C,type AllocateStatsResult,type ChangeJobResult,type GrowthSnapshot} from "@upclass/shared";
import {ROOM_TOWN,TOWN_MAP_ID} from "@upclass/shared/data/world.ts";
import {createServer} from "../../src/app.ts";
import {createMemoryServices} from "../../src/testing/memory-services.ts";
import {wrapNoviceLab} from "../../src/testing/novice-lab.ts";
import {setNoviceMode} from "../../src/growth/novice-mode.ts";
import {GrowthSeat} from "../../src/growth/room-growth.ts";
import {freshGrowth} from "@upclass/shared/rules/growth.ts";
import {resetFieldRoomConfig} from "../../src/rooms/config.ts";
import {configureEntry,resetEntry} from "../../src/world/entry.ts";
import {getServices} from "../../src/services.ts";
import {expToNextLevel} from "@upclass/shared/data/progression.ts";
import {bootFreePort} from "./boot-free-port.ts";
import {makeRoom,join,until,newRequestId,sendAndWait,metTrainer} from "./helpers.ts";

let server:ColyseusTestServer;
before(async()=>{setNoviceMode(true);server=await bootFreePort(createServer(createMemoryServices(),{wrapRoom:wrapNoviceLab}));});
afterEach(async()=>{resetEntry();resetFieldRoomConfig();await server.cleanup();});
after(async()=>{await server.shutdown();setNoviceMode(false);});
async function setup(){const {room}=await makeRoom(server,{slimes:[],spawn:{x:1000,y:800}});const p=await join(server,room,"novice-"+newRequestId(),"นักฝึก");await until(()=>p.growths.length>0);return{room,p};}

test("real room starts at Novice five-all HP80 MP30 with no free allocations",async()=>{
 const{room,p}=await setup(),g=p.growths.at(-1)!;
 assert.equal(room.state.players.get(p.sessionId)!.maxHp,80);
 assert.equal(room.state.players.get(p.sessionId)!.novice,true);
 assert.equal(room.state.players.get(p.sessionId)!.starterOutfit,true);
 assert.equal(g.jobId,"novice");assert.equal(g.maxMp,30);assert.equal(g.mp,30);assert.equal(g.statPoints,0);
 assert.deepEqual(Object.values(g.stats),[5,5,5,5,5,5]);
 const results:AllocateStatsResult[]=[];p.sdk.onMessage(S2C.allocateStatsResult,m=>results.push(m));
 p.sdk.send(C2S.allocateStats,{requestId:newRequestId(),add:{str:1}});
 await until(()=>results.length>0);assert.equal(results[0]!.reason,"not-enough-points");
});
test("Lv 2 grants exactly three points and Lv 10 has 34 in all, allocations persist and duplicate request IDs charge once",async()=>{
 const{room,p}=await setup();
 const id=newRequestId();p.sdk.send(C2S.noviceLab,{requestId:id,action:"level"});
 await until(()=>room.state.players.get(p.sessionId)!.level===2&&p.growths.at(-1)?.statPoints===3);
 assert.equal(p.growths.at(-1)!.maxMp,34);assert.equal(room.state.players.get(p.sessionId)!.maxHp,86);
 const count=p.growths.length;p.sdk.send(C2S.noviceLab,{requestId:id,action:"level"});
 await until(()=>p.growths.length>count);assert.equal(room.state.players.get(p.sessionId)!.level,2);
 const results:AllocateStatsResult[]=[];p.sdk.onMessage(S2C.allocateStatsResult,m=>results.push(m));
 const requestId=newRequestId();p.sdk.send(C2S.allocateStats,{requestId,add:{str:2,vit:1}});
 await until(()=>results.length>0);assert.equal(results[0]!.growth.stats.str,7);assert.equal(results[0]!.growth.statPoints,0);
 p.sdk.send(C2S.allocateStats,{requestId,add:{str:2,vit:1}});
 await until(()=>results.length>1);assert.equal(results[1]!.repeated,true);assert.equal(results[1]!.growth.stats.str,7);
 p.sdk.send(C2S.noviceLab,{requestId:newRequestId(),action:"to10"});
 await until(()=>room.state.players.get(p.sessionId)!.level===10&&p.growths.at(-1)?.statPoints===25);
 assert.equal(p.growths.at(-1)!.stats.str,7);assert.equal(p.growths.at(-1)!.stats.vit,6);
 assert.equal(p.growths.at(-1)!.maxMp,66);assert.equal(room.state.players.get(p.sessionId)!.maxHp,138);
});
test("opt-in mode never changes the legacy base or mana when disabled",()=>{
 setNoviceMode(false);
 try{const seat=new GrowthSeat({jobId:"hunter-trainee",jobLevel:1,jobExp:0,record:freshGrowth()},1);
 assert.equal(seat.maxMp,120);assert.equal(seat.snapshot(1).stats.str,18);assert.equal(seat.snapshot(1).combat?.profile,undefined);
 }finally{setNoviceMode(true);}
});

test("allocated STR changes a real basic hit through the server damage path",async()=>{
 const {room}=await makeRoom(server,{slimes:[{x:1100,y:800}],spawn:{x:1000,y:800}});
 const p=await join(server,room,"novice-hit-"+newRequestId(),"ฟันทดสอบ");
 p.sdk.send(C2S.noviceLab,{requestId:newRequestId(),action:"level"});
 await until(()=>room.state.players.get(p.sessionId)!.level===2);
 const results:AllocateStatsResult[]=[];p.sdk.onMessage(S2C.allocateStatsResult,m=>results.push(m));
 p.sdk.send(C2S.allocateStats,{requestId:newRequestId(),add:{str:3}});
 await until(()=>results.length>0);assert.equal(results[0]!.growth.combat!.atk,14);
 await sendAndWait(room,p,C2S.attack,{requestId:newRequestId(),kind:"basic",aimX:1100,aimY:800});
 await until(()=>p.actions.some(a=>a.actorId===p.sessionId));
 const action=p.actions.find(a=>a.actorId===p.sessionId)!;
 assert.ok(action.targetId,JSON.stringify({action,player:room.state.players.get(p.sessionId),monster:room.monster("slime-1")?.state}));
 room.advance(Math.max(0,action.resolvesAt-room.now)+100);
 await until(()=>p.hits.some(h=>h.targetKind==="monster"));
 assert.equal(p.hits.find(h=>h.targetKind==="monster")!.damage,25);
});
test("INT allocation grows the real mana cap without refilling current mana",async()=>{
 const {room,p}=await setup();
 p.sdk.send(C2S.noviceLab,{requestId:newRequestId(),action:"level"});
 await until(()=>room.state.players.get(p.sessionId)!.level===2);
 const results:AllocateStatsResult[]=[];p.sdk.onMessage(S2C.allocateStatsResult,m=>results.push(m));
 p.sdk.send(C2S.allocateStats,{requestId:newRequestId(),add:{int:3}});
 await until(()=>results.length>0);const g=results[0]!.growth;
 assert.equal(g.maxMp,40);assert.equal(g.combat!.matk,14);assert.equal(g.combat!.mdef,8);
 assert.equal(g.mp,30);
});

test("a normal monster kill raises Novice level with the same HP MP and point rules",async()=>{
 const key="novice-kill-"+newRequestId(),save=getServices().save;
 const {playerId}=await save.loadOrCreatePlayer(key,"ล่าเลเวล");
 await save.applyKillReward({rewardId:newRequestId(),playerId,expGained:expToNextLevel(1)-1,newLevel:1,newExp:expToNextLevel(1)-1});
 const {room}=await makeRoom(server,{slimes:[{x:1100,y:800}],spawn:{x:1000,y:800}});
 const p=await join(server,room,key,"ล่าเลเวล");room.monster("slime-1")!.state.hp=1;
 await sendAndWait(room,p,C2S.attack,{requestId:newRequestId(),kind:"basic",aimX:1100,aimY:800});
 await until(()=>p.actions.some(a=>a.actorId===p.sessionId));
 const action=p.actions.find(a=>a.actorId===p.sessionId)!;
 room.advance(Math.max(0,action.resolvesAt-room.now)+100);
 await until(()=>p.rewards.some(r=>r.leveledUp)&&p.growths.at(-1)?.statPoints===3);
 const player=room.state.players.get(p.sessionId)!;
 assert.equal(player.level,2);assert.equal(player.maxHp,86);assert.equal(p.growths.at(-1)!.maxMp,34);
 const stored=await save.loadOrCreatePlayer(key,"ล่าเลเวล");assert.equal(stored.level,2);
});

for(const row of [
 {job:"warrior" as const,add:{str:11,vit:6,dex:4},hp:176,mp:71},
 {job:"mage" as const,add:{int:11,dex:6,vit:4},hp:144,mp:96},
 {job:"archer" as const,add:{dex:11,agi:6,vit:4},hp:154,mp:76},
])test(`Lv10 changes into ${row.job}, hands every stat point back and never stacks bonuses (G4.42)`,async()=>{
 const{room,p}=await setup(),answers:ChangeJobResult[]=[];
 p.sdk.onMessage(S2C.changeJobResult,m=>answers.push(m));
 p.sdk.send(C2S.changeJob,{requestId:newRequestId(),jobId:row.job});
 await until(()=>answers.length===1);assert.equal(answers[0]!.reason,"not-ready");
 p.sdk.send(C2S.noviceLab,{requestId:newRequestId(),action:"to10"});
 await until(()=>room.state.players.get(p.sessionId)!.level===10);
 const allocations:AllocateStatsResult[]=[];p.sdk.onMessage(S2C.allocateStatsResult,m=>allocations.push(m));
 p.sdk.send(C2S.allocateStats,{requestId:newRequestId(),add:row.add});
 await until(()=>allocations.length===1);assert.equal(allocations[0]!.ok,true);
 const full=room.state.players.get(p.sessionId)!;assert.equal(full.hp,full.maxHp);
 await metTrainer(room,p);const id=newRequestId();p.sdk.send(C2S.changeJob,{requestId:id,jobId:row.job});
 await until(()=>answers.length===2);const chosen=answers[1]!.growth;
 assert.equal(chosen.jobId,row.job);assert.equal(chosen.statPoints,28);assert.equal(answers[1]!.statsRefunded,28-allocations[0]!.growth.statPoints);assert.equal(chosen.jobLevel,1);
 assert.equal(chosen.combat!.maxHp,row.hp);assert.equal(chosen.maxMp,row.mp);
 assert.equal(Object.values(chosen.stats).reduce((a,b)=>a+b),38,"base 5 each and the class bonus stay");
 assert.deepEqual(chosen.statsAdded,{str:0,agi:0,vit:0,int:0,dex:0,luk:0});
 const state=room.state.players.get(p.sessionId)!;assert.equal(state.maxHp,row.hp);assert.ok(state.hp<=row.hp&&chosen.mp<=row.mp,"HP and MP stay inside the new caps");assert.equal(state.mageTrial,row.job==="mage");assert.equal(state.archerTrial,row.job==="archer");
 assert.equal(state.novice,false);assert.equal(state.starterOutfit,true,"changing jobs keeps the starter clothes");
 state.hp=1;
 p.sdk.send(C2S.changeJob,{requestId:id,jobId:row.job});
 await until(()=>answers.length===3);assert.equal(answers[2]!.repeated,true);assert.equal(answers[2]!.statsRefunded,undefined);
 assert.deepEqual(answers[2]!.growth.stats,chosen.stats);assert.equal(answers[2]!.growth.maxMp,row.mp);
 assert.equal(state.hp,1,"replaying a class request cannot heal the player");
 p.sdk.send(C2S.changeJob,{requestId:newRequestId(),jobId:row.job==="mage"?"warrior":"mage"});
 await until(()=>answers.length===4);assert.equal(answers[3]!.reason,"not-next");
});

test("class change rejects unknown choices, Lv9, dead players and an active attack",async()=>{
 const{room,p}=await setup(),answers:ChangeJobResult[]=[];
 p.sdk.onMessage(S2C.changeJobResult,m=>answers.push(m));
 p.sdk.send(C2S.changeJob,{requestId:newRequestId(),jobId:"admin"});
 await until(()=>answers.length===1);assert.equal(answers[0]!.reason,"unknown-job");
 const player=room.state.players.get(p.sessionId)!;
 player.level=9;p.sdk.send(C2S.changeJob,{requestId:newRequestId(),jobId:"mage"});
 await until(()=>answers.length===2);assert.equal(answers[1]!.reason,"not-ready");
 p.sdk.send(C2S.noviceLab,{requestId:newRequestId(),action:"to10"});await until(()=>player.level===10);
 player.hp=0;p.sdk.send(C2S.changeJob,{requestId:newRequestId(),jobId:"mage"});
 await until(()=>answers.length===3);assert.equal(answers[2]!.reason,"dead");player.hp=80;
 await sendAndWait(room,p,C2S.attack,{requestId:newRequestId(),kind:"basic",aimX:1100,aimY:800});
 await until(()=>p.actions.some(a=>a.actorId===p.sessionId));
 p.sdk.send(C2S.changeJob,{requestId:newRequestId(),jobId:"mage"});
 await until(()=>answers.length===4);assert.equal(answers[3]!.reason,"busy");
 assert.equal(p.growths.at(-1)!.jobId,"novice");
});

test("the town route uses the same persisted class and bonus rules",async()=>{
 const key="novice-town-"+newRequestId();configureEntry({newCharacterMap:TOWN_MAP_ID});
 const room=await server.createRoom(ROOM_TOWN,{}),sdk=await server.sdk.joinById(room.roomId,{playerKey:key,name:"ฝึกเมือง"});
 const growths:GrowthSnapshot[]=[],answers:ChangeJobResult[]=[];
 sdk.onMessage(S2C.growth,m=>growths.push(m));sdk.onMessage(S2C.changeJobResult,m=>answers.push(m));
 sdk.onMessage(S2C.reward,()=>{});sdk.onMessage(S2C.nameRequired,()=>{});sdk.onMessage(S2C.quest,()=>{});sdk.onMessage(S2C.inventory,()=>{});
 await until(()=>growths.length>0);
 sdk.send(C2S.noviceLab,{requestId:newRequestId(),action:"to10"});
 await until(()=>growths.at(-1)!.statPoints===28);
 await metTrainer(room,sdk);sdk.send(C2S.changeJob,{requestId:newRequestId(),jobId:"mage"});
 await until(()=>answers.length===1);
 assert.equal(answers[0]!.ok,true);assert.equal(answers[0]!.growth.jobId,"mage");
 assert.equal(answers[0]!.growth.combat!.maxHp,144);assert.equal(answers[0]!.growth.maxMp,96);
 assert.equal(answers[0]!.growth.statPoints,28);
});

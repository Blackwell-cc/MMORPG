import {setGearEffects} from "../../src/growth/combat-stats.ts";
import {test} from "node:test";
import assert from "node:assert/strict";
import {C2S,S2C,type GrowthSnapshot,type ChangeJobResult} from "@upclass/shared";
import {ROOM_TOWN,TOWN_MAP_ID} from "@upclass/shared/data/world.ts";
import {FIRST_CLASSES} from "@upclass/shared/data/novice.ts";
import {CLASS_TRAINER,CLASS_QUEST_ACTION,CLASS_QUEST_STATE,CLASS_QUEST_RESULT,CLASS_WEAPONS,type ClassQuestView,type ClassQuestResult} from "@upclass/shared/data/class-quest.ts";
import {TOWN_01} from "@upclass/shared/data/maps.ts";
import {compileCollision,isBlocked,emptyCollisionWorld} from "@upclass/shared/rules/collision.ts";
import {createServer} from "../../src/app.ts";
import {tempSaves} from "../persistence/temp-save.ts";
import {bootFreePort} from "../rooms/boot-free-port.ts";
import {until,newRequestId,makeRoom,join,sendAndWait} from "../rooms/helpers.ts";
import {configureTownRoom,resetTownRoomConfig} from "../../src/town/config.ts";
import {resetFieldRoomConfig} from "../../src/rooms/config.ts";
import {setNoviceMode} from "../../src/growth/novice-mode.ts";

for(const jobId of FIRST_CLASSES)test("normal network "+jobId+" requires Nadia trial, changes once, refreshes reward and keeps class on field entry",async t=>{
 let server:Awaited<ReturnType<typeof bootFreePort>>|undefined;t.after(async()=>{await server?.shutdown();resetTownRoomConfig();resetFieldRoomConfig();});
 const prior=setGearEffects(true);t.after(()=>setGearEffects(prior));const fixture=tempSaves(t),s=fixture.open({sqlite:{noviceStarterKit:true,newNoviceProfile:true}});setNoviceMode(false);
 const key="class-network-"+jobId,p=(await s.save.loadOrCreatePlayer(key,"นักฝึก"+jobId)).playerId;
 await s.save.applyKillReward({playerId:p,rewardId:"seed",expGained:2460,newLevel:10,newExp:0});await s.world.setLastMap(p,TOWN_MAP_ID);
 const position={x:CLASS_TRAINER.x-60,y:CLASS_TRAINER.y+40};assert.equal(isBlocked(compileCollision(TOWN_01),position.x,position.y,16),false);
 configureTownRoom({manualClock:{t:1000000},playerSpawnJitter:0,layout:{...TOWN_01,spawn:{...TOWN_01.spawn,...position}}});
 // Explicitly remove TutorialService to prove class reward refresh does not depend on the tutorial option.
 const {tutorial:_unused,...normal}=s;server=await bootFreePort(createServer(normal));const room:any=await server.createRoom(ROOM_TOWN,{}),sdk=await server.sdk.joinById(room.roomId,{playerKey:key,name:"นักฝึก"+jobId});
 const views:ClassQuestView[]=[],results:ClassQuestResult[]=[],growths:GrowthSnapshot[]=[],raw:ChangeJobResult[]=[];
 sdk.onMessage(CLASS_QUEST_STATE,v=>views.push(v));sdk.onMessage(CLASS_QUEST_RESULT,v=>results.push(v));sdk.onMessage(S2C.growth,v=>growths.push(v));sdk.onMessage(S2C.changeJobResult,v=>raw.push(v));
 for(const type of [S2C.inventory,S2C.quest,S2C.nameRequired,"mainQuest",S2C.interaction,S2C.rejected])sdk.onMessage(type,()=>{});
 await until(()=>growths.length>0&&views.length>0);assert.equal(growths.at(-1)!.jobId,"novice");assert.equal(growths.at(-1)!.combat?.profile,"novice");
 sdk.send(C2S.changeJob,{requestId:newRequestId(),jobId});await until(()=>raw.length===1);assert.equal(raw[0]!.ok,false);
 sdk.send(C2S.interact,{requestId:newRequestId(),targetId:CLASS_TRAINER.id});await until(()=>views.some(v=>v.open));
 async function command(action:"accept"|"change"|"accept-training"|"submit-training") {const requestId=newRequestId();sdk.send(CLASS_QUEST_ACTION,{requestId,action,jobId});await until(()=>results.some(r=>r.requestId===requestId));return results.find(r=>r.requestId===requestId)!;}
 assert.equal((await command("change")).ok,false);assert.equal((await command("accept")).ok,true);
 for(const typeId of ["beetle.acorn","goblin.rookie"])for(let i=0;i<5;i++)await s.classQuest.kill(p,{key:typeId+i,typeId,level:10,mapId:"meadow-01"});
 const st=room.state.players.get(sdk.sessionId)!;st.x+=500;assert.equal((await command("change")).reason,"too-far");st.x=position.x;
 const start=results.length;for(let i=0;i<3;i++)sdk.send(CLASS_QUEST_ACTION,{requestId:"concurrent-class-"+i,action:"change",jobId});await until(()=>results.length>=start+3&&growths.at(-1)?.jobId===jobId);assert.equal(results.slice(start).filter(r=>r.ok&&!r.repeated).length,1);
 assert.equal(st.novice,false);assert.equal(st.mageTrial,jobId==="mage");assert.equal(st.archerTrial,jobId==="archer");assert.equal(st.gear.get(jobId==="archer"?"left-hand":"right-hand"),CLASS_WEAPONS[jobId]);
 const chosen=growths.at(-1)!;assert.equal(Object.values(chosen.stats).reduce((a,b)=>a+b),38);st.hp=1;await command("change");assert.equal(st.hp,1);assert.deepEqual(growths.at(-1)!.stats,chosen.stats);
 assert.equal((await command("accept-training")).ok,true);const goal=(await s.classQuest.view(p)).goals[0]!;for(let i=0;i<5;i++)await s.classQuest.kill(p,{key:"practice-"+i,typeId:goal.typeId,level:goal.minLevel,mapId:goal.mapId});
 const before=await s.classQuest.progress(p);assert.equal((await command("submit-training")).ok,true);const stored=await s.classQuest.progress(p);await until(()=>st.exp===stored.exp&&growths.at(-1)!.jobExp===stored.jobExp);assert.ok(stored.exp>before.exp);assert.equal(st.hp,1);
 const inventory=await s.save.getInventory(p);await command("submit-training");assert.deepEqual(await s.save.getInventory(p),inventory);assert.deepEqual(await s.classQuest.progress(p),stored);
 await sdk.leave();await until(()=>!room.state.players.has(sdk.sessionId));await s.world.setLastMap(p,"meadow-01");
 const {room:field}=await makeRoom(server,{slimes:[{x:1100,y:800}],spawn:{x:1000,y:800},sight:emptyCollisionWorld(7680,4320)});const f=await join(server,field,key,"นักฝึก"+jobId);await until(()=>f.growths.length>0);assert.equal(f.growths.at(-1)!.jobId,jobId);assert.equal(field.state.players.get(f.sessionId)!.mageTrial,jobId==="mage");assert.equal(field.state.players.get(f.sessionId)!.archerTrial,jobId==="archer");
 f.sdk.onMessage(CLASS_QUEST_STATE,()=>{});await sendAndWait(field,f,C2S.attack,{requestId:newRequestId(),kind:"basic",targetId:"slime-1",aimX:1100,aimY:800});await until(()=>f.actions.some(a=>a.actorId===f.sessionId));const action=f.actions.find(a=>a.actorId===f.sessionId)!;field.advance(Math.max(0,action.resolvesAt-field.now)+2000);await until(()=>f.hits.some(h=>h.targetKind==="monster"));assert.ok(f.hits.some(h=>h.targetKind==="monster"&&h.damage>0));await f.sdk.leave();
});

test("Nadia existing hunter position has a collision-safe route from town spawn",()=>{
 const world=compileCollision(TOWN_01),cell=20,cols=Math.ceil(world.width/cell),rows=Math.ceil(world.height/cell),seen=new Set<number>(),queue:{x:number;y:number}[]=[{x:Math.floor(TOWN_01.spawn.x/cell)*cell+cell/2,y:Math.floor(TOWN_01.spawn.y/cell)*cell+cell/2}];let found=false;
 for(let at=0;at<queue.length;at++){const p=queue[at]!;if(Math.hypot(p.x-CLASS_TRAINER.x,p.y-CLASS_TRAINER.y)<=120){found=true;break;}for(const [dx,dy] of [[cell,0],[-cell,0],[0,cell],[0,-cell]]){const x=p.x+dx!,y=p.y+dy!,id=Math.floor(y/cell)*cols+Math.floor(x/cell);if(x<16||y<16||x>world.width-16||y>world.height-16||seen.has(id)||isBlocked(world,x,y,20)||isBlocked(world,(p.x+x)/2,(p.y+y)/2,20))continue;seen.add(id);queue.push({x,y});}}
 assert.equal(found,true);assert.ok(rows>0);
});

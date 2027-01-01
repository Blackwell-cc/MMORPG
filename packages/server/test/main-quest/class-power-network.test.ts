import {test} from "node:test";
import assert from "node:assert/strict";
import {C2S,S2C} from "@upclass/shared";
import {CLASS_POWER_ID,CLASS_POWER_POINTS,CLASS_POWER_QUEST,classPowerDialogue} from "@upclass/shared/data/class-power-quest.ts";
import {TOWN_DUMMY} from "@upclass/shared/data/town-dummy.ts";
import {applyJobExpGain} from "@upclass/shared/rules/growth.ts";
import {EXP_TO_NEXT} from "@upclass/shared/data/progression.ts";
import {MEADOW_LOOSE_SITES} from "@upclass/shared/data/meadow-crowd.ts";
import {createServer} from "../../src/app.ts";
import {setNoviceMode} from "../../src/growth/novice-mode.ts";
import {configureEntry,resetEntry} from "../../src/world/entry.ts";
import {bootFreePort} from "../rooms/boot-free-port.ts";
import {until} from "../rooms/helpers.ts";
import {tempSaves} from "../persistence/temp-save.ts";
const skills = {warrior:"warrior.thrust",mage:"mage541.fire.1",archer:"archer.volley",assassin:"assassin.gust",cleric:"cleric.lance"} as const;
const trainer = CLASS_POWER_POINTS["class-power-trainer"];
const qty=(bag:readonly {itemTypeId:string;qty:number}[],id:string)=>bag.filter(s=>s.itemTypeId===id).reduce((n,s)=>n+s.qty,0);
test("G10.89 five classes: learn via room, real dummy skill hits, twenty eligible kill events, durable single reward",async t=>{
 setNoviceMode(true);configureEntry({newCharacterMap:"town-01"});
 let server:Awaited<ReturnType<typeof bootFreePort>>|undefined;
 t.after(async()=>{await server?.shutdown();setNoviceMode(false);resetEntry()});
 const saves=tempSaves(t),services=saves.open();server=await bootFreePort(createServer(services));
 assert.ok(MEADOW_LOOSE_SITES.some(s=>s.key==="rookie-goblin"&&s.x===2160&&s.y===2800&&s.level===8));
 for(const job of Object.keys(skills) as (keyof typeof skills)[]){
  const skill=skills[job];
  await t.test(job,async()=>{
   const key="power-"+job,id=(await services.save.loadOrCreatePlayer(key,"Power-"+job)).playerId;
   await services.save.applyKillReward({playerId:id,rewardId:"level",expGained:EXP_TO_NEXT.slice(0,10).reduce((a,b)=>a+b,0),newLevel:10,newExp:0});
   assert.equal((await services.save.changeFirstClass!({playerId:id,jobId:job,level:10})).ok,true);
   await services.world.setLastMap(id,"town-01");
   const room:any=await server!.createRoom("town",{}),sdk:any=await server!.sdk.joinById(room.roomId,{playerKey:key,name:"Power-"+job});
   const views:any[]=[],results:any[]=[],learns:any[]=[],hits:any[]=[],rejects:any[]=[];
   sdk.onMessage("*",(type:string,msg:any)=>{if(type==="mainQuest")views.push(msg);if(type==="mainQuestResult")results.push(msg);if(type===S2C.learnSkillsResult)learns.push(msg);if(type===S2C.hit)hits.push(msg);if(type===S2C.rejected)rejects.push(msg);});
   try{
    await sdk.waitForInitialState();await until(()=>views.length>0,"quest join");
    assert.ok(views.at(-1).routes.some((r:any)=>r.questId===CLASS_POWER_ID&&r.status==="available"));
    const rt=()=>room.runtimes.get(sdk.sessionId),me=rt().state;
    let n=0;
    async function act(action:string,objectiveKey?:string,requestId=`${job}-${++n}`){const prior=results.length;sdk.send("mainQuestAction",{requestId,questId:CLASS_POWER_ID,action,objectiveKey});await until(()=>results.slice(prior).some(r=>r.requestId===requestId),action);return results.filter(r=>r.requestId===requestId).at(-1);}
    await act("track");await until(()=>views.at(-1).questId===CLASS_POWER_ID,"track");
    assert.deepEqual(views.at(-1).dialogue,classPowerDialogue(job,"available"));
    me.x=trainer.x;me.y=trainer.y;
    assert.equal((await act("accept")).ok,true);await until(()=>views.at(-1).objective?.key==="learn","learn step");
    assert.equal((await act("interact","learn")).reason,"learn-skill-first");
    sdk.send(C2S.learnSkills,{requestId:job+"-learn",ranks:{[skill]:1}});await until(()=>learns.length>0,"learn result");assert.equal(learns.at(-1).ok,true);
    assert.equal((await act("interact","learn")).ok,true);await until(()=>views.at(-1).objective?.key==="dummy","dummy step");
    me.x=TOWN_DUMMY.x+80;me.y=TOWN_DUMMY.y;
    assert.equal((await act("interact","dummy")).reason,"wrong-step");
    const attack=(kind:string,skillId?:string)=>sdk.send(C2S.attack,{requestId:job+"-"+kind,kind,...(skillId?{skillId}:{}),targetId:TOWN_DUMMY.id,aimX:TOWN_DUMMY.x,aimY:TOWN_DUMMY.y});
    attack("basic");await until(()=>hits.length>0,"basic hit");assert.equal((await services.mainQuest!.view(id)).objective?.key,"dummy");
    await new Promise(r=>setTimeout(r,900));attack("skill",skill);
    await until(()=>views.at(-1).objective?.key==="hunt","real dummy skill credit "+JSON.stringify(rejects),12000);
    const quest=services.mainQuest!;
    await quest.kill(id,{key:"wrong-map",typeId:"goblin.rookie",level:10,mapId:"hollowwood-01"});
    await quest.kill(id,{key:"wrong-level",typeId:"goblin.rookie",level:11,mapId:"meadow-01"});
    await quest.kill(id,{key:"wrong-type",typeId:"slime.leaf",level:10,mapId:"meadow-01"});
    assert.equal((await quest.view(id)).objective?.progress,0);
    // One character retains progress already recorded by the earlier ten-goblin release.
    if(job==="warrior")for(let i=0;i<10;i++)await services.save.advanceQuest({playerId:id,questId:CLASS_POWER_ID+".hunt",goal:10,eventId:`${job}-hunt-${i}`});
    for(let i=0;i<20;i++){const event={key:`${job}-hunt-${i}`,typeId:"goblin.rookie",level:10,mapId:"meadow-01"};await quest.kill(id,event);await quest.kill(id,event);if(i===9){const mid=await quest.view(id);assert.equal(mid.status,"active");assert.equal(mid.objective?.progress,10);}}
    assert.equal((await quest.view(id)).status,"ready");
    me.x=trainer.x;me.y=trainer.y;
    const bag=await services.save.getInventory(id),xp=await services.tutorial.progress(id);
    assert.equal((await act("submit",undefined,job+"-submit")).ok,true);
    const after=await services.save.getInventory(id),xpAfter=await services.tutorial.progress(id);
    for(const [item,count]of [["currency.coin",60],["potion.hp-s",3],["potion.mp-s",4]] as const)assert.equal(qty(after,item)-qty(bag,item),count);
    assert.equal(xpAfter.exp-xp.exp,CLASS_POWER_QUEST.reward.experience);
    // Verify Job EXP across any level boundary using the live progression rules.
    const earned=applyJobExpGain(xp.jobLevel,xp.jobExp,300,job);assert.equal(xpAfter.jobLevel,earned.jobLevel);assert.equal(xpAfter.jobExp,earned.jobExp);
    assert.equal((await act("submit",undefined,job+"-submit")).repeated,true);assert.equal((await act("submit")).repeated,true);assert.deepEqual(await services.save.getInventory(id),after);assert.deepEqual(await services.tutorial.progress(id),xpAfter);
   } finally {sdk.reconnection.enabled=false;await sdk.leave(true).catch(()=>{});}
  });
 }
});
test("G10.94 completed ten-goblin release saves remain completed without another payout",async t=>{
 const services=tempSaves(t).open(),id=(await services.save.loadOrCreatePlayer("power-completed-old","PowerCompleted")).playerId;
 await services.save.applyKillReward({playerId:id,rewardId:"level",expGained:EXP_TO_NEXT.slice(0,10).reduce((a,b)=>a+b,0),newLevel:10,newExp:0});
 assert.equal((await services.save.changeFirstClass!({playerId:id,jobId:"warrior",level:10})).ok,true);
 for(const key of ["learn","dummy"])await services.save.advanceQuest({playerId:id,questId:CLASS_POWER_ID+"."+key,goal:1,eventId:key});
 for(let i=0;i<10;i++)await services.save.advanceQuest({playerId:id,questId:CLASS_POWER_ID+".hunt",goal:10,eventId:"old-"+i});
 for(const eventId of ["accept","submit"])await services.save.advanceQuest({playerId:id,questId:CLASS_POWER_ID,goal:2,eventId});
 const quest=services.mainQuest!,bag=await services.save.getInventory(id),xp=await services.tutorial.progress(id);
 assert.ok((await quest.view(id)).completedQuestIds?.includes(CLASS_POWER_ID));
 for(let i=0;i<10;i++)await quest.kill(id,{key:"new-"+i,typeId:"goblin.rookie",level:10,mapId:"meadow-01"});
 const result=await quest.act(id,{questId:CLASS_POWER_ID,action:"submit",requestId:"after-update"},"town-01",trainer);
 assert.equal(result.ok,true);assert.equal(result.repeated,true);
 const rows=await services.save.getQuests(id);const hunt=rows.find(r=>r.questId===CLASS_POWER_ID+".hunt");
 assert.equal(hunt?.progress,10);assert.equal(hunt?.goal,10);
 assert.deepEqual(await services.save.getInventory(id),bag);assert.deepEqual(await services.tutorial.progress(id),xp);
});
import {makeRoom,watch,sendAndWait,newRequestId} from "../rooms/helpers.ts";
import {resetFieldRoomConfig} from "../../src/rooms/config.ts";

test("G10.89 actual FieldRoom goblin deaths reach the quest counter and require exactly twenty",async t=>{
 setNoviceMode(true);let server:Awaited<ReturnType<typeof bootFreePort>>|undefined;
 t.after(async()=>{await server?.shutdown();resetFieldRoomConfig();setNoviceMode(false)});
 const saves=tempSaves(t),services=saves.open(),key="power-field",id=(await services.save.loadOrCreatePlayer(key,"PowerField")).playerId;
 await services.save.applyKillReward({playerId:id,rewardId:"level",expGained:EXP_TO_NEXT.slice(0,10).reduce((a,b)=>a+b,0),newLevel:10,newExp:0});
 assert.ok((await services.save.changeFirstClass!({playerId:id,jobId:"warrior",level:10})).ok);
 for(const q of [CLASS_POWER_ID,CLASS_POWER_ID+".learn",CLASS_POWER_ID+".dummy"])await services.save.advanceQuest({playerId:id,questId:q,goal:q===CLASS_POWER_ID?2:1,eventId:"start-fixture"});
 await services.save.selectMainQuestLane!({playerId:id,lane:CLASS_POWER_QUEST.lane,requestId:"select"});
 await services.world.setLastMap(id,"meadow-01");server=await bootFreePort(createServer(services));
 const {room,clock}=await makeRoom(server,{slimes:[],spawn:{x:2160,y:2800},questLevelBands:true});
 const sdk=await server.sdk.joinById(room.roomId,{playerKey:key,name:"PowerField"}),player=watch(sdk);sdk.onMessage("*",()=>{});
 try{
  await until(()=>player.growths.length>0,"field entry");
  const sites=MEADOW_LOOSE_SITES.filter(s=>s.key==="rookie-goblin"&&s.level>=8&&s.level<=10).slice(0,20);
  assert.equal(sites.length,20);
  for(const [index,site] of sites.entries()){
   const brain=room.monster("band-"+site.id)!;assert.ok(brain,site.id);
   // Only shorten combat in this fixture; the monster type, death, kill credit and reward path are real.
   brain.state.hp=1;
   const me=room.state.players.get(player.sessionId)!;me.x=brain.state.x+60;me.y=brain.state.y;
   clock.t+=3000;
   await sendAndWait(room,player,C2S.attack,{requestId:newRequestId(),kind:"basic",targetId:brain.id,aimX:brain.state.x,aimY:brain.state.y});
   for(let i=0;i<20;i++){room.advance(100);await new Promise(r=>setTimeout(r,5));if(!brain.alive)break;}
   await until(()=>player.rewards.length>=index+1,"goblin reward");
   await (room as any).runtimes.get(player.sessionId).saves;
   const view=await services.mainQuest!.view(id);
   if(index===19)assert.equal(view.status,"ready");else assert.equal(view.objective?.progress,index+1);
  }
 }finally{sdk.reconnection.enabled=false;await sdk.leave(true).catch(()=>{});}
});

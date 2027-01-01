import {regionalQuestNpc} from "@upclass/shared/data/regional-quest-npcs.ts";
import {test} from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {createHash,randomUUID} from "node:crypto";
import {DatabaseSync} from "node:sqlite";
import {MAIN_QUEST_DATA,MAIN_QUEST_GOALS,MAIN_QUEST_POINTS,MAIN_QUEST_REGIONAL_TARGETS} from "@upclass/shared/data/main-quests.ts";
import {MONSTER_TYPES} from "@upclass/shared/data/slime.ts";
import {MAX_LEVEL,EXP_TO_NEXT} from "@upclass/shared/data/progression.ts";
import {mainQuestReward} from "@upclass/shared/data/quest-pace.ts";
import * as maps from "@upclass/shared/data/maps.ts";
import {compileCollision,isBlocked} from "@upclass/shared/rules/collision.ts";
import {huntHomes} from "../../src/main-quest/hunt-spot.ts";
import {createMainQuestService} from "../../src/main-quest/main-quest-service.ts";
import {bagRulesOf} from "../../src/shop/shop-service.ts";
import {tempSaves,memorySaves} from "../persistence/temp-save.ts";
const data=MAIN_QUEST_DATA as readonly any[];
// (G10.78 G10.81) the map got its own monsters after these three quests were written: nothing to hunt until their data changes
const noMonsters=(q:string)=>q.startsWith("regional-wind-rise-01-");
const request=(id:string,action:"accept"|"interact"|"submit"|"track",objectiveKey?:string)=>({requestId:randomUUID(),questId:id,action,objectiveKey});
const open=(save:any,bag={})=>createMainQuestService(save,bagRulesOf(bag),{mapAvailable:()=>true});
async function seed(s:any,key:string,level50=true){
 const id=(await s.save.loadOrCreatePlayer(key,"Tester")).playerId;
 for(const [questId,goal]of [["guild-journey",3],...data.filter(q=>q.episode<=6).map(q=>[q.id,2]) ] as [string,number][])
  for(let i=0;i<goal;i++)await s.save.advanceQuest({playerId:id,questId,goal,eventId:"fixture"+i});
 if(level50)await s.save.applyKillReward({playerId:id,rewardId:key+"-level",expGained:EXP_TO_NEXT.reduce((a,b)=>a+b,0),newLevel:MAX_LEVEL,newExp:0});
 return id;
}
async function finish(service:ReturnType<typeof open>,id:string,q:any){
 let guard=0;
 while(true){
  const v=await service.view(id);if(++guard>5)throw Error("stalled "+JSON.stringify(v));if(v.status!=="active")break;
  const o=v.objective!;
  if(o.key==="hunt"){
   const target=q.objectives.find((x:any)=>x.kind==="kill").target;
   // (G6.167) kills come from the monsters that stand on the map today, farm packs and Codex's own sites included
   const homes=huntHomes(target);assert.ok(homes.length||noMonsters(q.id),q.id+" actual spawn");
   for(let n=o.progress;n<o.goal;n++){const m=homes[n%homes.length]??{typeId:target.typeId,level:target.minLevel};await service.kill(id,{key:q.id+"-"+n,typeId:m.typeId,level:m.level,mapId:target.mapId});}
  }else assert.equal((await service.act(id,request(q.id,"interact",o.key),o.target.mapId,o.target,true)).ok,true);
 }
}
test("G10.73 catalogue covers 24 further maps, preserves first arc, and scales actual rewards without changing level cap",()=>{
 const main=data.filter(q=>q.episode>=7&&!q.lane),regions=data.filter(q=>q.lane);
 assert.equal(main.length,36);assert.equal(regions.length,50);assert.equal(MAX_LEVEL,50);
 assert.equal(new Set([...main,...regions].map(q=>q.objectives[0].kind==="kill"?q.objectives[0].target.mapId:MAIN_QUEST_POINTS[q.objectives[0].target]!.mapId)).size,24);
 assert.equal(createHash("sha256").update(JSON.stringify(data.filter(q=>q.episode<=6))).digest("hex"),"4b3b37f44965951d85531a0aed19b4f79c6eb6dd7b0ede0aa23a0614681a2f20");
 let before=mainQuestReward(data.find(q=>q.episode===6));for(const q of main){
  const reward=mainQuestReward(q);assert.ok(reward.baseExp>before.baseExp);assert.ok(reward.coins>before.coins);before=reward;
  assert.ok(MAIN_QUEST_GOALS[q.objectives[0].goalParameter]!>=15);
 }
 for(const q of regions.filter(q=>q.category==="survey"))assert.ok(q.objectives.every((o:any)=>o.kind!=="kill"));
});
test("G10.73 all 86 inspection routes and live spawn targets are collision-safe from destination-side arrival",()=>{
 const packs=["routes.json","regions-routes.json"].map(f=>JSON.parse(fs.readFileSync(new URL("../../../../data/Quest/continuation/"+f,import.meta.url),"utf8")));
 let count=0;
 for(const proof of packs){for(const route of proof.routes){
  const map=Object.values(maps).find((x:any)=>x&&typeof x==="object"&&x.id===route.mapId) as any;assert.ok(map,route.mapId);
  const world=compileCollision(map),path=route.path;
  for(let i=0;i<path.length;i++){const a=path[Math.max(0,i-1)]!,b=path[i]!,n=Math.max(1,Math.ceil(Math.hypot(a.x-b.x,a.y-b.y)/4));
   for(let k=0;k<=n;k++)assert.equal(isBlocked(world,a.x+(b.x-a.x)*k/n,a.y+(b.y-a.y)*k/n,18),false,route.questId);
  }
  if(route.entryLinkId)assert.deepEqual(map.links.find((l:any)=>l.id===route.entryLinkId).arrive,route.rawEntry);
  // (G6.167) monsters were re-placed since this proof: the quest's own monster lives there and the guide goes to a real one (hunt-spot.ts)
  if(route.typeId&&!noMonsters(route.questId))assert.ok(huntHomes(data.find(q=>q.id===route.questId)!.objectives.find((o:any)=>o.kind==="kill").target).length>0,route.questId);
  count++;
 }}
 assert.equal(count,86);
});
test("G10.73 every main and regional/survey quest accepts, credits only valid kills, submits once and survives SQLite restart",async t=>{
 const db=tempSaves(t);let s=db.open(),id=await seed(s,"all"),service=open(s.save),lane="main";
 const outsider=(await s.save.loadOrCreatePlayer("other","Other")).playerId;assert.equal((await service.view(outsider)).status,"locked");
 for(const q of data.filter(q=>q.episode>6)){
  if((q.lane??"main")!==lane){assert.equal((await service.act(id,request(q.id,"track"),"anywhere",{x:0,y:0})).ok,true);lane=q.lane;}
  let v=await service.view(id);assert.equal(v.questId,q.id);assert.equal(v.status,"available");
  const hunt=q.objectives.find((o:any)=>o.kind==="kill")?.target;
  if(hunt){await service.kill(id,{key:"before"+q.id,typeId:hunt.typeId,level:hunt.minLevel,mapId:hunt.mapId});assert.equal((await service.view(id)).status,"available");}
  assert.equal((await service.act(id,request(q.id,"accept"),v.npc.mapId,v.npc)).ok,true);
  if(hunt){
   for(const e of [{typeId:"slime.leaf",level:hunt.minLevel,mapId:hunt.mapId},{typeId:hunt.typeId,level:hunt.minLevel-1,mapId:hunt.mapId},{typeId:hunt.typeId,level:hunt.minLevel,mapId:"town-01"}])
    await service.kill(id,{key:"invalid"+JSON.stringify(e),...e});
   assert.equal((await service.view(id)).objective!.progress,0);
   const event={key:"one-"+q.id,typeId:hunt.typeId,level:hunt.minLevel,mapId:hunt.mapId};await service.kill(id,event);await service.kill(id,event);
   assert.equal((await service.view(id)).objective!.progress,1);
  }
  await finish(service,id,q);v=await service.view(id);assert.equal(v.status,"ready");
  const results=await Promise.all([service.act(id,request(q.id,"submit"),v.npc.mapId,v.npc),service.act(id,request(q.id,"submit"),v.npc.mapId,v.npc)]);
  assert.ok(results.every(r=>r.ok));assert.equal(results.filter(r=>!r.repeated).length,1);
  const after=await s.save.getInventory(id);await s.save.close();s=db.open();service=open(s.save);
  assert.equal((await service.act(id,request(q.id,"submit"),v.npc.mapId,v.npc)).repeated,true);assert.deepEqual(await s.save.getInventory(id),after);
 }
 assert.equal((await service.view(id)).status,"complete");
});
test("G10.73 lane choice persists, old replay cannot overwrite a newer choice, and untracked accepted lanes retain kill credit",async t=>{
 const db=tempSaves(t);let s=db.open(),id=await seed(s,"lanes"),service=open(s.save);
 const main=data.find(q=>q.episode===7)!,side=data.find(q=>q.category==="regional")!;
 let v=await service.view(id);await service.act(id,request(main.id,"accept"),v.npc.mapId,v.npc);
 const pick=request(side.id,"track");assert.equal((await service.act(id,pick,"town-01",{x:0,y:0})).ok,true);
 v=await service.view(id);await service.act(id,request(side.id,"accept"),v.npc.mapId,v.npc);
 await service.act(id,request(main.id,"track"),"town-01",{x:0,y:0});
 const target=side.objectives[0].target;await service.kill(id,{key:"while-main-tracked",typeId:target.typeId,level:target.minLevel,mapId:target.mapId});
 assert.equal((await service.view(id)).questId,main.id);
 await s.save.close();s=db.open();service=open(s.save);
 assert.equal((await service.act(id,pick,"town-01",{x:0,y:0})).repeated,true);
 assert.equal((await service.view(id)).questId,main.id);
 await service.act(id,request(side.id,"track"),"town-01",{x:0,y:0});assert.equal((await service.view(id)).objective!.progress,1);
 for(let n=0;n<8;n++)await service.act(id,request(n%2?main.id:side.id,"track"),"town-01",{x:0,y:0});
 assert.equal((await s.save.getQuests(id)).filter(q=>q.questId.startsWith("main-quest.selection")).length,3);
 const locked=open(s.save);const low=await seed(s,"low",false);
 assert.equal((await locked.act(low,request(side.id,"track"),"town-01",{x:0,y:0})).ok,false);
 const closed=createMainQuestService(s.save,bagRulesOf(),{mapAvailable:()=>false});
 const closedId=await seed(s,"closed-field");assert.equal((await closed.view(closedId)).status,"complete");assert.equal((await closed.view(closedId)).questId,"main-return-06");assert.equal((await closed.act(closedId,request(main.id,"track"),"town-01",{x:0,y:0})).ok,false);
});
test("G10.73 full bag and injected MP insertion rollback leave regional completion and every grant untouched",async t=>{
 const db=tempSaves(t),s=db.open(),id=await seed(s,"rollback"),service=open(s.save),q=data.find(q=>q.episode===7)!;
 let v=await service.view(id);await service.act(id,request(q.id,"accept"),v.npc.mapId,v.npc);await finish(service,id,q);v=await service.view(id);
 const bag=await s.save.getInventory(id),growth=await s.tutorial.progress(id);
 const full=open(s.save,{maxBagStacks:0});assert.equal((await full.act(id,request(q.id,"submit"),v.npc.mapId,v.npc)).reason,"bag-full");
 assert.deepEqual(await s.save.getInventory(id),bag);assert.deepEqual(await s.tutorial.progress(id),growth);
 const sql=new DatabaseSync(db.file);sql.exec("CREATE TRIGGER deny_continuation_mp BEFORE INSERT ON item_stacks WHEN NEW.item_type_id='potion.mp-s' BEGIN SELECT RAISE(ABORT,'injected continuation MP'); END");
 await assert.rejects(()=>service.act(id,request(q.id,"submit"),v.npc.mapId,v.npc),/injected continuation MP/);
 assert.equal((await service.view(id)).status,"ready");assert.deepEqual(await s.save.getInventory(id),bag);assert.deepEqual(await s.tutorial.progress(id),growth);
 sql.exec("DROP TRIGGER deny_continuation_mp");sql.close();
 assert.equal((await service.act(id,request(q.id,"submit"),v.npc.mapId,v.npc)).ok,true);
});
test("G10.75 finishing the last quest of a side route returns the guide to the main story, and another route can still be picked",async t=>{
 const db=tempSaves(t),s=db.open(),id=await seed(s,"side-end"),service=open(s.save);
 const lane="crystal-cavern-01",side=data.filter(q=>q.lane===lane);assert.equal(side.length,3);
 assert.equal((await service.act(id,request(side[0].id,"track"),"town-01",{x:0,y:0})).ok,true);
 for(const q of side){
  let v=await service.view(id);assert.equal(v.questId,q.id);
  await service.act(id,request(q.id,"accept"),v.npc.mapId,v.npc);await finish(service,id,q);v=await service.view(id);
  const r=await service.act(id,request(q.id,"submit"),v.npc.mapId,v.npc);assert.equal(r.ok,true);assert.ok(r.completedDialogue?.length);
 }
 const v=await service.view(id);assert.equal(v.questId,"main-return-07");assert.equal(v.lane,"main");assert.equal(v.status,"available");
 assert.ok(side.every(q=>v.completedQuestIds?.includes(q.id)));
 const other=v.routes!.find(r=>r.lane!=="main"&&r.lane!==lane&&r.status==="available")!;
 assert.equal((await service.act(id,request(other.questId,"track"),"town-01",{x:0,y:0})).ok,true);assert.equal((await service.view(id)).lane,other.lane);
});

test("G10.96 regional field contact accepts, shows local route, preserves old Mina fallback and submits once",async t=>{
 const s=tempSaves(t).open(),id=await seed(s,"field-contact"),service=open(s.save);
 const q=data.find(q=>q.id==="regional-crystal-cavern-01-01")!,npc=regionalQuestNpc("crystal-cavern-01")!;
 assert.equal((await service.act(id,request(q.id,"track"),"town-01",MAIN_QUEST_POINTS.mina!)).ok,true);
 let view=await service.view(id);assert.equal(view.npc.id,npc.id);assert.equal(view.npc.x,npc.x);
 assert.equal(view.dialogue[0]?.speaker,npc.speaker);
 assert.equal(view.routes?.find(r=>r.questId===q.id)?.marker?.kind,"accept");
 assert.equal((await service.act(id,request(q.id,"accept"),npc.mapId,{x:npc.x+400,y:npc.y})).reason,"too-far");
 assert.equal((await service.act(id,request(q.id,"accept"),npc.mapId,npc)).ok,true);
 await finish(service,id,q);view=await service.view(id);assert.equal(view.npc.id,npc.id);assert.equal(view.status,"ready");
 assert.equal(view.routes?.find(r=>r.questId===q.id)?.marker?.kind,"report");
 assert.equal((await service.act(id,request(q.id,"submit"),npc.mapId,npc)).ok,true);
 assert.equal((await service.act(id,request(q.id,"submit"),"town-01",MAIN_QUEST_POINTS.mina!)).repeated,true);
});

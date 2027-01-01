import {test} from "node:test";
import assert from "node:assert/strict";
import {existsSync} from "node:fs";
import {resolve} from "node:path";
import * as maps from "@upclass/shared/data/maps.ts";
import {REGIONAL_QUEST_NPCS} from "@upclass/shared/data/regional-quest-npcs.ts";
import {NPC_BY_ID} from "@upclass/shared/data/npcs.ts";
import {SURVEY_POINTS} from "@upclass/shared/data/survey.ts";
import {compileCollision,isBlocked} from "@upclass/shared/rules/collision.ts";
import {mainQuestMarker,questMapPins} from "../src/logic/main-quest-marker.ts";
import {storyOffer} from "../src/logic/quest-offer.ts";
import {storyPortrait} from "../src/logic/quest-dialogue.ts";
import {worldMapNpcs} from "../src/logic/world-map.ts";
import {surveyArt} from "../src/logic/survey-spots.ts";
import type {MainQuestView} from "@upclass/shared/data/main-quests.ts";

test("G10.96 every expedition contact is a real named NPC standing on reachable non-blocked ground with its sprite and portrait",()=>{
 const publicRoot=process.env.UPCLASS_QA_PUBLIC??resolve(import.meta.dirname,"../public");
 assert.equal(REGIONAL_QUEST_NPCS.length,18);
 for(const contact of REGIONAL_QUEST_NPCS){
  const map=Object.values(maps).find((m:any)=>m?.id===contact.mapId) as maps.MapLayout;
  assert.ok(map,contact.mapId);
  assert.equal(isBlocked(compileCollision(map),contact.x,contact.y,70),false,contact.id);
  if(REGIONAL_QUEST_NPCS.indexOf(contact)<14)assert.ok(Math.hypot(contact.x-map.spawn.x,contact.y-map.spawn.y)<map.spawn.clearRadius,contact.id);
  assert.ok(!map.links?.some(l=>Math.hypot(l.x-contact.x,l.y-contact.y)<l.radius+110),contact.id);
  assert.ok(!SURVEY_POINTS.some(p=>p.mapId===contact.mapId&&Math.hypot(p.x-contact.x,p.y-contact.y)<220),contact.id);
  const n=NPC_BY_ID.get(contact.id)!;assert.equal(n.role,"talk");assert.equal(n.fieldArt,contact.art);
  assert.ok(existsSync(resolve(publicRoot,"art/v69",contact.art+".png")),contact.id);
  assert.ok(existsSync(resolve(publicRoot,"art/v81/npc/portraits",contact.art+".webp")),contact.id);
  assert.equal(storyPortrait(contact.speaker+" — สวัสดี")?.sprite,contact.art);
  assert.equal(worldMapNpcs([n])[0]?.face,contact.art);
  assert.equal(mainQuestMarker({...contact,label:contact.name},[n],true).mark?.npcId,n.id);
 }
 assert.equal(storyOffer("regional-crystal-cavern-01-01")?.recipient,"ริน");
 assert.equal(storyOffer("survey-winterstorm-pass-01-01")?.recipient,"วิน");
});
test("G10.96 quest map pins follow offer, turn-in and survey state without marking monster hunt locations",()=>{
 const contact=REGIONAL_QUEST_NPCS[0]!,npc={...contact,label:contact.name};
 const view:MainQuestView={questId:"quest",episode:1,title:"Test",status:"available",npc,dialogue:[],canAccept:true,canSubmit:false};
 assert.equal(questMapPins(view,undefined)[0]?.kind,"accept");
 view.status="active";view.canAccept=false;assert.deepEqual(questMapPins(view,undefined),[]);
 const point=SURVEY_POINTS.find(p=>p.mapId===contact.mapId)!;
 assert.equal(questMapPins(view,point)[0]?.kind,"survey");
 view.status="ready";view.canSubmit=true;assert.equal(questMapPins(view,undefined)[0]?.kind,"report");
 view.status="complete";view.canSubmit=false;assert.deepEqual(questMapPins(view,undefined),[]);
 view.routes=[{lane:"other",questId:"other-id",title:"Other",mapName:"Map",category:"regional",status:"available",minLevel:1,maxLevel:2,trackable:true,marker:{point:npc,kind:"accept"}}];
 assert.equal(questMapPins(view,undefined)[0]?.questId,"other-id");
 assert.equal(questMapPins(view,undefined,[{...npc,id:"priority",kind:"report",label:"Ready"}]).length,1);
});

test("G10.96 missing map-specific survey art still resolves a tangible project column",()=>{const fallback={file:"/art/six-fields/column.webp",cell:[185,362] as const,worldWidth:61,worldHeight:120,layer:"depth"};assert.deepEqual(surveyArt("new-map",0,{"quest-survey-fallback":fallback}),{sprite:"quest-survey-fallback",height:120});});

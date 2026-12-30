import {test} from "node:test";
import assert from "node:assert/strict";
import {FORGE_TUTORIAL_ID as Q} from "@upclass/shared/data/forge-tutorial.ts";
import {mainQuestPoint,type MainQuestView,type MainQuestAction} from "@upclass/shared/data/main-quests.ts";
import {storyOffer} from "../src/logic/quest-offer.ts";
import {storyParts} from "../src/logic/quest-box.ts";
import {journalEntries} from "../src/logic/quest-journal.ts";
import {MainQuestControl} from "../src/scenes/main-quest-control.ts";
import {storyPortrait} from "../src/logic/quest-dialogue.ts";
const view=():MainQuestView=>({questId:Q,episode:93,title:"ตีบวกครั้งแรกกับบรอน",status:"active",npc:mainQuestPoint("smith"),canAccept:false,canSubmit:false,category:"tutorial",dialogue:[],completedQuestIds:[],objective:{key:"forge-first",label:"เปิดร้านบรอนแล้วเลือกแท็บตีบวก",progress:0,goal:1,target:mainQuestPoint("smith")},forgePreparation:{ore:1,common:8,coins:50,gear:true,reviewExisting:false}});
test("G10.80 offer/journal/tracker agree on materials, fee, eligible equipment and real reward",()=>{
 const v=view(),offer=storyOffer(Q)!;assert.match(offer.category,/ฝึกเล่น/);assert.doesNotMatch(offer.category,/93/);assert.match(offer.goals[2]!.location,/50.*100%/);assert.equal(offer.reward!.coins,60);
 assert.deepEqual(storyPortrait("บรอน — เห็นเลข +1 แล้วใช่ไหม"),{name:"บรอน",sprite:"smith"});
 const parts=storyParts(v);assert.deepEqual(parts.slice(0,2).map(x=>[x.progress,x.goal,x.done]),[[1,1,true],[8,8,true]]);
 const rows=journalEntries(undefined,v);assert.equal(rows[0]!.id,Q);assert.equal(rows[0]!.action,v.objective!.label);assert.equal(rows.some(r=>r.status==="สำเร็จแล้ว"),false);
 const ready={...v,status:"ready" as const,canSubmit:true,objective:undefined,forgePreparation:{...v.forgePreparation!,ore:0,common:0}};assert.ok(storyParts(ready).slice(0,3).every(p=>p.done));
});
test("G10.80 ready-to-forge button opens real shop, never confirms success locally; existing gear uses explicit review",()=>{
 const sent:MainQuestAction[]=[],opened:string[]=[];let confirm:(()=>void)|undefined;
 const control=new MainQuestControl({connected:()=>true,mapId:()=>"town-01",position:()=>mainQuestPoint("smith"),navigate:()=>{},requestId:()=>"first-forge",send:a=>{sent.push(a);return true;},notice:()=>{},talk:(_id,_title,_lines,action)=>{confirm=action?.onPress;},openShop:id=>opened.push(id)});
 control.receive(view());control.press();assert.deepEqual(opened,["smith"]);assert.equal(sent.length,0);assert.equal(control.view!.status,"active");assert.equal(control.guide?.label,"เปิดร้าน");
 const existing=view();existing.forgePreparation!.reviewExisting=true;control.receive(existing);control.press();assert.equal(sent.length,0);confirm!();assert.equal(sent[0]!.action,"interact");assert.equal(sent[0]!.objectiveKey,"forge-first");
});

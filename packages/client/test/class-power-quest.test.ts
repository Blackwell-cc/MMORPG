import {test} from "node:test";
import assert from "node:assert/strict";
import {CLASS_POWER_ID,CLASS_POWER_TITLE,CLASS_POWER_POINTS,CLASS_POWER_HUNT_POINT,classPowerDialogue} from "@upclass/shared/data/class-power-quest.ts";
import type {MainQuestAction,MainQuestView} from "@upclass/shared/data/main-quests.ts";
import {storyOffer,storyNext} from "../src/logic/quest-offer.ts";
import {storyParts} from "../src/logic/quest-box.ts";
import {storyPortrait} from "../src/logic/quest-dialogue.ts";
import {questHunt,questCounts} from "../src/logic/quest-hunt.ts";
import {journalEntries} from "../src/logic/quest-journal.ts";
import {MainQuestControl} from "../src/scenes/main-quest-control.ts";
const trainer=CLASS_POWER_POINTS["class-power-trainer"],dummy=CLASS_POWER_POINTS["class-power-dummy"];
const view:MainQuestView={questId:CLASS_POWER_ID,episode:94,title:CLASS_POWER_TITLE,status:"active",category:"tutorial",lane:"trainer-skill",npc:trainer,dialogue:classPowerDialogue("warrior","dummy"),canAccept:false,canSubmit:false,completedQuestIds:[],objective:{key:"dummy",label:"ใช้สกิลโจมตีให้โดนหุ่น",progress:0,goal:1,target:dummy}};
test("G10.89 quest offer, tracker, journal and AUTO share the trainer lesson and twenty goblins",()=>{
 const offer=storyOffer(CLASS_POWER_ID)!;assert.equal(offer.goals.length,3);assert.equal(offer.goals[2]!.count,"20 ตัว");assert.deepEqual(offer.reward,{baseExp:350,jobExp:300,coins:60,items:[{itemTypeId:"potion.hp-s",qty:3},{itemTypeId:"potion.mp-s",qty:4}]});
 assert.deepEqual(storyPortrait("นาเดีย — พร้อมฝึกไหม"),{name:"นาเดีย",sprite:"hunter"});
 const hunt={...view,objective:{key:"hunt",label:"กอบลินฝึกหัด Lv8–10",progress:19,goal:20,target:CLASS_POWER_HUNT_POINT}};
 assert.deepEqual(storyParts(hunt).slice(0,3).map(p=>[p.done,p.progress]),[[true,undefined],[true,undefined],[false,19]]);
 assert.equal(storyParts(hunt)[2]?.goal,20);assert.equal(journalEntries(undefined,hunt)[0]?.id,CLASS_POWER_ID);
 assert.equal(storyNext(hunt),hunt.objective.label);
 assert.equal(questHunt(hunt,"town-01"),undefined);const target=questHunt(hunt,"meadow-01");assert.ok(target);
 assert.ok(questCounts(target,{typeId:"goblin.rookie",level:10}));assert.equal(questCounts(target,{typeId:"goblin.rookie",level:11}),false);
});
test("G10.89 the dummy step can never submit a client confirmation",()=>{
 const sent:MainQuestAction[]=[],notices:string[]=[];const control=new MainQuestControl({connected:()=>true,mapId:()=>dummy.mapId,position:()=>dummy,navigate:()=>{},requestId:()=>"dummy-click",send:a=>{sent.push(a);return true;},notice:t=>notices.push(t),talk:()=>{}});
 control.receive(view);control.press();assert.deepEqual(sent,[]);assert.match(notices.at(-1)!,/หุ่นฝึก/);assert.equal(control.guide,undefined);
});

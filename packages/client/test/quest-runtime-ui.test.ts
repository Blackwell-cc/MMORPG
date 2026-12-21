import {test} from "node:test";import assert from "node:assert/strict";import {nextQuestMap} from "../src/logic/quest-map-route.ts";import {firstHuntOffer}from"../src/logic/quest-offer.ts";import {journalEntries}from"../src/logic/quest-journal.ts";
test("cross-map quest follows existing town→meadow→forest and returns without using a closed gate",()=>{const g={town:{links:[{to:"meadow"}]},meadow:{links:[{to:"town"},{to:null},{to:"forest"}]},forest:{links:[{to:"meadow"}]}};assert.equal(nextQuestMap("town","forest",g),"meadow");assert.equal(nextQuestMap("meadow","forest",g),"forest");assert.equal(nextQuestMap("forest","town",g),"meadow");assert.equal(nextQuestMap("town","missing",g),undefined);});
test("legacy hunt snapshot remains three in details while new tutorial is five",()=>{assert.equal(firstHuntOffer(true,3).goals[0]!.count,"3 / 3 ตัว");assert.equal(firstHuntOffer(false,5).goals[0]!.count,"5 ตัว");const rows=journalEntries({step:"report-guild",stepIndex:6,totalSteps:7,progress:0,goal:1,huntGoal:3,target:null});assert.equal(rows[0]!.offer.goals[0]!.count,"3 / 3 ตัว");assert.equal(journalEntries({step:"done",stepIndex:7,totalSteps:7,progress:0,goal:0,huntGoal:3,target:null})[0]!.offer.goals[0]!.count,"3 ตัว");});

import { classQuestEntry } from "../src/logic/class-quest-journal.ts";
import { CLASS_TRAINER, type ClassQuestView } from "@upclass/shared/data/class-quest.ts";
import { CLASS_PROFILES, FIRST_CLASSES } from "@upclass/shared/data/novice.ts";

for (const job of FIRST_CLASSES) test("completed " + job + " practice keeps its server reward and goals in journal history", () => {
  const view: ClassQuestView = {
    level: 10, jobId: job, status: "training-ready", selectedJob: job, trainer: CLASS_TRAINER,
    goals: [{key:"practice",label:"เป้าหมายฝึกจากเซิร์ฟเวอร์",progress:5,goal:5,typeId:"beetle.acorn",minLevel:8,maxLevel:10,mapId:"meadow-01"}],
    canChange: false, dialogue: ["ฝึกครบแล้ว"],
    reward: {baseExp:100,jobExp:50,coins:12,items:[{itemTypeId:job === "warrior" ? "potion.hp-s" : "potion.mp-s",qty:1}]},
  };
  const ready = classQuestEntry(view, "warrior")!;
  const completed = classQuestEntry({...view,status:"complete",selectedJob:undefined}, "warrior")!;
  assert.equal(completed.status, "สำเร็จแล้ว");
  assert.equal(completed.action, "รับรางวัลแล้ว");
  assert.equal(completed.offer.title, "ฝึก" + CLASS_PROFILES[job].name);
  assert.deepEqual(completed.offer.goals, ready.offer.goals);
  assert.equal(completed.offer.goals[0]!.count, "5 / 5");
  assert.deepEqual(completed.offer.reward, view.reward);
  assert.equal(completed.offer.classReward, undefined);
  assert.ok(completed.offer.reward.items.every(item => !item.itemTypeId.startsWith("weapon.")));
});

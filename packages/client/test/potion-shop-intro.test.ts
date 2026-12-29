import {test} from "node:test";
import assert from "node:assert/strict";
import {POTION_SHOP_INTRO_ID,POTION_SHOP_INTRO_TARGET,TUTORIAL_QUEST_ID} from "@upclass/shared/data/tutorial.ts";
import {tutorialQuestLine,questMark,isTutorialEvent} from "../src/logic/tutorial.ts";
import {townMark,tutorialWalkTarget,TutorialTally} from "../src/logic/quest-box.ts";
import {journalEntries} from "../src/logic/quest-journal.ts";
import {POTION_SHOP_INTRO_OFFER} from "../src/logic/quest-offer.ts";
import type {TutorialEvent} from "../src/net/tutorial-protocol.ts";
const done:TutorialEvent={step:"done",stepIndex:7,totalSteps:7,progress:0,goal:0,target:null};
test("G10.72 server-active introduction has its own tracker, journal and actual Prim navigation target",()=>{
 const e={...done,potionShopIntro:"active" as const};
 assert.ok(isTutorialEvent(e));assert.equal(tutorialQuestLine(e)?.questId,POTION_SHOP_INTRO_ID);
 assert.deepEqual(questMark(e),{npcId:"potion-seller",kind:"accept"});
 assert.deepEqual(tutorialWalkTarget(e,new TutorialTally()),POTION_SHOP_INTRO_TARGET);
 const rows=journalEntries(e);assert.equal(rows[0]?.id,POTION_SHOP_INTRO_ID);assert.equal(rows[0]?.status,"กำลังทำ");
 assert.equal(rows[0]?.offer,POTION_SHOP_INTRO_OFFER);assert.equal(rows[0]?.offer.reward,undefined);
 assert.equal(rows.find(x=>x.id===TUTORIAL_QUEST_ID)?.status,"สำเร็จแล้ว","first quest remains completed and separate");
});
test("G10.72 completed snapshot removes guide/mark but preserves journal history; legacy has no retroactive quest",()=>{
 const e={...done,potionShopIntro:"complete" as const};
 assert.equal(tutorialQuestLine(e),undefined);assert.equal(questMark(e),undefined);assert.equal(tutorialWalkTarget(e,new TutorialTally()),null);
 assert.equal(journalEntries(e).find(x=>x.id===POTION_SHOP_INTRO_ID)?.status,"สำเร็จแล้ว");
 assert.equal(journalEntries(done).find(x=>x.id===POTION_SHOP_INTRO_ID),undefined);
});
test("G10.72 the optional shop quest never takes the mark away from the main quest; first tutorial and class choice still come first",()=>{
 const prim={npcId:"potion-seller"},mina={npcId:"guild-clerk"},trainer={npcId:"class-trainer"};
 assert.deepEqual(townMark({tutorial:prim,intro:true,main:mina}),{mark:mina,main:true});
 assert.deepEqual(townMark({tutorial:prim,intro:true}),{mark:prim,main:false});
 assert.deepEqual(townMark({tutorial:mina,intro:false,main:prim}),{mark:mina,main:false});
 assert.deepEqual(townMark({classMark:trainer,tutorial:prim,intro:true,main:mina}),{mark:trainer,main:false});
 assert.equal(townMark({}),undefined);
});

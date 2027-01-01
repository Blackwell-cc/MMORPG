import {test} from "node:test";
import assert from "node:assert/strict";
import {questSignMotion, QUEST_WORLD_MARK_SIZE} from "../src/art/ui/quest-sign-art.ts";
import {QUEST_MARK_HIT} from "../src/art/town/town-tags.ts";

test("quest symbol animates in a smooth bounded loop within its click target",()=>{
  const start=questSignMotion(0,false),high=questSignMotion(1.9/4,false),low=questSignMotion(1.9*3/4,false);
  assert.ok(Math.abs(questSignMotion(1.9,false).rise-start.rise)<1e-10);
  assert.ok(high.rise>start.rise&&low.rise<start.rise&&high.light>low.light);
  assert.ok(high.rise+QUEST_WORLD_MARK_SIZE*high.scale/2<QUEST_MARK_HIT.h/2);
});

test("reduced motion freezes position, scale and glow strength",()=>{
  assert.deepEqual(questSignMotion(0,true),questSignMotion(123,true));
  assert.equal(questSignMotion(1,true).rise,0);
});

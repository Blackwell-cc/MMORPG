import { test } from "node:test";
import assert from "node:assert/strict";
import type { MainQuestView } from "@upclass/shared/data/main-quests.ts";
import { AUTO_DEFAULT, huntOrder } from "../src/logic/auto-hunt.ts";
import { questCounts, questHunt } from "../src/logic/quest-hunt.ts";

// (G12.20) AUTO เลือกมอนของเควสหลักที่ตามอยู่ก่อน ถ้ามีในวงและติ๊กชนิดนั้นไว้
const point = { id: "meadow", mapId: "meadow-01", x: 0, y: 0, label: "" };
const view = (o: Partial<MainQuestView> = {}): MainQuestView => ({
  questId: "main-return-06", episode: 6, title: "", status: "active", npc: point, dialogue: [], canAccept: false, canSubmit: false,
  objective: { key: "hunt", label: "", progress: 1, goal: 3, target: point }, ...o,
});

test("an active hunt goal that is not done names its monster type and counted levels", () => {
  assert.deepEqual(questHunt(view(), "meadow-01"), { typeId: "goblin.rookie", questId: "main-return-06", minLevel: 9, maxLevel: 9 });
  assert.deepEqual(questHunt(view({ questId: "main-return-02" }), "meadow-01"), { typeId: "puffcap.sleepy", questId: "main-return-02", minLevel: 2, maxLevel: 3 });
});

test("no goal when the quest is not active, the hunt is full, the step is not a hunt, or we are on another map", () => {
  assert.equal(questHunt(undefined, "meadow-01"), undefined);
  assert.equal(questHunt(view({ status: "ready" }), "meadow-01"), undefined);
  assert.equal(questHunt(view({ status: "complete" }), "meadow-01"), undefined);
  assert.equal(questHunt(view({ objective: { key: "hunt", label: "", progress: 3, goal: 3, target: point } }), "meadow-01"), undefined);
  assert.equal(questHunt(view({ objective: { key: "review-report", label: "", progress: 0, goal: 1, target: point } }), "meadow-01"), undefined);
  assert.equal(questHunt(view(), "town-01"), undefined);
});

test("a monster counts only with the right type and a level inside the range", () => {
  const hunt = questHunt(view(), "meadow-01");
  assert.equal(questCounts(hunt, { typeId: "goblin.rookie", level: 9 }), true);
  assert.equal(questCounts(hunt, { typeId: "goblin.rookie", level: 8 }), false);
  assert.equal(questCounts(hunt, { typeId: "goblin.rookie" }), true);
  assert.equal(questCounts(hunt, { typeId: "crab.pebble", level: 9 }), false);
  assert.equal(questCounts(undefined, { typeId: "goblin.rookie", level: 9 }), false);
});

const me = { x: 0, y: 0 };
const crab = { id: "crab", typeId: "crab.pebble", level: 7, hp: 100, maxHp: 100, x: 100, y: 0 };
const gob8 = { id: "g8", typeId: "goblin.rookie", level: 8, hp: 100, maxHp: 100, x: 200, y: 0 };
const gob9 = { id: "g9", typeId: "goblin.rookie", level: 9, hp: 100, maxHp: 100, x: 600, y: 0 };
const base = { me, anchor: me, config: { ...AUTO_DEFAULT }, mage: false, mobs: [crab, gob8, gob9], drops: [], ready: [], avoid: () => false, clear: () => true };
const quest = { typeId: "goblin.rookie", minLevel: 9, maxLevel: 9 };
const goal = (o: ReturnType<typeof huntOrder>) => o.kind === "attack" ? o.target.id : o.kind === "approach" ? o.id : o.kind;

test("AUTO goes for the counted quest monster in its area before nearer ones", () => {
  assert.equal(goal(huntOrder(base)), "crab");
  assert.equal(goal(huntOrder({ ...base, quest })), "g9");
});

test("AUTO finishes the fight it started before turning to the quest monster", () => {
  assert.equal(goal(huntOrder({ ...base, quest, focus: "crab", mobs: [{ ...crab, hp: 40 }, gob8, gob9] })), "crab");
});

test("with no counted monster in the area, or the type not ticked, AUTO hunts the nearest as before", () => {
  const far = { ...gob9, x: 15 * 64 + 200 };
  assert.equal(goal(huntOrder({ ...base, quest, mobs: [crab, gob8, far] })), "crab");
  assert.equal(goal(huntOrder({ ...base, quest, config: { ...AUTO_DEFAULT, targets: ["crab.pebble"] } })), "crab");
  assert.equal(goal(huntOrder({ ...base, quest: undefined })), "crab");
});

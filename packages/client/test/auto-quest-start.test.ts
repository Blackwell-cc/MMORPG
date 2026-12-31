// (G12.31 เจ้าของสั่ง 30 ธ.ค. 2026) นำทางเควสถึงจุดล่าแล้วเปิด AUTO ให้ทำเควสนั้น
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { MAIN_QUEST_DATA, type MainQuestView } from "@upclass/shared/data/main-quests.ts";
import { AUTO_DEFAULT, huntOrder, questChoice } from "../src/logic/auto-hunt.ts";
import { ThreatWatch } from "../src/logic/auto-live.ts";
import { afterHunt, questCounts, questHunt, tutorialHunt } from "../src/logic/quest-hunt.ts";
import type { TutorialEvent } from "../src/net/tutorial-protocol.ts";

const src = (p: string) => readFileSync(new URL("../src/" + p, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const point = { id: "meadow", mapId: "meadow-01", x: 0, y: 0, label: "" };
const view = (o: Partial<MainQuestView> = {}): MainQuestView => ({
  questId: "main-return-06", episode: 6, title: "", status: "active", npc: point, dialogue: [], canAccept: false, canSubmit: false,
  objective: { key: "hunt", label: "", progress: 1, goal: 3, target: point }, ...o,
});

test("this round hunts the quest monster though it is not ticked, and the player's own choice is untouched", () => {
  const mine = { ...AUTO_DEFAULT, targets: ["slime.leaf"], follow: true };
  const used = questChoice(mine, questHunt(view(), "meadow-01"));
  assert.deepEqual(used.targets, ["slime.leaf", "goblin.rookie"]);
  assert.equal(used.follow, false, "walking to a quest already stopped following");
  assert.deepEqual([mine.targets, mine.follow], [["slime.leaf"], true]);
  assert.equal(questChoice(mine, undefined), mine);
  assert.deepEqual(questChoice({ ...mine, targets: ["goblin.rookie"] }, { typeId: "goblin.rookie" }).targets, ["goblin.rookie"]);
  const me = { x: 0, y: 0 }, goblin = { id: "g", typeId: "goblin.rookie", level: 9, hp: 9, maxHp: 9, x: 100, y: 0 };
  const ask = (config: typeof mine) => huntOrder({ me, anchor: me, config, mage: false, mobs: [goblin], drops: [], ready: [], avoid: () => false, clear: () => true }).kind;
  assert.equal(ask({ ...mine, follow: false }), "wait");
  assert.equal(ask(used), "attack");
});

test("a regional quest counts every level of its monster, so AUTO hunts all of them", () => {
  const quest = MAIN_QUEST_DATA.find((q) => q.objectives.some((o) => (o.target as { typeIds?: readonly string[] } | undefined)?.typeIds))!;
  const step = quest.objectives.find((o) => (o.target as { typeIds?: readonly string[] } | undefined)?.typeIds)!;
  const t = step.target as { mapId: string; typeIds: readonly string[]; minLevel: number; maxLevel: number };
  const hunt = questHunt(view({ questId: quest.id, objective: { key: step.key, label: "", progress: 0, goal: 15, target: point } }), t.mapId)!;
  assert.ok(t.typeIds.length > 1);
  assert.deepEqual(questChoice({ ...AUTO_DEFAULT, targets: [] }, hunt).targets, t.typeIds);
  for (const typeId of t.typeIds) assert.equal(questCounts(hunt, { typeId, level: t.minLevel }), true, typeId);
  assert.equal(questCounts(hunt, { typeId: "slime.leaf", level: t.minLevel }), false);
});

test("Mina's training hunt counts only on its hunting step and on its map", () => {
  const e = (o: Partial<TutorialEvent>): TutorialEvent => ({ step: "hunt-slime", stepIndex: 2, totalSteps: 7, progress: 0, goal: 5, target: { kind: "monster", mapId: "meadow-01", typeId: "slime.leaf" }, ...o });
  assert.deepEqual(tutorialHunt(e({}), "meadow-01"), { typeId: "slime.leaf" });
  assert.equal(tutorialHunt(e({}), "town-01"), undefined);
  assert.equal(tutorialHunt(e({ step: "collect-loot", target: { kind: "drops", mapId: "meadow-01", itemTypeId: "x" } }), "meadow-01"), undefined);
  assert.equal(tutorialHunt(undefined, "meadow-01"), undefined);
});

test("when the hunt is full AUTO says so once: hand it in, or go on to the next step", () => {
  const id = "main-return-06";
  assert.equal(afterHunt(view({ status: "ready", canSubmit: true, objective: undefined }), id), "submit");
  assert.equal(afterHunt(view({ objective: { key: "review-report", label: "", progress: 0, goal: 1, target: point } }), id), "next");
  assert.equal(afterHunt(view({ objective: { key: "hunt", label: "", progress: 3, goal: 3, target: point } }), id), undefined, "the room has not sent the next step yet");
  assert.equal(afterHunt(view({ questId: "main-return-05", canSubmit: true }), id), undefined, "another quest is followed now");
  assert.equal(afterHunt(undefined, id), undefined);
});

test("only a real blow counts as being hit on the way, not a wind-up", () => {
  const w = new ThreatWatch();
  assert.equal(w.hurtWithin(1000, 0), false);
  w.struck("a", 100);
  assert.equal(w.hurtWithin(1000, 100), false);
  w.hurt("a", 200);
  assert.equal(w.hurtWithin(1000, 1200), true);
  assert.equal(w.hurtWithin(1000, 1201), false);
  assert.equal(w.has("a", 1201), true);
});

test("wiring: arrived only, the same start as the AUTO button, and nothing saved for the quest", () => {
  const field = src("scenes/FieldScene.ts"), control = src("scenes/auto-control.ts");
  assert.match(field, /if \(rec === this\.questWalk\?\.rec\) \{\n\s+if \(rec\.stop === "arrived"\) this\.huntArrival = this\.questWalk\.point;\n\s+this\.questWalk = undefined;/);
  assert.match(field, /if\(why === "arrived" && at && this\.autoWalk\.log\.at\(-1\)\?\.target\.kind === "monster"\)this\.huntArrival=/);
  assert.match(field, /private cancelMainNavigation\(\):void \{\n\s+this\.huntArrival=undefined;/);
  assert.match(field, /private beginQuestWalk\(owner:QuestNavOwner\):void \{\n\s+this\.huntArrival=undefined;/);
  assert.equal(control.match(/this\.run = \{mapId/g)?.length, 1, "one way to start");
  assert.match(control, /const start = \(\) => this\.begin\(mapId, types\);/);
  assert.match(control, /this\.begin\(mapId, types, hunt\)/);
  assert.doesNotMatch(control, /save\w*\([^)]*questChoice/);
});

test("G12.38 an open window (character, bag, map, AUTO settings) does not hold AUTO back at the quest spot", () => {
  const control = src("scenes/auto-control.ts");
  const part = (from: string, to: string) => control.slice(control.indexOf(from), control.indexOf(to, control.indexOf(from)));
  const quest = part("startForQuest(hunt:QuestHunt):boolean {", "\n  }\n"), begin = part("private begin(", "\n  }\n"), press = part("private toggle(", "const start =");
  assert.ok(quest.length > 100 && begin.length > 100 && press.length > 100);
  assert.doesNotMatch(quest, /blocked|this\.open|isOpen/);
  assert.doesNotMatch(begin, /blocked|isOpen/);
  assert.match(press, /\(settings && s\.blocked\)/, "only the settings page waits for the other windows");
});

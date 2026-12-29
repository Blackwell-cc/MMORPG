import { test } from "node:test";
import assert from "node:assert/strict";
import { MAIN_QUEST_DATA, type MainQuestView } from "@upclass/shared/data/main-quests.ts";
import { TUTORIAL_COMPLETION_REWARD } from "@upclass/shared/data/tutorial.ts";
import { journalEntries } from "../src/logic/quest-journal.ts";
import { stackPlates } from "../src/logic/nameplates.ts";
import type { TutorialEvent } from "../src/net/tutorial-protocol.ts";
import { FIRST_HUNT, storyOffer } from "../src/logic/quest-offer.ts";
import { CLASS_PATH_LINE_ID, ClassPathControl } from "../src/logic/class-path-control.ts";

const tutorial = (step: TutorialEvent["step"]): TutorialEvent => ({
  step, stepIndex: 0, totalSteps: 7, progress: 0, goal: 1, target: null,
});
const story = (index: number, status: MainQuestView["status"]): MainQuestView => {
  const q = MAIN_QUEST_DATA[index]!;
  return {
    questId: q.id, episode: q.episode, title: q.title, status, dialogue: [],
    npc: { id: "mina", label: "มีนา", x: 0, y: 0, mapId: "town-01" },
    canAccept: status === "available", canSubmit: status === "ready",
  };
};

test("tutorial uses the NPC offer and only the server's current step", () => {
  const [start] = journalEntries(tutorial("join-guild"), story(0, "locked"));
  assert.equal(start?.offer, FIRST_HUNT);
  assert.equal(start?.status, "รับได้");
  assert.deepEqual(start?.offer.reward, TUTORIAL_COMPLETION_REWARD);
  const [hunt] = journalEntries({ ...tutorial("hunt-slime"), progress: 2, goal: 3 });
  assert.equal(hunt?.progress, "2 / 3");
  assert.equal(hunt?.status, "กำลังทำ");
  assert.equal(journalEntries(tutorial("sell-loot"))[0]?.progress, undefined);
  assert.equal(journalEntries(tutorial("report-guild"))[0]?.status, "พร้อมส่ง");
});

test("sequential history shows only known chapters with their own goals and rewards", () => {
  const done = tutorial("done");
  assert.deepEqual(journalEntries(undefined, story(0, "locked")), []);
  assert.equal(journalEntries(done, story(0, "locked")).length, 1);
  const main = MAIN_QUEST_DATA.filter(q => !("lane" in q));
  for (const [i, chapter] of main.entries()) {
    const view = story(i, "available");
    if (chapter.episode > 6) view.completedQuestIds = main.slice(0, i).map(q => q.id);
    const rows = journalEntries(done, view);
    assert.equal(rows.length, i + 2);
    assert.equal(rows[0]?.status, "รับได้");
    assert.deepEqual(rows[0]?.offer, storyOffer(chapter.id));
    assert.ok(rows.slice(1).every(row => row.status === "สำเร็จแล้ว"));
    assert.equal(rows.at(-1)?.offer, FIRST_HUNT);
  }
  assert.ok(journalEntries(done, story(MAIN_QUEST_DATA.length - 1, "complete")).every(r => r.status === "สำเร็จแล้ว"));
});

test("server progress and turn-in state replace the current row without modifying the snapshot", () => {
  const v = story(1, "active");
  v.objective = { key: MAIN_QUEST_DATA[1]!.objectives[0]!.key, label: "เป้าหมาย", progress: 1, goal: 4, target: v.npc };
  const active = journalEntries(tutorial("done"), Object.freeze(v))[0]!;
  assert.equal(active.progress, "1 / 4");
  const ready = journalEntries(tutorial("done"), story(1, "ready"))[0]!;
  assert.equal(ready.id, active.id);
  assert.equal(ready.status, "พร้อมส่ง");
  assert.equal(ready.progress, undefined);
  assert.match(ready.action, /มีนา/);
});

test("G10.67 the class quest is in the journal with the same parts as its box, and leaves with the box", () => {
  let job = "novice";
  const c = new ClassPathControl({
    jobId: () => job, level: () => 10, mapId: () => "meadow-01", position: () => undefined,
    navigate: () => {}, walking: () => false, stopNavigation: () => {}, talk: () => {},
  });
  const rows = () => journalEntries(tutorial("done"), story(1, "active"), undefined, c.line);
  const without = rows();
  assert.ok(without.every(r => r.id !== CLASS_PATH_LINE_ID), "not known from the server yet");
  c.talked = false;
  const [row, ...rest] = rows();
  assert.deepEqual(rest, without, "the other rows do not change");
  assert.deepEqual([row?.id, row?.status, row?.action, row?.progress], [CLASS_PATH_LINE_ID, "กำลังทำ", "คุยครูนาเดีย", "0 / 2"]);
  assert.deepEqual(row?.offer.goals.map(g => [g.title, g.count]), [["คุยครูนาเดีย", "1 ครั้ง"], ["เลือกอาชีพ", "1 ครั้ง"]]);
  assert.equal(row?.offer.reward, undefined);
  c.talked = true;
  assert.deepEqual([rows()[0]?.action, rows()[0]?.progress, rows()[0]?.offer.goals[0]?.count], ["เลือกอาชีพ", "1 / 2", "สำเร็จ"]);
  assert.equal(journalEntries(tutorial("hunt-slime"), undefined, undefined, c.line).length, 2, "also during the tutorial");
  job = "warrior";
  assert.deepEqual(rows(), without);
});

test("player and party bars clear the fixed NPC name and quest marker without moving distant bars", () => {
  const me = { id: "me", depth: 0, x: 100, top: 70, width: 100, height: 46, self: true };
  const lifts = stackPlates([me, { ...me, id: "ally", self: false }, { ...me, id: "far", x: 600 }], 2, [
    { left: 30, right: 185, top: 100, bottom: 142 },
    { left: 80, right: 120, top: 60, bottom: 100 },
  ]);
  assert.equal(lifts.get("far"), 0);
  assert.ok(me.top + me.height - lifts.get("me")! <= 58);
  assert.ok(lifts.get("ally")! >= lifts.get("me")! + me.height + 2);
});

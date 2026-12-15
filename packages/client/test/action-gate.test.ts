import { test } from "node:test";
import assert from "node:assert/strict";
import { WARRIOR_BASH, WARRIOR_BASIC_COMBO, WARRIOR_COMBAT, WARRIOR_SKILL1, WARRIOR_THRUST } from "@upclass/shared/data/warrior.ts";
import { ActionGate } from "../src/logic/action-gate.ts";

const EARLY = WARRIOR_COMBAT.inputBufferMs - 50;
const make = () =>
  new ActionGate({
    basicMoveId: "warrior.basic",
    skillMoveId: WARRIOR_SKILL1.moveId,
    comboStages: WARRIOR_BASIC_COMBO.length,
    comboWindowMs: WARRIOR_COMBAT.comboWindowMs,
    sendEarlyMs: EARLY,
  });
const step = (i: number) => WARRIOR_BASIC_COMBO[i]!.durationMs;

test("first basic attack starts right away at combo step 0", () => {
  const g = make();
  const p = g.plan("basic", 1_000)!;
  assert.equal(p.comboIndex, 0);
  assert.equal(p.startAt, 1_000);
  assert.equal(p.waitMs, 0);
  assert.equal(p.move.durationMs, step(0));
});

test("only one request waits for an answer at a time", () => {
  const g = make();
  g.sent("r1", g.plan("basic", 1_000)!);
  assert.equal(g.plan("basic", 5_000), null);
  g.confirm({ requestId: "r1", moveId: "warrior.basic", comboIndex: 0, startedAt: 1_000 });
  assert.equal(g.waiting, false);
  assert.notEqual(g.plan("basic", 5_000), null);
});

test("next combo step may be sent just inside the server buffer, never earlier", () => {
  const g = make();
  g.confirm({ moveId: "warrior.basic", comboIndex: 0, startedAt: 1_000 });
  const ends = 1_000 + step(0);
  assert.equal(g.plan("basic", ends - EARLY - 1), null, "too early: the server would answer busy");
  const p = g.plan("basic", ends - EARLY)!;
  assert.equal(p.comboIndex, 1);
  assert.equal(p.startAt, ends, "starts exactly when the previous step ends");
  assert.equal(p.waitMs, EARLY);
  assert.ok(EARLY < WARRIOR_COMBAT.inputBufferMs);
});

test("combo follows the table, wraps after the last step, and resets after the window", () => {
  const g = make();
  g.confirm({ moveId: "warrior.basic", comboIndex: 2, startedAt: 1_000 });
  const ends = 1_000 + step(2);
  assert.equal(g.plan("basic", ends)!.comboIndex, 0, "wraps to the first step");
  g.confirm({ moveId: "warrior.basic", comboIndex: 0, startedAt: 3_000 });
  const late = 3_000 + step(0) + WARRIOR_COMBAT.comboWindowMs + 1;
  assert.equal(g.plan("basic", late)!.comboIndex, 0, "too slow: back to step 0");
  assert.equal(g.plan("basic", late - 2)!.comboIndex, 1);
});

test("skill keeps the character busy for its length and has its own cooldown", () => {
  const g = make();
  g.confirm({ moveId: WARRIOR_SKILL1.moveId, startedAt: 1_000 });
  const busyEnds = 1_000 + WARRIOR_SKILL1.durationMs;
  const ready = 1_000 + WARRIOR_SKILL1.cooldownMs;
  assert.equal(g.busyUntil, busyEnds);
  assert.equal(g.plan("basic", busyEnds - EARLY - 1), null);
  assert.equal(g.plan("basic", busyEnds - EARLY)!.startAt, busyEnds);
  assert.equal(g.plan("basic", busyEnds)!.comboIndex, 0, "skill breaks the combo");
  assert.equal(g.plan("skill", busyEnds), null, "still on cooldown");
  assert.equal(g.plan("skill", ready - EARLY)!.startAt, ready);
  assert.equal(g.skillReadyAtServer(), ready);
});

test("a skill waiting for its answer already counts toward the cooldown shown", () => {
  const g = make();
  const p = g.plan("skill", 2_000)!;
  g.sent("s1", p);
  assert.equal(g.skillReadyAtServer(), 2_000 + WARRIOR_SKILL1.cooldownMs);
  g.drop("s1");
  assert.equal(g.skillReadyAtServer(), Number.NEGATIVE_INFINITY, "rejected: nothing on cooldown");
  assert.notEqual(g.plan("skill", 2_000), null);
});

test("unknown moves and reset", () => {
  const g = make();
  assert.equal(g.confirm({ moveId: "slime.nope", startedAt: 1_000 }), undefined);
  g.confirm({ moveId: "warrior.basic", comboIndex: 1, startedAt: 1_000 });
  g.reset();
  assert.equal(g.busyUntil, Number.NEGATIVE_INFINITY);
  assert.equal(g.plan("basic", 0)!.comboIndex, 0);
});

// (G5.19 แชมป์) สกิล R T G B Y: คูลดาวน์แยกท่า · ท่าที่ยังติดคูลดาวน์ไม่กันท่าอื่น
test("each skill keeps its own cooldown; one skill on cooldown does not block another", () => {
  const g = make();
  g.confirm({ moveId: WARRIOR_BASH.moveId, startedAt: 1_000 });
  const free = 1_000 + WARRIOR_BASH.durationMs;
  assert.equal(g.skillReadyAtServer(WARRIOR_BASH.moveId), 1_000 + WARRIOR_BASH.cooldownMs);
  assert.equal(g.skillReadyAtServer(WARRIOR_THRUST.moveId), Number.NEGATIVE_INFINITY);
  assert.equal(g.skillReadyAtServer(), Number.NEGATIVE_INFINITY, "sweep untouched");
  assert.equal(g.plan("skill", free, WARRIOR_BASH.moveId), null, "bash still on cooldown");
  const thrust = g.plan("skill", free, WARRIOR_THRUST.moveId)!;
  assert.equal(thrust.moveId, WARRIOR_THRUST.moveId);
  assert.equal(thrust.move, WARRIOR_THRUST);
  g.sent("t1", thrust);
  assert.equal(g.skillReadyAtServer(WARRIOR_THRUST.moveId), thrust.startAt + WARRIOR_THRUST.cooldownMs, "waiting answer counts");
  assert.equal(g.skillReadyAtServer(WARRIOR_BASH.moveId), 1_000 + WARRIOR_BASH.cooldownMs);
  assert.equal(g.plan("skill", free, "warrior.basic"), null, "basic is not a skill");
  g.reset();
  assert.equal(g.skillReadyAtServer(WARRIOR_BASH.moveId), Number.NEGATIVE_INFINITY);
});

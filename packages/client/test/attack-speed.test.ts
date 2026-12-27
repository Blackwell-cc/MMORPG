// (G4.28 แชมป์ ทีม H 23 ธ.ค. 2026) ตีไวฝั่งไคลเอนต์: ประตูส่งท่า เวลาท่าที่ทาย และท่าทางของ Warrior เล่นเร็วเท่าเซิร์ฟเวอร์
// - ประตูส่ง (ActionGate) ใช้เวลาจากเหตุการณ์ที่ยืนยันแล้ว (ActionEvent.rate) ไม่เร็วกว่าที่เซิร์ฟเวอร์รับ
// - ท่าที่ทายก่อนคำตอบใช้ค่าตีไวล่าสุดจาก S2C.growth (setRate) · สกิลมีคูลดาวน์ไม่เร่ง
// - โครง V99g ของ Codex อ่านเวลาจาก action.move: ท่าที่เร่ง 1.4 เท่า ณ เวลา t/1.4 ได้ท่าเดียวกับท่าปกติ ณ เวลา t
import { test } from "node:test";
import assert from "node:assert/strict";
import { WARRIOR_BASIC_COMBO, WARRIOR_COMBAT, WARRIOR_SKILL1 } from "@upclass/shared/data/warrior.ts";
import { ARCHER_BASIC, ARCHER_SEED, ARCHER_VOLLEY } from "@upclass/shared/data/archer.ts";
import { trialMageAttack } from "@upclass/shared/data/mage-541.ts";
import { attackRate, castTimeFactor, eventRate, scaleMove, speedsUp, spellTimeOf } from "@upclass/shared/rules/attack-speed.ts";
import { ActionGate } from "../src/logic/action-gate.ts";
import { makeAction } from "../src/art/world/warrior.ts";
import { strike } from "../src/art/world/codex/warrior-v99g/warrior-play-v99f/poses.mjs";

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

test("G4.28 shared helpers: rate from stats and events, which moves speed up, scaled move times", () => {
  assert.equal(attackRate({ attackSpeedPct: 140 }), 1.4);
  for (const bad of [undefined, {}, { attackSpeedPct: 0 }, { attackSpeedPct: Number.NaN }]) assert.equal(attackRate(bad), 1);
  assert.equal(eventRate({ rate: 1.25 }), 1.25);
  for (const bad of [undefined, {}, { rate: 0 }, { rate: -1 }, { rate: Number.POSITIVE_INFINITY }]) assert.equal(eventRate(bad), 1);
  assert.equal(castTimeFactor({ castSpeedPct: 125 }), 0.8);
  assert.equal(castTimeFactor(undefined), 1);
  assert.equal(speedsUp("basic", ARCHER_BASIC), true);
  assert.equal(speedsUp("skill", ARCHER_VOLLEY), false, "(G5.109) volley has a 2 s cooldown now");
  assert.equal(speedsUp("skill", ARCHER_SEED), true, "seed has no cooldown");
  assert.equal(speedsUp("skill", WARRIOR_SKILL1), false, "skills with a cooldown keep their timing");
  const move = WARRIOR_BASIC_COMBO[1]!;
  assert.equal(scaleMove(move, 1), move, "rate 1 keeps the table object");
  const fast = scaleMove(move, 1.4);
  assert.equal(fast.durationMs, move.durationMs / 1.4);
  fast.beats.forEach((b, i) => {
    const src = move.beats[i]!;
    assert.equal(b.atMs, src.atMs / 1.4);
    assert.equal(b.swingAtMs, src.swingAtMs === undefined ? undefined : src.swingAtMs / 1.4);
    assert.equal(b.damage, src.damage, "only time changes");
  });
  assert.equal(move.durationMs, WARRIOR_BASIC_COMBO[1]!.durationMs, "the table is not changed");
  const volley = scaleMove(ARCHER_VOLLEY, 1.25);
  assert.deepEqual(volley.beats.map((b) => b.atMs), ARCHER_VOLLEY.beats.map((b) => b.atMs / 1.25));
});

test("G4.28 spell time factor is read back from the event's first beat (haste × cast speed), clamped 0.25–1", () => {
  const fire = trialMageAttack("mage541.fire.1", 1)!;
  const first = fire.move.beats[0]!.atMs;
  assert.equal(spellTimeOf({ startedAt: 1000, resolvesAt: 1000 + first }, fire.move), 1);
  assert.ok(Math.abs(spellTimeOf({ startedAt: 1000, resolvesAt: 1000 + first / 1.4 }, fire.move) - 1 / 1.4) < 1e-9);
  assert.equal(spellTimeOf({ startedAt: 1000, resolvesAt: 1000 + first * 3 }, fire.move), 1, "never slower than the table");
  assert.equal(spellTimeOf({ startedAt: 1000, resolvesAt: 1000 }, fire.move), 0.25);
  assert.equal(spellTimeOf({ startedAt: 0, resolvesAt: 10 }, { beats: [] }), 1);
});

test("G4.28 gate: a confirmed fast swing ends at duration ÷ rate; the next step goes inside the buffer, never earlier", () => {
  const g = make();
  g.setRate(1.4);
  const p0 = g.plan("basic", 1_000)!;
  assert.equal(p0.rate, 1.4, "the predicted swing uses the last growth rate");
  g.sent("r1", p0);
  g.confirm({ requestId: "r1", moveId: "warrior.basic", comboIndex: 0, startedAt: 1_000, rate: 1.4 });
  const ends = 1_000 + step(0) / 1.4;
  assert.equal(g.endOf({ startedAt: 1_000, rate: 1.4 }, WARRIOR_BASIC_COMBO[0]!), ends);
  assert.equal(g.plan("basic", ends - EARLY - 1), null, "too early: the server would answer busy");
  const p1 = g.plan("basic", ends - EARLY)!;
  assert.equal(p1.comboIndex, 1, "combo still chains");
  assert.equal(p1.startAt, ends);
  assert.equal(p1.rate, 1.4);
  // The combo window counts from the faster end, and is not itself shortened (the server does the same).
  const g2 = make();
  g2.confirm({ moveId: "warrior.basic", comboIndex: 0, startedAt: 1_000, rate: 1.4 });
  assert.equal(g2.plan("basic", ends + WARRIOR_COMBAT.comboWindowMs)!.comboIndex, 1);
  assert.equal(g2.plan("basic", ends + WARRIOR_COMBAT.comboWindowMs + 1)!.comboIndex, 0);
});

test("G4.28 gate: confirmed timing comes from the event, not from the predicted rate", () => {
  const g = make();
  g.setRate(1.4);
  g.confirm({ moveId: "warrior.basic", comboIndex: 0, startedAt: 1_000 }); // server sent no rate: normal speed
  const ends = 1_000 + step(0);
  assert.equal(g.plan("basic", ends - EARLY - 1), null, "a stale fast prediction never sends before the server accepts");
  assert.equal(g.plan("basic", ends - EARLY)!.startAt, ends);
  const s = make();
  s.setRate(1.4);
  assert.equal(s.plan("skill", 1_000)!.rate, 1, "skills with a cooldown are not sped up");
  s.setRate(Number.NaN);
  assert.equal(s.plan("basic", 1_000)!.rate, 1, "a bad rate falls back to normal speed");
});

/** Every joint number of a pose, in a fixed order (to compare poses up to float rounding). */
function joints(pose: unknown): number[] {
  if (typeof pose === "number") return [pose];
  if (!pose || typeof pose !== "object") return [];
  return Object.keys(pose).sort().flatMap((k) => joints((pose as Record<string, unknown>)[k]));
}
function samePose(a: unknown, b: unknown, label: string) {
  const x = joints(a), y = joints(b);
  assert.equal(x.length, y.length, label);
  assert.ok(x.length > 20, label);
  x.forEach((v, i) => assert.ok(Math.abs(v - y[i]!) < 1e-6, `${label}: joint ${i} ${v} ≠ ${y[i]}`));
}

test("G4.28 Warrior body: the Codex rig plays a fast action at t ÷ rate exactly like a normal one at t", () => {
  for (const combo of [0, 1, 2]) {
    const normal = makeAction({ moveId: "warrior.basic", comboIndex: combo, kind: "basic", angle: 0, startAt: 10, own: true })!;
    const fast = makeAction({ moveId: "warrior.basic", comboIndex: combo, kind: "basic", angle: 0, startAt: 10, own: true, rate: 1.4 })!;
    assert.equal(fast.move.durationMs, step(combo) / 1.4);
    assert.equal(makeAction({ moveId: "warrior.basic", comboIndex: combo, kind: "basic", angle: 0, startAt: 10, own: true, rate: 1 })!.move, normal.move);
    for (const ms of [0, 40, step(combo) * 0.3, step(combo) * 0.47, step(combo) * 0.8, step(combo)]) {
      samePose(strike(fast, 10 + ms / 1.4 / 1000), strike(normal, 10 + ms / 1000), `combo ${combo} at ${ms} ms`);
    }
    const mid = step(combo) * 0.45;
    const a = joints(strike(fast, 10 + mid / 1000)), b = joints(strike(normal, 10 + mid / 1000));
    assert.ok(a.some((v, i) => Math.abs(v - b[i]!) > 1), "at the same clock time the fast swing is further along");
  }
});

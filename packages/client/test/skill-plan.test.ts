import { test } from "node:test";
import assert from "node:assert/strict";
import { classStartPoints, decideLearn, skillRanksOf } from "@upclass/shared/rules/growth.ts";
import { FREE_RANKS_BEFORE_G592 } from "@upclass/shared/data/growth.ts";
import { changeRank, dependent, previewPlan, validPlan, type SkillPlan } from "../src/logic/skill-plan.ts";

// (G5.92) ทุกท่าเริ่ม 0: ตัวตั้งต้นเรียนระดับเท่าระดับฟรีเดิมไว้แล้ว (ดาบกวาด 2 แทงเปิดทาง กระแทกโล่ ตั้งหลัก 1)
// (G5.111) เงื่อนไขทุกขั้นเป็นระดับ 5: ตัวอย่างนี้เรียนแทงเปิดทางและกระแทกโล่ 5 ไว้แล้ว ดาบกวาด 4
const START = { ...FREE_RANKS_BEFORE_G592.warrior!, "warrior.thrust": 5, "warrior.bash": 5, "warrior.skill1": 4 };
const JOB = 9 + Object.values(START).reduce((a, b) => a + b, 0); // (G4.60) แต้มเท่ากับ Job Lv: ลงไว้แล้วตาม START เหลือ 9
const base = { skillRanks: skillRanksOf(START), skillPoints: 9, jobLevel: JOB };
const sweep = "warrior.skill1", cleave = "warrior.cleave", guard = "warrior.guard", rally = "warrior.rally";
const add = (plan: SkillPlan, id: string) => changeRank(base, plan, id, 1);

test("G4.12: two branches use preview prerequisites, only changed targets are submitted", () => {
  const plan = [sweep, cleave, cleave, ...Array<string>(5).fill(guard), rally].reduce(add, {} as SkillPlan);
  assert.deepEqual(plan, { [sweep]: 5, [cleave]: 2, [guard]: 5, [rally]: 1 });
  assert.equal(validPlan(base, plan), true);
  const result = decideLearn(JOB, START, plan, undefined, classStartPoints(false), "warrior");
  assert.ok(result.ok, JSON.stringify(result));
  assert.equal(result.spent, 9);
  assert.equal(previewPlan(base, plan).left, 0);
  assert.deepEqual(base.skillRanks, skillRanksOf(START));
  assert.equal(base.skillPoints, 9);
});

test("G4.12: undo only uncommitted ranks, keep prerequisites of planned skills", () => {
  assert.deepEqual(add({}, cleave), {});
  assert.deepEqual(changeRank(base, {}, sweep, -1), {});
  const plan = [sweep, sweep, cleave].reduce(add, {} as SkillPlan);
  const one = changeRank(base, plan, sweep, -1);
  assert.equal(one[sweep], 5);
  assert.equal(dependent(one, sweep)?.id, cleave);
  assert.equal(changeRank(base, one, sweep, -1), one);
  assert.deepEqual(changeRank(base, changeRank(base, one, cleave, -1), sweep, -1), {});
});

test("G4.12: enforce max, points, disabled skills and stale requests", () => {
  assert.equal(validPlan(undefined, {}), false);
  assert.equal(validPlan(base, {}), false);
  assert.deepEqual(add({}, "warrior.pace"), {});
  assert.deepEqual(add({}, "unknown"), {});
  let plan: SkillPlan = {};
  for (let i = 0; i < 10; i++) plan = add(plan, sweep);
  assert.equal(plan[sweep], 10);
  plan = [guard, guard, guard].reduce(add, plan);
  assert.equal(previewPlan(base, plan).left, 0);
  assert.equal(add(plan, rally), plan);
  assert.ok(validPlan(base, plan));
  assert.equal(validPlan({ ...base, skillPoints: 8 }, plan), false);
  assert.equal(validPlan({ ...base, skillRanks: skillRanksOf({ [guard]: 3 }) }, plan), false);
  assert.equal(validPlan(base, { [cleave]: 1 }), false);
  assert.equal(validPlan(base, { [sweep]: 1 }), false);
});

test("G4.12: after a save count only new levels above the confirmed ranks", () => {
  const source = { ...base, skillRanks: skillRanksOf({ ...START, [sweep]: 3, [guard]: 2 }), skillPoints: 6 };
  const plan = changeRank(source, {}, guard, 1);
  assert.equal(plan[guard], 3);
  assert.equal(previewPlan(source, plan).spent, 1);
  assert.ok(validPlan(source, plan));
  assert.deepEqual(changeRank(source, plan, guard, -1), {});
});

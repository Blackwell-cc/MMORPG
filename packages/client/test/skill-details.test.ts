import { test } from "node:test";
import assert from "node:assert/strict";
import { SKILLS } from "@upclass/shared/data/growth.ts";
import { warriorSkillDamage } from "@upclass/shared/data/warrior.ts";
import { skillDetails } from "../src/logic/skill-details.ts";

test("unknown skills and rank zero never invent current effects", () => {
  assert.equal(skillDetails("unknown", 0, 0), undefined);
  for (const skill of SKILLS) {
    const view = skillDetails(skill.id, 0, 0)!;
    assert.deepEqual(view.columns.map(c => c.rank), [0, 1]);
    assert.equal(view.columns[0]!.value, "ยังไม่เรียน");
    assert.deepEqual(view.bonuses.map(b => b.level), [5, 10]);
    assert.ok(skill.inGame);
    assert.notEqual(view.columns[1]!.value, "—");
  }
});

test("physical damage uses combat tuning at every rank, including a multi-point plan", () => {
  for (const id of ["warrior.thrust", "warrior.bash", "warrior.cleave"]) {
    for (let rank = 2; rank < 10; rank++) {
      const view = skillDetails(id, 1, rank)!;
      assert.deepEqual(view.columns.map(c => c.value), [1, rank, rank + 1].map(n => String(warriorSkillDamage(id, n))));
      assert.equal(view.delta, `+${warriorSkillDamage(id, rank + 1) - warriorSkillDamage(id, rank)} หน่วย`);
    }
  }
  const sweep = skillDetails("warrior.skill1", 2, 2)!;
  assert.equal(sweep.delta, "ค่าเดิม");
  assert.equal("unlock" in sweep, false);
  assert.equal(skillDetails("warrior.rally", 1, 1)!.columns[0]!.value, "4 วินาที");
});

test("guard duration unlock is active only after server confirmation", () => {
  const guard = (actual: number, plan: number) => skillDetails("warrior.guard", actual, plan)!;
  assert.equal(guard(0, 1).bonuses[0]!.state, "locked");
  assert.equal(guard(1, 4).bonuses[0]!.state, "next");
  assert.equal(guard(1, 4).delta, "DEF +5% · +2 วิ");
  assert.deepEqual(guard(4, 4).columns.map(c => c.value), ["+25% · 8 วิ", "+30% · 10 วิ"]);
  assert.equal(guard(4, 5).bonuses[0]!.state, "planned");
  assert.equal(guard(5, 5).bonuses[0]!.state, "active");
  assert.equal(guard(5, 5).delta, "ค่าเดิม");
});

test("all skills distinguish plans from active bonuses", () => {
  for (const skill of SKILLS) {
    for (const actual of [1, skill.maxRank]) {
      const view = skillDetails(skill.id, actual, skill.maxRank)!;
      assert.equal(view.delta, "ระดับสูงสุด");
      assert.equal(view.columns.some(c => c.kind === "next"), false);
      assert.deepEqual(view.bonuses.map(b => b.state), actual === 1 ? ["planned", "planned"] : ["active", "active"]);
    }
    for (const [i, level] of [5, 10].entries()) {
      const state = (a: number, p: number) => skillDetails(skill.id, a, p)!.bonuses[i]!.state;
      assert.equal(state(level - 2, level - 2), "locked");
      assert.equal(state(level - 1, level - 1), "next");
      assert.equal(state(level - 1, level), "planned");
      assert.equal(state(level, level), "active");
    }
  }
});

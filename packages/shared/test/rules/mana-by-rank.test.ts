// (G4.49 G4.50 เจ้าของสั่ง 31 ธ.ค. 2026) มานาตามระดับสกิล: ทุกสกิล ทุกระดับ ทุกอาชีพ
import assert from "node:assert/strict";
import { test } from "node:test";
import { MANA_BY_RANK, MANA_TABLES, type ManaPlan } from "../../src/data/mana-ranks.ts";
import { skillMpCost } from "../../src/rules/mana.ts";
import { growth, manaSkills } from "./mana-value.ts";

const E = 1e-9;
function withPlan(plan: ManaPlan, run: () => void) {
  const before = MANA_BY_RANK.plan;
  MANA_BY_RANK.plan = plan;
  try { run(); } finally { MANA_BY_RANK.plan = before; }
}

test("G4.50 flat = มานาเดิมทุกระดับ (ก่อนเจ้าของเลือก เกมไม่เปลี่ยน)", () => withPlan("flat", () => {
  for (const s of manaSkills()) for (let r = 0; r <= s.max; r++) assert.equal(skillMpCost(s.id, r), s.base, `${s.id} ${r}`);
}));

for (const plan of ["light", "medium"] as const) test(`G4.49 ${plan}: ครบทุกสกิล ระดับ 1 เท่าเดิม เลขเต็ม ขึ้นไม่เกินระดับละ 1 และคุ้มกว่าระดับ 1 เสมอ`, () => withPlan(plan, () => {
  const skills = manaSkills();
  assert.deepEqual(Object.keys(MANA_TABLES[plan]).sort(), skills.map((s) => s.id).sort());
  for (const s of skills) {
    assert.equal(MANA_TABLES[plan][s.id]!.length, s.max, s.id);
    assert.equal(skillMpCost(s.id, 1), s.base, `${s.id}: ระดับ 1`);
    assert.equal(skillMpCost(s.id, 0), s.base, `${s.id}: ยังไม่เรียน`);
    assert.equal(skillMpCost(s.id, 99), skillMpCost(s.id, s.max), `${s.id}: เกินระดับสูงสุด`);
    let paidAt = 1;
    for (let r = 1; r <= s.max; r++) {
      const cost = skillMpCost(s.id, r);
      assert.ok(Number.isInteger(cost) && cost >= 6, `${s.id} ${r}: ${cost}`);
      if (r === 1) continue;
      const before = skillMpCost(s.id, r - 1);
      assert.ok(cost === before || cost === before + 1, `${s.id} ${r}: กระโดด ${before} → ${cost}`);
      assert.ok(growth(s.id, r - 1, r) >= 1 - E, `${s.id} ${r}: ความแรงลด`);
      assert.ok(growth(s.id, 1, r) * s.base / cost >= 1 - E, `${s.id} ${r}: แรงต่อมานาต่ำกว่าระดับ 1`);
      // เบา: คุ้มขึ้นหรือเท่าเดิมทุกระดับ · กลาง: มานาที่ขึ้นจ่ายด้วยความแรงที่สะสมตั้งแต่ขึ้นครั้งก่อน
      if (cost > before) {
        assert.ok(growth(s.id, plan === "light" ? r - 1 : paidAt, r) * before / cost >= 1 - E, `${s.id} ${r}: ความแรงไม่พอจ่ายมานาที่ขึ้น`);
        paidAt = r;
      }
    }
  }
}));

test("G4.49 กลาง: ระดับสูงสุดของทุกสกิลใช้มานามากกว่าระดับ 1 แต่คุ้มกว่าเดิม", () => withPlan("medium", () => {
  for (const s of manaSkills()) {
    assert.ok(skillMpCost(s.id, s.max) > s.base, s.id);
    assert.ok(growth(s.id, 1, s.max) * s.base / skillMpCost(s.id, s.max) > 1.05, s.id);
  }
}));

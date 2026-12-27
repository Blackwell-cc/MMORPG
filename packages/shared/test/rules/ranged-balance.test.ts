import { test } from "node:test";
import assert from "node:assert/strict";
import { ARCHER_BASIC } from "../../src/data/archer.ts";
import { MAGE_BASIC } from "../../src/data/mage.ts";
import { trialMageAttack } from "../../src/data/mage-541.ts";
import { WARRIOR_BASIC_COMBO } from "../../src/data/warrior.ts";
import { basicPower, rangedSkillScale, RANGED_SKILL_SCALE } from "../../src/rules/class-opening.ts";

// 21 ธ.ค. เจ้าของสั่งปรับสมดุล: ตีธรรมดาของ Archer และ Mage ต้องใกล้ Warrior · สกิลต้องคุ้มกว่าตีธรรมดา
const warriorDps = WARRIOR_BASIC_COMBO.reduce((t, m) => t + m.beats[0]!.damage, 0) * 1000 / WARRIOR_BASIC_COMBO.reduce((t, m) => t + m.durationMs, 0);

// (G5.95 · 26 ธ.ค.) เจ้าของรับให้ Mage ตีปกติถี่ขึ้น 25% ดาเมจต่อนัดเท่าเดิม เทียบกับ Warrior หลังหักส่วนนั้น
const MAGE_TEMPO = 1.25;
test("ranged basic attacks stay within 15% of the Warrior combo once boosted", () => {
  const archer = basicPower("archer", ARCHER_BASIC.moveId, ARCHER_BASIC.beats[0].damage) * 1000 / ARCHER_BASIC.durationMs;
  const mage = basicPower("mage", MAGE_BASIC.moveId, MAGE_BASIC.beats[0].damage) * 1000 / MAGE_BASIC.durationMs;
  for (const dps of [archer, mage / MAGE_TEMPO]) assert.ok(dps > warriorDps * .85 && dps < warriorDps * 1.15, `${dps} vs ${warriorDps}`);
});

test("only the Archer and Mage skills are scaled, never the basic shots or Warrior moves", () => {
  assert.equal(rangedSkillScale("archer.volley"), RANGED_SKILL_SCALE.archer);
  assert.equal(rangedSkillScale("archer.pierce"), RANGED_SKILL_SCALE.archer);
  assert.equal(rangedSkillScale("mage541.fire.1"), RANGED_SKILL_SCALE.mage);
  assert.equal(rangedSkillScale("mage541.fire.advanced"), RANGED_SKILL_SCALE.mage);
  for (const id of ["archer.basic", "mage.basic", "warrior.basic", "warrior.cleave"]) assert.equal(rangedSkillScale(id), 1, id);
});

test("a rank 1 spell beats a basic cast of the same length, so spending MP is worth it", () => {
  // The second slot now distributes its power across three ground hits. (G4.38) 7.5 → 9.5 so it beats Fire Ball per MP.
  const [one, two, three] = [1, 2, "advanced"].map((tier) => trialMageAttack(`mage541.fire.${tier}`)!.move.beats[0]!.damage);
  assert.deepEqual([one, two, three], [19, 9.5, 16]);
  const fire1 = one! * RANGED_SKILL_SCALE.mage;
  assert.ok(fire1 > basicPower("mage", MAGE_BASIC.moveId, 17) * 1.05);
});

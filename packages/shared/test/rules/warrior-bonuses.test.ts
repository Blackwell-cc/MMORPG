import { test } from "node:test";
import assert from "node:assert/strict";
import { SKILLS } from "../../src/data/growth.ts";
import { WARRIOR_SKILLS } from "../../src/data/warrior.ts";
import { WARRIOR_BONUSES, bonusMove, bonusTier, guardSpeed } from "../../src/data/warrior-bonuses.ts";
import { applyShieldHit } from "../../src/rules/monster-shield.ts";

test("G4.14 all 32 milestones have a real level gate and retain base definitions", () => {
  assert.equal(SKILLS.length, 16);
  for (const skill of SKILLS) {
    assert.equal(WARRIOR_BONUSES[skill.codexId]?.filter(Boolean).length, 2, skill.id);
    const base = WARRIOR_SKILLS[skill.id];
    if (!base) continue;
    const copy = structuredClone(base);
    assert.equal(bonusMove(base, 4, true), base);
    bonusMove(base, 5, true);
    bonusMove(base, 10, true);
    assert.deepEqual(base, copy);
  }
  assert.deepEqual([0, 4, 5, 9, 10].map(bonusTier), [0, 0, 1, 1, 2]);
});

test("G4.14 rank 5 changes range and side damage without an early bonus strike", () => {
  const move = (key: string, rank: number) => bonusMove(WARRIOR_SKILLS["warrior." + key]!, rank, true);
  assert.equal(move("thrust", 5).beats[0]!.reach, 432);
  assert.equal(move("cleave", 5).beats[0]!.sideFactor, .9, "(G3.9) ท่าดาบโดนตัวข้าง 70% แล้ว โบนัสระดับ 5 เป็น 90%");
  assert.equal(move("skill1", 5).spread, 190 * Math.PI / 180);
  assert.equal(move("skill1", 9).beats.length, 1);
  assert.equal(move("skill1", 10).beats.length, 2);
  assert.equal(move("storm", 5).radius, 165 * 1.15);
  assert.equal(move("storm", 9).beats.length, 3);
  assert.equal(move("storm", 10).beats.length, 4);
  assert.equal(move("valor", 5).radius, 485 * 1.25);
});

test("G4.14 speed bonuses switch without stacking on expiry", () => {
  assert.equal(guardSpeed(999, 1000, 3000, 9), 1);
  assert.equal(guardSpeed(999, 1000, 3000, 10), 1.15);
  assert.equal(guardSpeed(1000, 0, 3000, 10), 1.1);
  assert.equal(guardSpeed(3000, 0, 3000, 10), 1);
});

test("G4.14 shield bonus cannot turn into extra damage against HP", () => {
  // splitPct 100 = หักโล่ก่อนทั้งฮิตแบบก่อน G3.10
  const bash = (shield: number, split = 100) => applyShieldHit({ hp: 90, stunUntil: 0, shield }, { max: 150, bonusPct: 10, stunMs: 500 }, 80, 100, .25, split);
  assert.equal(bash(150).absorbed, 100);
  assert.equal(bash(90).broke, true);
  assert.equal(bash(90).hpAfter, 90);
  assert.equal(bash(20).hpAfter, 30);
  // (G3.10) แบ่ง 65%: ส่วนโล่ 52 × 1.25 = 65 ลงเกจ · เลือดได้แค่ 28 ของฮิต โบนัสไม่กลายเป็นดาเมจเลือด
  assert.deepEqual([bash(150, 65).absorbed, bash(150, 65).hpAfter], [65, 62]);
  assert.equal(bash(20, 65).hpAfter, 30, "โล่ 20 รับได้ 20 · เลือดได้ 28 + 32 = 60 เท่ากับแบบเดิม");
});

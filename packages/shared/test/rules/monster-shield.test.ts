// (G6.10 แชมป์) กติกาโล่มอน BREAK สตัน โบนัส · ตรงกับ Guard.impact ใน previews/youngleaf-break/rules.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { SLIME_LEAF } from "../../src/data/slime.ts";
import { applyShieldHit, isStunned, shieldHitKey, type MonsterShieldDef, type ShieldTarget } from "../../src/rules/monster-shield.ts";
import { SHIELD_FLOW } from "../../src/data/group-combat.ts";

const DEF: MonsterShieldDef = { max: 42, stunMs: 1150, bonusPct: 35 };
const fresh = (): ShieldTarget => ({ hp: 120, shield: 42, stunUntil: 0 });
// เทสต์เดิม (README G6.10) ใช้ splitPct 100 = หักโล่ก่อนทั้งฮิตแบบก่อน G3.10 · กติกาใหม่อยู่ท้ายไฟล์
const apply = (t: ShieldTarget, damage: number, at: number, splitPct = 100) => {
  const r = applyShieldHit(t, DEF, damage, at, 0, splitPct);
  t.hp = r.hpAfter;
  t.shield = r.shieldAfter;
  t.stunUntil = r.stunUntil;
  return r;
};

test("สไลม์ใช้ค่าโล่ทดลองจาก data/Monster/leaf-slime.json (ค่าทดลอง ยังไม่อนุมัติ)", () => {
  assert.deepEqual(SLIME_LEAF.shield, { max: 42, stunMs: 1150, bonusPct: 35 });
});

test("เพดาน 30% เมื่อข้อมูลเดิมระบุ 35% · 18 + 24 = 42 โล่แตกพอดีฮิตที่ 2 ฮิตที่ 3 36 × 1.30 ปัดเป็น 47", () => {
  const t = fresh();
  const a = apply(t, 18, 1000);
  assert.deepEqual([a.absorbed, a.dealt, a.broke, t.shield, t.hp], [18, 0, false, 24, 120]);
  const b = apply(t, 24, 1300);
  assert.deepEqual([b.absorbed, b.dealt, b.broke, t.shield, t.hp, t.stunUntil], [24, 0, true, 0, 120, 2450]);
  assert.ok(isStunned(t, 2449) && !isStunned(t, 2450), "สตันถึง 1300 + 1150 (ขอบปลายไม่นับ)");
  const c = apply(t, 36, 1600);
  assert.deepEqual([c.absorbed, c.dealt, c.bonusPct, c.broke, t.hp, t.stunUntil], [0, 47, 30, false, 73, 2450], "สตันต่อเวลาเดิม ไม่ต่อเวลา");
});

test("โล่แตกพร้อมส่วนเกินเข้า HP ทันที (ฮิตที่ทำลายโล่ไม่ได้โบนัส เพราะยังไม่สตันตอนโดน)", () => {
  const t = fresh();
  const r = apply(t, 74, 0);
  assert.deepEqual([r.absorbed, r.dealt, r.bonusPct, r.broke, r.hpAfter, r.shieldAfter, r.stunUntil], [42, 32, 0, true, 88, 0, 1150]);
  assert.equal(r.credit, 74);
});

test("หลังสตันหมด ไม่มีโบนัส และโล่ไม่ฟื้นระหว่างสู้", () => {
  const t = fresh();
  apply(t, 74, 0);
  const r = apply(t, 20, 1150);
  assert.deepEqual([r.bonusPct, r.dealt, r.absorbed, t.shield, r.stunUntil, r.broke], [0, 20, 0, 0, 0, false]);
});

test("ฮิตที่ฆ่าล้างสตัน ดาเมจไม่เกิน HP ที่เหลือ และเครดิตไม่นับส่วนตีเกิน", () => {
  const t = fresh();
  apply(t, 74, 0); // HP 88 สตันถึง 1150
  t.hp = 10;
  const r = apply(t, 36, 500);
  assert.deepEqual([r.dealt, r.killed, r.stunUntil, r.hpAfter, r.credit], [10, true, 0, 0, 10]);
  assert.equal(isStunned(t, 600), false);
});

test("ฆ่าทะลุโล่ในฮิตเดียว: นับโล่แตก แต่ไม่สตัน", () => {
  const t = { hp: 20, shield: 42, stunUntil: 0 };
  const r = applyShieldHit(t, DEF, 74, 0, 0, 100);
  assert.deepEqual([r.absorbed, r.dealt, r.broke, r.killed, r.stunUntil, r.credit], [42, 20, true, true, 0, 62]);
});

test("สองฮิตเวลาเดียวกัน: ฮิตแรกทำโล่แตก ฮิตที่สองได้โบนัสสตัน (ลำดับที่เซิร์ฟเวอร์รับรอง)", () => {
  const t = { hp: 120, shield: 6, stunUntil: 0 };
  const a = apply(t, 24, 2000);
  const b = apply(t, 24, 2000);
  assert.deepEqual([a.absorbed, a.dealt, a.broke, a.bonusPct], [6, 18, true, 0]);
  assert.deepEqual([b.absorbed, b.dealt, b.broke, b.bonusPct], [0, 31, false, 30], "24 × 1.30 = 31.2 ปัดเป็น 31");
  assert.equal(t.hp, 71);
});

test("ไม่มีค่าโล่ = หัก HP ตรงแบบเดิม ไม่มีสตัน · ดาเมจผิดหรือเป้าตายแล้วไม่มีผล", () => {
  const plain = applyShieldHit({ hp: 120, shield: 0, stunUntil: 0 }, undefined, 18, 0);
  assert.deepEqual([plain.absorbed, plain.dealt, plain.broke, plain.hpAfter, plain.stunUntil], [0, 18, false, 102, 0]);
  for (const bad of [0, -5, Number.NaN, Number.POSITIVE_INFINITY]) {
    const r = applyShieldHit(fresh(), DEF, bad, 0);
    assert.deepEqual([r.absorbed, r.dealt, r.credit, r.broke], [0, 0, 0, false], `ดาเมจ ${bad}`);
  }
  const dead = applyShieldHit({ hp: 0, shield: 42, stunUntil: 0 }, DEF, 18, 0);
  assert.deepEqual([dead.absorbed, dead.dealt, dead.killed], [0, 0, false]);
});

test("G3.10 ค่าตั้งต้น: ระหว่างมีโล่ ดาเมจลงโล่ 65% ลงเลือด 35% พร้อมกัน รวมเท่าฮิต", () => {
  assert.equal(SHIELD_FLOW.splitPct, 65);
  const t = fresh();
  const a = applyShieldHit(t, DEF, 20, 0);
  assert.deepEqual([a.absorbed, a.dealt, a.broke, a.shieldAfter, a.hpAfter, a.credit], [13, 7, false, 29, 113, 20]);
  const b = applyShieldHit(t, DEF, 100, 0, 0, 0);
  assert.deepEqual([b.absorbed, b.dealt, b.broke], [0, 100, false], "splitPct 0 = ลงเลือดทั้งหมด โล่ไม่ลด");
});

test("G3.10 โล่เหลือน้อยกว่าส่วนของโล่: ส่วนที่เหลือลงเลือด โล่แตก สตัน ฮิตถัดไปได้โบนัสเต็มฮิต", () => {
  const t = { hp: 120, shield: 6, stunUntil: 0 };
  const a = apply(t, 24, 2000, 65);
  assert.deepEqual([a.absorbed, a.dealt, a.broke, a.stunUntil, a.credit], [6, 18, true, 3150, 24], "ส่วนโล่ 16 รับได้ 6 · เลือด 8 + 10");
  const b = apply(t, 24, 2100, 65);
  assert.deepEqual([b.absorbed, b.dealt, b.bonusPct], [0, 31, 30], "โล่ 0 = เข้าเลือดทั้งฮิต 24 × 1.30");
});

test("G3.10 ส่วนของเลือดฆ่าได้ทั้งที่โล่ยังเหลือ: ไม่นับโล่แตก ไม่สตัน", () => {
  const r = applyShieldHit({ hp: 5, shield: 42, stunUntil: 0 }, DEF, 20, 0);
  assert.deepEqual([r.absorbed, r.dealt, r.killed, r.broke, r.stunUntil, r.shieldAfter], [13, 5, true, false, 0, 29]);
});

test("รหัสฮิตแยกผู้ตี ท่า จังหวะ เป้า และรุ่นการเกิด", () => {
  const k = shieldHitKey("p1", "act-1", 0, "slime-1", 1);
  assert.notEqual(k, shieldHitKey("p2", "act-1", 0, "slime-1", 1));
  assert.notEqual(k, shieldHitKey("p1", "act-1", 1, "slime-1", 1));
  assert.notEqual(k, shieldHitKey("p1", "act-1", 0, "slime-1", 2));
  assert.equal(k, shieldHitKey("p1", "act-1", 0, "slime-1", 1));
});

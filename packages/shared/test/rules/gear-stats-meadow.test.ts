// (G7.75 · แชมป์ ทีม H 19 ธ.ค. 2026) ค่าทดลองของอุปกรณ์ทุ่งใบอ่อน (G7.66 ที่เจ้าของรับ) · รวมทีละชิ้น ไม่มีโบนัสชุด
// เฉพาะของที่ใช้ได้จริงตาม HAND_RULES · สวิตช์ค่าพลังปิด = ไม่มีผล · ธนู คทา ตำรายังไม่ลงทะเบียนในเกม
import assert from "node:assert/strict";
import { test } from "node:test";
import { EQUIPMENT, type EquipmentClass } from "../../src/data/equipment.ts";
import { MEADOW_GEAR_STATS, PENDING_GEAR_ID } from "../../src/data/gear-stats.ts";
import { GROWTH } from "../../src/data/growth.ts";
import { ITEM, ITEM_TYPES } from "../../src/data/items.ts";
import { warriorCombatStats } from "../../src/rules/derived-stats.ts";
import { activeGearTotals, appliedGearTotals, emptyGearTotals, gearCombat, GEAR_STATS } from "../../src/rules/gear-stats.ts";
import { growthSnapshot } from "../../src/rules/growth.ts";

const W: EquipmentClass = "warrior";
const combatOf = (t: ReturnType<typeof emptyGearTotals>) => ({ atk: t.atk, def: t.def, matk: t.matk, mdef: t.mdef, hp: t.hp, mp: t.mp });

test("ตารางตรงกับค่าที่เจ้าของรับ (G7.66) ทีละรหัสไอเทมจริง", () => {
  assert.equal(GEAR_STATS, MEADOW_GEAR_STATS);
  assert.deepEqual(MEADOW_GEAR_STATS, {
    "hat.leather-cap": { hp: 10 },
    "bottom.traveler-pants": { def: 2 },
    "top.traveler-outfit": { def: 3, hp: 5 },
    "offhand.traveler-shield": { def: 3, hp: 15 },
    "offhand.tracker-shield": { def: 5 },
    "weapon.tracker-sword": { atk: 7 },
    "weapon.acorn-bow": { atk: 7 },
    "weapon.leaf-staff": { matk: 6 },
    "offhand.puffcap-book": { mp: 12 },
  });
  // รหัสที่อยู่ในเกมแล้วตรงกับ ITEM
  for (const id of [ITEM.leatherCap, ITEM.travelerPants, ITEM.travelerOutfit, ITEM.travelerShield, ITEM.trackerShield, ITEM.trackerSword]) {
    assert.ok(Object.hasOwn(EQUIPMENT, id), `${id} สวมได้ในเกม`);
  }
});

test("ธนู คทา ตำรา: มีค่ารอไว้ แต่ยังไม่ลงทะเบียนเป็นไอเทมหรืออุปกรณ์", () => {
  for (const id of Object.values(PENDING_GEAR_ID)) {
    assert.ok(Object.hasOwn(MEADOW_GEAR_STATS, id), `${id} มีค่า`);
    assert.equal(Object.hasOwn(EQUIPMENT, id), false, `${id} ยังไม่อยู่ใน EQUIPMENT`);
    assert.equal(Object.hasOwn(ITEM_TYPES, id), false, `${id} ยังไม่อยู่ใน ITEM_TYPES`);
    assert.equal(Object.values(ITEM).includes(id as never), false, `${id} ยังไม่อยู่ใน ITEM`);
  }
  // สวมไม่ได้วันนี้ จึงไม่ได้ค่า แม้อาชีพตรง
  assert.deepEqual(activeGearTotals([{ slot: "left-hand", itemTypeId: PENDING_GEAR_ID.acornBow }], "archer"), emptyGearTotals());
  assert.deepEqual(activeGearTotals([{ slot: "right-hand", itemTypeId: PENDING_GEAR_ID.leafStaff }], "mage"), emptyGearTotals());
});

test("รวมทีละชิ้น ไม่มีโบนัสชุด: ชุดนักเดินทางครบ = ผลบวกของแต่ละชิ้นพอดี", () => {
  const set = [
    { slot: "head", itemTypeId: ITEM.leatherCap },
    { slot: "body", itemTypeId: ITEM.travelerOutfit },
    { slot: "legs", itemTypeId: ITEM.travelerPants },
    { slot: "left-hand", itemTypeId: ITEM.travelerShield },
  ];
  assert.deepEqual(combatOf(activeGearTotals(set, W)), { atk: 0, def: 2 + 3 + 3, matk: 0, mdef: 0, hp: 10 + 5 + 15, mp: 0 });
  let parts = emptyGearTotals();
  for (const piece of set) {
    const t = activeGearTotals([piece], W);
    parts = { ...parts, atk: parts.atk + t.atk, def: parts.def + t.def, hp: parts.hp + t.hp };
  }
  assert.deepEqual(activeGearTotals(set, W), parts);
  // ดาบพรานป่า + โล่พรานป่า
  assert.deepEqual(combatOf(activeGearTotals([{ slot: "right-hand", itemTypeId: ITEM.trackerSword }, { slot: "left-hand", itemTypeId: ITEM.trackerShield }], W)),
    { atk: 7, def: 5, matk: 0, mdef: 0, hp: 0, mp: 0 });
});

test("เฉพาะของที่ใช้ได้จริง: ของผิดอาชีพ ผิดมือ หรือรหัสเก่า = 0 · เสื้อผ้าใช้ได้ทุกอาชีพ", () => {
  const worn = [
    { slot: "left-hand", itemTypeId: ITEM.travelerShield },
    { slot: "right-hand", itemTypeId: ITEM.trackerSword },
    { slot: "legs", itemTypeId: ITEM.travelerPants },
  ];
  assert.deepEqual(combatOf(activeGearTotals(worn, "warrior")), { atk: 7, def: 5, matk: 0, mdef: 0, hp: 15, mp: 0 });
  // Mage และ Archer: โล่และดาบไม่ใช่ของอาชีพนี้ (เซฟเก่า) · กางเกงยังนับ
  for (const role of ["mage", "archer"] as const) {
    assert.deepEqual(combatOf(activeGearTotals(worn, role)), { atk: 0, def: 2, matk: 0, mdef: 0, hp: 0, mp: 0 }, role);
  }
  // ผิดมือ: โล่ที่มือขวา ดาบที่มือซ้าย
  assert.deepEqual(activeGearTotals([{ slot: "right-hand", itemTypeId: ITEM.travelerShield }, { slot: "left-hand", itemTypeId: ITEM.trackerSword }], W), emptyGearTotals());
  // รหัสที่ไม่รู้จัก
  assert.deepEqual(activeGearTotals([{ slot: "right-hand", itemTypeId: "weapon.legacy" }, { slot: "head", itemTypeId: "hat.legacy" }], W), emptyGearTotals());
});

test("ช่องเดียวกันซ้ำในรายการไม่ซ้อนโบนัส (นับชิ้นสุดท้าย)", () => {
  const twice = [
    { slot: "right-hand", itemTypeId: ITEM.trackerSword },
    { slot: "right-hand", itemTypeId: ITEM.trackerSword },
  ];
  assert.equal(activeGearTotals(twice, W).atk, 7);
  assert.equal(activeGearTotals([{ slot: "right-hand", itemTypeId: ITEM.trackerSword }, { slot: "right-hand", itemTypeId: ITEM.travelerSword }], W).atk, 0);
});

test("ส่วนที่หน้าตัวละครแสดง = ส่วนที่เซิร์ฟเวอร์ใช้: สวิตช์ปิด 0 ทุกค่า · MP และสเตตัสยังไม่ใช้", () => {
  const worn = [{ slot: "right-hand", itemTypeId: ITEM.trackerSword }, { slot: "left-hand", itemTypeId: ITEM.travelerShield }];
  assert.deepEqual(appliedGearTotals(worn, W, false), emptyGearTotals());
  const on = appliedGearTotals(worn, W, true);
  assert.deepEqual(combatOf(on), { atk: 7, def: 3, matk: 0, mdef: 0, hp: 15, mp: 0 });
  const table = { "x.ring": { mp: 12, stats: { str: 3 }, atk: 1 } };
  const ring = appliedGearTotals([{ slot: "accessory-1", itemTypeId: "x.ring" }], W, true, table);
  assert.deepEqual([ring.mp, ring.stats.str, ring.atk], [0, 0, 1]);
});

test("สวิตช์: เปิด ATK +7 จากดาบพรานป่า HP +15 จากโล่นักเดินทาง · ปิดไม่เปลี่ยนอะไร", () => {
  const input = { level: 10, jobId: GROWTH.job.startJobId, stats: { str: 5, vit: 5, int: 1 } };
  const sword = gearCombat(activeGearTotals([{ slot: "right-hand", itemTypeId: ITEM.trackerSword }], W));
  const shield = gearCombat(activeGearTotals([{ slot: "left-hand", itemTypeId: ITEM.travelerShield }], W));
  const bare = warriorCombatStats(input, true);
  assert.equal(warriorCombatStats({ ...input, gear: sword }, true).atk, bare.atk + 7);
  const shielded = warriorCombatStats({ ...input, gear: shield }, true);
  assert.deepEqual([shielded.def, shielded.maxHp], [bare.def + 3, bare.maxHp + 15]);
  assert.deepEqual(warriorCombatStats({ ...input, gear: { ...sword, ...shield } }, false), warriorCombatStats(input, false));
});

test("S2C.growth.combat รวมค่าจากอุปกรณ์เมื่อสวิตช์เปิดเท่านั้น", () => {
  const base = {
    level: 5, jobId: GROWTH.job.startJobId, jobLevel: 1, jobExp: 0, mp: 120, maxMp: 120,
    record: { statsAdded: { str: 0, agi: 0, vit: 0, int: 0, dex: 0, luk: 0 }, skillsLearned: {} },
  };
  const gear = { atk: 7 };
  assert.equal(growthSnapshot({ ...base, combatLive: true, gear }).combat!.atk, growthSnapshot({ ...base, combatLive: true }).combat!.atk + 7);
  assert.deepEqual(growthSnapshot({ ...base, gear }).combat, growthSnapshot(base).combat);
});

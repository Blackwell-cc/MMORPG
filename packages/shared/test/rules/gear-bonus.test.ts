// (G7.75 · แชมป์ ทีม H 19 ธ.ค. 2026) ตารางค่าจากอุปกรณ์ที่เดียว (data/training.ts): ของฝึกหัด G8.33 + ของเดิม G7.66 ที่เจ้าของรับ
// รวมทีละชิ้น ไม่มีโบนัสชุด
import assert from "node:assert/strict";
import { test } from "node:test";
import { EQUIPMENT } from "../../src/data/equipment.ts";
import { ITEM, ITEM_TYPES } from "../../src/data/items.ts";
import { BONUS_KEYS, gearBonusOf, gearBonusTotals, LEGACY_GEAR_BONUS, noBonus, TRAINING } from "../../src/data/training.ts";

test("ของเดิม: ค่าตรง G7.66 ที่เจ้าของรับ ทีละรหัสไอเทมจริง", () => {
  assert.deepEqual(LEGACY_GEAR_BONUS, {
    [ITEM.oakGuard]: {def:2},
    [ITEM.sporeSage]: {mp:8},
    [ITEM.rangerLeaf]: {hp:6},
    [ITEM.oakQuiver]: {hp:6},
    [ITEM.leatherCap]: { hp: 10 },
    [ITEM.travelerPants]: { def: 2 },
    [ITEM.travelerOutfit]: { def: 3, hp: 5 },
    [ITEM.travelerShield]: { def: 3, hp: 15 },
    [ITEM.trackerShield]: { def: 5 },
    [ITEM.trackerOutfit]: { def: 2, hp: 5 },
    [ITEM.trackerPants]: { def: 1 },
    [ITEM.azureWolfOutfit]: { def: 4, hp: 8 },
    [ITEM.azureWolfPants]: { def: 3 },
    [ITEM.moonAlphaOutfit]: { def: 6, hp: 12 },
    [ITEM.moonAlphaPants]: { def: 4 },
    [ITEM.trackerSword]: { atk: 7 },
    [ITEM.shadeDagger]: { atk: 7 },
    [ITEM.shadeOffhand]: { def: 3, hp: 4 },
    [ITEM.acornBow]: { atk: 7 },
    [ITEM.leafStaff]: { matk: 6 },
    [ITEM.puffcapBook]: { mp: 12 },
    [ITEM.amberRing]: { hp: 25, mp: 15 }, // (G7.14) เจ้าของให้สวมได้ 1 ม.ค. 2027
  });
  for (const id of Object.keys(LEGACY_GEAR_BONUS)) {
    assert.ok(Object.hasOwn(EQUIPMENT, id), `${id} สวมได้ในเกม`);
    assert.ok(Object.hasOwn(ITEM_TYPES, id), `${id} มีชนิดไอเทม`);
    assert.equal(TRAINING.some((t) => t.id === id), false, `${id} ไม่ซ้ำกับของฝึกหัด`);
  }
  assert.deepEqual(gearBonusOf(ITEM.puffcapBook), {mp:12});
});

test("ของฝึกหัด: ค่ามาจากแถว TRAINING เดิม ไม่มีตารางซ้ำ · คืนเฉพาะค่าพลัง", () => {
  for (const t of TRAINING) {
    const b = gearBonusOf(t.id)!;
    assert.ok(b, t.id);
    assert.deepEqual(Object.keys(b).sort(), BONUS_KEYS.filter((k) => (t as Record<string, unknown>)[k]).sort(), t.id);
    for (const k of BONUS_KEYS) assert.equal(b[k] ?? 0, (t as unknown as Record<string, number | undefined>)[k] ?? 0, `${t.id} ${k}`);
  }
});

test("ของที่ไม่มีค่า: undefined และรวมได้ 0", () => {
  for (const id of [ITEM.travelerSword, ITEM.moonAlphaSword, ITEM.slimeJelly, "weapon.legacy", ""]) {
    assert.equal(gearBonusOf(id), undefined, id);
  }
  assert.deepEqual(gearBonusTotals([ITEM.travelerSword, "weapon.legacy"]), noBonus());
  assert.deepEqual(gearBonusTotals([]), noBonus());
});

test("รวมทีละชิ้น ไม่มีโบนัสชุด: ชุดนักเดินทาง = ผลบวกของแต่ละชิ้นพอดี · ปนของฝึกหัดได้", () => {
  const set = [ITEM.leatherCap, ITEM.travelerOutfit, ITEM.travelerPants, ITEM.travelerShield];
  assert.deepEqual(gearBonusTotals(set), { atk: 0, matk: 0, def: 2 + 3 + 3, hp: 10 + 5 + 15 });
  const parts = set.map((id) => gearBonusTotals([id]));
  for (const k of BONUS_KEYS) assert.equal(gearBonusTotals(set)[k], parts.reduce((s, p) => s + p[k], 0), k);
  assert.deepEqual(gearBonusTotals([ITEM.trackerSword, ITEM.trackerShield, "top.training-shirt"]), { atk: 7, matk: 0, def: 5 + 2, hp: 5 });
  assert.deepEqual(gearBonusTotals([ITEM.leafStaff, "bottom.training-pants"]), { atk: 0, matk: 6, def: 1, hp: 0 });
});

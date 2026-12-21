// (G7.64 แชมป์ 19 ธ.ค. 2026) AUTO ของ Mage และ Archer ยอมรับอาวุธของอาชีพตัวเอง ใช้กฎเดียวกับเซิร์ฟเวอร์ (handsAllowCast)
// ยังไม่มีธนูหรือคทาในเกม (G7.62) · ใส่ชนิดทดสอบในตารางอุปกรณ์ชั่วคราวแล้วลบคืน
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { EQUIPMENT, HAND_RULES, handsAllowCast, type EquipmentDef, type HandKind } from "@upclass/shared/data/equipment.ts";
import { ITEM } from "@upclass/shared/data/items.ts";

const FIX = { bow: "test.auto-bow", staff: "test.auto-staff", spellbook: "test.auto-spellbook" } as const;

test("handsAllowCast: มือว่างได้ · อาวุธของอาชีพตัวเองได้ · ของอาชีพอื่นไม่ได้", () => {
  const table = EQUIPMENT as Record<string, EquipmentDef>;
  for (const [hand, id] of Object.entries(FIX) as [HandKind, string][]) {
    table[id] = { itemTypeId: id, slot: HAND_RULES[hand].slot, minLevel: 1, status: "experimental", hand };
  }
  try {
    const archer = { archerTrial: true }, mage = { mageTrial: true };
    const gear = (o: Record<string, string>) => new Map(Object.entries(o));
    assert.equal(handsAllowCast(archer, undefined), true);
    assert.equal(handsAllowCast(archer, gear({})), true);
    assert.equal(handsAllowCast(archer, gear({ "right-hand": FIX.bow })), true);
    assert.equal(handsAllowCast(archer, gear({ "right-hand": FIX.bow, "left-hand": ITEM.travelerShield })), false);
    assert.equal(handsAllowCast(archer, gear({ "left-hand": ITEM.travelerShield })), false);
    assert.equal(handsAllowCast(mage, gear({ "right-hand": FIX.staff, "left-hand": FIX.spellbook })), true);
    assert.equal(handsAllowCast(mage, gear({ "right-hand": ITEM.travelerSword })), false);
    assert.equal(handsAllowCast(mage, gear({ "right-hand": FIX.bow })), false);
    // หมวก เสื้อ กางเกงไม่เกี่ยวกับมือ
    assert.equal(handsAllowCast(mage, gear({ head: ITEM.leatherCap, body: ITEM.travelerOutfit })), true);
  } finally {
    for (const id of Object.values(FIX)) delete table[id];
  }
});

test("auto-control.ts ใช้ handsAllowCast ทั้งตอนเริ่มและระหว่างล่า ไม่ตรวจมือว่างเองแล้ว", () => {
  const src = readFileSync(new URL("../src/scenes/auto-control.ts", import.meta.url), "utf8");
  assert.equal(src.match(/handsAllowCast\(me, me\.gear\)/g)?.length, 2);
  assert.doesNotMatch(src, /gear\?\.get\("(right|left)-hand"\)/);
});

test("FieldScene.ts (โจมตีระยะไกลด้วยมือ) ใช้ handsAllowCast ไม่บังคับมือว่างแล้ว", () => {
  const src = readFileSync(new URL("../src/scenes/FieldScene.ts", import.meta.url), "utf8");
  assert.match(src, /handsAllowCast\(this\.rangedPlayer\(\)/);
  assert.doesNotMatch(src, /gear\["right-hand"\] \|\| \(archer && gear\["left-hand"\]\)/);
});

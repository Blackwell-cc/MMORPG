// (G7.63 แชมป์ 19 ธ.ค. 2026 ตรวจ G7.61) ของในมือที่อาชีพใช้ไม่ได้จากเซฟเก่า ต้องไม่ขวางการร่ายหรือยิง
// (G7.64) canCast (rooms/mage.ts) ดู state.gear ด้วย handsAllowCast: ของในมือต้องเป็นของที่อาชีพนั้นใช้ได้ (หรือว่าง)
import { test } from "node:test";
import assert from "node:assert/strict";
import type { EquippedItem } from "@upclass/shared";
import { allowsEquipment, EQUIPMENT, equipmentClassOf, HAND_RULES, handsAllowCast, type EquipmentDef, type HandKind } from "@upclass/shared/data/equipment.ts";
import { ITEM } from "@upclass/shared/data/items.ts";
import { emptyCollisionWorld } from "@upclass/shared/rules/collision.ts";
import { copyGear, syncGear } from "../../src/rooms/gear.ts";
import { canCast } from "../../src/rooms/mage.ts";
import type { MonsterBrain } from "../../src/rooms/monsters.ts";
import { PlayerState } from "../../src/rooms/state.ts";

const worn = (slot: string, itemTypeId: string, stackId: string) => ({ slot, itemTypeId, stackId }) as EquippedItem;
const OLD_SAVE = [
  worn("right-hand", ITEM.travelerSword, "s1"),
  worn("left-hand", ITEM.travelerShield, "s2"),
  worn("head", ITEM.leatherCap, "s3"),
  worn("body", ITEM.travelerOutfit, "s4"),
];

const SIGHT = emptyCollisionWorld(2000, 2000);
/** เรียก canCast ตัวจริง: มอนมีชีวิต ไม่มีโล่ ห่าง 60 ไม่มีสิ่งกีดขวาง · เหลือแค่เงื่อนไขมือที่ต่างกัน */
function handsFreeForCast(p: PlayerState): boolean {
  p.x = 500; p.y = 500; p.hp = 50; p.dashUntil = 0;
  const m = { alive: true, shielded: false, state: { x: 560, y: 500 } } as unknown as MonsterBrain;
  return canCast(p, m, SIGHT, 1000);
}

for (const role of ["mage", "archer"] as const) {
  test(`เซฟเก่า ${role} ใส่ดาบและโล่ค้างไว้: ไม่แสดงบนตัว ไม่ขวางการร่ายหรือยิง เสื้อผ้ายังแสดง`, () => {
    const p = new PlayerState();
    p.mageTrial = role === "mage";
    p.archerTrial = role === "archer";
    assert.equal(equipmentClassOf(p), role);
    syncGear(p.gear, OLD_SAVE, equipmentClassOf(p));
    assert.deepEqual(Object.fromEntries(p.gear.entries()), { head: ITEM.leatherCap, body: ITEM.travelerOutfit });
    assert.equal(handsFreeForCast(p), true);
    // เปิดหน้าใหม่ (takeOver) ใช้ copyGear: ต้องกรองเหมือนกัน
    const next = new PlayerState();
    next.mageTrial = p.mageTrial;
    next.archerTrial = p.archerTrial;
    copyGear(p, next);
    assert.equal(handsFreeForCast(next), true);
  });
}

test("Warrior ไม่เปลี่ยน: ดาบ โล่ หมวก เสื้อ แสดงครบ", () => {
  const p = new PlayerState();
  assert.equal(equipmentClassOf(p), "warrior");
  syncGear(p.gear, OLD_SAVE, equipmentClassOf(p));
  assert.equal(p.gear.size, 4);
  assert.equal(p.gear.get("right-hand"), ITEM.travelerSword);
  assert.equal(p.gear.get("left-hand"), ITEM.travelerShield);
});

// (G7.64) ยังไม่มีธนู คทา ตำราในเกม (G7.62 ยังไม่เข้า main) · ใส่ชนิดทดสอบในตารางอุปกรณ์ชั่วคราวแล้วลบคืนทุกครั้ง
const FIX = { bow: "test.g764-bow", staff: "test.g764-staff", spellbook: "test.g764-spellbook" } as const;
function withHandFixtures(run: () => void): void {
  const table = EQUIPMENT as Record<string, EquipmentDef>;
  for (const [hand, id] of Object.entries(FIX) as [HandKind, string][]) {
    table[id] = { itemTypeId: id, slot: HAND_RULES[hand].slot, minLevel: 1, status: "experimental", hand };
  }
  try { run(); } finally { for (const id of Object.values(FIX)) delete table[id]; }
}
const asRole = (role: "mage" | "archer") => { const p = new PlayerState(); p.mageTrial = role === "mage"; p.archerTrial = role === "archer"; return p; };

test("(G7.64) Archer ถือธนูช่องหลักยิงได้ · Mage ถือคทามือขวาและตำรามือซ้ายร่ายได้ · ผ่าน syncGear ด้วย (ของแสดงบนตัว)", () => {
  withHandFixtures(() => {
    const archer = asRole("archer");
    assert.equal(allowsEquipment({ slot: "right-hand", hand: "bow" }, "archer"), true);
    syncGear(archer.gear, [worn("right-hand", FIX.bow, "b1"), worn("left-hand", ITEM.travelerShield, "s1")], equipmentClassOf(archer));
    assert.deepEqual(Object.fromEntries(archer.gear.entries()), { "right-hand": FIX.bow }, "ธนูแสดง โล่เก่าถูกกรอง");
    assert.equal(handsFreeForCast(archer), true, "Archer ถือธนูยิงได้");

    const mage = asRole("mage");
    syncGear(mage.gear, [worn("right-hand", FIX.staff, "t1"), worn("left-hand", FIX.spellbook, "k1")], equipmentClassOf(mage));
    assert.equal(mage.gear.size, 2, "คทาและตำราแสดง");
    assert.equal(handsFreeForCast(mage), true, "Mage ถือคทาและตำราร่ายได้");
  });
});

test("(G7.64) ของอาชีพอื่นที่หลุดเข้า gear (ไม่ผ่าน syncGear) ยังร่าย/ยิงไม่ได้ · เซิร์ฟเวอร์ตัดสินเอง", () => {
  withHandFixtures(() => {
    const cases: [ "mage" | "archer", string, string ][] = [
      ["archer", "right-hand", FIX.staff], ["archer", "left-hand", FIX.spellbook], ["archer", "right-hand", ITEM.travelerSword],
      ["archer", "left-hand", ITEM.travelerShield], ["mage", "right-hand", FIX.bow], ["mage", "left-hand", ITEM.travelerShield],
      ["mage", "right-hand", ITEM.travelerSword], ["mage", "right-hand", "no.such-item"],
    ];
    for (const [role, slot, id] of cases) {
      const p = asRole(role);
      p.gear.set(slot, id);
      assert.equal(handsFreeForCast(p), false, `${role} ถือ ${id} ที่ ${slot}`);
    }
  });
});

test("(G7.64) Warrior ไม่เปลี่ยน: ดาบ+โล่ผ่านกฎมือ · ธนู/คทา Warrior สวมไม่ได้", () => {
  withHandFixtures(() => {
    const w = new PlayerState();
    w.gear.set("right-hand", ITEM.travelerSword);
    w.gear.set("left-hand", ITEM.travelerShield);
    assert.equal(handsAllowCast(w, w.gear), true);
    for (const hand of ["bow", "staff", "spellbook"] as const) assert.equal(allowsEquipment({ slot: HAND_RULES[hand].slot, hand }, "warrior"), false, hand);
  });
  assert.equal(Object.keys(EQUIPMENT).some((id) => id.startsWith("test.")), false, "ลบชนิดทดสอบคืนแล้ว");
});

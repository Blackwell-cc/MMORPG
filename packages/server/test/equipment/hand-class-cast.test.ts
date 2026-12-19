// (G7.63 แชมป์ 19 ธ.ค. 2026 ตรวจ G7.61) ของในมือที่อาชีพใช้ไม่ได้จากเซฟเก่า ต้องไม่ขวางการร่ายหรือยิง
// canCast (rooms/mage.ts) ดูแค่ state.gear: Mage ต้องมือขวาว่าง Archer ต้องสองมือว่าง · syncGear ต้องกรองของผิดอาชีพออกก่อน
import { test } from "node:test";
import assert from "node:assert/strict";
import type { EquippedItem } from "@upclass/shared";
import { allowsEquipment, equipmentClassOf, HAND_RULES } from "@upclass/shared/data/equipment.ts";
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

// ยังไม่มีธนูหรือคทาในเกม · เมื่อ G7.62 เพิ่ม: Archer สวมธนูช่องซ้ายได้ แต่ canCast ต้องการช่องซ้ายว่าง = ยิงไม่ได้
// Mage สวมคทาช่องขวาได้ แต่ canCast ต้องการช่องขวาว่าง = ร่ายไม่ได้ · ต้องแก้ canCast พร้อมกับงานที่เพิ่มของ
test.todo("(G7.62 ต้องแก้ก่อน) Archer ถือธนู / Mage ถือคทาของอาชีพตัวเองแล้วยังยิงและร่ายได้", () => {
  for (const [hand, trial] of [["bow", { archerTrial: true }], ["staff", { mageTrial: true }]] as const) {
    const rule = HAND_RULES[hand];
    const p = new PlayerState();
    Object.assign(p, trial);
    assert.equal(allowsEquipment({ slot: rule.slot, hand }, equipmentClassOf(p)), true);
    p.gear.set(rule.slot, `test.${hand}`);
    assert.equal(handsFreeForCast(p), true, `${hand} ในช่อง ${rule.slot}`);
  }
});

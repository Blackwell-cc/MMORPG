// G8.33 ธนูและคทาอยู่ในเกมจริง จำลองเฉพาะตำราที่รอเปิด
import { test } from "node:test";
import assert from "node:assert/strict";
import type { EquippedItem } from "@upclass/shared";
import { allowsEquipment, EQUIPMENT, equipmentClassOf, HAND_RULES, type EquipmentDef } from "@upclass/shared/data/equipment.ts";
import { ITEM, ITEM_TYPES } from "@upclass/shared/data/items.ts";
import { MEADOW_DROPS, PROPOSED_GEAR_DROPS } from "@upclass/shared/data/youngleaf.ts";
import { emptyCollisionWorld } from "@upclass/shared/rules/collision.ts";
import { candidates } from "../../../../previews/meadow-class-drops/drops.ts";
import { syncGear } from "../../src/rooms/gear.ts";
import { canCast } from "../../src/rooms/mage.ts";
import type { MonsterBrain } from "../../src/rooms/monsters.ts";
import { PlayerState } from "../../src/rooms/state.ts";

const id = (hand: string) => candidates.find((c) => c.equipment.hand === hand)!.item.itemTypeId;
const BOW = id("bow"), STAFF = id("staff"), BOOK = id("spellbook");
const SIGHT = emptyCollisionWorld(2000, 2000);
const worn = (slot: string, itemTypeId: string) => ({ slot, itemTypeId, stackId: `s-${itemTypeId}` }) as EquippedItem;

function canShoot(p: PlayerState): boolean {
  p.x = 500; p.y = 500; p.hp = 50; p.dashUntil = 0;
  return canCast(p, { alive: true, shielded: false, state: { x: 560, y: 500 } } as unknown as MonsterBrain, SIGHT, 1000);
}
function withCandidates(run: () => void): void {
  const table = EQUIPMENT as Record<string, EquipmentDef>;
  for (const c of candidates) if (c.equipment.hand === "spellbook") table[c.equipment.itemTypeId] = c.equipment;
  try { run(); } finally { for (const c of candidates) if (c.equipment.hand === "spellbook") delete table[c.equipment.itemTypeId]; }
}
const role = (r: "mage" | "archer") => { const p = new PlayerState(); p.mageTrial = r === "mage"; p.archerTrial = r === "archer"; return p; };

test("ของ 3 ชิ้นตรงกับ HAND_RULES: ธนูมือซ้าย Archer · คทามือขวา Mage · ตำรามือซ้าย Mage · Warrior ใช้ไม่ได้", () => {
  assert.deepEqual(candidates.map((c) => c.item.itemTypeId).sort(), ["offhand.puffcap-book", "weapon.acorn-bow", "weapon.leaf-staff"]);
  for (const c of candidates) {
    const rule = HAND_RULES[c.equipment.hand!];
    assert.equal(c.equipment.slot, rule.slot, c.item.itemTypeId);
    assert.deepEqual([...c.roles], [...rule.roles], c.item.itemTypeId);
    assert.equal(c.item.maxStack, 1);
    assert.equal(allowsEquipment(c.equipment, "warrior"), false, `${c.item.itemTypeId} Warrior`);
  }
  assert.equal(HAND_RULES.bow.slot, "left-hand");
  assert.equal(HAND_RULES.staff.slot, "right-hand");
  assert.equal(HAND_RULES.spellbook.slot, "left-hand");
});

test("G8.33 ธนูและคทาเป็นดรอปจริง ตำรายังรอเปิด", () => {
  for (const c of candidates) {
    const itemId = c.item.itemTypeId;
    if (itemId !== BOOK) {
      assert.ok(ITEM_TYPES[itemId]);
      assert.equal(EQUIPMENT[itemId]?.hand, c.equipment.hand);
      // (G7.75 ทีม H) แหล่งดรอปยังเป็นข้อเสนอ รอเจ้าของ: อยู่ใน PROPOSED_GEAR_DROPS ไม่อยู่ในตารางจริง
      assert.ok(Object.values(PROPOSED_GEAR_DROPS).some(rows => rows.some(r => r.itemTypeId === itemId)));
      assert.ok(!Object.values(MEADOW_DROPS).some(rows => rows.some(r => r.itemTypeId === itemId)));
      continue;
    }
    assert.equal(ITEM_TYPES[itemId], undefined, itemId);
    assert.equal(Object.hasOwn(EQUIPMENT, itemId), false, itemId);
    for (const [monster, rows] of Object.entries(MEADOW_DROPS)) assert.ok(!rows.some((r) => r.itemTypeId === itemId), `${monster} ${itemId}`);
    // ตารางเสนอ = ตารางเดิมทุกแถวตามลำดับ + แถวใหม่ท้ายสุด 1 แถว
    assert.deepEqual(c.table.slice(0, -1), MEADOW_DROPS[c.monster]);
    assert.equal(c.table.at(-1)!.itemTypeId, itemId);
  }
});

test("canCast กับของจริง: Archer ถือธนูยิงได้ · Mage ถือคทาและตำราร่ายได้ · ผ่าน syncGear (ของแสดงบนตัว)", () => {
  withCandidates(() => {
    const archer = role("archer");
    syncGear(archer.gear, [worn("left-hand", BOW), worn("head", ITEM.leatherCap)], equipmentClassOf(archer));
    assert.equal(archer.gear.get("left-hand"), BOW);
    assert.equal(canShoot(archer), true, "Archer + ธนู");

    const mage = role("mage");
    syncGear(mage.gear, [worn("right-hand", STAFF), worn("left-hand", BOOK)], equipmentClassOf(mage));
    assert.equal(mage.gear.get("right-hand"), STAFF);
    assert.equal(mage.gear.get("left-hand"), BOOK);
    assert.equal(canShoot(mage), true, "Mage + คทา + ตำรา");
  });
});

test("ของสลับอาชีพ: syncGear กรองออก (ไม่แสดง ไม่ขวาง) · ถ้าหลุดเข้า gear ตรง ๆ เซิร์ฟเวอร์ไม่ให้ยิง/ร่าย", () => {
  withCandidates(() => {
    const archer = role("archer");
    syncGear(archer.gear, [worn("right-hand", STAFF), worn("left-hand", BOOK)], equipmentClassOf(archer));
    assert.equal(archer.gear.size, 0);
    assert.equal(canShoot(archer), true);
    archer.gear.set("right-hand", STAFF);
    assert.equal(canShoot(archer), false, "Archer + คทา");

    const mage = role("mage");
    syncGear(mage.gear, [worn("left-hand", BOW)], equipmentClassOf(mage));
    assert.equal(mage.gear.size, 0);
    mage.gear.set("left-hand", BOW);
    assert.equal(canShoot(mage), false, "Mage + ธนู");
  });
  assert.equal(Object.hasOwn(EQUIPMENT, BOOK), false, "ลบเฉพาะตำราจำลองแล้ว");
  assert.ok(EQUIPMENT[STAFF] && EQUIPMENT[BOW]);
});

// G7.73 real shared catalog and live class checks.
import { test } from "node:test";
import assert from "node:assert/strict";
import type { EquippedItem } from "@upclass/shared";
import { allowsEquipment, EQUIPMENT, equipmentClassOf, HAND_RULES } from "@upclass/shared/data/equipment.ts";
import { ITEM, ITEM_TYPES } from "@upclass/shared/data/items.ts";
import { MEADOW_DROPS } from "@upclass/shared/data/youngleaf.ts";
import { emptyCollisionWorld } from "@upclass/shared/rules/collision.ts";
import { createEquipmentService } from "../../src/items/equipment-service.ts";
import type { EquipLedger } from "../../src/persistence/types.ts";
import { syncGear } from "../../src/rooms/gear.ts";
import { canCast } from "../../src/rooms/mage.ts";
import type { MonsterBrain } from "../../src/rooms/monsters.ts";
import { PlayerState } from "../../src/rooms/state.ts";

const BOW = ITEM.acornBow, STAFF = ITEM.leafStaff, BOOK = ITEM.puffcapBook;
const SIGHT = emptyCollisionWorld(2000, 2000);
const worn = (slot: string, itemTypeId: string) => ({ slot, itemTypeId, stackId: `s-${itemTypeId}` }) as EquippedItem;

function canShoot(p: PlayerState): boolean {
  p.x = 500; p.y = 500; p.hp = 50; p.dashUntil = 0;
  return canCast(p, { alive: true, shielded: false, state: { x: 560, y: 500 } } as unknown as MonsterBrain, SIGHT, 1000);
}
const role = (r: "mage" | "archer") => { const p = new PlayerState(); p.mageTrial = r === "mage"; p.archerTrial = r === "archer"; return p; };

test("ของ 3 ชิ้นตรงกับ HAND_RULES: ธนูช่องหลัก Archer · คทามือขวา Mage · ตำรามือซ้าย Mage · Warrior ใช้ไม่ได้", () => {
  assert.deepEqual([BOW, STAFF, BOOK], ["weapon.acorn-bow", "weapon.leaf-staff", "offhand.puffcap-book"]);
  for (const item of [BOW, STAFF, BOOK]) {
    const def = EQUIPMENT[item]!;
    assert.equal(def.slot, HAND_RULES[def.hand!].slot);
    assert.equal(def.minLevel, 10);
    assert.equal(ITEM_TYPES[item]!.maxStack, 1);
    assert.equal(allowsEquipment(def, "warrior"), false);
    assert.equal(allowsEquipment(def, "hunter-trainee"), false);
    assert.equal(allowsEquipment(def, "mage"), item !== BOW);
    assert.equal(allowsEquipment(def, "archer"), item === BOW);
  }
  assert.equal(HAND_RULES.bow.slot, "right-hand");
  assert.equal(HAND_RULES.staff.slot, "right-hand");
  assert.equal(HAND_RULES.spellbook.slot, "left-hand");
});

test("G7.73 six main weapon sources and three book sources", () => {
  for (const [key, rows] of Object.entries(MEADOW_DROPS)) {
    const ids = rows.map(r => r.itemTypeId);
    assert.equal(new Set(ids).size, ids.length);
    for (const id of [BOW, STAFF, ITEM.trackerSword]) assert.ok(ids.includes(id), key);
    assert.equal(ids.includes(BOOK), ["puffcap", "pebble-crab", "acorn-beetle"].includes(key));
  }
});

test("canCast กับของจริง: Archer ถือธนูยิงได้ · Mage ถือคทาและตำราร่ายได้ · ผ่าน syncGear (ของแสดงบนตัว)", () => {
  const archer = role("archer");
  syncGear(archer.gear, [worn("right-hand", BOW), worn("head", ITEM.leatherCap)], equipmentClassOf(archer));
  assert.equal(archer.gear.get("right-hand"), BOW);
  assert.equal(canShoot(archer), true, "Archer + ธนู");

  const mage = role("mage");
  syncGear(mage.gear, [worn("right-hand", STAFF), worn("left-hand", BOOK)], equipmentClassOf(mage));
  assert.equal(mage.gear.get("right-hand"), STAFF);
  assert.equal(mage.gear.get("left-hand"), BOOK);
  assert.equal(canShoot(mage), true, "Mage + คทา + ตำรา");
});

test("ของสลับอาชีพ: syncGear กรองออก (ไม่แสดง ไม่ขวาง) · ถ้าหลุดเข้า gear ตรง ๆ เซิร์ฟเวอร์ไม่ให้ยิง/ร่าย", () => {
  const archer = role("archer");
  syncGear(archer.gear, [worn("right-hand", STAFF), worn("left-hand", BOOK)], equipmentClassOf(archer));
  assert.equal(archer.gear.size, 0);
  assert.equal(canShoot(archer), true);
  archer.gear.set("right-hand", STAFF);
  assert.equal(canShoot(archer), false, "Archer + คทา");

  const mage = role("mage");
  syncGear(mage.gear, [worn("right-hand", BOW)], equipmentClassOf(mage));
  assert.equal(mage.gear.size, 0);
  mage.gear.set("right-hand", BOW);
  assert.equal(canShoot(mage), false, "Mage + ธนู");
});

// (แชมป์ G7.74) ผ่านบริการสวมของเซิร์ฟเวอร์จริง: judge ใช้ EQUIPMENT + allowsEquipment + minLevel
// ledger ปลอมแค่หาของจาก stackId แล้วเรียก judge ตามที่ ledger จริงทำ
test("บริการสวม: Warrior สวม 3 ชิ้นไม่ได้ · Lv.9 ต่ำไป · Archer ธนู Lv.10 สวมได้ขวา · Mage คทาขวา ตำราซ้าย", async () => {
  const ledger: EquipLedger = {
    getEquipped: async () => [],
    findEquip: async () => undefined,
    commitEquip: async ({ requestId, stackId, judge }) => {
      const r = judge(stackId);
      return r === "not-equippable" || r === "level-too-low" ? { reason: r } : { requestId, kind: "equip", slot: r, item: { stackId, itemTypeId: stackId } };
    },
    commitUnequip: async () => ({ reason: "slot-empty" }),
  };
  const svc = createEquipmentService(ledger);
  let n = 0;
  const ask = (role: "warrior" | "mage" | "archer" | "hunter-trainee", item: string, level: number) =>
    svc.answer({ role, requestId: "r" + ++n, playerId: "p" + n, kind: "equip", stackId: item, level, dead: false });
  for (const item of [BOW, STAFF, BOOK]) {
    for (const role of ["warrior", "hunter-trainee"] as const) assert.deepEqual(await ask(role, item, 50), { requestId: "r" + n, ok: false, reason: "not-equippable" }, role + " " + item);
  }
  assert.deepEqual(await ask("archer", STAFF, 50), { requestId: "r" + n, ok: false, reason: "not-equippable" });
  assert.deepEqual(await ask("mage", BOW, 50), { requestId: "r" + n, ok: false, reason: "not-equippable" });
  assert.deepEqual(await ask("archer", BOW, 9), { requestId: "r" + n, ok: false, reason: "level-too-low" });
  assert.deepEqual(await ask("archer", BOW, 10), { requestId: "r" + n, ok: true, slot: "right-hand" });
  assert.deepEqual(await ask("mage", STAFF, 10), { requestId: "r" + n, ok: true, slot: "right-hand" });
  assert.deepEqual(await ask("mage", BOOK, 10), { requestId: "r" + n, ok: true, slot: "left-hand" });
});

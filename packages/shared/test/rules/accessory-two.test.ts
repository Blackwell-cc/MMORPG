// (G7.205 · เจ้าของสั่ง 2 ม.ค. 2027) ใส่เครื่องประดับได้ 2 ชิ้น ชนิดซ้ำกันก็ได้: ค่าบวกครบทั้งสองชิ้น เซ็ตนับครั้งเดียว และช่องที่ชิ้นใหม่ลง
import assert from "node:assert/strict";
import { test } from "node:test";
import { ACCESSORIES, accessoryOf, type PowerId } from "../../src/data/accessories.ts";
import { ACCESSORY_SLOTS, EQUIP_SLOTS, EQUIPMENT_ITEM_IDS, activeEquipment, allowsEquipment, equipmentOf, fitsSlot, type EquipmentClass } from "../../src/data/equipment.ts";
import { ASSASSIN_SET_BY_ID, SETS } from "../../src/data/field-catalog.ts";
import { STAT_IDS } from "../../src/data/growth.ts";
import { CAPS, type Quality } from "../../src/data/meadow-quality.ts";
import { accessorySlotFor, gearPower, type GearPower } from "../../src/rules/gear-power.ts";
import { gearSets, type SetKey } from "../../src/rules/gear-sets.ts";
import { activeGearTotals, gearCombat, type WornGear } from "../../src/rules/gear-stats.ts";
import type { NoviceClass } from "../../src/data/novice.ts";
import { noviceCombat } from "../../src/rules/novice.ts";

const ROLES = ["warrior", "mage", "archer", "assassin", "cleric"] as const;
let serial = 0;
const graded = (grade: Quality["grade"], ...options: Quality["options"]): Quality => ({ version: 1, instanceId: `two-${++serial}`, grade, options });
const at = (slot: string, itemTypeId: string, quality?: Quality): WornGear => ({ slot, itemTypeId, ...(quality && { quality }) });

test("G7.205 เครื่องประดับทุกชิ้นลงได้ทั้งสองช่อง ของอย่างอื่นลงช่องประดับไม่ได้", () => {
  assert.ok(ACCESSORY_SLOTS.every((slot) => EQUIP_SLOTS.includes(slot)));
  for (const id of EQUIPMENT_ITEM_IDS) {
    const def = equipmentOf(id)!, accessory = def.slot === "accessory-1";
    for (const slot of EQUIP_SLOTS) assert.equal(fitsSlot(def, slot), accessory ? slot.startsWith("accessory-") : slot === def.slot, `${id} ${slot}`);
    if (accessory) for (const role of ROLES) assert.equal(activeEquipment("accessory-2", id, role), activeEquipment("accessory-1", id, role), id);
  }
});

test("G7.205 ใส่ชนิดเดียวกันสองชิ้น: สเตตัส HP MP และพลังส้มบวกสองเท่า ออปชันบวกครบจนถึงเพดานเดิม", () => {
  for (const a of ACCESSORIES) for (const role of ROLES) {
    const roll = () => graded("legendary", { id: "hp", value: 12 }, { id: "mp", value: 8 }, { id: "guard", value: 45 });
    const one = activeGearTotals([at("accessory-1", a.id, roll())], role);
    assert.deepEqual(activeGearTotals([at("accessory-2", a.id, roll())], role), one, `${a.id} ช่อง 2 เท่าช่อง 1`);
    const two = activeGearTotals([at("accessory-1", a.id, roll()), at("accessory-2", a.id, roll())], role);
    for (const id of STAT_IDS) assert.equal(two.stats[id], one.stats[id] * 2, `${a.id} ${id}`);
    for (const k of Object.keys(one.bonus!) as PowerId[]) assert.equal(two.bonus![k], Math.min(CAPS[k], one.bonus![k]! * 2), `${a.id} ${k}`);
    assert.equal(two.hp, (one.hp - one.bonus!.hp!) * 2 + two.bonus!.hp!, a.id);
    assert.equal(two.mp, (one.mp - one.bonus!.mp!) * 2 + two.bonus!.mp!, a.id);
    assert.equal(two.breakWindowPct ?? 0, (accessoryOf(a.id)!.passive?.breakWindowPct ?? 0) * 2, a.id);
  }
  const amber = activeGearTotals([at("accessory-1", "ring.amber"), at("accessory-2", "ring.amber")], "warrior");
  assert.equal(amber.hp, activeGearTotals([at("accessory-1", "ring.amber")], "warrior").hp * 2);
});

test("G7.205 เครื่องประดับของเซ็ตเดียวกันสองชิ้นนับเป็นหนึ่งส่วน ทุกเซ็ต", () => {
  let checked = 0;
  for (const key of Object.keys(SETS) as SetKey[]) for (const role of ROLES) {
    const own = Object.keys(ASSASSIN_SET_BY_ID).filter((id) => ASSASSIN_SET_BY_ID[id] === key && allowsEquipment(equipmentOf(id)!, role));
    const ring = own.find((id) => equipmentOf(id)!.slot === "accessory-1");
    if (!ring) continue;
    const parts = new Map(own.filter((id) => id !== ring).map((id) => [equipmentOf(id)!.slot, at(equipmentOf(id)!.slot, id)]));
    const one = gearSets([...parts.values(), at("accessory-1", ring)], key, role);
    const two = gearSets([...parts.values(), at("accessory-1", ring), at("accessory-2", ring)], key, role);
    assert.deepEqual(two, one, `${key} ${role}`);
    assert.deepEqual(gearSets([...parts.values(), at("accessory-2", ring)], key, role), one, `${key} ${role} ช่อง 2 อย่างเดียว`);
    // สองชิ้นของเซ็ตอย่างเดียวไม่เปิดโบนัส
    assert.equal(gearSets([at("accessory-1", ring), at("accessory-2", ring)], key, role).active, null);
    checked++;
  }
  assert.ok(checked >= 60, String(checked));
});

test("G7.205 ช่องที่ชิ้นใหม่ลง: ว่างก่อน (1 แล้ว 2) · เต็มแล้วแทนชิ้นที่ด้อยกว่า · เท่ากันแทนช่อง 1", () => {
  const powerFor = (job: NoviceClass, added = {}) => (worn: readonly WornGear[]): GearPower => {
    const gear = activeGearTotals(worn, job as EquipmentClass);
    return gearPower(noviceCombat(45, job, added, { ...gearCombat(gear), stats: gear.stats }), gear, job === "mage" || job === "cleric", 45);
  };
  const ring = { itemTypeId: "acc-maple-fang" };
  for (const job of ROLES) {
    const power = powerFor(job, { str: 20, int: 20 });
    assert.equal(accessorySlotFor([], ring, power), "accessory-1");
    assert.equal(accessorySlotFor([at("accessory-1", ring.itemTypeId)], ring, power), "accessory-2");
    assert.equal(accessorySlotFor([at("accessory-2", ring.itemTypeId)], ring, power), "accessory-1");
    const strong = graded("legendary", { id: "damage", value: 100 }, { id: "hp", value: 20 }, { id: "guard", value: 60 });
    const pair = (a?: Quality, b?: Quality) => [at("accessory-1", ring.itemTypeId, a), at("accessory-2", ring.itemTypeId, b)];
    assert.equal(accessorySlotFor(pair(strong, graded("common")), ring, power), "accessory-2", job);
    assert.equal(accessorySlotFor(pair(graded("common"), strong), ring, power), "accessory-1", job);
    assert.equal(accessorySlotFor(pair(graded("common"), graded("common")), ring, power), "accessory-1", job);
    // ต่างกันแค่ลดโล่มอนหรือมานา: ไม่เปลี่ยนพลังตี แต่ชิ้นที่ไม่มีก็ยังด้อยกว่า
    for (const id of ["break", "mp"] as const) assert.equal(accessorySlotFor(pair(graded("uncommon", { id, value: 50 }), graded("common")), ring, power), "accessory-2", `${job} ${id}`);
  }
  // แทนแล้วต้องเก่งที่สุด: นับโบนัสเซ็ตที่จะเสียด้วย
  const parts = Object.keys(ASSASSIN_SET_BY_ID).filter((id) => ASSASSIN_SET_BY_ID[id] === "maple" && ["body", "legs"].includes(equipmentOf(id)!.slot)).map((id) => at(equipmentOf(id)!.slot, id));
  const worn = [...new Map(parts.map((p) => [p.slot, p])).values(), at("accessory-1", "acc-maple-fang"), at("accessory-2", "acc-crystal-prism")];
  assert.equal(gearSets(worn, "maple", "warrior").active, "maple");
  assert.equal(accessorySlotFor(worn, { itemTypeId: "acc-crystal-prism" }, powerFor("warrior")), "accessory-2");
  // ทุกคู่ของเครื่องประดับขาว: ช่องที่เลือกไม่อ่อนกว่าอีกช่องเสมอ
  for (const job of ROLES) {
    const power = powerFor(job), ids = ACCESSORIES.map((a) => a.id);
    for (const a of ids) for (const b of ids) {
      const pair = [at("accessory-1", a), at("accessory-2", b)], piece = { itemTypeId: ids[(ids.indexOf(a) * 7 + ids.indexOf(b)) % ids.length]! };
      const left = (slot: string) => power([...pair.filter((w) => w.slot !== slot), { slot, ...piece }])[0];
      const slot = accessorySlotFor(pair, piece, power), rest = slot === "accessory-1" ? "accessory-2" : "accessory-1";
      assert.ok(left(slot) >= left(rest) - 1e-6, `${job} ${a} ${b} ${piece.itemTypeId}`);
    }
  }
});

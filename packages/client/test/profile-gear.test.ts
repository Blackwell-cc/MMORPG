// (G11.129) โปรไฟล์คนอื่น: ช่องอุปกรณ์ กรอบ และเซตนับจากชุดของเขา
import assert from "node:assert/strict";
import test from "node:test";
import { EQUIP_SLOTS, type EquipSlot, type ProfileGear, type ProfileView } from "@upclass/shared";
import { avatarText } from "@upclass/shared/avatar.ts";
import { allowsEquipment, equipmentOf } from "@upclass/shared/data/equipment.ts";
import { SETS, SET_BY_ID } from "@upclass/shared/data/field-catalog.ts";
import { meadowLevel } from "@upclass/shared/data/meadow-quality.ts";
import { V88_EQUIP_SLOTS } from "../src/logic/bag-v88.ts";
import { itemCardData } from "../src/logic/item-card.ts";
import { PROFILE_SLOTS, wearerOf, wornLine, wornSets } from "../src/logic/profile-gear.ts";
import { gearMark } from "../src/ui/gear-quality.ts";

const view = (gear?: ProfileGear[], job: "warrior" | "mage" = "warrior"): ProfileView => ({ playerId: "x", name: "X", level: 45, avatar: avatarText(job, "M01:3:0", () => undefined), guild: null, relation: "none", ...(gear ? { gear } : {}) });
/** ชิ้นละช่องของเซตนี้ที่ Warrior ใส่ได้ */
function pieces(family: string): ProfileGear[] {
  const out = new Map<string, ProfileGear>();
  for (const id of Object.keys(SET_BY_ID)) {
    const def = equipmentOf(id)!;
    if (SET_BY_ID[id] === family && allowsEquipment(def, "warrior") && !out.has(def.slot)) out.set(def.slot, { slot: def.slot as EquipSlot, itemTypeId: id });
  }
  return [...out.values()];
}

test("ครบ 7 ช่องเดียวกับหน้าตัวละคร ประดับสองช่องติดกันท้ายแถว", () => {
  assert.deepEqual([...PROFILE_SLOTS].sort(), V88_EQUIP_SLOTS.map((s) => s.id).sort());
  assert.deepEqual(PROFILE_SLOTS.slice(-2), ["accessory-1", "accessory-2"]);
  for (const slot of EQUIP_SLOTS) if (!slot.startsWith("fashion-")) assert.ok((PROFILE_SLOTS as readonly string[]).includes(slot), slot);
});

test("ของในช่อง: กรอบตามเกรด ตีบวก และชื่อจริง · ไม่มีเกรด = ธรรมดา · ช่องว่างและเซิร์ฟเวอร์รุ่นเก่า = ไม่มีของ", () => {
  const gear: ProfileGear[] = [
    { slot: "body", itemTypeId: "ag-coat", forgeLevel: 4, quality: { grade: "rare", options: [{ id: "crit", value: 38 }] } },
    { slot: "right-hand", itemTypeId: "ag-saber" },
  ];
  const coat = wornLine(gear, "body")!;
  assert.equal(coat.forgeLevel, 4);
  assert.notEqual(coat.name, "ag-coat");
  assert.deepEqual(gearMark(coat), { grade: "rare", level: meadowLevel("ag-coat"), options: [{ id: "crit", value: 38 }] });
  assert.equal(gearMark(wornLine(gear, "right-hand"))!.grade, "common");
  assert.equal(wornLine(gear, "head"), undefined);
  assert.equal(wornLine(undefined, "head"), undefined);
});

test("เซต: นับจากชุดของเจ้าของโปรไฟล์ · กล่องรายละเอียดบอกจำนวนชิ้นเดียวกัน · ชิ้นเดียวไม่นับเป็นเซต", () => {
  const family = SET_BY_ID["ag-coat"]!, all = pieces(family);
  assert.ok(all.length >= 4, String(all.length));
  const need = Math.max(...SETS[family].tiers.map((t) => t.count));
  const three = view(all.filter((g) => ["body", "legs", "right-hand"].includes(g.slot)));
  assert.deepEqual(wornSets(three), [{ name: SETS[family].name, have: 3, need, on: true }]);
  const card = itemCardData(wornLine(three.gear, "body")!, wearerOf(three));
  assert.equal(card.set!.have, 3);
  assert.equal(card.set!.need, need);
  assert.deepEqual(card.tags.filter((t) => t.bad), []);
  assert.equal(wornSets(view(all.filter((g) => ["body", "legs"].includes(g.slot))))[0]!.on, false);
  assert.deepEqual(wornSets(view(all.slice(0, 1))), []);
  assert.deepEqual(wornSets(view([])), []);
  assert.deepEqual(wornSets(view()), []);
});

test("สองเซตพร้อมกัน: เซตที่ให้โบนัสขึ้นก่อน", () => {
  const a = pieces(SET_BY_ID["ag-coat"]!), other = Object.values(SET_BY_ID).find((f) => f !== SET_BY_ID["ag-coat"] && ["head", "right-hand"].every((s) => pieces(f).some((g) => g.slot === s)) && ["body", "legs", "accessory-1"].every((s) => a.some((g) => g.slot === s)));
  if (!other) return assert.fail("ไม่มีเซตที่สองให้ทดสอบ");
  const sets = wornSets(view([...a.filter((g) => ["body", "legs", "accessory-1"].includes(g.slot)), ...pieces(other).filter((g) => ["head", "right-hand"].includes(g.slot))]));
  assert.deepEqual(sets.map((s) => [s.have, s.on]), [[3, true], [2, false]]);
});

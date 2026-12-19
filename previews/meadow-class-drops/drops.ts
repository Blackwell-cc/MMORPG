// G7.62 · Candidate definitions. No registration in the live catalog until approved.
import { HAND_RULES, type EquipmentDef, type HandKind } from "../../packages/shared/src/data/equipment.ts";
import { MEADOW_DROPS } from "../../packages/shared/src/data/youngleaf.ts";
import type { DropChance } from "../../packages/shared/src/data/slime.ts";

function piece(icon: string, itemTypeId: string, name: string, hand: HandKind, minLevel: number,
  stats: { atk?: number; matk?: number; maxMp?: number }, sell: number,
  monster: string, source: string, chance: number) {
  const {slot, roles} = HAND_RULES[hand];
  const equipment: EquipmentDef = {itemTypeId, hand, slot, minLevel, status: "experimental"};
  const drop: DropChance = {itemTypeId, pool: "equipment", min: 1, max: 1, chance};
  const original = MEADOW_DROPS[monster];
  if (!original || original.some(d=>d.itemTypeId===itemTypeId)) throw Error(monster);
  // rollDrops gives precedence to the earlier row on a tie. Preserve all existing priorities.
  const table = [...original, drop];
  const probability = original.reduce((p,d)=>d.chance<=chance ? p*(1-d.chance) : p, chance);
  return {icon, item:{itemTypeId, name, maxStack:1}, equipment, roles, stats, grade:"common",
    sell, monster, source, drop, table, probability};
}

export const candidates = [
  piece("bow", "weapon.acorn-bow", "ธนูปีกด้วงลูกโอ๊ก", "bow", 5, {atk:5}, 50, "acorn-beetle", "ด้วงลูกโอ๊ก", .012),
  piece("staff", "weapon.leaf-staff", "คทาหยดใบอ่อน", "staff", 1, {matk:3}, 30, "leaf-slime", "สไลม์ใบไม้", .008),
  piece("book", "offhand.puffcap-book", "ตำราสปอร์ปุ๊กปิ๊ก", "spellbook", 2, {maxMp:8}, 25, "puffcap", "เห็ดปุ๊กปิ๊ก", .008)
];

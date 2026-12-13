// อุปกรณ์ที่สวมได้ · ขั้น B ของระบบอุปกรณ์ (วง 1) · 14 ธันวาคม 2026
// **ตัวเลขทุกตัวในไฟล์นี้เป็นค่าทดลอง ยังไม่อนุมัติ** (เจ้าของให้ Claude ตั้งชื่อ ราคา เลเวลเอง · ยังไม่มีผลต่อการต่อสู้ ไม่มีภาพเสื้อผ้าบนตัว)
// เซิร์ฟเวอร์เป็นคนตัดสินว่าสวมได้ไหมจากตารางนี้เสมอ

import type { EquipSlot } from "../protocol.ts";
import { ITEM } from "./items.ts";

/** ช่องสวม · นิยามใน protocol.ts (สัญญากลาง) ตรงกับช่องที่ docs/23 และหน้าต่างตัวละคร V88 ใช้ */
export { EQUIP_SLOTS, type EquipSlot } from "../protocol.ts";

export interface EquipmentDef {
  itemTypeId: string;
  slot: EquipSlot;
  /** เลเวลต่ำสุดที่สวมได้ · ค่าทดลอง (ลุคทั้ง 4 ถูกใช้เป็นขั้นเลเวลไปก่อน) */
  minLevel: number;
  /** ค่าทดลอง ยังไม่อนุมัติ */
  status: "experimental";
}

/** ขั้นเลเวลของแต่ละลุค · **ค่าทดลอง ยังไม่อนุมัติ** (traveler 1 · tracker 5 · azure-wolf 10 · moon-alpha 15) */
const LOOK_MIN_LEVEL = { traveler: 1, tracker: 5, "azure-wolf": 10, "moon-alpha": 15 } as const;

const piece = (itemTypeId: string, slot: EquipSlot, minLevel: number): EquipmentDef => ({ itemTypeId, slot, minLevel, status: "experimental" });

const T = LOOK_MIN_LEVEL;

export const EQUIPMENT: Readonly<Record<string, EquipmentDef>> = Object.fromEntries(
  [
    piece(ITEM.travelerSword, "right-hand", T.traveler),
    piece(ITEM.travelerShield, "left-hand", T.traveler),
    piece(ITEM.travelerOutfit, "body", T.traveler),
    piece(ITEM.travelerPants, "legs", T.traveler),
    piece(ITEM.trackerSword, "right-hand", T.tracker),
    piece(ITEM.trackerShield, "left-hand", T.tracker),
    piece(ITEM.trackerOutfit, "body", T.tracker),
    piece(ITEM.trackerPants, "legs", T.tracker),
    piece(ITEM.azureWolfSword, "right-hand", T["azure-wolf"]),
    piece(ITEM.azureWolfShield, "left-hand", T["azure-wolf"]),
    piece(ITEM.azureWolfOutfit, "body", T["azure-wolf"]),
    piece(ITEM.azureWolfPants, "legs", T["azure-wolf"]),
    piece(ITEM.moonAlphaSword, "right-hand", T["moon-alpha"]),
    piece(ITEM.moonAlphaShield, "left-hand", T["moon-alpha"]),
    piece(ITEM.moonAlphaOutfit, "body", T["moon-alpha"]),
    piece(ITEM.moonAlphaPants, "legs", T["moon-alpha"]),
    piece(ITEM.leatherCap, "head", 1),
  ].map((d) => [d.itemTypeId, d]),
);

/** รหัสอุปกรณ์ทั้งหมด (ตามลำดับในตาราง) */
export const EQUIPMENT_ITEM_IDS: readonly string[] = Object.keys(EQUIPMENT);

/** นิยามอุปกรณ์ของชนิดนี้ · ไม่ใช่อุปกรณ์ = undefined */
export function equipmentOf(itemTypeId: string): EquipmentDef | undefined {
  return Object.hasOwn(EQUIPMENT, itemTypeId) ? EQUIPMENT[itemTypeId] : undefined;
}

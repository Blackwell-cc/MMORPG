// (G11.129 · แชมป์ 2 ม.ค. 2027 · เจ้าของสั่ง) อุปกรณ์ที่คนอื่นสวม ในหน้าต่างโปรไฟล์ · ตรรกะล้วน (ไม่มี DOM)
// ข้อมูลมาจาก S2C.profileResult (ProfileView.gear) · ช่องไล่จาก V88_EQUIP_SLOTS เหมือนหน้าตัวละครของเรา
// นับเซตด้วย gearSets ตัวเดียวกับเซิร์ฟเวอร์และกล่องรายละเอียด โดยใช้ชุดและอาชีพของเจ้าของโปรไฟล์ ไม่ใช่ของเรา
import type { ProfileGear, ProfileView } from "@upclass/shared";
import { readAvatar } from "@upclass/shared/avatar.ts";
import { SETS } from "@upclass/shared/data/field-catalog.ts";
import type { Quality } from "@upclass/shared/data/meadow-quality.ts";
import { gearSets, type SetKey } from "@upclass/shared/rules/gear-sets.ts";
import { itemInfo, V88_EQUIP_SLOTS, type V88EquipSlot } from "./bag-v88.ts";
import type { ItemCardContext, ItemCardLine } from "./item-card.ts";

/** ลำดับในแถว: ตามหน้าตัวละคร แต่ประดับสองช่องอยู่ติดกันท้ายแถว */
export const PROFILE_SLOTS: readonly V88EquipSlot[] = V88_EQUIP_SLOTS.map((s) => s.id).sort((a, b) => Number(a.startsWith("accessory-")) - Number(b.startsWith("accessory-")));

export type WornLine = ItemCardLine & { itemTypeId: string };

/** ชิ้นในช่องนี้ ในรูปที่กล่องรายละเอียดและกรอบใช้ · เซิร์ฟเวอร์ไม่ส่งรหัสชิ้น จึงใส่ค่าว่าง (ใช้แสดงผลเท่านั้น) */
export function wornLine(gear: readonly ProfileGear[] | undefined, slot: V88EquipSlot): WornLine | undefined {
  const g = gear?.find((e) => e.slot === slot);
  if (!g) return undefined;
  const quality: Quality | undefined = g.quality && { version: 1, instanceId: "", grade: g.quality.grade, options: g.quality.options };
  return { itemTypeId: g.itemTypeId, name: itemInfo(g.itemTypeId, g.itemTypeId).name, ...(g.forgeLevel ? { forgeLevel: g.forgeLevel } : {}), ...(quality ? { quality } : {}) };
}

/** ใครสวมอยู่: กล่องรายละเอียดนับชิ้นเซตและบอกว่าใส่ได้หรือไม่จากคนนี้ */
export function wearerOf(p: ProfileView): ItemCardContext {
  const job = readAvatar(p.avatar)?.job;
  return { equipped: p.gear ?? [], level: p.level, ...(job ? { equipmentClass: job } : {}) };
}

export interface WornSet {
  name: string;
  have: number;
  need: number;
  /** กำลังได้โบนัสของเซตนี้ (ได้ทีละเซต) */
  on: boolean;
}

/** เซตที่ใส่อยู่ตั้งแต่ 2 ชิ้น ไม่เกิน 2 เซต: เซตที่ให้โบนัสก่อน แล้วชิ้นมากก่อน */
export function wornSets(p: ProfileView): WornSet[] {
  const who = wearerOf(p);
  const now = gearSets(who.equipped, "maple", who.equipmentClass ?? "warrior");
  return (Object.keys(now.counts) as SetKey[])
    .filter((k) => now.counts[k] >= 2)
    .sort((a, b) => Number(b === now.active) - Number(a === now.active) || now.counts[b] - now.counts[a])
    .slice(0, 2)
    .map((k) => {
      const need = Math.max(...SETS[k].tiers.map((t) => t.count));
      return { name: SETS[k].name, have: Math.min(now.counts[k], need), need, on: k === now.active };
    });
}

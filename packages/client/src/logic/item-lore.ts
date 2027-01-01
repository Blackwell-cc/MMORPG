// (G7.115 · แชมป์ 23 ธ.ค. 2026) บรรทัดคำอธิบายในกล่องรายละเอียดไอเทม (กระเป๋า ช่องสวม กล่องลอยตอนชี้)
// กล่องขึ้นทุกครั้งที่ชี้ จึงห้ามมีของที่ผู้เล่นได้แล้วขึ้น "ยังไม่มีคำอธิบาย" (test/item-lore.test.ts ไล่ทุกชิ้น)
// - ยา: สร้างจาก CONSUMABLES ตัวเดียวกับที่เซิร์ฟเวอร์ใช้ฟื้นและนับคูลดาวน์ ตัวเลขจึงไม่หลุดจากเกมจริง
// - ของที่มีคำอธิบายอยู่แล้ว (FOREST_ITEMS · LORE · training · TH.v88.describe) ใช้ตามเดิม
// - ของดรอปที่ยังไม่มีคำอธิบาย: กลุ่มของในตารางดรอป (pool ของ Codex) + แมพที่ตก + ใช้ปรุงที่โต๊ะทำของไหม (WORKSHOP)
//   ข้อเท็จจริงจากตารางเท่านั้น ไม่แต่งเรื่อง
// ตรรกะล้วน (ไม่มี DOM)
import { ITEM } from "@upclass/shared/data/items.ts";
import { consumableOf, restoresMp } from "@upclass/shared/data/consumables.ts";
import { FOREST_ITEMS } from "@upclass/shared/data/field-catalog.ts";
import { SERVICE_NPC_NAMES, type ServiceNpcId } from "@upclass/shared/data/npc-names.ts";
import { POTION_RECIPES } from "@upclass/shared/data/recipes.ts";
import { MONSTER_TYPES } from "@upclass/shared/data/slime.ts";
import { trainingOf } from "@upclass/shared/data/training.ts";
import { WORKSHOP, WORKSHOP_NPC } from "@upclass/shared/data/workshop.ts";
import { LORE } from "../ui/gear-quality.ts";
import { itemSources } from "./bag-v88.ts";
import { TH } from "./text-th.ts";

/** "3" · "1.5" (วินาที) */
export function secondsText(ms: number): string {
  return `${+(ms / 1000).toFixed(1)}`;
}

/** กลุ่มของในตารางดรอป (pool ของ Codex) ของไอเทมนี้ · ไม่ใช่ของดรอปหรือไม่มีกลุ่ม = undefined */
export function dropPoolOf(itemTypeId: string): string | undefined {
  for (const m of Object.values(MONSTER_TYPES)) {
    for (const d of m.drops ?? []) if (d.itemTypeId === itemTypeId && d.pool) return d.pool;
  }
  return undefined;
}

const npcName = (id: string): string => (Object.hasOwn(SERVICE_NPC_NAMES, id) ? SERVICE_NPC_NAMES[id as ServiceNpcId].name : id);

/** ของดรอป: "สมุนไพรจากทุ่งใบอ่อน · ใช้ปรุงยาที่พริม" · ไม่ตกจากมอนหรือไม่รู้กลุ่ม = undefined */
export function dropLore(itemTypeId: string): string | undefined {
  const T = TH.v88.lore;
  const pool = dropPoolOf(itemTypeId);
  const kind = pool ? T.pool[pool] : undefined;
  const maps = [...new Set(itemSources(itemTypeId).flatMap((s) => s.mapIds))];
  if (!kind || !maps.length) return undefined;
  const place = TH.mapNames[maps[0]!] ?? maps[0]!;
  const used = WORKSHOP.some((r) => r.ingredients.some((i) => i.itemTypeId === itemTypeId));
  const brew = POTION_RECIPES.some((r) => r.ingredients.some((i) => i.itemTypeId === itemTypeId));
  return T.drop(kind, place, maps.length - 1) + (!used ? "" : brew ? T.brew(npcName(WORKSHOP_NPC)) : T.craft(npcName(WORKSHOP_NPC)));
}

/** คำอธิบายของไอเทม · ไม่มีทางรู้ = undefined (กล่องขึ้น TH.v88.describeNone) */
export function itemLore(itemTypeId: string): string | undefined {
  if(itemTypeId===ITEM.storageExpansion) return "เพิ่มช่องคลังส่วนตัวถาวร +5 ช่อง · ใช้ 1 ใบ · ติดตัวละคร";
  if(itemTypeId===ITEM.bagExpansion) return "เพิ่มช่องกระเป๋าถาวร +5 ช่อง · ใช้ 1 ใบ · ติดตัวละคร";
  const use = consumableOf(itemTypeId);
  if (use) {
    const mp = restoresMp(use);
    return TH.v88.lore.potion(mp ? "MP" : "HP", mp ? use.mp! : use.heal, secondsText(use.cooldownMs));
  }
  return FOREST_ITEMS.find((i) => i.id === itemTypeId)?.description ?? LORE[itemTypeId] ?? trainingOf(itemTypeId)?.lore ??
    (Object.hasOwn(TH.v88.describe, itemTypeId) ? TH.v88.describe[itemTypeId] : undefined) ?? dropLore(itemTypeId);
}

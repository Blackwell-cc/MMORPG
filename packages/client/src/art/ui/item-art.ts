// ไอคอนไอเทม V93 ของ Codex (art/final/items-v93 · approved 13 ธ.ค. 2026) · ลูกทีม ค รอบ 12
// คัดด้วย tools/sync-visual-v93.mjs → public/art/v93/items/ (ไบต์ตรงต้นฉบับ ดู SOURCE.json)
// เลือกภาพด้วยรหัสไอเทมจริงเท่านั้น: เยลลี่มีภาพ · เหรียญใช้ภาพเหรียญเดิมของ HUD · รหัสอื่นได้ภาพสำรองกลาง ๆ (ไม่ใช่เยลลี่)
// ภาพอุปกรณ์ หมวก แหวน ยา ใน V93 ยังไม่ผูก: ไม่มีรหัสไอเทมในเกม (handoff ให้รอข้อมูลเกม)

import { EQUIPMENT_ITEM_IDS } from "@upclass/shared/data/equipment.ts";
import { ITEM } from "@upclass/shared/data/items.ts";

export const ITEM_ART = `${import.meta.env?.BASE_URL ?? "/"}art/v93/items/`;

export interface ItemArt {
  /** ภาพบนพื้น 256 × 256 จุดยึดกึ่งกลาง */
  world: string;
  /** ภาพ UI @2x: ui48 ลงกรอบ 48 (การ์ดร้าน) · ui64 ลงกรอบ 64 (ช่องกระเป๋า) */
  ui48: string;
  ui64: string;
  /** สัดส่วนความสูงของตัวภาพ (ไม่รวมขอบโปร่ง) ต่อขนาดไฟล์ · วัดจาก png/jelly.png: ตัวภาพสูง 208 จาก 256 */
  content: number;
}

/** รหัสไอเทม → ภาพ (ตรงกับ manifest.itemTypeIds ของ Codex) */
export const ITEM_ART_FILES: Readonly<Record<string, ItemArt>> = {
  [ITEM.slimeJelly]: { world: "png/jelly.png", ui48: "ui/jelly-48@2x.png", ui64: "ui/jelly-64@2x.png", content: 208 / 256 },
};

/**
 * (หัวหน้าเพิ่ม 13 ธ.ค. ร้านยา) ภาพที่อนุมัติแล้วแต่ manifest ของ Codex ยังไม่ผูกรหัสไอเทม (ไม่มีภาพ UI 48/64)
 * คัดมือไว้นอกโฟลเดอร์ของ sync-visual-v93 (เครื่องมือนั้นลบโฟลเดอร์ตัวเองทุกครั้ง) · ไบต์ตรง art/final/items-v93/png/hp-s.png (test/potion.test.ts)
 * ย้ายเข้า ITEM_ART_FILES เมื่อ Codex เพิ่ม itemTypeIds["potion.hp-s"] และภาพ UI
 * (ร้านยารอบ 2 · 14 ธ.ค.) เพิ่ม hp-m hp-l แบบเดียวกัน (ไบต์ตรง art/final/items-v93/png/hp-m.png hp-l.png)
 * (ยา MP · ลูกทีม ข 14 ธ.ค.) เพิ่ม mp-m mp-l แบบเดียวกัน (ไบต์ตรง art/final/items-v93/png/mp-m.png mp-l.png · test/potion.test.ts)
 */
/** (อุปกรณ์ ขั้น B) ชื่อไฟล์ภาพใน art/final/items-v93/png ของรหัสอุปกรณ์ · weapon.traveler-sword → traveler-sword · หมวกหนังใน manifest ชื่อ cap */
export function equipmentIconFile(itemTypeId: string): string {
  return itemTypeId === ITEM.leatherCap ? "cap" : itemTypeId.slice(itemTypeId.indexOf(".") + 1);
}

export const EXTRA_ITEM_ICONS: Readonly<Record<string, string>> = {
  [ITEM.hpPotionS]: `${import.meta.env?.BASE_URL ?? "/"}art/v93-extra/hp-s.png`,
  [ITEM.hpPotionM]: `${import.meta.env?.BASE_URL ?? "/"}art/v93-extra/hp-m.png`,
  [ITEM.hpPotionL]: `${import.meta.env?.BASE_URL ?? "/"}art/v93-extra/hp-l.png`,
  [ITEM.mpPotionM]: `${import.meta.env?.BASE_URL ?? "/"}art/v93-extra/mp-m.png`,
  [ITEM.mpPotionL]: `${import.meta.env?.BASE_URL ?? "/"}art/v93-extra/mp-l.png`,
  // (อุปกรณ์ ขั้น B · 14 ธ.ค.) ไอคอนอุปกรณ์ 17 ชิ้น ไบต์ตรง art/final/items-v93/png/<id>.png (test/equipment-icons.test.ts)
  ...Object.fromEntries(
    EQUIPMENT_ITEM_IDS.map((type) => [type, `${import.meta.env?.BASE_URL ?? "/"}art/v93-extra/${equipmentIconFile(type)}.png`]),
  ),
};

export type ItemIconPick = { kind: "art"; url: string } | { kind: "coin" } | { kind: "fallback" };

/**
 * เลือกไอคอนตามรหัสไอเทมจริง · size = ขนาดที่จะวาด (หน่วยผัง/พิกเซล CSS)
 * วาดเล็กกว่า 56 ใช้ภาพ 48 (การ์ด ตะกร้า) · ตั้งแต่ 56 หรือช่องกระเป๋า (prefer 64) ใช้ภาพ 64
 */
export function pickItemIcon(itemTypeId: string | undefined, size: number, prefer?: 48 | 64): ItemIconPick {
  if (itemTypeId === ITEM.coin) return { kind: "coin" };
  const art = itemTypeId ? ITEM_ART_FILES[itemTypeId] : undefined;
  if (!art) {
    const extra = itemTypeId && Object.hasOwn(EXTRA_ITEM_ICONS, itemTypeId) ? EXTRA_ITEM_ICONS[itemTypeId] : undefined;
    return extra ? { kind: "art", url: extra } : { kind: "fallback" };
  }
  const big = prefer === 64 || (prefer !== 48 && size >= 56);
  return { kind: "art", url: ITEM_ART + (big ? art.ui64 : art.ui48) };
}

/** ภาพบนพื้นของรหัสนี้ (ไม่มี = ใช้ตัววาดเดิมของฉาก) */
export function itemWorldArt(itemTypeId: string): { url: string; content: number } | undefined {
  const art = ITEM_ART_FILES[itemTypeId];
  return art ? { url: ITEM_ART + art.world, content: art.content } : undefined;
}

/** ทุกภาพ UI ของไอเทม (โหลดล่วงหน้าพร้อมหน้าต่าง) */
export function itemUiArtUrls(): string[] {
  return Object.values(ITEM_ART_FILES).flatMap((a) => [ITEM_ART + a.ui48, ITEM_ART + a.ui64]);
}

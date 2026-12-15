// กระเป๋าและหน้าต่างตัวละคร V88 (ลูกทีม ค รอบ 12) · ตรรกะล้วน ไม่มี DOM (เทสต์ด้วย node ได้)
// ข้อมูลจริงเท่านั้น: ชื่อ หมวด ราคาขาย ที่มา (ตารางดรอปของมอน + แมพที่มอนเกิด) มาจาก packages/shared
// ภาพอ้างอิง coord/screens-v93/V88-shield.png (ผังเท่านั้น) · หน่วยผัง 1440 × 810 เหมือนร้าน D2

import { FIRST_MAP, ROOM_FIELD } from "@upclass/shared/constants.ts";
import { ITEM, ITEM_TYPES } from "@upclass/shared/data/items.ts";
import { SELL_PRICES } from "@upclass/shared/data/shop.ts";
import { FIELD_MONSTER_TYPE_IDS, FIELD_SLIME_COUNT, MONSTER_TYPES, SLIME_LEAF } from "@upclass/shared/data/slime.ts";
import { MAP_ROOMS } from "@upclass/shared/data/world.ts";

/** หมวดในคอลัมน์ซ้ายของกระเป๋า V88 (เรียงตามภาพ) */
export type V88Category = "all" | "weapon" | "gear" | "use" | "refine" | "drop" | "quest";
export const V88_CATEGORIES: readonly V88Category[] = ["all", "weapon", "gear", "use", "refine", "drop", "quest"];

/**
 * หมวดของไอเทมจากคำนำหน้ารหัส (ITEM_TYPES ยังไม่มีหมวด · ขอหัวหน้า/ลูกทีม ข เพิ่มในภาษากลางเมื่อมีไอเทมมากขึ้น)
 * weapon. = อาวุธ · gear./armor./equip. = อุปกรณ์ · use./potion./food. = ยา/ของใช้ · refine. = วัสดุตีบวก · quest. = ของเควส
 * mat. (ของที่มอนดรอป เช่นเยลลี่สไลม์) และรหัสที่ไม่รู้จัก = ของดรอป
 */
export function v88CategoryOf(itemTypeId: string): Exclude<V88Category, "all"> {
  const prefix = itemTypeId.split(".")[0] ?? "";
  if (prefix === "weapon") return "weapon";
  // (อุปกรณ์ขั้น B) ดาบ = weapon · โล่ เสื้อ กางเกง หมวก (offhand. top. bottom. hat.) = อุปกรณ์
  if (prefix === "gear" || prefix === "armor" || prefix === "equip" || prefix === "offhand" || prefix === "top" || prefix === "bottom" || prefix === "hat") return "gear";
  // (G6.23 ทดลองเล่น) แหวนอำพันของทุ่งใบอ่อน: เครื่องประดับ = อุปกรณ์ · ของขาย สมุนไพร วัตถุดิบใหม่ = ของดรอป (ค่าเริ่ม)
  if (prefix === "ring" || prefix === "accessory" || prefix === "acc") return "gear";
  if (prefix === "use" || prefix === "potion" || prefix === "food") return "use";
  if (prefix === "refine") return "refine";
  if (prefix === "quest") return "quest";
  return "drop";
}

/** เรียงของในกระเป๋า · bag = ลำดับเดิมตามที่เซิร์ฟเวอร์ส่งมา */
export type V88Sort = "bag" | "name" | "qty" | "category";
export const V88_SORTS: readonly V88Sort[] = ["bag", "name", "qty", "category"];

export interface V88Line {
  stackId: string;
  name: string;
  qty: number;
  itemTypeId?: string;
  locked?: boolean;
}

/** ของที่แสดงในช่อง: ไม่รวมเหรียญ (เหรียญอยู่ที่ป้ายเงินบนหัวหน้าต่าง) · กรองหมวดและคำค้น แล้วเรียง */
export function v88View<T extends V88Line>(lines: readonly T[], category: V88Category, query: string, sort: V88Sort): T[] {
  const q = query.trim().toLocaleLowerCase("th");
  const shown = lines.filter(
    (l) =>
      l.itemTypeId !== ITEM.coin &&
      (category === "all" || v88CategoryOf(l.itemTypeId ?? "") === category) &&
      (!q || l.name.toLocaleLowerCase("th").includes(q)),
  );
  if (sort === "bag") return shown;
  const index = new Map(lines.map((l, i) => [l.stackId, i]));
  const byBag = (a: T, b: T) => (index.get(a.stackId) ?? 0) - (index.get(b.stackId) ?? 0);
  const byName = (a: T, b: T) => a.name.localeCompare(b.name, "th");
  const cmp: Record<Exclude<V88Sort, "bag">, (a: T, b: T) => number> = {
    name: (a, b) => byName(a, b) || byBag(a, b),
    qty: (a, b) => b.qty - a.qty || byBag(a, b),
    category: (a, b) => V88_CATEGORIES.indexOf(v88CategoryOf(a.itemTypeId ?? "")) - V88_CATEGORIES.indexOf(v88CategoryOf(b.itemTypeId ?? "")) || byBag(a, b),
  };
  return [...shown].sort(cmp[sort]);
}

/** จำนวนกองที่ใช้ช่อง (ไม่รวมเหรียญ) */
export function v88UsedSlots(lines: readonly V88Line[]): number {
  return lines.filter((l) => l.itemTypeId !== ITEM.coin).length;
}

// ---------- ที่มาของไอเทม (ข้อมูลจริง) ----------

/**
 * มอนที่เกิดในห้องแต่ละชนิด: ห้องทุ่ง (FieldRoom ของลูกทีม ข) สร้าง SLIME_LEAF จำนวน FIELD_SLIME_COUNT ตัว
 * ภาษากลางยังไม่มีตาราง "มอนต่อแมพ" จึงอ่านจากค่าที่ห้องใช้ · เทสต์ bag-v88.test.ts ตรวจไฟล์ห้องของเซิร์ฟเวอร์ทุกครั้ง
 * ขอลูกทีม ข ย้ายตารางนี้ไป packages/shared เมื่อมีมอนมากกว่า 1 ชนิด
 */
export const ROOM_MONSTERS: Readonly<Record<string, readonly string[]>> = {
  // (G6.3 แชมป์ 15 ธ.ค.) + มอนทุ่งใบอ่อน 5 ชนิด (ตารางกลาง FIELD_MONSTER_TYPE_IDS ใน shared)
  [ROOM_FIELD]: FIELD_MONSTER_TYPE_IDS.filter((id) => id !== SLIME_LEAF.typeId || FIELD_SLIME_COUNT > 0),
};

export interface ItemSource {
  monsterTypeId: string;
  monsterName: string;
  /** แมพที่มอนชนิดนี้เกิด (ตาม MAP_ROOMS) */
  mapIds: string[];
  /** โอกาสดรอปต่อการล้ม 0–1 และจำนวนต่อครั้ง */
  chance: number;
  min: number;
  max: number;
}

export function itemSources(itemTypeId: string): ItemSource[] {
  const out: ItemSource[] = [];
  for (const m of Object.values(MONSTER_TYPES)) {
    for (const d of m.drops ?? []) {
      if (d.itemTypeId !== itemTypeId) continue;
      const mapIds = Object.keys(MAP_ROOMS).filter((mapId) => ROOM_MONSTERS[MAP_ROOMS[mapId]!]?.includes(m.typeId));
      out.push({ monsterTypeId: m.typeId, monsterName: m.name, mapIds, chance: d.chance, min: d.min, max: d.max });
    }
  }
  return out;
}

export interface ItemInfo {
  itemTypeId: string;
  name: string;
  category: Exclude<V88Category, "all">;
  maxStack: number;
  /** ราคาที่ร้านรับซื้อต่อชิ้น (SELL_PRICES) · ไม่มี = ร้านไม่รับซื้อ */
  sellPrice?: number;
  sources: ItemSource[];
}

export function itemInfo(itemTypeId: string, fallbackName = itemTypeId): ItemInfo {
  const t = ITEM_TYPES[itemTypeId];
  const price = Object.hasOwn(SELL_PRICES, itemTypeId) ? SELL_PRICES[itemTypeId] : undefined;
  return {
    itemTypeId,
    name: t?.name ?? fallbackName,
    category: v88CategoryOf(itemTypeId),
    maxStack: t?.maxStack ?? 1,
    ...(price !== undefined ? { sellPrice: price } : {}),
    sources: itemSources(itemTypeId),
  };
}

/** "80%" · "1–2" */
export function chanceText(chance: number): string {
  return `${Math.round(chance * 1000) / 10}%`;
}
export function rangeText(min: number, max: number): string {
  return min === max ? `${min}` : `${min}–${max}`;
}

/** แมพแรกของเกม (ใช้ในเทสต์ให้รู้ว่าที่มาชี้แมพจริง) */
export const V88_FIRST_MAP = FIRST_MAP.id;

// ---------- ผัง (หน่วยผัง 1440 × 810 · วัดจาก V88-shield.png ที่ 1920 × 1080 หาร 4/3) ----------

/**
 * หน้าต่าง [x, y, กว้าง, สูง]
 * (V97 · 14 ธ.ค.) ตอนซ่อนครึ่งขวา ตัวละครแคบ 420 เลื่อนทั้งคู่เข้าหากึ่งกลาง (ตัวละคร x 196 · กระเป๋า x 648) มุมเมนูขวาว่าง
 * (G4.4 · แชมป์ 15 ธ.ค.) มีค่าสเตตัสแล้ว: ตัวละครกว้างเต็มตามภาพ V88-shield (ขอบขวา 1055 px → 791) กระเป๋ากลับไป x 822
 * ทั้งคู่กว้างรวม 1389 จึงเว้นมุมเมนูขวา 190 ไม่ได้อีก (กระเป๋าทับเมนูด้านขวาตามภาพ V88 เดิม) · ส่วนพลังต่อสู้ยังซ่อน
 */
export const V88_PANELS = {
  character: [25.5, 21, 765.5, 766.5],
  bag: [822, 28.5, 592.5, 755],
} as const satisfies Record<string, readonly [number, number, number, number]>;

/** ตำแหน่งแบบ V97 (ตัวละครแคบ) เก็บไว้เทียบ · ไม่ได้ใช้วาด */
export const V97_PANELS_NARROW = {
  character: [196, 21, 420, 766.5],
  bag: [648, 28.5, 592.5, 755],
} as const;

/**
 * ครึ่งขวา "ค่าสเตตัส" (หน่วยผัง เทียบมุมซ้ายบนของหน้าต่างตัวละคร · วัดจาก V88-shield.png × 0.75 ลบมุมหน้าต่าง 25.5, 21)
 * แถว STR–LUK กึ่งกลาง y 170 ห่างแถวละ 40 · ปุ่ม − + 35 × 34 · คืนแต้ม 115 × 38 · ยืนยันการปรับ 175 × 38
 */
export const V88_STAT = {
  divider: 417,
  head: { x: 435.5, y: 100, w: 300, h: 32 },
  rule: { x: 435.5, y: 140, w: 300 },
  rows: { y: 170, gap: 40, h: 34, key: 435.5, name: 497, valueRight: 636, minus: 655.5, plus: 700.5, button: 35 },
  reset: [435.5, 408, 115, 38],
  confirm: [560.5, 408, 175, 38],
} as const;

/** ตารางช่องกระเป๋า: 5 คอลัมน์ × 6 แถวที่เห็น (เลื่อนดูแถวถัดไป) · ช่อง 68 ห่าง 8 (V88: 93 / 104.5 px ย่อเล็กน้อยให้แถบเลื่อนอยู่ในกรอบ) */
export const V88_GRID = { cols: 5, rows: 6, slot: 68, gap: 8 } as const;

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface PopupPlace {
  x: number;
  y: number;
  /** below = กล่องอยู่ใต้ช่อง ลูกศรชี้ขึ้น · above = กล่องอยู่เหนือช่อง ลูกศรชี้ลง */
  side: "below" | "above";
  /** ตำแหน่งลูกศรจากขอบซ้ายของกล่อง */
  arrowX: number;
}

/** ขนาดกล่องรายละเอียดและลูกศร (หน่วยผัง · V88: 480 × 331 px) · arrow = ระยะช่องถึงกล่อง = ลูกศร V97 (สูง 12 ซ้อนกรอบ 2) */
export const V88_POPUP = { w: 360, h: 292, arrow: 10, margin: 8, arrowPad: 28 } as const;

/**
 * วางกล่องรายละเอียดชี้ที่ช่อง: ใต้ช่องถ้าพอ (แถวบน) ไม่พอ = เหนือช่อง (แถวล่าง)
 * แนวนอนกึ่งกลางช่องแล้วดันเข้าในจอ ลูกศรยังชี้กลางช่องเสมอ (ไม่ชิดมุมกล่องเกิน arrowPad)
 */
export function placePopup(slot: Rect, size: { w: number; h: number }, bounds: Rect, p = V88_POPUP, within?: { x: number; w: number }): PopupPlace {
  const below = slot.y + slot.h + p.arrow;
  const above = slot.y - p.arrow - size.h;
  const fitsBelow = below + size.h <= bounds.y + bounds.h - p.margin;
  const fitsAbove = above >= bounds.y + p.margin;
  const side = fitsBelow || !fitsAbove ? "below" : "above";
  const cx = slot.x + slot.w / 2;
  // แนวนอน: อยู่ในหน้าต่างกระเป๋า (within) ถ้ากว้างพอ เหมือน V88 · ไม่พอ = อยู่ในจอ
  const lo = Math.max(bounds.x + p.margin, within ? within.x : -Infinity);
  const hi = Math.min(bounds.x + bounds.w - p.margin, within ? within.x + within.w : Infinity);
  const [left, right] = hi - lo >= size.w ? [lo, hi] : [bounds.x + p.margin, bounds.x + bounds.w - p.margin];
  const x = Math.min(right - size.w, Math.max(left, cx - size.w / 2));
  const arrowX = Math.min(size.w - p.arrowPad, Math.max(p.arrowPad, cx - x));
  return { x, y: side === "below" ? below : above, side, arrowX };
}

/** หลอด 0–1 จากค่าและค่าสูงสุด (กันหารศูนย์และค่าเกิน) */
export function barFraction(value: number, max: number): number {
  if (!(max > 0) || !Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value / max));
}

/** ช่องอุปกรณ์ตามภาพ V88 (ซ้าย: หมวก มือขวา มือซ้าย ประดับ 1 · ขวา: เสื้อ กางเกง ประดับ 2) · ยังไม่มีระบบสวมใส่ = ว่างทุกช่อง */
export const V88_EQUIP_SLOTS = [
  { id: "head", side: "left", row: 0 },
  { id: "right-hand", side: "left", row: 1 },
  { id: "left-hand", side: "left", row: 2 },
  { id: "accessory-1", side: "left", row: 3 },
  { id: "body", side: "right", row: 0 },
  { id: "legs", side: "right", row: 1 },
  { id: "accessory-2", side: "right", row: 3 },
] as const;
export type V88EquipSlot = (typeof V88_EQUIP_SLOTS)[number]["id"];

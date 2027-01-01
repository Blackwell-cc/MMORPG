// ภาพ V97 ของ Codex: กระเป๋า ร้าน และหน้าต่างตัวละคร (31 ชิ้น) · ลูกทีม ค · 14 ธ.ค. 2026
// คัดด้วย tools/sync-visual-v97.mjs → public/art/v97/ (ไบต์ตรงต้นฉบับ ดู SOURCE.json) · สเปก coord/visual-handoff-v97.md
// manifest ยังเป็น proposal: เจ้าของขอใส่งานทั้งหมดของ Codex 14 ธ.ค. (หัวหน้าทีมนับเป็นงานที่ขอแล้ว) · ห้ามแก้ manifest
// หน่วย: ผัง 1440 × 810 เหมือน D2 · PNG 2 เท่า · ยึดมุมซ้ายบน วาดลงขนาด screenSize ตรง ๆ (ไม่บวกขอบโปร่ง 4 หน่วยแบบ D2) · ไม่ใช้ซูมโลก
// ตัวเลขทุกตัวคัดจาก manifest.json หรือจากตารางในสเปก (เทสต์ v97-art.test.ts เทียบกับไฟล์ที่คัดมา)

import type { V88Category } from "../../logic/bag-v88.ts";
import { windowPicture } from "./board-picture.ts";
import type { CategoryFilter } from "../../logic/shop-cart.ts";

export const V97_ART = `${import.meta.env?.BASE_URL ?? "/"}art/v97/`;

/** ขนาดในหน่วยผังของทุกภาพที่เกมใช้ (manifest.assets[id].screenSize) */
export const V97_SIZES = {
  "bag-all": [30, 30],
  "bag-weapon": [30, 30],
  "bag-gear": [30, 30],
  "bag-use": [30, 30],
  "bag-refine": [30, 30],
  "bag-drop": [30, 30],
  "bag-quest": [30, 30],
  "shop-all": [22, 22],
  "shop-use": [22, 22],
  "shop-weapon": [22, 22],
  "shop-gear": [22, 22],
  "shop-material": [22, 22],
  "empty-head": [58, 58],
  "empty-right-hand": [58, 58],
  "empty-left-hand": [58, 58],
  "empty-accessory-1": [58, 58],
  "empty-body": [58, 58],
  "empty-legs": [58, 58],
  "empty-accessory-2": [58, 58],
  "unknown-48": [48, 48],
  "unknown-64": [64, 64],
  "pointer-up": [24, 12],
  "pointer-down": [24, 12],
  minus: [14, 14],
  plus: [14, 14],
  "wallet-shop": [97, 40],
  "wallet-bag": [126, 40],
  glade: [370, 392],
  "check-on": [20, 20],
  "check-off": [20, 20],
  "auto-panel": [259, 196],
} as const satisfies Record<string, readonly [number, number]>;

export type V97Id = keyof typeof V97_SIZES;

export function v97Art(id: V97Id): string {
  return `${V97_ART}${id}.png`;
}

/** ไอคอนหมวดของกระเป๋า V88 (30 × 30) เรียง all weapon gear use refine drop quest · เยลลี่อยู่หมวดของดรอป */
export const V97_BAG_ICON: Record<V88Category, V97Id> = {
  all: "bag-all",
  weapon: "bag-weapon",
  gear: "bag-gear",
  fashion: "bag-gear",
  use: "bag-use",
  refine: "bag-refine",
  drop: "bag-drop",
  quest: "bag-quest",
};

/** ไอคอนตัวกรองในร้าน (22 × 22) · all = กรวย */
export const V97_SHOP_ICON: Record<CategoryFilter, V97Id> = {
  all: "shop-all",
  use: "shop-use",
  weapon: "shop-weapon",
  gear: "shop-gear",
  material: "shop-material",
};

/** ปุ่มตัวกรองในแผงร้าน [x, กว้าง] ที่ y = 218 (สเปก V97) · ไอคอนที่ x+2 · ตัวหนังสือที่ x+29 · เส้นเลือก x+2 ถึง x+กว้าง−3 */
export const V97_SHOP_FILTER: Record<CategoryFilter, readonly [number, number]> = {
  all: [34, 92],
  use: [132, 90],
  weapon: [230, 86],
  gear: [324, 99],
  material: [431, 104],
};
export const V97_SHOP_FILTER_Y = 218;

/** ช่องอุปกรณ์ว่าง: ภาพพื้นตามรหัสช่อง ตำแหน่งในแผงตัวละคร (manifest panelPosition) */
export const V97_EMPTY_SLOT = {
  head: { id: "empty-head", at: [16, 16] },
  "right-hand": { id: "empty-right-hand", at: [16, 108] },
  "left-hand": { id: "empty-left-hand", at: [16, 200] },
  "accessory-1": { id: "empty-accessory-1", at: [16, 292] },
  body: { id: "empty-body", at: [296, 16] },
  legs: { id: "empty-legs", at: [296, 108] },
  "accessory-2": { id: "empty-accessory-2", at: [296, 292] },
} as const satisfies Record<string, { id: V97Id; at: readonly [number, number] }>;

/** ฉากหลังตัวละคร: วางที่ (25.5, 140) ในหน้าต่างตัวละคร · Warrior เดิมที่ heroRect · แท่นรองเท้า (footAnchor ÷ 2) */
export const V97_GLADE = { at: [25.5, 140], size: [370, 392], hero: [106, 96, 158, 230], foot: [185, 303] } as const;
/** เงาใต้เท้า (กว้าง × สูง) วางกึ่งกลางที่แท่น */
export const V97_SHADOW = [152, 30] as const;

/** ช่องเหรียญ: ยืดเฉพาะช่วงกลาง หัวท้ายข้างละ 40 · ยึดขอบขวา (หน่วยผังเทียบแผง) ขยายไปทางซ้าย */
export const V97_WALLET = {
  shop: { id: "wallet-shop", base: 97, right: 875, y: 26 },
  bag: { id: "wallet-bag", base: 126, right: 522, y: 26 },
} as const;
export const V97_WALLET_CAP = 40;
/** ขอบ เหรียญ 26 และระยะห่างรวม (สเปก: ความกว้างตัวเลขจริงปัดขึ้น + 58) */
export const V97_WALLET_PAD = 58;
/** กว้างสุดของช่องเหรียญ (N18 ของ will · CSS max-width 380 ใน shop-d2.ts) · เกินนี้ตัวเลขถูกตัดด้วย … */
export const V97_WALLET_MAX = 380;

/**
 * ความกว้างช่องเหรียญ = มากสุดระหว่างขนาดเดิมกับ (ความกว้างตัวเลขจริงปัดขึ้น + 58) ไม่เกิน 380
 * (กติกาเดียวกับ N18: ขอบขวาตรึง โตไปทางซ้าย · ตัดเพดานที่นี่ด้วยเพื่อให้ขอบขวาไม่เลื่อนตอนถึงเพดาน)
 */
export function walletWidth(kind: keyof typeof V97_WALLET, textWidth: number): number {
  const w = Number.isFinite(textWidth) && textWidth > 0 ? Math.ceil(textWidth) + V97_WALLET_PAD : 0;
  return Math.min(V97_WALLET_MAX, Math.max(V97_WALLET[kind].base, w));
}

/**
 * พื้นช่องเหรียญ: ภาพเต็มยืดตามความกว้างเป็นชั้นล่าง แล้ววางหัวท้ายข้างละ 40 หน่วยขนาดจริงทับ (CSS ใน shop-d2.ts)
 * ไม่ใช้ border-image: ที่สเกล 4/3 รอยต่อระหว่างหัวกับช่วงกลางเห็นเป็นเส้นบาง ๆ สองเส้น
 * ช่วงกลางเป็นแถบตรงสม่ำเสมอ ยืดแล้วหน้าตาเหมือนยืดเฉพาะช่วงกลาง (ถึงราว 190 หน่วยหัวมนยังอยู่ใต้หัวที่ทับ)
 */
export function walletStyle(kind: keyof typeof V97_WALLET): { url: string; base: string; cap: string } {
  return { url: `url("${v97Art(V97_WALLET[kind].id)}")`, base: `${V97_WALLET[kind].base}px`, cap: `${V97_WALLET_CAP}px` };
}

/** ลูกศรกล่องรายละเอียด 24 × 12 วางที่ arrowX − 12 · ปลายชี้ (tip) ขอบบนของ pointer-up / ขอบล่างของ pointer-down */
export const V97_POINTER = { w: 24, h: 12, half: 12, overlap: 2 } as const;

/** ปุ่ม −/+ 29 × 27 เดิม ภาพ 14 × 14 อยู่กลางปุ่ม */
export const V97_STEP_ICON = 14;

/** แผงเงื่อนไขเลือกขายอัตโนมัติ (259 × 196) ย้ายจาก (300,146) ไป (320,146) ให้เห็นคำว่าขายและตะกร้า · ช่องเลือก 20 × 20 */
export const V97_AUTO_PANEL = { at: [320, 146], size: [259, 196], check: 20 } as const;

/** ทุกภาพ V97 (โหลดล่วงหน้าพร้อมหน้าต่าง) */
export function v97ArtUrls(): string[] {
  return (Object.keys(V97_SIZES) as V97Id[]).map(v97Art);
}

/**
 * (G7.115 แชมป์ 23 ธ.ค.) ภาพช่องว่าง 7 ช่องของหน้าตัวละคร (~60 KB) · โหลดพร้อมภาพหน้าต่างตั้งแต่เข้าเกม (bag-v88 preload)
 * ไม่รอเปิดครั้งแรก เดิมเปิดหน้าตัวละครครั้งแรกแล้วช่องเสื้อวาดครึ่งเดียว (ภาพ run3-1920 c1-lv1-character)
 */
export function v97EmptySlotUrls(): string[] {
  return (Object.keys(V97_SIZES) as V97Id[]).filter((id) => id.startsWith("empty-")).map(v97Art);
}

let v97Images: HTMLImageElement[] | undefined;

/**
 * โหลดภาพ V97 ทั้งชุดครั้งเดียวเมื่อหน้าต่างแรก (กระเป๋าหรือร้าน) เปิด · ไม่โหลดตอนเริ่มเกม
 * (ราว 880 KB รวม glade 700 KB ไม่ให้แย่งการเข้าเกมของเครื่องช้า) · ถือรูปไว้ให้โหลดจนจบ
 */
/** queue = (G9.80 ต่อ 5) โหลดล่วงหน้าตอนว่าง: ทยอยผ่านคิวของ board-picture · เปิดหน้าต่าง = ไม่ใส่ (ขอทันที) */
export function loadV97Art(queue = false): readonly HTMLImageElement[] {
  const urls = v97ArtUrls();
  v97Images ??= urls.map(() => {
    const i = new Image();
    i.decoding = "async";
    return i;
  });
  // (G9.80 ต่อ 4) รูปที่ถูกหยุดตอนจอเปลี่ยนแมพขึ้น (ไม่มี src) โหลดต่อ · รูปที่มี src แล้วไม่ขอซ้ำ
  v97Images.forEach((i, k) => {
    if (i.getAttribute("src")) return;
    if (queue) windowPicture(urls[k]!, i);
    else i.src = urls[k]!;
  });
  return v97Images;
}

/**
 * (G9.80 ต่อ 4 · หัวหน้าสั่ง) จอเปลี่ยนแมพขึ้น: รูปในชุดที่ยังโหลดไม่เสร็จหยุด (loadV97Art ครั้งถัดไปโหลดต่อ) · คืน true = มีรูปที่หยุด
 * วัดที่ 1.6 Mbps: ชุดนี้ (glade 699 KB) เริ่มตอนเมืองเปิดและยังโหลดใต้จอเข้าทุ่งจนวินาทีที่ 37.5
 * หน้าต่างที่เปิดอยู่ใช้ <img> ของตัวเอง (ไฟล์เดียวกันยังโหลดต่อให้หน้าต่างนั้น)
 */
export function pauseV97Art(): boolean {
  let paused = false;
  for (const i of v97Images ?? []) {
    if (i.complete) continue;
    i.removeAttribute("src");
    paused = true;
  }
  return paused;
}

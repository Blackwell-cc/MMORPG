import { forestIcons } from "./forest-icons.ts";
import { trainingOf } from "@upclass/shared/data/training.ts";
// ไอคอนไอเทม V93 ของ Codex (art/final/items-v93 · approved 13 ธ.ค. 2026) · ลูกทีม ค รอบ 12
// คัดด้วย tools/sync-visual-v93.mjs → public/art/v93/items/ (ไบต์ตรงต้นฉบับ ดู SOURCE.json)
// เลือกภาพด้วยรหัสไอเทมจริงเท่านั้น: เยลลี่มีภาพ · เหรียญใช้ภาพเหรียญเดิมของ HUD · รหัสอื่นได้ภาพสำรองกลาง ๆ (ไม่ใช่เยลลี่)
// ภาพอุปกรณ์ หมวก แหวน ยา ใน V93 ยังไม่ผูก: ไม่มีรหัสไอเทมในเกม (handoff ให้รอข้อมูลเกม)
// (V97 · 14 ธ.ค.) ไอเทมที่มีข้อมูลจริง (ITEM_TYPES) แต่ยังไม่มีภาพ = ป้าย unknown-48/64 ของ Codex · รหัสที่ไม่มีข้อมูลเลยยังเป็นวงกลมเส้นประ

import { EQUIPMENT_ITEM_IDS } from "@upclass/shared/data/equipment.ts";
import { ITEM, ITEM_TYPES } from "@upclass/shared/data/items.ts";
import { v97Art } from "./v97-art.ts";
import { youngleafArt } from "./youngleaf-icons.ts";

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
 * (ยา MP · ลูกทีม ข 14 ธ.ค.) เพิ่ม mp-s mp-m mp-l แบบเดียวกัน (ไบต์ตรง art/final/items-v93/png/mp-s.png mp-m.png mp-l.png · test/potion.test.ts)
 */
/** (อุปกรณ์ ขั้น B) ชื่อไฟล์ภาพใน art/final/items-v93/png ของรหัสอุปกรณ์ · weapon.traveler-sword → traveler-sword · G7.56 คงรหัสหมวกเดิมและใช้ผ้าคาดหัวใบโอ๊ก */
export function equipmentIconFile(itemTypeId: string): string {
  if (itemTypeId === ITEM.leatherCap) return "oak-headband";
  // (G7.105) Codex named the starter pieces after the Novice rig parts (novice-b-items/parts.json), not the item ids.
  if (itemTypeId === ITEM.starterSword) return "starterSword";
  if (itemTypeId === ITEM.starterShield) return "starterShield";
  return itemTypeId.slice(itemTypeId.indexOf(".") + 1);
}

/**
 * (G7.105) Equipment whose icon files have not arrived yet. They show the V97 unknown badge
 * (pickItemIcon fallback) instead of a broken image. Empty since 23 Dec 2026: the starter sword and
 * shield use Codex's approved rig parts as they are (see ICON_FIT).
 */
export const ICONS_PENDING: readonly string[] = [];

/**
 * (G7.105 แชมป์ 23 ธ.ค. 2026) Icons whose picture has no margin of its own: Codex's raw starter parts
 * novice-b-items/starterSword.png (374 × 325) and starterShield.png (322 × 419), cropped tight and not square.
 * The slot keeps their proportions (object-fit: contain) and draws the longer side at this share of the slot,
 * the share the training sword fills in its own icon (bron/training-sword.png, longer side 0.84), so they sit
 * at the size of the other weapons. Layout only: no picture is drawn or edited.
 */
export const ICON_FIT: Readonly<Record<string, number>> = { [ITEM.starterSword]: 0.84, [ITEM.starterShield]: 0.84 };

/** CSS padding (px) that shrinks this item's icon inside a size × size box (ICON_FIT) · 0 = fills the box as before */
export function iconFitPadding(itemTypeId: string | undefined, size: number): number {
  const fit = itemTypeId && Object.hasOwn(ICON_FIT, itemTypeId) ? ICON_FIT[itemTypeId]! : 1;
  return Math.round(size * (1 - fit) * 50) / 100;
}

export const EXTRA_ITEM_ICONS: Readonly<Record<string, string>> = {
  [ITEM.hpPotionS]: `${import.meta.env?.BASE_URL ?? "/"}art/v93-extra/hp-s.png`,
  [ITEM.hpPotionM]: `${import.meta.env?.BASE_URL ?? "/"}art/v93-extra/hp-m.png`,
  [ITEM.hpPotionL]: `${import.meta.env?.BASE_URL ?? "/"}art/v93-extra/hp-l.png`,
  [ITEM.mpPotionS]: `${import.meta.env?.BASE_URL ?? "/"}art/v93-extra/mp-s.png`,
  [ITEM.mpPotionM]: `${import.meta.env?.BASE_URL ?? "/"}art/v93-extra/mp-m.png`,
  [ITEM.mpPotionL]: `${import.meta.env?.BASE_URL ?? "/"}art/v93-extra/mp-l.png`,
  // ชุด 03 ใช้ PNG ที่รับแล้วในทางเดินใหม่เพื่อหลีกเลี่ยงแคช V93
  ...Object.fromEntries(
    EQUIPMENT_ITEM_IDS.filter(type => !Object.hasOwn(forestIcons, type) && !ICONS_PENDING.includes(type)).map((type) => {
      const folder = [ITEM.oakGuard, ITEM.sporeSage, ITEM.rangerLeaf, ITEM.oakQuiver].some(id=>id===type) ? "meadow-kit" : type === ITEM.noviceShirt || type === ITEM.novicePants || type === ITEM.starterSword || type === ITEM.starterShield ? "novice-b-items" : trainingOf(type) ? "bron" : type === ITEM.acornBow || type === ITEM.leafStaff || type === ITEM.puffcapBook ? "meadow-hands"

        : type === ITEM.leatherCap || type === ITEM.travelerOutfit || type === ITEM.travelerPants ? "outfit03" : "v93-extra";
      return [type, `${import.meta.env?.BASE_URL ?? "/"}art/${folder}/${equipmentIconFile(type)}.png`];
    }),
  ),
};

export type ItemIconPick = { kind: "art"; url: string } | { kind: "coin" } | { kind: "unknown"; url: string } | { kind: "fallback" };

/**
 * เลือกไอคอนตามรหัสไอเทมจริง · size = ขนาดที่จะวาด (หน่วยผัง/พิกเซล CSS)
 * วาดเล็กกว่า 56 ใช้ภาพ 48 (การ์ด ตะกร้า) · ตั้งแต่ 56 หรือช่องกระเป๋า (prefer 64) ใช้ภาพ 64
 * ไม่มีภาพ: มีข้อมูลไอเทมจริง (known) = ป้าย unknown ของ V97 · ไม่มีข้อมูล = วงกลมเส้นประ (ไม่ใช้ป้ายแทนช่องว่างหรือของที่มีภาพ)
 */
export function pickItemIcon(itemTypeId: string | undefined, size: number, prefer?: 48 | 64, known: (id: string) => boolean = (id) => id in ITEM_TYPES): ItemIconPick {
  if(itemTypeId && Object.hasOwn(forestIcons,itemTypeId))return {kind:"art",url:forestIcons[itemTypeId]!};
  if (itemTypeId === ITEM.coin) return { kind: "coin" };
  const art = itemTypeId ? ITEM_ART_FILES[itemTypeId] : undefined;
  if (!art) {
    // (อุปกรณ์/ยา) ภาพที่คัดมือไว้ก่อน · ไม่มีทั้งคู่: รหัสที่มีข้อมูลจริง = ป้าย unknown ของ V97 · ไม่มีข้อมูล = วงกลมเส้นประ
    const extra = itemTypeId && Object.hasOwn(EXTRA_ITEM_ICONS, itemTypeId) ? EXTRA_ITEM_ICONS[itemTypeId] : undefined;
    if (extra) return { kind: "art", url: extra };
    // (G6.23 ทดลองเล่น) ของดรอปทุ่งใบอ่อน 26 ภาพ PNG (art/ui/youngleaf-icons.ts)
    const leaf = youngleafArt(itemTypeId);
    if (leaf) return { kind: "art", url: leaf.url };
  }
  const big = prefer === 64 || (prefer !== 48 && size >= 56);
  if (!art) return itemTypeId && known(itemTypeId) ? { kind: "unknown", url: v97Art(big ? "unknown-64" : "unknown-48") } : { kind: "fallback" };
  return { kind: "art", url: ITEM_ART + (big ? art.ui64 : art.ui48) };
}

/**
 * (G6.23) ความสูงตัวภาพต่อขนาดไฟล์ของภาพใน v93-extra (ไฟล์ 256 × 256 เดียวกับภาพบนพื้นของ Codex)
 * วัดด้วย contentHeight ของ tools/sync-visual-youngleaf.mjs (test/youngleaf-icons.test.ts ตรวจซ้ำกับไฟล์จริง)
 */
export const EXTRA_ITEM_CONTENT: Readonly<Record<string, number>> = {
  "oak-guard": 0.927, "spore-sage": 0.854, "ranger-leaf": 0.729, "oakwing-quiver": 0.935,
  "novice-b-shirt":0.688,"novice-b-pants":0.824,
  // (G7.105) tight crops, measured like the rest; the ground never shows them (no loot table, no discarding)
  "starterSword": 1, "starterShield": 1,
  "acorn-bow": 0.797, "leaf-staff": 0.73, "puffcap-book": 0.777,
  "azure-wolf-outfit": 0.824, "azure-wolf-pants": 0.695, "azure-wolf-shield": 0.84, "azure-wolf-sword": 0.918,
  "oak-headband": 0.504, "hp-l": 0.883, "hp-m": 0.789, "hp-s": 0.664,
  "moon-alpha-outfit": 0.898, "moon-alpha-pants": 0.852, "moon-alpha-shield": 0.891, "moon-alpha-sword": 0.922,
  "mp-l": 0.883, "mp-m": 0.789, "mp-s": 0.664,
  "tracker-outfit": 0.766, "tracker-pants": 0.797, "tracker-shield": 0.797, "tracker-sword": 0.844,
  "training-bow": .867, "training-cap": .799,
  "training-pants": .838, "training-shirt": .846, "training-staff": .859, "training-sword": .84,
  "traveler-outfit": 0.789, "traveler-pants": 0.805, "traveler-shield": 0.711, "traveler-sword": 0.746,
};

/**
 * ภาพบนพื้นของรหัสนี้ (ไม่มี = ใช้ตัววาดเดิมของฉาก)
 * (G6.23) เพิ่มยาและอุปกรณ์ (v93-extra ภาพ 256 เดียวกับในกระเป๋า) และของดรอปทุ่งใบอ่อน · ก่อนหน้านี้ทุกอย่างนอกจากเยลลี่ตกพื้นเป็นภาพวุ้น
 */
export function itemWorldArt(itemTypeId: string): { url: string; content: number } | undefined {
  if(Object.hasOwn(forestIcons,itemTypeId))return {url:forestIcons[itemTypeId]!,content:.87};
  const art = ITEM_ART_FILES[itemTypeId];
  if (art) return { url: ITEM_ART + art.world, content: art.content };
  const extra = Object.hasOwn(EXTRA_ITEM_ICONS, itemTypeId) ? EXTRA_ITEM_ICONS[itemTypeId] : undefined;
  if (extra) {
    const file = extra.slice(extra.lastIndexOf("/") + 1, -".png".length);
    return { url: extra, content: EXTRA_ITEM_CONTENT[file] ?? 0.8 };
  }
  const leaf = youngleafArt(itemTypeId);
  return leaf ? { url: leaf.url, content: leaf.content } : undefined;
}

/** ทุกภาพ UI ของไอเทม (โหลดล่วงหน้าพร้อมหน้าต่าง) */
export function itemUiArtUrls(): string[] {
  return Object.values(ITEM_ART_FILES).flatMap((a) => [ITEM_ART + a.ui48, ITEM_ART + a.ui64]);
}

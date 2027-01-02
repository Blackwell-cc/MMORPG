import { boostOf } from "@upclass/shared/boosts.ts";
import { forestIcons } from "./forest-icons.ts";
import { accessoryArt } from "./accessory-icons.ts";
import { SOUL_GEAR_CONTENT } from "./soul-gear-content.ts";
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
  return itemTypeId === ITEM.leatherCap ? "oak-headband" : itemTypeId.slice(itemTypeId.indexOf(".") + 1);
}

/**
 * Equipment whose icon files have not arrived yet. G7.105 starter arms now use
 * 256px transparent exports of the approved Novice B weapon paintings.
 */
export const ICONS_PENDING: readonly string[] = [];

export const EXTRA_ITEM_ICONS: Readonly<Record<string, string>> = {
  [ITEM.hpPotionS]: `${import.meta.env?.BASE_URL ?? "/"}art/v93-extra/hp-s.png`,
  [ITEM.hpPotionM]: `${import.meta.env?.BASE_URL ?? "/"}art/v93-extra/hp-m.png`,
  [ITEM.hpPotionL]: `${import.meta.env?.BASE_URL ?? "/"}art/v93-extra/hp-l.png`,
  [ITEM.mpPotionS]: `${import.meta.env?.BASE_URL ?? "/"}art/v93-extra/mp-s.png`,
  [ITEM.mpPotionM]: `${import.meta.env?.BASE_URL ?? "/"}art/v93-extra/mp-m.png`,
  [ITEM.mpPotionL]: `${import.meta.env?.BASE_URL ?? "/"}art/v93-extra/mp-l.png`,
  [ITEM.skillResetTicket]: `${import.meta.env?.BASE_URL ?? "/"}art/v93-extra/skill-reset-card.png`,
  [ITEM.statResetCard]: `${import.meta.env?.BASE_URL ?? "/"}art/v93-extra/stat-reset-card.png`,
  // (G7.158) ใบติดตัวใช้ภาพเดียวกับใบที่ซื้อ
  [ITEM.skillResetTicketBound]: `${import.meta.env?.BASE_URL ?? "/"}art/v93-extra/skill-reset-card.png`,
  [ITEM.statResetCardBound]: `${import.meta.env?.BASE_URL ?? "/"}art/v93-extra/stat-reset-card.png`,
  [ITEM.renameCard]: `${import.meta.env?.BASE_URL ?? "/"}art/v93-extra/rename-card.png`, // (G1.41) ภาพที่เจ้าของรับแล้ว
  // (G7.175) ชั่วคราว: ไอคอนปุ่มแผนที่เดิม (ตัดช่องจาก v62/hud/icons.png ไม่ได้วาดใหม่) รอภาพจาก Codex coord/art-request-town-scroll-2027-01-01.md
  [ITEM.storageExpansion]: `${import.meta.env?.BASE_URL ?? "/"}art/capacity/storage-expansion.png`,
  [ITEM.bagExpansion]: `${import.meta.env?.BASE_URL ?? "/"}art/capacity/bag-expansion.png`,
  [ITEM.townScroll]: `${import.meta.env?.BASE_URL ?? "/"}art/town-scroll/map-button.png`,
  [ITEM.giftChest]: `${import.meta.env?.BASE_URL ?? "/"}art/daily-reward/chest.png`, // (G7.204) ภาพหีบของ Codex ที่ใช้ในรางวัลล็อกอิน
  [ITEM.dawnDrop]: `${import.meta.env?.BASE_URL ?? "/"}art/revive/dawn-drop.webp?v=316`,
  // ชุด 03 ใช้ PNG ที่รับแล้วในทางเดินใหม่เพื่อหลีกเลี่ยงแคช V93
  ...Object.fromEntries(
    EQUIPMENT_ITEM_IDS.filter(type => !Object.hasOwn(forestIcons, type) && !accessoryArt(type) && !ICONS_PENDING.includes(type) && !youngleafArt(type)).map((type) => {
      // (G7.214) Soul Binder: small files cut from the same sheets as the bag picture (tools/soul-gear-icons.mjs)
      const folder = type.startsWith("sb-gear-") ? "soul-gear" : [ITEM.oakGuard, ITEM.sporeSage, ITEM.rangerLeaf, ITEM.oakQuiver].some(id=>id===type) ? "meadow-kit" : type === ITEM.noviceShirt || type === ITEM.novicePants || type === ITEM.starterSword || type === ITEM.starterShield ? "novice-b-items" : trainingOf(type) ? "bron" : type === ITEM.acornBow || type === ITEM.leafStaff || type === ITEM.puffcapBook ? "meadow-hands"

        : type === ITEM.leatherCap || type === ITEM.travelerOutfit || type === ITEM.travelerPants ? "outfit03" : "v93-extra";
      return [type, `${import.meta.env?.BASE_URL ?? "/"}art/${folder}/${equipmentIconFile(type)}.png`];
    }),
  ),
};

export type ItemIconPick = { kind: "art"; url: string } | { kind: "coin" } | { kind: "unknown"; url: string } | { kind: "fallback" };

/** (G7.115) ช่องสวมของหน้าตัวละครวาดไอคอนขนาดนี้ (ui/bag-v88.ts itemIcon(..., 48, "v88-ico", 64)) */
export const WORN_ICON = { size: 48, prefer: 64 } as const;

/**
 * (G7.115 แชมป์ 23 ธ.ค.) ภาพไอคอนของที่สวมอยู่ (ไม่ซ้ำ) ตามที่ช่องสวมวาด · โหลดตั้งแต่เซิร์ฟเวอร์ส่งของที่สวมตอนเข้าเกม
 * เปิดหน้าตัวละครครั้งแรกจะไม่เห็นช่องอาวุธ โล่ว่างก่อนภาพมา · โหลดเฉพาะชิ้นที่สวม (Novice เริ่ม: ดาบ 41 KB + โล่ 77 KB)
 */
export function wornIconUrls(itemTypeIds: readonly string[]): string[] {
  const urls = itemTypeIds.map((id) => pickItemIcon(id, WORN_ICON.size, WORN_ICON.prefer)).flatMap((p) => (p.kind === "art" || p.kind === "unknown" ? [p.url] : []));
  return [...new Set(urls)];
}

/**
 * เลือกไอคอนตามรหัสไอเทมจริง · size = ขนาดที่จะวาด (หน่วยผัง/พิกเซล CSS)
 * วาดเล็กกว่า 56 ใช้ภาพ 48 (การ์ด ตะกร้า) · ตั้งแต่ 56 หรือช่องกระเป๋า (prefer 64) ใช้ภาพ 64
 * ไม่มีภาพ: มีข้อมูลไอเทมจริง (known) = ป้าย unknown ของ V97 · ไม่มีข้อมูล = วงกลมเส้นประ (ไม่ใช้ป้ายแทนช่องว่างหรือของที่มีภาพ)
 */
import { fashionItem, NEW_YEAR_ANTLERS, SOUL_CROWN } from "@upclass/shared/fashion.ts";

export function pickItemIcon(itemTypeId: string | undefined, size: number, prefer?: 48 | 64, known: (id: string) => boolean = (id) => id in ITEM_TYPES): ItemIconPick {
  if (itemTypeId===NEW_YEAR_ANTLERS) return {kind:"art",url:"/art/fashion/new-year-antlers.webp"};
  if (itemTypeId===SOUL_CROWN) return {kind:"art",url:"/art/fashion/soul-crown-icon.webp"};
  const fashion = fashionItem(itemTypeId);
  if (fashion) return pickItemIcon(fashion.icon, size, prefer, known);
  const boost = boostOf(itemTypeId);
  if(boost) return {kind:"art",url:"/art/boosts/"+boost.kind+".png?v=137"};
  const accessory = accessoryArt(itemTypeId);
  if (accessory) return { kind: "art", url: accessory.url };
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
  "dawn-drop": 0.578, // WebP 128 x 128 วัดจากไฟล์จริง
  "rename-card": 0.922, // (G1.41)
  "storage-expansion": 0.93, "bag-expansion": 0.82, // (G8.49) วัดจากไฟล์จริง
  "map-button": 0.746, // (G7.175) วัดจากไฟล์จริง
  "chest": 1, // (G7.204) วัดจากไฟล์จริง
  "skill-reset-card": 0.934, "stat-reset-card": 0.934, // (G7.155)
  "oak-guard": 0.927, "spore-sage": 0.854, "ranger-leaf": 0.729, "oakwing-quiver": 0.935,
  "novice-b-shirt":0.688,"novice-b-pants":0.824,
  "starter-sword":0.844,"starter-shield":0.844,
  "acorn-bow": 0.797, "leaf-staff": 0.73, "puffcap-book": 0.777,
  "azure-wolf-outfit": 0.824, "azure-wolf-pants": 0.695, "azure-wolf-shield": 0.84, "azure-wolf-sword": 0.918,
  "oak-headband": 0.504, "hp-l": 0.883, "hp-m": 0.789, "hp-s": 0.664,
  "moon-alpha-outfit": 0.898, "moon-alpha-pants": 0.852, "moon-alpha-shield": 0.891, "moon-alpha-sword": 0.922,
  "mp-l": 0.883, "mp-m": 0.789, "mp-s": 0.664,
  "tracker-outfit": 0.766, "tracker-pants": 0.797, "tracker-shield": 0.797, "tracker-sword": 0.844,
  "shade-dagger": 0.895, "shade-dagger-red": 0.922,
  "training-bow": .867, "training-cap": .799,
  "training-pants": .838, "training-shirt": .846, "training-staff": .859, "training-sword": .84,
  "traveler-outfit": 0.789, "traveler-pants": 0.805, "traveler-shield": 0.711, "traveler-sword": 0.746,
  ...SOUL_GEAR_CONTENT, // (G7.214)
};

/**
 * ภาพบนพื้นของรหัสนี้ (ไม่มี = ใช้ตัววาดเดิมของฉาก)
 * (G6.23) เพิ่มยาและอุปกรณ์ (v93-extra ภาพ 256 เดียวกับในกระเป๋า) และของดรอปทุ่งใบอ่อน · ก่อนหน้านี้ทุกอย่างนอกจากเยลลี่ตกพื้นเป็นภาพวุ้น
 */
export function itemWorldArt(itemTypeId: string): { url: string; content: number } | undefined {
  if (itemTypeId===NEW_YEAR_ANTLERS) return {url:"/art/fashion/new-year-antlers.webp",content:.8};
  if (itemTypeId===SOUL_CROWN) return {url:"/art/fashion/soul-crown-icon.webp",content:.87};
  const accessory = accessoryArt(itemTypeId);
  if (accessory) return accessory;
  if(Object.hasOwn(forestIcons,itemTypeId))return {url:forestIcons[itemTypeId]!,content:.87};
  const art = ITEM_ART_FILES[itemTypeId];
  if (art) return { url: ITEM_ART + art.world, content: art.content };
  const extra = Object.hasOwn(EXTRA_ITEM_ICONS, itemTypeId) ? EXTRA_ITEM_ICONS[itemTypeId] : undefined;
  if (extra) {
    const file = extra.slice(extra.lastIndexOf("/") + 1).replace(/\.\w+(\?.*)?$/, "");
    return { url: extra, content: EXTRA_ITEM_CONTENT[file] ?? 0.8 };
  }
  const leaf = youngleafArt(itemTypeId);
  return leaf ? { url: leaf.url, content: leaf.content } : undefined;
}

/** ทุกภาพ UI ของไอเทม (โหลดล่วงหน้าพร้อมหน้าต่าง) */
export function itemUiArtUrls(): string[] {
  return Object.values(ITEM_ART_FILES).flatMap((a) => [ITEM_ART + a.ui48, ITEM_ART + a.ui64]);
}

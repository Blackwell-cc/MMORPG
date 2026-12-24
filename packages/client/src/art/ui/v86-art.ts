// ชุดร้านค้า D2 (V86) ที่เจ้าของอนุมัติ 13 ธ.ค. 2026 · เจ้าของไฟล์: ลูกทีม ค (รอบ 11)
// ภาพคัดด้วย tools/sync-visual-v86.mjs ไว้ที่ public/art/v86/shop/ (Codex f1f614e/5721090 · art/final/shop-v86/)
// ตัวเลขทุกตัวคัดจาก manifest.json ของชุดตรงตัว (เทสต์ v86-art.test.ts อ่านไฟล์ที่คัดมาเทียบ) สเปก: coord/visual-handoff-v86.md
// หน่วย: ผังฐาน 1440 × 810 (จอ 1920 × 1080 = ×4/3) · ภาพ PNG 2 เท่า มีขอบโปร่ง 4 หน่วยรอบรูป
//   วางกล่องภาพทั้งไฟล์ที่ (x−4, y−4) ขนาด (กว้าง+8, สูง+8) · ขอบยืด (slice) เป็นพิกเซลต้นฉบับ เรียง ซ้าย บน ขวา ล่าง รวมขอบโปร่งแล้ว
import { itemUiArtUrls } from "./item-art.ts";
import { QUEST_ART } from "./v71-art.ts";

// import.meta.env มีเฉพาะตอนรันผ่าน Vite (เทสต์ node ไม่มี) ใช้ "/" แทน
export const SHOP_ART = `${import.meta.env?.BASE_URL ?? "/"}art/v86/shop/`;

/** ผังฐานของจอร้าน (หน่วย UI) และขนาดภาพอ้างอิง */
export const D2_CANVAS = { width: 1440, height: 810 } as const;
export const D2_REFERENCE = { width: 1920, height: 1080 } as const;

/** กล่องในผัง [x, y, กว้าง, สูง] (manifest.panels) */
export const D2_PANELS = {
  bag: [19, 57, 405, 692],
  shop: [447, 19, 975, 772],
  bagSlots: [47, 270, 349, 289.6666666666667],
  tabs: [481, 177, 525, 46],
  catalog: [481, 348, 525, 315],
  basket: [1047, 177, 342, 331],
  totals: [1047, 525, 342, 130],
  confirm: [1047, 698, 228, 47],
} as const satisfies Record<string, readonly [number, number, number, number]>;

/** สี (manifest.colors) */
export const D2_COLORS = {
  ink: "#3f2a19",
  grass: "#174232",
  grass2: "#2d6649",
  top: "#255548",
  bottom: "#123c34",
  line: "#c8a261",
  brown: "#60411f",
  thin: "#ae813f",
  sub: "#785638",
  paper: "#fff0cb",
  card: "#fffae8",
  glow: "#e8f0cc",
  mute: "#eee0bf",
  text: "#ffefbe",
  focus: "#215638",
} as const;

/** ตัวอักษร Prompt น้ำหนัก 500 / 600 และขนาดในหน่วยผัง (manifest.type) */
export const D2_TYPE = {
  font: "Prompt",
  regular: 500,
  emphasis: 600,
  title: 26,
  section: 20,
  tab: 18,
  item: 15,
  qty: 16,
  step: 13.5,
  primary: 19,
} as const;

/** ขอบยืดของภาพที่ใช้ซ้ำจาก v71 (manifest.board / manifest.confirm): ต้นฉบับ → ขนาดแสดง เรียง ซ้าย บน ขวา ล่าง */
export const D2_BOARD = { sourceInsets: [96, 120, 96, 116], targetInsets: [51, 88, 51, 36] } as const;
export const D2_CONFIRM = { sourceInsets: [30, 23, 30, 30], targetInsets: [19, 13, 19, 17] } as const;

export interface D2Sprite {
  file: string;
  cell: readonly [number, number];
  /** ขนาดในหน่วยผัง (ไม่รวมขอบโปร่ง 4 หน่วย) */
  size: readonly [number, number];
  /** ขอบยืด ซ้าย บน ขวา ล่าง (พิกเซลต้นฉบับ รวมขอบโปร่ง) */
  slice?: readonly [number, number, number, number];
}

/** ภาพของ D2 ที่เกมใช้ (manifest.sprites) · ชื่อเดียวกับใน manifest */
export const D2_SPRITES = {
  tab: { file: "tab.png", cell: [354, 108], size: [169, 46], slice: [30, 30, 30, 30] },
  "tab-active": { file: "tab-active.png", cell: [354, 108], size: [169, 46], slice: [30, 30, 30, 30] },
  "quantity-button": { file: "quantity-button.png", cell: [120, 70], size: [52, 27], slice: [28, 28, 28, 28] },
  "quantity-field": { file: "quantity-field.png", cell: [96, 72], size: [40, 28], slice: [26, 26, 26, 26] },
  search: { file: "search.png", cell: [702, 102], size: [343, 43], slice: [86, 28, 28, 28] },
  sort: { file: "sort.png", cell: [356, 100], size: [170, 42], slice: [28, 28, 94, 28] },
  "slot-empty": { file: "slot-empty.png", cell: [120, 120], size: [52, 52], slice: [28, 28, 28, 28] },
  "slot-item": { file: "slot-item.png", cell: [120, 120], size: [52, 52], slice: [28, 28, 28, 28] },
  "slot-selected": { file: "slot-selected.png", cell: [120, 120], size: [52, 52], slice: [28, 28, 28, 28] },
  "card-item": { file: "card-item.png", cell: [266, 214], size: [125, 99], slice: [30, 30, 30, 30] },
  "card-selected": { file: "card-selected.png", cell: [266, 214], size: [125, 99], slice: [30, 30, 30, 30] },
  "card-full": { file: "card-full.png", cell: [266, 214], size: [125, 99], slice: [30, 30, 30, 30] },
  "card-locked": { file: "card-locked.png", cell: [266, 214], size: [125, 99], slice: [30, 30, 30, 30] },
  "badge-locked": { file: "badge-locked.png", cell: [60, 60], size: [22, 22] },
  "badge-checked": { file: "badge-checked.png", cell: [60, 60], size: [22, 22] },
  cart: { file: "cart.png", cell: [700, 678], size: [342, 331], slice: [32, 32, 32, 32] },
  "cart-line": { file: "cart-line.png", cell: [672, 192], size: [328, 88], slice: [30, 30, 30, 30] },
  summary: { file: "summary.png", cell: [700, 276], size: [342, 130], slice: [34, 34, 34, 34] },
  move: { file: "move.png", cell: [72, 48], size: [28, 16] },
  merchant: { file: "merchant.png", cell: [164, 164], size: [74, 74] },
  "item-ore": { file: "item-ore.png", cell: [144, 144], size: [64, 64] },
} as const satisfies Record<string, D2Sprite>;

export type D2SpriteId = keyof typeof D2_SPRITES;

/** ขอบโปร่งรอบภาพ (หน่วยผัง) = anchor [8,8] พิกเซลต้นฉบับ ÷ 2 */
export const D2_MARGIN = 4;

export function d2Art(id: D2SpriteId): string {
  return SHOP_ART + D2_SPRITES[id].file;
}

/** border-image ของภาพ D2 (วางบนกล่องที่ขยายออกไปด้านละ 4 หน่วยแล้ว) · ไม่มีขอบยืด = ยืดทั้งภาพ */
export function d2BorderImage(id: D2SpriteId): string {
  const s: D2Sprite = D2_SPRITES[id];
  const [l, t, r, b] = s.slice ?? [0, 0, 0, 0];
  return `url("${d2Art(id)}") ${t} ${r} ${b} ${l} fill / ${t / 2}px ${r / 2}px ${b / 2}px ${l / 2}px stretch`;
}

/** border-image ของภาพที่ใช้ขอบยืดต้นฉบับกับขนาดแสดงต่างกัน (กระดาน v71 และปุ่มยืนยัน next.png) */
function insetImage(url: string, src: readonly number[], dst: readonly number[]): string {
  const [sl, st, sr, sb] = src;
  const [dl, dt, dr, db] = dst;
  return `url("${url}") ${st} ${sr} ${sb} ${sl} fill / ${dt}px ${dr}px ${db}px ${dl}px stretch`;
}

export const D2_BOARD_IMAGE = (): string => insetImage(`${QUEST_ART}quest-board.png`, D2_BOARD.sourceInsets, D2_BOARD.targetInsets);
/** (รอบ 12) กระดานเดียวกันแต่ขอบเล็กลงตามสัดส่วน · ใช้กับกล่องรายละเอียดไอเทมของกระเป๋า V88 */
export const d2BoardImageScaled = (scale: number): string =>
  insetImage(`${QUEST_ART}quest-board.png`, D2_BOARD.sourceInsets, D2_BOARD.targetInsets.map((v) => Math.round(v * scale * 10) / 10));
export const D2_CONFIRM_IMAGE = (file = "next.png"): string => insetImage(`${QUEST_ART}${file}`, D2_CONFIRM.sourceInsets, D2_CONFIRM.targetInsets);
/** (G5.82 เจ้าของเห็นเส้นกลางปุ่ม 25 ธ.ค.) ภาพเดียวกับ D2_CONFIRM_IMAGE แบบยืดเต็มปุ่ม ใช้รองใต้กรอบ 9 ส่วน (ui/shop-d2.ts setD2ConfirmArt) */
export const D2_CONFIRM_FILL = (file = "next.png"): string => `url("${QUEST_ART}${file}")`;
export const D2_CREST = `${QUEST_ART}guild-crest.png`;
export const D2_CLOSE = `${QUEST_ART}close.png`;

/**
 * ทุกภาพที่หน้าต่าง D2 ใช้ (ไม่ซ้ำ) · โหลดไว้ตั้งแต่เริ่มเกม เปิดหน้าต่างครั้งแรกจะได้ไม่เห็นตัวหนังสือลอยไม่มีกรอบ
 * (G9.80 ต่อ) ยกเว้นกรอบกระดาน quest-board.png: ผู้โหลดล่วงหน้ากรองด้วย laterPicture (board-picture.ts รอหลังจอเปิดและมีกรอบสำรอง)
 */
export function d2ArtUrls(): string[] {
  const urls = [
    ...Object.keys(D2_SPRITES).map((id) => d2Art(id as D2SpriteId)),
    ...itemUiArtUrls(),
    `${QUEST_ART}quest-board.png`,
    ...["next.png", "next-hover.png", "next-pressed.png"].map((f) => QUEST_ART + f),
    D2_CREST,
    D2_CLOSE,
  ];
  return [...new Set(urls)];
}

/** สเกลของผังบนจอขนาดนี้ (พอดีทั้งกว้างและสูง) และจุดวางมุมซ้ายบนให้อยู่กลางจอ */
export function d2Fit(width: number, height: number): { scale: number; x: number; y: number } {
  const scale = Math.max(0.1, Math.min(width / D2_CANVAS.width, height / D2_CANVAS.height));
  return { scale, x: Math.round((width - D2_CANVAS.width * scale) / 2), y: Math.round((height - D2_CANVAS.height * scale) / 2) };
}

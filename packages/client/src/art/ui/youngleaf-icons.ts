// ไอคอนดรอปทุ่งใบอ่อน (แชมป์ · G6.23 · 15 ธ.ค. 2026) · ทดลองเล่นตามที่เจ้าของขอ
// ภาพ 20 ชิ้น art/final/youngleaf-icons-v1 + ใบอ่อน เห็ดม่วง แหวนอำพัน จาก items-v93 (approved ทั้งคู่)
//   คัดด้วย tools/sync-visual-youngleaf.mjs → public/art/youngleaf/icons/<id>.png (ไบต์ตรง)
// ของ 3 ชิ้นที่ยังไม่มีภาพ (เศษกระดองหิน เปลือกลูกโอ๊ก เศษผ้าเก่า) ใช้ป้าย SVG ชั่วคราวของ Codex จากพรีวิว youngleaf-hunt
// จับคู่ด้วยชื่อไทยของไอเทมในข้อมูลกลาง (ITEM_TYPES[id].name = label ใน manifest) เหมือนพรีวิวของ Codex
//   รหัสไอเทมจริงมาจากทีม ข (claude/youngleaf-server) · ถ้าชื่อในเกมต่างจาก manifest ให้เพิ่มคู่ใน YOUNGLEAF_ICON_ALIASES

import { ITEM_TYPES, type ItemTypeDef } from "@upclass/shared/data/items.ts";
import { BADGES, ICONS } from "../world/codex/youngleaf/icons.mjs";

export const YOUNGLEAF_ICON_BASE = `${import.meta.env?.BASE_URL ?? "/"}art/youngleaf/icons/`;

export interface YoungleafArt {
  url: string;
  /** ความสูงตัวภาพต่อขนาดไฟล์ (วางบนพื้นให้สูงเท่าเยลลี่) */
  content: number;
  /** true = ป้ายชั่วคราว ยังไม่มีภาพจริง */
  temporary: boolean;
}

/** ป้ายของ Codex: ตัวภาพกินช่อง 64 ราว y 7–59 (วัดจากเส้นในไฟล์) */
const BADGE_CONTENT = 52 / 64;

/** รหัสไอเทมที่ชื่อในเกมไม่ตรง label ใน manifest → label (ว่างไว้ก่อน รอรหัสจากทีม ข) */
export const YOUNGLEAF_ICON_ALIASES: Readonly<Record<string, string>> = {};

const BY_LABEL: ReadonlyMap<string, YoungleafArt> = new Map<string, YoungleafArt>([
  ...ICONS.map((i) => [i.label, { url: YOUNGLEAF_ICON_BASE + i.file, content: i.content, temporary: false }] as const),
  ...BADGES.map((b) => [b.label, { url: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(b.svg)}`, content: BADGE_CONTENT, temporary: true }] as const),
]);

/** ชื่อไทยทั้ง 26 ชื่อที่มีภาพ (23 ภาพจริง + ป้ายชั่วคราว 3) */
export const YOUNGLEAF_ICON_LABELS: readonly string[] = [...BY_LABEL.keys()];

/** ภาพของรหัสไอเทมนี้ (ไม่มี = undefined) · types ส่งเข้ามาได้เพื่อเทสต์ */
export function youngleafArt(itemTypeId: string | undefined, types: Readonly<Record<string, ItemTypeDef>> = ITEM_TYPES): YoungleafArt | undefined {
  if (!itemTypeId) return undefined;
  const label = Object.hasOwn(YOUNGLEAF_ICON_ALIASES, itemTypeId) ? YOUNGLEAF_ICON_ALIASES[itemTypeId] : Object.hasOwn(types, itemTypeId) ? types[itemTypeId]?.name : undefined;
  return label ? BY_LABEL.get(label) : undefined;
}

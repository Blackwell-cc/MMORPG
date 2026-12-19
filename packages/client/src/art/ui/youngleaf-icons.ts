// ไอคอนดรอปทุ่งใบอ่อน (แชมป์ · G6.23 · 15 ธ.ค. 2026) · ทดลองเล่นตามที่เจ้าของขอ
// ภาพ 20 ชิ้นจาก youngleaf-icons-v1 อีก 3 จาก items-v93 และ 3 จาก meadow-materials (G7.70)
// คัดด้วย tools/sync-visual-youngleaf.mjs ลง public/art/youngleaf/icons/
// จับคู่ด้วยชื่อไทยของไอเทมในข้อมูลกลาง (ITEM_TYPES[id].name = label ใน manifest) เหมือนพรีวิวของ Codex
//   รหัสไอเทมจริงมาจากทีม ข (claude/youngleaf-server) · ถ้าชื่อในเกมต่างจาก manifest ให้เพิ่มคู่ใน YOUNGLEAF_ICON_ALIASES

import { ITEM_TYPES, type ItemTypeDef } from "@upclass/shared/data/items.ts";
import { ICONS } from "../world/codex/youngleaf/icons.mjs";

export const YOUNGLEAF_ICON_BASE = `${import.meta.env?.BASE_URL ?? "/"}art/youngleaf/icons/`;

export interface YoungleafArt {
  url: string;
  /** ความสูงตัวภาพต่อขนาดไฟล์ (วางบนพื้นให้สูงเท่าเยลลี่) */
  content: number;
}

/** รหัสไอเทมที่ชื่อในเกมไม่ตรง label ใน manifest → label (ว่างไว้ก่อน รอรหัสจากทีม ข) */
export const YOUNGLEAF_ICON_ALIASES: Readonly<Record<string, string>> = {};

const BY_LABEL: ReadonlyMap<string, YoungleafArt> = new Map(
  ICONS.map((i) => [i.label, { url: YOUNGLEAF_ICON_BASE + i.file, content: i.content }] as const),
);

/** ชื่อไทยทั้ง 26 ชื่อที่มีภาพ PNG */
export const YOUNGLEAF_ICON_LABELS: readonly string[] = [...BY_LABEL.keys()];

/** ภาพของรหัสไอเทมนี้ (ไม่มี = undefined) · types ส่งเข้ามาได้เพื่อเทสต์ */
export function youngleafArt(itemTypeId: string | undefined, types: Readonly<Record<string, ItemTypeDef>> = ITEM_TYPES): YoungleafArt | undefined {
  if (!itemTypeId) return undefined;
  const label = Object.hasOwn(YOUNGLEAF_ICON_ALIASES, itemTypeId) ? YOUNGLEAF_ICON_ALIASES[itemTypeId] : Object.hasOwn(types, itemTypeId) ? types[itemTypeId]?.name : undefined;
  return label ? BY_LABEL.get(label) : undefined;
}

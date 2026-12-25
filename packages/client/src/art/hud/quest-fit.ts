// (G10.67 แชมป์ 25 ธ.ค. 2026) กล่องเควสใต้มินิแมปต้องไม่ลงไปทับปุ่มเมนูล่างขวา
// ที่ว่างไม่พอ (HUD ขนาดใหญ่ จอเตี้ย หลายกล่อง) = กล่องล่าง ๆ ซ่อนข้อความยาว เหลือชื่อเควส ปุ่ม และแถวตัวเลข
// กล่องที่กำลังนำทางเก็บข้อความไว้จนสุดท้าย · ความสูงเป็นค่าสูงสุดตาม CSS (ข้อความยาวไม่เกินสองบรรทัด) ไม่ต้องวัดจากหน้าเว็บ
import { blockRects, hudLayout } from "./v34-layout.ts";

/** หน่วย HUD ก่อนย่อขยาย (เท่ากับ px ที่ขนาด HUD 85% บนจอ 1366×768) */
export const QUEST_FIT = {
  /** ชื่อ + ข้อความสองบรรทัด + แถวตัวเลข (.ahud-tracker padding 7/8 · ชื่อ 23 · ข้อความ 3 + 13px×1.3×2 · แถว 12px×1.35 · ช่องไฟ 2×2) */
  full: 96,
  /** ชื่อ + แถวตัวเลข (ซ่อนข้อความยาว) */
  short: 58,
  /** กล่องแบบเดิม (ภารกิจจาก S2C.quest: ชื่อ + เป้าหมาย) = min-height ของ .ahud-tracker */
  plain: 75,
  /** กล่องแบบเดิมเมื่อที่ไม่พอ: ไม่ยืดถึง min-height (.short) */
  plainShort: 60,
  /** ช่องไฟระหว่างกล่อง (.ahud-quests gap) */
  gap: 8,
  /** ช่องไฟใต้มินิแมป (.ahud-rail gap) */
  railGap: 13,
  /** เว้นเหนือปุ่มเมนูล่างขวา (px จอ) */
  menuGap: 8,
} as const;

export interface QuestFitBox {
  /** กล่องมีข้อความยาว (about) */
  about: boolean;
  /** กล่องนี้กำลังนำทาง */
  walking: boolean;
}

/** ที่ว่างใต้มินิแมปถึงปุ่มเมนู (หน่วย HUD) */
export function questRoom(width: number, height: number, percent: number): number {
  const L = hudLayout(width, height, percent);
  const b = blockRects(width, height, percent);
  return (b.menu.y - QUEST_FIT.menuGap - (b.minimap.y + b.minimap.h)) / L.css - QUEST_FIT.railGap;
}

/** ความสูงรวมของกล่องทั้งหมด (หน่วย HUD) · short[i] = กล่องนั้นซ่อนข้อความยาว */
export function questHeight(boxes: readonly QuestFitBox[], short: readonly boolean[]): number {
  let h = Math.max(0, boxes.length - 1) * QUEST_FIT.gap;
  boxes.forEach((b, i) => (h += b.about ? (short[i] ? QUEST_FIT.short : QUEST_FIT.full) : short[i] ? QUEST_FIT.plainShort : QUEST_FIT.plain));
  return h;
}

/** กล่องไหนต้องซ่อนข้อความยาว: ไล่จากกล่องล่างขึ้นบน ข้ามกล่องที่นำทางอยู่ไว้ท้ายสุด จนพอที่ */
export function questShort(boxes: readonly QuestFitBox[], room: number): boolean[] {
  const short = boxes.map(() => false);
  const order = [...boxes.keys()].reverse().sort((a, b) => Number(boxes[a]!.walking) - Number(boxes[b]!.walking));
  for (const i of order) {
    if (questHeight(boxes, short) <= room) break;
    short[i] = true;
  }
  return short;
}

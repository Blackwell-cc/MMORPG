// (G12.27 แชมป์ 27 ธ.ค. 2026) เจ้าของสั่ง: AUTO เลือกได้ว่า "ตีมอนให้หมดก่อน" แล้วค่อยเดินเก็บของ
// มอนเกิดใหม่ตลอด จึงต้องมีทางออก 2 ทาง ไม่งั้นไม่ได้เก็บเลย: ของใกล้หาย หรือของกองเยอะแล้ว = เก็บรวดเดียวจนหมดแถวนั้น

import { STEP_BACK_ID } from "./auto-step-back.ts";

export const LOOT_AFTER = {
  /** ยังมีมอนที่ AUTO ตีได้อยู่ใกล้กว่านี้ (พิกเซลโลก ราว 6 เมตร = ฝูงเดียวกัน) = ตีต่อ */
  near: 400,
  /** เดินไปเก็บไกลสุดเท่านี้ */
  reach: 700,
  /** มีชิ้นไหนเหลือเวลาบนพื้นน้อยกว่านี้ = ไปเก็บเลย (ของทั่วไปอยู่ 45 วินาที จึงตีต่อเนื่องได้ราว 30 วินาที) */
  hurryMs: 15_000,
  /** ของรอเก็บถึงเท่านี้ชิ้น = ไปเก็บเลย */
  many: 12,
} as const;

/** calm = ไม่มีมอนใกล้แล้ว เก็บสบาย ๆ (มอนเข้ามาใกล้ กลับไปตีก่อน) · must = ของใกล้หายหรือกองเยอะ เก็บจนหมดแม้มีมอนใกล้ */
export type LootPhase = "calm" | "must";

/**
 * จำว่ากำลังเดินเก็บอยู่ไหม หลังได้คำสั่งรอบนี้ · focus = ตัวที่ตีค้างอยู่ก่อนรอบนี้
 * เก็บแบบ must แล้วต้องตีปิดตัวที่ค้าง (หรือถอย หรือหยิบของใต้เท้า) = เก็บต่อหลังจากนั้น · อย่างอื่น = จบการเก็บรอบนี้
 */
export function keepPhase(before: LootPhase | undefined, order: { kind: string; id?: string; loot?: LootPhase; target?: { id: string } }, focus: string | undefined): LootPhase | undefined {
  if (order.loot) return order.loot;
  if (before !== "must") return order.kind === "pickup" ? before : undefined;
  if (order.kind === "pickup" || order.id === STEP_BACK_ID) return before;
  const foe = order.target?.id ?? order.id;
  return foe !== undefined && foe === focus ? before : undefined;
}

export function lootPhase(before: LootPhase | undefined, fight: boolean, drops: readonly { left?: number | undefined }[]): LootPhase | undefined {
  if (!drops.length) return undefined;
  if (before === "must") return "must";
  if (drops.length >= LOOT_AFTER.many || drops.some((d) => (d.left ?? Number.POSITIVE_INFINITY) <= LOOT_AFTER.hurryMs)) return "must";
  return fight ? undefined : "calm";
}

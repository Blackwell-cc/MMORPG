// (G15.51 แชมป์ ทีม C 28 ธ.ค. 2026) ความละเอียดของภาพโลก: จอคอมเท่าเดิม (ไม่เกิน 2 เท่า)
// จอสัมผัส: จำกัดจำนวนจุดรวมต่อเฟรมด้วย แท็บเล็ตจอละเอียดจึงไม่วาดเกินกำลังเครื่อง (มือถือทั่วไปยังได้ 2 เท่า)
import { touchMode } from "./touch-mode.ts";

/** จุดต่อเฟรมมากสุดบนจอสัมผัส (มือถือ 844×390 ที่ 2 เท่า = 1.3 ล้าน) */
export const TOUCH_PIXELS = 2_200_000;

export function renderScaleOf(width: number, height: number, dpr: number, touch: boolean): number {
  const base = Math.min(2, dpr || 1);
  if (!touch || width <= 0 || height <= 0) return base;
  return Math.min(base, Math.max(1, Math.sqrt(TOUCH_PIXELS / (width * height))));
}

export function renderScale(): number {
  const dpr = globalThis.devicePixelRatio || 1;
  return touchMode() ? renderScaleOf(window.innerWidth, window.innerHeight, dpr, true) : Math.min(2, dpr);
}

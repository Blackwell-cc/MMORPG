// (G6.110 แชมป์ 27 ธ.ค. 2026) ของบนพื้นใกล้หาย: ไอคอนจางสลับเข้ม ยิ่งใกล้หมดยิ่งถี่ · ไม่มีภาพใหม่
import { DROP_FADE_MS } from "@upclass/shared";

/** ความเข้มของไอคอน 0–1 · calm = ผู้เล่นตั้งลดการเคลื่อนไหว: จางนิ่ง ไม่กะพริบ */
export function dropFade(leftMs: number | undefined, calm = false): number {
  if (leftMs === undefined || leftMs >= DROP_FADE_MS) return 1;
  if (calm) return 0.55;
  const left = Math.max(0, leftMs);
  const period = left < 3_000 ? 350 : 800;
  return 0.35 + 0.65 * (0.5 + 0.5 * Math.cos(((DROP_FADE_MS - left) / period) * Math.PI * 2));
}

// (G16.50 แชมป์ ทีม G 22 ธ.ค. 2026) ป้ายชื่อ + หลอด HP/MP เหนือหัวผู้เล่นที่เลเวลอัป หลบ "LEVEL UP!" ของ Codex
// painters.js paintAscension (ไฟล์สร้างอัตโนมัติ ไม่แก้): ตัวอักษรอยู่ −120 หน่วยเดโมเหนือเท้า ระดับเดียวกับป้ายชื่อเรา (−170 ถึง −125)
// และป้ายชื่อวาดทีหลัง จึงทับตัวอักษรทุกครั้งที่เลเวลอัป · หัวหน้าเลือกทางที่ไม่แตะภาพ: ป้ายเราหลบช่วงสั้น ๆ
// เวลา (วินาทีหลังเซิร์ฟเวอร์ยืนยันเลเวลอัป = p.levelUpAt ใน world.ts):
//   ตัวอักษรขึ้นที่ LEVEL_AT − SKY_START = 0.14 · ชัดเต็มถึง 0.14 + 0.52 = 0.66 · จางหมดที่ 0.14 + 1.02 = 1.16
//   (painters.js: fade = 1 − smoothSky((u − .52) / .5) และเลิกวาดเมื่อ u ≥ 1.02)
// กติกา: ป้ายจางออกก่อนตัวอักษรขึ้น · ไม่วาดระหว่างตัวอักษรชัดเต็ม · กลับมาเท่าที่ตัวอักษรจางไป (ไม่ชัดทั้งคู่พร้อมกัน)
export const LEVEL_UP_LABEL_TIMING = { appearAt: 0.14, fadeFrom: 0.66, goneAt: 1.16 } as const;

/** smoothstep 0..1 แบบเดียวกับ smoothSky ใน painters.js */
function smooth(x: number): number {
  const c = Math.min(1, Math.max(0, x));
  return c * c * (3 - 2 * c);
}

/** ความทึบของป้ายชื่อ + หลอด (0–1) เมื่อเลเวลอัปไปแล้ว since วินาที · ไม่เคยเลเวลอัป (since = Infinity) หรือค่าแปลก = 1 */
export function levelUpPlateAlpha(since: number): number {
  const T = LEVEL_UP_LABEL_TIMING;
  if (!(since >= 0) || since >= T.goneAt) return 1;
  if (since < T.appearAt) return 1 - smooth(since / T.appearAt);
  return smooth((since - T.fadeFrom) / (T.goneAt - T.fadeFrom));
}

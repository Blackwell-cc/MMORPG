// กติกา EXP และเลเวล · เจ้าของไฟล์: ลูกทีม ก
// ตัวเลขอยู่ใน data/progression.ts (ค่าทดลอง)

import { MAX_LEVEL, expToNextLevel } from "../data/progression.ts";

export interface LevelResult {
  level: number;
  exp: number;
  expToNext: number;
  leveledUp: boolean;
  levelsGained: number;
}

/**
 * บวก EXP แล้วขึ้นเลเวลเมื่อครบ EXP ที่เกินยกไปเลเวลถัดไป ขึ้นหลายเลเวลในครั้งเดียวได้
 * ถึงเลเวลสูงสุดของวง 1 แล้ว EXP เป็น 0 และไม่ขึ้นต่อ (เปลี่ยนอาชีพยังไม่ทำ)
 */
export function applyExpGain(level: number, exp: number, gained: number): LevelResult {
  let lv = Math.max(1, Math.floor(level));
  let xp = Math.max(0, Math.floor(exp)) + Math.max(0, Math.floor(gained));
  const startLevel = lv;
  while (lv < MAX_LEVEL) {
    const need = expToNextLevel(lv);
    if (need <= 0 || xp < need) break;
    xp -= need;
    lv += 1;
  }
  if (lv >= MAX_LEVEL) {
    // Existing saved samples can be above a newly lowered cap. Stop gains while preserving their level.
    lv = Math.max(MAX_LEVEL,startLevel);
    xp = 0;
  }
  return { level: lv, exp: xp, expToNext: expToNextLevel(lv), leveledUp: lv > startLevel, levelsGained: lv - startLevel };
}

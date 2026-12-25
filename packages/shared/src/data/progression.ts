// ตารางเลเวล EXP และพลังตามเลเวล ของวง 1 · เจ้าของไฟล์: ลูกทีม ก
// ค่าทุกตัวเป็น **ค่าทดลอง** ยังไม่ผ่านการเล่นจริง ปรับได้จากผลเล่นของเจ้าของ
// อ้างอิงรูปทรงในเอกสาร 3.2: เลเวล 1–10 ใช้เวลาราว 2–5 นาทีต่อเลเวลเมื่อมีมอนหลายชนิด
// วง 1 มีสไลม์ชนิดเดียว จึงคาดว่า 10 นาทีแรกขึ้นได้ราวเลเวล 3–4

/** เลเวลสูงสุดของทั้งเกม ไม่ขึ้นกับแมพที่เปิด (21 ธ.ค. เจ้าของสั่ง: ทุกคนตันที่ 20) · ทดลอง */
export const MAX_LEVEL = 20;

/**
 * EXP ที่ต้องเก็บเพื่อขึ้นจากเลเวลนั้นไปเลเวลถัดไป · ทดลอง
 * ช่องที่ 0 คือเลเวล 1 → 2 ไปจนถึงเลเวล 9 → 10
 */
export const EXP_TO_NEXT: readonly number[] = [
  // (G4.27 เจ้าของอนุมัติ 23 ธ.ค. 2026) ถึง Lv 10 ใน 15–20 นาที · Lv 20 ราว 1 ชั่วโมงครึ่ง (เดิม Lv 20 ราว 20 นาที)
  // (G3.9 G3.10 G6.92 แชมป์ ทีม H 25 ธ.ค. หัวหน้าสั่ง) ฝูงมอน + ตีหมู่ทำให้ล่าเร็วขึ้นราว 2.2 เท่า (ล่าล้วนถึง Lv 10 ใน 6–7 นาที)
  // Lv 2–10 ใหญ่ขึ้นราว 3 เท่า รวม 13,010 (เดิม 4,240) · Lv 1→2 คง 60 ให้จบบทเรียนแล้วเป็น Lv 2 · Lv 9→10 2,700 ต่อกับ 2,800 ของ Lv 10→11 ไม่สะดุด
  // จำลองกับฝูงจริงของทีม G: ล่าล้วน 15–17 นาที · ทำเควสด้วย (คุยและเดินเควสตอนละ 125–160 วิ) 16–20 นาที · เดิม 60 130 210 300 430 560 700 850 1000
  60, 500, 800, 1100, 1450, 1800, 2150, 2450, 2700,
  2800, 3600, 4400, 5200, 6200, 7500, 10000, 12500, 15000, 18000,
];

/** (G4.27) มอนที่เลเวลต่ำกว่าผู้เล่นตั้งแต่ below ขึ้นไป ให้ EXP เหลือ pct เปอร์เซ็นต์ (เรียงจากห่างมากไปน้อย) */
export const LOW_MONSTER_EXP: readonly { below: number; pct: number }[] = [
  { below: 11, pct: 10 }, { below: 8, pct: 40 }, { below: 5, pct: 70 },
];
/** เปอร์เซ็นต์ EXP ที่ผู้เล่นเลเวลนี้ได้จากมอนเลเวลนั้น */
export function levelGapPct(playerLevel: number, monsterLevel: number): number {
  return LOW_MONSTER_EXP.find((row) => playerLevel - monsterLevel >= row.below)?.pct ?? 100;
}
/** EXP (หรือ Job EXP) ที่ได้หลังคิดระยะห่างเลเวล · ปัดลง แต่ไม่ต่ำกว่า 1 ถ้าเดิมมี */
export function expAfterLevelGap(exp: number, playerLevel: number, monsterLevel: number): number {
  return exp > 0 ? Math.max(1, Math.floor((exp * levelGapPct(playerLevel, monsterLevel)) / 100)) : 0;
}

/** EXP ที่ต้องใช้ขึ้นเลเวลถัดไป คืน 0 เมื่อถึงเลเวลสูงสุดแล้ว */
export function expToNextLevel(level: number): number {
  if (level >= MAX_LEVEL) return 0;
  return EXP_TO_NEXT[Math.max(0, Math.floor(level) - 1)] ?? 0;
}

/** HP สูงสุดของผู้เล่นตามเลเวล · ทดลอง */
export function playerMaxHp(level: number): number {
  return 100 + 12 * (Math.max(1, level) - 1);
}

/** ตัวคูณดาเมจของผู้เล่นตามเลเวล (ยังไม่มีสเตตัสและอาวุธในวง 1) · ทดลอง */
export function playerAttackMultiplier(level: number): number {
  return 1 + 0.06 * (Math.max(1, level) - 1);
}

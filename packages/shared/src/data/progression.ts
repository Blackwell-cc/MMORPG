import { AMBER_OPEN, MILL_OPEN, CAMP_OPEN, WEST_OPEN, HOLLOWWOOD_OPEN } from "./west-access.ts";
// ตารางเลเวล EXP และพลังตามเลเวล ของวง 1 · เจ้าของไฟล์: ลูกทีม ก
// ค่าทุกตัวเป็น **ค่าทดลอง** ยังไม่ผ่านการเล่นจริง ปรับได้จากผลเล่นของเจ้าของ
// อ้างอิงรูปทรงในเอกสาร 3.2: เลเวล 1–10 ใช้เวลาราว 2–5 นาทีต่อเลเวลเมื่อมีมอนหลายชนิด
// วง 1 มีสไลม์ชนิดเดียว จึงคาดว่า 10 นาทีแรกขึ้นได้ราวเลเวล 3–4

/** เลเวลสูงสุดในวง 1 (เปลี่ยนอาชีพที่เลเวล 10 ยังไม่ทำ) · ทดลอง */
export const MAX_LEVEL = AMBER_OPEN ? 42 : MILL_OPEN ? 37 : CAMP_OPEN ? 32 : WEST_OPEN ? 27 : HOLLOWWOOD_OPEN ? 17 : 10;

/**
 * EXP ที่ต้องเก็บเพื่อขึ้นจากเลเวลนั้นไปเลเวลถัดไป · ทดลอง
 * ช่องที่ 0 คือเลเวล 1 → 2 ไปจนถึงเลเวล 9 → 10
 */
export const EXP_TO_NEXT: readonly number[] = [60, 90, 130, 180, 240, 310, 390, 480, 580, ...(HOLLOWWOOD_OPEN ? [690,810,940,1080,1230,1390,1560] : []), ...(WEST_OPEN ? [1740,1930,2130,2340,2560,2800,3050,3310,3580,3860] : []), ...(CAMP_OPEN ? [4150,4450,4760,5080,5410] : []), ...(MILL_OPEN ? [5750,6100,6460,6830,7210] : []), ...(AMBER_OPEN ? [7600,8000,8410,8830,9260] : [])];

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

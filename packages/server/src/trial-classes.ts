// (G18.29 · แชมป์ ทีม H 19 ธ.ค. 2026) สวิตช์คลาสทดลอง Mage และ Archer บนเซิร์ฟเวอร์จริง (เจ้าของขอเลือกอาชีพบนเบต้า)
// ค่าเริ่มต้นปิด: เซิร์ฟเวอร์ไม่รับตัวเลือก mageTrial / archerTrial เหมือนก่อนมีสวิตช์ (เล่นได้แค่ Warrior)
// เปิดด้วย UPCLASS_TRIAL_CLASSES=1 ตอนเปิดเซิร์ฟเวอร์ · รับแค่ตัวเลือกอาชีพ ไม่ให้ของโหมดทดลอง (Job Lv สูงสุด เหรียญ ยา เซฟแยก)
// ตัวละครทดลองใช้รหัสตัวละครแยกเดิม ("mage:" / "archer:" + sha256 ของรหัสผู้เล่น) จึงไม่ปนกับ Warrior และไม่เปลี่ยนฐานข้อมูล
// โหมดทดลองในเครื่อง (UPCLASS_PLAYTEST) ยังรับตัวเลือกอาชีพเหมือนเดิมโดยไม่ต้องเปิดสวิตช์นี้
import { playtestOn } from "./playtest.ts";

let on = false;

/** สวิตช์เปิดอยู่ไหม (เฉพาะสวิตช์นี้ ไม่นับโหมดทดลอง) */
export function trialClassesOn(): boolean {
  return on;
}

/** ตั้งสวิตช์ · คืนค่าเดิม (ทดสอบใช้คืนสภาพ) */
export function setTrialClasses(value: boolean): boolean {
  const before = on;
  on = value;
  return before;
}

/** UPCLASS_TRIAL_CLASSES=1 (หรือ true) = เปิด · ค่าอื่นทั้งหมด = ปิด */
export function trialClassesFromEnv(env: NodeJS.ProcessEnv = process.env): boolean {
  const v = env.UPCLASS_TRIAL_CLASSES?.trim().toLowerCase();
  return v === "1" || v === "true";
}

/** ห้องรับตัวเลือก mageTrial / archerTrial ไหม: โหมดทดลองในเครื่อง หรือเปิดสวิตช์นี้ */
export function trialClassesAllowed(): boolean {
  return playtestOn() || on;
}

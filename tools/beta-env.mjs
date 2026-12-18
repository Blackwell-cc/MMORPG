// (G18.27 แชมป์ ทีม F 18 ธ.ค. 2026) อ่านค่าตั้งของคำสั่งเบต้า (npm run beta, beta:backup, beta:restore)
// ปกติ: .env ที่รากคลัง (ไม่มีก็ข้าม) · ตั้ง UPCLASS_ENV_FILE = ใช้ไฟล์นั้นแทน .env และไม่แตะ .env เลย
// เทสต์ชี้ไปไฟล์ว่างในโฟลเดอร์ชั่วคราว จึงไม่อ่านค่าตั้งของเบต้าที่เปิดเล่นจริงในเครื่องเดียวกัน
// ชี้ไฟล์ที่ไม่มี = หยุด (ตั้งใจเลือกไฟล์แล้วไม่เจอ ไม่ควรเงียบแล้วไปใช้ค่าอื่น)
// ค่าที่ตั้งในหน้าต่างคำสั่งมาก่อนค่าในไฟล์เสมอ (process.loadEnvFile ไม่ทับค่าที่มีอยู่)
import { existsSync } from "node:fs";
import { join, resolve } from "node:path";

/** โหลดไฟล์ค่าตั้ง · คืนชื่อที่ใช้แสดง หรือ undefined ถ้าไม่มี .env */
export function loadBetaEnv(root) {
  const chosen = process.env.UPCLASS_ENV_FILE?.trim();
  const file = chosen ? resolve(chosen) : join(root, ".env");
  if (!existsSync(file)) {
    if (!chosen) return undefined;
    console.error(`[beta] ไม่พบไฟล์ค่าตั้ง ${file} (UPCLASS_ENV_FILE)`);
    process.exit(1);
  }
  process.loadEnvFile(file);
  return chosen ? file : ".env";
}

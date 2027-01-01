// (G1.27 · แชมป์ ทีม G 22 ธ.ค. 2026) ทางออกจากเกมในหน้าตั้งค่า (แท็บเล่นเกม)
//   กลับหน้าเลือกตัวละคร: เบต้าเปิดคลาสทดลอง (trialClasses เหมือนเดิม) หรือเซิร์ฟเวอร์เปิดหน้าแท่นตัวละครของบัญชี (characterEntry)
//     ถ้าเปิดบัญชีแต่ไม่มีทั้งสองอย่าง หน้าเลือกจะส่งกลับเข้าเกมทันที จึงไม่แสดงปุ่มนี้
//   ออกจากระบบ: เข้าสู่ระบบด้วยบัญชีอยู่ (POST /account-api/logout ของเซิร์ฟเวอร์ที่มีอยู่แล้ว แล้วไปหน้าบัญชี)
//     หน้าบัญชีไม่มี next จึงพาไปหน้าเลือกตัวละครหลังเข้าสู่ระบบใหม่ (เหมือนปุ่มออกจากระบบบนหน้าแท่น) ไม่เด้งเข้าช่องตัวละครเดิมของบัญชีอื่น
// main.ts ใช้ฟังก์ชันเดียวกันตัดสินตอนกดจริง ปุ่มกับการทำงานจึงไม่ขัดกัน
import type { BetaInfo } from "@upclass/shared/beta.ts";
import type { AccountStatus } from "./account.ts";
import { PAGES } from "./pages.ts";

export interface GameExits {
  /** ปุ่ม "กลับหน้าเลือกตัวละคร" */
  select: boolean;
  /** ปุ่ม "ออกจากระบบ" */
  logout: boolean;
}

/** ปุ่มออกจากเกมที่ใช้ได้ จากผล GET /beta และ GET /account-api/status (ถามไม่ได้ = undefined) */
export function gameExits(info: Pick<BetaInfo, "trialClasses"> | undefined, account: AccountStatus | undefined): GameExits {
  return {
    select: info?.trialClasses === true || account?.characterEntry === true,
    logout: account?.enabled === true && account.authenticated === true,
  };
}

/** หน้าบัญชีหลังออกจากระบบจากในเกม: เก็บพอร์ตเซิร์ฟเวอร์ไว้ ไม่ใส่ next (หน้าบัญชีพาไปหน้าเลือกตัวละครของพอร์ตนั้นเอง) */
export function logoutHref(search: string): string {
  const port = new URLSearchParams(search).get("port");
  return PAGES.signIn + (port ? "?port=" + encodeURIComponent(port) : "");
}

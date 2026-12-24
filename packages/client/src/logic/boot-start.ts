// (G18.67 · แชมป์ ทีม G 24 ธ.ค. 2026) หน้าเกม (index.html) เริ่มโหลดสคริปต์เกมก่อนตรวจบัญชีเฉพาะผู้เล่นที่น่าจะอยู่หน้านี้ต่อ
// ลิงก์แรกของผู้เล่นใหม่ (ไปหน้าเข้าสู่ระบบ) และผู้เล่นที่มีบัญชีแต่เปิดลิงก์หลัก (ไปหน้าเลือกตัวละคร) ไม่ใช้สคริปต์นี้:
// ถ้าเริ่มโหลดไว้ สคริปต์ ~1.1 MB (บีบอัด) ถูกทิ้งกลางทางและแย่งเน็ตของหน้าถัดไป
// ที่เหลือ (มาจากหน้าเลือกตัวละคร เลือกอาชีพมาแล้ว ครั้งก่อนหน้านี้ให้อยู่ต่อ) เริ่มทันทีเหมือนเดิม ไม่ช้ากว่าเดิม
import { hasClassChoice } from "./class-pick.ts";

/** "1" = ครั้งก่อนเบราว์เซอร์นี้ผ่านการตรวจแล้วอยู่หน้าเกมต่อ · "0" = ถูกส่งไปหน้าอื่น */
export const STAY_KEY = "upclass.boot.stays";
const ENTRY_SLOTS = ["main", "extra", "third"];

/** เริ่มโหลดสคริปต์เกมทันที (ก่อนตรวจบัญชี) ไหม · remembered = ค่า STAY_KEY ที่เก็บไว้ */
export function startGameEarly(search: string, remembered: string | null, dev: boolean): boolean {
  const params = new URLSearchParams(search);
  if (dev && params.get("fake") === "1") return true;
  // มาจากหน้าเลือกตัวละคร: กติกาเดียวกับ goPickClass ใน main.ts (อยู่หน้าเกมต่อ)
  if (params.get("entry") === "1" && ENTRY_SLOTS.includes(params.get("slot") ?? "")) return true;
  if (hasClassChoice(search)) return true;
  return remembered === "1";
}

export function readStay(storage: Pick<Storage, "getItem"> | undefined = globalThis.localStorage): string | null {
  try {
    return storage?.getItem(STAY_KEY) ?? null;
  } catch {
    return null;
  }
}

export function rememberStay(stays: boolean, storage: Pick<Storage, "setItem"> | undefined = globalThis.localStorage): void {
  try {
    storage?.setItem(STAY_KEY, stays ? "1" : "0");
  } catch {
    // เก็บไม่ได้ (โหมดส่วนตัว): ครั้งหน้าเริ่มหลังตรวจเหมือนผู้เล่นใหม่
  }
}

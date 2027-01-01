// (G18.29 · แชมป์ ทีม H 19 ธ.ค. 2026) เลือก Warrior Mage Archer (ทดลอง) บนเบต้าออนไลน์
// เซิร์ฟเวอร์เปิด UPCLASS_TRIAL_CLASSES (GET /beta บอก trialClasses: true):
//   ลิงก์เบต้าที่ยังไม่ระบุอาชีพ (/ หรือ /?slot=2) ไปหน้าเลือก /characters.html ก่อน
//   หน้าเลือกส่งกลับหน้าเกมพร้อมอาชีพ: ?play=warrior · ?mage=1 · ?archer=1 (connection.ts แปลงเป็นตัวเลือกตอนเข้าห้อง)
//   หน้าใส่รหัสเชิญอยู่ในหน้าเกมเอง (ไม่เปลี่ยนหน้า) อาชีพในลิงก์จึงอยู่ครบหลังใส่รหัส
// เซิร์ฟเวอร์ปิดสวิตช์ หรือถามไม่ได้ = เข้าเกมเป็น Warrior เหมือนเบต้าเดิม (หน้าเลือกพากลับหน้าเกม)
import type { BetaInfo } from "@upclass/shared/beta.ts";
import { PAGES } from "./pages.ts";

export type TrialJob = "warrior" | "mage" | "archer" | "assassin" | "cleric";

/** ค่าในลิงก์ที่บอกว่าเลือกอาชีพแล้ว */
export const CLASS_PARAMS = ["play", "mage", "archer", "assassin", "cleric"] as const;
export const PICKER_PATH = PAGES.characters;
/** ช่องตัวละครสำรองของหน้าเลือก (อาชีพละ 1 ช่อง · player-slot.ts เติม mage. / archer. ให้เอง) */
export const PICKER_EXTRA_SLOT = "picker-extra";

/** An explicit server port, including the G1 account fixture, already names a running server. */
export function pickerUsesSharedServer(search: string, production: boolean, configured = false): boolean {
  const port = Number(new URLSearchParams(search).get("port"));
  return production || configured || (Number.isInteger(port) && port > 0 && port < 65536);
}

/** ลิงก์นี้เลือกอาชีพแล้วไหม */
export function hasClassChoice(search: string): boolean {
  const params = new URLSearchParams(search);
  return CLASS_PARAMS.some((k) => params.has(k));
}

/** หน้าเกมควรพาไปหน้าเลือกไหม: เซิร์ฟเวอร์เปิดคลาสทดลอง และลิงก์ยังไม่ระบุอาชีพ */
export function needsClassPick(search: string, info: Pick<BetaInfo, "trialClasses"> | undefined): boolean {
  return info?.trialClasses === true && !hasClassChoice(search);
}

/** ที่อยู่หน้าเลือก (ส่งค่าอื่นในลิงก์ต่อ เช่น ?slot=2) */
export function pickerHref(search: string): string {
  const params = new URLSearchParams(search);
  for (const k of CLASS_PARAMS) params.delete(k);
  const q = params.toString();
  return PICKER_PATH + (q ? "?" + q : "");
}

/**
 * ที่อยู่หน้าเกมของอาชีพที่เลือก · job ไม่มี = Warrior แบบเบต้าเดิม (ไม่ใส่ ?play) ใช้ตอนเซิร์ฟเวอร์ปิดสวิตช์
 * ค่าอื่นในลิงก์ส่งต่อ (ยกเว้นอาชีพเดิม) · extra = ช่องสำรองของหน้าเลือก
 */
export function classGameHref(search: string, job?: TrialJob, extra = false): string {
  const params = new URLSearchParams(search);
  for (const k of CLASS_PARAMS) params.delete(k);
  if (job === "mage") params.set("mage", "1");
  else if (job === "archer") params.set("archer", "1");
  else if (job === "assassin") params.set("assassin", "1");
  else if (job === "cleric") params.set("cleric", "1");
  else if (job === "warrior") params.set("play", "warrior");
  if (extra) params.set("slot", PICKER_EXTRA_SLOT);
  const q = params.toString();
  return "/" + (q ? "?" + q : "");
}

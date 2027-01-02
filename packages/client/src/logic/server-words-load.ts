// (G15.81) ตารางแปลข้อความของเซิร์ฟเวอร์ทั้งหมด โหลดก่อนเข้าเกม · แยกไฟล์จาก server-words.ts เพราะหน้าเข้าสู่ระบบใช้ไฟล์นั้น
// และทุกไฟล์ที่หน้าเข้าสู่ระบบอ้างถึงเปิดให้คนนอกได้ (server/src/beta/file-gate.ts)
import { LANGUAGE } from "./language.ts";
import { useServerWords } from "./server-words.ts";

/** หน้าไทยไม่ต้องรออะไร · โหลดไม่ได้ = เล่นต่อด้วยข้อความไทย */
export function loadServerWords(): Promise<void> {
  if (LANGUAGE !== "en") return Promise.resolve();
  return import("./server-words-data.ts").then((m) => useServerWords(m.default), () => {});
}

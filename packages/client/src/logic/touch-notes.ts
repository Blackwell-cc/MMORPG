// (G15.56 แชมป์ ทีม C 29 ธ.ค. 2026 · เจ้าของสั่ง) ข้อความแจ้งบนมือถือ: เรื่องที่กล่องเควสบนจอบอกอยู่แล้วไม่ขึ้นซ้ำ

import { nameRuns } from "./quest-box.ts";

const KEEP_PLACE = /(เจ้าหน้าที่กิลด์|หน้ากิลด์|กิลด์|เยลลี่สไลม์|เยลลี่)/;

/** แถวแคบของมือถือ: ชื่อที่ nameRuns กันไว้ และคำที่เบราว์เซอร์ตัดกลาง (กิ|ลด์ เยล|ลี่) (ต่อกันแล้วได้ข้อความเดิมทุกตัวอักษร) */
export function phoneRuns(text: string): { text: string; keep: boolean }[] {
  return nameRuns(text).flatMap((r) => (r.keep ? [r] : r.text.split(KEEP_PLACE).map((s, i) => ({ text: s, keep: i % 2 === 1 })))).filter((r) => r.text !== "");
}

const tight = (s: string): string => s.replace(/\s+/g, "");

/** "✓ เก็บเยลลี่สไลม์ 1 / 3 ชิ้น" กับกล่องที่มีชื่อขั้นและ 1/3 เดียวกัน = ซ้ำ · ขั้นที่เพิ่งครบ กล่องเปลี่ยนไปขั้นถัดไปแล้ว = ไม่ซ้ำ */
export function questSays(box: string, note: string): boolean {
  const m = /^✓\s*(.+?)\s*(\d+)\s*\/\s*(\d+)/.exec(note);
  if (!m) return false;
  const said = tight(box);
  return said.includes(tight(m[1]!)) && new RegExp(`(^|\\D)${m[2]}/${m[3]}(\\D|$)`).test(said);
}

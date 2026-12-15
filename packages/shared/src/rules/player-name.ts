// กติกาชื่อตัวละคร (G1.2 ตั้งชื่อตอนเข้าเกมครั้งแรก · แชมป์ 16 ธันวาคม 2026)
// ใช้ร่วมกันทั้งเซิร์ฟเวอร์ (ตัดสินจริง) และหน้าตั้งชื่อของทีมหน้าจอ (ตัวนับ "5 / 16" ปุ่ม และป้ายเหนือหัวตัวอย่าง)
// เปลี่ยนวิธีนับหรือเพดาน (เช่น นับตามตัวที่เห็นบนจอแทนจุดรหัส) ให้แก้ที่ไฟล์นี้ที่เดียว ทั้งสองฝั่งจะตรงกันเสมอ
// สัญญาข้อความ: โน้ต playtest-contract "Team B · G1.2 naming" และ "Team C · G1.2 screen"

/** ความยาวสูงสุด นับเป็นจุดรหัส Unicode หลังจัดรูป (สระและวรรณยุกต์ไทยนับตัวละ 1) · เท่ากับ NAME_MAX ของตัวตรวจตอนเข้าห้อง */
export const PLAYER_NAME_MAX = 16;

/** ปัญหาที่ตรวจได้จากข้อความล้วน (ชื่อซ้ำกับคนอื่นต้องให้เซิร์ฟเวอร์ตรวจ) */
export type PlayerNameProblem = "empty" | "too-long" | "bad-chars";

/** จัดรูปชื่อ: NFC · ตัดช่องว่างหัวท้าย · ช่องว่างติดกันข้างในเหลือ 1 ช่อง (ช่องว่างทุกชนิดนับเป็นช่องว่าง) */
export function normalizePlayerName(raw: string): string {
  return raw.normalize("NFC").replace(/\s+/gu, " ").trim();
}

/** ความยาวที่ใช้กับเพดาน: จุดรหัสหลังจัดรูป */
export function playerNameLength(raw: string): number {
  return [...normalizePlayerName(raw)].length;
}

/** ตัวอักษรที่ยอมให้มีในชื่อ: ตัวอักษรทุกภาษา (รวมสระ/วรรณยุกต์ไทย) ตัวเลข ช่องว่าง และ - _ . */
const ALLOWED = /^[\p{L}\p{M}\p{N} ._-]+$/u;
/** ต้องมีตัวอักษรหรือตัวเลขอย่างน้อย 1 ตัว (ไม่ใช่จุดหรือขีดล้วน) */
const HAS_LETTER = /[\p{L}\p{N}]/u;

/** ปัญหาแรกที่เจอ (ว่าง → ตัวอักษรต้องห้าม → ยาวเกิน) · ไม่มีปัญหา = undefined */
export function playerNameProblem(raw: string): PlayerNameProblem | undefined {
  const name = normalizePlayerName(raw);
  if (name === "") return "empty";
  if (!ALLOWED.test(name) || !HAS_LETTER.test(name)) return "bad-chars";
  if ([...name].length > PLAYER_NAME_MAX) return "too-long";
  return undefined;
}

/** กุญแจตรวจชื่อซ้ำ: ชื่อที่จัดรูปแล้ว ตัวพิมพ์เล็ก ("Aster" กับ " aster " ซ้ำกัน) · ใช้เฉพาะชื่อที่ผ่าน playerNameProblem แล้ว */
export function playerNameKey(raw: string): string {
  return normalizePlayerName(raw).toLowerCase();
}

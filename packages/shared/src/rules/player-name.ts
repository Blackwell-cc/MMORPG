// กติกาชื่อตัวละคร (G1.2 ตั้งชื่อตอนเข้าเกมครั้งแรก · แชมป์ 16 ธันวาคม 2026)
// ใช้ร่วมกันทั้งเซิร์ฟเวอร์ (ตัดสินจริง) และหน้าตั้งชื่อของทีมหน้าจอ (ตัวนับ "5 / 16" ปุ่ม และป้ายเหนือหัวตัวอย่าง)
// เปลี่ยนวิธีนับหรือเพดานให้แก้ที่ไฟล์นี้ที่เดียว ทั้งสองฝั่งจะตรงกันเสมอ
// (หัวหน้าตัดสิน 16 ธ.ค.) นับตัวที่เห็นบนจอ: สระบน สระล่าง และวรรณยุกต์ไทยไม่นับ · เพดาน 16 ตัวที่เห็น และไม่เกิน 32 จุดรหัส (จำกัดขนาดที่บันทึก)
// สัญญาข้อความ: โน้ต playtest-contract "Team B · G1.2 naming" และ "Team C · G1.2 screen"

/** ความยาวสูงสุด นับตัวที่เห็นบนจอ (playerNameLength) · ตัวนับบนหน้าจอใช้ค่านี้ ("5 / 16") */
export const PLAYER_NAME_MAX = 16;
/** เพดานจุดรหัสหลังจัดรูป (playerNameCodePoints) กันชื่อที่ใส่เครื่องหมายซ้อนมากเกิน · เกิน = too-long เหมือนกัน */
export const PLAYER_NAME_MAX_CODE_POINTS = 32;

/** สระบน สระล่าง และวรรณยุกต์ไทยที่ซ้อนบนตัวอื่น ไม่นับเป็นตัวที่เห็น: U+0E31 · U+0E34–U+0E3A · U+0E47–U+0E4E */
const THAI_COMBINING = /[ัิ-ฺ็-๎]/u;

/** ปัญหาที่ตรวจได้จากข้อความล้วน (ชื่อซ้ำกับคนอื่นต้องให้เซิร์ฟเวอร์ตรวจ) */
export type PlayerNameProblem = "empty" | "too-long" | "bad-chars";

/** จัดรูปชื่อ: NFC · ตัดช่องว่างหัวท้าย · ช่องว่างติดกันข้างในเหลือ 1 ช่อง (ช่องว่างทุกชนิดนับเป็นช่องว่าง) */
export function normalizePlayerName(raw: string): string {
  return raw.normalize("NFC").replace(/\s+/gu, " ").trim();
}

/** ความยาวที่ผู้เล่นเห็น (ใช้กับ PLAYER_NAME_MAX): จุดรหัสหลังจัดรูป ไม่นับเครื่องหมายไทยที่ซ้อน · "ผู้กล้า" = 4 */
export function playerNameLength(raw: string): number {
  return [...normalizePlayerName(raw)].filter((ch) => !THAI_COMBINING.test(ch)).length;
}

/** จำนวนจุดรหัสหลังจัดรูป (ใช้กับ PLAYER_NAME_MAX_CODE_POINTS) · "ผู้กล้า" = 7 */
export function playerNameCodePoints(raw: string): number {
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
  if (playerNameLength(name) > PLAYER_NAME_MAX || playerNameCodePoints(name) > PLAYER_NAME_MAX_CODE_POINTS) return "too-long";
  return undefined;
}

/** กุญแจตรวจชื่อซ้ำ: ชื่อที่จัดรูปแล้ว ตัวพิมพ์เล็ก ("Aster" กับ " aster " ซ้ำกัน) · ใช้เฉพาะชื่อที่ผ่าน playerNameProblem แล้ว */
export function playerNameKey(raw: string): string {
  return normalizePlayerName(raw).toLowerCase();
}

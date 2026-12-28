// กติกาชื่อตัวละคร (G1.2 ตั้งชื่อตอนเข้าเกมครั้งแรก · แชมป์ 16 ธันวาคม 2026)
// ใช้ร่วมกันทั้งเซิร์ฟเวอร์ (ตัดสินจริง) และหน้าตั้งชื่อของทีมหน้าจอ (ตัวนับ "5 / 16" ปุ่ม และป้ายเหนือหัวตัวอย่าง)
// เปลี่ยนวิธีนับหรือเพดานให้แก้ที่ไฟล์นี้ที่เดียว ทั้งสองฝั่งจะตรงกันเสมอ
// (หัวหน้าตัดสิน 16 ธ.ค.) นับตัวที่เห็นบนจอ: สระบน สระล่าง และวรรณยุกต์ไทยไม่นับ · เพดาน 16 ตัวที่เห็น และไม่เกิน 32 จุดรหัส (จำกัดขนาดที่บันทึก)
// สัญญาข้อความ: โน้ต playtest-contract "Team B · G1.2 naming" และ "Team C · G1.2 screen"
// (G1.36 แชมป์ 28 ธ.ค. 2026) ชื่อใหม่: ห้ามตัวที่มองไม่เห็นและวรรณยุกต์ซ้อนผิดแบบไทย (bad-chars) · ห้ามชื่อทีมงานและชื่อ NPC (taken)
//   ใช้เหตุเดิมเพื่อให้หน้าเกมทุกรุ่นมีข้อความไทย · ตัวละครเดิมไม่ถูกตรวจซ้ำ ชื่อเดิมใช้ต่อได้
import { SERVICE_NPC_NAMES, STORY_NPC_NAMES, npcLabel, storyNpcLabel, type ServiceNpcId, type StoryNpcId } from "../data/npc-names.ts";

/** ความยาวสูงสุด นับตัวที่เห็นบนจอ (playerNameLength) · ตัวนับบนหน้าจอใช้ค่านี้ ("5 / 16") */
export const PLAYER_NAME_MAX = 16;
/** เพดานจุดรหัสหลังจัดรูป (playerNameCodePoints) กันชื่อที่ใส่เครื่องหมายซ้อนมากเกิน · เกิน = too-long เหมือนกัน */
export const PLAYER_NAME_MAX_CODE_POINTS = 32;

/** สระบน สระล่าง และวรรณยุกต์ไทยที่ซ้อนบนตัวอื่น ไม่นับเป็นตัวที่เห็น: U+0E31 · U+0E34–U+0E3A · U+0E47–U+0E4E */
const THAI_COMBINING = /[ัิ-ฺ็-๎]/u;

/** ปัญหาที่ตรวจได้จากข้อความล้วน · taken = ชื่อสงวน (ชื่อซ้ำกับคนอื่นต้องให้เซิร์ฟเวอร์ตรวจ) */
export type PlayerNameProblem = "empty" | "too-long" | "bad-chars" | "taken";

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

/** ตัวที่มองไม่เห็น (เช่น U+3164) วงล้อม เครื่องหมายไม่มีตัวรับ เครื่องหมายซ้อนกอง และเครื่องหมายของอักษรอื่นบนตัวไทย/ละติน */
const BAD_MARKS =
  /[\p{DI}\p{Me}]|[\u0E48-\u0E4B]\u0E33[\u0E48-\u0E4B]|^\p{M}|[\p{N} ._-]\p{M}|[\u0300-\u036F\u1AB0-\u1AFF\u1DC0-\u1DFF\u20D0-\u20FF\uFE20-\uFE2F]{2}|\p{M}{5}|[\p{Script=Latin}\p{Script=Cyrillic}\p{Script=Greek}](?![\u0300-\u036F])\p{M}|\p{Script=Thai}(?![\u0E31\u0E34-\u0E3A\u0E47-\u0E4E])\p{M}/u;
/** ตัวก่อนหน้า + เครื่องหมายไทยที่ติดกัน */
const THAI_MARK_RUNS = /([^\u0E31\u0E34-\u0E3A\u0E47-\u0E4E]?)([\u0E31\u0E34-\u0E3A\u0E47-\u0E4E]+)/gu;
/** ไทยซ้อนได้: สระ 1 + วรรณยุกต์ 1 · ไม้ไต่คู้ · (อิ อุ) + การันต์ · พินทุ · ยามักการ · นิคหิต + วรรณยุกต์ 1 */
const THAI_STACK = /^(?:[\u0E31\u0E34-\u0E39]?[\u0E48-\u0E4B]?|\u0E47|[\u0E34\u0E38]?\u0E4C|\u0E3A|\u0E4E|\u0E4D[\u0E48-\u0E4B]?|[\u0E48-\u0E4B]\u0E4D)$/u;

function badMarks(name: string): boolean {
  if (BAD_MARKS.test(name)) return true;
  for (const [, base = "", marks = ""] of name.matchAll(THAI_MARK_RUNS)) {
    // "นำ้" พิมพ์วรรณยุกต์ทีหลัง: คนพิมพ์แบบนี้บ่อย ยอมให้ (กุญแจหน้าตาจัดลำดับให้)
    if (base === "\u0E33" ? !/^[\u0E48-\u0E4B]$/u.test(marks) : !/[\u0E01-\u0E2E]/u.test(base) || !THAI_STACK.test(marks)) return true;
  }
  return false;
}

/** ปัญหาแรกที่เจอ (ว่าง → ตัวอักษรต้องห้าม → ยาวเกิน → ชื่อสงวน) · ไม่มีปัญหา = undefined */
export function playerNameProblem(raw: string): PlayerNameProblem | undefined {
  const name = normalizePlayerName(raw);
  if (name === "") return "empty";
  if (!ALLOWED.test(name) || !HAS_LETTER.test(name) || badMarks(name)) return "bad-chars";
  if (playerNameLength(name) > PLAYER_NAME_MAX || playerNameCodePoints(name) > PLAYER_NAME_MAX_CODE_POINTS) return "too-long";
  if (isReservedName(name)) return "taken";
  return undefined;
}

/** กุญแจตรวจชื่อซ้ำ: ชื่อที่จัดรูปแล้ว ตัวพิมพ์เล็ก ("Aster" กับ " aster " ซ้ำกัน) · ใช้เฉพาะชื่อที่ผ่าน playerNameProblem แล้ว */
export function playerNameKey(raw: string): string {
  return normalizePlayerName(raw).toLowerCase();
}

/** ตัวที่หน้าตาเหมือนอักษรอังกฤษ: ซีริลลิก กรีก และตัวพิมพ์ใหญ่ขนาดเล็ก */
const LOOKS_LIKE: Record<string, string> = {
  a: "\u0410\u0430\u0391\u03B1\u1D00\u0251",
  b: "\u0412\u0432\u042C\u044C\u0392\u03B2\u0299",
  c: "\u0421\u0441\u03C2\u1D04",
  d: "\u0501\u1D05",
  e: "\u0415\u0435\u0395\u1D07",
  g: "\u0261\u0262",
  h: "\u041D\u043D\u04BA\u04BB\u0397\u029C",
  i: "\u0406\u0456\u0399\u03B9\u0130\u0131\u026A",
  j: "\u0408\u0458\u1D0A",
  k: "\u041A\u043A\u039A\u03BA\u1D0B",
  l: "\u04C0\u04CF\u029F",
  m: "\u041C\u043C\u039C\u1D0D",
  n: "\u039D\u0274",
  o: "\u041E\u043E\u039F\u03BF\u1D0F",
  p: "\u0420\u0440\u03A1\u03C1\u1D18",
  q: "\u051A\u051B",
  r: "\u0280",
  s: "\u0405\u0455\uA731",
  t: "\u0422\u0442\u03A4\u03C4\u1D1B",
  u: "\u03C5\u1D1C",
  v: "\u0474\u0475\u03BD\u1D20",
  w: "\u051C\u051D\u1D21",
  x: "\u0425\u0445\u03A7\u03C7",
  y: "\u0423\u0443\u04AE\u04AF\u03A5\u028F",
  z: "\u0396\u1D22",
};
const LATIN_OF = new Map(Object.entries(LOOKS_LIKE).flatMap(([latin, chars]) => [...chars].map((ch) => [ch, latin] as const)));

/**
 * (G1.36) กุญแจหน้าตา: ชื่อที่มองแล้วเหมือนกันได้ค่าเดียวกัน · ใช้เทียบตอนตั้งชื่อเท่านั้น ไม่บันทึก (กุญแจในฐานข้อมูลคือ playerNameKey)
 * NFKC ตัวพิมพ์เล็ก ซีริลลิก/กรีก = อังกฤษ · วรรณยุกต์ซ้ำหรือสลับลำดับ = ครั้งเดียว · "เเ" = "แ" · "ๅ" = "า"
 */
export function playerNameLookKey(raw: string): string {
  const plain = normalizePlayerName(raw.replace(/\p{DI}/gu, "")).normalize("NFKC");
  return [...plain]
    .map((ch) => LATIN_OF.get(ch) ?? ch)
    .join("")
    .toLowerCase()
    .normalize("NFC")
    .replace(/\u0E40\u0E40/gu, "\u0E41")
    .replace(/\u0E45/gu, "\u0E32")
    .replace(/\u0E4D\u0E32([\u0E48-\u0E4B]+)/gu, "\u0E4D$1\u0E32")
    .replace(/[\u0E31\u0E34-\u0E3A\u0E47-\u0E4E]{2,}/gu, (run) => [...new Set(run)].sort().join(""));
}

/** ไม่สนเว้นวรรค - _ . และเครื่องหมายบนตัวอังกฤษ */
const bare = (name: string) => playerNameLookKey(name).normalize("NFD").replace(/[ ._\u0300-\u036F-]/gu, "");

/** คำของทีมงาน: อยู่ตรงไหนของชื่อก็ไม่ได้ · คำอังกฤษสั้นนับเฉพาะเมื่อเป็นทั้งคำ (Badminton Sigma ใช้ได้) */
const STAFF_ANYWHERE = ["ระบบ", "แอดมิน", "ผู้ดูแล", "ทีมงาน", "UPCLASS"].map(bare);
const STAFF_WORD = /^(?:gm|system|admin\p{L}*)$/u;
/** NPC ที่ไม่มีชื่อตัว (data/npcs.ts · ไม่ import ทั้งไฟล์เพราะหน้าสร้างตัวละครจะโหลดข้อมูลเมืองไปด้วย เทสต์คุมให้ครบ) */
const PLAIN_NPC_NAMES = ["กระดานภารกิจ", "ยามหน้ากิลด์", "ยามประตูเมือง"];
const NPC_NAMES = new Set(
  [
    ...PLAIN_NPC_NAMES,
    ...[...Object.values(SERVICE_NPC_NAMES), ...Object.values(STORY_NPC_NAMES)].map((c) => c.name),
    ...(Object.keys(SERVICE_NPC_NAMES) as ServiceNpcId[]).map(npcLabel),
    ...(Object.keys(STORY_NPC_NAMES) as StoryNpcId[]).map(storyNpcLabel),
  ].map((name) => bare(name).replace("·", "")),
);

/** (G1.36) ชื่อสงวน: คำของทีมงาน และชื่อ NPC ทั้งชื่อ */
export function isReservedName(raw: string): boolean {
  const whole = bare(raw);
  if (NPC_NAMES.has(whole) || STAFF_ANYWHERE.some((word) => whole.includes(word))) return true;
  const words = playerNameLookKey(raw).normalize("NFD").replace(/[\u0300-\u036F]/gu, "").split(/[ ._\p{N}-]+/u);
  return [whole.replace(/\p{N}/gu, ""), ...words].some((word) => STAFF_WORD.test(word));
}

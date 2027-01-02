// (G15.81 · แชมป์ 2 ม.ค. 2027) ข้อความที่เซิร์ฟเวอร์ส่งเป็นไทย: เซิร์ฟเวอร์ใช้ภาษาเดียว หน้าอังกฤษแปลตอนรับ (client logic/server-words.ts)
// เพิ่มไฟล์เซิร์ฟเวอร์ที่ส่งข้อความถึงผู้เล่น = เพิ่มในรายการนี้ · คำแปลอยู่ i18n/en/server.json (หรือไฟล์อื่นถ้าหน้าเกมใช้คำเดียวกัน)
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseSync } from "rolldown/utils";
import { scan, THAI } from "./messages.ts";
import { WORDS_DIR, type Words } from "./words.ts";

const PACKAGES = fileURLToPath(new URL("../../", import.meta.url));
/** ไฟล์ที่ข้อความไปถึงผู้เล่น */
export const SERVER_FILES = [
  "auth/accounts.ts", "auth/character-entry.ts", "auth/new-year-gifts.ts", "auth/player-settings.ts", "auth/recovery.ts", "auth/redeem.ts", "auth/setup.ts",
  "beta/update-notice.ts", "mail/thanks-gift.ts", "main-quest/main-quest-service.ts", "market/market-gate.ts", "persistence/boost-ledger.ts", "persistence/mailbox-ledger.ts",
  "persistence/sqlite-backend.ts", "rooms/FieldRoom.ts", "rooms/assassin-ii/combat.mjs", "rooms/cleric-light.ts", "rooms/room-safety.ts", "rooms/soul/combat.mjs", "social/player-interaction.ts",
].map((f) => `server/src/${f}`);
/** ข้อมูลที่เซิร์ฟเวอร์อ่านแล้วส่งเป็นข้อความ (เควส) */
export const SERVER_DATA = ["shared/src/beta.ts", "shared/src/data/world-market-site.ts", "shared/src/data/main-quests.ts", "shared/src/data/class-power-quest.ts", "shared/src/data/quest-catalogue.ts", "shared/src/data/regional-quest-npcs.ts", "shared/src/update-news.ts"];
/** ข้อความสำหรับผู้ดูแลหรือนักพัฒนาในไฟล์ข้างบน ไม่ถึงผู้เล่น */
export const STAFF_ONLY = [
  /ต้องเป็น(จำนวนเต็ม|ตัวเลข| true| synchronous|ข้อความ)/, /^(advance|recordPickupResult|requestId|judge|คอลัมน์|\[FieldRoom|CREATE )/, /ฐานข้อมูล|grant\.coins|คำขอเดียว/,
  /^(ขายเหรียญไม่ได้|ซื้อเหรียญไม่ได้|ระบบบันทึกปิดแล้ว|ยกเลิกรายการ|ต้องมีอย่างน้อย 1 บรรทัด|เลื่อนขั้นไม่สำเร็จ)$/, /^(ไม่พบผู้เล่น|ช่องสวมไม่ถูกต้อง|แต้มสกิล|เงินของ) ?\{0\}/,
  // กติกาของคลังข่าว (newsProblems) ใช้ตอนเขียนข่าว
  /^(รายการที่ \{0\}$|id |วันที่ต้องเป็น YYYY|ต้องเรียงล่าสุดก่อน|ต้องมี 1–|ต้องเป็นภาษาไทย|ข้อความต้องไม่ว่าง|ห้ามมีลิงก์|\/)/,
];

const textsIn = (file: string): string[] => {
  let code = readFileSync(join(PACKAGES, file), "utf8");
  // คลังข่าวเก่าอยู่ในหน้าเกมแล้ว เซิร์ฟเวอร์ส่งข่าวรุ่นใหม่พร้อมคำอังกฤษเอง
  if (file.endsWith("update-news.ts")) code = code.replace(/export const UPDATE_NEWS\b[\s\S]*?\r?\n\];/, "");
  const parsed = parseSync(file, code, { lang: file.endsWith(".ts") ? "ts" : "js", sourceType: "module" });
  return scan(code, parsed.program).sites.flatMap((s) => s.segs.map((g) => g.key));
};

/** ข้อความไทยทุกคำที่เซิร์ฟเวอร์ส่งได้ */
export function serverTexts(): string[] {
  return [...new Set([...SERVER_FILES, ...SERVER_DATA].flatMap(textsIn))].filter((k) => THAI.test(k) && !STAFF_ONLY.some((r) => r.test(k)));
}

/** ข้อความของระบบบัญชี (สมัคร เข้าสู่ระบบ รหัสผ่าน ตัวละคร โค้ด) */
export function accountWords(words: Words): Record<string, string> {
  const keys = SERVER_FILES.filter((f) => f.startsWith("server/src/auth/")).flatMap(textsIn).filter((k) => THAI.test(k) && !STAFF_ONLY.some((r) => r.test(k)));
  return Object.fromEntries(keys.flatMap((k) => { const en = words.of(k); return en === undefined ? [] : [[k, en]]; }));
}

/** ตารางไทย → อังกฤษที่หน้าอังกฤษโหลดไปด้วย: ข้อความข้างบน และชื่อมอน ของ แมพที่อยู่ในประโยค */
export function serverWords(words: Words, missing: (key: string) => void = () => {}): Record<string, string> {
  const out: Record<string, string> = {};
  for (const key of serverTexts()) { const en = words.of(key); if (en === undefined) missing(key); else out[key] = en; }
  for (const [key, en] of Object.entries(JSON.parse(readFileSync(join(WORDS_DIR, "names.json"), "utf8")) as Record<string, string>)) out[key] ??= en;
  return out;
}

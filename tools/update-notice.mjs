// (G17.42 แชมป์ 27 ธ.ค. 2026) ไฟล์ประกาศก่อนปิดอัปเดต ข้างไฟล์เซฟ · เซิร์ฟเวอร์ที่เปิดอยู่อ่านเองทุก 5 วินาที
// (packages/server/src/beta/update-notice.ts) · ลบไฟล์ = ยกเลิก · ข้อความอยู่ในโค้ด
// (G17.55) next = รายการบนสุดของ UPDATE_NEWS ของรุ่นที่กำลังจะเปิด เซิร์ฟเวอร์ตรวจกติกาเดียวกันก่อนบอกผู้เล่น
import { existsSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";

/** ชื่อเดียวกับ NOTICE_FILE ของเซิร์ฟเวอร์ (เทสต์ตรวจ) */
export const NOTICE_FILE = "update-notice.json";
/** (G17.70 เจ้าของสั่ง 1 ม.ค. 2027) ทุกการเปิดรุ่นต้องบอกผู้เล่นก่อนอย่างน้อยเท่านี้ */
export const MINUTES_MIN = 5;
export const MINUTES_MAX = 30;

export function noticeFile(saveFile) {
  return join(dirname(saveFile), NOTICE_FILE);
}

/** "5" → 5 · ไม่ใช่จำนวนเต็ม 5–30 = undefined */
export function readMinutes(raw) {
  if (!/^\d{1,2}$/.test(raw ?? "")) return undefined;
  const n = Number(raw);
  return n >= MINUTES_MIN && n <= MINUTES_MAX ? n : undefined;
}

/** เขียนทั้งไฟล์ครั้งเดียว (ไฟล์ชั่วคราวแล้วเปลี่ยนชื่อ): เซิร์ฟเวอร์ไม่เห็นไฟล์ครึ่งเดียว */
export function writeNotice(file, minutes, now = Date.now(), next = undefined) {
  const notice = { id: `close-${now}`, closesAt: now + minutes * 60_000, writtenAt: new Date(now).toISOString(), ...(next ? { next } : {}) };
  const part = `${file}.part`;
  writeFileSync(part, `${JSON.stringify(notice)}\n`);
  renameSync(part, file);
  return notice;
}

const newsPath = folder => join(folder, "packages/shared/src/update-news.ts");

/** G15.64 · ตรวจทั้งคลัง เพราะผู้เล่นเปิดอ่านย้อนหลังได้ทุกแถว */
async function readArchive(folder) {
  const m = await import(pathToFileURL(newsPath(folder)).href);
  const problems = m.newsProblems(m.UPDATE_NEWS);
  if (!m.UPDATE_NEWS.length) problems.push("ยังไม่มีรายการอัปเดต");
  if (problems.length) throw new Error(`รายการอัปเดตใช้ไม่ได้: ${problems.join(" · ")}`);
  return m.UPDATE_NEWS;
}

/** (G17.55) รายการอัปเดตบนสุดของรุ่นในโฟลเดอร์นี้ */
export async function nextNews(folder) {
  const [{ id, date, title, items }] = await readArchive(folder);
  const news = { id, date, title, items: [...items] };
  // (G15.81) หน้าอังกฤษที่เปิดค้างอยู่ไม่มีคำแปลของรุ่นใหม่ จึงแนบไปกับประกาศ · รุ่นที่ไม่มีไฟล์คำแปล = ไทยอย่างเดียว
  const words = join(folder, "packages/client/i18n/en/news.json");
  if (!existsSync(words)) return news;
  const { withEnglish } = await import(pathToFileURL(newsPath(folder)).href);
  return withEnglish ? withEnglish(news, JSON.parse(readFileSync(words, "utf8"))) : news;
}

/** ตรวจว่ารุ่นใหม่มี id ใหม่อยู่บนสุดและยังเก็บรายการเก่าครบ */
export async function releaseNews(folder, previousFolder) {
  const archive = await readArchive(folder);
  if (previousFolder && existsSync(newsPath(previousFolder))) {
    const previous = await readArchive(previousFolder);
    const oldIds = new Set(previous.map(entry => entry.id));
    if (oldIds.has(archive[0].id)) throw new Error("เพิ่ม Patch Note ของรุ่นใหม่ไว้บนสุดของ UPDATE_NEWS ก่อนเปิดรุ่น");
    const newIds = new Set(archive.map(entry => entry.id));
    const missing = previous.filter(entry => !newIds.has(entry.id));
    if (missing.length) throw new Error(`Patch Note ย้อนหลังหาย: ${missing.map(entry => entry.id).join(", ")}`);
  }
  return archive[0].id;
}

/** ประกาศครบเวลาแล้วไม่เกินเท่านี้ = ยังเป็นการปิดรอบเดียวกับที่บอกผู้เล่น */
export const DUE_MS = 15 * 60_000;

/** (เจ้าของสั่ง 30 ธ.ค. 2026) ปิดได้เมื่อประกาศในเกมครบเวลาแล้วเท่านั้น (G17.70 ทุกครั้ง แม้ไม่มีผู้เล่น) · คืนเหตุที่ยังปิดไม่ได้ · undefined = ปิดได้ */
export function notDue(file, now = Date.now(), newsId = undefined) {
  let at, notice;
  try {
    notice = JSON.parse(readFileSync(file, "utf8"));
    at = notice?.closesAt;
  } catch {
    return "ยังไม่ได้ประกาศให้ผู้เล่นรู้";
  }
  if (!Number.isFinite(at)) return "ไฟล์ประกาศเสีย";
  if (at > now) return `ประกาศยังไม่ครบเวลา เหลือ ${Math.ceil((at - now) / 1000)} วิ`;
  if (now - at > DUE_MS) return "ประกาศเก่าเกินไป ต้องประกาศใหม่";
  // (G17.70) บอกสั้นกว่า 5 นาที หรือบอกรายการของรุ่นอื่น = ยังไม่นับว่าแจ้ง
  if (!(at - Date.parse(notice.writtenAt) >= MINUTES_MIN * 60_000)) return `ต้องประกาศล่วงหน้าอย่างน้อย ${MINUTES_MIN} นาที`;
  if (newsId !== undefined && notice.next?.id !== newsId) return "ประกาศนี้ไม่ได้บอกรายการของรุ่นที่จะเปิด ต้องประกาศใหม่พร้อม --news";
  return undefined;
}

/** true = มีไฟล์และลบแล้ว */
export function clearNotice(file) {
  const had = existsSync(file);
  rmSync(file, { force: true });
  return had;
}

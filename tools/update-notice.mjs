// (G17.42 แชมป์ 27 ธ.ค. 2026) ไฟล์ประกาศก่อนปิดอัปเดต ข้างไฟล์เซฟ · เซิร์ฟเวอร์ที่เปิดอยู่อ่านเองทุก 5 วินาที
// (packages/server/src/beta/update-notice.ts) · ลบไฟล์ = ยกเลิก · ข้อความอยู่ในโค้ด
// (G17.55) next = รายการบนสุดของ UPDATE_NEWS ของรุ่นที่กำลังจะเปิด เซิร์ฟเวอร์ตรวจกติกาเดียวกันก่อนบอกผู้เล่น
import { existsSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";

/** ชื่อเดียวกับ NOTICE_FILE ของเซิร์ฟเวอร์ (เทสต์ตรวจ) */
export const NOTICE_FILE = "update-notice.json";
export const MINUTES_MAX = 30;

export function noticeFile(saveFile) {
  return join(dirname(saveFile), NOTICE_FILE);
}

/** "5" → 5 · ไม่ใช่จำนวนเต็ม 1–30 = undefined */
export function readMinutes(raw) {
  if (!/^\d{1,2}$/.test(raw ?? "")) return undefined;
  const n = Number(raw);
  return n >= 1 && n <= MINUTES_MAX ? n : undefined;
}

/** เขียนทั้งไฟล์ครั้งเดียว (ไฟล์ชั่วคราวแล้วเปลี่ยนชื่อ): เซิร์ฟเวอร์ไม่เห็นไฟล์ครึ่งเดียว */
export function writeNotice(file, minutes, now = Date.now(), next = undefined) {
  const notice = { id: `close-${now}`, closesAt: now + minutes * 60_000, writtenAt: new Date(now).toISOString(), ...(next ? { next } : {}) };
  const part = `${file}.part`;
  writeFileSync(part, `${JSON.stringify(notice)}\n`);
  renameSync(part, file);
  return notice;
}

/** (G17.55) รายการอัปเดตบนสุดของรุ่นในโฟลเดอร์นี้ · รูปแบบผิด = โยนเหตุผล */
export async function nextNews(folder) {
  const m = await import(pathToFileURL(join(folder, "packages/shared/src/update-news.ts")).href);
  const problems = m.newsProblems(m.UPDATE_NEWS.slice(0, 1));
  if (problems.length > 0) throw new Error(`รายการอัปเดตใช้ไม่ได้: ${problems.join(" · ")}`);
  const { id, date, title, items } = m.UPDATE_NEWS[0];
  return { id, date, title, items: [...items] };
}

/** ประกาศครบเวลาแล้วไม่เกินเท่านี้ = ยังเป็นการปิดรอบเดียวกับที่บอกผู้เล่น */
export const DUE_MS = 15 * 60_000;

/** (เจ้าของสั่ง 30 ธ.ค. 2026) ปิดตอนยังมีผู้เล่นได้เมื่อประกาศในเกมครบเวลาแล้วเท่านั้น · คืนเหตุที่ยังปิดไม่ได้ · undefined = ปิดได้ */
export function notDue(file, now = Date.now()) {
  let at;
  try {
    at = JSON.parse(readFileSync(file, "utf8"))?.closesAt;
  } catch {
    return "ยังไม่ได้ประกาศให้ผู้เล่นรู้";
  }
  if (!Number.isFinite(at)) return "ไฟล์ประกาศเสีย";
  if (at > now) return `ประกาศยังไม่ครบเวลา เหลือ ${Math.ceil((at - now) / 1000)} วิ`;
  if (now - at > DUE_MS) return "ประกาศเก่าเกินไป ต้องประกาศใหม่";
  return undefined;
}

/** true = มีไฟล์และลบแล้ว */
export function clearNotice(file) {
  const had = existsSync(file);
  rmSync(file, { force: true });
  return had;
}

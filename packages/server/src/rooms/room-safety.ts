// (G17.43 G17.44 แชมป์ 28 ธ.ค. 2026) ห้องไม่ล้มทั้งเซิร์ฟเวอร์เพราะข้อผิดพลาดจุดเดียว และบอกผู้เล่นเมื่อบันทึกเกมไม่ได้
// - logRoomError: จดข้อผิดพลาดพร้อม stack จุดเดิมไม่เกินครั้งละ 30 วินาที (รอบคำนวณเดิน 20 ครั้งต่อวินาที)
// - saveFailed / saveWorked: จดสถานะการบันทึก (persistence/save-health.ts) และเตือนคนในห้องไม่เกินนาทีละครั้ง
import { ServerError } from "colyseus";
import { S2C, type ChatEvent } from "@upclass/shared";
import { betaLog } from "../beta/log.ts";
import { noteSaveError, noteSaveOk, saveHealth } from "../persistence/save-health.ts";

export const ERROR_LOG_EVERY_MS = 30_000;
export const SAVE_WARN_EVERY_MS = 60_000;
export const SAVE_WARN_TEXT = "ตอนนี้เกมบันทึกไม่ได้ EXP และของที่ได้ใหม่อาจหาย พักก่อนแล้วค่อยเล่นต่อ";

const logged = new Map<string, { at: number; skipped: number }>();
let warned = new WeakMap<object, number>();
let warnings = 0;

/** จำนวนครั้งที่ข้ามไปตั้งแต่บรรทัดก่อน · undefined = เพิ่งจดไป ยังไม่ต้องจด */
function due(key: string, now: number): number | undefined {
  const last = logged.get(key);
  if (last && now - last.at < ERROR_LOG_EVERY_MS) {
    last.skipped++;
    return undefined;
  }
  logged.set(key, { at: now, skipped: 0 });
  return last?.skipped ?? 0;
}

/** จดข้อผิดพลาดของห้อง · where = ป้ายสั้นในโค้ด (ห้ามใส่ชื่อหรือรหัสผู้เล่น) */
export function logRoomError(where: string, err: unknown, now = Date.now()): void {
  const stack = err instanceof Error ? (err.stack ?? `${err.name}: ${err.message}`) : String(err);
  const line = stack.split("\n").find((l) => l.trimStart().startsWith("at "))?.trim() ?? "";
  const skipped = due(`${where}|${line}`, now);
  if (skipped === undefined) return;
  console.error(`[room] ${where} ผิดพลาด แต่ห้องเดินต่อ${skipped ? ` (ซ้ำอีก ${skipped} ครั้งก่อนหน้านี้)` : ""}`, err);
  betaLog("error", { where, stack: stack.slice(0, 2000), ...(skipped ? { skipped } : {}) });
}

/** Room.onUncaughtException ของทุ่งและเมือง · การปฏิเสธคนเข้าห้อง (ServerError) เป็นเรื่องปกติ ไม่จด */
export function roomUncaught(room: string, error: Error, method: string): void {
  const cause = error.cause ?? error;
  if (cause instanceof ServerError) return;
  logRoomError(`${room}.${method}`, cause);
}

/** บันทึกความคืบหน้าไม่สำเร็จ: จดสถานะ จด 1 บรรทัดต่อ 30 วินาที และเตือนคนในห้องนี้ */
export function saveFailed(room: { broadcast(type: string, message: unknown): void }, where: string, err: unknown, now = Date.now()): void {
  noteSaveError(where, err);
  const skipped = due("save", now);
  if (skipped !== undefined) {
    console.error(`[save] บันทึก ${where} ไม่สำเร็จ${skipped ? ` (ซ้ำอีก ${skipped} ครั้งก่อนหน้านี้)` : ""}`, err);
    betaLog("error", { where: "save", error: saveHealth().lastError, ...(skipped ? { skipped } : {}) });
  }
  if (now - (warned.get(room) ?? -Infinity) < SAVE_WARN_EVERY_MS) return;
  warned.set(room, now);
  // แชทประกาศแบบเดียวกับประกาศอัปเดต: เครื่องผู้เล่นรุ่นเก่าแสดงได้
  const line: ChatEvent = { id: `save-${now}-${++warnings}`, channel: "world", fromId: "upclass-save", fromName: "ประกาศ", text: SAVE_WARN_TEXT, at: now };
  try {
    room.broadcast(S2C.chat, line);
  } catch (broken) {
    logRoomError("save-warning", broken, now);
  }
}

export const saveWorked = noteSaveOk;

/** เทสต์เท่านั้น */
export function resetRoomSafetyForTest(): void {
  logged.clear();
  warned = new WeakMap();
  noteSaveOk();
}

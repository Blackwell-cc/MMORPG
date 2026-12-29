// (G17.43 แชมป์ 28 ธ.ค. 2026) ที่ว่างของไดรฟ์ที่เก็บเซฟ: ดูตอนเปิดและทุก 1 นาที · /health บอกเป็นตัวเลข (ไม่บอกที่อยู่ไฟล์)
// เหลือไม่ถึง 1 GB = บันทึกเหตุการณ์ disk-low หนึ่งบรรทัด ซ้ำได้ไม่ถี่กว่า 10 นาที (เซฟ บันทึกเหตุการณ์ และชุดสำรองใช้ที่เดียวกัน)
import { statfsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { saveHealth } from "../persistence/save-health.ts";
import { betaLog } from "./log.ts";

export const LOW_DISK_BYTES = 1024 ** 3;
export const LOW_DISK_REPEAT_MS = 10 * 60_000;
const CHECK_MS = 60_000;

let freeBytes: number | undefined;

/** ที่ว่างที่เราใช้ได้บนไดรฟ์ของไฟล์นี้ · อ่านไม่ได้ = undefined */
export function freeSpaceOf(file: string): number | undefined {
  try {
    const s = statfsSync(dirname(resolve(file)));
    return s.bavail * s.bsize;
  } catch {
    return undefined;
  }
}

/** ส่วน save ของ /health: บันทึกได้ไหม บันทึกไม่ได้มากี่วินาที และที่ว่าง (MB) */
export function saveStatus(now = Date.now()): { ok: boolean; failingSec?: number; freeMB?: number } {
  const h = saveHealth();
  return {
    ok: h.ok,
    ...(h.failingSince !== undefined ? { failingSec: Math.max(0, Math.round((now - h.failingSince) / 1000)) } : {}),
    ...(freeBytes !== undefined ? { freeMB: Math.floor(freeBytes / 1048576) } : {}),
  };
}

/** เริ่มดูที่ว่าง · คืนตัวหยุด */
export function watchSaveDrive(saveFile: string, opts: { free?: (file: string) => number | undefined; now?: () => number; everyMs?: number } = {}): () => void {
  const free = opts.free ?? freeSpaceOf;
  const now = opts.now ?? Date.now;
  let told = -Infinity;
  const check = () => {
    freeBytes = free(saveFile);
    if (freeBytes === undefined || freeBytes >= LOW_DISK_BYTES || now() - told < LOW_DISK_REPEAT_MS) return;
    told = now();
    betaLog("disk-low", { freeMB: Math.floor(freeBytes / 1048576), limitMB: LOW_DISK_BYTES / 1048576, note: "ไดรฟ์ที่เก็บเซฟใกล้เต็ม ลบไฟล์ที่ไม่ใช้ก่อนที่เกมจะบันทึกไม่ได้" });
  };
  check();
  const timer = setInterval(check, opts.everyMs ?? CHECK_MS);
  timer.unref();
  return () => {
    clearInterval(timer);
    freeBytes = undefined;
  };
}

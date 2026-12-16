// (G17.8 แชมป์ ทีม F 16 ธ.ค. 2026) สำรองไฟล์เซฟ SQLite แบบภาพนิ่งที่ครบ (VACUUM INTO) และกู้คืน
// - สำรองขณะเซิร์ฟเวอร์เปิดอยู่ได้: VACUUM INTO อ่านในธุรกรรมเดียว ได้ข้อมูล ณ จุดเดียวกันทั้งไฟล์ (รวมส่วนที่ยังอยู่ใน -wal)
// - เก็บไฟล์ล่าสุด keep ชุด ลบชุดเก่ากว่านั้น (เฉพาะไฟล์ที่ชื่อตรงรูปแบบของเราเท่านั้น)
// - กู้คืนต้องปิดเซิร์ฟเวอร์ก่อนเสมอ: ตรวจไฟล์สำรอง ย้ายไฟล์ปัจจุบันไปเก็บ แล้ววางไฟล์สำรองแทน
// ไม่เปลี่ยนรุ่นฐานข้อมูล (schema) · ไฟล์สำรองเป็นไฟล์ SQLite ธรรมดา เปิดด้วยเซิร์ฟเวอร์ได้ทันที
import { DatabaseSync } from "node:sqlite";
import { copyFileSync, existsSync, mkdirSync, readdirSync, renameSync, rmSync, statSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";

/** ชื่อไฟล์สำรอง: <ชื่อเซฟ>-YYYYMMDD-HHMMSS.sqlite (เวลา UTC) */
const STAMP = /^(.+)-(\d{8})-(\d{6})(?:-(\d+))?\.sqlite$/;

function stamp(d: Date): string {
  const p = (n: number, w = 2) => String(n).padStart(w, "0");
  return `${d.getUTCFullYear()}${p(d.getUTCMonth() + 1)}${p(d.getUTCDate())}-${p(d.getUTCHours())}${p(d.getUTCMinutes())}${p(d.getUTCSeconds())}`;
}

function baseName(saveFile: string): string {
  return basename(saveFile).replace(/\.(sqlite3?|db)$/i, "");
}

export interface BackupResult {
  file: string;
  bytes: number;
  ms: number;
  removed: string[];
}

/** ตรวจว่าไฟล์เป็นฐานข้อมูลที่สมบูรณ์ คืนรุ่นข้อมูล (user_version) และจำนวนผู้เล่น */
export function inspectSave(file: string): { ok: boolean; problem?: string; schemaVersion: number; players: number } {
  if (!existsSync(file)) return { ok: false, problem: "ไม่มีไฟล์", schemaVersion: 0, players: 0 };
  const db = new DatabaseSync(file, { readOnly: true });
  try {
    const check = db.prepare("PRAGMA integrity_check").get() as { integrity_check?: string } | undefined;
    const version = (db.prepare("PRAGMA user_version").get() as { user_version: number }).user_version;
    let players = 0;
    try {
      players = (db.prepare("SELECT COUNT(*) AS n FROM players").get() as { n: number }).n;
    } catch {
      return { ok: false, problem: "ไม่มีตาราง players (ไม่ใช่ไฟล์เซฟของเกม)", schemaVersion: version, players: 0 };
    }
    const ok = check?.integrity_check === "ok";
    return { ok, problem: ok ? undefined : `integrity_check: ${check?.integrity_check}`, schemaVersion: version, players };
  } finally {
    db.close();
  }
}

/** รายการไฟล์สำรองของเซฟนี้ ใหม่สุดก่อน */
export function listBackups(saveFile: string, dir: string): string[] {
  if (!existsSync(dir)) return [];
  const name = baseName(saveFile);
  return readdirSync(dir)
    .filter((f) => {
      const m = STAMP.exec(f);
      return m !== null && m[1] === name;
    })
    .sort()
    .reverse()
    .map((f) => join(dir, f));
}

/** สำรองหนึ่งครั้ง แล้วลบชุดเก่าที่เกิน keep */
export function backupSave(saveFile: string, dir: string, keep: number, now = new Date()): BackupResult {
  const src = resolve(saveFile);
  if (!existsSync(src)) throw new Error(`ไม่พบไฟล์เซฟ ${src}`);
  mkdirSync(dir, { recursive: true });
  const t0 = Date.now();
  let target = join(dir, `${baseName(src)}-${stamp(now)}.sqlite`);
  for (let i = 2; existsSync(target); i++) target = join(dir, `${baseName(src)}-${stamp(now)}-${i}.sqlite`);
  const tmp = `${target}.part`;
  rmSync(tmp, { force: true });
  // เปิดอีกการเชื่อมต่อ (เซิร์ฟเวอร์เปิดไฟล์ค้างไว้ได้) · รอล็อกได้ถึง 10 วินาทีถ้ากำลังเขียนอยู่
  const db = new DatabaseSync(src, { timeout: 10_000 });
  try {
    db.prepare("VACUUM INTO ?").run(tmp);
  } finally {
    db.close();
  }
  // ไฟล์ .part ที่ค้างจากเครื่องดับกลางทางไม่ถูกนับเป็นชุดสำรอง
  renameSync(tmp, target);
  const removed: string[] = [];
  for (const old of listBackups(src, dir).slice(Math.max(1, keep))) {
    rmSync(old, { force: true });
    removed.push(old);
  }
  return { file: target, bytes: statSync(target).size, ms: Date.now() - t0, removed };
}

/**
 * กู้คืน: ต้องปิดเซิร์ฟเวอร์ก่อน (เปิดอยู่จะเขียนทับข้อมูลที่กู้ หรือไฟล์ -wal เก่าปนกัน)
 * ตรวจไฟล์สำรองก่อน · ไฟล์ปัจจุบัน (+ -wal -shm) ย้ายไปไว้ข้าง ๆ ชื่อ .before-restore-<เวลา> ไม่ลบทิ้ง
 */
export function restoreSave(backupFile: string, saveFile: string, now = new Date()): { keptAs: string | undefined; schemaVersion: number; players: number } {
  const src = resolve(backupFile);
  const dst = resolve(saveFile);
  const info = inspectSave(src);
  if (!info.ok) throw new Error(`ไฟล์สำรองใช้ไม่ได้: ${info.problem}`);
  mkdirSync(dirname(dst), { recursive: true });
  let keptAs: string | undefined;
  const aside = `${dst}.before-restore-${stamp(now)}`;
  for (const suffix of ["", "-wal", "-shm"]) {
    if (existsSync(dst + suffix)) {
      renameSync(dst + suffix, aside + suffix);
      if (suffix === "") keptAs = aside;
    }
  }
  const tmp = `${dst}.restoring`;
  copyFileSync(src, tmp);
  renameSync(tmp, dst);
  return { keptAs, schemaVersion: info.schemaVersion, players: info.players };
}

/**
 * ตั้งเวลาสำรองในเซิร์ฟเวอร์ทุก everyHours ชั่วโมง (สำรองครั้งแรกหลังเปิด 1 นาที) · คืนฟังก์ชันหยุด
 * ล้มเหลวแล้วเกมยังเล่นต่อได้ แค่บันทึกเหตุไว้ (onResult)
 */
export function scheduleBackups(
  saveFile: string,
  opts: { dir: string; everyHours: number; keep: number },
  onResult: (r: { ok: true; result: BackupResult } | { ok: false; error: unknown }) => void,
): () => void {
  if (opts.everyHours <= 0) return () => {};
  const run = () => {
    try {
      onResult({ ok: true, result: backupSave(saveFile, opts.dir, opts.keep) });
    } catch (error) {
      onResult({ ok: false, error });
    }
  };
  const first = setTimeout(run, 60_000);
  const every = setInterval(run, opts.everyHours * 3_600_000);
  first.unref();
  every.unref();
  return () => {
    clearTimeout(first);
    clearInterval(every);
  };
}

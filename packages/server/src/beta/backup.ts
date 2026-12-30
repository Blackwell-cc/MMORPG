// (G17.8 แชมป์ ทีม F 16 ธ.ค. 2026) สำรองไฟล์เซฟ SQLite แบบภาพนิ่งที่ครบ (VACUUM INTO) และกู้คืน
// - สำรองขณะเซิร์ฟเวอร์เปิดอยู่ได้: VACUUM INTO อ่านในธุรกรรมเดียว ได้ข้อมูล ณ จุดเดียวกันทั้งไฟล์ (รวมส่วนที่ยังอยู่ใน -wal)
// - ตรวจชุดใหม่ก่อนเสมอ: ชุดใหม่เสีย = ไม่ลบชุดเก่าเลย (ชุดเสียเปลี่ยนชื่อเป็น .bad ไว้ดูสาเหตุ)
// - หมุนเวียนตามวัน (G17.11 แชมป์ 17 ธ.ค.): เก็บชุดล่าสุดของ keep วันล่าสุดที่มีชุดสำรอง (วันละชุด) + ชุดล่าสุด KEEP_RECENT ชุดเสมอ
//   เปิดปิดเซิร์ฟเวอร์ถี่ ๆ ในวันเดียว (หรือวนล่ม) จึงไม่ดันชุดดีของวันก่อน ๆ ทิ้ง
// - กู้คืนต้องปิดเซิร์ฟเวอร์ก่อนเสมอ (G17.12 แชมป์ 17 ธ.ค.): วางสำเนาไว้ข้าง ๆ แล้วตรวจก่อน ค่อยเปลี่ยนชื่อทับชื่อเซฟในขั้นเดียว
//   เครื่องดับหรือถูกปิดกลางทางเมื่อไร ชื่อเซฟก็ยังเป็นเซฟที่ใช้ได้ (เดิมหรือที่กู้) · เซฟหายแต่มีไฟล์ค้าง = ไม่ยอมเปิดเซิร์ฟเวอร์
// - (G18.99 แชมป์ 31 ธ.ค.) เซิร์ฟเวอร์สำรองตามรอบในเธรดแยก: คัดลอกและตรวจทั้งไฟล์ไม่หยุดเธรดเกม (backupSaveOffThread)
// ไม่เปลี่ยนรุ่นฐานข้อมูล (schema) · ไฟล์สำรองเป็นไฟล์ SQLite ธรรมดา เปิดด้วยเซิร์ฟเวอร์ได้ทันที
import { DatabaseSync } from "node:sqlite";
import { copyFileSync, existsSync, mkdirSync, readdirSync, renameSync, rmSync, statSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { Worker } from "node:worker_threads";

/** ชื่อไฟล์สำรอง: <ชื่อเซฟ>-YYYYMMDD-HHMMSS[-n].sqlite (เวลา UTC) */
const STAMP = /^(.+)-(\d{8})-(\d{6})(?:-(\d+))?\.sqlite$/;
/** ชุดล่าสุดที่เก็บไว้เสมอแม้อยู่วันเดียวกัน (เช่น สำรองเองก่อนแก้อะไรเสี่ยง ๆ) */
export const KEEP_RECENT = 3;
/** สำรองครั้งแรกหลังเปิดเซิร์ฟเวอร์ (ถ้าชุดล่าสุดเก่ากว่ารอบแล้ว) */
export const FIRST_BACKUP_DELAY_MS = 60_000;
/** ไฟล์ .part ที่ค้างนานกว่านี้คือของที่เครื่องดับกลางทาง ลบได้ (สำรองจริงใช้เวลาเป็นวินาที) */
const STALE_PART_MS = 3_600_000;
/** setTimeout รับได้ไม่เกินราว 24.8 วัน */
const MAX_TIMER_MS = 2_147_483_647;

function stamp(d: Date): string {
  const p = (n: number, w = 2) => String(n).padStart(w, "0");
  return `${d.getUTCFullYear()}${p(d.getUTCMonth() + 1)}${p(d.getUTCDate())}-${p(d.getUTCHours())}${p(d.getUTCMinutes())}${p(d.getUTCSeconds())}`;
}

function baseName(saveFile: string): string {
  return basename(saveFile).replace(/\.(sqlite3?|db)$/i, "");
}

/** เวลาที่สำรอง (มิลลิวินาที UTC) อ่านจากชื่อไฟล์ */
export function backupTime(file: string): number | undefined {
  const m = STAMP.exec(basename(file));
  if (!m) return undefined;
  const [d, t] = [m[2]!, m[3]!];
  const ms = Date.UTC(+d.slice(0, 4), +d.slice(4, 6) - 1, +d.slice(6, 8), +t.slice(0, 2), +t.slice(2, 4), +t.slice(4, 6));
  return Number.isFinite(ms) ? ms : undefined;
}

/** ลบไฟล์ฐานข้อมูลพร้อม -wal -shm (ไม่มีก็ไม่เป็นไร) */
function removeDbFiles(file: string): void {
  for (const suffix of ["", "-wal", "-shm"]) rmSync(file + suffix, { force: true });
}

function quietly(fn: () => void): void {
  try {
    fn();
  } catch {
    // ทำความสะอาดไม่สำเร็จไม่ใช่เหตุให้ล้มทั้งงาน
  }
}

export interface BackupResult {
  file: string;
  bytes: number;
  ms: number;
  removed: string[];
  schemaVersion: number;
  players: number;
}

/**
 * ตรวจว่าไฟล์เป็นฐานข้อมูลที่สมบูรณ์ คืนรุ่นข้อมูล (user_version) และจำนวนผู้เล่น
 * integrity = ผล PRAGMA integrity_check ของไฟล์นี้ที่ตรวจมาแล้ว (เธรดแยก) ไม่ต้องอ่านทั้งไฟล์ซ้ำ
 */
export function inspectSave(file: string, integrity?: string): { ok: boolean; problem?: string; schemaVersion: number; players: number } {
  if (!existsSync(file)) return { ok: false, problem: "ไม่มีไฟล์", schemaVersion: 0, players: 0 };
  const db = new DatabaseSync(file, { readOnly: true });
  try {
    const check = integrity ?? (db.prepare("PRAGMA integrity_check").get() as { integrity_check?: string } | undefined)?.integrity_check;
    const version = (db.prepare("PRAGMA user_version").get() as { user_version: number }).user_version;
    let players = 0;
    try {
      players = (db.prepare("SELECT COUNT(*) AS n FROM players").get() as { n: number }).n;
    } catch {
      return { ok: false, problem: "ไม่มีตาราง players (ไม่ใช่ไฟล์เซฟของเกม)", schemaVersion: version, players: 0 };
    }
    const ok = check === "ok";
    return { ok, problem: ok ? undefined : `integrity_check: ${check}`, schemaVersion: version, players };
  } finally {
    db.close();
  }
}

/** ตรวจแบบไม่โยนข้อผิดพลาด (ไฟล์ไม่ใช่ SQLite เลยก็คืน ok:false) */
function inspectSafely(file: string, integrity?: string): ReturnType<typeof inspectSave> {
  try {
    return inspectSave(file, integrity);
  } catch (err) {
    return { ok: false, problem: err instanceof Error ? err.message : String(err), schemaVersion: 0, players: 0 };
  }
}

/** รายการไฟล์สำรองของเซฟนี้ ใหม่สุดก่อน (เรียงตามเวลาในชื่อ แล้วตามลำดับ -2 -3 ในวินาทีเดียวกัน) */
export function listBackups(saveFile: string, dir: string): string[] {
  if (!existsSync(dir)) return [];
  const name = baseName(saveFile);
  const found: { file: string; key: string }[] = [];
  for (const f of readdirSync(dir)) {
    const m = STAMP.exec(f);
    if (m === null || m[1] !== name) continue;
    found.push({ file: join(dir, f), key: `${m[2]}${m[3]}${(m[4] ?? "1").padStart(6, "0")}` });
  }
  return found.sort((a, b) => (a.key < b.key ? 1 : a.key > b.key ? -1 : 0)).map((x) => x.file);
}

/**
 * เลือกชุดที่จะลบ (รับรายการใหม่สุดก่อน): เก็บ keepRecent ชุดล่าสุดเสมอ
 * และเก็บชุดล่าสุดของแต่ละวัน (UTC) ย้อนหลัง keepDays วันที่มีการสำรอง ที่เหลือลบ
 */
export function pickBackupsToRemove(newestFirst: string[], keepDays: number, keepRecent = KEEP_RECENT): string[] {
  const days = new Set<string>();
  const remove: string[] = [];
  newestFirst.forEach((file, i) => {
    const day = STAMP.exec(basename(file))?.[2] ?? file;
    const newestOfDay = !days.has(day);
    if (newestOfDay) days.add(day);
    const keep = i < keepRecent || (newestOfDay && days.size <= Math.max(1, keepDays));
    if (!keep) remove.push(file);
  });
  return remove;
}

/** ลบ .part ที่ค้างนาน (เครื่องดับกลางการสำรอง) ของเซฟนี้ */
function removeStaleParts(dir: string, name: string, nowMs: number): void {
  for (const f of readdirSync(dir)) {
    if (!f.endsWith(".sqlite.part")) continue;
    const m = STAMP.exec(f.slice(0, -".part".length));
    if (m === null || m[1] !== name) continue;
    const file = join(dir, f);
    quietly(() => {
      if (nowMs - statSync(file).mtimeMs > STALE_PART_MS) rmSync(file, { force: true });
    });
  }
}

interface BackupJob {
  src: string;
  dir: string;
  name: string;
  target: string;
  /** ปลายทางของสำเนา ยังไม่นับเป็นชุดสำรองจนตรวจผ่าน */
  tmp: string;
  t0: number;
}

/** ขั้นที่ 1: ตั้งชื่อชุดใหม่และเก็บกวาด .part ที่ค้าง */
function startBackup(saveFile: string, dir: string, now: Date): BackupJob {
  const src = resolve(saveFile);
  if (!existsSync(src)) throw new Error(`ไม่พบไฟล์เซฟ ${src}`);
  mkdirSync(dir, { recursive: true });
  const name = baseName(src);
  removeStaleParts(dir, name, Date.now());
  const t0 = Date.now();
  let target = join(dir, `${name}-${stamp(now)}.sqlite`);
  for (let i = 2; existsSync(target); i++) target = join(dir, `${name}-${stamp(now)}-${i}.sqlite`);
  const tmp = `${target}.part`;
  rmSync(tmp, { force: true });
  return { src, dir, name, target, tmp, t0 };
}

/** ขั้นที่ 2 (อ่านทั้งไฟล์): คัดลอกภาพนิ่งไปที่ tmp ในเธรดนี้ */
function copySave(job: BackupJob): void {
  // เปิดอีกการเชื่อมต่อ (เซิร์ฟเวอร์เปิดไฟล์ค้างไว้ได้) · รอล็อกได้ถึง 10 วินาทีถ้ากำลังเขียนอยู่
  const db = new DatabaseSync(job.src, { timeout: 10_000 });
  try {
    db.prepare("VACUUM INTO ?").run(job.tmp);
  } catch (err) {
    quietly(() => rmSync(job.tmp, { force: true }));
    throw err;
  } finally {
    db.close();
  }
}

/** ขั้นที่ 3: รับชุดที่ตรวจแล้ว แล้วค่อยลบชุดเก่า · ชุดเสียห้ามดันชุดดีทิ้ง และห้ามเป็น "latest" ของ beta:restore */
function finishBackup(job: BackupJob, info: ReturnType<typeof inspectSave>, keep: number): BackupResult {
  const { src, dir, name, target, tmp, t0 } = job;
  if (!info.ok) {
    const bad = `${target}.bad`;
    renameSync(tmp, bad);
    for (const f of readdirSync(dir)) {
      const old = join(dir, f);
      if (old !== bad && f.endsWith(".sqlite.bad") && STAMP.exec(f.slice(0, -".bad".length))?.[1] === name) quietly(() => rmSync(old, { force: true }));
    }
    throw new Error(`ชุดสำรองใหม่ตรวจไม่ผ่าน (${info.problem}) · ไม่ลบชุดเก่า · ดูไฟล์ ${bad}`);
  }
  renameSync(tmp, target);
  const removed: string[] = [];
  for (const old of pickBackupsToRemove(listBackups(src, dir), keep)) {
    rmSync(old, { force: true });
    removed.push(old);
  }
  return { file: target, bytes: statSync(target).size, ms: Date.now() - t0, removed, schemaVersion: info.schemaVersion, players: info.players };
}

/**
 * สำรองหนึ่งครั้ง ตรวจชุดใหม่ แล้วค่อยลบชุดเก่าตามรอบวัน (ดู pickBackupsToRemove)
 * ชุดใหม่ตรวจไม่ผ่าน: เปลี่ยนชื่อเป็น .bad (เก็บไว้ชุดเดียว) ไม่ลบชุดเก่า แล้วโยนข้อผิดพลาด
 * หยุดเธรดที่เรียกจนเสร็จ: ใช้กับคำสั่ง beta:backup · เซิร์ฟเวอร์ใช้ backupSaveOffThread
 */
export function backupSave(saveFile: string, dir: string, keep: number, now = new Date()): BackupResult {
  const job = startBackup(saveFile, dir, now);
  copySave(job);
  return finishBackup(job, inspectSafely(job.tmp), keep);
}

// โค้ดของเธรดสำรอง (JavaScript ล้วน รันแบบ eval เหมือน checkpoint-worker.ts จึงไม่ต้องพึ่งตัวแปลง TypeScript ในเธรดใหม่)
// ทำเฉพาะสองงานที่อ่านทั้งไฟล์: VACUUM INTO และ integrity_check · ชื่อไฟล์ การเปลี่ยนชื่อ และการลบชุดเก่าอยู่ที่เธรดเดิม
const COPY_SOURCE = `
const { parentPort, workerData } = require("node:worker_threads");
const { DatabaseSync } = require("node:sqlite");
const text = (err) => String(err && err.message || err);
let failed;
try {
  const db = new DatabaseSync(workerData.src, { timeout: 10000 });
  try {
    db.prepare("VACUUM INTO ?").run(workerData.tmp);
  } finally {
    db.close();
  }
} catch (err) {
  failed = text(err);
}
if (failed !== undefined) {
  parentPort.postMessage({ failed });
} else {
  let integrity;
  try {
    const db = new DatabaseSync(workerData.tmp, { readOnly: true });
    try {
      integrity = String(db.prepare("PRAGMA integrity_check").get().integrity_check);
    } finally {
      db.close();
    }
  } catch (err) {
    integrity = text(err);
  }
  parentPort.postMessage({ integrity });
}
`;

/** คัดลอกและตรวจในเธรดแยก คืนผล integrity_check · undefined = เธรดแยกใช้ไม่ได้ (เปิดไม่ขึ้นหรือตายกลางทาง) */
function copyInWorker(job: BackupJob, source: string): Promise<string | undefined> {
  return new Promise((ok, no) => {
    let worker: Worker;
    try {
      worker = new Worker(source, { eval: true, workerData: { src: job.src, tmp: job.tmp }, execArgv: [] });
    } catch {
      return ok(undefined);
    }
    worker.once("message", (m: { failed?: string; integrity?: string }) => {
      if (m.failed === undefined) return ok(m.integrity);
      quietly(() => rmSync(job.tmp, { force: true }));
      no(new Error(m.failed));
    });
    worker.once("error", () => ok(undefined));
    worker.once("exit", () => ok(undefined));
  });
}

/**
 * (G18.99) สำรองแบบเดียวกับ backupSave แต่งานที่อ่านทั้งไฟล์อยู่ในเธรดแยก เกมเดินต่อระหว่างนั้น
 * VACUUM INTO อ่านแบบ WAL: ไม่ขวางการบันทึกของเกม และได้ภาพนิ่ง ณ จุดเดียวเหมือนเดิม
 * เธรดแยกใช้ไม่ได้ = ทำในเธรดนี้แบบเดิม (สะดุดแต่ยังมีชุดสำรอง)
 */
export async function backupSaveOffThread(saveFile: string, dir: string, keep: number, now = new Date(), source = COPY_SOURCE): Promise<BackupResult> {
  const job = startBackup(saveFile, dir, now);
  const integrity = await copyInWorker(job, source);
  if (integrity !== undefined) return finishBackup(job, inspectSafely(job.tmp, integrity), keep);
  rmSync(job.tmp, { force: true });
  copySave(job);
  return finishBackup(job, inspectSafely(job.tmp), keep);
}

/**
 * รวมข้อมูลใน -wal กลับเข้าไฟล์เซฟแล้วปิด ให้ไฟล์หลักไฟล์เดียวมีข้อมูลครบ (ไม่เหลือ -wal -shm)
 * ยังเหลือ = มีโปรแกรมอื่นเปิดไฟล์อยู่ (ส่วนใหญ่คือเซิร์ฟเวอร์ยังไม่ปิด) → ไม่ทำต่อ
 */
function settleSave(file: string): void {
  let openError: unknown;
  try {
    const db = new DatabaseSync(file, { timeout: 5_000 });
    try {
      db.exec("PRAGMA wal_checkpoint(TRUNCATE)");
    } finally {
      db.close();
    }
  } catch (err) {
    // เซฟเสียจนเปิดไม่ได้ก็ยังกู้ทับได้ ถ้าไม่มี -wal ค้าง (ไฟล์หลักไฟล์เดียวคือทั้งหมด)
    openError = err;
  }
  const left = ["-wal", "-shm"].filter((s) => existsSync(file + s));
  if (left.length === 0) return;
  const names = left.map((s) => basename(file) + s).join(" ");
  if (openError !== undefined) {
    const why = openError instanceof Error ? openError.message : String(openError);
    throw new Error(`เซฟปัจจุบันเปิดไม่ได้ (${why}) และมี ${names} ค้าง: ย้าย ${basename(file)} กับ ${names} ออกไปไว้ที่อื่นเองก่อน แล้วสั่งกู้ใหม่`);
  }
  throw new Error(`ยังมี ${names} หลังรวมข้อมูล: เซิร์ฟเวอร์หรือโปรแกรมอื่นยังเปิดไฟล์เซฟอยู่ ปิดก่อนแล้วสั่งใหม่`);
}

/**
 * กู้คืน (G17.12 แชมป์ 17 ธ.ค. ตามที่ทีม B ตรวจ): ต้องปิดเซิร์ฟเวอร์ก่อน
 * ไฟล์ที่ชื่อเซฟต้องเป็นเซฟที่ใช้ได้ตลอด แม้เครื่องดับหรือโปรแกรมถูกปิดกลางทาง: มีแต่เซฟเดิมหรือเซฟที่กู้ ไม่มีช่วงที่ว่าง
 * 1) ตรวจไฟล์สำรอง 2) คัดลอกเป็น <เซฟ>.restoring แล้วตรวจสำเนา
 * 3) รวม -wal ของเซฟปัจจุบันเข้าไฟล์หลัก (settleSave) แล้ว "คัดลอก" ไปเก็บชื่อ .before-restore-<เวลา>
 * 4) เปลี่ยนชื่อ .restoring ทับชื่อเซฟในขั้นเดียว (rename แทนที่ไฟล์เดิมทันทีทั้ง Windows และ Linux)
 * พังก่อนข้อ 4 = เซฟเดิมอยู่ที่เดิมไม่ถูกแตะ
 */
export function restoreSave(backupFile: string, saveFile: string, now = new Date()): { keptAs: string | undefined; schemaVersion: number; players: number } {
  const src = resolve(backupFile);
  const dst = resolve(saveFile);
  const info = inspectSafely(src);
  if (!info.ok) throw new Error(`ไฟล์สำรองใช้ไม่ได้: ${info.problem}`);
  mkdirSync(dirname(dst), { recursive: true });

  const tmp = `${dst}.restoring`;
  let keptAs: string | undefined;
  try {
    removeDbFiles(tmp); // สำเนาค้างจากครั้งก่อนที่พังกลางทาง
    copyFileSync(src, tmp);
    const copied = inspectSafely(tmp);
    if (!copied.ok) throw new Error(`สำเนาที่คัดลอกมาตรวจไม่ผ่าน: ${copied.problem}`);
    // ตรวจแบบอ่านอย่างเดียวอาจทิ้ง -wal -shm ว่าง ๆ ไว้ข้างสำเนา: ไม่ให้ติดไปกับชื่อเซฟ
    for (const suffix of ["-wal", "-shm"]) rmSync(tmp + suffix, { force: true });

    let aside = `${dst}.before-restore-${stamp(now)}`;
    for (let i = 2; ["", "-wal", "-shm"].some((s) => existsSync(aside + s)); i++) aside = `${dst}.before-restore-${stamp(now)}-${i}`;
    if (existsSync(dst)) {
      settleSave(dst);
      copyFileSync(dst, aside);
      keptAs = aside;
    } else {
      // -wal -shm ที่ไม่มีไฟล์เซฟคู่ ห้ามถูกนำไปใช้กับเซฟที่กู้ (ไม่มีเซฟอยู่แล้ว ย้ายออกได้เลย)
      for (const suffix of ["-wal", "-shm"]) if (existsSync(dst + suffix)) renameSync(dst + suffix, aside + suffix);
    }
    renameSync(tmp, dst);
  } catch (err) {
    quietly(() => removeDbFiles(tmp));
    const copyOfOld = keptAs;
    if (copyOfOld !== undefined) quietly(() => rmSync(copyOfOld, { force: true }));
    throw new Error(`กู้ไม่สำเร็จ เซฟเดิมยังอยู่ที่เดิม (${err instanceof Error ? err.message : err})`, { cause: err });
  }
  return { keptAs, schemaVersion: info.schemaVersion, players: info.players };
}

/**
 * ตรวจก่อนเปิดเซิร์ฟเวอร์ (G17.12): ไม่มีไฟล์เซฟ แต่มีไฟล์ค้างจากการกู้คืน (.restoring / .before-restore-*)
 * = กู้ค้างกลางทางหรือย้ายไฟล์ผิด · เปิดต่อจะได้เซฟว่าง ตัวละครทุกตัวหาย จึงคืนข้อความบอกทางแก้ (ไม่มีปัญหา = undefined)
 */
export function saveLeftoverProblem(saveFile: string): string | undefined {
  const dst = resolve(saveFile);
  if (existsSync(dst)) return undefined;
  const dir = dirname(dst);
  if (!existsSync(dir)) return undefined;
  const name = basename(dst);
  const restoring = `${name}.restoring`;
  const left = readdirSync(dir)
    .filter((f) => f === restoring || (f.startsWith(`${name}.before-restore-`) && !/-(wal|shm)$/.test(f)))
    .sort()
    .reverse()
    .map((f) => ({ file: join(dir, f), info: inspectSafely(join(dir, f)) }));
  if (left.length === 0) return undefined;
  // แนะนำ .restoring ก่อน (ตั้งใจจะกู้ชุดนี้อยู่แล้ว) ถ้าเสียค่อยเป็นเซฟเดิมชุดล่าสุดที่ใช้ได้
  const best = left.find((l) => l.info.ok && basename(l.file) === restoring) ?? left.find((l) => l.info.ok);
  const lines = [
    `ไม่เปิดเซิร์ฟเวอร์: ไม่พบไฟล์เซฟ ${dst}`,
    "แต่มีไฟล์ค้างจากการกู้คืน (กู้ค้างกลางทาง หรือย้ายไฟล์ผิด):",
    ...left.map((l) => `  ${l.file}  ${l.info.ok ? `ใช้ได้ · ผู้เล่น ${l.info.players}` : `เสีย (${l.info.problem})`}`),
    "เปิดต่อตอนนี้จะได้เซฟว่าง ตัวละครทุกตัวหาย · ทางแก้ เลือกอย่างใดอย่างหนึ่ง:",
    "  - กู้จากชุดสำรอง: npm run beta:restore -- latest --yes",
  ];
  if (best !== undefined) {
    const wal = ["-wal", "-shm"].filter((s) => existsSync(best.file + s));
    lines.push(`  - หรือเปลี่ยนชื่อไฟล์ ${basename(best.file)} เป็น ${name}${wal.length > 0 ? ` (และ ${wal.map((s) => basename(best.file) + s).join(" ")} เป็น ${wal.map((s) => name + s).join(" ")})` : ""}`);
  }
  lines.push("แล้วเปิดใหม่: npm run beta -- --no-build");
  return lines.join("\n");
}

/**
 * รอกี่มิลลิวินาทีก่อนสำรองครั้งแรกหลังเปิดเซิร์ฟเวอร์: ชุดล่าสุดยังใหม่กว่ารอบ = รอจนครบรอบนับจากชุดนั้น
 * (เปิดปิดถี่ ๆ จึงไม่สำรองทุกครั้งที่เปิด) · ไม่มีชุดเลยหรือเก่ากว่ารอบ = 1 นาที
 */
export function firstBackupDelayMs(saveFile: string, opts: { dir: string; everyHours: number }, nowMs = Date.now()): number {
  const period = Math.min(opts.everyHours * 3_600_000, MAX_TIMER_MS);
  let newest: number | undefined;
  try {
    const latest = listBackups(saveFile, opts.dir)[0];
    newest = latest === undefined ? undefined : backupTime(latest);
  } catch {
    newest = undefined;
  }
  if (newest === undefined) return FIRST_BACKUP_DELAY_MS;
  // นาฬิกาเครื่องถูกตั้งย้อน (ชุดล่าสุดอยู่ในอนาคต) ก็ไม่รอเกินหนึ่งรอบ
  return Math.min(Math.max(newest + period - nowMs, FIRST_BACKUP_DELAY_MS), period);
}

/**
 * ตั้งเวลาสำรองในเซิร์ฟเวอร์ทุก everyHours ชั่วโมง (ครั้งแรกดู firstBackupDelayMs) · คืนฟังก์ชันหยุด (รอชุดที่กำลังทำให้จบ)
 * ล้มเหลวแล้วเกมยังเล่นต่อได้ แค่บันทึกเหตุไว้ (onResult)
 * (G18.99) ทำในเธรดแยก: ms ใน log "backup" คือเวลาของงาน ไม่ใช่เวลาที่เกมหยุด
 */
export function scheduleBackups(
  saveFile: string,
  opts: { dir: string; everyHours: number; keep: number },
  onResult: (r: { ok: true; result: BackupResult } | { ok: false; error: unknown }) => void,
): () => Promise<void> {
  if (opts.everyHours <= 0) return async () => {};
  const period = Math.min(opts.everyHours * 3_600_000, MAX_TIMER_MS);
  let running: Promise<void> | undefined;
  const run = () => {
    // ชุดก่อนยังไม่เสร็จ: ข้ามรอบนี้ (สองชุดพร้อมกันไม่ได้อะไรเพิ่ม)
    running ??= backupSaveOffThread(saveFile, opts.dir, opts.keep)
      .then((result) => onResult({ ok: true, result }), (error: unknown) => onResult({ ok: false, error }))
      .finally(() => (running = undefined));
  };
  let every: ReturnType<typeof setInterval> | undefined;
  const first = setTimeout(() => {
    run();
    every = setInterval(run, period);
    every.unref();
  }, firstBackupDelayMs(saveFile, opts));
  first.unref();
  return async () => {
    clearTimeout(first);
    if (every !== undefined) clearInterval(every);
    await running;
  };
}

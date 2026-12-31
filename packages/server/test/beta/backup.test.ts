// (G17.8 แชมป์ ทีม F 16 ธ.ค. 2026) สำรองเซฟขณะเปิดใช้งาน หมุนเวียนเก็บ N ชุด และกู้คืนแล้วเซิร์ฟเวอร์อ่านได้จริง
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import fs, { copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, renameSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { syncBuiltinESMExports } from "node:module";
import type { AddressInfo } from "node:net";
import { DatabaseSync } from "node:sqlite";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createDurableServices, SCHEMA_VERSION } from "../../src/persistence/index.ts";
import {
  backupSave,
  backupSaveOffThread,
  inspectSave,
  listBackups,
  pickBackupsToRemove,
  restoreSave,
  saveLeftoverProblem,
  scheduleBackups,
  type BackupResult,
} from "../../src/beta/backup.ts";

const root = fileURLToPath(new URL("../../../../", import.meta.url));
const dir = mkdtempSync(join(tmpdir(), "upclass-backup-"));
after(() => rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 }));

// (G18.27 แชมป์ 18 ธ.ค.) ทุกคำสั่งในไฟล์นี้แยกจากเบต้าที่เปิดเล่นจริงในเครื่องเดียวกัน (toolEnv):
// ไฟล์ค่าตั้งว่างในโฟลเดอร์ชั่วคราวแทน .env · พอร์ตว่างแทน 8080 (beta:restore ถาม /health ที่พอร์ตนี้) · เซฟตั้งต้นในโฟลเดอร์ชั่วคราว
const testEnvFile = join(dir, "test.env");
writeFileSync(testEnvFile, "");
const testPort = await freePort();

/** พอร์ตที่เพิ่งว่าง (ขอจากเครื่องแล้วปิดทันที) */
async function freePort(): Promise<number> {
  const srv = createServer();
  await new Promise<void>((ok) => srv.listen(0, "127.0.0.1", ok));
  const { port } = srv.address() as AddressInfo;
  await new Promise<void>((ok) => srv.close(() => ok()));
  return port;
}

const KEY_A = "backup-test-player-a-0000000000";
const KEY_B = "backup-test-player-b-0000000000";

test("สำรองขณะเซิร์ฟเวอร์เปิดไฟล์อยู่ (WAL) ได้ภาพนิ่งที่ครบ แล้วกู้คืนให้เซิร์ฟเวอร์อ่านตัวละครเดิมได้", async () => {
  const save = join(dir, "live", "beta.sqlite");
  const backups = join(dir, "live", "backups");
  const live = createDurableServices(save);
  const a = await live.save.loadOrCreatePlayer(KEY_A, "ก่อนสำรอง");
  // สำรองระหว่างที่ไฟล์ยังเปิดอยู่ (เหมือนตั้งเวลาในเซิร์ฟเวอร์)
  const r = backupSave(save, backups, 7, new Date(Date.UTC(2026, 11, 16, 3, 4, 5)));
  assert.equal(basename(r.file), "beta-20261216-030405.sqlite");
  assert.ok(r.bytes > 0);
  const info = inspectSave(r.file);
  assert.deepEqual(info, { ok: true, problem: undefined, schemaVersion: SCHEMA_VERSION, players: 1 });
  // หลังสำรอง มีผู้เล่นใหม่ (จะหายเมื่อกู้คืนชุดก่อนหน้า)
  await live.save.loadOrCreatePlayer(KEY_B, "หลังสำรอง");
  await live.save.close();

  const restored = restoreSave(r.file, save, new Date(Date.UTC(2026, 11, 16, 9, 0, 0)));
  assert.equal(restored.players, 1);
  assert.equal(restored.schemaVersion, SCHEMA_VERSION);
  assert.ok(restored.keptAs && existsSync(restored.keptAs), "ไฟล์เดิมต้องเก็บไว้ ไม่ลบ");
  assert.equal(inspectSave(restored.keptAs!).players, 2);

  const again = createDurableServices(save);
  try {
    const back = await again.save.loadOrCreatePlayer(KEY_A, "ชื่ออื่น");
    assert.equal(back.playerId, a.playerId);
    assert.equal(back.name, "ก่อนสำรอง");
    assert.equal(inspectSave(save).players, 1, "ตัวละครที่สร้างหลังสำรองไม่อยู่ในชุดที่กู้");
  } finally {
    await again.save.close();
  }
});

test("หมุนเวียน: เก็บล่าสุด keep ชุด ลบเฉพาะไฟล์ของเซฟนี้ ไม่แตะไฟล์อื่น", async () => {
  const save = join(dir, "rot", "upclass.sqlite");
  const backups = join(dir, "rot", "backups");
  const s = createDurableServices(save);
  await s.save.loadOrCreatePlayer(KEY_A, "หมุนเวียน");
  await s.save.close();
  backupSave(save, backups, 3, new Date(Date.UTC(2026, 11, 1)));
  writeFileSync(join(backups, "notes.txt"), "ของคนอื่น");
  writeFileSync(join(backups, "other-20261201-000000.sqlite"), "เซฟอื่น");
  for (let d = 2; d <= 6; d++) backupSave(save, backups, 3, new Date(Date.UTC(2026, 11, d)));
  const kept = listBackups(save, backups).map((f) => basename(f));
  assert.deepEqual(kept, ["upclass-20261206-000000.sqlite", "upclass-20261205-000000.sqlite", "upclass-20261204-000000.sqlite"]);
  const all = readdirSync(backups).sort();
  assert.ok(all.includes("notes.txt") && all.includes("other-20261201-000000.sqlite"));
  // สองครั้งในวินาทีเดียวกันไม่ทับกัน
  const t = new Date(Date.UTC(2026, 11, 7));
  const x = backupSave(save, backups, 10, t);
  const y = backupSave(save, backups, 10, t);
  assert.notEqual(x.file, y.file);
});

test("กู้คืนจากไฟล์เสียหรือไม่ใช่เซฟเกม: ไม่ยอม และไม่แตะไฟล์ปัจจุบัน", async () => {
  const save = join(dir, "bad", "beta.sqlite");
  const s = createDurableServices(save);
  await s.save.loadOrCreatePlayer(KEY_A, "ยังอยู่");
  await s.save.close();
  const junk = join(dir, "bad", "junk.sqlite");
  writeFileSync(junk, "this is not sqlite at all, just text padding ".repeat(200));
  assert.throws(() => restoreSave(junk, save));
  assert.throws(() => restoreSave(join(dir, "bad", "missing.sqlite"), save), /ไฟล์สำรองใช้ไม่ได้/);
  assert.equal(inspectSave(save).players, 1);
});

// ---- G17.11 / G17.12 (แชมป์ 17 ธ.ค. 2026) ตามที่ทีม B ตรวจ: เปิดปิดถี่ไม่ดันชุดดีทิ้ง · กู้พังกลางทางเซฟเดิมไม่หาย ----

async function makeSave(name: string, label: string): Promise<{ save: string; backups: string }> {
  const save = join(dir, name, "beta.sqlite");
  const s = createDurableServices(save);
  await s.save.loadOrCreatePlayer(KEY_A, label);
  await s.save.close();
  return { save, backups: join(dir, name, "backups") };
}

const at = (day: number, h = 0, m = 0) => new Date(Date.UTC(2026, 11, day, h, m));
const names = (files: string[]) => files.map((f) => basename(f));
/** (G18.99) สำรองตามรอบทำในเธรดแยก: รอจนได้ผลครบ n ครั้ง (setImmediate ไม่ถูกจำลองเวลา) */
async function untilResults(results: unknown[], n: number): Promise<void> {
  const end = performance.now() + 20_000;
  while (results.length < n && performance.now() < end) await new Promise((ok) => setImmediate(ok));
  assert.equal(results.length, n);
}

test("เปิดเซิร์ฟเวอร์ใหม่ขณะชุดล่าสุดยังใหม่: ไม่สำรองตอนเปิด รอจนครบรอบนับจากชุดล่าสุด", async (t) => {
  const { save, backups } = await makeSave("restart", "เปิดปิดถี่");
  backupSave(save, backups, 7, at(17, 8));
  t.mock.timers.enable({ apis: ["setTimeout", "setInterval", "Date"], now: at(17, 9).getTime() });
  const results: { ok: boolean; result?: BackupResult }[] = [];
  const stop = scheduleBackups(save, { dir: backups, everyHours: 24, keep: 7 }, (r) => results.push(r));
  try {
    t.mock.timers.tick(60_000);
    assert.equal(results.length, 0, "ชุดล่าสุดอายุ 1 ชม. ไม่ต้องสำรองตอนเปิด");
    t.mock.timers.tick(22 * 3_600_000);
    assert.equal(results.length, 0, "ยังไม่ครบ 24 ชม. นับจากชุด 08:00");
    t.mock.timers.tick(59 * 60_000);
    await untilResults(results, 1); // ครบ 24 ชม. พอดีแล้วสำรอง
    assert.equal(results[0]!.ok, true);
    assert.equal(basename(results[0]!.result!.file), "beta-20261218-080000.sqlite");
    t.mock.timers.tick(24 * 3_600_000);
    await untilResults(results, 2); // แล้วทุก 24 ชม.
  } finally {
    await stop();
  }
});

test("เปิดเซิร์ฟเวอร์ครั้งแรกหรือชุดล่าสุดเก่ากว่ารอบ: สำรองหลังเปิด 1 นาทีเหมือนเดิม", async (t) => {
  const { save, backups } = await makeSave("first", "ครั้งแรก");
  t.mock.timers.enable({ apis: ["setTimeout", "setInterval", "Date"], now: at(17, 9).getTime() });
  const results: unknown[] = [];
  const stop = scheduleBackups(save, { dir: backups, everyHours: 24, keep: 7 }, (r) => results.push(r));
  try {
    t.mock.timers.tick(60_000);
    await new Promise((ok) => setImmediate(ok));
    assert.equal(results.length, 0, "(G18.99) ถึงเวลาแล้วลูปเกมเดินต่อก่อนชุดเสร็จ = ไม่ได้ทำในเธรดเกม");
    await untilResults(results, 1);
  } finally {
    await stop();
  }
});

test("(G18.99) สำรองตามรอบไม่หยุดเธรดเกม: บันทึกต่อได้ระหว่างนั้น และชุดที่ได้ครบเหมือนแบบเดิม", async () => {
  const { save, backups } = await makeSave("offthread", "นอกเธรด");
  const services = createDurableServices(save);
  try {
    // เซฟใหญ่พอให้การคัดลอกกินเวลาเห็นได้
    const fat = new DatabaseSync(save, { timeout: 5000 });
    fat.exec("CREATE TABLE ballast(x BLOB) STRICT; WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i+1 FROM n WHERE i<6000) INSERT INTO ballast SELECT randomblob(4000) FROM n;");
    fat.close();
    let done = false;
    const running = backupSaveOffThread(save, backups, 7, at(18)).finally(() => (done = true));
    let turns = 0;
    let saved = 0;
    while (!done) {
      await new Promise((ok) => setImmediate(ok));
      if (++turns % 50 === 1) {
        const p = await services.save.loadOrCreatePlayer(`offthread-player-${saved}-0000000000`, `คน${saved}`);
        assert.ok(p.playerId);
        saved++;
      }
    }
    const r = await running;
    assert.ok(turns > 20 && saved > 0, `เธรดเกมเดินต่อ ${turns} รอบ บันทึก ${saved} ครั้ง`);
    const same = backupSave(save, backups, 7, at(18, 1));
    assert.ok(same.ms > 0);
    assert.equal(inspectSave(r.file).ok, true);
    assert.equal(r.schemaVersion, SCHEMA_VERSION);
    assert.ok(r.players >= 2 && r.players <= same.players, "ภาพนิ่ง ณ จุดที่เริ่มคัดลอก");
    assert.deepEqual(readdirSync(backups).filter((f) => f.endsWith(".part")), []);
  } finally {
    await services.save.close();
  }
  assert.equal(existsSync(save + "-wal"), false, "ปิดเกมแล้วไม่เหลือ -wal");
});

test("(G18.99) เธรดสำรองใช้ไม่ได้: ยังได้ชุดสำรองแบบเดิม · ไฟล์เซฟเสีย: โยนเหตุ ไม่เหลือ .part และไม่แตะชุดเก่า", async () => {
  const { save, backups } = await makeSave("noworker", "ไม่มีเธรด");
  const died = await backupSaveOffThread(save, backups, 7, at(18), "process.exit(3)");
  assert.equal(inspectSave(died.file).ok, true);
  const threw = await backupSaveOffThread(save, backups, 7, at(18, 1), "throw new Error('เปิดไม่ขึ้น')");
  assert.equal(inspectSave(threw.file).ok, true);
  const broken = join(dir, "noworker", "broken.sqlite");
  writeFileSync(broken, "ไม่ใช่ฐานข้อมูล".repeat(400));
  await assert.rejects(backupSaveOffThread(broken, backups, 7, at(18, 2)), /not a database/);
  assert.deepEqual(readdirSync(backups).filter((f) => f.endsWith(".part")), []);
  assert.equal(listBackups(save, backups).length, 2);
});

test("(G18.99) เธรดสำรองบอกว่าสำเนาเสีย: เป็น .bad ไม่ลบชุดเก่า · หยุดกลางการสำรอง: รอจนชุดนั้นเสร็จ", async (t) => {
  const { save, backups } = await makeSave("badcopy", "สำเนาเสีย");
  const good = backupSave(save, backups, 7, at(16));
  const bad = `const { workerData: w, parentPort } = require("node:worker_threads"); require("node:fs").copyFileSync(w.src, w.tmp); parentPort.postMessage({ integrity: "row 3 missing" });`;
  await assert.rejects(backupSaveOffThread(save, backups, 1, at(18), bad), /ตรวจไม่ผ่าน.*row 3 missing.*ไม่ลบชุดเก่า/);
  assert.ok(existsSync(good.file));
  assert.equal(readdirSync(backups).filter((f) => f.endsWith(".bad")).length, 1);

  t.mock.timers.enable({ apis: ["setTimeout", "setInterval", "Date"], now: at(19).getTime() });
  const results: { ok: boolean }[] = [];
  const stop = scheduleBackups(save, { dir: backups, everyHours: 24, keep: 7 }, (r) => results.push(r));
  t.mock.timers.tick(60_000);
  assert.equal(results.length, 0, "ยังทำอยู่ในเธรดแยก");
  await stop();
  assert.deepEqual(results.map((r) => r.ok), [true]);
  assert.equal(listBackups(save, backups).length, 2);
});

test("หมุนเวียนตามวัน: ชุดดีของ 10 ธ.ค. ไม่ถูกดันทิ้งโดยการสำรอง 7 ครั้งห่าง 5 นาทีในวันเดียว", async () => {
  const { save, backups } = await makeSave("crashloop", "ชุดดี");
  const good = backupSave(save, backups, 7, at(10, 12));
  for (let i = 0; i < 7; i++) backupSave(save, backups, 7, at(17, 9, i * 5));
  assert.deepEqual(names(listBackups(save, backups)), [
    "beta-20261217-093000.sqlite",
    "beta-20261217-092500.sqlite",
    "beta-20261217-092000.sqlite",
    basename(good.file),
  ]);
});

test("หมุนเวียนตามวัน: เก็บชุดล่าสุดของแต่ละวันย้อนหลัง keep วัน + 3 ชุดล่าสุดเสมอ", () => {
  const files: string[] = [];
  for (let d = 10; d >= 1; d--) for (const h of ["180000", "120000"]) files.push(`beta-202612${String(d).padStart(2, "0")}-${h}.sqlite`);
  const removed = new Set(pickBackupsToRemove(files, 7));
  const kept = files.filter((f) => !removed.has(f));
  assert.deepEqual(kept, [
    "beta-20261210-180000.sqlite",
    "beta-20261210-120000.sqlite",
    "beta-20261209-180000.sqlite",
    "beta-20261208-180000.sqlite",
    "beta-20261207-180000.sqlite",
    "beta-20261206-180000.sqlite",
    "beta-20261205-180000.sqlite",
    "beta-20261204-180000.sqlite",
  ]);
});

test("ชุดสำรองใหม่ตรวจไม่ผ่าน: ไม่ลบชุดเก่าเลย ไม่นับเป็นชุดล่าสุด (ทั้งตัวตั้งเวลาและ beta:backup)", async () => {
  const { save, backups } = await makeSave("badnew", "ชุดดี");
  for (let d = 1; d <= 4; d++) backupSave(save, backups, 7, at(d));
  const before = listBackups(save, backups);
  // เซฟกลายเป็นไฟล์ SQLite ที่ไม่ใช่เซฟเกม (ไม่มีตาราง players)
  for (const suffix of ["", "-wal", "-shm"]) rmSync(save + suffix, { force: true });
  const db = new DatabaseSync(save);
  db.exec("CREATE TABLE other (x INTEGER)");
  db.close();
  assert.throws(() => backupSave(save, backups, 1, at(5)), /ตรวจไม่ผ่าน.*ไม่ลบชุดเก่า/);
  assert.deepEqual(listBackups(save, backups), before);
  assert.ok(existsSync(join(backups, "beta-20261205-000000.sqlite.bad")), "ชุดเสียเก็บไว้ดูสาเหตุ");
  const cli = runTool("beta-backup.mjs", ["--file", save, "--dir", backups, "--keep", "1"]);
  assert.equal(cli.status, 1, cli.stdout + cli.stderr);
  assert.match(cli.stderr, /ไม่ลบชุดเก่า/);
  assert.deepEqual(listBackups(save, backups), before);
  assert.equal(readdirSync(backups).filter((f) => f.endsWith(".bad")).length, 1, "ชุดเสียเก็บแค่ชุดล่าสุด");
});

test("สำรองแล้วเก็บกวาด .part ที่ค้างนานจากเครื่องดับกลางทาง ไม่แตะ .part ที่เพิ่งเริ่ม", async () => {
  const { save, backups } = await makeSave("parts", "กวาด");
  mkdirSync(backups, { recursive: true });
  const stale = join(backups, "beta-20261201-000000.sqlite.part");
  const fresh = join(backups, "beta-20261201-000001.sqlite.part");
  const other = join(backups, "other-20261201-000000.sqlite.part");
  for (const f of [stale, fresh, other]) writeFileSync(f, "ค้าง");
  const old = (Date.now() - 2 * 3_600_000) / 1000;
  utimesSync(stale, old, old);
  utimesSync(other, old, old);
  backupSave(save, backups, 7, at(2));
  assert.equal(existsSync(stale), false);
  assert.equal(existsSync(fresh), true);
  assert.equal(existsSync(other), true, "ไม่แตะไฟล์ของเซฟอื่น");
});

test("กู้คืนแล้วคัดลอกไม่สำเร็จ: เซฟเดิมยังอยู่ที่เดิม ไม่เกิดเซฟว่างตอนเปิดใหม่", async () => {
  const save = join(dir, "rfail", "beta.sqlite");
  const live = createDurableServices(save);
  await live.save.loadOrCreatePlayer(KEY_A, "ต้องไม่หาย");
  const b = backupSave(save, join(dir, "rfail", "backups"), 7, at(16));
  await live.save.loadOrCreatePlayer(KEY_B, "หลังสำรอง");
  await live.save.close();
  // ทำให้ขั้นคัดลอกพัง (แทนดิสก์เต็มหรือ EPERM): มีโฟลเดอร์ชื่อเดียวกับไฟล์พักชั่วคราว
  mkdirSync(`${save}.restoring`);
  assert.throws(() => restoreSave(b.file, save, at(17)), /เซฟเดิมยังอยู่ที่เดิม/);
  assert.ok(existsSync(save), "เซฟเดิมต้องยังอยู่");
  assert.equal(inspectSave(save).players, 2);
  assert.deepEqual(readdirSync(dirname(save)).filter((f) => f.includes("before-restore")), [], "ยังไม่ย้ายอะไรออก");
  rmSync(`${save}.restoring`, { recursive: true });
  // ทางปกติ: กู้ได้ ไม่เหลือไฟล์พัก กู้ซ้ำวินาทีเดียวกันไม่ทับไฟล์เดิมที่ย้ายไว้
  const first = restoreSave(b.file, save, at(17));
  const second = restoreSave(b.file, save, at(17));
  assert.equal(first.players, 1);
  assert.equal(existsSync(`${save}.restoring`), false);
  assert.notEqual(first.keptAs, second.keptAs);
  assert.equal(inspectSave(first.keptAs!).players, 2);
});

/** ค่าตั้งของทุกคำสั่งที่เทสต์นี้เปิด: ตัด UPCLASS_* และ PORT ของเครื่องออก แล้วชี้ทุกอย่างไปที่ของทดสอบ (extra ทับได้) */
function toolEnv(extra: NodeJS.ProcessEnv = {}): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = { ...process.env };
  for (const k of Object.keys(env)) if (k.toUpperCase().startsWith("UPCLASS_") || k.toUpperCase() === "PORT") delete env[k];
  return { ...env, UPCLASS_ENV_FILE: testEnvFile, PORT: String(testPort), UPCLASS_SAVE_FILE: join(dir, "unused", "beta.sqlite"), ...extra };
}

function runTool(script: string, args: string[], extra: NodeJS.ProcessEnv = {}) {
  return spawnSync(process.execPath, [join(root, "tools", script), ...args], { cwd: root, env: toolEnv(extra), encoding: "utf8", timeout: 60_000 });
}

/** แบบไม่บล็อกเธรดเทสต์: เซิร์ฟเวอร์ปลอมในเทสต์ตอบ /health ได้ระหว่างรอ */
function runToolAsync(script: string, args: string[], extra: NodeJS.ProcessEnv = {}): Promise<{ status: number | null; stdout: string; stderr: string }> {
  return new Promise((ok, fail) => {
    const child = spawn(process.execPath, [join(root, "tools", script), ...args], { cwd: root, env: toolEnv(extra) });
    let stdout = "";
    let stderr = "";
    child.stdout.setEncoding("utf8").on("data", (d: string) => (stdout += d));
    child.stderr.setEncoding("utf8").on("data", (d: string) => (stderr += d));
    const timer = setTimeout(() => child.kill(), 60_000);
    child.on("error", fail);
    child.on("close", (status) => {
      clearTimeout(timer);
      ok({ status, stdout, stderr });
    });
  });
}

test("beta:restore รับ --dir และไม่เอาค่าของ --port ไปเป็นชื่อไฟล์สำรอง", async () => {
  const { save } = await makeSave("cli", "กู้ผ่านคำสั่ง");
  const elsewhere = join(dir, "cli-elsewhere");
  const b = backupSave(save, elsewhere, 7, at(16));
  const plan = runTool("beta-restore.mjs", ["--file", save, "--dir", elsewhere, "latest"]);
  assert.equal(plan.status, 0, plan.stdout + plan.stderr);
  assert.ok(plan.stdout.includes(basename(b.file)), plan.stdout);
  assert.match(plan.stdout, /ยังไม่ได้กู้/);

  // ไม่ใส่ --dir = โฟลเดอร์ backups ข้างไฟล์ที่ระบุด้วย --file · --port มาก่อนชื่อชุด
  const near = backupSave(save, join(dirname(save), "backups"), 7, at(17));
  const viaPort = runTool("beta-restore.mjs", ["--port", String(testPort), "--file", save, "latest"]);
  assert.equal(viaPort.status, 0, viaPort.stdout + viaPort.stderr);
  assert.ok(viaPort.stdout.includes(basename(near.file)), viaPort.stdout);

  const done = runTool("beta-restore.mjs", ["--file", save, "--dir", elsewhere, "--port", String(testPort), "latest", "--yes"]);
  assert.equal(done.status, 0, done.stdout + done.stderr);
  assert.match(done.stdout, /กู้คืนแล้ว/);
  assert.equal(inspectSave(save).players, 1);
});

// ---- G17.12 รอบสอง (แชมป์ 17 ธ.ค. ตามที่ทีม B ตรวจซ้ำ): ถูกปิดกลางการกู้ = ชื่อเซฟต้องยังเป็นเซฟที่ใช้ได้ ----

// ของจริงไว้ใช้ตอนตรวจ (ระหว่างทดสอบ fs.* ถูกห่อ)
const realCopy = fs.copyFileSync;
const realRm = fs.rmSync;

/** ห่อ renameSync copyFileSync rmSync ให้ตรวจก่อนและหลังทุกครั้ง = ทุกจุดที่เครื่องอาจดับหรือโปรแกรมถูกปิด */
function atEveryFileStep(check: (step: string) => void, run: () => void): number {
  const fsAny = fs as unknown as Record<string, (...args: unknown[]) => unknown>;
  const names = ["renameSync", "copyFileSync", "rmSync"];
  const orig = new Map(names.map((n) => [n, fsAny[n]!]));
  let steps = 0;
  for (const n of names) {
    fsAny[n] = (...args: unknown[]) => {
      const what = `${n}(${args.filter((a) => typeof a === "string").map((a) => basename(a as string)).join(" → ")})`;
      check(`ก่อน ${what}`);
      const r = orig.get(n)!(...args);
      steps++;
      check(`หลัง ${what}`);
      return r;
    };
  }
  syncBuiltinESMExports();
  try {
    run();
  } finally {
    for (const [n, fn] of orig) fsAny[n] = fn;
    syncBuiltinESMExports();
  }
  return steps;
}

test("ถูกปิดกลางการกู้ตรงไหนก็ตาม: ชื่อเซฟมีเซฟที่ใช้ได้เสมอ (เซฟเดิมหรือชุดที่กู้) ไม่มีช่วงที่ไม่มีเซฟ", async () => {
  const save = join(dir, "crash", "beta.sqlite");
  const live = createDurableServices(save);
  await live.save.loadOrCreatePlayer(KEY_A, "ก่อนสำรอง");
  const b = backupSave(save, join(dir, "crash", "backups"), 7, at(16));
  await live.save.loadOrCreatePlayer(KEY_B, "หลังสำรอง");
  await live.save.close();
  const probe = join(dir, "crash-probe.sqlite");
  const problems: string[] = [];
  const seen: number[] = [];
  const check = (step: string) => {
    if (!existsSync(save)) {
      problems.push(`${step}: ไม่มีไฟล์เซฟ`);
      return;
    }
    // ตรวจจากสำเนา ไม่เปิดไฟล์เซฟเอง (ไม่ทิ้ง -wal -shm ข้างเซฟระหว่างทาง)
    realCopy(save, probe);
    const info = inspectSave(probe);
    for (const s of ["", "-wal", "-shm"]) realRm(probe + s, { force: true });
    if (!info.ok || (info.players !== 1 && info.players !== 2)) problems.push(`${step}: เซฟใช้ไม่ได้ (${info.problem ?? `ผู้เล่น ${info.players}`})`);
    else if (seen.at(-1) !== info.players) seen.push(info.players);
  };
  const steps = atEveryFileStep(check, () => {
    restoreSave(b.file, save, at(17));
  });
  assert.ok(steps >= 3, `ห่อได้ ${steps} ขั้น`);
  assert.deepEqual(problems, []);
  assert.deepEqual(seen, [2, 1], "เซฟเดิม (2 คน) แล้วเปลี่ยนเป็นชุดที่กู้ (1 คน) ในขั้นเดียว");
  assert.equal(existsSync(`${save}.restoring`), false);
  assert.equal(existsSync(`${save}-wal`), false, "ไม่มี -wal เก่าติดมากับเซฟที่กู้");
});

test("ถูกปิดตอนเปลี่ยนชื่อ .restoring ทับเซฟ (ตามที่ทีม B ลอง): เซฟเดิมยังอยู่ ไม่มีไฟล์ไหนหาย", async () => {
  const save = join(dir, "kill", "beta.sqlite");
  const live = createDurableServices(save);
  await live.save.loadOrCreatePlayer(KEY_A, "ก่อนสำรอง");
  const b = backupSave(save, join(dir, "kill", "backups"), 7, at(16));
  await live.save.loadOrCreatePlayer(KEY_B, "หลังสำรอง");
  await live.save.close();
  const fsAny = fs as unknown as Record<string, (...args: unknown[]) => unknown>;
  const realRename = fsAny.renameSync!;
  let killedState: { save: boolean; players: number; files: string[] } | undefined;
  fsAny.renameSync = (from: unknown, to: unknown) => {
    if (to === save && String(from).endsWith(".restoring")) {
      // สภาพไฟล์ ณ วินาทีที่ถูกปิด (ก่อนเปลี่ยนชื่อ) แล้วหยุดตรงนี้
      killedState = { save: existsSync(save), players: existsSync(save) ? inspectSave(save).players : 0, files: readdirSync(dirname(save)).sort() };
      throw new Error("ถูกปิด");
    }
    return realRename(from, to);
  };
  syncBuiltinESMExports();
  try {
    assert.throws(() => restoreSave(b.file, save, at(17)), /เซฟเดิมยังอยู่ที่เดิม/);
  } finally {
    fsAny.renameSync = realRename;
    syncBuiltinESMExports();
  }
  assert.ok(killedState, "ต้องไปถึงขั้นเปลี่ยนชื่อ");
  assert.equal(killedState.save, true, `ตอนถูกปิดต้องมีเซฟ: ${killedState.files.join(" ")}`);
  assert.equal(killedState.players, 2);
  assert.equal(saveLeftoverProblem(save), undefined, "มีเซฟ = เปิดเซิร์ฟเวอร์ได้ตามปกติ");
  assert.equal(inspectSave(save).players, 2);
});

test("กู้ขณะเซิร์ฟเวอร์ยังเปิดไฟล์เซฟอยู่: ไม่ทำ (ยังมี -wal) เซฟไม่ถูกแตะ", async () => {
  const save = join(dir, "busy", "beta.sqlite");
  const live = createDurableServices(save);
  try {
    await live.save.loadOrCreatePlayer(KEY_A, "ยังเล่นอยู่");
    const b = backupSave(save, join(dir, "busy", "backups"), 7, at(16));
    await live.save.loadOrCreatePlayer(KEY_B, "ยังเล่นอยู่ 2");
    assert.throws(() => restoreSave(b.file, save, at(17)), /ยังเปิดไฟล์เซฟอยู่/);
    assert.equal(existsSync(`${save}.restoring`), false);
    assert.deepEqual(readdirSync(dirname(save)).filter((f) => f.includes("before-restore")), []);
  } finally {
    await live.save.close();
  }
  assert.equal(inspectSave(save).players, 2);
});

test("กู้ทับเซฟที่เสียจนเปิดไม่ได้: กู้ได้ และเก็บไฟล์เสียไว้ข้าง ๆ", async () => {
  const { save, backups } = await makeSave("broken", "ชุดดี");
  const b = backupSave(save, backups, 7, at(16));
  for (const s of ["", "-wal", "-shm"]) rmSync(save + s, { force: true });
  writeFileSync(save, "not a database ".repeat(500));
  const r = restoreSave(b.file, save, at(17));
  assert.equal(inspectSave(save).players, 1);
  assert.ok(r.keptAs && existsSync(r.keptAs));
});

test("เปิดเซิร์ฟเวอร์ตอนเซฟหายแต่มีไฟล์ค้างจากการกู้คืน: ไม่เปิด บอกทางแก้ (npm run beta และเปิดตรง)", async () => {
  const { save } = await makeSave("guard", "ห้ามหาย");
  assert.equal(saveLeftoverProblem(save), undefined, "มีเซฟ = เปิดได้");
  assert.equal(saveLeftoverProblem(join(dir, "guard-first", "beta.sqlite")), undefined, "เปิดครั้งแรก ไม่มีอะไรค้าง = เปิดได้");
  // สภาพที่โค้ดรุ่นก่อนทิ้งไว้เมื่อถูกปิดกลางการกู้ (หรือย้ายไฟล์ผิดเอง)
  const aside = `${save}.before-restore-20261217-090000`;
  renameSync(save, aside);
  const p1 = saveLeftoverProblem(save)!;
  assert.match(p1, /ไม่เปิดเซิร์ฟเวอร์/);
  assert.match(p1, /npm run beta:restore -- latest --yes/);
  assert.match(p1, /เปลี่ยนชื่อไฟล์ beta\.sqlite\.before-restore-20261217-090000 เป็น beta\.sqlite/);
  // มี .restoring ที่ใช้ได้: แนะนำชุดนั้น (ตั้งใจจะกู้อยู่แล้ว) · .restoring เสีย: แนะนำเซฟเดิม
  copyFileSync(aside, `${save}.restoring`);
  assert.match(saveLeftoverProblem(save)!, /เปลี่ยนชื่อไฟล์ beta\.sqlite\.restoring เป็น beta\.sqlite/);
  writeFileSync(`${save}.restoring`, "ครึ่ง ๆ กลาง ๆ");
  assert.match(saveLeftoverProblem(save)!, /เปลี่ยนชื่อไฟล์ beta\.sqlite\.before-restore-20261217-090000 เป็น beta\.sqlite/);

  const env = { UPCLASS_SAVE_FILE: save, UPCLASS_OPEN_BETA: "1" };
  const check = runTool("beta-start.mjs", ["--check"], env);
  assert.equal(check.status, 1, check.stdout + check.stderr);
  assert.ok(check.stdout.includes(`อ่านค่าตั้งจาก ${testEnvFile}`), check.stdout);
  assert.match(check.stderr, /\[beta\] ไม่เปิดเซิร์ฟเวอร์/);
  // เปิดเซิร์ฟเวอร์ตรง (ไม่ผ่าน npm run beta) ก็ไม่สร้างเซฟว่าง
  const direct = spawnSync(process.execPath, ["--import", "tsx", join(root, "packages/server/src/index.ts")], {
    cwd: root,
    env: toolEnv({ ...env, UPCLASS_ENV: "production", UPCLASS_HOST: "127.0.0.1", UPCLASS_BACKUP_EVERY_HOURS: "0" }),
    encoding: "utf8",
    timeout: 30_000,
  });
  assert.equal(direct.status, 1, direct.stdout + direct.stderr);
  assert.match(direct.stderr, /\[beta\] ไม่เปิดเซิร์ฟเวอร์/);
  assert.equal(existsSync(save), false, "ต้องไม่สร้างเซฟว่าง");
});

test("beta:restore ถาม /health ที่พอร์ตของค่าตั้ง (ในเทสต์ = พอร์ตทดสอบ ไม่ใช่ 8080): ยังตอบอยู่ = ไม่กู้ เซฟเดิมไม่เปลี่ยน", async () => {
  const save = join(dir, "alive", "beta.sqlite");
  const live = createDurableServices(save);
  await live.save.loadOrCreatePlayer(KEY_A, "สำรองไว้");
  backupSave(save, join(dir, "alive", "backups"), 7, at(16));
  await live.save.loadOrCreatePlayer(KEY_B, "ยังเล่นอยู่");
  await live.save.close();
  const asked: string[] = [];
  const srv = createServer((req, res) => {
    asked.push(`${req.method} ${req.url}`);
    res.writeHead(200, { "Content-Type": "application/json" }).end('{"ok":true}');
  });
  await new Promise<void>((ok) => srv.listen(0, "127.0.0.1", ok));
  const port = (srv.address() as AddressInfo).port;
  try {
    const r = await runToolAsync("beta-restore.mjs", ["--file", save, "latest", "--yes"], { PORT: String(port) });
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.ok(r.stderr.includes(`ยังเปิดอยู่ที่พอร์ต ${port}`), r.stderr);
  } finally {
    await new Promise<void>((ok) => srv.close(() => ok()));
  }
  assert.deepEqual(asked, ["GET /health"], "ถามแค่ /health ครั้งเดียว");
  assert.equal(inspectSave(save).players, 2, "ไม่กู้ทับ");
  assert.deepEqual(readdirSync(dirname(save)).filter((f) => f.includes("before-restore")), []);
});

test("UPCLASS_ENV_FILE: คำสั่งเบต้าอ่านไฟล์ที่ชี้แทน .env · ชี้ไฟล์ที่ไม่มี = หยุด ไม่ไปใช้ค่าอื่น", async () => {
  const { save } = await makeSave("envfile", "ค่าตั้งแยก");
  const fromFile = join(dir, "envfile-backups");
  const custom = join(dir, "custom.env");
  writeFileSync(custom, `UPCLASS_BACKUP_DIR=${fromFile.replaceAll("\\", "/")}\n`);
  const list = runTool("beta-backup.mjs", ["--file", save, "--list"], { UPCLASS_ENV_FILE: custom });
  assert.equal(list.status, 0, list.stdout + list.stderr);
  assert.ok(list.stdout.includes(fromFile), list.stdout);
  const missing = runTool("beta-backup.mjs", ["--file", save, "--list"], { UPCLASS_ENV_FILE: join(dir, "no-such.env") });
  assert.equal(missing.status, 1, missing.stdout + missing.stderr);
  assert.match(missing.stderr, /ไม่พบไฟล์ค่าตั้ง/);
});

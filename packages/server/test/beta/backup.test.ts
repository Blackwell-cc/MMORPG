// (G17.8 แชมป์ ทีม F 16 ธ.ค. 2026) สำรองเซฟขณะเปิดใช้งาน หมุนเวียนเก็บ N ชุด และกู้คืนแล้วเซิร์ฟเวอร์อ่านได้จริง
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createDurableServices, SCHEMA_VERSION } from "../../src/persistence/index.ts";
import { backupSave, inspectSave, listBackups, pickBackupsToRemove, restoreSave, scheduleBackups, type BackupResult } from "../../src/beta/backup.ts";

const root = fileURLToPath(new URL("../../../../", import.meta.url));
const dir = mkdtempSync(join(tmpdir(), "upclass-backup-"));
after(() => rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 }));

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
    assert.equal(results.length, 1, "ครบ 24 ชม. พอดีแล้วสำรอง");
    assert.equal(results[0]!.ok, true);
    assert.equal(basename(results[0]!.result!.file), "beta-20261218-080000.sqlite");
    t.mock.timers.tick(24 * 3_600_000);
    assert.equal(results.length, 2, "แล้วทุก 24 ชม.");
  } finally {
    stop();
  }
});

test("เปิดเซิร์ฟเวอร์ครั้งแรกหรือชุดล่าสุดเก่ากว่ารอบ: สำรองหลังเปิด 1 นาทีเหมือนเดิม", async (t) => {
  const { save, backups } = await makeSave("first", "ครั้งแรก");
  t.mock.timers.enable({ apis: ["setTimeout", "setInterval", "Date"], now: at(17, 9).getTime() });
  const results: unknown[] = [];
  const stop = scheduleBackups(save, { dir: backups, everyHours: 24, keep: 7 }, (r) => results.push(r));
  try {
    t.mock.timers.tick(60_000);
    assert.equal(results.length, 1);
  } finally {
    stop();
  }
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

function runTool(script: string, args: string[]) {
  const env: NodeJS.ProcessEnv = { ...process.env };
  for (const k of Object.keys(env)) if (k.startsWith("UPCLASS_") || k === "PORT") delete env[k];
  return spawnSync(process.execPath, [join(root, "tools", script), ...args], { cwd: root, env, encoding: "utf8", timeout: 60_000 });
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
  const viaPort = runTool("beta-restore.mjs", ["--port", "1", "--file", save, "latest"]);
  assert.equal(viaPort.status, 0, viaPort.stdout + viaPort.stderr);
  assert.ok(viaPort.stdout.includes(basename(near.file)), viaPort.stdout);

  const done = runTool("beta-restore.mjs", ["--file", save, "--dir", elsewhere, "--port", "1", "latest", "--yes"]);
  assert.equal(done.status, 0, done.stdout + done.stderr);
  assert.match(done.stdout, /กู้คืนแล้ว/);
  assert.equal(inspectSave(save).players, 1);
});

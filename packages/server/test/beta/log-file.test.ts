// (G17.22 แชมป์ ทีม F 19 ธ.ค. 2026) บันทึกเหตุการณ์ของเบต้าลงไฟล์รายวันด้วย: บรรทัดเดียวกับ stdout ตัดรหัสเชิญเหมือนเดิม
// เขียนพลาดไม่ทำให้เกมล้ม นับใน /health · ใช้โฟลเดอร์ชั่วคราวทั้งหมด ไม่เปิดเซิร์ฟเวอร์
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { BetaLogFile, betaLogFileName, removeOldBetaLogs } from "../../src/beta/log-file.ts";
import { freeSpaceOf, LOW_DISK_REPEAT_MS, watchSaveDrive } from "../../src/beta/save-watch.ts";
import { noteSaveError, resetSaveHealthForTest } from "../../src/persistence/save-health.ts";
import { betaLog, betaLogFileStats, enableBetaLog, setBetaLogFile } from "../../src/beta/log.ts";
import { readBetaConfig } from "../../src/beta/config.ts";
import { startBetaRuntime } from "../../src/beta/runtime.ts";
import { healthBody } from "../../src/beta/http.ts";

const dir = mkdtempSync(join(tmpdir(), "upclass-logfile-"));
after(() => rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 }));

const fileLines = (f: string) => readFileSync(f, "utf8").split("\n").filter(Boolean);

test("betaLog เขียนบรรทัดเดียวกันลง stdout และไฟล์ server-YYYY-MM-DD.log ต่อท้ายของเดิม · รหัสเชิญและ IP เต็มยังถูกตัด", async () => {
  const logDir = join(dir, "same");
  const now = () => new Date(2026, 11, 19, 1, 2, 3);
  const file = join(logDir, "server-2026-12-19.log");
  assert.equal(betaLogFileName(now()), "server-2026-12-19.log");
  const sink = new BetaLogFile(logDir, { now });
  const stdout: string[] = [];
  enableBetaLog((line) => stdout.push(line));
  setBetaLogFile(sink);
  try {
    betaLog("start", { version: "t" });
    await sink.close();
    const firstRun = fileLines(file);
    betaLog("drop", { room: "field", name: "เพื่อนเอ", closeCode: 1006 });
    betaLog("join-rejected", { room: "invite-check", reason: "invite-wrong", code: "UPC-TEST-AAAA", ip: "203.0.113.9", net: "203.0.x.x" });
    await sink.close();
    const lines = fileLines(file);
    assert.equal(firstRun.length, 1);
    assert.deepEqual(lines, stdout, "ไฟล์ตรงกับ stdout ทุกตัวอักษร");
    assert.match(lines[1]!, /"closeCode":1006/);
    const text = readFileSync(file, "utf8");
    assert.equal(text.includes("UPC-TEST"), false, "รหัสเชิญไม่ลงไฟล์");
    assert.equal(text.includes("203.0.113.9"), false, "IP เต็มไม่ลงไฟล์");
    assert.deepEqual(betaLogFileStats(), { lines: 3, errors: 0, dropped: 0 });
  } finally {
    setBetaLogFile(null);
    enableBetaLog(null);
  }
  assert.equal(betaLogFileStats(), undefined);
  // เปิดเซิร์ฟเวอร์ใหม่ในวันเดียวกัน (ไฟล์มีอยู่แล้ว): ต่อท้าย ไม่ทับ
  const again = new BetaLogFile(logDir, { now });
  again.write('{"ev":"start","again":true}');
  await again.close();
  assert.equal(fileLines(file).length, 4);
});

test("ขึ้นวันใหม่ (เวลาเครื่อง) = ไฟล์ใหม่ · หลายบรรทัดติดกันยังเรียงตามลำดับ", async () => {
  const logDir = join(dir, "days");
  let t = new Date(2026, 11, 19, 23, 59, 0);
  const sink = new BetaLogFile(logDir, { now: () => t });
  for (let i = 0; i < 50; i++) sink.write(JSON.stringify({ i }));
  t = new Date(2026, 11, 20, 0, 0, 1);
  for (let i = 50; i < 53; i++) sink.write(JSON.stringify({ i }));
  await sink.close();
  const day1 = fileLines(join(logDir, "server-2026-12-19.log")).map((l) => (JSON.parse(l) as { i: number }).i);
  const day2 = fileLines(join(logDir, "server-2026-12-20.log")).map((l) => (JSON.parse(l) as { i: number }).i);
  assert.deepEqual(day1, Array.from({ length: 50 }, (_, i) => i));
  assert.deepEqual(day2, [50, 51, 52]);
  assert.deepEqual(sink.stats(), { lines: 53, errors: 0, dropped: 0 });
});

test("เขียนไฟล์ไม่ได้: ไม่โยนข้อผิดพลาด stdout ยังได้ครบ นับ errors/dropped พักแล้วลองใหม่ได้", async () => {
  const blocker = join(dir, "blocker");
  writeFileSync(blocker, "ไฟล์ที่ขวางชื่อโฟลเดอร์");
  let t = new Date(2026, 11, 19, 12, 0, 0);
  const sink = new BetaLogFile(join(blocker, "logs"), { now: () => t, retryMs: 1000 });
  const stdout: string[] = [];
  enableBetaLog((line) => stdout.push(line));
  setBetaLogFile(sink);
  try {
    assert.doesNotThrow(() => betaLog("drop", { room: "field", closeCode: 1001 }));
    await sink.close();
    assert.equal(sink.errors, 1);
    assert.equal(sink.lines, 0);
    assert.equal(sink.dropped, 1);
    // ระหว่างพัก: ทิ้งและนับทันที ไม่แตะดิสก์
    betaLog("leave", { room: "field", closeCode: 1001 });
    assert.equal(sink.dropped, 2);
    assert.equal(stdout.length, 2, "stdout ไม่สนใจปัญหาของไฟล์");
    assert.deepEqual(healthBody({ production: true, version: "t" }, Date.now()).logFile, { lines: 0, errors: 1, dropped: 2 });
    // พ้นช่วงพักและทางกลับมาใช้ได้: เขียนต่อ
    rmSync(blocker);
    t = new Date(t.getTime() + 2000);
    betaLog("reconnect", { room: "field" });
    await sink.close();
    assert.equal(sink.lines, 1);
    assert.match(readFileSync(join(blocker, "logs", "server-2026-12-19.log"), "utf8"), /"ev":"reconnect"/);
  } finally {
    setBetaLogFile(null);
    enableBetaLog(null);
  }
});

test("ดิสก์ช้าจนคิวเกินเพดาน: ทิ้งบรรทัดใหม่และนับ ไม่กินหน่วยความจำ · flushSync เขียนที่ค้างทันที", async () => {
  const logDir = join(dir, "cap");
  const now = () => new Date(2026, 11, 19, 12, 0, 0);
  const capped = new BetaLogFile(logDir, { now, maxQueuedBytes: 100 });
  for (let i = 0; i < 10; i++) capped.write(`{"line":${i},"pad":"xxxxxxxxxxxxxxx"}`);
  assert.ok(capped.dropped > 0, "เกินเพดานต้องทิ้ง");
  await capped.close();
  assert.equal(capped.lines + capped.dropped, 10);
  assert.equal(fileLines(join(logDir, "server-2026-12-19.log")).length, capped.lines);

  const crashDir = join(dir, "crash");
  const sink = new BetaLogFile(crashDir, { now });
  for (let i = 0; i < 3; i++) sink.write(`{"crash":${i}}`);
  sink.flushSync();
  const right = readFileSync(join(crashDir, "server-2026-12-19.log"), "utf8");
  assert.match(right, /"crash":1/);
  assert.match(right, /"crash":2/);
  await sink.close();
  assert.equal(fileLines(join(crashDir, "server-2026-12-19.log")).length, 3);
});

test("โหมดจริง: startBetaRuntime เขียนไฟล์ในโฟลเดอร์ของเซฟ (หรือ UPCLASS_LOG_DIR) ทั้งบรรทัดเปิดและปิด · /health มีตัวนับ ไม่มีที่อยู่ไฟล์", async () => {
  const saveFile = join(dir, "rt", "beta.sqlite");
  const base = { UPCLASS_ENV: "production", UPCLASS_INVITE_CODES: "TESTCODE1234", UPCLASS_SAVE_FILE: saveFile, UPCLASS_BACKUP_EVERY_HOURS: "0" };
  assert.equal(readBetaConfig(base).logDir, join(dir, "rt"));
  assert.equal(readBetaConfig({ ...base, UPCLASS_LOG_DIR: join(dir, "elsewhere") }).logDir, join(dir, "elsewhere"));
  const cfg = readBetaConfig({ ...base, UPCLASS_LOG_DIR: join(dir, "rt-logs") });
  const stdout: string[] = [];
  enableBetaLog((line) => stdout.push(line));
  try {
    const stop = startBetaRuntime(cfg, saveFile);
    betaLog("drop", { room: "field", closeCode: 4010 });
    const health = healthBody({ production: true, version: "t" }, Date.now());
    assert.ok(health.logFile, "/health มี logFile");
    assert.deepEqual(Object.keys(health.logFile as object).sort(), ["dropped", "errors", "lines"]);
    await stop();
    assert.equal(betaLogFileStats(), undefined, "ปิดแล้วเลิกเขียนไฟล์");
    assert.equal(healthBody({ production: true, version: "t" }, Date.now()).logFile, undefined);
  } finally {
    setBetaLogFile(null);
    enableBetaLog(null);
  }
  const files = readdirSync(join(dir, "rt-logs")).filter((f) => /^server-\d{4}-\d{2}-\d{2}\.log$/.test(f));
  assert.equal(files.length, 1);
  const evs = files.flatMap((f) => fileLines(join(dir, "rt-logs", f))).map((l) => (JSON.parse(l) as { ev: string }).ev);
  assert.deepEqual(evs.filter((ev) => ev !== "disk-low"), ["start", "drop", "stop"]);
  assert.equal(existsSync(saveFile), false, "ไม่แตะไฟล์เซฟ");
});

test("G17.48 ลบเฉพาะไฟล์ server-YYYY-MM-DD.log ที่เก่ากว่า 14 วัน ตอนเปิดเซิร์ฟเวอร์", async () => {
  const logDir = join(dir, "old");
  mkdirSync(join(logDir, "server-2026-01-01.log"), { recursive: true });
  const now = new Date(2026, 11, 28, 9, 0, 0);
  const keep = ["server-2026-12-14.log", "server-2026-12-28.log", "server-2027-01-01.log", "server-2026-01-02.log.txt", "my-server-2026-01-02.log", "server-20260102.log", "beta.sqlite"];
  for (const f of [...keep, "server-2026-12-13.log", "server-2025-12-31.log"]) writeFileSync(join(logDir, f), "x");
  assert.equal(removeOldBetaLogs(logDir, now), 2);
  assert.deepEqual(readdirSync(logDir).sort(), [...keep, "server-2026-01-01.log"].sort(), "โฟลเดอร์และชื่ออื่นไม่แตะ");
  assert.equal(removeOldBetaLogs(join(dir, "no-such-folder"), now), 0);

  // ต่อสายไว้ใน startBetaRuntime จริง
  const saveFile = join(dir, "old-rt", "beta.sqlite");
  mkdirSync(join(dir, "old-rt"));
  writeFileSync(join(dir, "old-rt", "server-2020-01-01.log"), "x");
  enableBetaLog(() => {});
  try {
    await startBetaRuntime(readBetaConfig({ UPCLASS_ENV: "production", UPCLASS_INVITE_CODES: "TESTCODE1234", UPCLASS_SAVE_FILE: saveFile, UPCLASS_BACKUP_EVERY_HOURS: "0" }), saveFile)();
  } finally {
    enableBetaLog(null);
  }
  assert.equal(existsSync(join(dir, "old-rt", "server-2020-01-01.log")), false);
});

test("G17.43 /health บอกว่าบันทึกเซฟได้ไหมและที่ว่าง (ไม่มีที่อยู่ไฟล์ ok เดิมไม่เปลี่ยน) · เหลือไม่ถึง 1 GB บันทึก disk-low ไม่ถี่กว่า 10 นาที", async () => {
  const health = () => healthBody({ production: true, version: "t" }, Date.now()) as { ok: boolean; save: Record<string, unknown> };
  assert.deepEqual(health().save, { ok: true });
  assert.ok((freeSpaceOf(join(dir, "x.sqlite")) ?? 0) > 0, "อ่านที่ว่างจริงได้");
  assert.equal(freeSpaceOf(join(dir, "no", "folder", "x.sqlite")), undefined);

  let now = 1_000_000;
  let free = 5 * 1024 ** 3;
  const lines: string[] = [];
  enableBetaLog((line) => lines.push(line));
  const stop = watchSaveDrive(join(dir, "x.sqlite"), { free: () => free, now: () => now, everyMs: 5 });
  const wait = () => new Promise((r) => setTimeout(r, 40));
  try {
    assert.deepEqual(health().save, { ok: true, freeMB: 5120 });
    free = 700 * 1048576 + 5;
    await wait();
    assert.equal(health().save.freeMB, 700);
    assert.equal(lines.length, 1, "หนึ่งบรรทัด");
    assert.match(lines[0]!, /"ev":"disk-low","freeMB":700,"limitMB":1024/);
    now += LOW_DISK_REPEAT_MS - 1;
    await wait();
    assert.equal(lines.length, 1);
    now += 1;
    await wait();
    assert.equal(lines.length, 2, "ยังเหลือน้อยหลัง 10 นาที = เตือนอีกครั้ง");

    noteSaveError("reward", new Error("C:/upclass-beta/secret.sqlite is full"));
    const h = health();
    assert.equal(h.ok, true, "beta-update และ beta-smoke ใช้ ok นี้");
    assert.deepEqual(h.save, { ok: false, failingSec: 0, freeMB: 700 });
    assert.equal(/upclass-beta|sqlite|reward/.test(JSON.stringify(h)), false);
  } finally {
    stop();
    resetSaveHealthForTest();
    enableBetaLog(null);
  }
  assert.deepEqual(health().save, { ok: true });
});

// (G17.44 แชมป์ 28 ธ.ค. 2026) เซิร์ฟเวอร์ล้มเอง = บันทึก จบด้วยรหัส 75 แล้วตัวเฝ้าเปิดใหม่ · ถูกสั่งหยุด = ไม่เปิดใหม่
// ใช้โฟลเดอร์ชั่วคราวและพอร์ตว่างทั้งหมด ไม่แตะเซฟหรือพอร์ตของเกมจริง
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { EventEmitter } from "node:events";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { armCrashGuard, CRASH_EXIT_CODE } from "../../src/beta/crash-guard.ts";
import { lockHolder, lockPathFor, pidAlive } from "../../src/persistence/save-lock.ts";
import { freePort } from "../rooms/boot-free-port.ts";

const root = fileURLToPath(new URL("../../../../", import.meta.url));
interface KeepTool {
  shouldRestart(code: number | null, signal?: string | null): boolean;
  pauseBefore(starts: number[], now: number): number | undefined;
  restartMarker(saveFile: string): string;
  pendingRestart(saveFile: string): number | undefined;
  standDown(saveFile: string): number | undefined;
  keepServer(o: { script: string; args?: string[]; saveFile: string; port: number; host?: string; pauses?: number[]; log?: (line: string) => void }): Promise<number>;
}
const keep = (await import(pathToFileURL(join(root, "tools/beta-keep.mjs")).href)) as KeepTool;

const dir = mkdtempSync(join(tmpdir(), "upclass-keep-"));
const spawned: ChildProcess[] = [];
after(() => {
  for (const p of spawned) if (p.exitCode === null && p.signalCode === null) p.kill("SIGKILL");
  rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
});

async function until<T>(what: string, check: () => T | false | Promise<T | false>, ms = 90_000): Promise<NonNullable<T>> {
  const end = Date.now() + ms;
  for (;;) {
    const v = await check();
    if (v) return v as NonNullable<T>;
    if (Date.now() > end) throw new Error(`รอไม่ครบ: ${what}`);
    await new Promise((r) => setTimeout(r, 50));
  }
}

/** เซิร์ฟเวอร์ปลอม: เปิดแต่ละครั้งจบด้วยรหัสถัดไปในรายการ · จดจำนวนครั้งที่เปิด */
function fake(name: string, codes: (number | "stay")[]) {
  const home = join(dir, name);
  mkdirSync(home);
  const script = join(home, "beta-start.mjs");
  const count = join(home, "count");
  writeFileSync(count, "");
  writeFileSync(
    script,
    `import { appendFileSync, readFileSync } from "node:fs";
     const n = readFileSync(${JSON.stringify(count)}, "utf8").length;
     appendFileSync(${JSON.stringify(count)}, "x");
     const code = ${JSON.stringify(codes)}[n] ?? 0;
     process.send?.({ ready: true });
     process.once("disconnect", () => process.exit(0));
     if (code === "stay") setInterval(() => {}, 1000); else setTimeout(() => process.exit(code), 30);`,
  );
  const lines: string[] = [];
  return { script, saveFile: join(home, "save.sqlite"), starts: () => readFileSync(count, "utf8").length, lines, log: (l: string) => void lines.push(l) };
}

test("เปิดใหม่เฉพาะรหัสที่แปลว่าล้มเอง · พักนานขึ้น ไม่เกิน 5 ครั้งใน 10 นาที แล้วนับใหม่", () => {
  for (const code of [CRASH_EXIT_CODE, 134, 0xc0000005]) assert.equal(keep.shouldRestart(code), true, String(code));
  // 0 ปิดปกติ · 1 beta-update / Task Manager / ค่าตั้งผิด / เซฟมีคนใช้ · 0xC000013A Ctrl+C หรือปิดหน้าต่าง
  for (const code of [0, 1, 2, 3, 0xc000013a, 0xffffffff, null]) assert.equal(keep.shouldRestart(code), false, String(code));
  assert.equal(keep.shouldRestart(null, "SIGSEGV"), true);
  for (const s of ["SIGINT", "SIGTERM", "SIGKILL", "SIGHUP"]) assert.equal(keep.shouldRestart(null, s), false, s);

  const starts: number[] = [];
  const pauses: (number | undefined)[] = [];
  let now = 0;
  for (let i = 0; i < 5; i++) {
    starts.push(now);
    now += 1000;
    pauses.push(keep.pauseBefore(starts, now));
    now += pauses.at(-1) ?? 0;
  }
  assert.deepEqual(pauses, [2_000, 5_000, 15_000, 30_000, undefined]);
  assert.equal(keep.pauseBefore(starts, now + 10 * 60_000), 2_000, "เปิดอยู่นานแล้วค่อยล้ม = เริ่มนับใหม่");
});

test("ตัวเฝ้า: ล้มสองครั้งเปิดใหม่สองครั้ง · หยุดด้วยรหัส 1 ไม่เปิดใหม่ · ล้มไม่หยุดเปิดแค่ 5 ครั้ง", async () => {
  const port = await freePort();
  const twice = fake("twice", [75, 134, 0]);
  assert.equal(await keep.keepServer({ ...twice, port, pauses: [20] }), 0);
  assert.equal(twice.starts(), 3);
  assert.equal(existsSync(keep.restartMarker(twice.saveFile)), false);
  const killed = fake("killed", [1, 0]);
  assert.equal(await keep.keepServer({ ...killed, port, pauses: [20] }), 1);
  assert.equal(killed.starts(), 1);
  const loop = fake("loop", Array(20).fill(75));
  assert.equal(await keep.keepServer({ ...loop, port, pauses: [20] }), 75);
  assert.equal(loop.starts(), 5);
  assert.match(loop.lines.at(-1)!, /5 ครั้งใน 10 นาที/);
});

test("ตัวเฝ้า: ระหว่างพัก มีคนลบไฟล์ .restart (beta-update) มีเซิร์ฟเวอร์อื่นฟังพอร์ต หรือกด Ctrl+C = ไม่เปิดใหม่ · Ctrl+C ตอนเปิดอยู่รอลูกปิดเอง", async () => {
  const port = await freePort();
  const cancelled = fake("cancelled", [75, 0]);
  const run = keep.keepServer({ ...cancelled, port, pauses: [800] });
  await until("ไฟล์ .restart", () => existsSync(keep.restartMarker(cancelled.saveFile)));
  // โปรเซสเทสต์ไม่ใช่ beta-start: standDown ลบไฟล์อย่างเดียว ไม่ปิดโปรเซสที่ไม่รู้จัก
  assert.equal(keep.standDown(cancelled.saveFile), undefined);
  assert.equal(await run, 0);
  assert.equal(cancelled.starts(), 1);

  const other = createServer().listen(port, "127.0.0.1");
  const busy = fake("busy", [75, 0]);
  assert.equal(await keep.keepServer({ ...busy, port, pauses: [20] }), 1);
  assert.equal(busy.starts(), 1);
  await new Promise((r) => other.close(r));

  const ctrlC = fake("ctrl-c", [75, 0]);
  const waiting = keep.keepServer({ ...ctrlC, port, pauses: [60_000] });
  await until("ไฟล์ .restart", () => existsSync(keep.restartMarker(ctrlC.saveFile)));
  process.emit("SIGINT", "SIGINT");
  assert.equal(await waiting, 0);
  assert.equal(ctrlC.starts(), 1);

  const open = fake("open", ["stay", 0]);
  const running = keep.keepServer({ ...open, port, pauses: [20] });
  await until("เปิดแล้ว", () => open.starts() === 1);
  await new Promise((r) => setTimeout(r, 300));
  process.emit("SIGINT", "SIGINT");
  assert.equal(await running, 0);
  assert.equal(open.starts(), 1);
});

test("กู้เซฟขณะตัวเฝ้ากำลังจะเปิดใหม่: beta-restore ไม่ทำ · standDown ปิดตัวเฝ้า · ไฟล์ค้างของตัวที่ตายแล้วไม่กัน", async () => {
  const f = fake("pending", ["stay"]);
  const keeper = spawn(process.execPath, [f.script], { stdio: "ignore", windowsHide: true });
  spawned.push(keeper);
  writeFileSync(f.saveFile, "");
  writeFileSync(keep.restartMarker(f.saveFile), `${keeper.pid}\n`);
  const restore = () =>
    spawnSync(process.execPath, [join(root, "tools/beta-restore.mjs"), f.saveFile, "--file", f.saveFile, "--port", "1"], {
      cwd: root,
      env: { ...process.env, UPCLASS_ENV_FILE: "", UPCLASS_SAVE_FILE: f.saveFile, UPCLASS_OPEN_BETA: "1", UPCLASS_PLAYTEST: "" },
      encoding: "utf8",
      windowsHide: true,
    });
  assert.match(restore().stderr, /กำลังจะเปิดใหม่เอง/);
  assert.equal(keep.standDown(f.saveFile), keeper.pid);
  await until("ตัวเฝ้าจบ", () => keeper.exitCode !== null || keeper.signalCode !== null);
  writeFileSync(keep.restartMarker(f.saveFile), `${keeper.pid}\n`);
  assert.equal(keep.pendingRestart(f.saveFile), undefined);
  assert.doesNotMatch(restore().stderr, /กำลังจะเปิดใหม่เอง/);
  writeFileSync(keep.restartMarker(f.saveFile), `${process.pid}\n`);
  assert.equal(keep.pendingRestart(f.saveFile), undefined, "เลข pid เป็นของโปรแกรมอื่นแล้ว");
});

test("crash guard: ข้อผิดพลาดที่ไม่มีใครรับ = จบด้วย 75 แม้ Colyseus สั่ง exit(1) · บันทึกค้างเกินเวลา = บังคับจบ · กำลังปิดตามคำสั่ง = รหัสเดิม", async () => {
  const make = () => {
    const p = Object.assign(new EventEmitter(), { exitCode: 1 as number | undefined, exits: [] as number[], exit(code: number) { this.exits.push(code); } });
    return p;
  };
  const a = make();
  armCrashGuard(a as unknown as NodeJS.Process, 20);
  a.emit("uncaughtExceptionMonitor", new Error("x"), "uncaughtException");
  a.emit("exit", 1);
  assert.equal(a.exitCode, CRASH_EXIT_CODE);
  await until("บังคับจบ", () => a.exits.length > 0);
  assert.deepEqual(a.exits, [CRASH_EXIT_CODE]);
  const b = make();
  armCrashGuard(b as unknown as NodeJS.Process, 20);
  b.emit("SIGINT");
  b.emit("uncaughtExceptionMonitor", new Error("x"), "uncaughtException");
  b.emit("exit", 1);
  assert.equal(b.exitCode, 1);
  let stops = 0;
  const c = make();
  c.once("SIGTERM", () => stops++);
  armCrashGuard(c as unknown as NodeJS.Process, 20);
  c.emit("SIGHUP");
  assert.equal(stops, 1, "ปิดหน้าต่าง = ปิดแบบบันทึกครบ");
});

test("ของจริง: npm run beta ล้มเอง → บันทึกเหตุ เปิดใหม่บนเซฟเดิม · จบโปรเซสแบบ beta-update → ไม่เปิดใหม่ · ตัวเฝ้าหาย → เซิร์ฟเวอร์ปิดเอง", async () => {
  const home = join(dir, "real");
  mkdirSync(join(home, "dist"), { recursive: true });
  writeFileSync(join(home, "dist", "index.html"), "<!doctype html><title>x</title>");
  const saveFile = join(home, "beta.sqlite");
  const port = await freePort();
  writeFileSync(join(home, "env.txt"), [`UPCLASS_INVITE_CODES=UPC-KEEP-TEST1`, `UPCLASS_CLIENT_DIST=${join(home, "dist")}`, `UPCLASS_SAVE_FILE=${saveFile}`, `UPCLASS_BACKUP_EVERY_HOURS=0`, `PORT=${port}`].join("\n"));
  // โยนข้อผิดพลาดในเซิร์ฟเวอร์จริงเมื่อมีไฟล์ boom
  const boom = join(home, "boom");
  writeFileSync(join(home, "boom.mjs"), `import { existsSync, unlinkSync } from "node:fs"; if (process.argv.includes("--serve")) setInterval(() => { if (existsSync(${JSON.stringify(boom)})) { unlinkSync(${JSON.stringify(boom)}); throw new Error("boom test"); } }, 50).unref();`);
  const env = { ...process.env, UPCLASS_ENV_FILE: join(home, "env.txt"), NODE_OPTIONS: `--import=${pathToFileURL(join(home, "boom.mjs")).href}` };
  const start = () => {
    const p = spawn(process.execPath, [join(root, "tools/beta-start.mjs"), "--no-build"], { cwd: root, env, stdio: "ignore", windowsHide: true });
    spawned.push(p);
    return p;
  };
  const up = (not?: number) =>
    until("เซิร์ฟเวอร์ตอบ", async () => {
      const ok = await fetch(`http://127.0.0.1:${port}/health`, { signal: AbortSignal.timeout(1000) }).then((r) => r.ok, () => false);
      const pid = Number.parseInt(ok && existsSync(lockPathFor(saveFile)) ? readFileSync(lockPathFor(saveFile), "utf8") : "", 10);
      return ok && pid !== not && pid;
    });
  const gone = (p: ChildProcess) => until("ตัวเฝ้าจบ", () => p.exitCode !== null || p.signalCode !== null);

  const keeper = start();
  const first = await up();
  assert.notEqual(first, keeper.pid, "เซิร์ฟเวอร์อยู่ในโปรเซสลูก");
  writeFileSync(boom, "");
  await until("ไฟล์ .restart", () => existsSync(keep.restartMarker(saveFile)));
  assert.equal(lockHolder(saveFile), undefined, "ตัวที่ล้มปล่อยล็อกเซฟแล้ว");
  const second = await up(first);
  await until("พร้อมแล้วลบไฟล์ .restart", () => !existsSync(keep.restartMarker(saveFile)));
  process.kill(second); // แบบเดียวกับ stopServer ใน tools/beta-update.mjs
  await gone(keeper);
  assert.equal(existsSync(keep.restartMarker(saveFile)), false);
  assert.equal(await fetch(`http://127.0.0.1:${port}/health`).then(() => true, () => false), false, "ไม่เปิดใหม่");

  // ตัวเฝ้าถูกปิดทันที: เซิร์ฟเวอร์ไม่ค้างเป็นโปรเซสกำพร้า (Windows ปิดลูกให้ทันที ระบบอื่นลูกบันทึกแล้วปิดเอง)
  const again = start();
  const third = await up(second);
  again.kill("SIGKILL");
  await until("เซิร์ฟเวอร์จบตาม", () => !pidAlive(third));
  assert.equal(lockHolder(saveFile), undefined);

  // ตัวเฝ้าที่กำลังพัก: standDown (beta-update start / rollback) ปิดได้จริง
  const last = start();
  await up(third);
  writeFileSync(boom, "");
  await until("ไฟล์ .restart", () => existsSync(keep.restartMarker(saveFile)));
  assert.equal(keep.pendingRestart(saveFile), last.pid);
  assert.equal(keep.standDown(saveFile), last.pid);
  await gone(last);
  assert.equal(existsSync(keep.restartMarker(saveFile)), false);

  const log = readdirSync(home).filter((f) => /^server-.*\.log$/.test(f)).map((f) => readFileSync(join(home, f), "utf8")).join("");
  const events = log.split("\n").filter(Boolean).map((l) => (JSON.parse(l) as { ev: string }).ev);
  const seen = events.filter((e) => e !== "disk-low").join(" ");
  // (29 ธ.ค.) ตัวที่สามถูกฆ่าทันทีหลัง /health ตอบ: เครื่องหนัก ๆ บรรทัด start ของมันอาจยังไม่ลงไฟล์ (up(second) ยืนยันแล้วว่าเปิดจริง) · ตัวที่ล้มเขียนบรรทัด error ทันที บรรทัด start ที่ค้างอยู่จึงตามหลังได้
  assert.match(seen, /^start error stop start (stop )?(start (stop )?)?(start error|error start) stop$/);
  assert.match(log, /"where":"uncaughtException","error":"Error: boom test","stack":"at /);
});

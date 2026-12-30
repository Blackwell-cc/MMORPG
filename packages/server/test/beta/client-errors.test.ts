// (G9.124) ข้อผิดพลาดในหน้าเกมถึงบันทึกเซิร์ฟเวอร์จริง (ห้องเมืองและทุ่งโหมดจริง พอร์ตว่าง) · โควตา · ข้อความแปลก · ห้องรุ่นเก่า · คำสั่งสรุป
import { test, after, before } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { ColyseusTestServer } from "@colyseus/testing";
import { C2S, FIRST_MAP, ROOM_FIELD, S2C } from "@upclass/shared";
import { ROOM_TOWN, TOWN_MAP_ID } from "@upclass/shared/data/world.ts";
import { createServer } from "../../src/app.ts";
import { attachClientErrors, ClientErrorDesk, ERROR_WINDOW_MS, ERRORS_PER_CONNECTION, ERRORS_PER_SERVER, flushClientErrors, type ErrorHostRoom } from "../../src/beta/client-errors.ts";
import { readBetaConfig } from "../../src/beta/config.ts";
import { betaLogFileName } from "../../src/beta/log-file.ts";
import { betaServerSetup } from "../../src/beta/setup.ts";
import { setUpdateNotice } from "../../src/beta/update-notice.ts";
import { createMemoryServices } from "../../src/testing/memory-services.ts";
import { configureEntry, resetEntry } from "../../src/world/entry.ts";
import { freePort } from "../rooms/boot-free-port.ts";

const root = fileURLToPath(new URL("../../../../", import.meta.url));
const CODE = "UPC-TEST-CODE1";
const dir = mkdtempSync(join(tmpdir(), "upclass-client-errors-"));
const lines: string[] = [];
const logged = () => lines.map((l) => JSON.parse(l) as Record<string, unknown>).filter((e) => e.ev === "client-error");
let colyseus: ColyseusTestServer;

before(async () => {
  mkdirSync(join(dir, "dist"));
  writeFileSync(join(dir, "dist", "index.html"), "<html><head></head></html>");
  const cfg = readBetaConfig({ UPCLASS_ENV: "production", UPCLASS_INVITE_CODES: CODE, UPCLASS_CLIENT_DIST: join(dir, "dist"), UPCLASS_SAVE_FILE: join(dir, "unused.sqlite"), UPCLASS_VERSION: "ver222" });
  const server = createServer(createMemoryServices(), betaServerSetup(cfg, { log: (l) => lines.push(l) }));
  await server.listen(await freePort());
  colyseus = new ColyseusTestServer(server);
});
after(async () => {
  await colyseus.shutdown();
  setUpdateNotice(undefined);
  resetEntry();
  flushClientErrors();
  rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
});

const wait = (ms = 150) => new Promise((r) => setTimeout(r, ms));
const msg = (text: unknown, extra: Record<string, unknown> = {}) => ({ kind: "frame", text, at: "tick g-1.js:1:2", page: "build222", map: "meadow-01", job: "cleric", device: "mobile", ...extra });

test("ส่งจริงจากห้องเมืองและทุ่งถึงบันทึก: เซิร์ฟเวอร์บอกว่ารับได้ก่อน · ไม่มีชื่อผู้เล่น · เกินโควตาถูกทิ้งและยังอยู่ในห้อง", async (t) => {
  for (const m of ["log", "info", "warn", "error"] as const) t.mock.method(console, m, () => {});
  let i = 0;
  for (const [name, map] of [[ROOM_TOWN, TOWN_MAP_ID], [ROOM_FIELD, FIRST_MAP.id]] as const) {
    configureEntry({ newCharacterMap: map });
    const player = `Tester${++i}`;
    const room = await colyseus.sdk.joinOrCreate(name, { playerKey: `client-error-player-key-${i}`, inviteCode: CODE, name: player, pageBuild: "build222" });
    let takes: unknown;
    let closed = false;
    room.onMessage("*", () => {});
    room.onMessage(S2C.updateNotice, (e: { errors?: unknown }) => (takes = e.errors));
    room.onLeave(() => (closed = true));
    room.onDrop(() => (closed = true));
    await wait();
    assert.equal(takes, true);
    const from = logged().length;
    // แมพและอาชีพที่ไม่มีจริง: ใช้ของห้อง · ชื่อของคนในห้องถูกลบแม้หน้าเกมไม่ลบมา
    room.send(C2S.clientError, msg(`TypeError: ${player} at ${name}`, { map: "<b>", job: "admin", name: player, email: "a@example.com" }));
    for (let k = 0; k < 40; k++) room.send(C2S.clientError, msg(`Error: spam ${String.fromCharCode(97 + (k % 26))}${name}`));
    await wait();
    const mine = logged().slice(from);
    assert.equal(mine.length, ERRORS_PER_CONNECTION);
    const { t: at, job, ...first } = mine[0]!;
    assert.ok(typeof at === "string" && typeof job === "string" && job !== "admin");
    assert.deepEqual(first, { ev: "client-error", kind: "frame", text: `TypeError: <name> at ${name}`, at: "tick g-1.js:1:2", page: "build222", map, device: "mobile", n: 1 });
    assert.ok(!JSON.stringify(mine).includes(player) && !JSON.stringify(mine).includes("example.com"));
    assert.equal(closed, false, "ไม่เตะ");
    if (name === ROOM_FIELD) {
      // เซิร์ฟเวอร์รุ่นเก่าไม่รู้จักชนิดข้อความ = ตัดคนส่ง: เหตุที่หน้าเกมต้องรอ errors: true (เทสต์ฝั่งหน้าเกมตรวจว่ารอจริง)
      room.reconnection.enabled = false;
      room.send("clientErrorOfTomorrow", msg("Error: x"));
      await wait(300);
      assert.equal(closed, true);
    } else await room.leave();
  }
});

function desk() {
  const out: Array<Record<string, unknown>> = [];
  const clock = { t: 0 };
  return { out, clock, desk: new ClientErrorDesk({ now: () => clock.t, log: (f) => out.push(f) }) };
}

test("ข้อความซ้ำรวมเป็นตัวนับ · คนละอาชีพหรือแมพแยกบรรทัด · เกินต่อคนและทั้งเซิร์ฟเวอร์ถูกทิ้งแล้วบอกจำนวน · นาทีใหม่รับต่อ", () => {
  const { out, clock, desk: d } = desk();
  for (let i = 0; i < 4; i++) d.take({}, msg("Error: same"), () => ({}));
  d.take({}, msg("Error: same", { job: "mage" }), () => ({}));
  assert.deepEqual(out.map((e) => [e.job, e.n]), [["cleric", 1], ["mage", 1]]);
  d.flush();
  assert.deepEqual(out.slice(2).map((e) => [e.job, e.n]), [["cleric", 3]]);
  out.length = 0;
  const one = {};
  for (let i = 0; i < 8; i++) d.take(one, msg("Error: same"), () => ({}));
  d.flush();
  assert.deepEqual(out.map((e) => e.n ?? e), [1, 4, { dropped: 3 }]);
  out.length = 0;
  clock.t += ERROR_WINDOW_MS;
  let kept = 0;
  for (let i = 0; i < 200; i++) if (d.take({}, msg(`Error: x${"y".repeat(i)}`), () => ({}))) kept++;
  assert.equal(kept, ERRORS_PER_SERVER);
  clock.t += ERROR_WINDOW_MS;
  assert.equal(d.take(one, msg("Error: again"), () => ({})), true);
  d.flush();
  assert.equal(out.at(-1)!.dropped, 200 - ERRORS_PER_SERVER);
});

test("ข้อความยาวหรือแปลกปลอดภัย: ไม่โยน ไม่ลงของที่ไม่รู้จัก บรรทัดบันทึกสั้นและอยู่บรรทัดเดียว", () => {
  const { out, desk: d } = desk();
  const thrower = new Proxy({}, { get: () => { throw new Error("trap"); } });
  const cyclic: Record<string, unknown> = {};
  cyclic.text = cyclic;
  for (const raw of [undefined, null, 5, "x", [], {}, thrower, cyclic, msg(""), msg({ a: 1 }), msg("ไทยล้วน", { kind: "hack" }), msg("x", { kind: "__proto__" })]) {
    assert.equal(d.take({}, raw, () => ({})), false);
  }
  assert.equal(out.length, 0);
  d.take({}, msg(`Error: ${"a b".repeat(100_000)}\n{"ev":"stop"}\u001b[2J`, { at: "x".repeat(9999), page: "../../etc", map: "constructor", job: "toString", device: { a: 1 } }), () => ({}));
  const line = JSON.stringify(out[0]);
  assert.ok(line.length < 400 && !/[\n\u001b]/.test(line));
  assert.deepEqual(Object.keys(out[0]!), ["kind", "text", "device", "n"]);
  assert.equal(out[0]!.device, "pc");
  const t0 = performance.now();
  for (let i = 0; i < 60; i++) d.take({}, msg("a@".repeat(5000) + "'\"`".repeat(5000)), () => ({}));
  assert.ok(performance.now() - t0 < 1000, "ข้อความที่แต่งให้ regex ช้า");
  assert.equal(d.take({}, msg("Error: seat"), () => { throw new Error("room gone"); }), false);
  d.flush();
});

test("ห้องที่ยังไม่มีสถานะไม่ทำให้พัง", () => {
  let handler: ((c: { sessionId: string }, m: unknown) => unknown) | undefined;
  const { out, desk: d } = desk();
  attachClientErrors({ onMessage: (_t, cb) => (handler = cb) } as ErrorHostRoom, d);
  handler!({ sessionId: "s" }, msg("Error: early", { map: undefined, job: undefined }));
  assert.equal(out.length, 1);
  d.flush();
});

test("คำสั่งสรุปต่อรุ่น: นับรวม อาชีพ แมพ · ไม่แสดงชื่อผู้เล่นหรือช่องแปลกที่ปนมา · บรรทัดเสียข้าม", () => {
  const logs = join(dir, "logs");
  mkdirSync(logs);
  const t = new Date().toISOString();
  const row = (o: Record<string, unknown>) => JSON.stringify({ t, ev: "client-error", ...o });
  writeFileSync(join(logs, betaLogFileName(new Date())), [
    row({ ...msg("TypeError: a 1"), n: 1 }), row({ ...msg("TypeError: a 2"), n: 4, name: "SecretName" }), row({ ...msg("TypeError: a 3", { job: "mage", map: "town-01", device: "pc" }), n: 1 }),
    row({ ...msg("Error: old", { page: "build111", kind: "loading" }), n: 2 }), row({ dropped: 7 }),
    JSON.stringify({ t, ev: "join", name: "SecretName" }), '{"ev":"client-error","text":', "",
  ].join("\n"));
  const run = (...a: string[]) => spawnSync(process.execPath, ["--import", "tsx", join(root, "tools/beta-errors.mts"), "--dir", logs, ...a], { cwd: root, encoding: "utf8" });
  const all = run();
  assert.equal(all.status, 0, all.stderr);
  assert.match(all.stdout, /รุ่น build222 · 6 ครั้ง 1 แบบ/);
  assert.match(all.stdout, /อาชีพ: cleric 5, mage 1 · แมพ: meadow-01 5, town-01 1 · เครื่อง: มือถือ 5, คอม 1/);
  assert.match(all.stdout, /รุ่น build111 · 2 ครั้ง/);
  assert.match(all.stdout, /ไม่ได้บันทึก 7 ครั้ง/);
  assert.ok(!all.stdout.includes("SecretName"));
  assert.ok(!run("--page", "build2").stdout.includes("build111"));
});

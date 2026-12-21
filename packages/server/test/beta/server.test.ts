// (G17.2 G17.7 G17.9 แชมป์ ทีม F 16 ธ.ค. 2026) เซิร์ฟเวอร์โหมดจริงทั้งก้อนบนพอร์ตว่าง (ไม่ใช่ 2567)
// หน้าเกมกับ WebSocket พอร์ตเดียว · /health · รหัสเชิญตอนเข้าห้อง · จำนวนผู้เล่นสูงสุด · บันทึกไม่มี playerKey
import { test, after, before, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { request } from "node:http";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ColyseusTestServer } from "@colyseus/testing";
import { ROOM_FIELD } from "@upclass/shared";
import { MAP_ROOMS, ROOM_AMBER, ROOM_CAMP, ROOM_FROST, ROOM_SPIRIT, ROOM_IRON, ROOM_THUNDER, ROOM_MOON, ROOM_WIND, ROOM_POLLEN, ROOM_WILDWOOD, ROOM_SUN, ROOM_PLUM, ROOM_PINES, ROOM_CRYSTAL, ROOM_HOLLOWWOOD, ROOM_MILL, ROOM_STAIRS, ROOM_TOWN, ROOM_WATCHTOWER } from "@upclass/shared/data/world.ts";
import { AMBER_OPEN, CAMP_OPEN, FROST_OPEN, SPIRIT_OPEN, IRON_OPEN, THUNDER_OPEN, MOON_OPEN, WIND_OPEN, POLLEN_OPEN, WILDWOOD_OPEN, SUN_OPEN, PLUM_OPEN, PINES_OPEN, CRYSTAL_OPEN, MILL_OPEN, WEST_OPEN } from "@upclass/shared/data/west-access.ts";
import { HOLLOWWOOD_OPEN } from "@upclass/shared/data/meadow-gates.ts";
import { INVITE_REJECT_CODE, INVITE_TEXT, SERVER_FULL_CODE, SERVER_FULL_TEXT } from "@upclass/shared/beta.ts";
import { createServer } from "../../src/app.ts";
import { readBetaConfig } from "../../src/beta/config.ts";
import { closeWindow, isInstrumented } from "../../src/beta/instrument.ts";
import { betaServerSetup } from "../../src/beta/setup.ts";
import { setCombatStats } from "../../src/growth/combat-stats.ts";
import { setTrialClasses } from "../../src/trial-classes.ts";
import { createMemoryServices } from "../../src/testing/memory-services.ts";
import { freePort } from "../rooms/boot-free-port.ts";

const CODE = "UPC-TEST-CODE1";
const dir = mkdtempSync(join(tmpdir(), "upclass-beta-"));
const dist = join(dir, "dist");
mkdirSync(join(dist, "assets"), { recursive: true });
writeFileSync(join(dist, "index.html"), "<!doctype html><title>UPCLASS test</title>");
writeFileSync(join(dist, "assets", "app-abc123.js"), "console.log(1)");
writeFileSync(join(dir, "secret.txt"), "do not serve");

const lines: string[] = [];
let colyseus: ColyseusTestServer;
let port = 0;
let server: ReturnType<typeof createServer>;
const base = () => `http://localhost:${port}`;

before(async () => {
  const cfg = readBetaConfig({
    UPCLASS_ENV: "production",
    UPCLASS_INVITE_CODES: CODE,
    UPCLASS_CLIENT_DIST: dist,
    UPCLASS_MAX_PLAYERS: "2",
    UPCLASS_SAVE_FILE: join(dir, "unused.sqlite"),
    UPCLASS_VERSION: "test1234",
  });
  server = createServer(createMemoryServices(), betaServerSetup(cfg, { log: (l) => lines.push(l) }));
  port = await freePort();
  await server.listen(port);
  colyseus = new ColyseusTestServer(server);
});
after(async () => {
  await colyseus.shutdown();
  rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
});

function rawGet(path: string): Promise<{ status: number; headers: Record<string, unknown>; body: string }> {
  return new Promise((done, fail) => {
    const req = request({ host: "localhost", port, path, method: "GET" }, (res) => {
      let body = "";
      res.on("data", (c) => (body += c));
      res.on("end", () => done({ status: res.statusCode ?? 0, headers: res.headers, body }));
    });
    req.on("error", fail);
    req.end();
  });
}

const joinOpts = (n: number, extra: Record<string, unknown> = {}) => ({ playerKey: `beta-test-player-key-${n}-xxxxxxxx`, name: `เบต้า${n}`, ...extra });

test("ทุกห้องถูกห่อ (ห้องใหม่ที่ไม่ผ่าน room(...) ใน app.ts จะไม่ผ่านเทสต์นี้)", () => {
  const rooms = (server as unknown as { "~rooms": Record<string, { klass: unknown }> })["~rooms"];
  // (แชมป์ G9.33 G9.50) ห้องแมพใหม่มีเฉพาะเมื่อเปิดสวิตช์ของแมพนั้น (west-access.ts) และต้องถูกห่อเหมือนห้องอื่น
  const opt = (on: boolean, ...names: string[]) => (on ? names : []);
  assert.deepEqual(Object.keys(rooms).sort(), [
    ROOM_FIELD, ROOM_TOWN, ...opt(HOLLOWWOOD_OPEN, ROOM_HOLLOWWOOD), ...opt(WEST_OPEN, ROOM_STAIRS, ROOM_WATCHTOWER),
    ...opt(CAMP_OPEN, ROOM_CAMP), ...opt(MILL_OPEN, ROOM_MILL), ...opt(AMBER_OPEN, ROOM_AMBER), ...opt(CRYSTAL_OPEN, ROOM_CRYSTAL), ...opt(PINES_OPEN, ROOM_PINES), ...opt(PLUM_OPEN, ROOM_PLUM), ...opt(SUN_OPEN, ROOM_SUN), ...opt(WILDWOOD_OPEN, ROOM_WILDWOOD), ...opt(POLLEN_OPEN, ROOM_POLLEN), ...opt(WIND_OPEN, ROOM_WIND), ...opt(MOON_OPEN, ROOM_MOON), ...opt(THUNDER_OPEN, ROOM_THUNDER), ...opt(IRON_OPEN, ROOM_IRON), ...opt(SPIRIT_OPEN, ROOM_SPIRIT), ...opt(FROST_OPEN, ROOM_FROST),
  ].sort());
  for (const [name, h] of Object.entries(rooms)) assert.equal(isInstrumented(h.klass), true, `ห้อง ${name} ยังไม่ถูกห่อ`);
});

test("พอร์ตเดียว: หน้าเกมที่ build แล้ว · ไฟล์ assets เก็บแคชได้ · index ถามใหม่ทุกครั้ง · ออกนอกโฟลเดอร์ไม่ได้", async () => {
  const index = await fetch(`${base()}/`);
  assert.equal(index.status, 200);
  assert.match(index.headers.get("content-type") ?? "", /text\/html/);
  assert.equal(index.headers.get("cache-control"), "no-cache");
  assert.match(await index.text(), /UPCLASS test/);
  const js = await fetch(`${base()}/assets/app-abc123.js`);
  assert.equal(js.status, 200);
  assert.match(js.headers.get("cache-control") ?? "", /immutable/);
  assert.equal((await fetch(`${base()}/nope.js`)).status, 404);
  for (const p of ["/../secret.txt", "/%2e%2e/secret.txt", "/assets/%2e%2e/%2e%2e/secret.txt", "/..%2fsecret.txt"]) {
    const r = await rawGet(p);
    assert.notEqual(r.status, 200, `${p} ต้องไม่ได้ไฟล์`);
    assert.doesNotMatch(r.body, /do not serve/);
  }
});

test("/health ตอบรุ่น เวลาเปิด ห้อง ผู้เล่น โดยไม่มีข้อมูลผู้เล่น", async () => {
  const r = await fetch(`${base()}/health`);
  assert.equal(r.status, 200);
  const h = (await r.json()) as Record<string, unknown>;
  assert.equal(h.ok, true);
  assert.equal(h.version, "test1234");
  assert.equal(h.mode, "production");
  assert.equal(typeof h.uptimeSec, "number");
  assert.equal(typeof h.players, "number");
  assert.equal(typeof h.rooms, "number");
  assert.equal(h.inviteRequired, true);
  assert.equal("windows" in h, false, "/health ปกติไม่ส่งช่วง 5 วินาที");
});

test("/health บอกสวิตช์ค่าพลัง G4.20 (combatStats) ตามค่าที่เซิร์ฟเวอร์ใช้จริง", async () => {
  const health = async () => ((await (await fetch(`${base()}/health`)).json()) as { combatStats: unknown }).combatStats;
  const before = setCombatStats(false);
  try {
    assert.equal(await health(), false);
    setCombatStats(true);
    assert.equal(await health(), true);
  } finally {
    setCombatStats(before);
  }
});

test("/health บอกแผนที่ที่เซิร์ฟเวอร์เปิด (maps) ตรงกับ MAP_ROOMS (G17.23)", async () => {
  const h = (await (await fetch(`${base()}/health`)).json()) as { maps: unknown };
  assert.deepEqual(h.maps, Object.keys(MAP_ROOMS).sort());
  assert.ok((h.maps as string[]).includes("meadow-01") && (h.maps as string[]).includes("town-01"), "ทุ่งแรกกับเมืองเปิดเสมอ");
});

test("/health?windows=<ms> ส่งช่วงละ 5 วินาทีที่จบหลังเวลานั้น · ค่าแปลก = ทั้งหมด (G18.23)", async () => {
  const w = closeWindow();
  const all = (await (await fetch(`${base()}/health?windows=0`)).json()) as { windowMs: number; windows: Array<{ end: number; loopMaxMs: number }> };
  assert.equal(all.windowMs, 5000);
  assert.ok(all.windows.some((x) => x.end === w.end));
  const odd = (await (await fetch(`${base()}/health?windows=abc`)).json()) as { windows: unknown[] };
  assert.equal(odd.windows.length, all.windows.length);
  const none = (await (await fetch(`${base()}/health?windows=${w.end}`)).json()) as { windows: Array<{ end: number }> };
  assert.ok(none.windows.every((x) => x.end > w.end));
});

test("/beta บอกหน้าเกมว่าต้องใช้รหัส · /beta/invite ตรวจรหัส ผิด = 403 พร้อมเหตุภาษาไทย", async () => {
  assert.deepEqual(await (await fetch(`${base()}/beta`)).json(), { beta: true, inviteRequired: true, version: "test1234", trialClasses: false });
  const post = (code: unknown) => fetch(`${base()}/beta/invite`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code }) });
  const wrong = await post("NOPE-NOPE");
  assert.equal(wrong.status, 403);
  assert.deepEqual(await wrong.json(), { ok: false, reason: "invite-wrong", message: INVITE_TEXT["invite-wrong"] });
  const ok = await post("upc test code1");
  assert.equal(ok.status, 200);
  assert.deepEqual(await ok.json(), { ok: true });
});

/** Colyseus พิมพ์ข้อผิดพลาดที่ตั้งใจให้เกิดลง console: เงียบไว้ในเทสต์ */
function quiet(t: TestContext) {
  for (const m of ["log", "info", "warn", "error"] as const) t.mock.method(console, m, () => {});
}

async function joinError(options: Record<string, unknown>): Promise<{ code?: number; message?: string }> {
  try {
    const room = await colyseus.sdk.joinOrCreate(ROOM_FIELD, options);
    await room.leave();
  } catch (err) {
    return err as { code?: number; message?: string };
  }
  assert.fail("ต้องเข้าห้องไม่ได้");
}

test("เข้าห้องโดยไม่มีรหัสหรือรหัสผิด: เซิร์ฟเวอร์ปฏิเสธ 4320 พร้อมเหตุภาษาไทย", async (t) => {
  quiet(t);
  const missing = await joinError(joinOpts(1));
  assert.equal(missing.code, INVITE_REJECT_CODE);
  assert.equal(missing.message, INVITE_TEXT["invite-required"]);
  const wrong = await joinError(joinOpts(1, { inviteCode: "WRONG-CODE" }));
  assert.equal(wrong.code, INVITE_REJECT_CODE);
  assert.equal(wrong.message, INVITE_TEXT["invite-wrong"]);
  // ปฏิเสธตั้งแต่คำขอจับคู่ ไม่มีแผนที่ถูกเปิดทิ้ง
  const created = lines.map((l) => JSON.parse(l) as { ev: string }).filter((e) => e.ev === "room-create");
  assert.equal(created.length, 0, "รหัสผิดต้องไม่ทำให้เปิดห้องใหม่");
  const h = (await (await fetch(`${base()}/health`)).json()) as { rooms: number };
  assert.equal(h.rooms, 0);
});

test("รหัสถูก: เข้าได้ /health นับผู้เล่น · เกินจำนวนสูงสุดได้ 4321 · บันทึกมีชื่อตัวละคร ไม่มี playerKey", async (t) => {
  quiet(t);
  const a = await colyseus.sdk.joinOrCreate(ROOM_FIELD, joinOpts(1, { inviteCode: CODE }));
  const b = await colyseus.sdk.joinOrCreate(ROOM_FIELD, joinOpts(2, { inviteCode: "upc-test-code1" }));
  const h = (await (await fetch(`${base()}/health`)).json()) as { players: number; rooms: number; byRoom: Record<string, { players: number }>; tick: { total: number } };
  assert.equal(h.players, 2);
  assert.equal(h.byRoom[ROOM_FIELD]?.players, 2);
  const full = await joinError(joinOpts(3, { inviteCode: CODE }));
  assert.equal(full.code, SERVER_FULL_CODE);
  assert.equal(full.message, SERVER_FULL_TEXT);
  // ห้องเดินรอบจริง (20 ครั้งต่อวินาที) และถูกจับเวลา
  await new Promise((r) => setTimeout(r, 300));
  const h2 = (await (await fetch(`${base()}/health`)).json()) as { tick: { total: number; avgMs: number } };
  assert.ok(h2.tick.total > 0, "ต้องนับรอบของห้อง");
  await a.leave();
  await b.leave();
  await new Promise((r) => setTimeout(r, 100));
  const events = lines.map((l) => JSON.parse(l) as { ev: string; name?: string; reason?: string });
  assert.ok(events.some((e) => e.ev === "join" && e.name === "เบต้า1"));
  assert.ok(events.some((e) => e.ev === "leave" && e.name === "เบต้า2"));
  assert.ok(events.some((e) => e.ev === "join-rejected" && e.reason === "invite-wrong"));
  assert.ok(events.some((e) => e.ev === "join-rejected" && e.reason === "server-full"));
  const all = lines.join("\n");
  assert.doesNotMatch(all, /beta-test-player-key/, "ห้ามมี playerKey ในบันทึก");
  assert.doesNotMatch(all, /UPC-?TEST-?CODE1/i, "ห้ามมีรหัสเชิญในบันทึก");
});

test("/health และ /beta บอกสวิตช์คลาสทดลอง G18.29 (trialClasses) ตามค่าที่เซิร์ฟเวอร์ใช้จริง", async () => {
  const read = async () => {
    const h = (await (await fetch(`${base()}/health`)).json()) as { trialClasses: unknown };
    const b = (await (await fetch(`${base()}/beta`)).json()) as { trialClasses: unknown };
    return [h.trialClasses, b.trialClasses];
  };
  const before = setTrialClasses(false);
  try {
    assert.deepEqual(await read(), [false, false]);
    setTrialClasses(true);
    assert.deepEqual(await read(), [true, true]);
  } finally {
    setTrialClasses(before);
  }
});

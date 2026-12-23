// (G18.74 แชมป์ 23 ธ.ค. 2026) ตัวจำกัดข้อความต่อผู้เล่นในห้องจริง (ทุ่งและเมือง) ผ่านซ็อกเก็ตจริงในเครื่อง
// ส่งรัวโดนตัดด้วย 4002 ในไม่ถึงวินาที คนอื่นในห้องเล่นต่อ log หนึ่งบรรทัด กลับเข้ามาได้ความคืบหน้าเดิม
// เล่นหนักแบบสุจริตและก้อนหลังเน็ตค้างไม่โดนตัด · ปิดด้วยค่าตั้งห้องได้ · ตั้งผ่าน UPCLASS_MESSAGE_LIMIT ได้
import { test, before, after, afterEach, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join as joinPath } from "node:path";
import type { ColyseusTestServer } from "@colyseus/testing";
import type { Room as SdkRoom } from "@colyseus/sdk";
import { C2S, FIRST_MAP } from "@upclass/shared";
import { ROOM_TOWN, TOWN_MAP_ID } from "@upclass/shared/data/world.ts";
import { createServer } from "../../src/app.ts";
import { createDurableServices, type DurableServices } from "../../src/persistence/index.ts";
import { resetFieldRoomConfig } from "../../src/rooms/config.ts";
import type { FieldRoom } from "../../src/rooms/FieldRoom.ts";
import { configureTownRoom, resetTownRoomConfig } from "../../src/town/config.ts";
import { serverSwitchesFromEnv } from "../../src/server-switches.ts";
import { MESSAGE_LIMIT_DEFAULT } from "../../src/rooms/message-limit.ts";
import { bootFreePort } from "./boot-free-port.ts";
import { makeRoom, newRequestId, sendAndWait, sleep, until, watch, type TestPlayer } from "./helpers.ts";

const dir = mkdtempSync(joinPath(tmpdir(), "upclass-msglimit-"));
let colyseus: ColyseusTestServer;
let services: DurableServices;
const envBefore = process.env.UPCLASS_MESSAGE_LIMIT;

before(async () => {
  delete process.env.UPCLASS_MESSAGE_LIMIT;
  services = createDurableServices(joinPath(dir, "save.sqlite"));
  colyseus = await bootFreePort(createServer(services));
});
afterEach(async () => {
  if (envBefore === undefined) delete process.env.UPCLASS_MESSAGE_LIMIT;
  else process.env.UPCLASS_MESSAGE_LIMIT = envBefore;
  resetFieldRoomConfig();
  resetTownRoomConfig();
  await colyseus.cleanup();
});
after(async () => {
  await colyseus.shutdown();
  await services.save.close();
  rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
});

interface Player extends TestPlayer {
  playerId: string;
  /** รหัสปิดที่เครื่องผู้เล่นได้ · undefined = ยังต่ออยู่ */
  left: number | undefined;
}

async function enter(roomId: string, playerKey: string, mapId: string): Promise<Player> {
  const { playerId } = await services.save.loadOrCreatePlayer(playerKey, playerKey);
  await services.world.setLastMap(playerId, mapId);
  const sdk = (await colyseus.sdk.joinById(roomId, { playerKey, name: playerKey })) as SdkRoom;
  const p = Object.assign(watch(sdk), { playerId, left: undefined as number | undefined });
  sdk.onLeave((code: number) => {
    p.left = code;
  });
  await (sdk as unknown as { waitForInitialState(): Promise<void> }).waitForInitialState();
  return p;
}

/** ข้อความเดินว่าง ๆ n ข้อความในครั้งเดียว (ห้องรับแล้วแค่จำทิศ) */
function blast(p: Player, n: number, last = { x: 0, y: 0 }): void {
  for (let i = 0; i < n; i++) {
    const end = i === n - 1;
    p.sdk.send(C2S.input, { seq: i + 1, moveX: end ? last.x : i % 2, moveY: 0 });
  }
}

function limitLines(t: TestContext): () => string[] {
  const warn = t.mock.method(console, "warn", () => {});
  return () => warn.mock.calls.map((c) => String(c.arguments[0])).filter((l) => l.startsWith("[message-limit]"));
}

const meOf = (room: FieldRoom, p: Player) => room.state.players.get(p.sessionId);

test("G18.74 field: a flood is cut with 4002 within a second, the other player plays on, one log line, progress kept on return", async (t) => {
  const lines = limitLines(t);
  const { room } = await makeRoom(colyseus, { slimes: [{ x: 1100, y: 800 }], spawn: { x: 1000, y: 800 }, reconnectWindowSeconds: 1 });
  room.autoDispose = false;
  const a = await enter(room.roomId, "key-flood-a", FIRST_MAP.id);
  const b = await enter(room.roomId, "key-flood-b", FIRST_MAP.id);
  for (let i = 0; i < 5; i++) {
    await sendAndWait(room, a, C2S.attack, { requestId: newRequestId(), kind: "basic", aimX: 1100, aimY: 800 });
    room.advance(450);
  }
  await until(() => a.rewards.length === 1, "A ได้ EXP");
  await room.settleSaves();
  const kept = { level: meOf(room, a)!.level, exp: meOf(room, a)!.exp };
  assert.ok(kept.exp > 0);

  const started = performance.now();
  blast(a, 5000);
  await until(() => a.left !== undefined, "A โดนตัด", 3000);
  const tookMs = performance.now() - started;
  assert.equal(a.left, 4002, "ปิดด้วย 4002 แบบเดียวกับ Colyseus");
  assert.ok(tookMs < 1000, `ตัดใน ${Math.round(tookMs)} ms`);
  const got = lines();
  assert.equal(got.length, 1, "log หนึ่งบรรทัดต่อคน");
  assert.match(got[0]!, new RegExp(`^\\[message-limit\\] cut player=${a.playerId} map=${FIRST_MAP.id} count=\\d+/1s limit=200/s burst 1000$`));

  // B ไม่โดนอะไร: ยังต่ออยู่ เดินได้ และเห็นสถานะใหม่
  const x0 = meOf(room, b)!.x;
  await sendAndWait(room, b, C2S.input, { seq: 1, moveX: 1, moveY: 0 });
  room.advance(500);
  await until(() => (b.state.players.get(b.sessionId)?.x ?? 0) > x0 + 50, "B เดินต่อได้");
  assert.equal(b.left, undefined);

  // A: ห้องเก็บที่นั่งไว้ตามเวลารอ (1 วินาทีในเทสต์) แล้วบันทึก · กลับมาด้วย playerKey เดิมได้เลเวลและ EXP เดิม
  await until(() => !room.state.players.has(a.sessionId), "ครบเวลารอแล้วนำ A ออก", 5000);
  await room.settleSaves();
  const back = await enter(room.roomId, "key-flood-a", FIRST_MAP.id);
  assert.deepEqual({ level: meOf(room, back)!.level, exp: meOf(room, back)!.exp }, kept, "ความคืบหน้าที่บันทึกไว้ครบ");
  assert.equal(back.left, undefined);
  assert.equal(b.left, undefined);
});

test("G18.74 field: heavy honest play for 3 s, then the largest honest burst at once, is not cut", async (t) => {
  const lines = limitLines(t);
  const { room } = await makeRoom(colyseus, { slimes: [], spawn: { x: 1000, y: 800 } });
  const c = await enter(room.roomId, "key-burst-c", FIRST_MAP.id);
  // เล่นหนักแบบสุจริตราว 56 ต่อวินาที (เฟรม 240 Hz ส่งเป็นชุดทุก 50 ms เพราะตัวจับเวลา Windows ละเอียดราว 16 ms)
  for (let i = 0; i < 60; i++) {
    blast(c, 3);
    await sleep(50);
  }
  // ก้อนใหญ่สุดตามทฤษฎีหลังเน็ตค้าง 12 วินาที (ราว 600) มาถึงพร้อมกัน · ข้อความสุดท้ายเดินขวา
  blast(c, 600, { x: 1, y: 0 });
  await sleep(500);
  assert.equal(c.left, undefined, "ไม่โดนตัด");
  assert.deepEqual(lines(), []);
  const x0 = meOf(room, c)!.x;
  room.advance(500);
  assert.ok(meOf(room, c)!.x > x0 + 50, "ห้องรับครบจนข้อความสุดท้าย (เดินขวา)");
});

test("G18.74 room config off: a flood is not cut", async (t) => {
  const lines = limitLines(t);
  const { room } = await makeRoom(colyseus, { slimes: [], spawn: { x: 1000, y: 800 }, messageLimit: "off" });
  const d = await enter(room.roomId, "key-off-d", FIRST_MAP.id);
  blast(d, 5000);
  await sleep(1200);
  assert.equal(d.left, undefined);
  assert.deepEqual(lines(), []);
});

test("G18.74 UPCLASS_MESSAGE_LIMIT reaches the room: 20,40 cuts at about 40 at once", async (t) => {
  const lines = limitLines(t);
  process.env.UPCLASS_MESSAGE_LIMIT = "20,40";
  assert.deepEqual(serverSwitchesFromEnv(process.env).messageLimit, { perSecond: 20, burst: 40 });
  const { room } = await makeRoom(colyseus, { slimes: [], spawn: { x: 1000, y: 800 } });
  const e = await enter(room.roomId, "key-env-e", FIRST_MAP.id);
  blast(e, 30);
  await sleep(300);
  assert.equal(e.left, undefined, "30 อยู่ในถัง 40");
  blast(e, 100);
  await until(() => e.left !== undefined, "เกินถัง 40 โดนตัด", 3000);
  assert.equal(e.left, 4002);
  assert.match(lines()[0] ?? "", /limit=20\/s burst 40$/);
  assert.throws(() => serverSwitchesFromEnv({ UPCLASS_MESSAGE_LIMIT: "fast" }), /UPCLASS_MESSAGE_LIMIT/, "ค่าผิดรูปหยุดตั้งแต่เปิดเซิร์ฟเวอร์");
  assert.deepEqual(serverSwitchesFromEnv({}).messageLimit, MESSAGE_LIMIT_DEFAULT);
});

test("G18.74 town: a flood is cut too", async (t) => {
  const lines = limitLines(t);
  configureTownRoom({ manualClock: { t: 2_000_000 }, random: () => 0.5, playerSpawnJitter: 0 });
  const town = await colyseus.createRoom(ROOM_TOWN, {});
  const f = await enter(town.roomId, "key-town-f", TOWN_MAP_ID);
  const g = await enter(town.roomId, "key-town-g", TOWN_MAP_ID);
  blast(f, 5000);
  await until(() => f.left !== undefined, "F โดนตัด", 3000);
  assert.equal(f.left, 4002);
  assert.match(lines()[0] ?? "", new RegExp(`cut player=${f.playerId} map=${TOWN_MAP_ID} `));
  await sleep(200);
  assert.equal(g.left, undefined, "คนอื่นในเมืองไม่โดน");
});

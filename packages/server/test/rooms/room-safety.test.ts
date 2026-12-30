// (G17.43 G17.44 แชมป์ 28 ธ.ค. 2026) ข้อผิดพลาดจุดเดียวไม่หยุดห้องหรือเซิร์ฟเวอร์ · บันทึกไม่ได้แล้วผู้เล่นและ /health รู้
import { test, before, after, beforeEach, afterEach, mock } from "node:test";
import assert from "node:assert/strict";
import type { ColyseusTestServer } from "@colyseus/testing";
import { C2S, FIRST_MAP, S2C, type ChatEvent } from "@upclass/shared";
import { ROOM_TOWN, TOWN_MAP_ID } from "@upclass/shared/data/world.ts";
import { createServer } from "../../src/app.ts";
import { enableBetaLog } from "../../src/beta/log.ts";
import { resetSaveHealthForTest, saveHealth } from "../../src/persistence/save-health.ts";
import { resetFieldRoomConfig } from "../../src/rooms/config.ts";
import { ERROR_LOG_EVERY_MS, logRoomError, resetRoomSafetyForTest, roomUncaught, SAVE_WARN_EVERY_MS, SAVE_WARN_TEXT, saveFailed } from "../../src/rooms/room-safety.ts";
import { ServerError } from "colyseus";
import type { TownRoom } from "../../src/town/TownRoom.ts";
import { createMemoryServices } from "../../src/testing/memory-services.ts";
import type { ServerServices } from "../../src/services.ts";
import { worldStore } from "../../src/world/world-services.ts";
import { bootFreePort } from "./boot-free-port.ts";
import { join, makeRoom, newRequestId, sendAndWait, sleep, until, watch } from "./helpers.ts";

/* eslint-disable @typescript-eslint/no-explicit-any */
let server: ColyseusTestServer;
let services: ServerServices;
let lines: any[] = [];
const diskFull = () => Object.assign(new Error("database or disk is full: D:/secret/save.sqlite"), { code: "ERR_SQLITE_ERROR", errstr: "database or disk is full" });

before(async () => {
  services = createMemoryServices();
  server = await bootFreePort(createServer(services));
});
beforeEach(() => {
  resetRoomSafetyForTest();
  resetSaveHealthForTest();
  lines = [];
  enableBetaLog((line) => lines.push(JSON.parse(line)));
  mock.method(console, "error", () => {});
});
afterEach(async () => {
  mock.restoreAll();
  enableBetaLog(null);
  resetFieldRoomConfig();
  await server.cleanup();
});
after(() => server.shutdown());
const errors = () => lines.filter((l) => l.ev === "error");

test("G17.44 จดข้อผิดพลาดจุดเดิมครั้งเดียวต่อ 30 วินาที พร้อม stack และจำนวนที่ข้าม · ปฏิเสธคนเข้าห้องไม่จด", () => {
  const boom = new Error("boom");
  for (let i = 0; i < 50; i++) logRoomError("here", boom, 1000 + i);
  assert.equal(errors().length, 1);
  assert.match(errors()[0].stack, /boom[\s\S]*room-safety\.test/);
  logRoomError("here", boom, 1000 + ERROR_LOG_EVERY_MS);
  assert.equal(errors().length, 2);
  assert.equal(errors()[1].skipped, 49);
  roomUncaught("FieldRoom", new Error("wrapped", { cause: new ServerError(4215, "no") }), "onAuth");
  assert.equal(errors().length, 2);
});

test("G17.43 เตือนห้องละครั้งต่อนาที · จด 1 บรรทัดต่อ 30 วินาที ไม่มีที่อยู่ไฟล์ในสถานะ", () => {
  const sent: ChatEvent[] = [];
  const room = { broadcast: (type: string, m: unknown) => { assert.equal(type, S2C.chat); sent.push(m as ChatEvent); } };
  for (let ms = 0; ms < SAVE_WARN_EVERY_MS; ms += 1000) saveFailed(room, "reward", diskFull(), ms);
  assert.equal(sent.length, 1);
  assert.equal(sent[0]!.text, SAVE_WARN_TEXT);
  assert.equal(errors().length, 2);
  saveFailed(room, "reward", diskFull(), SAVE_WARN_EVERY_MS);
  assert.equal(sent.length, 2);
  assert.notEqual(sent[0]!.id, sent[1]!.id);
  assert.deepEqual({ ...saveHealth(), failingSince: 0 }, { ok: false, failingSince: 0, lastError: "reward: database or disk is full" });
});

test("G17.43 บันทึกรางวัลไม่ได้: คนในห้องได้ประกาศ ไม่ได้ข้อความรางวัล · บันทึกได้อีกครั้ง EXP ที่ค้างลงเซฟด้วย", async () => {
  const { room } = await makeRoom(server, { slimes: [{ x: 1100, y: 800 }], spawn: { x: 1000, y: 800 } });
  const a = await join(server, room, "key-disk-a", "A");
  const b = await join(server, room, "key-disk-b", "B");
  const chats: ChatEvent[] = [];
  b.sdk.onMessage(S2C.chat, (m: ChatEvent) => chats.push(m));
  const real = services.save.applyKillReward.bind(services.save);
  let full = true;
  mock.method(services.save, "applyKillReward", async (input: any) => { if (full) throw diskFull(); return real(input); });
  const rt = room["runtimes"].get(a.sessionId)!;
  room["grantKillExp"](rt, "slime-1", "r-1", 12, 0, 1);
  await until(() => chats.length === 1, "ประกาศ");
  assert.equal(chats[0]!.text, SAVE_WARN_TEXT);
  assert.equal(a.rewards.length, 0);
  assert.equal(saveHealth().ok, false);
  assert.equal(errors().length, 1);
  full = false;
  room["grantKillExp"](rt, "slime-1", "r-2", 12, 0, 1);
  await until(() => a.rewards.length === 1, "รางวัล");
  await rt.saves;
  assert.deepEqual(saveHealth(), { ok: true });
  assert.equal((await services.save.loadOrCreatePlayer("key-disk-a", "A")).exp, 24);
});

test("G17.43 จดจุดยืนไม่ได้: สถานะการบันทึกบอกและห้องเตือน", async () => {
  const { room } = await makeRoom(server, { slimes: [], spawn: { x: 1000, y: 800 } });
  const a = await join(server, room, "key-disk-spot", "A");
  const world = (await import("../../src/world/world-services.ts")).worldStore();
  mock.method(world, "saveSpots", async () => { throw diskFull(); });
  room.state.players.get(a.sessionId)!.x += 50;
  room.advance(21_000);
  await until(() => !saveHealth().ok, "สถานะ");
  assert.equal(saveHealth().lastError, "spot: database or disk is full");
});

test("G17.44 ทุ่งเดินเวลาจริง: มอน ผู้เล่น หรือรอบคำนวณพัง ห้องและคนอื่นเดินต่อ", async () => {
  const { room } = await makeRoom(server, { slimes: [{ x: 2000, y: 800 }, { x: 2200, y: 800 }], spawn: { x: 1000, y: 800 }, manualClock: undefined });
  const bad = await join(server, room, "key-step-bad", "Bad");
  const good = await join(server, room, "key-step-good", "Good");
  let otherMonster = 0;
  const [m1, m2] = [room.monster("slime-1")!, room.monster("slime-2")!];
  mock.method(m1, "update", () => { throw new Error("bad monster"); });
  mock.method(m2, "update", () => { otherMonster++; });
  Object.defineProperty(room["runtimes"].get(bad.sessionId)!, "move", { get() { throw new Error("bad player"); }, set() {} });
  const x = room.state.players.get(good.sessionId)!.x;
  good.sdk.send(C2S.input, { seq: 1, moveX: 1, moveY: 0 });
  await until(() => room.state.players.get(good.sessionId)!.x > x + 20 && otherMonster > 3, "คนอื่นเดินต่อ");
  assert.deepEqual([...new Set(errors().map((e) => e.where))].sort(), ["FieldRoom.step.monster", "FieldRoom.step.player"]);
  mock.method(room["spots"], "tick", () => { throw new Error("whole step"); });
  await until(() => errors().some((e) => e.where === "FieldRoom.setFixedTimestep"), "จับที่ห้อง");
  await sleep(120);
  assert.ok(room.clients.length === 2);
});

test("G17.44 ข้อความที่ทำให้ห้องพัง: ผู้เล่นยังอยู่ ห้องรับข้อความถัดไป", async () => {
  const { room } = await makeRoom(server, { slimes: [], spawn: { x: 1000, y: 800 } });
  const a = await join(server, room, "key-message", "A");
  const broken = mock.method(room as any, "handleGrowth", () => { throw new Error("bad message"); });
  await sendAndWait(room, a, C2S.allocateStats, { requestId: newRequestId(), add: {} });
  await until(() => errors().some((e) => e.where === "FieldRoom.onMessage"), "จด");
  broken.mock.restore();
  await sendAndWait(room, a, C2S.input, { seq: 1, moveX: 1, moveY: 0 });
  room.advance(200);
  assert.ok(room.state.players.get(a.sessionId)!.x > 1000);
});

test("G17.44 เทสต์ที่เดินนาฬิกาเองยังเห็นข้อผิดพลาด", async () => {
  const { room } = await makeRoom(server, { slimes: [{ x: 2000, y: 800 }], spawn: { x: 1000, y: 800 } });
  mock.method(room.monster("slime-1")!, "update", () => { throw new Error("bad monster"); });
  assert.throws(() => room.advance(50), /bad monster/);
});

test("G17.44 เมืองเดินเวลาจริง: ผู้เล่นคนเดียวพัง คนอื่นเดินต่อ", async () => {
  const room = (await server.createRoom(ROOM_TOWN, {})) as unknown as TownRoom;
  const enter = async (playerKey: string) => {
    const { playerId } = await services.save.loadOrCreatePlayer(playerKey, "Town");
    await worldStore().setLastMap(playerId, FIRST_MAP.id);
    await worldStore().setLastMap(playerId, TOWN_MAP_ID);
    const p = watch(await server.sdk.joinById(room.roomId, { playerKey, name: "Town" }) as never);
    await until(() => room.state.players.has(p.sessionId), "เข้าเมือง");
    return p;
  };
  const bad = await enter("key-town-bad");
  const good = await enter("key-town-good");
  Object.defineProperty(room["runtimes"].get(bad.sessionId)!, "move", { get() { throw new Error("bad player"); }, set() {} });
  const at = { x: room.state.players.get(good.sessionId)!.x, y: room.state.players.get(good.sessionId)!.y };
  good.sdk.send(C2S.input, { seq: 1, moveX: 1, moveY: 1 });
  await until(() => Math.hypot(room.state.players.get(good.sessionId)!.x - at.x, room.state.players.get(good.sessionId)!.y - at.y) > 15, "คนอื่นเดินต่อ");
  assert.ok(errors().some((e) => e.where === "TownRoom.step.player"));
});

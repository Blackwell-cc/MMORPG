// (G1.30 เจ้าของสั่ง 25 ธ.ค. 2026) เข้าเกมใหม่ยืนที่เดิม: จดตอนออก หลุด ปิดเซิร์ฟเวอร์ และทุก 20 วินาทีเฉพาะคนที่ขยับ
// ห้องทุ่งและเมืองจริง + SQLite จริง นาฬิกาเดินเอง · กติกาของตารางอยู่ใน persistence/world-store.test.ts และ spots-v13-upgrade.test.ts
import { test, before, after, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join as joinPath } from "node:path";
import type { ColyseusTestServer } from "@colyseus/testing";
import type { Room as SdkRoom } from "@colyseus/sdk";
import { ARRIVAL_GUARD_MS, C2S, FIRST_MAP, S2C, readJoinRedirect, type TransferEvent, type WorldStore } from "@upclass/shared";
import { MEADOW_01, TOWN_01 } from "@upclass/shared/data/maps.ts";
import { PLAYER } from "@upclass/shared/data/player.ts";
import { ROOM_TOWN, TOWN_MAP_ID } from "@upclass/shared/data/world.ts";
import { compileCollision, isBlocked } from "@upclass/shared/rules/collision.ts";
import { createServer } from "../../src/app.ts";
import { createDurableServices, type DurableServices } from "../../src/persistence/index.ts";
import { resetFieldRoomConfig, type FieldRoomConfig, type ManualClock } from "../../src/rooms/config.ts";
import type { FieldRoom } from "../../src/rooms/FieldRoom.ts";
import { setServices } from "../../src/services.ts";
import { configureTownRoom, resetTownRoomConfig } from "../../src/town/config.ts";
import type { TownRoom } from "../../src/town/TownRoom.ts";
import { SPOT_SAVE_MS, standAt } from "../../src/world/last-spot.ts";
import { resetPresence } from "../../src/world/presence.ts";
import { resetTransferDesk } from "../../src/world/transfer-desk.ts";
import { bootFreePort } from "../rooms/boot-free-port.ts";
import { makeRoom, sendAndWait, until } from "../rooms/helpers.ts";

const dir = mkdtempSync(joinPath(tmpdir(), "upclass-return-spot-"));
let colyseus: ColyseusTestServer;
let services: DurableServices;

before(async () => {
  services = createDurableServices(joinPath(dir, "save.sqlite"));
  colyseus = await bootFreePort(createServer(services));
});
beforeEach(() => {
  resetTransferDesk();
  resetPresence();
});
afterEach(async () => {
  setServices(services);
  resetFieldRoomConfig();
  resetTownRoomConfig();
  await colyseus.cleanup();
  resetTransferDesk();
  resetPresence();
});
after(async () => {
  await colyseus.shutdown();
  await services.save.close();
  rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
});

const SPAWN = { x: 1000, y: 800 };
const SPOT = { x: 1523.25, y: 911.5 };
const TOWN_SPOT = { x: TOWN_01.spawn.x - 200, y: TOWN_01.spawn.y + 60 };

interface Page {
  sdk: SdkRoom;
  sessionId: string;
  transfers: TransferEvent[];
}

async function enter(room: FieldRoom | TownRoom, playerKey: string, extra: Record<string, unknown> = {}): Promise<Page> {
  const sdk = (await colyseus.sdk.joinById(room.roomId, { playerKey, name: "Back", ...extra })) as SdkRoom;
  const p: Page = { sdk, sessionId: sdk.sessionId, transfers: [] };
  sdk.onMessage(S2C.transfer, (m: TransferEvent) => p.transfers.push(m));
  sdk.onMessage("*", () => {});
  await (sdk as any).waitForInitialState();
  const { playerId } = await services.save.loadOrCreatePlayer(playerKey, "Back");
  await untilAsync(async () => (await services.world.getLastMap(playerId)) === room.state.mapId, "จดแมพตอนเข้า");
  return p;
}
async function untilAsync(check: () => Promise<boolean>, label: string): Promise<void> {
  for (const end = Date.now() + 3000; !(await check()); ) {
    if (Date.now() > end) throw new Error(`รอไม่ครบเวลา: ${label}`);
    await new Promise((r) => setTimeout(r, 10));
  }
}
async function field(opts: Partial<FieldRoomConfig> & { slimes?: { x: number; y: number }[] } = {}): Promise<{ room: FieldRoom; clock: ManualClock }> {
  const made = await makeRoom(colyseus, { slimes: [], spawn: SPAWN, ...opts });
  made.room.autoDispose = false;
  return made;
}
async function townRoom(clock: ManualClock = { t: 1_000_000 }): Promise<TownRoom> {
  configureTownRoom({ manualClock: clock, random: () => 0.5, playerSpawnJitter: 0 });
  const town = (await colyseus.createRoom(ROOM_TOWN, {})) as unknown as TownRoom;
  town.autoDispose = false;
  return town;
}
const me = (room: FieldRoom | TownRoom, p: Page) => room.state.players.get(p.sessionId)!;
const at = (room: FieldRoom | TownRoom, p: Page) => ({ x: me(room, p).x, y: me(room, p).y });
const put = (room: FieldRoom | TownRoom, p: Page, to: { x: number; y: number }) => void Object.assign(me(room, p), to);
const idOf = async (playerKey: string) => (await services.save.loadOrCreatePlayer(playerKey, "Back")).playerId;
const spotOf = async (playerKey: string) => services.world.getLastSpot(await idOf(playerKey));
const gone = (room: FieldRoom | TownRoom, p: Page) => until(() => !room.state.players.has(p.sessionId), "ออกจากห้องแล้ว");

async function cutLine(room: FieldRoom | TownRoom, p: Page) {
  (p.sdk as any).reconnection.enabled = false;
  await p.sdk.leave(false);
  await until(() => room.state.players.get(p.sessionId)?.disconnected === true, "หลุด");
}
/** นับการจดจุดยืน (และให้ล้มตามสั่ง) */
function spyWorld() {
  const spy = { saves: [] as { mapId: string; ids: string[] }[], fail: false };
  const real = services.world;
  const world: WorldStore = {
    setLastMap: (...a) => real.setLastMap(...a),
    getLastMap: (id) => real.getLastMap(id),
    visitedMaps: (id) => real.visitedMaps(id),
    getLastSpot: (id) => real.getLastSpot(id),
    getLastVitals: (id) => real.getLastVitals(id),
    getQuests: (id) => real.getQuests(id),
    advanceQuest: (i) => real.advanceQuest(i),
    saveSpots: async (mapId, spots) => {
      spy.saves.push({ mapId, ids: spots.map((s) => s.playerId) });
      if (spy.fail) throw new Error("disk full (จำลอง)");
      await real.saveSpots(mapId, spots);
    },
  };
  setServices({ ...services, world });
  return spy;
}

const vitalsOf = async (playerKey: string) => services.world.getLastVitals(await idOf(playerKey));
const mpOf = (room: FieldRoom, p: Page) => (room as any).runtimes.get(p.sessionId).growth as { mp: number; maxMp: number };

test("G1.31 ออกจากทุ่งแล้วเข้าใหม่: เลือดและมานาเท่าตอนออก ทั้งออกเอง หลุดจนหมดเวลา และย้ายไปแมพอื่นแล้วกลับมาเต็มเหมือนเดิม", async () => {
  const first = await field();
  const a = await enter(first.room, "vitals-leave");
  assert.equal(me(first.room, a).hp, me(first.room, a).maxHp, "ตัวใหม่เริ่มเต็ม");
  put(first.room, a, SPOT);
  me(first.room, a).hp = 37;
  mpOf(first.room, a).mp = 11;
  await a.sdk.leave();
  await gone(first.room, a);
  await untilAsync(async () => (await vitalsOf("vitals-leave"))?.hp === 37, "จดเลือดตอนออก");
  const second = await field();
  const b = await enter(second.room, "vitals-leave");
  assert.deepEqual({ ...at(second.room, b), hp: me(second.room, b).hp, mp: mpOf(second.room, b).mp }, { ...SPOT, hp: 37, mp: 11 });
  // หลุด (ปิดแท็บ เน็ตขาด) แล้วไม่กลับภายในเวลารอ
  me(second.room, b).hp = 21;
  mpOf(second.room, b).mp = 5;
  await cutLine(second.room, b);
  assert.deepEqual(await vitalsOf("vitals-leave"), { mapId: FIRST_MAP.id, hp: 21, mp: 5 }, "จดทันทีที่หลุด");
  // เปิดหน้าใหม่ระหว่างรอ = ตัวเดิม ค่าเดิม
  const c = await enter(second.room, "vitals-leave");
  assert.deepEqual([me(second.room, c).hp, mpOf(second.room, c).mp], [21, 5]);
  await c.sdk.leave();
  await gone(second.room, c);
  // แมพล่าสุดกลายเป็นเมือง: ค่าของทุ่งใช้ไม่ได้แล้ว
  await services.world.setLastMap(await idOf("vitals-leave"), TOWN_MAP_ID, TOWN_SPOT);
  assert.equal(await vitalsOf("vitals-leave"), null);
});

test("G4.62 เปลี่ยนแมพเลือดและมานาเท่าเดิม · ในเมืองค่อย ๆ ฟื้นเร็วทั้งคู่ · ออกจากเมืองได้เท่าที่ฟื้นแล้ว", async () => {
  const key = "vitals-maps", first = await field();
  const a = await enter(first.room, key);
  const max = me(first.room, a).maxHp, maxMp = mpOf(first.room, a).maxMp;
  me(first.room, a).hp = 30;
  mpOf(first.room, a).mp = 4;
  await a.sdk.leave();
  await gone(first.room, a);
  await services.world.setLastMap(await idOf(key), TOWN_MAP_ID);
  const town = await townRoom(), b = await enter(town, key);
  const mp = () => (town as any).runtimes.get(b.sessionId).growth.mp as number;
  const step = (n: number, full: number) => Math.min(full, n + Math.max(1, Math.ceil(full * 0.025)));
  assert.deepEqual([me(town, b).hp, mp()], [30, 4], "ไม่เต็มทันทีที่ถึงเมือง");
  (town as any).advance(500);
  (town as any).advance(500);
  assert.deepEqual([me(town, b).hp, mp()], [step(30, max), step(4, maxMp)], "จังหวะแรกครึ่งวินาทีหลังเข้า");
  const rested = [me(town, b).hp, mp()];
  await b.sdk.leave();
  await gone(town, b);
  await untilAsync(async () => (await vitalsOf(key))?.mapId === TOWN_MAP_ID, "จดตอนออกจากเมือง");
  await services.world.setLastMap(await idOf(key), FIRST_MAP.id);
  const second = await field(), c = await enter(second.room, key);
  assert.deepEqual([me(second.room, c).hp, mpOf(second.room, c).mp], rested, "ออกทุ่งด้วยเลือดเท่าที่ฟื้นแล้ว");
  await c.sdk.leave();
  await gone(second.room, c);
  await services.world.setLastMap(await idOf(key), TOWN_MAP_ID);
  const again = await townRoom(), d = await enter(again, key);
  for (let i = 0; i < 42; i++) (again as any).advance(500);
  assert.deepEqual([me(again, d).hp, (again as any).runtimes.get(d.sessionId).growth.mp], [max, maxMp], "ราว 20 วินาทีเต็มทั้งคู่ และไม่เกินค่าสูงสุด");
});

test("G1.31 เข้าใหม่แล้วไม่มีวันเจอตัวเองล้ม และค่าที่จดเกินเพดานถูกตัดลงเท่าเพดานปัจจุบัน", async () => {
  const id = await idOf("vitals-cap");
  await services.world.setLastMap(id, FIRST_MAP.id, { ...SPOT, hp: 99_999, mp: 99_999 });
  const { room } = await field();
  const a = await enter(room, "vitals-cap");
  assert.equal(me(room, a).hp, me(room, a).maxHp);
  assert.equal(mpOf(room, a).mp, mpOf(room, a).maxMp);
  await a.sdk.leave();
  await gone(room, a);
  await services.world.saveSpots(FIRST_MAP.id, [{ playerId: id, ...SPOT, hp: 0.2, mp: 0 }]);
  const again = await field();
  const b = await enter(again.room, "vitals-cap");
  assert.deepEqual([me(again.room, b).hp, mpOf(again.room, b).mp], [1, 0]);
});

test("ออกจากทุ่งแล้วเข้าใหม่ (ห้องใหม่ เหมือนเปิดเซิร์ฟเวอร์ใหม่): ยืนที่เดิมเป๊ะ · ตัวละครใหม่ยังเกิดที่จุดเกิด", async () => {
  const first = await field();
  const a = await enter(first.room, "spot-leave");
  assert.deepEqual(at(first.room, a), SPAWN, "ตัวละครใหม่ = จุดเกิดเดิม");
  assert.deepEqual(await spotOf("spot-leave"), { mapId: FIRST_MAP.id, ...SPAWN }, "จดพร้อมแมพล่าสุดตอนเข้า");
  put(first.room, a, SPOT);
  await a.sdk.leave();
  await gone(first.room, a);
  assert.deepEqual(await spotOf("spot-leave"), { mapId: FIRST_MAP.id, ...SPOT });
  await first.room.disconnect();

  const second = await field();
  const b = await enter(second.room, "spot-leave");
  assert.deepEqual(at(second.room, b), SPOT);
  assert.equal(me(second.room, b).hp, me(second.room, b).maxHp);
});

test("หลุด: จดทันที · กลับใน 30 วินาทีเล่นต่อที่เดิม · ไม่กลับแล้วเข้าใหม่ก็ที่เดิม", async () => {
  const { room } = await field({ reconnectWindowSeconds: 1 });
  const a = await enter(room, "spot-drop");
  put(room, a, SPOT);
  const token = a.sdk.reconnectionToken;
  await cutLine(room, a);
  assert.deepEqual(await spotOf("spot-drop"), { mapId: FIRST_MAP.id, ...SPOT }, "จดตั้งแต่ตอนหลุด ยังไม่ต้องรอหมดเวลา");
  const back = (await colyseus.sdk.reconnect(token)) as SdkRoom;
  back.onMessage("*", () => {});
  await until(() => room.state.players.get(a.sessionId)?.disconnected === false, "กลับมา");
  assert.deepEqual(at(room, a), SPOT);

  const far = { x: SPOT.x + 300, y: SPOT.y };
  put(room, a, far);
  await cutLine(room, { ...a, sdk: back });
  await until(() => !room.state.players.has(a.sessionId), "หมดเวลารอต่อใหม่", 5000);
  const b = await enter(room, "spot-drop");
  assert.deepEqual(at(room, b), far);
});

test("ทุก 20 วินาทีจดคนที่ขยับทั้งห้องในรายการเดียว · ยืนนิ่งไม่เขียน · จดไม่ได้แค่ log แล้วลองใหม่", async (t) => {
  const { room } = await field();
  const a = await enter(room, "spot-tick-a"), b = await enter(room, "spot-tick-b");
  const [idA, idB] = [await idOf("spot-tick-a"), await idOf("spot-tick-b")];
  const spy = spyWorld();
  room.advance(SPOT_SAVE_MS + 100);
  assert.equal(spy.saves.length, 0, "ไม่มีใครขยับ = ไม่เขียน");
  put(room, a, SPOT);
  put(room, b, { x: SPAWN.x + 1, y: SPAWN.y }); // ขยับไม่ถึงเกณฑ์
  room.advance(SPOT_SAVE_MS - 1000);
  assert.equal(spy.saves.length, 0, "ยังไม่ครบเวลา");
  room.advance(1000);
  assert.deepEqual(spy.saves, [{ mapId: FIRST_MAP.id, ids: [idA] }]);
  assert.deepEqual(await spotOf("spot-tick-a"), { mapId: FIRST_MAP.id, ...SPOT });
  put(room, a, { x: 1600, y: 900 });
  put(room, b, { x: 1700, y: 900 });
  const errors = t.mock.method(console, "error", () => {});
  spy.fail = true;
  room.advance(SPOT_SAVE_MS);
  await until(() => errors.mock.callCount() === 1, "log ครั้งเดียวต่อรอบ");
  spy.fail = false;
  room.advance(SPOT_SAVE_MS);
  assert.deepEqual(spy.saves.slice(1).map((s) => s.ids), [[idA, idB], [idA, idB]], "ทั้งห้องรายการเดียว และลองใหม่รอบหน้า");
  assert.deepEqual(await spotOf("spot-tick-b"), { mapId: FIRST_MAP.id, x: 1700, y: 900 });
});

test("ปิดเซิร์ฟเวอร์ (ห้องปิดขณะยังเล่นอยู่ และคนที่หลุดรอต่อใหม่): จุดล่าสุดอยู่ในไฟล์ก่อนห้องปิดเสร็จ", async () => {
  const { room, clock } = await field();
  const town = await townRoom(clock);
  const a = await enter(room, "spot-shut-a"), b = await enter(room, "spot-shut-b");
  await services.world.setLastMap(await idOf("spot-shut-c"), TOWN_MAP_ID);
  const c = await enter(town, "spot-shut-c");
  put(room, a, SPOT);
  put(room, b, { x: 1800, y: 950 });
  put(town, c, TOWN_SPOT);
  await cutLine(room, b);
  await Promise.all([room.disconnect(), town.disconnect()]);
  assert.deepEqual(await spotOf("spot-shut-a"), { mapId: FIRST_MAP.id, ...SPOT });
  assert.deepEqual(await spotOf("spot-shut-b"), { mapId: FIRST_MAP.id, x: 1800, y: 950 });
  assert.deepEqual(await spotOf("spot-shut-c"), { mapId: TOWN_MAP_ID, ...TOWN_SPOT });
});

test("เมือง: ออกแล้วเข้าใหม่ยืนที่เดิม · จุดของแมพอื่นไม่ถูกใช้", async () => {
  const town = await townRoom();
  const id = await idOf("spot-town");
  await services.world.setLastMap(id, TOWN_MAP_ID);
  const a = await enter(town, "spot-town");
  assert.deepEqual(at(town, a), { x: TOWN_01.spawn.x, y: TOWN_01.spawn.y }, "แมพล่าสุดไม่มีจุด = จุดเกิดเดิม");
  put(town, a, TOWN_SPOT);
  await a.sdk.leave();
  await gone(town, a);
  const b = await enter(town, "spot-town");
  assert.deepEqual(at(town, b), TOWN_SPOT);
  await b.sdk.leave();
  await gone(town, b);

  // จุดของแมพอื่น (เช่นแมพที่ปิดไปแล้ว): entry.ts ส่งมาเมือง และจุดนั้นไม่ถูกใช้ในเมือง
  await services.world.setLastMap(id, "old-map-9", { x: 3000, y: 3000 });
  const c = await enter(town, "spot-town");
  assert.deepEqual(at(town, c), { x: TOWN_01.spawn.x, y: TOWN_01.spawn.y });
});

test("จุดเดิมยืนไม่ได้แล้ว (ผังเปลี่ยน) = ที่ว่างที่ใกล้ที่สุด · นอกแมพ = ขอบแมพ", async () => {
  const world = compileCollision(MEADOW_01);
  // หาจุดในของกีดขวางจริงของทุ่ง
  let blocked: { x: number; y: number } | undefined;
  for (let y = 1500; y < 2800 && !blocked; y += 16) for (let x = 3000; x < 4600; x += 16) if (isBlocked(world, x, y, PLAYER.bodyRadius)) { blocked = { x, y }; break; }
  assert.ok(blocked);
  const id = await idOf("spot-blocked");
  await services.world.setLastMap(id, FIRST_MAP.id, blocked);
  const { room } = await field({ collision: world });
  const a = await enter(room, "spot-blocked");
  const now = at(room, a);
  assert.equal(isBlocked(world, now.x, now.y, PLAYER.bodyRadius), false);
  assert.ok(Math.hypot(now.x - blocked.x, now.y - blocked.y) <= 640, "ใกล้จุดเดิม");
  assert.ok(Math.hypot(now.x - SPAWN.x, now.y - SPAWN.y) > 640, "ไม่ใช่จุดเกิด");
  const out = standAt(world, { x: 99_999, y: -50 }, {});
  assert.ok(out.x <= world.width - PLAYER.bodyRadius && out.y >= PLAYER.bodyRadius);
  assert.equal(isBlocked(world, out.x, out.y, PLAYER.bodyRadius), false);
});

test("ผ่านประตู: ใช้จุดมาถึงของประตู ไม่ใช่จุดเดิมในแมพนั้น · แล้วจุดใหม่ถูกจดแทน", async () => {
  const { room, clock } = await field({ collision: compileCollision(MEADOW_01) });
  const town = await townRoom(clock);
  const gate = MEADOW_01.links!.find((l) => l.id === "town-gate")!;
  const arrive = TOWN_01.links!.find((l) => l.to === FIRST_MAP.id)!.arrive;
  const a = await enter(room, "spot-gate");
  put(room, a, gate.arrive);
  room.advance(100);
  put(room, a, gate);
  room.advance(100);
  await until(() => a.transfers.length === 1, "ได้ตั๋ว");
  await a.sdk.leave();
  const b = await enter(town, "spot-gate", { transferTicket: a.transfers[0]!.ticket });
  const there = at(town, b);
  assert.ok(Math.hypot(there.x - arrive.x, there.y - arrive.y) < 60, "จุดมาถึงของประตู");
  assert.deepEqual(await spotOf("spot-gate"), { mapId: TOWN_MAP_ID, ...there });
});

test("ล้มอยู่แล้วออก: กติกาล้มเดิม (เข้าใหม่ที่เมือง จุดเกิดเมือง) · ลุกตรงที่ล้มแล้วออก = กลับที่เดิม", async () => {
  const { room, clock } = await field();
  const town = await townRoom(clock);
  const a = await enter(room, "spot-fall");
  put(room, a, SPOT);
  const fall = (p: Page) => {
    const rt = (room as any).runtimes.get(p.sessionId);
    rt.state.hp = 0;
    (room as any).onPlayerKilled(rt);
    return rt;
  };
  const rt = fall(a);
  assert.equal(await spotOf("spot-fall"), null, "ล้ม = ลืมจุด");
  room.advance(SPOT_SAVE_MS * 1.2);
  assert.equal(await spotOf("spot-fall"), null, "นอนอยู่ไม่ถูกจด");
  (room as any).standUp(rt);
  assert.deepEqual(await spotOf("spot-fall"), { mapId: FIRST_MAP.id, ...SPOT }, "ลุกแล้วจดใหม่พร้อมแมพ");
  await a.sdk.leave();
  await gone(room, a);
  const b = await enter(room, "spot-fall");
  assert.deepEqual(at(room, b), SPOT);

  fall(b);
  await b.sdk.leave();
  await gone(room, b);
  const refused = await colyseus.sdk.joinById(room.roomId, { playerKey: "spot-fall", name: "Back" }).then(() => null, readJoinRedirect);
  assert.equal(refused?.mapId, TOWN_MAP_ID);
  const c = await enter(town, "spot-fall");
  assert.deepEqual(at(town, c), { x: TOWN_01.spawn.x, y: TOWN_01.spawn.y });
});

test("กลับมายืนข้างมอน: ช่วงกันโดนตอนมาถึงทำงานเหมือนเข้าปกติ จนกว่าจะเริ่มเล่น", async () => {
  await services.world.setLastMap(await idOf("spot-guard"), FIRST_MAP.id, SPOT);
  const { room } = await field({ slimes: [{ x: SPOT.x + 60, y: SPOT.y }], arrivalGuardMs: ARRIVAL_GUARD_MS });
  const slime = room.monster("slime-1")!;
  (slime as { def: unknown }).def = { ...slime.def, aggroRadius: 300 };
  const a = await enter(room, "spot-guard");
  assert.deepEqual(at(room, a), SPOT);
  room.advance(5000);
  assert.deepEqual([slime.targetSession, me(room, a).hp], [null, me(room, a).maxHp]);
  await sendAndWait(room, a as never, C2S.arrived, {});
  room.advance(5200); // (G1.31) 5 วินาทีตั้งตัว + มอนมองหา
  assert.equal(slime.targetSession, a.sessionId);
});

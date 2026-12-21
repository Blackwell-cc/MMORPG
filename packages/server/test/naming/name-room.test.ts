// G1.2 ตั้งชื่อตอนเข้าเกมครั้งแรก ผ่านห้องจริง + SQLite ชั่วคราว (แชมป์ 16 ธันวาคม 2026)
// เมืองและทุ่ง: ยังไม่ตั้งชื่อ = ได้ S2C.nameRequired ทุกครั้งที่เข้า/ต่อใหม่ · ตั้งสำเร็จ = ชื่อบนหัวเปลี่ยนทันที คนอื่นเห็น
// ส่งรหัสเดิมซ้ำหลังต่อใหม่ = ผลเดิม · รูปผิด = rejected bad-request · ตั้งแล้วเข้าใหม่ไม่ได้ nameRequired
import { test, after, before, afterEach } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join as joinPath } from "node:path";
import type { ColyseusTestServer } from "@colyseus/testing";
import type { Room as SdkRoom } from "@colyseus/sdk";
import { C2S, S2C, type NameRequiredEvent, type NameResult, type RejectedEvent } from "@upclass/shared";
import { FIRST_MAP } from "@upclass/shared";
import { ROOM_TOWN, TOWN_MAP_ID } from "@upclass/shared/data/world.ts";
import { createServer } from "../../src/app.ts";
import { createDurableServices, type DurableServices } from "../../src/persistence/index.ts";
import { resetFieldRoomConfig, type ManualClock } from "../../src/rooms/config.ts";
import { configureTownRoom, resetTownRoomConfig } from "../../src/town/config.ts";
import { resetPresence } from "../../src/world/presence.ts";
import { resetTransferDesk } from "../../src/world/transfer-desk.ts";
import { bootFreePort } from "../rooms/boot-free-port.ts";
import { makeRoom, until } from "../rooms/helpers.ts";

const dir = mkdtempSync(joinPath(tmpdir(), "upclass-name-room-"));
let colyseus: ColyseusTestServer;
let services: DurableServices;

before(async () => {
  resetTransferDesk();
  resetPresence();
  services = createDurableServices(joinPath(dir, "save.sqlite"));
  colyseus = await bootFreePort(createServer(services));
});
afterEach(async () => {
  resetTownRoomConfig();
  resetFieldRoomConfig();
  await colyseus.cleanup();
});
after(async () => {
  resetTransferDesk();
  await colyseus.shutdown();
  await services.save.close();
  rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
});

interface Seat {
  sdk: SdkRoom;
  checked: boolean;
  required: NameRequiredEvent[];
  results: NameResult[];
  rejected: RejectedEvent[];
}

const QUIET = [S2C.inventory, S2C.quest, S2C.transfer, S2C.action, S2C.hit, S2C.reward, S2C.pickupResult, S2C.growth, S2C.interaction, S2C.storageResult];
function seat(sdk: SdkRoom): Seat {
  const s: Seat = { sdk, checked: false, required: [], results: [], rejected: [] };
  sdk.onMessage(S2C.nameChecked, (m: { ok: boolean }) => { s.checked = m.ok; });
  sdk.onMessage(S2C.nameRequired, (m: NameRequiredEvent) => s.required.push(m));
  sdk.onMessage(S2C.nameResult, (m: NameResult) => s.results.push(m));
  sdk.onMessage(S2C.rejected, (m: RejectedEvent) => s.rejected.push(m));
  for (const t of QUIET) sdk.onMessage(t, () => {});
  return s;
}

async function townRoom() {
  const clock: ManualClock = { t: 4_000_000 };
  configureTownRoom({ manualClock: clock, random: () => 0.5, playerSpawnJitter: 0 });
  return colyseus.createRoom(ROOM_TOWN, {});
}

async function enter(roomId: string, playerKey: string, name: string, mapId = TOWN_MAP_ID): Promise<Seat> {
  const { playerId } = await services.save.loadOrCreatePlayer(playerKey, name);
  await services.world.setLastMap(playerId, mapId);
  const s = seat((await colyseus.sdk.joinById(roomId, { playerKey, name })) as SdkRoom);
  await (s.sdk as any).waitForInitialState();
  return s;
}

async function choose(s: Seat, requestId: unknown, name: unknown, appearance?: unknown): Promise<NameResult | RejectedEvent> {
  const r = s.results.length;
  const j = s.rejected.length;
  s.sdk.send(C2S.chooseName, { requestId, name, appearance });
  await until(() => s.results.length > r || s.rejected.length > j, "คำตอบตั้งชื่อ");
  return s.results.length > r ? s.results[r]! : s.rejected[j]!;
}

const nameOnHead = (room: { state: unknown }, sessionId: string) => (room.state as any).players.get(sessionId)?.name as string | undefined;

test("เมือง: ตัวละครใหม่ได้ nameRequired 1 ครั้ง · ตั้งสำเร็จชื่อบนหัวเปลี่ยน คนอื่นเห็น · ส่งซ้ำได้ผลเดิม · ชื่อซ้ำ taken", async () => {
  const room = await townRoom();
  const a = await enter(room.roomId, "name-town-a", "นักล่า-aaaa");
  const b = await enter(room.roomId, "name-town-b", "นักล่า-bbbb");
  await until(() => a.required.length === 1 && b.required.length === 1, "ได้หน้าตั้งชื่อ");
  assert.deepEqual(a.required, [{ current: "นักล่า-aaaa", maxLength: 16 }]);

  assert.deepEqual(await choose(a, "a-1", "  ใบไม้  เงิน "), { requestId: "a-1", ok: true, name: "ใบไม้ เงิน" });
  assert.equal(nameOnHead(room, a.sdk.sessionId), "ใบไม้ เงิน");
  await until(() => (b.sdk.state as any).players.get(a.sdk.sessionId)?.name === "ใบไม้ เงิน", "B เห็นชื่อใหม่ของ A");

  assert.deepEqual(await choose(a, "a-1", "อย่างอื่น"), { requestId: "a-1", ok: true, name: "ใบไม้ เงิน" }, "รหัสเดิม = ผลเดิม");
  assert.deepEqual(await choose(a, "a-2", "อย่างอื่น"), { requestId: "a-2", ok: false, reason: "already-named", name: "ใบไม้ เงิน" });
  assert.deepEqual(await choose(b, "b-1", "ใบไม้ เงิน"), { requestId: "b-1", ok: false, reason: "taken", name: "นักล่า-bbbb" });
  assert.deepEqual(await choose(b, "b-2", "x".repeat(17)), { requestId: "b-2", ok: false, reason: "too-long", name: "นักล่า-bbbb" });
  assert.equal(nameOnHead(room, b.sdk.sessionId), "นักล่า-bbbb", "ไม่สำเร็จ ชื่อบนหัวไม่เปลี่ยน");
  assert.equal(a.required.length, 1, "ตั้งแล้วไม่ส่งหน้าตั้งชื่อเพิ่ม");
});

test("เมือง: รูปข้อความผิด = rejected bad-request (มี requestId ถ้าอ่านได้) ไม่บันทึกอะไร", async () => {
  const room = await townRoom();
  const a = await enter(room.roomId, "name-bad", "Hunter");
  assert.deepEqual(await choose(a, "", "Aster"), { reason: "bad-request" });
  assert.deepEqual(await choose(a, "r-1", 5), { requestId: "r-1", reason: "bad-request" });
  assert.deepEqual(await choose(a, "r-2", "a".repeat(300)), { requestId: "r-2", reason: "bad-request" });
  for (const look of ["M00:0:0", "F10:1:1", "F03:10:0", "M08:1:5", "F03:0:0\n", {}, null, 3]) {
    assert.deepEqual(await choose(a, "bad-look", "Aster", look), { requestId: "bad-look", reason: "bad-request" });
  }
  const { playerId } = await services.save.loadOrCreatePlayer("name-bad", "Hunter");
  assert.deepEqual(await services.save.nameChoice(playerId), { name: "Hunter", chosen: false });
});

test("ทุ่ง: ได้ nameRequired · หลุดแล้วต่อใหม่ยังไม่ตั้ง = ได้อีก · ส่งรหัสเดิมหลังต่อใหม่ = ผลเดิม · ออกแล้วเข้าใหม่ไม่ได้ nameRequired ชื่อมาจากเซฟ", async () => {
  const { room } = await makeRoom(colyseus, { slimes: [], spawn: { x: 1000, y: 800 } });
  const a = await enter(room.roomId, "name-field", "นักล่า-ffff", FIRST_MAP.id);
  await until(() => a.required.length === 1, "ได้หน้าตั้งชื่อในทุ่ง");

  const token = a.sdk.reconnectionToken;
  (a.sdk as any).reconnection.enabled = false;
  await a.sdk.leave(false);
  await until(() => (room.state as any).players.get(a.sdk.sessionId)?.disconnected === true, "หลุด");
  const back = seat(await colyseus.sdk.reconnect(token));
  await until(() => back.required.length === 1, "ต่อใหม่แล้วได้หน้าตั้งชื่ออีก");
  assert.deepEqual(back.required[0], { current: "นักล่า-ffff", maxLength: 16 });

  assert.deepEqual(await choose(back, "f-1", "Meadow", "M08:3:0"), { requestId: "f-1", ok: true, name: "Meadow", appearance: "M08:3:0" });
  assert.deepEqual(await choose(back, "f-1", "Meadow", "M08:3:0"), { requestId: "f-1", ok: true, name: "Meadow", appearance: "M08:3:0" }, "ส่งซ้ำ (เช่นหลุดก่อนได้คำตอบ) = ผลเดิม");
  assert.equal(nameOnHead(room, back.sdk.sessionId), "Meadow");
  await back.sdk.leave(true);
  await until(() => (room.state as any).players.size === 0, "ออกจากทุ่ง");

  // ทุ่งว่างแล้วห้องปิดเอง: เข้าห้องทุ่งใหม่
  const { room: next } = await makeRoom(colyseus, { slimes: [], spawn: { x: 1000, y: 800 } });
  const again = await enter(next.roomId, "name-field", "นักล่า-ffff", FIRST_MAP.id);
  await until(() => nameOnHead(next, again.sdk.sessionId) === "Meadow", "เข้าใหม่ได้ชื่อจากเซฟ");
  await until(() => again.checked, "แจ้งหน้าจอว่าชื่อพร้อมแล้ว");
  assert.equal((next.state as any).players.get(again.sdk.sessionId).appearance, "M08:3:0");
  assert.equal(again.required.length, 0, "ตั้งแล้วไม่ได้หน้าตั้งชื่อ");
});

test("G1.12 town broadcasts committed appearance, even when a retry supplies a different look", async () => {
  const room = await townRoom();
  const a = await enter(room.roomId, "appearance-town-a", "One");
  const b = await enter(room.roomId, "appearance-town-b", "Two");
  const saved = { requestId: "look-1", ok: true, name: "Maple", appearance: "F03:5:1" };
  assert.deepEqual(await choose(a, "look-1", "Maple", saved.appearance), saved);
  assert.deepEqual(await choose(a, "look-1", "Other", "M01:0:0"), saved);
  await until(() => (b.sdk.state as any).players.get(a.sdk.sessionId)?.appearance === saved.appearance, "B sees A's appearance");
  await choose(b, "look-2", "Maple", "F09:9:4");
  assert.equal((room.state as any).players.get(b.sdk.sessionId).appearance, "");
});

for (const town of [false, true]) {
  test("G1.16 fresh session taking over keeps appearance for self and observers in " + (town ? "town" : "field"), async () => {
    const room = town ? await townRoom() : (await makeRoom(colyseus, { slimes: [], spawn: { x: 1000, y: 800 } })).room;
    const map = town ? TOWN_MAP_ID : FIRST_MAP.id;
    const key = town ? "swap-town-owner" : "swap-field-owner";
    const name = town ? "OakElm" : "ElmOak";
    const owner = await enter(room.roomId, key, "New", map);
    const observer = await enter(room.roomId, key + "-observer", "Observer", map);
    const appearance = "F05:3:2";
    assert.deepEqual(await choose(owner, "hair-1", name, appearance), { requestId: "hair-1", ok: true, name, appearance });
    const next = await enter(room.roomId, key, "New", map);
    const sid = next.sdk.sessionId;
    assert.equal((next.sdk.state as any).players.get(sid)?.appearance, appearance);
    await until(() => (observer.sdk.state as any).players.get(sid)?.appearance === appearance, "observer sees the same appearance");
    await next.sdk.leave(true);
    await observer.sdk.leave(true);
  });
}

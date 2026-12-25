import { AMBER_OPEN, CAMP_OPEN, WEST_OPEN } from "@upclass/shared/data/west-access.ts";
// ย้ายแมพข้ามห้องจริง ทุ่งใบอ่อน ↔ เมือง v69 ผ่านเซิร์ฟเวอร์ทดสอบ + SQLite จริง (ไม่ใช้เบราว์เซอร์) · เจ้าของไฟล์: ลูกทีม ข
// ผังจริงเปิดแล้วทั้งสองฝั่ง (ทุ่ง town-gate ↔ เมือง v69 meadow-gate · 13 ธ.ค.) ทุกเทสต์ในไฟล์นี้ใช้ผังจริงตรง ๆ ไม่ตั้งผังทดสอบ
// ลำดับที่เครื่องผู้เล่นทำ: ได้ S2C.transfer → ออกจากห้องเดิม → เข้าห้อง roomName พร้อม { transferTicket } ภายใน 30 วินาที
// (รอบ 2) ตัวละครเดียวอยู่ได้ห้องเดียว · ไม่มีตั๋วต้องเข้าแมพล่าสุด (ถูกปฏิเสธด้วย JOIN_REDIRECT_CODE บอกห้องที่ถูก)
// (รอบ 3) ทุ่งส่งภารกิจ · ถือตั๋วเก็บของไม่ได้ · ของที่กำลังเก็บตอนย้ายห้องไม่หาย · สองคนต่างห้องเห็นกันถูกต้อง
import { test, before, after, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join as joinPath } from "node:path";
import type { ColyseusTestServer } from "@colyseus/testing";
import { bootFreePort } from "../rooms/boot-free-port.ts";
import type { Room as SdkRoom } from "@colyseus/sdk";
import {
  C2S,
  CLOSE_CODE_MOVED,
  FIRST_MAP,
  PICKUP_RANGE,
  REJECT_TRANSFERRING,
  ROOM_FIELD,
  S2C,
  readJoinRedirect,
  type ActionEvent,
  type InventorySnapshot,
  type JoinRedirect,
  type PickupResult,
  type QuestEvent,
  type RejectedEvent,
  type RewardEvent,
  type TransferEvent,
} from "@upclass/shared";
import { QUESTS } from "@upclass/shared/data/quests.ts";
import { MEADOW_01, TOWN_01, type MapLayout } from "@upclass/shared/data/maps.ts";
import { PLAYER } from "@upclass/shared/data/player.ts";
import { ROOM_TOWN, TOWN_MAP_ID, TRANSFER_TICKET_MS } from "@upclass/shared/data/world.ts";
import { GATE_RETRY_MS } from "../../src/world/links.ts";
import { compileCollision, isBlocked, type CollisionWorld } from "@upclass/shared/rules/collision.ts";
import { createServer } from "../../src/app.ts";
import { setServices } from "../../src/services.ts";
import { createDurableServices, type DurableServices } from "../../src/persistence/index.ts";
import { configureFieldRoom, resetFieldRoomConfig, type ManualClock } from "../../src/rooms/config.ts";
import type { FieldRoom } from "../../src/rooms/FieldRoom.ts";
import { configureTownRoom, resetTownRoomConfig } from "../../src/town/config.ts";
import type { TownRoom } from "../../src/town/TownRoom.ts";
import { resetTransferDesk } from "../../src/world/transfer-desk.ts";
import { getPresence, resetPresence } from "../../src/world/presence.ts";
import { questSnapshot } from "../../src/world/world-services.ts";

const dir = mkdtempSync(joinPath(tmpdir(), "upclass-cross-"));
const file = joinPath(dir, "save.sqlite");
let colyseus: ColyseusTestServer;
let services: DurableServices;

before(async () => {
  services = createDurableServices(file);
  colyseus = await bootFreePort(createServer(services));
});
after(async () => {
  await colyseus.shutdown();
  await services.save.close();
  rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
});

/** ผังจริงของหัวหน้า (เปิดจุดเชื่อมแล้ว) · เทสต์แรกของไฟล์ยืนยันว่าเปิดอยู่จริง */
const MEADOW_LINKED: MapLayout = MEADOW_01;
const TOWN_LINKED: MapLayout = TOWN_01;
/** ประตูเมืองในทุ่ง (5500,3990) r56 · กลับจากเมืองลงที่ (5500,3808) */
const GATE = MEADOW_LINKED.links!.find((l) => l.id === "town-gate")!;
/** ประตูเมือง v69 ทางไปทุ่ง (ตะวันออกเฉียงเหนือ) · มาจากทุ่งลงที่ arrive ใต้ประตู แล้วเดินขึ้นเหนือเข้าวงเพื่อกลับทุ่ง */
const TOWN_GATE = TOWN_LINKED.links!.find((l) => l.id === "meadow-gate")!;
const TOWN_WORLD = compileCollision(TOWN_01);
/** จุดเกิดทดสอบในทุ่ง: ใต้ประตูเมือง 340 พิกเซล เดินขึ้นตรง ๆ ถึงวงประตูราว 1.3 วินาที */
const FIELD_START = { x: GATE.x, y: GATE.y - 340 };

let clock: ManualClock;
let opened: (FieldRoom | TownRoom)[] = [];

beforeEach(() => {
  // ห้องทั้งสองใช้นาฬิกาเดียวกัน ตั๋วที่ออกในห้องหนึ่งจึงหมดอายุตามเวลาเดียวกับอีกห้อง
  clock = { t: 3_000_000 };
  resetTransferDesk();
  resetPresence();
  // ทุ่งใช้ขอบชนจริงของ MEADOW_01 (ค่าเริ่ม) ไม่มีสไลม์ เกิดที่ FIELD_START
  configureFieldRoom({ manualClock: clock, random: () => 0.1, slimeSpawns: [], playerSpawn: FIELD_START, playerSpawnJitter: 0 });
  configureTownRoom({ manualClock: clock, random: () => 0.5, playerSpawnJitter: 0 });
});
afterEach(async () => {
  // เทสต์ที่สลับระบบเก็บของ (gateLoot) คืนชุดบริการจริง
  setServices(services);
  for (const r of opened) await r.disconnect().catch(() => {});
  opened = [];
  resetFieldRoomConfig();
  resetTownRoomConfig();
  resetTransferDesk();
  await colyseus.cleanup();
  assert.equal(getPresence().size, 0, "ห้องปิดแล้วทะเบียนว่าง");
});

async function openRooms(): Promise<{ field: FieldRoom; town: TownRoom }> {
  const field = (await colyseus.createRoom(ROOM_FIELD, {})) as unknown as FieldRoom;
  const town = (await colyseus.createRoom(ROOM_TOWN, {})) as unknown as TownRoom;
  // ผู้เล่นออกจนห้องว่างแล้วห้องยังอยู่ให้กลับมา (ของจริงสร้างห้องใหม่ให้เองด้วย joinOrCreate)
  field.autoDispose = false;
  town.autoDispose = false;
  opened.push(field, town);
  return { field, town };
}

interface Traveller {
  sdk: SdkRoom;
  sessionId: string;
  transfers: TransferEvent[];
  rejected: RejectedEvent[];
  actions: ActionEvent[];
  rewards: RewardEvent[];
  quests: QuestEvent[];
  inventories: InventorySnapshot[];
  pickups: PickupResult[];
  /** รหัสปิดการเชื่อมต่อเมื่อเซิร์ฟเวอร์ตัดหน้านี้ (null = ยังต่ออยู่) */
  closedWith: number | null;
}

function listen(sdk: SdkRoom): Traveller {
  const t: Traveller = {
    sdk,
    sessionId: sdk.sessionId,
    transfers: [],
    rejected: [],
    actions: [],
    rewards: [],
    quests: [],
    inventories: [],
    pickups: [],
    closedWith: null,
  };
  sdk.onMessage(S2C.transfer, (m: TransferEvent) => t.transfers.push(m));
  sdk.onMessage(S2C.quest, (m: QuestEvent) => t.quests.push(m));
  sdk.onMessage(S2C.inventory, (m: InventorySnapshot) => t.inventories.push(m));
  sdk.onMessage(S2C.pickupResult, (m: PickupResult) => t.pickups.push(m));
  sdk.onMessage(S2C.rejected, (m: RejectedEvent) => t.rejected.push(m));
  sdk.onMessage(S2C.action, (m: ActionEvent) => t.actions.push(m));
  sdk.onMessage(S2C.reward, (m: RewardEvent) => t.rewards.push(m));
  // ข้อความอื่นไม่ใช้ในเทสต์นี้
  sdk.onMessage("*", () => {});
  sdk.onLeave((code: number) => {
    t.closedWith = code;
  });
  return t;
}

/** การเข้าห้องต้องถูกปฏิเสธพร้อมบอกห้องที่ถูก */
async function redirected(join: Promise<unknown>): Promise<JoinRedirect> {
  try {
    await join;
  } catch (err) {
    const r = readJoinRedirect(err);
    if (r) return r;
    throw err;
  }
  assert.fail("ควรถูกปฏิเสธพร้อมบอกห้องที่ถูก");
}

async function playerIdOf(playerKey: string): Promise<string> {
  return (await services.save.loadOrCreatePlayer(playerKey, "Trav")).playerId;
}

const TO_FIELD: JoinRedirect = { reason: "wrong-map", mapId: FIRST_MAP.id, roomName: ROOM_FIELD };
const TO_TOWN: JoinRedirect = { reason: "wrong-map", mapId: TOWN_MAP_ID, roomName: ROOM_TOWN };

async function enter(room: FieldRoom | TownRoom, playerKey: string, extra: Record<string, unknown> = {}): Promise<Traveller> {
  const sdk = (await colyseus.sdk.joinById(room.roomId, { playerKey, name: "Trav", ...extra })) as SdkRoom;
  const t = listen(sdk);
  await (sdk as any).waitForInitialState();
  return t;
}

/** ออกเอง แล้วรอให้ห้องเอาตัวละครออก */
async function leave(room: FieldRoom | TownRoom, t: Traveller) {
  await t.sdk.leave();
  await until(() => !room.state.players.has(t.sessionId), "ห้องเอาตัวละครออกแล้ว");
}

/** หลุดแบบไม่ตั้งใจ (เน็ตหลุด) ห้องเก็บที่นั่งไว้ให้ต่อกลับ */
async function drop(room: FieldRoom | TownRoom, t: Traveller) {
  (t.sdk as any).reconnection.enabled = false;
  await t.sdk.leave(false);
  await until(() => room.state.players.get(t.sessionId)?.disconnected === true, "เซิร์ฟเวอร์รู้ว่าหลุด");
}

async function until(check: () => boolean, label: string, timeoutMs = 3000): Promise<void> {
  const started = Date.now();
  while (!check()) {
    if (Date.now() - started > timeoutMs) throw new Error(`รอไม่ครบเวลา: ${label}`);
    await new Promise((r) => setTimeout(r, 10));
  }
}

async function lastMapBecomes(playerId: string, mapId: string) {
  const started = Date.now();
  for (;;) {
    const now = await services.world.getLastMap(playerId);
    if (now === mapId) return;
    if (Date.now() - started > 3000) assert.equal(now, mapId, "แมพล่าสุดในฐานข้อมูล");
    await new Promise((r) => setTimeout(r, 10));
  }
}

async function input(room: FieldRoom | TownRoom, t: Traveller, moveX: number, moveY: number) {
  const handled = (room as any).waitForMessage(C2S.input);
  t.sdk.send(C2S.input, { seq: 1, moveX, moveY });
  await handled;
}

/** กดเดินทิศเดียวค้างไว้จนได้ตั๋ว (ผู้เล่นถูกแช่ทันทีที่ได้ตั๋ว เดินเวลาเกินจึงไม่ขยับเพิ่ม) */
async function walkToTicket(room: FieldRoom | TownRoom, t: Traveller, moveX: number, moveY: number, ms: number): Promise<TransferEvent> {
  const before = t.transfers.length;
  await input(room, t, moveX, moveY);
  room.advance(ms);
  await until(() => t.transfers.length === before + 1, "ได้ตั๋วย้ายแมพ");
  return t.transfers[before]!;
}

function at(room: FieldRoom | TownRoom, t: Traveller): { id: string; x: number; y: number } {
  const s = room.state.players.get(t.sessionId)!;
  return { id: s.id, x: s.x, y: s.y };
}

const xy = (p: { x: number; y: number }) => ({ x: p.x, y: p.y });
const inside = (p: { x: number; y: number }, l: { x: number; y: number; radius: number }) => Math.hypot(p.x - l.x, p.y - l.y) <= l.radius;

test("ทุ่ง → ประตูเมือง → เมือง v69 ใต้ประตู → เดินขึ้นเหนือเข้าวง → กลับทุ่งใต้ประตูเมือง · แมพล่าสุดตามจริง", async () => {
  const { field, town } = await openRooms();
  const KEY = "cross-key-trip";
  const meadowWorld: CollisionWorld = field.collision;
  assert.equal(isBlocked(meadowWorld, FIELD_START.x, FIELD_START.y, PLAYER.bodyRadius), false, "จุดเริ่มทดสอบในทุ่งว่าง");

  const p = await enter(field, KEY);
  const id = at(field, p).id;
  assert.deepEqual(xy(at(field, p)), FIELD_START);
  await lastMapBecomes(id, FIRST_MAP.id);

  // เดินขึ้นเหนือตามขอบชนจริงของทุ่งจนเข้าวงประตูเมือง
  const toTown = await walkToTicket(field, p, 0, 1, 2000);
  assert.equal(toTown.fromMapId, FIRST_MAP.id);
  assert.equal(toTown.toMapId, TOWN_MAP_ID);
  assert.equal(toTown.roomName, ROOM_TOWN);
  assert.equal(toTown.linkId, "town-gate");
  assert.ok(toTown.expiresAt > clock.t - 2000 && toTown.expiresAt <= clock.t + TRANSFER_TICKET_MS);
  const stopped = xy(at(field, p));
  assert.ok(inside(stopped, GATE), `หยุดในวงประตู ${JSON.stringify(stopped)}`);

  // ถูกแช่: กดเดินต่อไม่ขยับ ไม่ได้ตั๋วใบที่สอง
  await input(field, p, 1, 1);
  field.advance(500);
  assert.deepEqual(xy(at(field, p)), stopped);
  assert.equal(p.transfers.length, 1);

  // เปลี่ยนห้อง: ออกจากทุ่ง แล้วเข้าเมืองพร้อมตั๋ว
  await leave(field, p);
  const q = await enter(town, KEY, { transferTicket: toTown.ticket });
  const arrived = at(town, q);
  assert.equal(arrived.id, id, "ตัวละครเดียวกัน");
  assert.deepEqual(xy(arrived), TOWN_GATE.arrive, "ยืนที่จุดลงใต้ประตูเมือง");
  assert.equal(isBlocked(TOWN_WORLD, arrived.x, arrived.y, PLAYER.bodyRadius), false, "จุดลงไม่ทับของกีดขวาง");
  assert.deepEqual(town.lastRedeem.get(id)?.ok, true);
  await lastMapBecomes(id, TOWN_MAP_ID);

  // มาถึงแล้วไม่เด้งกลับเอง ยืนนิ่ง 1 วินาทีไม่มีตั๋ว
  town.advance(1000);
  assert.equal(q.transfers.length, 0);

  // เดินขึ้นเหนือเข้าวงประตูเมืองทางกลับทุ่ง
  const toField = await walkToTicket(town, q, 0, -1, 1000);
  assert.equal(toField.fromMapId, TOWN_MAP_ID);
  assert.equal(toField.toMapId, FIRST_MAP.id);
  assert.equal(toField.roomName, ROOM_FIELD);
  assert.equal(toField.linkId, "meadow-gate");
  assert.ok(inside(at(town, q), TOWN_GATE), "หยุดในวงประตูเมือง");

  await leave(town, q);
  const back = await enter(field, KEY, { transferTicket: toField.ticket });
  const home = at(field, back);
  assert.deepEqual(xy(home), GATE.arrive, "กลับทุ่งเหนือประตูใต้");
  assert.equal(isBlocked(meadowWorld, home.x, home.y, PLAYER.bodyRadius), false);
  await lastMapBecomes(id, FIRST_MAP.id);

  // มาถึงทุ่งแล้วไม่ได้ตั๋วกลับเมืองทันที
  field.advance(1000);
  assert.equal(back.transfers.length, 0);
});

test("ตั๋วของคนอื่นใช้ไม่ได้ (ตั๋วเจ้าของไม่เสีย) · ตั๋วใช้ซ้ำไม่ได้ · ตั๋วผิดแมพถูกส่งกลับแมพล่าสุด ทั้งเมืองและทุ่ง", async () => {
  const { field, town } = await openRooms();
  const OWNER = "cross-key-owner";
  const p = await enter(field, OWNER);
  const ownerId = at(field, p).id;
  const t1 = await walkToTicket(field, p, 0, 1, 2000);

  // คนอื่น (ตัวละครที่อยู่เมืองอยู่แล้ว) ถือตั๋วนี้เข้าเมือง: ได้จุดเกิดปกติ
  await services.world.setLastMap(await playerIdOf("cross-key-thief"), TOWN_MAP_ID);
  const thief = await enter(town, "cross-key-thief", { transferTicket: t1.ticket });
  const thiefId = at(town, thief).id;
  assert.notEqual(thiefId, ownerId);
  assert.deepEqual(town.lastRedeem.get(thiefId), { ok: false, reason: "not-yours" });
  assert.deepEqual(xy(at(town, thief)), xy(TOWN_01.spawn));
  await leave(town, thief);

  // เจ้าของยังใช้ได้
  await leave(field, p);
  const q = await enter(town, OWNER, { transferTicket: t1.ticket });
  assert.deepEqual(xy(at(town, q)), TOWN_GATE.arrive);
  const t2 = await walkToTicket(town, q, 0, -1, 1000);
  await leave(town, q);

  // ตั๋วเข้าเมืองใบเดิมใช้ซ้ำ: เข้าแบบไม่มีตั๋ว ยืนที่เดิม (G1.30) · ที่เดิมอยู่ในวงประตู จึงได้จุดหน้าประตู
  const again = await enter(town, OWNER, { transferTicket: t1.ticket });
  assert.deepEqual(town.lastRedeem.get(ownerId), { ok: false, reason: "used" });
  assert.deepEqual(xy(at(town, again)), TOWN_GATE.arrive);
  await leave(town, again);

  // ตั๋วเข้าเมืองเอาไปเข้าทุ่ง: ไม่ใช่ตั๋วที่ใช้ได้ แมพล่าสุดคือเมือง จึงถูกส่งกลับเมือง และไม่ทำให้ตั๋วเข้าทุ่ง (t2) เสีย
  assert.deepEqual(await redirected(enter(field, OWNER, { transferTicket: t1.ticket })), TO_TOWN);

  // ตั๋วเข้าทุ่งใช้ได้ครั้งเดียว
  const home = await enter(field, OWNER, { transferTicket: t2.ticket });
  assert.deepEqual(xy(at(field, home)), GATE.arrive);
  await leave(field, home);
  const twice = await enter(field, OWNER, { transferTicket: t2.ticket });
  assert.deepEqual(xy(at(field, twice)), GATE.arrive, "ตั๋วที่ใช้แล้ว = เข้าแบบไม่มีตั๋ว ยืนที่เดิม (G1.30)");
});

test("หลุดระหว่างมีตั๋ว: ต่อกลับได้ตั๋วเดิม · เปิดหน้าใหม่รับช่วงตัวละครก็ได้ตั๋วเดิม · ตั๋วยังใช้ได้ (ทุ่งและเมือง)", async () => {
  const { field, town } = await openRooms();
  const KEY = "cross-key-drop";
  const p = await enter(field, KEY);
  const t1 = await walkToTicket(field, p, 0, 1, 2000);
  const frozenAt = xy(at(field, p));

  // ทุ่ง: เน็ตหลุดแล้วต่อกลับด้วยรหัสต่อใหม่
  const token = p.sdk.reconnectionToken;
  await drop(field, p);
  field.advance(1000);
  const back = listen(await colyseus.sdk.reconnect(token));
  await until(() => back.transfers.length === 1, "ได้ตั๋วซ้ำหลังต่อกลับ");
  assert.deepEqual(back.transfers[0], t1, "ตั๋วใบเดิม เวลาหมดอายุเดิม");
  // ยังถูกแช่
  await input(field, back, 0, 1);
  field.advance(300);
  assert.deepEqual(xy(at(field, back)), frozenAt);

  // ทุ่ง: หลุดอีกครั้งแล้วเปิดหน้าใหม่ (ไม่มีรหัสต่อใหม่) ภายในเวลารอ = รับช่วงตัวละคร
  await drop(field, back);
  const fresh = await enter(field, KEY);
  await until(() => fresh.transfers.length === 1, "หน้าใหม่ได้ตั๋วเดิม");
  assert.equal(fresh.transfers[0]!.ticket, t1.ticket);
  assert.deepEqual(xy(at(field, fresh)), frozenAt, "รับช่วงตำแหน่งเดิม");
  assert.equal(field.state.players.size, 1, "ไม่มีตัวละครซ้ำ");

  // ตั๋วยังใช้ได้
  await leave(field, fresh);
  const q = await enter(town, KEY, { transferTicket: t1.ticket });
  assert.deepEqual(xy(at(town, q)), TOWN_GATE.arrive);

  // เมือง: ได้ตั๋วกลับทุ่ง หลุด ต่อกลับ ได้ตั๋วเดิม
  const t2 = await walkToTicket(town, q, 0, -1, 1000);
  const townToken = q.sdk.reconnectionToken;
  await drop(town, q);
  const qBack = listen(await colyseus.sdk.reconnect(townToken));
  await until(() => qBack.transfers.length === 1, "ได้ตั๋วซ้ำหลังต่อกลับในเมือง");
  assert.deepEqual(qBack.transfers[0], t2);

  // เมือง: เปิดหน้าใหม่รับช่วงก็ได้ตั๋วเดิม
  await drop(town, qBack);
  const qFresh = await enter(town, KEY);
  await until(() => qFresh.transfers.length === 1, "หน้าใหม่ในเมืองได้ตั๋วเดิม");
  assert.equal(qFresh.transfers[0]!.ticket, t2.ticket);
  await leave(town, qFresh);
  const home = await enter(field, KEY, { transferTicket: t2.ticket });
  assert.deepEqual(xy(at(field, home)), GATE.arrive);
});

test("ปิดเปิดเซิร์ฟเวอร์: แมพล่าสุดยังถูกต้อง · ตั๋วที่ค้างไม่รอด (อยู่ในหน่วยความจำ) ต้องกลับแมพล่าสุด", async () => {
  let { field, town } = await openRooms();
  const KEY = "cross-key-restart";
  const p = await enter(field, KEY);
  const id = at(field, p).id;
  const t1 = await walkToTicket(field, p, 0, 1, 2000);
  await leave(field, p);
  const q = await enter(town, KEY, { transferTicket: t1.ticket });
  await lastMapBecomes(id, TOWN_MAP_ID);
  const t2 = await walkToTicket(town, q, 0, -1, 1000);

  // ปิดห้องทั้งหมดและไฟล์บันทึก ล้างตั๋วในหน่วยความจำ แล้วเปิดไฟล์เดิมใหม่
  for (const r of opened) await r.disconnect().catch(() => {});
  opened = [];
  await colyseus.cleanup();
  await services.save.close();
  resetTransferDesk();
  services = createDurableServices(file);
  setServices(services);

  assert.equal(await services.world.getLastMap(id), TOWN_MAP_ID, "แมพล่าสุดรอดการปิดเปิด");
  assert.equal(getPresence().size, 0, "ไม่มีตัวละครค้างในทะเบียน");
  ({ field, town } = await openRooms());
  // ตั๋วก่อนปิดเซิร์ฟเวอร์ใช้ไม่ได้แล้ว: เข้าทุ่งไม่ได้ ถูกส่งกลับเมือง (แมพล่าสุด)
  assert.deepEqual(await redirected(enter(field, KEY, { transferTicket: t2.ticket })), TO_TOWN);
  const back = await enter(town, KEY);
  assert.equal(at(town, back).id, id);
  assert.deepEqual(xy(at(town, back)), TOWN_GATE.arrive, "ออกตอนยืนในวงประตูเมือง: เกิดหน้าประตู (G1.30)");
  await lastMapBecomes(id, TOWN_MAP_ID);
});

test("ตัวละครเดียวอยู่ได้ห้องเดียว: อยู่ทุ่งแล้วเข้าเมืองไม่มีตั๋ว = in-other-room · หลุดค้างแล้วเปิดหน้าใหม่ไปรับช่วงที่ห้องเดิม", async () => {
  const { field, town } = await openRooms();
  const KEY = "cross-key-one-room";
  const IN_FIELD: JoinRedirect = { reason: "in-other-room", mapId: FIRST_MAP.id, roomName: ROOM_FIELD };
  let p = await enter(field, KEY);

  // เล่นอยู่ในทุ่ง: เข้าเมืองไม่ได้ (บอกว่าตัวละครอยู่ทุ่ง)
  assert.deepEqual(await redirected(enter(town, KEY)), IN_FIELD);
  // (G18.26) เข้าทุ่งซ้ำขณะหน้าเก่ายังต่ออยู่ = หน้าใหม่รับช่วงที่ห้องเดิม หน้าเก่าถูกตัดด้วย CLOSE_CODE_MOVED · ทะเบียนยังชี้ทุ่ง
  const old = p;
  p = await enter(field, KEY);
  await until(() => old.closedWith !== null, "หน้าเก่าถูกตัด");
  assert.equal(old.closedWith, CLOSE_CODE_MOVED);
  assert.equal(field.state.players.size, 1, "ไม่มีตัวละครซ้ำ");
  assert.equal(getPresence().where(at(field, p).id)?.roomId, field.roomId);
  // แม้แมพล่าสุดจะเป็นเมือง ตัวละครที่อยู่ทุ่งก็ยังเข้าเมืองไม่ได้ถ้าไม่มีตั๋ว
  await services.world.setLastMap(at(field, p).id, TOWN_MAP_ID);
  assert.deepEqual(await redirected(enter(town, KEY)), IN_FIELD);
  assert.equal(town.state.players.size, 0);

  // หลุดค้าง (รอต่อใหม่) ก็ยังนับว่าอยู่ทุ่ง · เปิดหน้าใหม่ที่ทุ่ง = รับช่วงตัวละคร
  await drop(field, p);
  assert.deepEqual(await redirected(enter(town, KEY)), IN_FIELD);
  const fresh = await enter(field, KEY);
  assert.equal(field.state.players.size, 1, "ไม่มีตัวละครซ้ำ");
  assert.equal(getPresence().where(at(field, fresh).id)?.roomId, field.roomId);

  // ออกจริงแล้ว ทะเบียนว่าง เข้าห้องตามแมพล่าสุดได้ (ตั้งไว้เป็นเมือง)
  await leave(field, fresh);
  assert.equal(getPresence().size, 0);
  const q = await enter(town, KEY);
  assert.deepEqual(xy(at(town, q)), xy(TOWN_01.spawn));
});

test("เข้าห้องใหม่ด้วยตั๋วก่อนออกห้องเก่า: ห้องเก่าปล่อยตัวละคร ตัดหน้าเก่าด้วย CLOSE_CODE_MOVED · EXP ไม่หายไม่ซ้ำ", async () => {
  // มีสไลม์ 1 ตัวข้างจุดเริ่ม ฆ่าก่อนเพื่อให้มี EXP ที่บันทึกแล้ว
  configureFieldRoom({
    manualClock: clock,
    random: () => 0.1,
    slimeSpawns: [{ x: FIELD_START.x + 60, y: FIELD_START.y }],
    playerSpawn: FIELD_START,
    playerSpawnJitter: 0,
  });
  const { field, town } = await openRooms();
  const KEY = "cross-key-release";
  const p = await enter(field, KEY);
  const id = at(field, p).id;
  for (let i = 0; i < 12 && p.rewards.length === 0; i++) {
    const m = field.monster("slime-1")!.state;
    const handled = (field as any).waitForMessage(C2S.attack);
    p.sdk.send(C2S.attack, { requestId: `rel-${i}`, kind: "basic", aimX: m.x, aimY: m.y });
    await handled;
    field.advance(450);
    await new Promise((r) => setTimeout(r, 20));
  }
  await until(() => p.rewards.length === 1, "ฆ่าสไลม์ได้ EXP");
  await field.settleSaves();
  const earned = await services.save.loadOrCreatePlayer(KEY, "Trav");
  assert.ok(earned.exp > 0 || earned.level > 1, "บันทึก EXP แล้ว");

  const t1 = await walkToTicket(field, p, 0, 1, 2500);
  (p.sdk as any).reconnection.enabled = false;
  // ไม่ออกจากทุ่ง เข้าเมืองเลย (ลำดับผิด หรือหน้าเก่าค้าง): ทุ่งต้องปล่อยตัวละครก่อน
  const q = await enter(town, KEY, { transferTicket: t1.ticket });
  assert.deepEqual(xy(at(town, q)), TOWN_GATE.arrive);
  assert.equal(field.state.players.size, 0, "ทุ่งไม่มีตัวละครนี้แล้ว");
  assert.equal(town.state.players.size, 1);
  assert.equal(getPresence().where(id)?.roomId, town.roomId);
  await until(() => p.closedWith !== null, "หน้าเก่าถูกตัด");
  assert.equal(p.closedWith, CLOSE_CODE_MOVED);

  // EXP ในเมือง = ที่บันทึก ไม่หาย ไม่ซ้ำ · ฐานข้อมูลไม่เปลี่ยน
  const inTown = town.state.players.get(q.sessionId)!;
  assert.deepEqual({ level: inTown.level, exp: inTown.exp }, { level: earned.level, exp: earned.exp });
  const after = await services.save.loadOrCreatePlayer(KEY, "Trav");
  assert.deepEqual({ level: after.level, exp: after.exp }, { level: earned.level, exp: earned.exp });
});

test("หลุดค้างในทุ่งขณะถือตั๋ว แล้วเปิดหน้าใหม่เข้าเมืองด้วยตั๋ว: ทุ่งปิดที่นั่งรอต่อใหม่ · รหัสต่อใหม่เก่าใช้ไม่ได้", async () => {
  const { field, town } = await openRooms();
  const KEY = "cross-key-drop-move";
  const p = await enter(field, KEY);
  const t1 = await walkToTicket(field, p, 0, 1, 2000);
  const token = p.sdk.reconnectionToken;
  await drop(field, p);

  const q = await enter(town, KEY, { transferTicket: t1.ticket });
  assert.deepEqual(xy(at(town, q)), TOWN_GATE.arrive);
  assert.equal(field.state.players.size, 0);
  await assert.rejects(colyseus.sdk.reconnect(token), "ที่นั่งรอต่อใหม่ในทุ่งปิดแล้ว");
  assert.equal(town.state.players.size, 1, "ไม่มีตัวละครซ้ำ");
});

test("แช่ตอนมีตั๋ว: ตีไม่ได้ ตอบ transferring · ตั๋วหมดอายุแล้วตีได้", async () => {
  const { field } = await openRooms();
  const p = await enter(field, "cross-key-no-attack");
  await walkToTicket(field, p, 0, 1, 2000);
  const me = at(field, p);
  const attack = async (requestId: string) => {
    const handled = (field as any).waitForMessage(C2S.attack);
    p.sdk.send(C2S.attack, { requestId, kind: "basic", aimX: me.x + 50, aimY: me.y });
    await handled;
  };

  await attack("frozen-1");
  await until(() => p.rejected.some((r) => r.requestId === "frozen-1"), "ถูกปฏิเสธ");
  assert.deepEqual(p.rejected.find((r) => r.requestId === "frozen-1"), { requestId: "frozen-1", reason: REJECT_TRANSFERRING });
  field.advance(500);
  assert.equal(p.actions.length, 0, "ไม่มีท่าโจมตีเกิดขึ้น");

  // ตั๋วหมดอายุ: กลับมาตีได้ (ยังยืนในวง ต้องเดินออกก่อนจึงได้ตั๋วใหม่)
  field.advance(TRANSFER_TICKET_MS);
  await attack("thawed-1");
  await until(() => p.actions.length > 0, "ตีได้หลังตั๋วหมดอายุ");
  assert.equal(p.rejected.some((r) => r.requestId === "thawed-1"), false);
});

test("กลับแมพล่าสุด: ตัวละครใหม่ = ทุ่ง · แมพล่าสุดเมือง = เมือง · แมพที่ไม่มีแล้ว = เมือง · ทุกกรณีบอกห้องที่ถูก", async () => {
  const { field, town } = await openRooms();

  // ตัวละครใหม่ (เกมจริงตอนนี้: ทุกคนเข้าทุ่ง) เข้าทุ่งได้ เข้าเมืองถูกส่งไปทุ่ง
  assert.deepEqual(await redirected(enter(town, "cross-key-new")), TO_FIELD);
  const fresh = await enter(field, "cross-key-new");
  assert.deepEqual(xy(at(field, fresh)), FIELD_START);
  await leave(field, fresh);
  // แมพล่าสุดเป็นทุ่ง (เกมจริงตอนนี้) เข้าทุ่งได้เหมือนเดิม
  const again = await enter(field, "cross-key-new");
  await leave(field, again);

  // แมพล่าสุดเป็นเมือง: เข้าทุ่งถูกส่งไปเมือง เข้าเมืองได้ที่จุดเกิด
  const townie = await playerIdOf("cross-key-townie");
  await services.world.setLastMap(townie, TOWN_MAP_ID);
  assert.deepEqual(await redirected(enter(field, "cross-key-townie")), TO_TOWN);
  const t = await enter(town, "cross-key-townie");
  assert.deepEqual(xy(at(town, t)), xy(TOWN_01.spawn));
  await leave(town, t);

  // แมพล่าสุดไม่มีห้องแล้ว (แมพเก่าที่ถูกเอาออก): ไปเมือง
  const lost = await playerIdOf("cross-key-lost");
  await services.world.setLastMap(lost, "old-map-9");
  assert.deepEqual(await redirected(enter(field, "cross-key-lost")), TO_TOWN);
  const l = await enter(town, "cross-key-lost");
  assert.equal(at(town, l).id, lost);
  await lastMapBecomes(lost, TOWN_MAP_ID);
});

// ---------- รอบ 3 ----------

/** ทุ่งที่มีสไลม์ 1 ตัวข้างจุดเริ่ม (ตัวสุ่ม 0.1 = ดรอปทุกครั้ง) */
function fieldWithSlime() {
  configureFieldRoom({
    manualClock: clock,
    random: () => 0.1,
    slimeSpawns: [{ x: FIELD_START.x + 60, y: FIELD_START.y }],
    playerSpawn: FIELD_START,
    playerSpawnJitter: 0,
  });
}

/** ตีสไลม์ข้างตัวจนตาย คืนของที่ตกซึ่งผู้เล่นยืนในระยะเก็บและมีสิทธิ์ก่อน */
async function killSlimeForDrop(field: FieldRoom, p: Traveller) {
  const before = p.rewards.length;
  for (let i = 0; i < 12 && p.rewards.length === before; i++) {
    const m = field.monster("slime-1")!.state;
    const handled = (field as any).waitForMessage(C2S.attack);
    p.sdk.send(C2S.attack, { requestId: `kill-${p.sessionId}-${i}`, kind: "basic", aimX: m.x, aimY: m.y });
    await handled;
    field.advance(450);
    await new Promise((r) => setTimeout(r, 20));
  }
  await until(() => p.rewards.length === before + 1, "ฆ่าสไลม์ได้");
  const me = at(field, p);
  const drop = [...field.state.drops.values()].find(
    (d) => d.priorityOwnerId === me.id && Math.hypot(d.x - me.x, d.y - me.y) <= PICKUP_RANGE,
  );
  assert.ok(drop, "มีของตกในระยะเก็บ");
  return { id: drop.id, itemTypeId: drop.itemTypeId, qty: drop.qty };
}

async function sendPickup(field: FieldRoom, p: Traveller, requestId: string, dropId: string) {
  const handled = (field as any).waitForMessage(C2S.pickup);
  p.sdk.send(C2S.pickup, { requestId, dropId });
  await handled;
}

/** จำนวนของชนิดนี้ในกระเป๋า (ฐานข้อมูล หรือข้อความกระเป๋า) */
const qtyOf = (stacks: { itemTypeId: string; qty: number }[] | undefined, itemTypeId: string) =>
  (stacks ?? []).filter((s) => s.itemTypeId === itemTypeId).reduce((sum, s) => sum + s.qty, 0);

/** ระบบเก็บของที่ค้างทุกคำขอไว้จนเทสต์สั่ง open() (จำลองฐานข้อมูลช้า) · afterEach คืนชุดบริการจริง */
function gateLoot() {
  let open!: () => void;
  const gate = new Promise<void>((resolve) => (open = resolve));
  let waiting = 0;
  const real = services.loot;
  const loot = new Proxy(real, {
    get(target, key) {
      if (key === "pickup") {
        return async (input: Parameters<typeof real.pickup>[0]) => {
          waiting++;
          await gate;
          return real.pickup(input);
        };
      }
      const value = Reflect.get(target, key, target);
      return typeof value === "function" ? value.bind(target) : value;
    },
  });
  setServices({ ...services, loot });
  return { open, waiting: () => waiting };
}

/** ผู้เล่นที่หน้าต่างนี้เห็นในห้อง (สถานะฝั่งเครื่องผู้เล่น ไม่ใช่ฝั่งเซิร์ฟเวอร์) */
function seen(t: Traveller): Map<string, { x: number; y: number }> {
  const out = new Map<string, { x: number; y: number }>();
  (t.sdk.state as any).players.forEach((p: { id: string; x: number; y: number }) => out.set(p.id, { x: p.x, y: p.y }));
  return out;
}

test("ทุ่งส่งภารกิจตอนเข้า ต่อใหม่ และเปิดหน้าใหม่ · ข้อมูลชุดเดียวกับเมือง", async () => {
  const { field, town } = await openRooms();
  // This case exercises the legacy first-steps quest snapshot.
  const { tutorial: _tutorial, ...legacy } = services;
  setServices(legacy);
  const KEY = "cross-key-quests";
  const quest = QUESTS[0]!;
  const p = await enter(field, KEY);
  const id = at(field, p).id;
  await until(() => p.quests.length === 1, "เข้าทุ่งได้ภารกิจ");
  assert.deepEqual(p.quests[0], await questSnapshot(id));
  assert.equal(p.quests[0]!.quests.find((q) => q.questId === quest.id)?.progress, 0);

  // ภารกิจคืบหน้า (เช่นคุยในเมืองมาก่อน) แล้วหลุด ต่อใหม่ด้วยรหัสต่อใหม่: ได้ภารกิจล่าสุด
  await services.world.advanceQuest({ playerId: id, questId: quest.id, eventId: "test:quest-1", goal: quest.goal });
  const token = p.sdk.reconnectionToken;
  await drop(field, p);
  const back = listen((await colyseus.sdk.reconnect(token)) as SdkRoom);
  await until(() => back.quests.length === 1, "ต่อใหม่ได้ภารกิจ");
  assert.equal(back.quests[0]!.quests.find((q) => q.questId === quest.id)?.progress, 1);

  // หลุดแล้วเปิดหน้าใหม่ (รับช่วงตัวละคร): ได้ภารกิจเหมือนกัน
  await drop(field, back);
  const fresh = await enter(field, KEY);
  await until(() => fresh.quests.length === 1, "เปิดหน้าใหม่ได้ภารกิจ");
  assert.deepEqual(fresh.quests[0], back.quests[0]);

  // ย้ายไปเมือง: เมืองส่งชุดเดียวกัน
  const t1 = await walkToTicket(field, fresh, 0, 1, 2500);
  await leave(field, fresh);
  const inTown = await enter(town, KEY, { transferTicket: t1.ticket });
  await until(() => inTown.quests.length === 1, "เข้าเมืองได้ภารกิจ");
  assert.deepEqual(inTown.quests[0], fresh.quests[0]);
});

test("ถือตั๋วอยู่เก็บของไม่ได้ ตอบ transferring · ของยังอยู่บนพื้น · ตั๋วหมดอายุแล้วเก็บได้ครั้งเดียว", async () => {
  fieldWithSlime();
  const { field } = await openRooms();
  const KEY = "cross-key-no-pickup";
  const p = await enter(field, KEY);
  const id = at(field, p).id;
  const loot = await killSlimeForDrop(field, p);
  await field.settleSaves();
  const bagBefore = qtyOf(await services.save.getInventory(id), loot.itemTypeId);

  await walkToTicket(field, p, 0, 1, 2500);
  await sendPickup(field, p, "frozen-pick", loot.id);
  await until(() => p.rejected.some((r) => r.requestId === "frozen-pick"), "ถูกปฏิเสธ");
  assert.deepEqual(p.rejected.find((r) => r.requestId === "frozen-pick"), { requestId: "frozen-pick", reason: REJECT_TRANSFERRING });
  assert.equal(p.pickups.length, 0, "ไม่มีผลเก็บของ");
  assert.ok(field.state.drops.has(loot.id), "ของยังอยู่บนพื้น");
  assert.equal(qtyOf(await services.save.getInventory(id), loot.itemTypeId), bagBefore, "กระเป๋าไม่เปลี่ยน");

  // ตั๋วหมดอายุ: เดินกลับไปที่ของแล้วเก็บได้ · คำขอเดิมที่ถูกปฏิเสธส่งใหม่ได้ (ไม่เคยถูกตัดสิน) · ส่งซ้ำไม่ได้ของเพิ่ม
  field.advance(TRANSFER_TICKET_MS);
  await input(field, p, 0, -1);
  field.advance(1300);
  await input(field, p, 0, 0);
  const me = at(field, p);
  const d = field.state.drops.get(loot.id)!;
  assert.ok(Math.hypot(d.x - me.x, d.y - me.y) <= PICKUP_RANGE, "กลับมาอยู่ในระยะเก็บ");
  await sendPickup(field, p, "frozen-pick", loot.id);
  await until(() => p.pickups.length === 1, "เก็บได้");
  assert.equal(p.pickups[0]!.ok, true);
  await sendPickup(field, p, "frozen-pick", loot.id);
  await until(() => p.pickups.length === 2, "ส่งซ้ำได้ผลเดิม");
  assert.equal(p.pickups[1]!.ok, true);
  assert.equal(qtyOf(await services.save.getInventory(id), loot.itemTypeId), bagBefore + loot.qty, "ได้ของครั้งเดียว");
  assert.equal(field.state.drops.has(loot.id), false);
});

test("กำลังเก็บของ (ฐานข้อมูลช้า) แล้วย้ายไปเมือง: เมืองรอให้เสร็จก่อน กระเป๋าในเมืองมีของ ไม่หาย ไม่ซ้ำ", async () => {
  fieldWithSlime();
  const { field, town } = await openRooms();
  const KEY = "cross-key-slow-pick";
  const p = await enter(field, KEY);
  const id = at(field, p).id;
  const loot = await killSlimeForDrop(field, p);
  await field.settleSaves();
  const bagBefore = qtyOf(await services.save.getInventory(id), loot.itemTypeId);

  // ส่งคำขอเก็บก่อนได้ตั๋ว ระบบบันทึกยังไม่ตอบ
  const gate = gateLoot();
  // ส่งตรง ๆ (waitForMessage ของชุดทดสอบรอให้ตัวจัดการทำเสร็จ ซึ่งค้างอยู่ที่ประตูนี้)
  p.sdk.send(C2S.pickup, { requestId: "slow-pick", dropId: loot.id });
  await until(() => gate.waiting() === 1, "คำขอเก็บรอระบบบันทึก");
  const t1 = await walkToTicket(field, p, 0, 1, 2500);
  // ทำตามลำดับปกติของเครื่องผู้เล่น: ออกทุ่ง แล้วเข้าเมืองด้วยตั๋ว
  await leave(field, p);
  const joining = enter(town, KEY, { transferTicket: t1.ticket });
  await new Promise((r) => setTimeout(r, 60));
  assert.equal(town.state.players.size, 0, "เมืองรองานเก็บของก่อนรับตัวละคร");
  gate.open();
  const q = await joining;
  assert.deepEqual(xy(at(town, q)), TOWN_GATE.arrive);
  await until(() => q.inventories.length >= 1, "เมืองส่งกระเป๋า");
  assert.equal(qtyOf(q.inventories[0]!.stacks, loot.itemTypeId), bagBefore + loot.qty, "กระเป๋าแรกในเมืองมีของที่เก็บแล้ว");
  assert.equal(qtyOf(await services.save.getInventory(id), loot.itemTypeId), bagBefore + loot.qty, "ฐานข้อมูลได้ของครั้งเดียว");
  await until(() => !field.state.drops.has(loot.id), "ของหายจากพื้นทุ่ง");
});

test("สองคนต่างห้อง: ก อยู่เมือง ข อยู่ทุ่ง ต่างเห็นแค่คนในห้องตัวเอง · ก ย้ายมาทุ่ง ข เห็น ก โผล่ที่หน้าประตู", async () => {
  const { field, town } = await openRooms();
  // ก เข้าเมืองทางประตู (เมือง v69 กว้าง ประตูอยู่ไกลจากจุดเกิด) จึงยืนใต้ประตูเมือง
  const a0 = await enter(field, "cross-key-two-a");
  const idA = at(field, a0).id;
  const t0 = await walkToTicket(field, a0, 0, 1, 2000);
  await leave(field, a0);
  const a = await enter(town, "cross-key-two-a", { transferTicket: t0.ticket });
  assert.deepEqual(xy(at(town, a)), TOWN_GATE.arrive);
  const b = await enter(field, "cross-key-two-b");
  const idB = at(field, b).id;
  await until(() => seen(a).size === 1 && seen(b).size === 1, "แต่ละหน้าต่างได้สถานะห้องตัวเอง");
  await new Promise((r) => setTimeout(r, 120)); // ผ่านรอบส่งสถานะอีกหลายรอบ
  assert.deepEqual([...seen(a).keys()], [idA], "ก (เมือง) เห็นแค่ตัวเอง");
  assert.deepEqual([...seen(b).keys()], [idB], "ข (ทุ่ง) เห็นแค่ตัวเอง");

  // ก เดินขึ้นเหนือเข้าวงประตูเมือง ได้ตั๋วไปทุ่ง ออกเมือง เข้าทุ่ง
  const t1 = await walkToTicket(town, a, 0, -1, 1000);
  assert.equal(t1.roomName, ROOM_FIELD);
  await leave(town, a);
  assert.equal(town.state.players.size, 0);
  const a2 = await enter(field, "cross-key-two-a", { transferTicket: t1.ticket });
  assert.deepEqual(xy(at(field, a2)), GATE.arrive, "ก ลงที่หน้าประตูเมืองในทุ่ง");

  // ข เห็น ก ที่หน้าประตู (ตำแหน่งเดียวกับเซิร์ฟเวอร์) ตัวเดียว · ก เห็นทั้งสองคน
  await until(() => seen(b).has(idA), "ข เห็น ก โผล่");
  assert.deepEqual(seen(b).get(idA), GATE.arrive);
  assert.equal(seen(b).size, 2, "ไม่มีตัวซ้ำ");
  await until(() => seen(a2).size === 2, "ก เห็นทุกคนในทุ่ง");
  assert.deepEqual(new Set(seen(a2).keys()), new Set([idA, idB]));
});

// ---------- เมืองเต็ม v69 บนผังจริง (13 ธ.ค.) ----------

/** ห้องที่มีตัวละครนี้อยู่ตอนนี้ (นับจากสถานะของทุกห้อง) */
function roomsHolding(id: string, rooms: (FieldRoom | TownRoom)[]): string[] {
  return rooms.filter((r) => [...r.state.players.values()].some((s) => s.id === id)).map((r) => r.roomName);
}

/** กดเดินค้าง ms แล้วปล่อย (ไม่รอตั๋ว) */
async function walkFor(room: FieldRoom | TownRoom, t: Traveller, moveX: number, moveY: number, ms: number) {
  await input(room, t, moveX, moveY);
  room.advance(ms);
  await input(room, t, 0, 0);
}

test("ผังจริง v69: ประตูทั้งสองฝั่งเปิดและชี้หากัน · จุดมาถึงว่างและอยู่นอกวง · ทางออกใต้ของลานกิลด์ v68 ไม่มีแล้ว", () => {
  assert.equal(GATE.to, TOWN_MAP_ID);
  assert.equal(TOWN_GATE.to, FIRST_MAP.id);
  assert.deepEqual(TOWN_01.links!.map((l) => l.id), ["meadow-gate", "amber-gate", "camp-gate", "steps-gate"]);
  assert.deepEqual(TOWN_01.links!.filter(l=>l.to!==null).map((l) => l.id), AMBER_OPEN ? ["meadow-gate","amber-gate","camp-gate","steps-gate"] : CAMP_OPEN ? ["meadow-gate","camp-gate","steps-gate"] : WEST_OPEN ? ["meadow-gate","steps-gate"] : ["meadow-gate"]);
  const meadowWorld = compileCollision(MEADOW_01);
  for (const [l, world] of [
    [GATE, meadowWorld],
    [TOWN_GATE, TOWN_WORLD],
  ] as const) {
    assert.equal(isBlocked(world, l.arrive.x, l.arrive.y, PLAYER.bodyRadius), false, `จุดมาถึงของ ${l.id} ว่าง`);
    assert.equal(inside(l.arrive, l), false, `จุดมาถึงของ ${l.id} อยู่นอกวง`);
  }
});

test("ไปกลับทุ่ง ↔ เมือง v69 สามรอบ: ทุกเที่ยวได้ตั๋วใบเดียว (ยืนกดเดินในวงไม่ได้เพิ่ม) ลงที่จุดมาถึงนอกวง ไม่เด้งกลับ อยู่ห้องเดียว แมพล่าสุดตามจริง", async () => {
  const { field, town } = await openRooms();
  const KEY = "cross-key-v69-trips";
  let p = await enter(field, KEY);
  const id = at(field, p).id;
  for (let round = 1; round <= 3; round++) {
    const toTown = await walkToTicket(field, p, 0, 1, 2000);
    assert.equal(toTown.linkId, "town-gate");
    await walkFor(field, p, 0, 1, 1000);
    assert.equal(p.transfers.length, 1, `รอบ ${round}: ทุ่งออกตั๋วใบเดียว`);
    await leave(field, p);
    const q = await enter(town, KEY, { transferTicket: toTown.ticket });
    assert.deepEqual(xy(at(town, q)), TOWN_GATE.arrive, `รอบ ${round}: ลงใต้ประตูเมือง`);
    assert.deepEqual(roomsHolding(id, [field, town]), [ROOM_TOWN]);
    assert.equal(getPresence().where(id)?.roomId, town.roomId);
    await lastMapBecomes(id, TOWN_MAP_ID);
    town.advance(1000);
    assert.equal(q.transfers.length, 0, `รอบ ${round}: มาถึงเมืองแล้วไม่เด้งกลับ`);

    const toField = await walkToTicket(town, q, 0, -1, 1000);
    assert.equal(toField.linkId, "meadow-gate");
    await walkFor(town, q, 0, -1, 1000);
    assert.equal(q.transfers.length, 1, `รอบ ${round}: เมืองออกตั๋วใบเดียว`);
    await leave(town, q);
    p = await enter(field, KEY, { transferTicket: toField.ticket });
    assert.deepEqual(xy(at(field, p)), GATE.arrive, `รอบ ${round}: ลงเหนือประตูใต้ในทุ่ง`);
    assert.deepEqual(roomsHolding(id, [field, town]), [ROOM_FIELD]);
    assert.equal(getPresence().where(id)?.roomId, field.roomId);
    await lastMapBecomes(id, FIRST_MAP.id);
    field.advance(1000);
    assert.equal(p.transfers.length, 0, `รอบ ${round}: มาถึงทุ่งแล้วไม่เด้งกลับ`);
  }
});

test("ไปปลายทางไม่สำเร็จแต่ยังอยู่ห้องเดิม (ตั๋วหมดอายุ): ไม่ถูกแช่ เดินออกจากวงได้ ตีได้ · ยืนในวงต่อไม่ได้ตั๋วใหม่ · เดินออกแล้วเข้าใหม่ได้ใบใหม่ใบเดียว (ทุ่งและเมือง)", async () => {
  const { field, town } = await openRooms();
  const KEY = "cross-key-v69-stay";
  const p = await enter(field, KEY);
  const first = await walkToTicket(field, p, 0, 1, 2000);
  const ring = xy(at(field, p));
  // กดเดินทุกทิศรวม 5 วินาที: ไม่ขยับ ไม่ได้ตั๋วเพิ่ม
  for (const [mx, my] of [
    [0, -1],
    [1, 0],
    [0, 1],
    [-1, 0],
  ] as const) {
    await input(field, p, mx, my);
    field.advance(1250);
  }
  await input(field, p, 0, 0);
  assert.deepEqual(xy(at(field, p)), ring);
  assert.equal(p.transfers.length, 1);

  // เครื่องผู้เล่นไม่ได้ย้ายห้อง (เข้าเมืองไม่สำเร็จ) จนตั๋วหมดอายุ
  field.advance(first.expiresAt - clock.t);
  field.advance(GATE_RETRY_MS - 800);
  assert.deepEqual(xy(at(field, p)), ring, "ยังยืนที่เดิม");
  assert.equal(p.transfers.length, 1, "ระหว่างพัก (G9.98) ยืนในวงต่อไม่ได้ตั๋วใหม่");
  // ตีได้แล้ว
  const handled = (field as any).waitForMessage(C2S.attack);
  p.sdk.send(C2S.attack, { requestId: "stay-hit-1", kind: "basic", aimX: ring.x + 50, aimY: ring.y });
  await handled;
  await until(() => p.actions.length > 0, "ตีได้หลังตั๋วหมดอายุ");
  assert.equal(p.rejected.some((r) => r.requestId === "stay-hit-1"), false);
  // เดินออกจากวงได้จริง
  await walkFor(field, p, 0, -1, 1000);
  const out = xy(at(field, p));
  assert.ok(out.y < ring.y - 150 && !inside(out, GATE), `เดินออกจากวงได้ ${JSON.stringify(out)}`);
  // เดินกลับเข้าวง: ได้ตั๋วใหม่ใบเดียว
  const second = await walkToTicket(field, p, 0, 1, 2000);
  assert.notEqual(second.ticket, first.ticket);
  await walkFor(field, p, 0, 1, 500);
  assert.equal(p.transfers.length, 2);
  // ตั๋วใบเก่าหมดอายุแล้วใช้ไม่ได้ ใบใหม่ใช้ได้
  await leave(field, p);
  const q = await enter(town, KEY, { transferTicket: second.ticket });
  assert.deepEqual(xy(at(town, q)), TOWN_GATE.arrive);

  // เมือง: แบบเดียวกัน
  const t1 = await walkToTicket(town, q, 0, -1, 1000);
  const townRing = xy(at(town, q));
  town.advance(t1.expiresAt - clock.t);
  town.advance(GATE_RETRY_MS - 800);
  assert.equal(q.transfers.length, 1, "เมือง: ระหว่างพักยืนในวงต่อไม่ได้ตั๋วใหม่");
  await walkFor(town, q, 0, 1, 1000);
  const townOut = xy(at(town, q));
  assert.ok(townOut.y > townRing.y + 150 && !inside(townOut, TOWN_GATE), `เมือง: เดินออกจากวงได้ ${JSON.stringify(townOut)}`);
  const t2 = await walkToTicket(town, q, 0, -1, 1500);
  assert.notEqual(t2.ticket, t1.ticket);
  assert.equal(q.transfers.length, 2);
  // (G9.98) ยืนในวงต่อจนตั๋วใบนี้หมดอายุแล้วพักครบ = ลองใหม่เอง ไม่ต้องเดินออก
  const t2Ring = xy(at(town, q));
  town.advance(t2.expiresAt - clock.t);
  town.advance(GATE_RETRY_MS + 200);
  await until(() => q.transfers.length === 3, "เมือง: พักครบได้ตั๋วลองใหม่");
  assert.notEqual(q.transfers[2]!.ticket, t2.ticket);
  assert.deepEqual(xy(at(town, q)), t2Ring, "ลองใหม่จากที่ยืนเดิม");
});

test("ออกจากห้องเดิมแล้วเข้าปลายทางช้าเกิน (ตั๋วหมดอายุระหว่างทาง): ปลายทางส่งกลับแมพล่าสุด เกิดหน้าประตู (นอกวง) ไม่ถูกแช่ เดินได้ · ทั้งสองทิศ", async () => {
  const { field, town } = await openRooms();
  // ทุ่ง → เมือง ไม่สำเร็จ
  const A = "cross-key-v69-late-a";
  const p = await enter(field, A);
  const idA = at(field, p).id;
  const tA = await walkToTicket(field, p, 0, 1, 2000);
  await leave(field, p);
  clock.t = tA.expiresAt + 1;
  assert.deepEqual(await redirected(enter(town, A, { transferTicket: tA.ticket })), TO_FIELD, "เมืองไม่รับตั๋วหมดอายุ ส่งกลับทุ่ง");
  const backA = await enter(field, A, { transferTicket: tA.ticket });
  assert.deepEqual(xy(at(field, backA)), GATE.arrive, "เกิดหน้าประตูที่กำลังจะข้าม (G1.30) ไม่ใช่ในวงประตู");
  assert.equal(inside(at(field, backA), GATE), false);
  await walkFor(field, backA, 1, 0, 500);
  assert.ok(at(field, backA).x > GATE.arrive.x + 50, "เดินได้ (ไม่ถูกแช่)");
  assert.equal(backA.transfers.length, 0);
  assert.deepEqual(roomsHolding(idA, [field, town]), [ROOM_FIELD]);
  await lastMapBecomes(idA, FIRST_MAP.id);

  // เมือง → ทุ่ง ไม่สำเร็จ
  const B = "cross-key-v69-late-b";
  const b0 = await enter(field, B);
  const idB = at(field, b0).id;
  const toTown = await walkToTicket(field, b0, 0, 1, 2000);
  await leave(field, b0);
  const b1 = await enter(town, B, { transferTicket: toTown.ticket });
  await lastMapBecomes(idB, TOWN_MAP_ID);
  const tB = await walkToTicket(town, b1, 0, -1, 1000);
  await leave(town, b1);
  clock.t = tB.expiresAt + 1;
  assert.deepEqual(await redirected(enter(field, B, { transferTicket: tB.ticket })), TO_TOWN, "ทุ่งไม่รับตั๋วหมดอายุ ส่งกลับเมือง");
  const backB = await enter(town, B);
  assert.deepEqual(xy(at(town, backB)), TOWN_GATE.arrive, "เกิดหน้าประตูเมือง v69");
  assert.equal(inside(at(town, backB), TOWN_GATE), false);
  await walkFor(town, backB, 1, 0, 500);
  assert.ok(at(town, backB).x > TOWN_GATE.arrive.x + 50, "เดินได้ (ไม่ถูกแช่)");
  assert.deepEqual(roomsHolding(idB, [field, town]), [ROOM_TOWN]);
});

test("หลุดหลังย้ายมาเมือง v69: ต่อกลับได้ที่เดิม · เปิดหน้าใหม่ไม่มีตั๋ว ทุ่งส่งไปเมือง เมืองรับช่วงที่เดิม · ออกจริงแล้วเข้าใหม่ = เมือง ที่เดิม", async () => {
  const { field, town } = await openRooms();
  const KEY = "cross-key-v69-drop-after";
  const p = await enter(field, KEY);
  const id = at(field, p).id;
  const t = await walkToTicket(field, p, 0, 1, 2000);
  await leave(field, p);
  const q = await enter(town, KEY, { transferTicket: t.ticket });
  await lastMapBecomes(id, TOWN_MAP_ID);
  await walkFor(town, q, 0, 1, 400);
  const spot = xy(at(town, q));

  // เน็ตหลุดแล้วต่อกลับด้วยรหัสต่อใหม่: ที่เดิม ไม่มีตั๋ว
  const token = q.sdk.reconnectionToken;
  await drop(town, q);
  const back = listen(await colyseus.sdk.reconnect(token));
  await until(() => town.state.players.get(back.sessionId)?.disconnected === false, "ต่อกลับแล้ว");
  assert.deepEqual(xy(at(town, back)), spot);
  assert.equal(back.transfers.length, 0);

  // หลุดอีกครั้งแล้วเปิดหน้าใหม่ (ไม่มีตั๋ว): ทุ่งบอกว่าอยู่เมือง · เมืองรับช่วงที่เดิม · ไม่มีตัวซ้ำ
  await drop(town, back);
  assert.deepEqual(await redirected(enter(field, KEY)), { reason: "in-other-room", mapId: TOWN_MAP_ID, roomName: ROOM_TOWN });
  const fresh = await enter(town, KEY);
  assert.deepEqual(xy(at(town, fresh)), spot, "รับช่วงตำแหน่งเดิม");
  assert.equal(town.state.players.size, 1);
  assert.deepEqual(roomsHolding(id, [field, town]), [ROOM_TOWN]);

  // ออกจริง (ปิดเกม) แล้วเข้าใหม่วันหลัง: ทุ่งส่งไปเมือง ยืนที่เดิม (G1.30)
  await leave(town, fresh);
  assert.equal(getPresence().size, 0);
  assert.deepEqual(await redirected(enter(field, KEY)), TO_TOWN);
  const later = await enter(town, KEY);
  assert.deepEqual(xy(at(town, later)), spot);
});

test("ตัวละครที่บันทึกว่าอยู่ town-01 ตั้งแต่ลานกิลด์ v68: เข้าเกมใหม่เกิดที่จุดปลอดภัยของเมือง v69 (ไม่ใช่พิกัดเก่า) · ตัวละครใหม่ยังเริ่มที่ทุ่ง", async () => {
  // สุ่มจุดเกิดแบบเกมจริง (เลื่อนแกนละไม่เกิน 48 แล้วหาที่ว่างใกล้สุด)
  configureTownRoom({ manualClock: clock, random: () => 0.9 });
  const { field, town } = await openRooms();
  const V68_ARRIVE = { x: 955, y: 950 }; // จุดลงของลานกิลด์ v68 (ผังเก่า ไม่มีในโค้ดแล้ว)
  const veteran = await playerIdOf("cross-key-v68-veteran");
  await services.world.setLastMap(veteran, TOWN_MAP_ID);
  assert.deepEqual(await redirected(enter(field, "cross-key-v68-veteran")), TO_TOWN);
  const v = await enter(town, "cross-key-v68-veteran");
  const pos = xy(at(town, v));
  assert.ok(Math.abs(pos.x - TOWN_01.spawn.x) <= 48 && Math.abs(pos.y - TOWN_01.spawn.y) <= 48, `เกิดรอบจุดเกิดเมือง v69 ${JSON.stringify(pos)}`);
  assert.ok(Math.hypot(pos.x - V68_ARRIVE.x, pos.y - V68_ARRIVE.y) > 1000, "ไม่ใช่พิกัดลานกิลด์เก่า");
  assert.equal(isBlocked(TOWN_WORLD, pos.x, pos.y, PLAYER.bodyRadius), false, "ไม่ทับของกีดขวาง");
  assert.equal(inside(pos, TOWN_GATE), false);
  await walkFor(town, v, 0, 1, 500);
  assert.ok(at(town, v).y > pos.y + 50, "เดินได้");

  // ตัวละครใหม่: ทุ่ง
  assert.deepEqual(await redirected(enter(town, "cross-key-v69-newbie")), TO_FIELD);
  const n = await enter(field, "cross-key-v69-newbie");
  assert.deepEqual(xy(at(field, n)), FIELD_START);
});

test("G5.31 Archer keeps the same save and class through town and back", async () => {
  const { setPlaytest } = await import("../../src/playtest.ts");
  const prior = setPlaytest(true);
  try {
    const { field, town } = await openRooms();
    const key = "cross-archer-test";
    const archer = { archerTrial: true };
    const p = await enter(field, key, archer);
    const id = at(field, p).id;
    assert.equal(field.state.players.get(p.sessionId)!.archerTrial, true);
    const toTown = await walkToTicket(field, p, 0, 1, 2000);
    await leave(field, p);
    const q = await enter(town, key, { ...archer, transferTicket: toTown.ticket });
    assert.equal(at(town, q).id, id);
    assert.equal(town.state.players.get(q.sessionId)!.archerTrial, true);
    assert.equal(town.state.players.get(q.sessionId)!.mageTrial, false);
    assert.equal(town.lastRedeem.get(id)?.ok, true);
    const toField = await walkToTicket(town, q, 0, -1, 1000);
    await leave(town, q);
    const back = await enter(field, key, { ...archer, transferTicket: toField.ticket });
    assert.equal(at(field, back).id, id);
    assert.deepEqual(xy(at(field, back)), GATE.arrive);
    assert.equal(field.state.players.get(back.sessionId)!.archerTrial, true);
    await leave(field, back);
  } finally {
    setPlaytest(prior);
  }
});

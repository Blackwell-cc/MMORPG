// ย้ายแมพข้ามห้องจริง ทุ่งใบอ่อน ↔ ลานกิลด์ ผ่านเซิร์ฟเวอร์ทดสอบ + SQLite จริง (ไม่ใช้เบราว์เซอร์) · เจ้าของไฟล์: ลูกทีม ข
// ผังจริงยังเป็น to: null (หัวหน้าเปิดเมื่อเครื่องผู้เล่นพร้อม) เทสต์นี้ใส่ผังที่จุดเชื่อมมีปลายทางเองผ่าน configureLinkLayouts
// ลำดับที่เครื่องผู้เล่นทำ: ได้ S2C.transfer → ออกจากห้องเดิม → เข้าห้อง roomName พร้อม { transferTicket } ภายใน 30 วินาที
// (รอบ 2) ตัวละครเดียวอยู่ได้ห้องเดียว · ไม่มีตั๋วต้องเข้าแมพล่าสุด (ถูกปฏิเสธด้วย JOIN_REDIRECT_CODE บอกห้องที่ถูก)
import { test, before, after, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join as joinPath } from "node:path";
import { boot, type ColyseusTestServer } from "@colyseus/testing";
import type { Room as SdkRoom } from "@colyseus/sdk";
import {
  C2S,
  CLOSE_CODE_MOVED,
  FIRST_MAP,
  REJECT_TRANSFERRING,
  ROOM_FIELD,
  S2C,
  readJoinRedirect,
  type ActionEvent,
  type JoinRedirect,
  type RejectedEvent,
  type RewardEvent,
  type TransferEvent,
} from "@upclass/shared";
import { MEADOW_01, TOWN_01, type MapLayout } from "@upclass/shared/data/maps.ts";
import { PLAYER } from "@upclass/shared/data/player.ts";
import { ROOM_TOWN, TOWN_MAP_ID, TRANSFER_TICKET_MS } from "@upclass/shared/data/world.ts";
import { compileCollision, isBlocked, type CollisionWorld } from "@upclass/shared/rules/collision.ts";
import { createServer } from "../../src/app.ts";
import { setServices } from "../../src/services.ts";
import { createDurableServices, type DurableServices } from "../../src/persistence/index.ts";
import { configureFieldRoom, resetFieldRoomConfig, type ManualClock } from "../../src/rooms/config.ts";
import type { FieldRoom } from "../../src/rooms/FieldRoom.ts";
import { configureTownRoom, resetTownRoomConfig } from "../../src/town/config.ts";
import type { TownRoom } from "../../src/town/TownRoom.ts";
import { configureLinkLayouts, resetLinkLayouts } from "../../src/world/layouts.ts";
import { resetTransferDesk } from "../../src/world/transfer-desk.ts";
import { getPresence, resetPresence } from "../../src/world/presence.ts";

const dir = mkdtempSync(joinPath(tmpdir(), "upclass-cross-"));
const file = joinPath(dir, "save.sqlite");
let colyseus: ColyseusTestServer;
let services: DurableServices;

before(async () => {
  services = createDurableServices(file);
  colyseus = await boot(createServer(services));
});
after(async () => {
  await colyseus.shutdown();
  await services.save.close();
  rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
});

/** ตั้งปลายทางของจุดเชื่อม id ในผัง */
function withLink(layout: MapLayout, id: string, to: string): MapLayout {
  return { ...layout, links: (layout.links ?? []).map((l) => (l.id === id ? { ...l, to } : l)) };
}
const MEADOW_LINKED = withLink(MEADOW_01, "town-gate", TOWN_MAP_ID);
const TOWN_LINKED = withLink(TOWN_01, "meadow", FIRST_MAP.id);
/** ประตูเมืองในทุ่ง (6620,560) r56 · กลับจากเมืองลงที่ (6620,720) */
const GATE = MEADOW_LINKED.links!.find((l) => l.id === "town-gate")!;
/** ทางใต้ของลานกิลด์ (955,1062) r40 · มาจากทุ่งลงที่ (955,950) */
const SOUTH = TOWN_LINKED.links!.find((l) => l.id === "meadow")!;
const TOWN_WORLD = compileCollision(TOWN_01);
/** จุดเกิดทดสอบในทุ่ง: ใต้ประตูเมือง 340 พิกเซล เดินขึ้นตรง ๆ ถึงวงประตูราว 1.3 วินาที */
const FIELD_START = { x: GATE.x, y: GATE.y + 340 };

let clock: ManualClock;
let opened: (FieldRoom | TownRoom)[] = [];

beforeEach(() => {
  // ห้องทั้งสองใช้นาฬิกาเดียวกัน ตั๋วที่ออกในห้องหนึ่งจึงหมดอายุตามเวลาเดียวกับอีกห้อง
  clock = { t: 3_000_000 };
  resetTransferDesk();
  resetPresence();
  configureLinkLayouts({ [FIRST_MAP.id]: MEADOW_LINKED, [TOWN_MAP_ID]: TOWN_LINKED });
  // ทุ่งใช้ขอบชนจริงของ MEADOW_01 (ค่าเริ่ม) ไม่มีสไลม์ เกิดที่ FIELD_START
  configureFieldRoom({ manualClock: clock, random: () => 0.1, slimeSpawns: [], playerSpawn: FIELD_START, playerSpawnJitter: 0 });
  configureTownRoom({ manualClock: clock, random: () => 0.5, playerSpawnJitter: 0 });
});
afterEach(async () => {
  for (const r of opened) await r.disconnect().catch(() => {});
  opened = [];
  resetFieldRoomConfig();
  resetTownRoomConfig();
  resetLinkLayouts();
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
  /** รหัสปิดการเชื่อมต่อเมื่อเซิร์ฟเวอร์ตัดหน้านี้ (null = ยังต่ออยู่) */
  closedWith: number | null;
}

function listen(sdk: SdkRoom): Traveller {
  const t: Traveller = { sdk, sessionId: sdk.sessionId, transfers: [], rejected: [], actions: [], rewards: [], closedWith: null };
  sdk.onMessage(S2C.transfer, (m: TransferEvent) => t.transfers.push(m));
  sdk.onMessage(S2C.rejected, (m: RejectedEvent) => t.rejected.push(m));
  sdk.onMessage(S2C.action, (m: ActionEvent) => t.actions.push(m));
  sdk.onMessage(S2C.reward, (m: RewardEvent) => t.rewards.push(m));
  // ข้อความอื่น (กระเป๋า ภารกิจ ...) ไม่ใช้ในเทสต์นี้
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

test("ทุ่ง → ประตูเมือง → ลานกิลด์ (955,950) → เดินลงใต้ → กลับทุ่ง (6620,720) · แมพล่าสุดตามจริง", async () => {
  const { field, town } = await openRooms();
  const KEY = "cross-key-trip";
  const meadowWorld: CollisionWorld = field.collision;
  assert.equal(isBlocked(meadowWorld, FIELD_START.x, FIELD_START.y, PLAYER.bodyRadius), false, "จุดเริ่มทดสอบในทุ่งว่าง");

  const p = await enter(field, KEY);
  const id = at(field, p).id;
  assert.deepEqual(xy(at(field, p)), FIELD_START);
  await lastMapBecomes(id, FIRST_MAP.id);

  // เดินขึ้นเหนือตามขอบชนจริงของทุ่งจนเข้าวงประตูเมือง
  const toTown = await walkToTicket(field, p, 0, -1, 2000);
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
  assert.deepEqual(xy(arrived), SOUTH.arrive, "ยืนที่จุดลงทางใต้ของลานกิลด์");
  assert.equal(isBlocked(TOWN_WORLD, arrived.x, arrived.y, PLAYER.bodyRadius), false, "จุดลงไม่ทับของกีดขวาง");
  assert.deepEqual(town.lastRedeem.get(id)?.ok, true);
  await lastMapBecomes(id, TOWN_MAP_ID);

  // มาถึงแล้วไม่เด้งกลับเอง ยืนนิ่ง 1 วินาทีไม่มีตั๋ว
  town.advance(1000);
  assert.equal(q.transfers.length, 0);

  // เดินลงใต้เข้าวงทางกลับทุ่ง
  const toField = await walkToTicket(town, q, 0, 1, 1000);
  assert.equal(toField.fromMapId, TOWN_MAP_ID);
  assert.equal(toField.toMapId, FIRST_MAP.id);
  assert.equal(toField.roomName, ROOM_FIELD);
  assert.equal(toField.linkId, "meadow");
  assert.ok(inside(at(town, q), SOUTH), "หยุดในวงทางใต้");

  await leave(town, q);
  const back = await enter(field, KEY, { transferTicket: toField.ticket });
  const home = at(field, back);
  assert.deepEqual(xy(home), GATE.arrive, "กลับทุ่งที่ใต้ประตูเมือง");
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
  const t1 = await walkToTicket(field, p, 0, -1, 2000);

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
  assert.deepEqual(xy(at(town, q)), SOUTH.arrive);
  const t2 = await walkToTicket(town, q, 0, 1, 1000);
  await leave(town, q);

  // ตั๋วเข้าเมืองใบเดิมใช้ซ้ำ: จุดเกิดปกติ
  const again = await enter(town, OWNER, { transferTicket: t1.ticket });
  assert.deepEqual(town.lastRedeem.get(ownerId), { ok: false, reason: "used" });
  assert.deepEqual(xy(at(town, again)), xy(TOWN_01.spawn));
  await leave(town, again);

  // ตั๋วเข้าเมืองเอาไปเข้าทุ่ง: ไม่ใช่ตั๋วที่ใช้ได้ แมพล่าสุดคือเมือง จึงถูกส่งกลับเมือง และไม่ทำให้ตั๋วเข้าทุ่ง (t2) เสีย
  assert.deepEqual(await redirected(enter(field, OWNER, { transferTicket: t1.ticket })), TO_TOWN);

  // ตั๋วเข้าทุ่งใช้ได้ครั้งเดียว
  const home = await enter(field, OWNER, { transferTicket: t2.ticket });
  assert.deepEqual(xy(at(field, home)), GATE.arrive);
  await leave(field, home);
  const twice = await enter(field, OWNER, { transferTicket: t2.ticket });
  assert.deepEqual(xy(at(field, twice)), FIELD_START, "ตั๋วที่ใช้แล้ว = จุดเกิดปกติ");
});

test("หลุดระหว่างมีตั๋ว: ต่อกลับได้ตั๋วเดิม · เปิดหน้าใหม่รับช่วงตัวละครก็ได้ตั๋วเดิม · ตั๋วยังใช้ได้ (ทุ่งและเมือง)", async () => {
  const { field, town } = await openRooms();
  const KEY = "cross-key-drop";
  const p = await enter(field, KEY);
  const t1 = await walkToTicket(field, p, 0, -1, 2000);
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
  assert.deepEqual(xy(at(town, q)), SOUTH.arrive);

  // เมือง: ได้ตั๋วกลับทุ่ง หลุด ต่อกลับ ได้ตั๋วเดิม
  const t2 = await walkToTicket(town, q, 0, 1, 1000);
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
  const t1 = await walkToTicket(field, p, 0, -1, 2000);
  await leave(field, p);
  const q = await enter(town, KEY, { transferTicket: t1.ticket });
  await lastMapBecomes(id, TOWN_MAP_ID);
  const t2 = await walkToTicket(town, q, 0, 1, 1000);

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
  assert.deepEqual(xy(at(town, back)), xy(TOWN_01.spawn), "เกิดที่จุดเกิดของเมือง");
  await lastMapBecomes(id, TOWN_MAP_ID);
});

test("ตัวละครเดียวอยู่ได้ห้องเดียว: อยู่ทุ่งแล้วเข้าเมืองไม่มีตั๋ว = in-other-room · หลุดค้างแล้วเปิดหน้าใหม่ไปรับช่วงที่ห้องเดิม", async () => {
  const { field, town } = await openRooms();
  const KEY = "cross-key-one-room";
  const IN_FIELD: JoinRedirect = { reason: "in-other-room", mapId: FIRST_MAP.id, roomName: ROOM_FIELD };
  const p = await enter(field, KEY);

  // เล่นอยู่ในทุ่ง: เข้าเมืองไม่ได้ (บอกว่าตัวละครอยู่ทุ่ง) · เข้าทุ่งซ้ำ = already-playing เหมือนเดิม
  assert.deepEqual(await redirected(enter(town, KEY)), IN_FIELD);
  await assert.rejects(enter(field, KEY), /already-playing/);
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

  const t1 = await walkToTicket(field, p, 0, -1, 2500);
  (p.sdk as any).reconnection.enabled = false;
  // ไม่ออกจากทุ่ง เข้าเมืองเลย (ลำดับผิด หรือหน้าเก่าค้าง): ทุ่งต้องปล่อยตัวละครก่อน
  const q = await enter(town, KEY, { transferTicket: t1.ticket });
  assert.deepEqual(xy(at(town, q)), SOUTH.arrive);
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
  const t1 = await walkToTicket(field, p, 0, -1, 2000);
  const token = p.sdk.reconnectionToken;
  await drop(field, p);

  const q = await enter(town, KEY, { transferTicket: t1.ticket });
  assert.deepEqual(xy(at(town, q)), SOUTH.arrive);
  assert.equal(field.state.players.size, 0);
  await assert.rejects(colyseus.sdk.reconnect(token), "ที่นั่งรอต่อใหม่ในทุ่งปิดแล้ว");
  assert.equal(town.state.players.size, 1, "ไม่มีตัวละครซ้ำ");
});

test("แช่ตอนมีตั๋ว: ตีไม่ได้ ตอบ transferring · ตั๋วหมดอายุแล้วตีได้", async () => {
  const { field } = await openRooms();
  const p = await enter(field, "cross-key-no-attack");
  await walkToTicket(field, p, 0, -1, 2000);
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

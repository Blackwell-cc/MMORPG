// G7.16 ผู้เล่นอื่นเห็นอุปกรณ์ที่เราสวม: PlayerState.gear (คีย์ = ช่อง ค่า = itemTypeId) ผ่านห้องจริง + SQLite จริง · แชมป์ 15 ธ.ค. 2026
// เข้าห้องเห็นทันที · สวม/ถอดแล้วคนที่สองเห็นตาม · หลุดแล้วต่อใหม่ / เปิดหน้าใหม่รับช่วง / ย้ายห้อง ยังครบ
// คนอื่นสวมถอดแทนไม่ได้ · ผลอ่านเก่าที่มาช้าไม่ทับผลใหม่ (หน่วยย่อย GearReads)
import { test, after, before, afterEach } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join as joinPath } from "node:path";
import type { ColyseusTestServer } from "@colyseus/testing";
import type { Room as SdkRoom } from "@colyseus/sdk";
import { C2S, FIRST_MAP, S2C, type EquipResult, type EquippedItem, type InventorySnapshot, type ItemStack, type RejectedEvent } from "@upclass/shared";
import { ITEM } from "@upclass/shared/data/items.ts";
import { ROOM_TOWN, TOWN_MAP_ID } from "@upclass/shared/data/world.ts";
import { createServer } from "../../src/app.ts";
import { createDurableServices, type DurableServices } from "../../src/persistence/index.ts";
import type { ManualClock } from "../../src/rooms/config.ts";
import { resetFieldRoomConfig } from "../../src/rooms/config.ts";
import type { FieldRoom } from "../../src/rooms/FieldRoom.ts";
import { GearReads, syncGear } from "../../src/rooms/gear.ts";
import { PlayerState } from "../../src/rooms/state.ts";
import type { ServerServices } from "../../src/services.ts";
import { configureTownRoom, resetTownRoomConfig } from "../../src/town/config.ts";
import type { TownRoom } from "../../src/town/TownRoom.ts";
import { resetPresence } from "../../src/world/presence.ts";
import { resetTransferDesk } from "../../src/world/transfer-desk.ts";
import { bootFreePort } from "../rooms/boot-free-port.ts";
import { makeRoom, sleep, until } from "../rooms/helpers.ts";

const dir = mkdtempSync(joinPath(tmpdir(), "upclass-gear-public-"));
const file = joinPath(dir, "save.sqlite");
let colyseus: ColyseusTestServer;
let services: DurableServices;

before(async () => {
  resetTransferDesk();
  resetPresence();
  services = createDurableServices(file);
  colyseus = await bootFreePort(createServer(services));
});
afterEach(() => {
  resetTownRoomConfig();
  resetFieldRoomConfig();
});
after(async () => {
  resetTransferDesk();
  await colyseus.shutdown();
  await services.save.close();
  rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
});

const SWORD = ITEM.travelerSword; // right-hand เลเวล 1
const SHIELD = ITEM.travelerShield; // left-hand
const CAP = ITEM.leatherCap; // head
const FIELD = { slimes: [{ x: 3000, y: 3000 }], spawn: { x: 1000, y: 800 } };

type Answer = { type: string; msg: EquipResult | RejectedEvent };
interface Player {
  sdk: SdkRoom;
  playerId: string;
  answers: Answer[];
  inventories: InventorySnapshot[];
}

function watch(sdk: SdkRoom, playerId: string): Player {
  const p: Player = { sdk, playerId, answers: [], inventories: [] };
  for (const type of [S2C.equipResult, S2C.rejected]) sdk.onMessage(type, (msg: Answer["msg"]) => p.answers.push({ type, msg }));
  sdk.onMessage(S2C.inventory, (m: InventorySnapshot) => p.inventories.push(m));
  for (const type of [S2C.quest, S2C.transfer, S2C.action, S2C.hit, S2C.reward, S2C.pickupResult, S2C.interaction, S2C.growth]) sdk.onMessage(type, () => {});
  return p;
}

async function makeTown(): Promise<TownRoom> {
  const clock: ManualClock = { t: 6_000_000 };
  configureTownRoom({ manualClock: clock, random: () => 0.5, playerSpawnJitter: 0 });
  return (await colyseus.createRoom(ROOM_TOWN, {})) as unknown as TownRoom;
}

async function enter(room: { roomId: string }, playerKey: string, mapId: string): Promise<Player> {
  const { playerId } = await services.save.loadOrCreatePlayer(playerKey, playerKey);
  await services.world.setLastMap(playerId, mapId);
  const sdk = (await colyseus.sdk.joinById(room.roomId, { playerKey, name: playerKey })) as SdkRoom;
  const p = watch(sdk, playerId);
  await (sdk as any).waitForInitialState();
  await until(() => p.inventories.length > 0, `${playerKey} ได้กระเป๋า`);
  return p;
}

async function ask(p: Player, type: string, msg: unknown): Promise<Answer> {
  const before = p.answers.length;
  p.sdk.send(type, msg);
  await until(() => p.answers.length > before, `คำตอบของ ${type}`);
  return p.answers[before]!;
}
/** คำตอบที่คาดว่าเป็น S2C.equipResult (ถ้าเป็น rejected ช่อง ok จะไม่มี เทสต์ล้มที่ assert) */
const asEquip = (a: Answer) => ({ type: a.type, msg: a.msg as EquipResult });
const equip = async (p: Player, requestId: string, stackId: unknown) => asEquip(await ask(p, C2S.equip, { requestId, stackId }));
const unequip = async (p: Player, requestId: string, slot: unknown) => asEquip(await ask(p, C2S.unequip, { requestId, slot }));

let seq = 0;
/** ให้ของ 1 ชิ้นแล้วคืนรหัสกอง */
async function give(playerId: string, itemTypeId: string): Promise<string> {
  const before = new Set((await services.save.getInventory(playerId)).map((s: ItemStack) => s.stackId));
  const [drop] = services.loot.spawnDrops({ monsterId: "m", x: 0, y: 0, topDamagePlayerId: playerId, now: 0, drops: [{ itemTypeId, qty: 1 }] });
  const got = await services.loot.pickup({ requestId: `gear-give-${++seq}`, playerId, playerX: 0, playerY: 0, dropId: drop!.dropId, now: 1 });
  assert.equal(got.ok, true);
  return (await services.save.getInventory(playerId)).find((s) => !before.has(s.stackId))!.stackId;
}
/** สวมตรงที่ฐานข้อมูล (ก่อนเข้าห้อง) */
async function wearDirect(playerId: string, itemTypeId: string): Promise<void> {
  const stackId = await give(playerId, itemTypeId);
  const r = await services.equipment!.answer({ requestId: `gear-wear-${++seq}`, playerId, kind: "equip", role: "warrior", stackId, slot: undefined, level: 10, dead: false });
  assert.equal(r.ok, true);
}

/** gear เป็นวัตถุธรรมดา เรียงตามช่อง · ใช้ได้ทั้งฝั่งเซิร์ฟเวอร์และที่เครื่องผู้เล่นถอดรหัสได้ */
function gearOf(state: any, sessionId: string): Record<string, string> | undefined {
  const p = state.players.get(sessionId);
  if (!p) return undefined;
  const out: Record<string, string> = {};
  p.gear.forEach((itemTypeId: string, slot: string) => (out[slot] = itemTypeId));
  return Object.fromEntries(Object.entries(out).sort(([a], [b]) => a.localeCompare(b)));
}
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
async function seen(viewer: Player, sessionId: string, want: Record<string, string>, label: string) {
  await until(() => same(gearOf(viewer.sdk.state, sessionId), want), label).catch((err) => {
    assert.deepEqual(gearOf(viewer.sdk.state, sessionId), want, label);
    throw err;
  });
}

test("เมือง: เข้าห้องแล้วคนอื่นเห็นของที่สวมทันที · สวม สลับ ถอด แล้วคนที่สองเห็นตาม · ช่องที่ถอดหายจาก gear", async () => {
  const room = await makeTown();
  const { playerId: aId } = await services.save.loadOrCreatePlayer("gear-town-a", "gear-town-a");
  await wearDirect(aId, SWORD);
  const a = await enter(room, "gear-town-a", TOWN_MAP_ID);
  assert.deepEqual(gearOf(room.state, a.sdk.sessionId), { "right-hand": SWORD }, "ตั้งตั้งแต่สร้างตัวละครในห้อง");
  const b = await enter(room, "gear-town-b", TOWN_MAP_ID);
  await seen(b, a.sdk.sessionId, { "right-hand": SWORD }, "B เห็นดาบของ A ตอนเข้าห้อง");
  await seen(a, a.sdk.sessionId, { "right-hand": SWORD }, "A เห็นของตัวเองในสถานะห้องด้วย");
  assert.deepEqual(gearOf(b.sdk.state, b.sdk.sessionId), {}, "B ไม่ได้สวมอะไร = gear ว่าง");

  const cap = await give(a.playerId, CAP);
  const shield = await give(a.playerId, SHIELD);
  assert.equal((await equip(a, "gt-1", cap)).msg.ok, true);
  await seen(b, a.sdk.sessionId, { head: CAP, "right-hand": SWORD }, "B เห็นหมวกหลัง A สวม");
  assert.equal((await equip(a, "gt-2", shield)).msg.ok, true);
  await seen(b, a.sdk.sessionId, { head: CAP, "left-hand": SHIELD, "right-hand": SWORD }, "B เห็นโล่");

  assert.equal((await unequip(a, "gt-3", "right-hand")).msg.ok, true);
  await seen(b, a.sdk.sessionId, { head: CAP, "left-hand": SHIELD }, "ถอดดาบแล้วคีย์ right-hand หายไป");
  assert.equal((b.sdk.state as any).players.get(a.sdk.sessionId).gear.has("right-hand"), false);

  // ส่ง requestId เดิมซ้ำ: ผลเดิม gear ไม่เปลี่ยน
  assert.equal((await unequip(a, "gt-3", "right-hand")).msg.ok, true);
  await sleep(60);
  assert.deepEqual(gearOf(b.sdk.state, a.sdk.sessionId), { head: CAP, "left-hand": SHIELD });
  // ตรงกับฐานข้อมูลเสมอ
  const saved = (await services.equipment!.getEquipped(a.playerId)).map((e: EquippedItem) => [e.slot, e.itemTypeId]);
  assert.deepEqual(Object.fromEntries(saved.sort()), gearOf(room.state, a.sdk.sessionId));
  await a.sdk.leave();
  await b.sdk.leave();
});

test("เมือง: คนอื่นสวมถอดแทนไม่ได้ · ใช้ stackId ของคนอื่น = not-found · ถอดช่องของคนอื่น = ถอดของตัวเอง (ว่าง) · gear ของ A ไม่เปลี่ยน", async () => {
  const room = await makeTown();
  const a = await enter(room, "gear-spoof-a", TOWN_MAP_ID);
  const b = await enter(room, "gear-spoof-b", TOWN_MAP_ID);
  const sword = await give(a.playerId, SWORD);
  assert.equal((await equip(a, "gs-1", sword)).msg.ok, true);
  await seen(b, a.sdk.sessionId, { "right-hand": SWORD }, "B เห็นดาบของ A");

  const cap = await give(a.playerId, CAP);
  const steal = (await equip(b, "gs-b1", cap)).msg as EquipResult;
  assert.equal(steal.ok, false);
  assert.equal(steal.reason, "not-found");
  const strip = (await unequip(b, "gs-b2", "right-hand")).msg as EquipResult;
  assert.equal(strip.ok, false);
  assert.equal(strip.reason, "slot-empty");
  // ใส่ playerId ของคนอื่นในข้อความ: เซิร์ฟเวอร์ใช้ตัวละครของคนส่งเสมอ (ไม่อ่านช่องนี้) ดาบของ A เป็นกองที่ B ไม่มี
  const other = (await ask(b, C2S.equip, { requestId: "gs-b3", stackId: sword, playerId: a.playerId })).msg as EquipResult;
  assert.equal(other.ok, false);
  assert.equal(other.reason, "not-found");
  await sleep(60);
  assert.deepEqual(gearOf(room.state, a.sdk.sessionId), { "right-hand": SWORD });
  assert.deepEqual(gearOf(b.sdk.state, a.sdk.sessionId), { "right-hand": SWORD });
  assert.deepEqual(gearOf(room.state, b.sdk.sessionId), {});
  assert.deepEqual(await services.equipment!.getEquipped(b.playerId), []);

  // ไม่มีข้อความให้ตั้ง gear: Colyseus ตัดการเชื่อมต่อคนที่ส่งชื่อข้อความที่ห้องไม่รู้จัก · ชุดของ A ไม่เปลี่ยน
  const bSid = b.sdk.sessionId;
  b.sdk.send("gear", { "right-hand": ITEM.trackerSword });
  await until(() => room.state.players.get(bSid) === undefined || room.state.players.get(bSid)!.disconnected, "B ถูกตัด");
  assert.deepEqual(gearOf(room.state, a.sdk.sessionId), { "right-hand": SWORD });
  await a.sdk.leave();
});

test("ทุ่ง: เข้าห้องเห็นของที่สวม · สวมในทุ่งแล้วคนที่สองเห็น · หลุดแล้วต่อใหม่ยังครบ · เปิดหน้าใหม่รับช่วงยังครบ", async () => {
  const { room } = await makeRoom(colyseus, FIELD);
  const { playerId: aId } = await services.save.loadOrCreatePlayer("gear-field-a", "gear-field-a");
  await wearDirect(aId, SWORD);
  let a = await enter(room, "gear-field-a", FIRST_MAP.id);
  const b = await enter(room, "gear-field-b", FIRST_MAP.id);
  await seen(b, a.sdk.sessionId, { "right-hand": SWORD }, "B เห็นดาบของ A ในทุ่ง");
  const cap = await give(a.playerId, CAP);
  assert.equal((await equip(a, "gf-1", cap)).msg.ok, true);
  await seen(b, a.sdk.sessionId, { head: CAP, "right-hand": SWORD }, "B เห็นหมวก");

  // หลุดแล้วต่อใหม่ด้วยรหัสเดิม
  const sid = a.sdk.sessionId;
  const token = a.sdk.reconnectionToken;
  (a.sdk as any).reconnection.enabled = false;
  await a.sdk.leave(false);
  await until(() => room.state.players.get(sid)?.disconnected === true, "เซิร์ฟเวอร์รู้ว่าหลุด");
  assert.deepEqual(gearOf(b.sdk.state, sid), { head: CAP, "right-hand": SWORD }, "ระหว่างหลุด B ยังเห็นชุดเดิม");
  a = watch(await colyseus.sdk.reconnect(token), a.playerId);
  await until(() => a.inventories.length > 0, "ต่อใหม่ได้กระเป๋า");
  assert.equal(a.sdk.sessionId, sid);
  await seen(a, sid, { head: CAP, "right-hand": SWORD }, "ต่อใหม่แล้วเห็นของตัวเองครบ");
  assert.equal((await unequip(a, "gf-2", "head")).msg.ok, true);
  await seen(b, sid, { "right-hand": SWORD }, "หลังต่อใหม่ถอดหมวก B เห็นตาม");

  // หลุดแล้วเปิดหน้าใหม่ (ไม่มีรหัสต่อใหม่): ตัวละครใหม่ใน state ต้องได้ชุดเดิม
  (a.sdk as any).reconnection.enabled = false;
  await a.sdk.leave(false);
  await until(() => room.state.players.get(sid)?.disconnected === true, "หลุดอีกครั้ง");
  const fresh = await enter(room, "gear-field-a", FIRST_MAP.id);
  assert.notEqual(fresh.sdk.sessionId, sid);
  assert.deepEqual(gearOf(room.state, fresh.sdk.sessionId), { "right-hand": SWORD }, "รับช่วงแล้วชุดเดิมครบ");
  await seen(b, fresh.sdk.sessionId, { "right-hand": SWORD }, "B เห็นชุดของตัวละครที่รับช่วง");
  await fresh.sdk.leave();
  await b.sdk.leave();
});

test("ย้ายห้อง: สวมในเมืองแล้วออก เข้าทุ่ง = ทุ่งเห็นชุดที่บันทึกไว้ (ไม่ได้ส่งมากับตัวละคร อ่านจากที่บันทึก)", async () => {
  const town = await makeTown();
  const a = await enter(town, "gear-move-a", TOWN_MAP_ID);
  const shield = await give(a.playerId, SHIELD);
  assert.equal((await equip(a, "gm-1", shield)).msg.ok, true);
  await a.sdk.leave();
  resetTownRoomConfig();
  const { room } = await makeRoom(colyseus, FIELD);
  const b = await enter(room, "gear-move-b", FIRST_MAP.id);
  const a2 = await enter(room, "gear-move-a", FIRST_MAP.id);
  await seen(b, a2.sdk.sessionId, { "left-hand": SHIELD }, "B ในทุ่งเห็นโล่ที่ A สวมจากเมือง");
  await a2.sdk.leave();
  await b.sdk.leave();
});

test("หน่วยย่อย: syncGear ตั้งเฉพาะช่องที่เปลี่ยน ลบช่องที่ไม่สวม ไม่รับช่องแปลก", () => {
  const st = new PlayerState();
  syncGear(st.gear, [
    { slot: "head", stackId: "s1", itemTypeId: CAP },
    { slot: "tail" as never, stackId: "s2", itemTypeId: "x" },
  ], "warrior");
  assert.deepEqual(Object.fromEntries(st.gear.entries()), { head: CAP });
  syncGear(st.gear, [{ slot: "right-hand", stackId: "s3", itemTypeId: SWORD }], "warrior");
  assert.deepEqual(Object.fromEntries(st.gear.entries()), { "right-hand": SWORD });
  syncGear(st.gear, [], "warrior");
  assert.equal(st.gear.size, 0);
});

test("หน่วยย่อย: GearReads ผลอ่านเก่าที่ await จบทีหลังไม่ทับผลใหม่ · ตัวละครออกแล้วไม่ตั้ง", async () => {
  const st = new PlayerState();
  const pending: Array<(e: EquippedItem[]) => void> = [];
  const fake = {
    save: { getInventory: async () => [] },
    equipment: { getEquipped: () => new Promise<EquippedItem[]>((r) => pending.push(r)) },
  } as unknown as ServerServices;
  const reads = new GearReads();
  const older = reads.snapshot(fake, "p", () => st);
  const newer = reads.snapshot(fake, "p", () => st);
  pending[1]!([]); // อ่านทีหลัง (ถอดแล้ว) จบก่อน
  await newer;
  pending[0]!([{ slot: "right-hand", stackId: "s", itemTypeId: SWORD }]); // อ่านก่อน (ยังสวม) จบทีหลัง
  await older;
  assert.equal(st.gear.size, 0, "ดาบที่ถอดแล้วไม่กลับมา");

  let gone = false;
  const third = reads.snapshot(fake, "p", () => (gone ? undefined : st));
  gone = true;
  pending[2]!([{ slot: "head", stackId: "c", itemTypeId: CAP }]);
  const inv = await third;
  assert.equal(st.gear.size, 0, "ออกจากห้องแล้ว ไม่ตั้ง");
  assert.deepEqual(inv.equipped, [{ slot: "head", stackId: "c", itemTypeId: CAP }], "ยังคืนกระเป๋าให้ส่งตามปกติ");
});

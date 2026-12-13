// ใช้ยาและซื้อยาผ่านห้องจริง (ทุ่งและเมือง) + SQLite จริง · เจ้าของไฟล์: ลูกทีม ข (14 ธ.ค. 2026 ขั้น 3)
// ใช้ยา: ฟื้นทันที หัก 1 ขวด คูลดาวน์ต่อกลุ่ม เต็มอยู่ไม่หัก ล้มอยู่ใช้ไม่ได้ · ส่งซ้ำพร้อมกัน/หลุดแล้วต่อใหม่/ปิดเปิด = หักครั้งเดียว ฟื้นครั้งเดียว
// ซื้อ: หักเงินครั้งเดียว ได้ของ · ส่งซ้ำ/พร้อมกัน/หลุดแล้วต่อใหม่/เข้าใหม่ไกลร้าน/ปิดเปิด = ผลเดิม · ถือตั๋วย้ายแมพ · บริการไม่มีช่อง
import { test, after, before, afterEach } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join as joinPath } from "node:path";
import type { ColyseusTestServer } from "@colyseus/testing";
import type { Room as SdkRoom } from "@colyseus/sdk";
import {
  C2S,
  FIRST_MAP,
  REJECT_TRANSFERRING,
  S2C,
  SERVER_TICK_MS,
  type BuyResult,
  type GrowthSnapshot,
  type InteractionEvent,
  type InventorySnapshot,
  type ItemStack,
  type RejectedEvent,
  type TransferEvent,
  type UseItemResult,
} from "@upclass/shared";
import { ITEM, ITEM_TYPES } from "@upclass/shared/data/items.ts";
import { TOWN_01, type MapLayout } from "@upclass/shared/data/maps.ts";
import { NPC_BY_ID } from "@upclass/shared/data/npcs.ts";
import { POTION, POTIONS } from "@upclass/shared/data/potions.ts";
import { ROOM_TOWN, TOWN_MAP_ID } from "@upclass/shared/data/world.ts";
import { createServer } from "../../src/app.ts";
import { createDurableServices, type DurableServices } from "../../src/persistence/index.ts";
import { WALLET_STACK_ID } from "../../src/persistence/sqlite-backend.ts";
import { resetFieldRoomConfig, type ManualClock } from "../../src/rooms/config.ts";
import type { FieldRoom } from "../../src/rooms/FieldRoom.ts";
import { setServices } from "../../src/services.ts";
import { configureTownRoom, resetTownRoomConfig, type TownRoomOverrides } from "../../src/town/config.ts";
import type { TownRoom } from "../../src/town/TownRoom.ts";
import { resetPresence } from "../../src/world/presence.ts";
import { resetTransferDesk } from "../../src/world/transfer-desk.ts";
import { bootFreePort } from "../rooms/boot-free-port.ts";
import { makeRoom } from "../rooms/helpers.ts";

const dir = mkdtempSync(joinPath(tmpdir(), "upclass-potions-"));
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
  setServices(services);
});
after(async () => {
  resetTransferDesk();
  await colyseus.shutdown();
  await services.save.close();
  rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
});

const HP_M = POTION.hpM;
const HP_L = POTION.hpL;
const MP_M = POTION.mpM;
const MP_L = POTION.mpL;
const JELLY = ITEM.slimeJelly;
const COIN = ITEM.coin;
const HP_AMOUNT = POTIONS[HP_M]!.amount;
const MP_AMOUNT = POTIONS[MP_M]!.amount;
const COOLDOWN = POTIONS[HP_M]!.cooldownMs;
const price = (id: string) => POTIONS[id]!.buyPrice;
const BUYER = NPC_BY_ID.get("town-buyer")!;
const NEAR_BUYER: MapLayout = { ...TOWN_01, spawn: { x: BUYER.x, y: BUYER.y, clearRadius: 0 } };
const GATE = TOWN_01.links!.find((l) => l.id === "meadow-gate")!;
const AT_GATE: MapLayout = {
  ...TOWN_01,
  links: TOWN_01.links!.map((l) => (l.id === "meadow-gate" ? { ...l, to: FIRST_MAP.id } : l)),
  spawn: { ...GATE.arrive, clearRadius: 0 },
};

type Answer = { type: string; msg: UseItemResult | BuyResult | RejectedEvent };

interface Player {
  sdk: SdkRoom;
  sessionId: string;
  playerId: string;
  /** useItemResult / buyResult / rejected ตามลำดับที่ได้รับ */
  answers: Answer[];
  inventories: InventorySnapshot[];
  growths: GrowthSnapshot[];
  interactions: InteractionEvent[];
  transfers: TransferEvent[];
}

function watch(sdk: SdkRoom, playerId: string): Player {
  const p: Player = { sdk, sessionId: sdk.sessionId, playerId, answers: [], inventories: [], growths: [], interactions: [], transfers: [] };
  for (const type of [S2C.useItemResult, S2C.buyResult, S2C.rejected]) sdk.onMessage(type, (msg: Answer["msg"]) => p.answers.push({ type, msg }));
  sdk.onMessage(S2C.inventory, (m: InventorySnapshot) => p.inventories.push(m));
  sdk.onMessage(S2C.growth, (m: GrowthSnapshot) => p.growths.push(m));
  sdk.onMessage(S2C.interaction, (m: InteractionEvent) => p.interactions.push(m));
  sdk.onMessage(S2C.transfer, (m: TransferEvent) => p.transfers.push(m));
  sdk.onMessage(S2C.quest, () => {});
  return p;
}

async function until(check: () => boolean, label: string, timeoutMs = 4000): Promise<void> {
  const started = Date.now();
  while (!check()) {
    if (Date.now() - started > timeoutMs) throw new Error(`รอไม่ครบเวลา: ${label}`);
    await new Promise((r) => setTimeout(r, 10));
  }
}

async function untilAsync(check: () => Promise<boolean>, label: string, timeoutMs = 4000): Promise<void> {
  const started = Date.now();
  while (!(await check())) {
    if (Date.now() - started > timeoutMs) throw new Error(`รอไม่ครบเวลา: ${label}`);
    await new Promise((r) => setTimeout(r, 10));
  }
}
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function makeTown(overrides: TownRoomOverrides = {}): Promise<{ room: TownRoom; clock: ManualClock }> {
  const clock: ManualClock = { t: 7_000_000 };
  configureTownRoom({ manualClock: clock, random: () => 0.5, playerSpawnJitter: 0, ...overrides });
  const room = (await colyseus.createRoom(ROOM_TOWN, {})) as unknown as TownRoom;
  return { room, clock };
}

const makeField = () => makeRoom(colyseus, { slimes: [], spawn: { x: 600, y: 600 } });

async function join(roomId: string, playerKey: string, town: boolean): Promise<Player> {
  const { playerId } = await services.save.loadOrCreatePlayer(playerKey, "Drinker");
  if (town) await services.world.setLastMap(playerId, TOWN_MAP_ID);
  const sdk = (await colyseus.sdk.joinById(roomId, { playerKey, name: "Drinker" })) as SdkRoom;
  const p = watch(sdk, playerId);
  await (sdk as any).waitForInitialState();
  await until(() => p.growths.length > 0 && p.inventories.length > 0, "ได้ growth และกระเป๋าตอนเข้า");
  return p;
}

/** ส่งคำขอแล้วรอคำตอบถัดไป */
async function ask<T extends Answer["msg"]>(p: Player, type: string, msg: unknown): Promise<T> {
  const before = p.answers.length;
  p.sdk.send(type, msg);
  await until(() => p.answers.length > before, `คำตอบของ ${type}`);
  return p.answers[before]!.msg as T;
}
const use = (p: Player, requestId: unknown, stackId: unknown) => ask<UseItemResult>(p, C2S.useItem, { requestId, stackId });
const buy = (p: Player, requestId: string, lines: unknown, npcId: unknown = BUYER.id) => ask<BuyResult>(p, C2S.buy, { requestId, npcId, lines });

let seq = 0;
async function give(playerId: string, itemTypeId: string, qty: number): Promise<string> {
  const cap = ITEM_TYPES[itemTypeId]!.maxStack;
  let stackId = "";
  while (qty > 0) {
    const n = Math.min(qty, cap);
    const [drop] = services.loot.spawnDrops({ monsterId: "m", x: 0, y: 0, topDamagePlayerId: playerId, now: 0, drops: [{ itemTypeId, qty: n }] });
    const got = await services.loot.pickup({ requestId: `potion-room-give-${++seq}`, playerId, playerX: 0, playerY: 0, dropId: drop!.dropId, now: 1 });
    assert.equal(got.ok, true);
    stackId = got.stack?.stackId ?? stackId;
    qty -= n;
  }
  return stackId;
}
const bagOf = (playerId: string) => services.save.getInventory(playerId);
const qtyOf = (bag: ItemStack[], type: string) => bag.filter((s) => s.itemTypeId === type).reduce((sum, s) => sum + s.qty, 0);
const coinsOf = (bag: ItemStack[]) => qtyOf(bag, COIN);
/** ตัวละครและที่นั่งฝั่งเซิร์ฟเวอร์ (ทดสอบตั้ง HP/MP ตรง ๆ) */
const bodyOf = (room: FieldRoom | TownRoom, p: Player) => room.state.players.get(p.sessionId)!;
const seatOf = (room: FieldRoom | TownRoom, p: Player) => (room as any).runtimes.get(p.sessionId) as { growth: { mp: number; maxMp: number } };
const strip = <T extends object>(m: T) => ({ ...m, inventory: undefined, buyback: undefined });

async function drop(p: Player): Promise<void> {
  (p.sdk as any).reconnection.enabled = false;
  await p.sdk.leave(false);
}

test("ทุ่ง: ยา HP ฟื้นทันที หัก 1 ขวด · คูลดาวน์กลุ่ม HP · ยา MP คนละกลุ่ม ส่ง growth · เต็มอยู่ไม่หัก · ล้มอยู่ · ไม่ใช่ยา · ไม่มีกอง · รูปผิด", async () => {
  const { room, clock } = await makeField();
  const p = await join(room.roomId, "potion-field-basic", false);
  const hp = await give(p.playerId, HP_M, 3);
  const mp = await give(p.playerId, MP_M, 2);
  const jelly = await give(p.playerId, JELLY, 2);
  await give(p.playerId, COIN, 5);
  const body = bodyOf(room, p);
  assert.equal(body.maxHp, 100);
  body.hp = 10;

  const invBefore = p.inventories.length;
  const r = await use(p, "u-1", hp);
  assert.deepEqual(strip(r), {
    requestId: "u-1", ok: true, stackId: hp, itemTypeId: HP_M, restores: "hp", cooldownGroup: "hp", restored: HP_AMOUNT,
    cooldownMs: COOLDOWN, hp: 10 + HP_AMOUNT, maxHp: 100, mp: seatOf(room, p).growth.maxMp, maxMp: seatOf(room, p).growth.maxMp,
    inventory: undefined, buyback: undefined,
  });
  assert.equal(qtyOf(r.inventory.stacks, HP_M), 2, "หัก 1 ขวด");
  assert.equal(body.hp, 10 + HP_AMOUNT, "HP ในสถานะห้อง (ทุกคนเห็น)");
  await until(() => p.inventories.length === invBefore + 1, "S2C.inventory ตามหลังใช้สำเร็จ");
  assert.deepEqual(p.inventories.at(-1), r.inventory);
  assert.equal(qtyOf(await bagOf(p.playerId), HP_M), 2, "บันทึกแล้ว");

  // คูลดาวน์กลุ่ม HP: ยังไม่ถึงเวลา ไม่หัก ไม่ฟื้น
  const cd = await use(p, "u-2", hp);
  assert.deepEqual([cd.ok, cd.reason, cd.restored, cd.cooldownMs, cd.hp, cd.cooldownGroup], [false, "cooldown", 0, COOLDOWN, 10 + HP_AMOUNT, "hp"]);
  assert.equal(qtyOf(cd.inventory.stacks, HP_M), 2);

  // ยา MP คนละกลุ่ม ใช้ได้ทันที
  seatOf(room, p).growth.mp = 20;
  const m = await use(p, "u-3", mp);
  assert.deepEqual([m.ok, m.restores, m.restored, m.mp, m.cooldownGroup], [true, "mp", MP_AMOUNT, 20 + MP_AMOUNT, "mp"]);
  assert.equal(qtyOf(m.inventory.stacks, MP_M), 1);

  // ผ่านคูลดาวน์: ฟื้นไม่เกินค่าสูงสุด
  clock.t += COOLDOWN;
  const top = await use(p, "u-4", hp);
  assert.deepEqual([top.ok, top.restored, top.hp, top.cooldownMs], [true, 100 - (10 + HP_AMOUNT), 100, COOLDOWN]);
  clock.t += COOLDOWN;
  const full = await use(p, "u-5", hp);
  assert.deepEqual([full.ok, full.reason, full.restored, full.cooldownMs], [false, "already-full", 0, 0]);
  assert.equal(qtyOf(full.inventory.stacks, HP_M), 1, "เต็มอยู่ไม่หักยา");

  body.hp = 0;
  const dead = await use(p, "u-6", hp);
  assert.deepEqual([dead.ok, dead.reason, dead.hp], [false, "dead", 0]);
  body.hp = 50;
  const notPotion = await use(p, "u-7", jelly);
  assert.deepEqual([notPotion.ok, notPotion.reason, notPotion.itemTypeId, notPotion.restores], [false, "not-usable", JELLY, undefined]);
  assert.equal((await use(p, "u-8", WALLET_STACK_ID)).reason, "not-usable", "เงินใช้ไม่ได้");
  assert.equal((await use(p, "u-9", "nope")).reason, "stack-not-found");
  assert.equal((await use(p, "u-10", 42)).reason, "stack-not-found");
  assert.deepEqual(await use(p, "", hp), { reason: "bad-request" });
  assert.deepEqual(await use(p, 7, hp), { reason: "bad-request" });
  assert.deepEqual([qtyOf(await bagOf(p.playerId), HP_M), qtyOf(await bagOf(p.playerId), JELLY)], [1, 2], "ไม่สำเร็จไม่หักอะไร");

  // ยา MP: ห้องส่ง S2C.growth มานาใหม่ในรอบถัดไป
  room.advance(SERVER_TICK_MS);
  await until(() => p.growths.at(-1)?.mp === 20 + MP_AMOUNT, "S2C.growth มานาใหม่");

  // ไม่สำเร็จไม่จำ: requestId เดิมของคูลดาวน์ใช้ได้เมื่อพ้นเวลา
  clock.t += COOLDOWN;
  body.hp = 10;
  const retry = await use(p, "u-2", hp);
  assert.deepEqual([retry.ok, retry.restored, retry.repeated], [true, HP_AMOUNT, undefined]);
  await p.sdk.leave();
});

test("ทุ่ง: ส่งซ้ำพร้อมกัน 4 ครั้ง หักและฟื้นครั้งเดียว · หลุดก่อนได้คำตอบแล้วต่อใหม่ส่งซ้ำ = repeated · ปิดเปิดเซิร์ฟเวอร์ส่งซ้ำ = repeated ไม่หัก ไม่ฟื้น", async () => {
  const key = "potion-field-dup";
  let { room, clock } = await makeField();
  let p = await join(room.roomId, key, false);
  const hp = await give(p.playerId, HP_M, 5);
  let body = bodyOf(room, p);
  body.hp = 10;
  const invBefore = p.inventories.length;
  for (let i = 0; i < 4; i++) p.sdk.send(C2S.useItem, { requestId: "dup", stackId: hp });
  await until(() => p.answers.length === 4, "ตอบครบ 4 ครั้ง");
  const answers = p.answers.map((a) => a.msg as UseItemResult);
  assert.deepEqual([answers[0]!.ok, answers[0]!.restored, answers[0]!.repeated], [true, HP_AMOUNT, undefined]);
  for (const a of answers.slice(1)) assert.deepEqual([a.ok, a.repeated, a.restored, a.hp], [true, true, HP_AMOUNT, 10 + HP_AMOUNT]);
  assert.equal(body.hp, 10 + HP_AMOUNT, "ฟื้นครั้งเดียว");
  assert.equal(qtyOf(await bagOf(p.playerId), HP_M), 4, "หักครั้งเดียว");
  await sleep(50);
  assert.equal(p.inventories.length, invBefore + 1, "S2C.inventory ครั้งเดียว");

  // ส่งแล้วหลุดทันที (ไม่ได้คำตอบ) · ต่อใหม่ด้วยรหัสเดิมแล้วส่งซ้ำ
  clock.t += COOLDOWN;
  const token = p.sdk.reconnectionToken;
  const handled = (room as any).waitForMessage(C2S.useItem);
  p.sdk.send(C2S.useItem, { requestId: "lost-reply", stackId: hp });
  await drop(p);
  await handled;
  await untilAsync(async () => qtyOf(await bagOf(p.playerId), HP_M) === 3, "เซิร์ฟเวอร์ใช้ยาแม้ตอบกลับไม่ถึง");
  const back = watch(await colyseus.sdk.reconnect(token), p.playerId);
  await until(() => back.inventories.length >= 1, "ต่อใหม่แล้วได้กระเป๋า");
  const replay = await use(back, "lost-reply", hp);
  assert.deepEqual([replay.ok, replay.repeated, replay.hp], [true, true, 100]);
  assert.equal(bodyOf(room, back).hp, 100, "ไม่ฟื้นซ้ำ (เต็มอยู่แล้วจากครั้งแรก)");
  assert.equal(qtyOf(await bagOf(p.playerId), HP_M), 3, "ไม่หักซ้ำ");
  await back.sdk.leave();

  // ปิดเปิดเซิร์ฟเวอร์: ห้องลืมทุกอย่าง ฐานข้อมูลตอบผลเดิม repeated ไม่หัก ไม่ฟื้น
  await colyseus.cleanup();
  await services.save.close();
  services = createDurableServices(file);
  setServices(services);
  ({ room, clock } = await makeField());
  p = await join(room.roomId, key, false);
  body = bodyOf(room, p);
  body.hp = 10;
  const stored = await use(p, "dup", hp);
  assert.deepEqual(strip(stored), {
    requestId: "dup", ok: true, stackId: hp, itemTypeId: HP_M, restores: "hp", cooldownGroup: "hp", restored: 0, repeated: true,
    cooldownMs: 0, hp: 10, maxHp: 100, mp: stored.maxMp, maxMp: stored.maxMp, inventory: undefined, buyback: undefined,
  });
  assert.equal(body.hp, 10, "ไม่ฟื้นซ้ำหลังปิดเปิด");
  assert.equal(qtyOf(await bagOf(p.playerId), HP_M), 3, "ไม่หักซ้ำหลังปิดเปิด");
  const fresh = await use(p, "after-restart", hp);
  assert.deepEqual([fresh.ok, fresh.restored, fresh.hp], [true, HP_AMOUNT, 10 + HP_AMOUNT], "คำขอใหม่ใช้ได้ คูลดาวน์เริ่มใหม่ในห้องใหม่");
  await p.sdk.leave();
});

test("เมือง: ซื้อยาที่ร้านรับซื้อ หักเงินครั้งเดียว ได้ของ + inventory · พร้อมกัน 4 ครั้ง · เงินไม่พอ · ไม่มีสินค้า · ไม่ใช่ร้าน · ไกล · หน้าต่างร้านยังไม่เห็นสินค้า", async () => {
  const { room } = await makeTown({ layout: NEAR_BUYER });
  const p = await join(room.roomId, "potion-town-buy", true);
  await give(p.playerId, COIN, 500);
  const invBefore = p.inventories.length;
  const r = await buy(p, "b-1", [{ itemTypeId: HP_M, qty: 3 }, { itemTypeId: MP_L, qty: 1 }]);
  const spent = 3 * price(HP_M) + price(MP_L);
  assert.deepEqual(strip(r), {
    requestId: "b-1", ok: true, bought: [{ itemTypeId: HP_M, qty: 3, price: price(HP_M) }, { itemTypeId: MP_L, qty: 1, price: price(MP_L) }],
    coinsSpent: spent, inventory: undefined, buyback: undefined,
  });
  assert.deepEqual([coinsOf(r.inventory.stacks), qtyOf(r.inventory.stacks, HP_M), qtyOf(r.inventory.stacks, MP_L)], [500 - spent, 3, 1]);
  assert.deepEqual(r.buyback, []);
  await until(() => p.inventories.length === invBefore + 1, "S2C.inventory ตามหลังซื้อ");
  assert.deepEqual(p.inventories.at(-1), r.inventory);

  const before = p.answers.length;
  for (let i = 0; i < 4; i++) p.sdk.send(C2S.buy, { requestId: "b-2", npcId: BUYER.id, lines: [{ itemTypeId: HP_L, qty: 2 }] });
  await until(() => p.answers.length === before + 4, "ตอบครบ 4 ครั้ง");
  const same = p.answers.slice(before).map((a) => a.msg as BuyResult);
  for (const a of same) assert.deepEqual(strip(a), strip(same[0]!));
  assert.equal(same[0]!.coinsSpent, 2 * price(HP_L));
  assert.equal(coinsOf(await bagOf(p.playerId)), 500 - spent - 2 * price(HP_L), "หักครั้งเดียว");

  const bagNow = await bagOf(p.playerId);
  const poor = await buy(p, "b-poor", [{ itemTypeId: HP_L, qty: 99 }]);
  assert.deepEqual([poor.ok, poor.reason, poor.coinsSpent, poor.bought, poor.failedItemTypeId], [false, "not-enough-coins", 0, [], undefined]);
  const jelly = await buy(p, "b-jelly", [{ itemTypeId: JELLY, qty: 1 }]);
  assert.deepEqual([jelly.reason, jelly.failedItemTypeId], ["not-in-stock", JELLY]);
  assert.equal((await buy(p, "b-clerk", [{ itemTypeId: HP_M, qty: 1 }], "guild-clerk")).reason, "not-shop");
  assert.equal((await buy(p, "b-empty", [])).reason, "empty-cart");
  assert.equal((await buy(p, "b-dup", [{ itemTypeId: HP_M, qty: 1 }, { itemTypeId: HP_M, qty: 1 }])).reason, "duplicate-item");
  assert.deepEqual(await bagOf(p.playerId), bagNow, "ไม่สำเร็จไม่เปลี่ยนอะไร");

  // หน้าต่างร้าน: SHOW_STOCK_IN_SHOP ปิด = stock ว่างเหมือนเดิม (ซื้อด้วย C2S.buy ได้แล้ว)
  p.sdk.send(C2S.interact, { requestId: "open", targetId: BUYER.id });
  await until(() => p.interactions.length === 1, "เปิดร้าน");
  assert.deepEqual(p.interactions[0]!.shop!.stock, []);
  await p.sdk.leave();

  const far = await makeTown();
  const q = await join(far.room.roomId, "potion-town-buy", true);
  assert.equal((await buy(q, "b-far", [{ itemTypeId: HP_M, qty: 1 }])).reason, "too-far");
  await q.sdk.leave();
});

test("เมือง: ซื้อแล้วหลุดก่อนได้คำตอบ ต่อใหม่ส่งซ้ำ · เข้าใหม่ไกลร้านส่งซ้ำ · ปิดเปิดเซิร์ฟเวอร์ส่งซ้ำ → หักเงินครั้งเดียว ผลเดิม", async () => {
  const key = "potion-town-replay";
  let { room } = await makeTown({ layout: NEAR_BUYER });
  let p = await join(room.roomId, key, true);
  await give(p.playerId, COIN, 300);
  const lines = [{ itemTypeId: MP_M, qty: 5 }];
  const token = p.sdk.reconnectionToken;
  const handled = (room as any).waitForMessage(C2S.buy);
  p.sdk.send(C2S.buy, { requestId: "lost", npcId: BUYER.id, lines });
  await drop(p);
  await handled;
  await untilAsync(async () => qtyOf(await bagOf(p.playerId), MP_M) === 5, "เซิร์ฟเวอร์ขายให้แม้ตอบกลับไม่ถึง");
  const back = watch(await colyseus.sdk.reconnect(token), p.playerId);
  await until(() => back.inventories.length >= 1, "ต่อใหม่แล้วได้กระเป๋า");
  const first = await buy(back, "lost", lines);
  assert.deepEqual([first.ok, first.coinsSpent], [true, 5 * price(MP_M)]);
  assert.equal(coinsOf(await bagOf(p.playerId)), 300 - 5 * price(MP_M));
  await back.sdk.leave();

  // เข้าใหม่ที่จุดเกิด (ไกลร้าน): ผลเดิมจากที่บันทึก ไม่ใช่ too-far
  ({ room } = await makeTown());
  p = await join(room.roomId, key, true);
  assert.deepEqual(strip(await buy(p, "lost", lines)), strip(first));
  await p.sdk.leave();

  await colyseus.cleanup();
  await services.save.close();
  services = createDurableServices(file);
  setServices(services);
  ({ room } = await makeTown());
  p = await join(room.roomId, key, true);
  assert.deepEqual(strip(await buy(p, "lost", lines)), strip(first));
  const bag = await bagOf(p.playerId);
  assert.deepEqual([coinsOf(bag), qtyOf(bag, MP_M)], [300 - 5 * price(MP_M), 5], "หักเงินครั้งเดียว ได้ของครั้งเดียว");
  await p.sdk.leave();
});

test("เมือง: ใช้ยาได้ (HP เต็มตลอด = already-full ไม่หัก · MP ที่ลดลงฟื้นได้)", async () => {
  const { room } = await makeTown();
  const p = await join(room.roomId, "potion-town-use", true);
  const hp = await give(p.playerId, HP_M, 1);
  const mp = await give(p.playerId, MP_M, 1);
  const full = await use(p, "t-1", hp);
  assert.deepEqual([full.ok, full.reason, full.hp, full.maxHp], [false, "already-full", 100, 100]);
  seatOf(room, p).growth.mp = 1;
  const m = await use(p, "t-2", mp);
  assert.deepEqual([m.ok, m.restored, m.mp], [true, MP_AMOUNT, 1 + MP_AMOUNT]);
  const bag = await bagOf(p.playerId);
  assert.deepEqual([qtyOf(bag, HP_M), qtyOf(bag, MP_M)], [1, 0]);
  await p.sdk.leave();
});

test("ถือตั๋วย้ายแมพ: ใช้ยาและซื้อคำขอใหม่ถูกปฏิเสธ transferring ไม่มีอะไรเปลี่ยน", async () => {
  const { room } = await makeTown({ layout: AT_GATE });
  const p = await join(room.roomId, "potion-gate", true);
  const mp = await give(p.playerId, MP_M, 2);
  await give(p.playerId, COIN, 100);
  seatOf(room, p).growth.mp = 1;
  const moved = (room as any).waitForMessage(C2S.input);
  p.sdk.send(C2S.input, { seq: 1, moveX: 0, moveY: -1 });
  await moved;
  room.advance(1000);
  await until(() => p.transfers.length === 1, "ได้ตั๋วย้ายแมพ");
  const before = await bagOf(p.playerId);
  assert.deepEqual(await use(p, "g-use", mp), { requestId: "g-use", reason: REJECT_TRANSFERRING });
  assert.deepEqual(await buy(p, "g-buy", [{ itemTypeId: HP_M, qty: 1 }]), { requestId: "g-buy", reason: REJECT_TRANSFERRING });
  assert.deepEqual(await bagOf(p.playerId), before);
  assert.equal(seatOf(room, p).growth.mp, 1);
  await p.sdk.leave();
});

test("บริการที่ไม่มีช่อง items / shop: ใช้ยาตอบ items-unavailable · ซื้อตอบ shop-unavailable", async () => {
  const { room } = await makeTown({ layout: NEAR_BUYER });
  const p = await join(room.roomId, "potion-none", true);
  const { items: _items, shop: _shop, ...without } = services;
  setServices(without);
  assert.deepEqual(await use(p, "n-use", "s"), { requestId: "n-use", reason: "items-unavailable" });
  assert.deepEqual(await buy(p, "n-buy", [{ itemTypeId: HP_M, qty: 1 }]), { requestId: "n-buy", reason: "shop-unavailable" });
  setServices(services);
  await p.sdk.leave();
});

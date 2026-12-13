// ร้านยาผ่านห้องจริง + SQLite จริง · เพิ่มโดยหัวหน้า 13 ธันวาคม 2026
// เมือง: C2S.buy ใกล้ร้านสำเร็จ · ไกลร้าน too-far · ส่งซ้ำได้ผลเดิมหักเงินครั้งเดียว · ไม่ใช่ร้าน · ไม่มีบริการ
// ทุ่ง: C2S.useItem ฟื้นไม่เกิน HP สูงสุด · ล้มอยู่ใช้ไม่ได้ · HP เต็มใช้ไม่ได้ · คูลดาวน์ · ส่งซ้ำไม่หักซ้ำไม่ฟื้นซ้ำ · ไม่มียา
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
  S2C,
  type BuyResult,
  type InventorySnapshot,
  type ItemStack,
  type RejectedEvent,
  type UseItemResult,
} from "@upclass/shared";
import { CONSUMABLES } from "@upclass/shared/data/consumables.ts";
import { ITEM } from "@upclass/shared/data/items.ts";
import { TOWN_01, type MapLayout } from "@upclass/shared/data/maps.ts";
import { NPC_BY_ID } from "@upclass/shared/data/npcs.ts";
import { buyPriceOf } from "@upclass/shared/data/shop.ts";
import { ROOM_TOWN, TOWN_MAP_ID } from "@upclass/shared/data/world.ts";
import { createServer } from "../../src/app.ts";
import { createDurableServices, type DurableServices } from "../../src/persistence/index.ts";
import type { ManualClock } from "../../src/rooms/config.ts";
import { resetFieldRoomConfig } from "../../src/rooms/config.ts";
import type { FieldRoom } from "../../src/rooms/FieldRoom.ts";
import { getServices, setServices } from "../../src/services.ts";
import { configureTownRoom, resetTownRoomConfig, type TownRoomOverrides } from "../../src/town/config.ts";
import type { TownRoom } from "../../src/town/TownRoom.ts";
import { resetPresence } from "../../src/world/presence.ts";
import { resetTransferDesk } from "../../src/world/transfer-desk.ts";
import { bootFreePort } from "../rooms/boot-free-port.ts";
import { makeRoom, until } from "../rooms/helpers.ts";

const dir = mkdtempSync(joinPath(tmpdir(), "upclass-potion-room-"));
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

const POTION = ITEM.hpPotionS;
const COIN = ITEM.coin;
const BUYER = NPC_BY_ID.get("town-buyer")!;
const PRICE = buyPriceOf(BUYER.id, POTION)!;
const HEAL = CONSUMABLES[POTION]!.heal;
const COOLDOWN = CONSUMABLES[POTION]!.cooldownMs;
const NEAR_BUYER: MapLayout = { ...TOWN_01, spawn: { x: BUYER.x, y: BUYER.y, clearRadius: 0 } };
const FIELD = { slimes: [{ x: 3000, y: 3000 }], spawn: { x: 1000, y: 800 } };

type Msg = { type: string; msg: BuyResult | UseItemResult | RejectedEvent };

interface Client {
  sdk: SdkRoom;
  playerId: string;
  answers: Msg[];
  inventories: InventorySnapshot[];
}

function watch(sdk: SdkRoom, playerId: string): Client {
  const c: Client = { sdk, playerId, answers: [], inventories: [] };
  for (const type of [S2C.buyResult, S2C.useItemResult, S2C.rejected]) sdk.onMessage(type, (msg: Msg["msg"]) => c.answers.push({ type, msg }));
  sdk.onMessage(S2C.inventory, (m: InventorySnapshot) => c.inventories.push(m));
  for (const type of [S2C.quest, S2C.interaction, S2C.transfer, S2C.action, S2C.hit, S2C.reward, S2C.pickupResult]) sdk.onMessage(type, () => {});
  return c;
}

async function enterTown(playerKey: string, overrides: TownRoomOverrides = {}): Promise<{ room: TownRoom; c: Client }> {
  const clock: ManualClock = { t: 3_000_000 };
  configureTownRoom({ manualClock: clock, random: () => 0.5, playerSpawnJitter: 0, ...overrides });
  const room = (await colyseus.createRoom(ROOM_TOWN, {})) as unknown as TownRoom;
  const { playerId } = await services.save.loadOrCreatePlayer(playerKey, "Buyer");
  await services.world.setLastMap(playerId, TOWN_MAP_ID);
  const sdk = (await colyseus.sdk.joinById(room.roomId, { playerKey, name: "Buyer" })) as SdkRoom;
  const c = watch(sdk, playerId);
  await (sdk as any).waitForInitialState();
  await until(() => c.inventories.length > 0, "ได้กระเป๋าตอนเข้าเมือง");
  return { room, c };
}

async function enterField(playerKey: string): Promise<{ room: FieldRoom; c: Client; me: any }> {
  const { room } = await makeRoom(colyseus, FIELD);
  const { playerId } = await services.save.loadOrCreatePlayer(playerKey, "User");
  const sdk = (await colyseus.sdk.joinById(room.roomId, { playerKey, name: "User" })) as SdkRoom;
  const c = watch(sdk, playerId);
  await (sdk as any).waitForInitialState();
  await until(() => c.inventories.length > 0, "ได้กระเป๋าตอนเข้าทุ่ง");
  const me = room.state.players.get(sdk.sessionId)!;
  return { room, c, me };
}

async function ask<T extends Msg["msg"]>(c: Client, type: string, msg: unknown): Promise<{ type: string; msg: T }> {
  const before = c.answers.length;
  c.sdk.send(type, msg);
  await until(() => c.answers.length > before, `คำตอบของ ${type}`);
  return c.answers[before] as { type: string; msg: T };
}
const buy = (c: Client, requestId: string, qty: unknown = 1, npcId: unknown = BUYER.id) =>
  ask<BuyResult>(c, C2S.buy, { requestId, npcId, itemTypeId: POTION, qty });
const useItem = (c: Client, requestId: string, itemTypeId: unknown = POTION) => ask<UseItemResult>(c, C2S.useItem, { requestId, itemTypeId });

let seq = 0;
async function give(playerId: string, itemTypeId: string, qty: number): Promise<void> {
  const [drop] = services.loot.spawnDrops({ monsterId: "m", x: 0, y: 0, topDamagePlayerId: playerId, now: 0, drops: [{ itemTypeId, qty }] });
  const got = await services.loot.pickup({ requestId: `potion-room-give-${++seq}`, playerId, playerX: 0, playerY: 0, dropId: drop!.dropId, now: 1 });
  assert.equal(got.ok, true);
}
const qtyOf = (bag: ItemStack[], type: string) => bag.filter((st) => st.itemTypeId === type).reduce((sum, st) => sum + st.qty, 0);
const bagOf = (playerId: string) => services.save.getInventory(playerId);
const strip = <T extends object>(m: T) => ({ ...m, inventory: undefined });

// ---------- เมือง: ซื้อ ----------

test("ซื้อใกล้ร้าน: สำเร็จ หักเงินได้ยา คำตอบมีกระเป๋าทั้งใบ แล้วส่ง S2C.inventory ตาม", async () => {
  const { c } = await enterTown("potion-buy-ok", { layout: NEAR_BUYER });
  await give(c.playerId, COIN, 50);
  const invBefore = c.inventories.length;
  const { type, msg } = await buy(c, "town-b1", 2);
  assert.equal(type, S2C.buyResult);
  assert.deepEqual(strip(msg), strip({ requestId: "town-b1", ok: true, itemTypeId: POTION, qty: 2, coinsSpent: 2 * PRICE, inventory: { stacks: [] } }));
  assert.equal(qtyOf(msg.inventory.stacks, POTION), 2);
  assert.equal(qtyOf(msg.inventory.stacks, COIN), 50 - 2 * PRICE);
  await until(() => c.inventories.length > invBefore, "S2C.inventory หลังซื้อ");
  await c.sdk.leave();
});

test("ซื้อไกลร้าน: too-far ไม่หักเงิน · ไม่ใช่ร้าน: not-shop · เงินไม่พอผ่านห้อง: not-enough-coins", async () => {
  const { c } = await enterTown("potion-buy-far");
  await give(c.playerId, COIN, 50);
  const far = (await buy(c, "far-1")).msg;
  assert.equal(far.ok, false);
  assert.equal(far.reason, "too-far");
  assert.equal(far.coinsSpent, 0);
  assert.equal((await buy(c, "not-shop", 1, "guild-clerk")).msg.reason, "not-shop");
  assert.equal(qtyOf(await bagOf(c.playerId), COIN), 50);
  await c.sdk.leave();

  const near = await enterTown("potion-buy-poor", { layout: NEAR_BUYER });
  await give(near.c.playerId, COIN, PRICE - 1);
  assert.equal((await buy(near.c, "poor-1")).msg.reason, "not-enough-coins");
  assert.equal(qtyOf(await bagOf(near.c.playerId), COIN), PRICE - 1);
  await near.c.sdk.leave();
});

test("ซื้อส่งซ้ำ: requestId เดิม 4 ครั้งติดกัน ได้ผลเดิม หักเงินครั้งเดียว ได้ยาครั้งเดียว", async () => {
  const { c } = await enterTown("potion-buy-dup", { layout: NEAR_BUYER });
  await give(c.playerId, COIN, 100);
  const before = c.answers.length;
  for (let i = 0; i < 4; i++) c.sdk.send(C2S.buy, { requestId: "dup-buy", npcId: BUYER.id, itemTypeId: POTION, qty: 3 });
  await until(() => c.answers.length >= before + 4, "คำตอบ 4 ครั้ง");
  const replies = c.answers.slice(before).map((a) => strip(a.msg as BuyResult));
  for (const r of replies) assert.deepEqual(r, replies[0]);
  assert.equal((replies[0] as unknown as BuyResult).ok, true);
  const bag = await bagOf(c.playerId);
  assert.equal(qtyOf(bag, POTION), 3);
  assert.equal(qtyOf(bag, COIN), 100 - 3 * PRICE);
  await c.sdk.leave();
});

test("ซื้อเมื่อบริการไม่มี items: rejected shop-unavailable", async () => {
  const real = getServices();
  setServices({ ...real, items: undefined });
  try {
    const { c } = await enterTown("potion-buy-noservice", { layout: NEAR_BUYER });
    const { type, msg } = await buy(c, "no-items");
    assert.equal(type, S2C.rejected);
    assert.deepEqual(msg, { requestId: "no-items", reason: "shop-unavailable" });
    await c.sdk.leave();
  } finally {
    setServices(real);
  }
});

// ---------- ทุ่ง: ใช้ยา ----------

test("ใช้ยา: ฟื้นไม่เกิน HP สูงสุด (ขาด 10 ฟื้น 10) · ขาดมาก ฟื้นเต็มค่า · หัก 1 ขวดต่อครั้ง", async () => {
  const { room, c, me } = await enterField("potion-use-clamp");
  await give(c.playerId, POTION, 3);
  me.hp = me.maxHp - 10;
  const first = (await useItem(c, "clamp-1")).msg;
  assert.equal(first.ok, true);
  assert.equal(first.healed, 10);
  assert.equal(me.hp, me.maxHp);
  assert.equal(first.hpAfter, me.maxHp);
  assert.equal(qtyOf(first.inventory.stacks, POTION), 2);

  room.advance(COOLDOWN);
  me.hp = 1;
  const second = (await useItem(c, "clamp-2")).msg;
  assert.equal(second.ok, true);
  assert.equal(second.healed, HEAL);
  assert.equal(me.hp, 1 + HEAL);
  assert.equal(qtyOf(await bagOf(c.playerId), POTION), 1);
  await c.sdk.leave();
});

test("ใช้ยาไม่ได้: ล้มอยู่ (dead) · HP เต็ม (full-hp) · ไม่มียา (none-left) · ไม่ใช่ของใช้ (not-usable) · ไม่มีอะไรถูกหัก", async () => {
  const { room, c, me } = await enterField("potion-use-refuse");
  await give(c.playerId, POTION, 1);
  me.hp = 0;
  const dead = (await useItem(c, "dead-1")).msg;
  assert.equal(dead.ok, false);
  assert.equal(dead.reason, "dead");
  assert.equal(me.hp, 0);
  me.hp = me.maxHp;
  assert.equal((await useItem(c, "full-1")).msg.reason, "full-hp");
  assert.equal((await useItem(c, "jelly-1", ITEM.slimeJelly)).msg.reason, "not-usable");
  assert.equal(qtyOf(await bagOf(c.playerId), POTION), 1, "ยายังอยู่ครบ");

  me.hp = 5;
  assert.equal((await useItem(c, "last")).msg.ok, true);
  room.advance(COOLDOWN);
  me.hp = 5;
  const none = (await useItem(c, "none-1")).msg;
  assert.equal(none.reason, "none-left");
  assert.equal(me.hp, 5);
  // ไม่มียาแล้วคูลดาวน์ไม่ถูกจองค้าง: ได้ยาใหม่ใช้ได้ทันที
  await give(c.playerId, POTION, 1);
  assert.equal((await useItem(c, "after-none")).msg.ok, true);
  await c.sdk.leave();
});

test("คูลดาวน์: ใช้แล้วใช้อีกทันที = cooldown (บอก readyAt) ไม่หักยา · เดินเวลาครบคูลดาวน์แล้วใช้ได้", async () => {
  const { room, c, me } = await enterField("potion-use-cooldown");
  await give(c.playerId, POTION, 3);
  me.hp = 10;
  const first = (await useItem(c, "cd-1")).msg;
  assert.equal(first.ok, true);
  const second = (await useItem(c, "cd-2")).msg;
  assert.equal(second.ok, false);
  assert.equal(second.reason, "cooldown");
  assert.equal(second.readyAt, first.readyAt);
  assert.equal(qtyOf(await bagOf(c.playerId), POTION), 2);
  room.advance(COOLDOWN - 100);
  assert.equal((await useItem(c, "cd-3")).msg.reason, "cooldown");
  room.advance(100);
  assert.equal((await useItem(c, "cd-4")).msg.ok, true);
  assert.equal(qtyOf(await bagOf(c.playerId), POTION), 1);
  await c.sdk.leave();
});

test("ใช้ยาส่งซ้ำ: requestId เดิม 4 ครั้งติดกัน (และส่งอีกหลังพ้นคูลดาวน์) หักยาครั้งเดียว ฟื้นครั้งเดียว ได้ผลเดิม", async () => {
  const { room, c, me } = await enterField("potion-use-dup");
  await give(c.playerId, POTION, 3);
  me.hp = 10;
  const before = c.answers.length;
  for (let i = 0; i < 4; i++) c.sdk.send(C2S.useItem, { requestId: "dup-use", itemTypeId: POTION });
  await until(() => c.answers.length >= before + 4, "คำตอบ 4 ครั้ง");
  const replies = c.answers.slice(before).map((a) => strip(a.msg as UseItemResult));
  for (const r of replies) assert.deepEqual(r, replies[0]);
  assert.equal((replies[0] as unknown as UseItemResult).ok, true);
  assert.equal(me.hp, 10 + HEAL);
  assert.equal(qtyOf(await bagOf(c.playerId), POTION), 2);

  room.advance(COOLDOWN * 2);
  me.hp = 10;
  const again = (await useItem(c, "dup-use")).msg;
  assert.deepEqual(strip(again), replies[0]);
  assert.equal(me.hp, 10, "ไม่ฟื้นซ้ำ");
  assert.equal(qtyOf(await bagOf(c.playerId), POTION), 2, "ไม่หักซ้ำ");
  await c.sdk.leave();
});

test("ใช้ยาคำขอผิดรูป: ไม่มี requestId = rejected bad-request", async () => {
  const { c } = await enterField("potion-use-bad");
  const { type, msg } = await ask<RejectedEvent>(c, C2S.useItem, { itemTypeId: POTION });
  assert.equal(type, S2C.rejected);
  assert.equal((msg as RejectedEvent).reason, "bad-request");
  await c.sdk.leave();
});

// ---------- ปิดเปิดเซิร์ฟเวอร์ ----------

test("ปิดเปิดเซิร์ฟเวอร์: ซื้อในเมือง → ปิดห้องทั้งหมดและไฟล์บันทึก → เปิดใหม่ เงินและยายังอยู่ · ใช้ยาในทุ่งได้ · ซื้อ requestId เดิมไม่หักซ้ำ", async () => {
  const KEY = "potion-restart";
  const town = await enterTown(KEY, { layout: NEAR_BUYER });
  await give(town.c.playerId, COIN, 100);
  const bought = (await buy(town.c, "restart-buy", 4)).msg;
  assert.equal(bought.ok, true);
  await town.c.sdk.leave();

  await colyseus.cleanup();
  await services.save.close();
  services = createDurableServices(file);
  setServices(services);

  const { playerId } = await services.save.loadOrCreatePlayer(KEY, "Buyer");
  let bag = await bagOf(playerId);
  assert.equal(qtyOf(bag, COIN), 100 - 4 * PRICE);
  assert.equal(qtyOf(bag, POTION), 4);

  await services.world.setLastMap(playerId, TOWN_MAP_ID);
  const again = await enterTown(KEY, { layout: NEAR_BUYER });
  assert.deepEqual(strip((await buy(again.c, "restart-buy", 4)).msg), strip(bought));
  await again.c.sdk.leave();
  await services.world.setLastMap(playerId, FIRST_MAP.id);

  const field = await enterField(KEY);
  field.me.hp = 20;
  assert.equal((await useItem(field.c, "restart-use")).msg.ok, true);
  bag = await bagOf(playerId);
  assert.equal(qtyOf(bag, COIN), 100 - 4 * PRICE, "ซื้อซ้ำหลังเปิดใหม่ไม่หักเงิน");
  assert.equal(qtyOf(bag, POTION), 3);
  await field.c.sdk.leave();
});

import { FOREST_ITEMS } from "@upclass/shared/data/field-catalog.ts";
// ร้านยาผ่านห้องจริง + SQLite จริง · เพิ่มโดยหัวหน้า 13 ธันวาคม 2026
// เมือง: C2S.buy ใกล้ร้านสำเร็จ · ไกลร้าน too-far · ส่งซ้ำได้ผลเดิมหักเงินครั้งเดียว · ไม่ใช่ร้าน · ไม่มีบริการ
// ทุ่ง: C2S.useItem ฟื้นไม่เกิน HP สูงสุด · ล้มอยู่ใช้ไม่ได้ · HP เต็มใช้ไม่ได้ · คูลดาวน์ · ส่งซ้ำไม่หักซ้ำไม่ฟื้นซ้ำ · ไม่มียา
// รอบ 2 (14 ธ.ค.): ร้านคือแม่ค้าน้ำยา · C2S.buyCart ทั้งตะกร้า (สำเร็จ ไกล ร้านผิด ส่งซ้ำ) · ราคารับซื้อตามร้าน
//   · คูลดาวน์ร่วมทุกขนาด · ฟื้นไม่เกิน HP สูงสุดทุกขนาด · buyCart ในทุ่ง = not-here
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
  type BrewPotionResult,
  type BuyCartResult,
  type BuyResult,
  type GrowthSnapshot,
  type InteractionEvent,
  type SellResult,
  type InventorySnapshot,
  type ItemStack,
  type RejectedEvent,
  type UseItemResult,
} from "@upclass/shared";
import { CONSUMABLES } from "@upclass/shared/data/consumables.ts";
import { EQUIPMENT_ITEM_IDS } from "@upclass/shared/data/equipment.ts";
import { accessoryOf } from "@upclass/shared/data/accessories.ts";
import { ITEM, MEADOW_LOOT_ITEM_IDS } from "@upclass/shared/data/items.ts";
import { TOWN_01, type MapLayout } from "@upclass/shared/data/maps.ts";
import { NPC_BY_ID } from "@upclass/shared/data/npcs.ts";
import { buyPriceOf, shopStockOf } from "@upclass/shared/data/shop.ts";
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
// (รอบ 2) ร้านยาคือแม่ค้าน้ำยา · ชื่อ BUYER คงไว้ (= ร้านที่ผู้เล่นซื้อยา)
const BUYER = NPC_BY_ID.get("potion-seller")!;
const TRADER = NPC_BY_ID.get("town-buyer")!;
const NEAR_TRADER: MapLayout = { ...TOWN_01, spawn: { x: TRADER.x, y: TRADER.y, clearRadius: 0 } };
const MID = ITEM.hpPotionM;
const BIG = ITEM.hpPotionL;
const PRICE = buyPriceOf(BUYER.id, POTION)!;
const HEAL = CONSUMABLES[POTION]!.heal;
const COOLDOWN = CONSUMABLES[POTION]!.cooldownMs;
const NEAR_BUYER: MapLayout = { ...TOWN_01, spawn: { x: BUYER.x, y: BUYER.y, clearRadius: 0 } };
const FIELD = { slimes: [{ x: 3000, y: 3000 }], spawn: { x: 1000, y: 800 } };

type Msg = { type: string; msg: BrewPotionResult | BuyResult | BuyCartResult | UseItemResult | RejectedEvent | InteractionEvent | SellResult };

interface Client {
  sdk: SdkRoom;
  playerId: string;
  answers: Msg[];
  inventories: InventorySnapshot[];
}

function watch(sdk: SdkRoom, playerId: string): Client {
  const c: Client = { sdk, playerId, answers: [], inventories: [] };
  for (const type of [S2C.brewPotionResult, S2C.buyResult, S2C.buyCartResult, S2C.useItemResult, S2C.rejected, S2C.interaction, S2C.sellResult]) sdk.onMessage(type, (msg: Msg["msg"]) => c.answers.push({ type, msg }));
  sdk.onMessage(S2C.inventory, (m: InventorySnapshot) => c.inventories.push(m));
  for (const type of [S2C.quest, S2C.transfer, S2C.action, S2C.hit, S2C.reward, S2C.pickupResult]) sdk.onMessage(type, () => {});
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

// ---------- (รอบ 2 · 14 ธ.ค.) แม่ค้าน้ำยา: ซื้อทั้งตะกร้า ราคารับซื้อตามร้าน คูลดาวน์ร่วม ----------

const priceOf = (type: string) => buyPriceOf(BUYER.id, type)!;
const buyCart = (c: Client, requestId: string, lines: unknown, npcId: unknown = BUYER.id) =>
  ask<BuyCartResult>(c, C2S.buyCart, { requestId, npcId, lines });
/** (G7.193) เครื่องประดับ Lv. 50 ขึ้นไปของแมพที่ยังไม่มีมอน ยังไม่มีราคา จึงขายไม่ได้ */
const unpriced = (id: string) => id !== "acc-shadow-veil" && id !== "acc-ember-core" && id !== "acc-whitecrown" && id !== "acc-cloudwing" && (accessoryOf(id)?.level ?? 0) >= 50;
const CART = [
  { itemTypeId: POTION, qty: 2 },
  { itemTypeId: MID, qty: 1 },
  { itemTypeId: BIG, qty: 1 },
];
const CART_COST = 2 * priceOf(POTION) + priceOf(MID) + priceOf(BIG);

test("รอบ 2 คุยกับแม่ค้าน้ำยา: เปิดร้าน ขายยา 3 ขนาด (HP 8/18/42 · MP 5/18/42) และหยาดรุ่งอรุณ 100 รับซื้อเฉพาะของที่ขาย · ร้านรับซื้อไม่ขายอะไร รับทุกอย่างที่มีราคา", async () => {
  const seller = await enterTown("potion-r2-open", { layout: NEAR_BUYER });
  const open = (await ask<InteractionEvent>(seller.c, C2S.interact, { requestId: "open-seller", targetId: BUYER.id })).msg as InteractionEvent;
  assert.equal(open.kind, "shop");
  assert.deepEqual(open.shop!.stock, [
    { itemTypeId: POTION, price: 8 },
    { itemTypeId: MID, price: 18 },
    { itemTypeId: BIG, price: 42 },
    { itemTypeId: ITEM.mpPotionS, price: 5 },
    { itemTypeId: ITEM.mpPotionM, price: 18 },
    { itemTypeId: ITEM.mpPotionL, price: 42 },
    { itemTypeId: ITEM.dawnDrop, price: 100 }, // (G7.117) หยาดรุ่งอรุณ
    { itemTypeId: ITEM.skillResetTicket, price: 150_000 },
    { itemTypeId: ITEM.statResetCard, price: 150_000 },
  ]);
  assert.deepEqual(open.shop!.offers.map((o) => o.itemTypeId).sort(), [BIG, MID, POTION, MP_S, MP_M, MP_L, ITEM.dawnDrop, ITEM.skillResetTicket, ITEM.statResetCard].sort());
  await seller.c.sdk.leave();

  const trader = await enterTown("potion-r2-open-trader", { layout: NEAR_TRADER });
  const t = (await ask<InteractionEvent>(trader.c, C2S.interact, { requestId: "open-trader", targetId: TRADER.id })).msg as InteractionEvent;
  assert.deepEqual(t.shop!.stock, []);
  // (อุปกรณ์ ขั้น B 14 ธ.ค.) ร้านรับซื้อรับทุกอย่างที่มีราคา รวมอุปกรณ์ 17 ชิ้น
  assert.deepEqual(new Set(t.shop!.offers.map((o) => o.itemTypeId)), new Set([ITEM.slimeJelly, POTION, MID, BIG, MP_S, MP_M, MP_L, ITEM.dawnDrop, ITEM.skillResetTicket, ITEM.statResetCard, ...EQUIPMENT_ITEM_IDS.filter(id=>!unpriced(id)&&id!==ITEM.shadeDagger&&id!==ITEM.shadeOffhand&&id!==ITEM.noviceShirt&&id!==ITEM.novicePants&&id!==ITEM.starterSword&&id!==ITEM.starterShield), ...MEADOW_LOOT_ITEM_IDS, ...FOREST_ITEMS.filter(i => !unpriced(i.id)).map(i => i.id)])); // (G7.21 แก้ตั้งใจ) + ของดรอปทุ่งใบอ่อน 26 ชิ้น

  await trader.c.sdk.leave();
});

test("รอบ 2 ขายตามร้าน: แม่ค้ารับยา (ครึ่งราคาปัดลง) ไม่รับเยลลี่ · ร้านรับซื้อรับทั้งเยลลี่และยา", async () => {
  const seller = await enterTown("potion-r2-sell", { layout: NEAR_BUYER });
  await give(seller.c.playerId, BIG, 2);
  await give(seller.c.playerId, ITEM.slimeJelly, 3);
  const sold = (await ask<SellResult>(seller.c, C2S.sell, { requestId: "sell-big", npcId: BUYER.id, itemTypeId: BIG, qty: 1 })).msg as SellResult;
  assert.equal(sold.ok, true);
  assert.equal(sold.coinsGained, 21);
  const jelly = (await ask<SellResult>(seller.c, C2S.sell, { requestId: "sell-jelly", npcId: BUYER.id, itemTypeId: ITEM.slimeJelly, qty: 1 })).msg as SellResult;
  assert.equal(jelly.ok, false);
  assert.equal(jelly.reason, "not-sellable");
  await seller.c.sdk.leave();

  const trader = await enterTown("potion-r2-sell", { layout: NEAR_TRADER });
  const big = (await ask<SellResult>(trader.c, C2S.sell, { requestId: "sell-big-2", npcId: TRADER.id, itemTypeId: BIG, qty: 1 })).msg as SellResult;
  assert.equal(big.coinsGained, 21);
  const j = (await ask<SellResult>(trader.c, C2S.sell, { requestId: "sell-jelly-2", npcId: TRADER.id, itemTypeId: ITEM.slimeJelly, qty: 3 })).msg as SellResult;
  assert.equal(j.ok, true);
  const bag = await bagOf(trader.c.playerId);
  assert.equal(qtyOf(bag, BIG), 0);
  assert.equal(qtyOf(bag, ITEM.slimeJelly), 0);
  await trader.c.sdk.leave();
});

test("รอบ 2 ซื้อทั้งตะกร้า 3 ขนาด: หักเงินรวมครั้งเดียว ได้ครบทุกบรรทัด · ส่งซ้ำ 4 ครั้งได้ผลเดิม", async () => {
  const { c } = await enterTown("potion-r2-cart", { layout: NEAR_BUYER });
  await give(c.playerId, COIN, 500);
  const before = c.answers.length;
  for (let i = 0; i < 4; i++) c.sdk.send(C2S.buyCart, { requestId: "cart-1", npcId: BUYER.id, lines: CART });
  await until(() => c.answers.length >= before + 4, "คำตอบ 4 ครั้ง");
  const replies = c.answers.slice(before).map((a) => strip(a.msg as BuyCartResult));
  for (const r of replies) assert.deepEqual(r, replies[0]);
  const first = replies[0] as unknown as BuyCartResult;
  assert.equal(first.ok, true);
  assert.equal(first.coinsSpent, CART_COST);
  assert.deepEqual(first.bought, CART.map((l) => ({ ...l, price: priceOf(l.itemTypeId) })));
  const bag = await bagOf(c.playerId);
  assert.equal(qtyOf(bag, COIN), 500 - CART_COST);
  assert.equal(qtyOf(bag, POTION), 2);
  assert.equal(qtyOf(bag, MID), 1);
  assert.equal(qtyOf(bag, BIG), 1);
  await c.sdk.leave();
});

test("รอบ 2 ตะกร้าไม่ผ่าน: ไกลร้าน too-far · ร้านรับซื้อ not-for-sale · กิลด์ not-shop · เงินไม่พอ · ไม่มีอะไรเปลี่ยน", async () => {
  const far = await enterTown("potion-r2-far");
  await give(far.c.playerId, COIN, 500);
  assert.equal((await buyCart(far.c, "far-cart", CART)).msg.reason, "too-far");
  assert.equal((await buyCart(far.c, "clerk-cart", CART, "guild-clerk")).msg.reason, "not-shop");
  await far.c.sdk.leave();

  const trader = await enterTown("potion-r2-far", { layout: NEAR_TRADER });
  const wrong = (await buyCart(trader.c, "trader-cart", CART, TRADER.id)).msg;
  assert.equal(wrong.reason, "not-for-sale");
  assert.equal(wrong.failedItemTypeId, POTION);
  await trader.c.sdk.leave();

  const poor = await enterTown("potion-r2-far", { layout: NEAR_BUYER });
  // (ยา MP · ลูกทีม ข 14 ธ.ค.) เกิน = จำนวนสินค้าของแม่ค้า + 1 บรรทัด
  const tooMany = Array.from({ length: shopStockOf(BUYER.id).length + 1 }, () => ({ itemTypeId: BIG, qty: 9 }));
  assert.equal((await buyCart(poor.c, "poor-cart", tooMany)).msg.reason, "too-many-lines");
  const r = (await buyCart(poor.c, "poor-cart-dup", [{ itemTypeId: BIG, qty: 1 }, { itemTypeId: BIG, qty: 9 }])).msg;
  assert.equal(r.reason, "duplicate-item");
  assert.equal(r.failedItemTypeId, BIG);
  const p = (await buyCart(poor.c, "poor-cart-2", [{ itemTypeId: BIG, qty: Math.floor(500 / priceOf(BIG)) + 1 }])).msg;
  assert.equal(p.reason, "not-enough-coins");
  assert.equal(p.coinsSpent, 0);
  const bag = await bagOf(poor.c.playerId);
  assert.equal(qtyOf(bag, COIN), 500);
  assert.equal(qtyOf(bag, POTION) + qtyOf(bag, MID) + qtyOf(bag, BIG), 0);
  await poor.c.sdk.leave();
});

test("รอบ 2 ทุ่ง: buyCart = rejected not-here", async () => {
  const { c } = await enterField("potion-r2-field-cart");
  const { type, msg } = await ask<RejectedEvent>(c, C2S.buyCart, { requestId: "field-cart", npcId: BUYER.id, lines: CART });
  assert.equal(type, S2C.rejected);
  assert.equal((msg as RejectedEvent).reason, "not-here");
  await c.sdk.leave();
});

test("รอบ 2 คูลดาวน์ร่วม: ใช้ยาเล็กแล้วยากลาง/ใหญ่ติด cooldown (readyAt เดียวกัน) ไม่หักยา · พ้นแล้วใช้ขนาดอื่นได้", async () => {
  const { room, c, me } = await enterField("potion-r2-shared-cd");
  await give(c.playerId, POTION, 1);
  await give(c.playerId, MID, 1);
  await give(c.playerId, BIG, 1);
  me.hp = 1;
  const first = (await useItem(c, "shared-s")).msg;
  assert.equal(first.ok, true);
  for (const [id, type] of [["shared-m", MID], ["shared-l", BIG]] as const) {
    me.hp = 1;
    const r = (await useItem(c, id, type)).msg;
    assert.equal(r.reason, "cooldown", type);
    assert.equal(r.readyAt, first.readyAt);
  }
  assert.equal(qtyOf(await bagOf(c.playerId), MID), 1);
  assert.equal(qtyOf(await bagOf(c.playerId), BIG), 1);
  room.advance(CONSUMABLES[MID]!.cooldownMs);
  me.hp = 1;
  assert.equal((await useItem(c, "shared-m2", MID)).msg.ok, true);
  me.hp = 1;
  assert.equal((await useItem(c, "shared-l2", BIG)).msg.reason, "cooldown", "ใช้ยากลางแล้วยาใหญ่ติดคูลดาวน์");
  await c.sdk.leave();
});

test("รอบ 2 ฟื้นแต่ละขนาด: เล็ก 40 กลาง 100 ใหญ่ 250 ไม่เกิน HP สูงสุด", async () => {
  const { room, c, me } = await enterField("potion-r2-heal");
  assert.deepEqual([POTION, MID, BIG].map((t) => CONSUMABLES[t]!.heal), [40, 100, 250]);
  for (const type of [POTION, MID, BIG]) await give(c.playerId, type, 2);
  let n = 0;
  for (const type of [POTION, MID, BIG]) {
    const heal = CONSUMABLES[type]!.heal;
    // ขาดมาก (ถ้า HP สูงสุดพอ) ฟื้นเต็มค่า · ขาดน้อยกว่าค่าฟื้น ฟื้นแค่ที่ขาด
    me.hp = Math.max(1, me.maxHp - heal - 5);
    const big = (await useItem(c, `heal-${++n}`, type)).msg;
    assert.equal(big.healed, Math.min(heal, me.maxHp - Math.max(1, me.maxHp - heal - 5)), type);
    room.advance(CONSUMABLES[type]!.cooldownMs);
    me.hp = me.maxHp - 3;
    const small = (await useItem(c, `heal-${++n}`, type)).msg;
    assert.equal(small.healed, 3, type);
    assert.equal(me.hp, me.maxHp);
    room.advance(CONSUMABLES[type]!.cooldownMs);
  }
  await c.sdk.leave();
});

// ---------- (ยา MP · ลูกทีม ข 14 ธ.ค.) ใช้ยา MP ในทุ่ง: เติมมานาของห้อง (ไม่บันทึก) · ตารางใช้ของเดิม ไม่แก้รุ่นไฟล์ ----------

const MP_S = ITEM.mpPotionS;
const MP_M = ITEM.mpPotionM;
const MP_L = ITEM.mpPotionL;
/** มานาในห้องฝั่งเซิร์ฟเวอร์ (แบบเดียวกับ test/rooms/mana-job.test.ts) */
const seatOf = (room: FieldRoom, c: Client) => (room as any).runtimes.get(c.sdk.sessionId) as { growth: { mp: number; maxMp: number }; mpCarry: number };
function setMp(room: FieldRoom, c: Client, mp: number) {
  const rt = seatOf(room, c);
  rt.growth.mp = mp;
  rt.mpCarry = 0;
}

test("(ยา MP) ค่าทดลอง: เล็ก 30 กลาง 80 ใหญ่ 200 MP ไม่ฟื้น HP · คูลดาวน์ 3 วินาทีกลุ่ม mp · แม่ค้าขาย 5/18/42", () => {
  assert.deepEqual(
    [MP_S, MP_M, MP_L].map((t) => [CONSUMABLES[t]!.mp, CONSUMABLES[t]!.heal, CONSUMABLES[t]!.cooldownMs, CONSUMABLES[t]!.cooldownGroup]),
    [[30, 0, 2500, "mp"], [80, 0, 2500, "mp"], [200, 0, 2500, "mp"]],
  );
  assert.deepEqual([MP_S, MP_M, MP_L].map((t) => buyPriceOf(BUYER.id, t)), [5, 18, 42]);
});

test("(ยา MP) ฟื้นมานาไม่เกิน MP สูงสุด ไม่แตะ HP · หัก 1 ขวด · เจ้าของได้ S2C.growth ค่าใหม่", async () => {
  const { room, c, me } = await enterField("mp-potion-use");
  const growths: GrowthSnapshot[] = [];
  c.sdk.onMessage(S2C.growth, (g: GrowthSnapshot) => growths.push(g));
  await give(c.playerId, MP_M, 2);
  await give(c.playerId, MP_L, 1);
  const rt = seatOf(room, c);
  const max = rt.growth.maxMp;
  me.hp = me.maxHp - 30;
  const hp0 = me.hp;
  setMp(room, c, max - 100);
  const r = (await useItem(c, "mp-1", MP_M)).msg;
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.deepEqual([r.mpRestored, r.mpAfter, r.healed, r.hpAfter], [80, max - 20, 0, hp0]);
  assert.ok(r.readyAt > 0);
  assert.equal(rt.growth.mp, max - 20);
  assert.equal(me.hp, hp0, "ยา MP ไม่ฟื้น HP");
  assert.equal(qtyOf(await bagOf(c.playerId), MP_M), 1);
  room.advance(50);
  await until(() => growths.at(-1)?.mp === max - 20, "เครื่องผู้เล่นเห็นมานาใหม่ (S2C.growth)");

  await give(c.playerId, MP_S, 1);
  assert.equal((await useItem(c, "mp-small-block", MP_S)).msg.reason, "cooldown");
  room.advance(CONSUMABLES[MP_S]!.cooldownMs);
  setMp(room, c, max - 31);
  const vial = (await useItem(c, "mp-small", MP_S)).msg;
  assert.deepEqual([vial.ok, vial.mpRestored, vial.mpAfter, vial.healed], [true, 30, max - 1, 0]);
  assert.equal(qtyOf(await bagOf(c.playerId), MP_S), 0);

  // ขาดน้อยกว่าค่าฟื้น: ฟื้นแค่ที่ขาด
  room.advance(CONSUMABLES[MP_L]!.cooldownMs);
  setMp(room, c, max - 7);
  const small = (await useItem(c, "mp-2", MP_L)).msg;
  assert.deepEqual([small.ok, small.mpRestored, small.mpAfter], [true, 7, max]);
  assert.equal(rt.growth.mp, max);
  assert.equal(qtyOf(await bagOf(c.playerId), MP_L), 0);
  await c.sdk.leave();
});

test("(ยา MP) ใช้ไม่ได้: มานาเต็ม (full-mp) · ล้มอยู่ (dead) · ไม่มียา (none-left) · ไม่มีอะไรถูกหัก มานาไม่เปลี่ยน · HP เต็มไม่กันยา MP", async () => {
  const { room, c, me } = await enterField("mp-refuse");
  await give(c.playerId, MP_M, 1);
  const rt = seatOf(room, c);
  setMp(room, c, rt.growth.maxMp);
  const full = (await useItem(c, "mp-full", MP_M)).msg;
  assert.deepEqual([full.ok, full.reason, full.mpRestored, full.readyAt], [false, "full-mp", undefined, 0]);
  me.hp = 0;
  setMp(room, c, 10);
  assert.equal((await useItem(c, "mp-dead", MP_M)).msg.reason, "dead");
  assert.equal(rt.growth.mp, 10);
  assert.equal(qtyOf(await bagOf(c.playerId), MP_M), 1, "ใช้ไม่ได้ไม่หัก");
  me.hp = me.maxHp;
  const ok = (await useItem(c, "mp-ok", MP_M)).msg;
  assert.equal(ok.ok, true, "HP เต็มใช้ยา MP ได้");
  room.advance(CONSUMABLES[MP_M]!.cooldownMs);
  setMp(room, c, 10);
  assert.equal((await useItem(c, "mp-none", MP_M)).msg.reason, "none-left");
  assert.equal(rt.growth.mp, 10);
  await c.sdk.leave();
});

test("(ยา MP) คูลดาวน์แยกกลุ่ม: ใช้ยา HP แล้วใช้ยา MP ได้ทันที · ยา MP กลาง/ใหญ่ใช้ร่วมกัน (readyAt เดียวกัน) · ยา HP ยังติดของตัวเอง · ติดคูลดาวน์ไม่หัก", async () => {
  const { room, c, me } = await enterField("mp-groups");
  await give(c.playerId, POTION, 2);
  await give(c.playerId, MP_M, 1);
  await give(c.playerId, MP_L, 1);
  me.hp = 1;
  setMp(room, c, 5);
  const hp = (await useItem(c, "g-hp", POTION)).msg;
  assert.equal(hp.ok, true);
  const mp = (await useItem(c, "g-mp", MP_M)).msg;
  assert.equal(mp.ok, true, "กลุ่ม mp ไม่ติดคูลดาวน์ของยา HP");
  const big = (await useItem(c, "g-mp-l", MP_L)).msg;
  assert.deepEqual([big.reason, big.readyAt], ["cooldown", mp.readyAt]);
  me.hp = 1;
  const hp2 = (await useItem(c, "g-hp-2", POTION)).msg;
  assert.deepEqual([hp2.reason, hp2.readyAt], ["cooldown", hp.readyAt]);
  assert.equal(qtyOf(await bagOf(c.playerId), MP_L), 1);
  assert.equal(qtyOf(await bagOf(c.playerId), POTION), 1);
  room.advance(CONSUMABLES[MP_L]!.cooldownMs);
  setMp(room, c, 5);
  assert.equal((await useItem(c, "g-mp-l2", MP_L)).msg.ok, true, "พ้นคูลดาวน์แล้วใช้ยาใหญ่ได้");
  await c.sdk.leave();
});

test("(ยา MP) ส่งซ้ำ: requestId เดิม 4 ครั้งติดกัน หักยาครั้งเดียว ฟื้นมานาครั้งเดียว ผลเดิม · ส่งอีกหลังพ้นคูลดาวน์ และในห้องใหม่ (อ่านจากไฟล์บันทึก) ก็ผลเดิม", async () => {
  const { room, c } = await enterField("mp-potion-dup");
  await give(c.playerId, MP_M, 3);
  const rt = seatOf(room, c);
  setMp(room, c, 10);
  const before = c.answers.length;
  for (let i = 0; i < 4; i++) c.sdk.send(C2S.useItem, { requestId: "mp-dup-1", itemTypeId: MP_M });
  await until(() => c.answers.length >= before + 4, "คำตอบ 4 ครั้ง");
  const replies = c.answers.slice(before).map((a) => strip(a.msg as UseItemResult));
  for (const r of replies) assert.deepEqual(r, replies[0]);
  const first = replies[0] as unknown as UseItemResult;
  assert.deepEqual([first.ok, first.mpRestored, first.mpAfter], [true, 80, 90]);
  assert.equal(rt.growth.mp, 90, "ฟื้นครั้งเดียว");
  assert.equal(qtyOf(await bagOf(c.playerId), MP_M), 2, "หักครั้งเดียว");

  room.advance(CONSUMABLES[MP_M]!.cooldownMs * 2);
  setMp(room, c, 10);
  assert.deepEqual(strip((await useItem(c, "mp-dup-1", MP_M)).msg), replies[0]);
  assert.equal(rt.growth.mp, 10, "ไม่ฟื้นซ้ำ");
  await c.sdk.leave();

  // ห้องใหม่ (ความจำในห้องไม่มีแล้ว): ตอบจากตาราง item_use_requests · MP ที่ฟื้นเท่าเดิม ไม่หักซ้ำ ไม่ฟื้นซ้ำ
  const next = await enterField("mp-potion-dup");
  setMp(next.room, next.c, 10);
  const stored = (await useItem(next.c, "mp-dup-1", MP_M)).msg;
  assert.deepEqual([stored.ok, stored.itemTypeId, stored.mpRestored, stored.mpAfter, stored.readyAt, stored.healed], [true, MP_M, 80, 90, first.readyAt, 0]);
  assert.equal(seatOf(next.room, next.c).growth.mp, 10, "ไม่ฟื้นซ้ำในห้องใหม่");
  assert.equal(qtyOf(await bagOf(next.c.playerId), MP_M), 2, "ไม่หักซ้ำ");
  await next.c.sdk.leave();
});

test("ปรุงยาได้เฉพาะใกล้พริม · ไม่รับสูตรจากไคลเอนต์ · ส่งซ้ำไม่หักซ้ำ", async () => {
  const brew = (c: Client, requestId: string, npcId = BUYER.id) =>
    ask<BrewPotionResult>(c, C2S.brewPotion, { requestId, npcId, itemTypeId: MID, qty: 2, ingredients: [] });
  const far = await enterTown("brew-far");
  assert.equal((await brew(far.c, "far")).msg.reason, "too-far");
  await far.c.sdk.leave();
  const { c } = await enterTown("brew-near", { layout: NEAR_BUYER });
  assert.equal((await brew(c, "wrong", TRADER.id)).msg.reason, "not-shop");
  assert.equal((await brew(c, "empty")).msg.reason, "not-enough");
  await give(c.playerId, ITEM.hibiscus, 11);
  await give(c.playerId, ITEM.slimeJelly, 6);
  const reply = await brew(c, "brew-2");
  assert.equal(reply.type, S2C.brewPotionResult);
  assert.equal(reply.msg.ok, true);
  assert.equal(reply.msg.qty, 2);
  const bag = reply.msg.inventory.stacks;
  assert.equal(qtyOf(bag, ITEM.hibiscus), 1);
  assert.equal(qtyOf(bag, ITEM.slimeJelly), 0);
  assert.equal(qtyOf(bag, MID), 2);
  assert.deepEqual(await brew(c, "brew-2"), reply);
  await c.sdk.leave();
});

test("ปรุงยาในทุ่งไม่ได้", async () => {
  const { c } = await enterField("brew-field");
  const reply = await ask<RejectedEvent>(c, C2S.brewPotion, { requestId: "brew-field", npcId: BUYER.id, itemTypeId: MID, qty: 1 });
  assert.equal(reply.type, S2C.rejected);
  assert.equal(reply.msg.reason, "not-here");
  await c.sdk.leave();
});

import { TOWER_RECIPES } from "@upclass/shared/data/tower.generated.ts";
import { WEST_OPEN } from "@upclass/shared/data/west-access.ts";

test("G6.55 tower crafting uses server prices, atomic inputs and unique common equipment",{skip:!WEST_OPEN},async()=>{
 const {c}=await enterTown("tower-craft-near",{layout:NEAR_BUYER});
 const craft=(itemTypeId:string,requestId:string,qty=1)=>ask<BrewPotionResult>(c,C2S.brewPotion,
   {npcId:BUYER.id,requestId,itemTypeId,qty,fee:0,ingredients:[],grade:"rare"});
 try{
   assert.equal((await craft("wt-diadem","locked")).msg.reason,"unknown-recipe");
   assert.equal((await craft("wt-coat","multi",2)).msg.reason,"bad-qty");
   assert.equal((await craft("wt-coat","empty")).msg.reason,"not-enough");
   for(const r of TOWER_RECIPES){
     const [first,last]=r.ingredients;
     await give(c.playerId,COIN,r.fee);
     await give(c.playerId,first.id,first.qty);
     const prior=await bagOf(c.playerId);
     assert.equal((await craft(r.output,"missing-"+r.output)).msg.reason,"not-enough");
     assert.deepEqual(await bagOf(c.playerId),prior);
     await give(c.playerId,last.id,last.qty);
     const reply=await craft(r.output,"ok-"+r.output);
     assert.ok(reply.msg.ok);
     const bag=reply.msg.inventory.stacks;
     assert.equal(qtyOf(bag,COIN),qtyOf(prior,COIN)-r.fee);
     assert.equal(qtyOf(bag,first.id),0);
     assert.equal(qtyOf(bag,last.id),0);
     const item=bag.find(i=>i.itemTypeId===r.output)!;
     assert.equal(item.quality?.grade,"common");
     assert.ok(item.quality?.instanceId);
     assert.deepEqual(item.quality?.options,[]);
     assert.deepEqual(await craft(r.output,"ok-"+r.output),reply);
     assert.equal(qtyOf(await bagOf(c.playerId),r.output),1);
   }
 }finally{await c.sdk.leave()}
});

import { CAMP_RECIPES } from "@upclass/shared/data/camp.generated.ts";
import { CAMP_OPEN } from "@upclass/shared/data/west-access.ts";

test("G6.59 camp crafting uses server prices, atomic inputs and unique common equipment",{skip:!CAMP_OPEN},async()=>{
 const {c}=await enterTown("camp-craft-near",{layout:NEAR_BUYER});
 const craft=(itemTypeId:string,requestId:string,qty=1)=>ask<BrewPotionResult>(c,C2S.brewPotion,
   {npcId:BUYER.id,requestId,itemTypeId,qty,fee:0,ingredients:[],grade:"rare"});
 try{
   assert.equal((await craft("cc-diadem","locked")).msg.reason,"unknown-recipe");
   assert.equal((await craft("cc-coat","multi",2)).msg.reason,"bad-qty");
   assert.equal((await craft("cc-coat","empty")).msg.reason,"not-enough");
   for(const r of CAMP_RECIPES){
     const [first,...rest]=r.ingredients;
     await give(c.playerId,COIN,r.fee);
     await give(c.playerId,first.id,first.qty);
     const prior=await bagOf(c.playerId);
     assert.equal((await craft(r.output,"missing-"+r.output)).msg.reason,"not-enough");
     assert.deepEqual(await bagOf(c.playerId),prior);
     for(const part of rest)await give(c.playerId,part.id,part.qty);
     const reply=await craft(r.output,"ok-"+r.output);
     assert.ok(reply.msg.ok);
     const bag=reply.msg.inventory.stacks;
     assert.equal(qtyOf(bag,COIN),qtyOf(prior,COIN)-r.fee);
     assert.equal(qtyOf(bag,first.id),0);
     for(const part of rest)assert.equal(qtyOf(bag,part.id),0);
     const item=bag.find(i=>i.itemTypeId===r.output)!;
     assert.equal(item.quality?.grade,"common");
     assert.ok(item.quality?.instanceId);
     assert.deepEqual(item.quality?.options,[]);
     assert.deepEqual(await craft(r.output,"ok-"+r.output),reply);
     assert.equal(qtyOf(await bagOf(c.playerId),r.output),1);
   }
 }finally{await c.sdk.leave()}
});

test("G7.155 Prim sells both reset cards for 150,000 coins each, exactly once per cart request", async () => {
  const { c } = await enterTown("reset-card-shop", { layout: NEAR_BUYER });
  await give(c.playerId, COIN, 300_000);
  const lines = [{ itemTypeId: ITEM.statResetCard, qty: 1 }, { itemTypeId: ITEM.skillResetTicket, qty: 1 }];
  const paid = (await buyCart(c, "two-reset-cards", lines)).msg;
  assert.equal(paid.ok, true, JSON.stringify(paid));
  assert.equal(paid.coinsSpent, 300_000);
  const repeated = (await buyCart(c, "two-reset-cards", lines)).msg;
  assert.equal(repeated.ok, true);
  const bag = await bagOf(c.playerId);
  assert.deepEqual([qtyOf(bag, ITEM.statResetCard), qtyOf(bag, ITEM.skillResetTicket), qtyOf(bag, COIN)], [1, 1, 0]);
  assert.equal((await buyCart(c, "cannot-afford", lines)).msg.ok, false);
});

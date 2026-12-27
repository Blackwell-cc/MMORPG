// ร้าน D2 ผ่านห้องเมืองจริง (ผัง v69) + SQLite จริง · เจ้าของไฟล์: ลูกทีม ข (เพิ่ม 13 ธันวาคม 2026 รอบ 10)
// เปิดร้าน (stock ว่าง + รายการซื้อคืน) · ล็อก · ตะกร้าขาย · ซื้อคืน · ส่งซ้ำ/หลุดแล้วต่อใหม่/เข้าใหม่ไกลร้าน/ปิดเปิด
// ถือตั๋วย้ายแมพ · บริการไม่มีร้าน · ทุกคำตอบมีกระเป๋าทั้งใบ (เครื่องผู้เล่นแทนที่ ไม่บวกเงินเอง)
import { test, after, before } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join as joinPath } from "node:path";
import { DatabaseSync } from "node:sqlite";
import type { ColyseusTestServer } from "@colyseus/testing";
import type { Room as SdkRoom } from "@colyseus/sdk";
import {
  C2S,
  FIRST_MAP,
  REJECT_TRANSFERRING,
  S2C,
  type BuybackResult,
  type InteractionEvent,
  type InventorySnapshot,
  type ItemStack,
  type LockResult,
  type QuestEvent,
  type RejectedEvent,
  type SellCartResult,
  type TransferEvent,
} from "@upclass/shared";
import { ITEM, ITEM_TYPES } from "@upclass/shared/data/items.ts";
import { TOWN_01, type MapLayout } from "@upclass/shared/data/maps.ts";
import { NPC_BY_ID } from "@upclass/shared/data/npcs.ts";
import { EQUIPMENT_ITEM_IDS } from "@upclass/shared/data/equipment.ts";
import { BUYBACK_RULES, SELL_CART_MAX_LINES, SELL_PRICES, sellOffersAt, sellPriceAt, shopStockOf } from "@upclass/shared/data/shop.ts";
import { ROOM_TOWN, TOWN_MAP_ID } from "@upclass/shared/data/world.ts";
import { createServer } from "../../src/app.ts";
import { createDurableServices, type DurableServices } from "../../src/persistence/index.ts";
import { WALLET_STACK_ID } from "../../src/persistence/sqlite-backend.ts";
import { setServices } from "../../src/services.ts";
import { configureTownRoom, resetTownRoomConfig, type TownRoomOverrides } from "../../src/town/config.ts";
import type { TownRoom } from "../../src/town/TownRoom.ts";
import { resetPresence } from "../../src/world/presence.ts";
import { resetTransferDesk } from "../../src/world/transfer-desk.ts";
import type { ManualClock } from "../../src/rooms/config.ts";
import { bootFreePort } from "../rooms/boot-free-port.ts";

const dir = mkdtempSync(joinPath(tmpdir(), "upclass-d2-"));
const file = joinPath(dir, "save.sqlite");
let colyseus: ColyseusTestServer;
let services: DurableServices;

before(async () => {
  resetTransferDesk();
  resetPresence();
  services = createDurableServices(file);
  colyseus = await bootFreePort(createServer(services));
});
after(async () => {
  resetTownRoomConfig();
  resetTransferDesk();
  await colyseus.shutdown();
  await services.save.close();
  rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
});

const JELLY = ITEM.slimeJelly;
const COIN = ITEM.coin;
const PRICE = SELL_PRICES[JELLY]!;
const BUYER = NPC_BY_ID.get("town-buyer")!;
const NEAR_BUYER: MapLayout = { ...TOWN_01, spawn: { x: BUYER.x, y: BUYER.y, clearRadius: 0 } };
const GATE = TOWN_01.links!.find((l) => l.id === "meadow-gate")!;
const AT_GATE: MapLayout = {
  ...TOWN_01,
  links: TOWN_01.links!.map((l) => (l.id === "meadow-gate" ? { ...l, to: FIRST_MAP.id } : l)),
  spawn: { ...GATE.arrive, clearRadius: 0 },
};

type Answer = { type: string; msg: LockResult | SellCartResult | BuybackResult | RejectedEvent };

interface Shopper {
  sdk: SdkRoom;
  sessionId: string;
  playerId: string;
  /** คำตอบของ lockItem / sellCart / buyback / rejected ตามลำดับที่ได้รับ */
  answers: Answer[];
  interactions: InteractionEvent[];
  inventories: InventorySnapshot[];
  quests: QuestEvent[];
  transfers: TransferEvent[];
}

async function makeTown(overrides: TownRoomOverrides = {}): Promise<{ room: TownRoom; clock: ManualClock }> {
  const clock: ManualClock = { t: 3_000_000 };
  configureTownRoom({ manualClock: clock, random: () => 0.5, playerSpawnJitter: 0, ...overrides });
  const room = (await colyseus.createRoom(ROOM_TOWN, {})) as unknown as TownRoom;
  return { room, clock };
}

function watch(sdk: SdkRoom, playerId: string): Shopper {
  const p: Shopper = { sdk, sessionId: sdk.sessionId, playerId, answers: [], interactions: [], inventories: [], quests: [], transfers: [] };
  for (const type of [S2C.lockResult, S2C.sellCartResult, S2C.buybackResult, S2C.rejected]) {
    sdk.onMessage(type, (msg: Answer["msg"]) => p.answers.push({ type, msg }));
  }
  sdk.onMessage(S2C.interaction, (m: InteractionEvent) => p.interactions.push(m));
  sdk.onMessage(S2C.inventory, (m: InventorySnapshot) => p.inventories.push(m));
  sdk.onMessage(S2C.quest, (m: QuestEvent) => p.quests.push(m));
  sdk.onMessage(S2C.transfer, (m: TransferEvent) => p.transfers.push(m));
  return p;
}

async function enter(room: TownRoom, playerKey: string): Promise<Shopper> {
  const { playerId } = await services.save.loadOrCreatePlayer(playerKey, "Shopper");
  await services.world.setLastMap(playerId, TOWN_MAP_ID);
  const sdk = (await colyseus.sdk.joinById(room.roomId, { playerKey, name: "Shopper" })) as SdkRoom;
  const p = watch(sdk, playerId);
  await (sdk as any).waitForInitialState();
  await until(() => p.quests.length > 0 && p.inventories.length > 0, "ได้ภารกิจและกระเป๋าตอนเข้า");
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

/** ส่งคำขอแล้วรอคำตอบถัดไป */
async function ask<T extends Answer["msg"]>(p: Shopper, type: string, msg: unknown): Promise<{ type: string; msg: T }> {
  const before = p.answers.length;
  p.sdk.send(type, msg);
  await until(() => p.answers.length > before, `คำตอบของ ${type}`);
  return p.answers[before] as { type: string; msg: T };
}
const lockItem = (p: Shopper, requestId: string, stackId: unknown, locked: unknown) => ask<LockResult>(p, C2S.lockItem, { requestId, stackId, locked });
const sellCart = (p: Shopper, requestId: string, lines: unknown, npcId: unknown = BUYER.id) =>
  ask<SellCartResult>(p, C2S.sellCart, { requestId, npcId, lines });
const buyback = (p: Shopper, requestId: string, lines: unknown, npcId: unknown = BUYER.id) =>
  ask<BuybackResult>(p, C2S.buyback, { requestId, npcId, lines });

let seq = 0;
async function give(playerId: string, itemTypeId: string, qty: number): Promise<string> {
  const cap = ITEM_TYPES[itemTypeId]!.maxStack;
  let stackId = "";
  while (qty > 0) {
    const n = Math.min(qty, cap);
    const [drop] = services.loot.spawnDrops({ monsterId: "m", x: 0, y: 0, topDamagePlayerId: playerId, now: 0, drops: [{ itemTypeId, qty: n }] });
    const got = await services.loot.pickup({ requestId: `d2-room-give-${++seq}`, playerId, playerX: 0, playerY: 0, dropId: drop!.dropId, now: 1 });
    assert.equal(got.ok, true);
    stackId = got.stack?.stackId ?? stackId;
    qty -= n;
  }
  return stackId;
}

const bagOf = (playerId: string) => services.save.getInventory(playerId);
const coinsOf = (bag: ItemStack[]) => bag.filter((st) => st.itemTypeId === COIN).reduce((sum, st) => sum + st.qty, 0);
const qtyOf = (bag: ItemStack[], type: string) => bag.filter((st) => st.itemTypeId === type).reduce((sum, st) => sum + st.qty, 0);
const strip = <T extends object>(m: T) => ({ ...m, inventory: undefined, buyback: undefined });

test("เปิดร้าน: stock ว่างเสมอ (ยังไม่มีระบบซื้อ) · รายการซื้อคืนของผู้เล่นตามการขายล่าสุด ราคาและเวลาจากเซิร์ฟเวอร์", async () => {
  const { room } = await makeTown({ layout: NEAR_BUYER });
  const p = await enter(room, "shop-d2-open");
  const a = await give(p.playerId, JELLY, 10);
  const sold = (await sellCart(p, "open-sell", [{ stackId: a, qty: 4 }])).msg;
  assert.equal(sold.ok, true);
  const t0 = Date.now();
  p.sdk.send(C2S.interact, { requestId: "open-shop", targetId: BUYER.id });
  await until(() => p.interactions.length === 1, "เปิดร้าน");
  const shop = p.interactions[0]!.shop!;
  assert.deepEqual(shop.stock, shopStockOf(BUYER.id)); // (ร้านยา 13 ธ.ค.) ยา HP
  assert.equal(shop.buyback!.length, 1);
  const [entry] = shop.buyback!;
  assert.deepEqual([entry!.itemTypeId, entry!.qty, entry!.price], [JELLY, 4, PRICE]);
  assert.equal(entry!.expiresAt - entry!.soldAt, BUYBACK_RULES.windowMs);
  assert.ok(entry!.soldAt <= t0 && t0 - entry!.soldAt < 60_000, "เวลาขายเป็นนาฬิกาเซิร์ฟเวอร์");
  assert.deepEqual(shop.buyback, sold.buyback, "รายการเดียวกับที่ตอบตอนขาย");
  await p.sdk.leave();
});

test("ล็อกผ่านห้อง: lockResult + inventory ตาม · ไกลร้านก็ล็อกได้ · ไม่มีกอง/เงิน/รูปผิด · ตะกร้าที่มีกองล็อกไม่ขายเลย", async () => {
  const { room } = await makeTown();
  const p = await enter(room, "shop-d2-lock");
  const a = await give(p.playerId, JELLY, 10);
  await give(p.playerId, COIN, 3);
  const invBefore = p.inventories.length;
  const r = (await lockItem(p, "lock-1", a, true)).msg;
  assert.deepEqual(strip(r), { requestId: "lock-1", ok: true, stackId: a, locked: true, inventory: undefined, buyback: undefined });
  assert.deepEqual(r.inventory.stacks.find((st) => st.stackId === a), { stackId: a, itemTypeId: JELLY, qty: 10, locked: true });
  await until(() => p.inventories.length === invBefore + 1, "ได้ inventory หลังล็อก");
  assert.deepEqual(p.inventories.at(-1), r.inventory);

  const bad = async (requestId: string, stackId: unknown, locked: unknown, reason: string) => {
    const m = (await lockItem(p, requestId, stackId, locked)).msg as LockResult;
    assert.equal(m.ok, false, requestId);
    assert.equal(m.reason, reason, requestId);
  };
  await bad("lock-none", "nope", true, "not-found");
  await bad("lock-wallet", WALLET_STACK_ID, true, "not-lockable");
  await bad("lock-shape", a, "yes", "bad-request");
  await bad("lock-shape-2", undefined, true, "bad-request");
  assert.deepEqual((await ask(p, C2S.lockItem, { stackId: a, locked: false })).msg, { reason: "bad-request" }, "ไม่มี requestId");
  await p.sdk.leave();

  // ตะกร้าที่มีกองล็อก: ไม่ขายเลยแม้บรรทัดอื่นถูก
  const near = (await makeTown({ layout: NEAR_BUYER })).room;
  const q = await enter(near, "shop-d2-lock");
  const b = await give(q.playerId, JELLY, 95); // ไม่รวมเข้ากองที่ล็อก เปิดกองใหม่
  const before = await bagOf(q.playerId);
  const c = (await sellCart(q, "cart-locked", [{ stackId: b, qty: 5 }, { stackId: a, qty: 1 }])).msg;
  assert.deepEqual(strip(c), {
    requestId: "cart-locked", ok: false, reason: "locked", failedStackId: a, sold: [], coinsGained: 0, inventory: undefined, buyback: undefined,
  });
  assert.deepEqual(c.inventory.stacks, before);
  assert.deepEqual(await bagOf(q.playerId), before);
  await q.sdk.leave();
});

test("ตะกร้าผ่านห้อง: สำเร็จตอบบรรทัดที่ขาย + กระเป๋าทั้งใบ (เงินรวมแล้ว) + รายการซื้อคืน + inventory ตาม · ผิดบรรทัดเดียวไม่ขายเลย · ไกล/ไม่ใช่ร้าน", async () => {
  let { room } = await makeTown({ layout: NEAR_BUYER });
  let p = await enter(room, "shop-d2-cart");
  const big = await give(p.playerId, JELLY, 99);
  const small = await give(p.playerId, JELLY, 20);
  await give(p.playerId, COIN, 7);
  const invBefore = p.inventories.length;
  const r = (await sellCart(p, "cart-ok", [{ stackId: big, qty: 9 }, { stackId: small, qty: 20 }])).msg;
  assert.equal(r.ok, true);
  assert.deepEqual(r.sold, [
    { stackId: big, itemTypeId: JELLY, qty: 9, price: PRICE },
    { stackId: small, itemTypeId: JELLY, qty: 20, price: PRICE },
  ]);
  assert.equal(r.coinsGained, 29 * PRICE);
  assert.deepEqual(r.inventory.stacks, [
    { stackId: WALLET_STACK_ID, itemTypeId: COIN, qty: 7 + 29 * PRICE },
    { stackId: big, itemTypeId: JELLY, qty: 90 },
  ], "เงินในกระเป๋ารวม coinsGained แล้ว เครื่องผู้เล่นห้ามบวกซ้ำ");
  assert.equal(r.buyback.length, 2);
  await until(() => p.inventories.length === invBefore + 1, "ได้ inventory ใหม่");
  assert.deepEqual(p.inventories.at(-1), r.inventory);

  const before = await bagOf(p.playerId);
  const reject = async (requestId: string, lines: unknown, reason: string, failedStackId?: string, npcId?: unknown) => {
    const m = (await sellCart(p, requestId, lines, npcId)).msg;
    const expected: Record<string, unknown> = { requestId, ok: false, reason, sold: [], coinsGained: 0, inventory: undefined, buyback: undefined };
    if (failedStackId !== undefined) expected.failedStackId = failedStackId;
    assert.deepEqual(strip(m), expected, requestId);
  };
  await reject("c-not-enough", [{ stackId: big, qty: 1 }, { stackId: big + "x", qty: 1 }], "stack-not-found", big + "x");
  await reject("c-too-much", [{ stackId: big, qty: 91 }], "not-enough", big);
  await reject("c-dup", [{ stackId: big, qty: 1 }, { stackId: big, qty: 1 }], "duplicate-stack", big);
  await reject("c-empty", [], "empty-cart");
  await reject("c-shape", "all", "bad-cart");
  await reject("c-qty", [{ stackId: big, qty: -1 }], "bad-qty", big);
  await reject("c-wallet", [{ stackId: WALLET_STACK_ID, qty: 1 }], "stack-not-found", WALLET_STACK_ID);
  await reject("c-clerk", [{ stackId: big, qty: 1 }], "not-shop", undefined, "guild-clerk");
  await reject("c-nobody", [{ stackId: big, qty: 1 }], "not-shop", undefined, 42);
  assert.deepEqual((await ask(p, C2S.sellCart, { npcId: BUYER.id, lines: [] })).msg, { reason: "bad-request" });
  assert.deepEqual(await bagOf(p.playerId), before, "ไม่มีอะไรเปลี่ยน");
  await p.sdk.leave();

  ({ room } = await makeTown());
  p = await enter(room, "shop-d2-cart");
  await reject("c-far", [{ stackId: big, qty: 1 }], "too-far");
  assert.deepEqual(await bagOf(p.playerId), before);
  await p.sdk.leave();
});

test("(G8.43) ขายอุปกรณ์ 60 ชิ้นทีละ 50 ผ่านเน็ตจริง: ข้อความเต็มเพดานไม่เกินขนาดที่รับ ของหมดครบ เงินครบ ส่งซ้ำไม่จ่ายซ้ำ", async () => {
  const { room } = await makeTown({ layout: NEAR_BUYER });
  const p = await enter(room, "shop-d2-big-cart");
  const gear = EQUIPMENT_ITEM_IDS.find((id) => (sellPriceAt(BUYER.id, id) ?? 0) > 0)!;
  const price = sellPriceAt(BUYER.id, gear)!;
  for (let i = 0; i < 60; i++) await give(p.playerId, gear, 1);
  const stacks = (await bagOf(p.playerId)).filter((s) => s.itemTypeId === gear).map((s) => ({ stackId: s.stackId, qty: 1 }));
  assert.equal(stacks.length, 60, "ของในกระเป๋าเกินเพดานตะกร้า 1 ครั้งได้จริง");
  for (let i = 0; i < stacks.length; i += SELL_CART_MAX_LINES) {
    const part = stacks.slice(i, i + SELL_CART_MAX_LINES);
    const r = (await sellCart(p, `0123456789ab-big${i}`, part)).msg;
    assert.equal(r.ok, true, r.reason);
    assert.equal(r.sold.length, part.length);
  }
  const again = (await sellCart(p, "0123456789ab-big0", stacks.slice(0, SELL_CART_MAX_LINES))).msg;
  assert.equal(again.ok, true);
  const bag = await bagOf(p.playerId);
  assert.equal(qtyOf(bag, gear), 0);
  assert.equal(coinsOf(bag), 60 * price);
  await p.sdk.leave();
});

test("ตะกร้าส่งซ้ำ: พร้อมกัน 4 ครั้ง · หลุดระหว่างรอแล้วต่อใหม่ส่งซ้ำ · เข้าใหม่ไกลร้านส่งซ้ำ → ขายครั้งเดียว ผลเดิม", async () => {
  let { room } = await makeTown({ layout: NEAR_BUYER });
  let p = await enter(room, "shop-d2-dup");
  const a = await give(p.playerId, JELLY, 30);
  const lines = [{ stackId: a, qty: 6 }];
  for (let i = 0; i < 4; i++) p.sdk.send(C2S.sellCart, { requestId: "dup", npcId: BUYER.id, lines });
  await until(() => p.answers.length === 4, "ตอบครบ 4 ครั้ง");
  const first = p.answers[0]!.msg as SellCartResult;
  assert.equal(first.ok, true);
  for (const x of p.answers) assert.deepEqual(x.msg, first);
  let bag = await bagOf(p.playerId);
  assert.deepEqual([coinsOf(bag), qtyOf(bag, JELLY)], [6 * PRICE, 24]);

  // ส่งตะกร้าใหม่แล้วหลุดทันที (ไม่ได้คำตอบ) · ต่อใหม่ด้วยรหัสเดิมแล้วส่งซ้ำ
  const token = p.sdk.reconnectionToken;
  const handled = (room as any).waitForMessage(C2S.sellCart);
  p.sdk.send(C2S.sellCart, { requestId: "lost-reply", npcId: BUYER.id, lines: [{ stackId: a, qty: 4 }] });
  (p.sdk as any).reconnection.enabled = false;
  await p.sdk.leave(false);
  await handled;
  await untilAsync(async () => qtyOf(await bagOf(p.playerId), JELLY) === 20, "เซิร์ฟเวอร์ขายให้แม้ตอบกลับไม่ถึง");
  const back = watch(await colyseus.sdk.reconnect(token), p.playerId);
  await until(() => back.inventories.length >= 1, "ต่อใหม่แล้วได้กระเป๋า");
  const replay = (await sellCart(back, "lost-reply", [{ stackId: a, qty: 4 }])).msg;
  assert.equal(replay.ok, true);
  assert.equal(replay.coinsGained, 4 * PRICE);
  bag = await bagOf(p.playerId);
  assert.deepEqual([coinsOf(bag), qtyOf(bag, JELLY)], [10 * PRICE, 20], "ขายครั้งเดียว");
  await back.sdk.leave();

  // เข้าใหม่ที่จุดเกิด (ไกลร้าน): คำขอที่ขายแล้วได้ผลเดิมจากที่บันทึก ไม่ใช่ too-far
  ({ room } = await makeTown());
  p = await enter(room, "shop-d2-dup");
  const again = (await sellCart(p, "dup", lines)).msg;
  assert.deepEqual(strip(again), strip(first));
  bag = await bagOf(p.playerId);
  assert.deepEqual([coinsOf(bag), qtyOf(bag, JELLY)], [10 * PRICE, 20]);
  await p.sdk.leave();
});

test("ซื้อคืนผ่านห้อง: ได้ของคืน เงินหักตามราคาขาย · ยอดไม่พอ · หมดรายการ · ไกลร้าน · ส่งซ้ำได้ผลเดิม · ปิดเปิดเซิร์ฟเวอร์รายการยังอยู่", async () => {
  const key = "shop-d2-buyback";
  let { room } = await makeTown({ layout: NEAR_BUYER });
  let p = await enter(room, key);
  const a = await give(p.playerId, JELLY, 20);
  const sold = (await sellCart(p, "bb-sell", [{ stackId: a, qty: 20 }])).msg;
  const [entry] = sold.buyback;
  const invBefore = p.inventories.length;
  const r = (await buyback(p, "bb-1", [{ entryId: entry!.entryId, qty: 5 }])).msg;
  assert.deepEqual(strip(r), {
    requestId: "bb-1", ok: true, bought: [{ entryId: entry!.entryId, itemTypeId: JELLY, qty: 5, price: PRICE }], coinsSpent: 5 * PRICE,
    inventory: undefined, buyback: undefined,
  });
  assert.deepEqual([coinsOf(r.inventory.stacks), qtyOf(r.inventory.stacks, JELLY)], [15 * PRICE, 5]);
  assert.deepEqual(r.buyback.map((e) => [e.entryId, e.qty]), [[entry!.entryId, 15]]);
  await until(() => p.inventories.length === invBefore + 1, "ได้ inventory ใหม่");
  assert.deepEqual(p.inventories.at(-1), r.inventory);
  assert.deepEqual((await buyback(p, "bb-1", [{ entryId: entry!.entryId, qty: 5 }])).msg, r, "ส่งซ้ำได้ผลเดิม");

  // ยอดไม่พอ: ตั้งเงินเหลือ 3 (ในเกมได้เงินเท่าราคาซื้อคืนเสมอ จึงต้องแก้ในไฟล์ทดสอบ)
  const raw = new DatabaseSync(file);
  raw.prepare("UPDATE players SET coins = 3 WHERE player_id = ?").run(p.playerId);
  raw.close();
  const before = await bagOf(p.playerId);
  const poor = (await buyback(p, "bb-poor", [{ entryId: entry!.entryId, qty: 2 }])).msg;
  assert.deepEqual([poor.ok, poor.reason, poor.coinsSpent, poor.bought], [false, "not-enough-coins", 0, []]);
  assert.deepEqual(poor.inventory.stacks, before);
  const gone = (await buyback(p, "bb-gone", [{ entryId: "nope", qty: 1 }])).msg;
  assert.deepEqual([gone.reason, gone.failedEntryId], ["entry-not-found", "nope"]);
  assert.equal((await buyback(p, "bb-ok-small", [{ entryId: entry!.entryId, qty: 1 }])).msg.coinsSpent, PRICE, "พอสำหรับ 1 ชิ้น");
  await p.sdk.leave();

  ({ room } = await makeTown());
  p = await enter(room, key);
  const far = (await buyback(p, "bb-far", [{ entryId: entry!.entryId, qty: 1 }])).msg;
  assert.equal(far.reason, "too-far");
  await p.sdk.leave();

  // ปิดเปิดเซิร์ฟเวอร์ แล้วเข้าที่จุดเกิด (ไกลร้าน): รายการซื้อคืนยังอยู่ · คำขอที่ซื้อสำเร็จแล้วได้ผลเดิมจากที่บันทึก (ไม่ใช่ too-far) ไม่หักเงินซ้ำ
  const coinsBefore = coinsOf(await bagOf(p.playerId));
  await colyseus.cleanup();
  await services.save.close();
  services = createDurableServices(file);
  setServices(services);
  ({ room } = await makeTown());
  p = await enter(room, key);
  assert.deepEqual((await services.shop.listBuyback(p.playerId)).map((e) => [e.entryId, e.qty]), [[entry!.entryId, 14]]);
  const replay = (await buyback(p, "bb-1", [{ entryId: entry!.entryId, qty: 5 }])).msg;
  assert.deepEqual(strip(replay), strip(r));
  assert.equal(coinsOf(await bagOf(p.playerId)), coinsBefore);
  await p.sdk.leave();
});

test("ถือตั๋วย้ายแมพ: ล็อก ตะกร้า ซื้อคืน ใหม่ถูกปฏิเสธ transferring ไม่มีอะไรเปลี่ยน", async () => {
  const { room } = await makeTown({ layout: AT_GATE });
  const p = await enter(room, "shop-d2-gate");
  const a = await give(p.playerId, JELLY, 4);
  const moved = (room as any).waitForMessage(C2S.input);
  p.sdk.send(C2S.input, { seq: 1, moveX: 0, moveY: -1 });
  await moved;
  room.advance(1000);
  await until(() => p.transfers.length === 1, "ได้ตั๋วย้ายแมพ");
  const before = await bagOf(p.playerId);
  assert.deepEqual((await lockItem(p, "g-lock", a, true)).msg, { requestId: "g-lock", reason: REJECT_TRANSFERRING });
  assert.deepEqual((await sellCart(p, "g-cart", [{ stackId: a, qty: 1 }])).msg, { requestId: "g-cart", reason: REJECT_TRANSFERRING });
  assert.deepEqual((await buyback(p, "g-bb", [{ entryId: "x", qty: 1 }])).msg, { requestId: "g-bb", reason: REJECT_TRANSFERRING });
  assert.deepEqual(await bagOf(p.playerId), before);
  await p.sdk.leave();
});

test("บริการที่ไม่มีร้าน: ล็อก ตะกร้า ซื้อคืน ตอบ rejected shop-unavailable · เปิดร้านได้รายการซื้อคืนว่าง", async () => {
  const { room } = await makeTown({ layout: NEAR_BUYER });
  const p = await enter(room, "shop-d2-none");
  const { shop: _shop, ...withoutShop } = services;
  setServices(withoutShop);
  try {
    assert.deepEqual((await lockItem(p, "n-lock", "s", true)).msg, { requestId: "n-lock", reason: "shop-unavailable" });
    assert.deepEqual((await sellCart(p, "n-cart", [{ stackId: "s", qty: 1 }])).msg, { requestId: "n-cart", reason: "shop-unavailable" });
    assert.deepEqual((await buyback(p, "n-bb", [{ entryId: "e", qty: 1 }])).msg, { requestId: "n-bb", reason: "shop-unavailable" });
    p.sdk.send(C2S.interact, { requestId: "n-open", targetId: BUYER.id });
    await until(() => p.interactions.length === 1, "เปิดร้าน");
    assert.deepEqual(p.interactions[0]!.shop, { npcId: BUYER.id, offers: sellOffersAt(BUYER.id), stock: shopStockOf(BUYER.id), buyback: [] });
  } finally {
    setServices(services);
  }
  await p.sdk.leave();
});

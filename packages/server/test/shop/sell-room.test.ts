// ร้านรับซื้อผ่านห้องเมืองจริง (ผัง v69 ขอบชนจริง) + ระบบบันทึก SQLite จริง · เจ้าของไฟล์: ลูกทีม ข (เพิ่ม 13 ธันวาคม 2026 รอบ 8)
// ร้านยืนบนพ่อค้าในฉาก เดินถึงได้ · คุยแล้วเปิดร้าน · ขาย (เงินตรง กระเป๋าอัปเดต) · ขายไม่ได้ทุกแบบ · คำขอซ้ำ/ต่อใหม่ · ปิดเปิด
// กระเป๋าเต็ม 200 ช่อง · ถือตั๋วย้ายแมพ · บริการไม่มีร้าน
import { test, after, before } from "node:test";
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
  type InteractionEvent,
  type InventorySnapshot,
  type ItemStack,
  type QuestEvent,
  type RejectedEvent,
  type SellResult,
  type TransferEvent,
} from "@upclass/shared";
import { ITEM, ITEM_TYPES } from "@upclass/shared/data/items.ts";
import { TOWN_01, type MapLayout } from "@upclass/shared/data/maps.ts";
import { NPC_BY_ID, TALK_RANGE } from "@upclass/shared/data/npcs.ts";
import { PLAYER } from "@upclass/shared/data/player.ts";
import { SELL_PRICES, sellOffersAt, shopStockOf } from "@upclass/shared/data/shop.ts";
import { TOWN_V69_ACTORS, TOWN_V69_LANDMARKS } from "@upclass/shared/data/town-v69.generated.ts";
import { TOWN_MAP_ID } from "@upclass/shared/data/world.ts";
import { ROOM_TOWN } from "@upclass/shared/data/world.ts";
import { compileCollision, isBlocked, nearestFree } from "@upclass/shared/rules/collision.ts";
import { createServer } from "../../src/app.ts";
import { MAX_REQUEST_ID_LENGTH } from "../../src/loot/rules.ts";
import { GROWTH } from "@upclass/shared/data/growth.ts";
import { bagCapacity, itemWeight } from "@upclass/shared/rules/bag-weight.ts";
import { createDurableServices, type DurableServices } from "../../src/persistence/index.ts";
import { WALLET_STACK_ID } from "../../src/persistence/sqlite-backend.ts";
import { setServices } from "../../src/services.ts";
import { configureTownRoom, resetTownRoomConfig, type TownRoomOverrides } from "../../src/town/config.ts";
import type { TownRoom } from "../../src/town/TownRoom.ts";
import { resetPresence } from "../../src/world/presence.ts";
import { resetTransferDesk } from "../../src/world/transfer-desk.ts";
import type { ManualClock } from "../../src/rooms/config.ts";
import { bootFreePort } from "../rooms/boot-free-port.ts";

const dir = mkdtempSync(joinPath(tmpdir(), "upclass-shop-"));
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
/** เกิดข้างร้าน (ห้องดันออกจากของให้เอง) */
const NEAR_BUYER: MapLayout = { ...TOWN_01, spawn: { x: BUYER.x, y: BUYER.y, clearRadius: 0 } };
const GATE = TOWN_01.links!.find((l) => l.id === "meadow-gate")!;
const AT_GATE: MapLayout = {
  ...TOWN_01,
  links: TOWN_01.links!.map((l) => (l.id === "meadow-gate" ? { ...l, to: FIRST_MAP.id } : l)),
  spawn: { ...GATE.arrive, clearRadius: 0 },
};

interface Seller {
  sdk: SdkRoom;
  sessionId: string;
  playerId: string;
  /** คำตอบของ sell (sellResult หรือ rejected) เรียงตามที่ได้รับ */
  answers: (SellResult | RejectedEvent)[];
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

async function enter(room: TownRoom, playerKey: string): Promise<Seller> {
  const { playerId } = await services.save.loadOrCreatePlayer(playerKey, "Seller");
  await services.world.setLastMap(playerId, TOWN_MAP_ID);
  const sdk = (await colyseus.sdk.joinById(room.roomId, { playerKey, name: "Seller" })) as SdkRoom;
  const p: Seller = { sdk, sessionId: sdk.sessionId, playerId, answers: [], interactions: [], inventories: [], quests: [], transfers: [] };
  sdk.onMessage(S2C.sellResult, (m: SellResult) => p.answers.push(m));
  sdk.onMessage(S2C.rejected, (m: RejectedEvent) => p.answers.push(m));
  sdk.onMessage(S2C.interaction, (m: InteractionEvent) => p.interactions.push(m));
  sdk.onMessage(S2C.inventory, (m: InventorySnapshot) => p.inventories.push(m));
  sdk.onMessage(S2C.quest, (m: QuestEvent) => p.quests.push(m));
  sdk.onMessage(S2C.transfer, (m: TransferEvent) => p.transfers.push(m));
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
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** ส่งคำขอขายแล้วรอคำตอบ */
async function sell(p: Seller, msg: Record<string, unknown>): Promise<SellResult | RejectedEvent> {
  const before = p.answers.length;
  p.sdk.send(C2S.sell, msg);
  await until(() => p.answers.length > before, `คำตอบของ ${String(msg.requestId)}`);
  return p.answers[before]!;
}
const jelly = (requestId: string, qty: unknown) => ({ requestId, npcId: BUYER.id, itemTypeId: JELLY, qty });

let seq = 0;
/** ให้ของผ่านทางเก็บของจริง (ระบบเดียวกับที่ห้องใช้) */
async function give(playerId: string, itemTypeId: string, qty: number) {
  const cap = ITEM_TYPES[itemTypeId]!.maxStack;
  while (qty > 0) {
    const n = Math.min(qty, cap);
    const [drop] = services.loot.spawnDrops({ monsterId: "m", x: 0, y: 0, topDamagePlayerId: playerId, now: 0, drops: [{ itemTypeId, qty: n }] });
    const got = await services.loot.pickup({ requestId: `room-give-${++seq}`, playerId, playerX: 0, playerY: 0, dropId: drop!.dropId, now: 1 });
    assert.equal(got.ok, true);
    qty -= n;
  }
}

const bagOf = (playerId: string) => services.save.getInventory(playerId);
const coinsOf = (bag: ItemStack[]) => bag.filter((st) => st.itemTypeId === COIN).reduce((sum, st) => sum + st.qty, 0);
const qtyOf = (bag: ItemStack[], type: string) => bag.filter((st) => st.itemTypeId === type).reduce((sum, st) => sum + st.qty, 0);
function at(room: TownRoom, p: Seller) {
  const s = room.state.players.get(p.sessionId)!;
  return { x: s.x, y: s.y };
}

test("ร้านรับซื้อยืนบนพ่อค้าในฉาก v69 ที่ใกล้ตลาดกลางที่สุด (ภาพหน้าคนพูดหาเจอ) และเดินจากจุดเกิดเมืองไปถึงระยะคุยได้", () => {
  assert.equal(BUYER.name, "โทบี้ · พ่อค้ารับซื้อของ");
  assert.equal(BUYER.mapId, TOWN_MAP_ID);
  assert.equal(BUYER.role, "talk");
  assert.equal(BUYER.shop, true);
  assert.deepEqual(BUYER.lines, [], "ไม่มีบทพูด (รอเจ้าของอนุมัติ)");
  const market = TOWN_V69_LANDMARKS.find((l) => l.id === "market")!;
  const merchants = TOWN_V69_ACTORS.filter((a) => a.sprite === "merchant");
  const nearest = merchants.reduce((a, b) => (Math.hypot(a.x - market.x, a.y - market.y) <= Math.hypot(b.x - market.x, b.y - market.y) ? a : b));
  assert.ok(Math.hypot(BUYER.x - nearest.x, BUYER.y - nearest.y) <= 1, "ยืนทับพ่อค้า ≤ 1 px");
  assert.deepEqual({ x: BUYER.x, y: BUYER.y }, { x: 5800, y: 1710 });

  // BFS บนตาราง 16 px จากจุดเกิดเมือง: มีช่องที่ตัวผู้เล่นยืนได้และอยู่ในระยะคุยกับร้าน
  const world = compileCollision(TOWN_01);
  const R = PLAYER.bodyRadius + 2;
  const CELL = 16;
  const cols = Math.ceil(world.width / CELL);
  const rows = Math.ceil(world.height / CELL);
  const free = (c: number) => !isBlocked(world, (c % cols) * CELL + CELL / 2, Math.floor(c / cols) * CELL + CELL / 2, R);
  const start = nearestFree(world, TOWN_01.spawn.x, TOWN_01.spawn.y, R);
  const s0 = Math.floor(start.y / CELL) * cols + Math.floor(start.x / CELL);
  const seen = new Uint8Array(cols * rows);
  const queue = [s0];
  seen[s0] = 1;
  let reached: { x: number; y: number } | undefined;
  for (let q = 0; q < queue.length && !reached; q++) {
    const c = queue[q]!;
    const x = (c % cols) * CELL + CELL / 2;
    const y = Math.floor(c / cols) * CELL + CELL / 2;
    if (Math.hypot(x - BUYER.x, y - BUYER.y) <= TALK_RANGE - CELL) reached = { x, y };
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const i = (c % cols) + dx;
      const j = Math.floor(c / cols) + dy;
      if (i < 0 || j < 0 || i >= cols || j >= rows) continue;
      const n = j * cols + i;
      if (seen[n] || !free(n)) continue;
      seen[n] = 1;
      queue.push(n);
    }
  }
  assert.ok(reached, "เดินจากจุดเกิดไปถึงระยะคุยกับร้านได้");
});

test("คุยกับร้าน: kind shop พร้อมราคา ไม่มีบทพูด ไม่นับภารกิจ · ไกลเกิน too-far", async () => {
  let { room } = await makeTown({ layout: NEAR_BUYER });
  let p = await enter(room, "shop-key-talk");
  const here = at(room, p);
  assert.ok(Math.hypot(here.x - BUYER.x, here.y - BUYER.y) <= TALK_RANGE, "เกิดในระยะคุยกับร้าน");
  p.sdk.send(C2S.interact, { requestId: "open-shop", targetId: BUYER.id });
  await until(() => p.interactions.length === 1, "เปิดร้าน");
  assert.deepEqual(p.interactions[0], {
    requestId: "open-shop",
    targetId: BUYER.id,
    kind: "shop",
    lines: [],
    // (รอบ 10) สินค้าว่าง (ยังไม่มีระบบซื้อ) · ยังไม่เคยขาย = ไม่มีรายการซื้อคืน
    shop: { npcId: BUYER.id, offers: sellOffersAt(BUYER.id), stock: shopStockOf(BUYER.id), buyback: [] },
  });
  await sleep(40);
  assert.equal(p.quests.length, 1, "คุยกับร้านไม่เปลี่ยนภารกิจ");
  await p.sdk.leave();

  ({ room } = await makeTown());
  p = await enter(room, "shop-key-talk-far");
  const rejected: RejectedEvent[] = [];
  p.sdk.onMessage(S2C.rejected, (m: RejectedEvent) => rejected.push(m));
  p.sdk.send(C2S.interact, { requestId: "far-shop", targetId: BUYER.id });
  await until(() => rejected.length === 1, "ไกลเกิน");
  assert.deepEqual(rejected[0], { requestId: "far-shop", reason: "too-far" });
  await p.sdk.leave();
});

test("ขายในระยะ: เงินตรงราคา×จำนวน · sellResult มีกระเป๋าหลังขาย + ส่ง inventory · เงินเป็นบรรทัดเดียวให้ HUD", async () => {
  const { room } = await makeTown({ layout: NEAR_BUYER });
  const p = await enter(room, "shop-key-ok");
  await give(p.playerId, JELLY, 10);
  await give(p.playerId, COIN, 3);
  const invBefore = p.inventories.length;
  const r = (await sell(p, jelly("ok-1", 6))) as SellResult;
  assert.deepEqual({ ...r, inventory: undefined, buyback: undefined }, {
    requestId: "ok-1", ok: true, itemTypeId: JELLY, qty: 6, coinsGained: 12, inventory: undefined, buyback: undefined,
  });
  // (รอบ 10) การขายแบบเดิมก็เข้ารายการซื้อคืน 1 รายการ ราคาเท่าที่ขาย
  assert.deepEqual(r.buyback!.map(({ itemTypeId, qty, price }) => ({ itemTypeId, qty, price })), [{ itemTypeId: JELLY, qty: 6, price: PRICE }]);
  assert.deepEqual(r.inventory.stacks.filter((st) => st.itemTypeId === COIN), [{ stackId: WALLET_STACK_ID, itemTypeId: COIN, qty: 15 }]);
  assert.equal(qtyOf(r.inventory.stacks, JELLY), 4);
  await until(() => p.inventories.length === invBefore + 1, "ได้ inventory ใหม่");
  assert.deepEqual(p.inventories.at(-1), r.inventory);
  assert.deepEqual(await bagOf(p.playerId), r.inventory.stacks);
  await p.sdk.leave();
});

test("ขายไม่ได้: too-far · not-shop · not-sellable (เหรียญ/ไม่รู้จัก) · not-enough · bad-qty · bad-request → ไม่มีอะไรเปลี่ยน", async () => {
  let { room } = await makeTown({ layout: NEAR_BUYER });
  let p = await enter(room, "shop-key-bad");
  await give(p.playerId, JELLY, 5);
  await give(p.playerId, COIN, 4);
  const before = await bagOf(p.playerId);
  const fail = (requestId: string, reason: string, itemTypeId: string, qty: number) => ({
    requestId, ok: false, reason, itemTypeId, qty, coinsGained: 0, inventory: { stacks: before, capacity:{bagSlots:150,storageSlots:40,storageIntro:false}, equipped: [], cells: [-1, 0] }, buyback: [],
  });
  assert.deepEqual(await sell(p, { ...jelly("unknown-npc", 1), npcId: "nobody" }), fail("unknown-npc", "not-shop", JELLY, 1));
  assert.deepEqual(await sell(p, { ...jelly("clerk", 1), npcId: "guild-clerk" }), fail("clerk", "not-shop", JELLY, 1));
  assert.deepEqual(await sell(p, { ...jelly("no-npc", 1), npcId: undefined }), fail("no-npc", "not-shop", JELLY, 1));
  assert.deepEqual(await sell(p, { ...jelly("coin", 1), itemTypeId: COIN }), fail("coin", "not-sellable", COIN, 1));
  assert.deepEqual(await sell(p, { ...jelly("unknown-item", 1), itemTypeId: "mat.unknown" }), fail("unknown-item", "not-sellable", "mat.unknown", 1));
  assert.deepEqual(await sell(p, jelly("zero", 0)), fail("zero", "bad-qty", JELLY, 0));
  assert.deepEqual(await sell(p, jelly("negative", -2)), fail("negative", "bad-qty", JELLY, -2));
  assert.deepEqual(await sell(p, jelly("fraction", 1.5)), fail("fraction", "bad-qty", JELLY, 1.5));
  assert.deepEqual(await sell(p, jelly("string-qty", "2")), fail("string-qty", "bad-qty", JELLY, 0));
  assert.deepEqual(await sell(p, jelly("too-many", 6)), fail("too-many", "not-enough", JELLY, 6));
  assert.deepEqual(await sell(p, { npcId: BUYER.id, itemTypeId: JELLY, qty: 1 }), { reason: "bad-request" });
  // requestId ยาวได้เท่าของเก็บของ (MAX_REQUEST_ID_LENGTH 128) · คำตอบปฏิเสธตัดเหลือ 64 ตัวแบบเดียวกับ interact
  assert.deepEqual(await sell(p, jelly("x".repeat(MAX_REQUEST_ID_LENGTH + 1), 1)), { requestId: "x".repeat(64), reason: "bad-request" });
  // คำตอบที่ไม่สำเร็จถูกจำต่อ requestId: ได้ของเพิ่มแล้วส่งคำขอเดิมยังได้ผลเดิม · คำขอใหม่ขายได้
  await give(p.playerId, JELLY, 1);
  assert.equal((await sell(p, jelly("too-many", 6)) as SellResult).reason, "not-enough");
  assert.equal((await sell(p, jelly("enough-now", 6)) as SellResult).ok, true);
  assert.equal(coinsOf(await bagOf(p.playerId)), 4 + 12);
  await p.sdk.leave();

  ({ room } = await makeTown());
  p = await enter(room, "shop-key-bad-far");
  await give(p.playerId, JELLY, 2);
  const far = (await sell(p, jelly("far", 1))) as SellResult;
  assert.equal(far.reason, "too-far");
  assert.equal(qtyOf(await bagOf(p.playerId), JELLY), 2);
  await p.sdk.leave();
});

test("ส่ง requestId เดิมซ้ำ (พร้อมกัน ทีละครั้ง และหลังออกแล้วเข้าใหม่ไกลร้าน): ขายครั้งเดียว ได้ผลสำเร็จเดิม", async () => {
  let { room } = await makeTown({ layout: NEAR_BUYER });
  let p = await enter(room, "shop-key-dup");
  await give(p.playerId, JELLY, 10);
  for (let i = 0; i < 4; i++) p.sdk.send(C2S.sell, jelly("dup", 3));
  await until(() => p.answers.length === 4, "ตอบครบ 4 ครั้ง");
  const first = p.answers[0] as SellResult;
  assert.equal(first.ok, true);
  for (const a of p.answers) assert.deepEqual({ ...a, inventory: undefined }, { ...first, inventory: undefined });
  assert.deepEqual(await sell(p, jelly("dup", 9)).then((a) => (a as SellResult).qty), 3, "เปลี่ยนจำนวนก็ได้ผลเดิม");
  let bag = await bagOf(p.playerId);
  assert.deepEqual([coinsOf(bag), qtyOf(bag, JELLY)], [6, 7]);
  await p.sdk.leave();

  // เข้าใหม่ที่จุดเกิดเมือง (ไกลร้าน): คำขอที่ขายสำเร็จแล้วได้ผลเดิมจากที่บันทึก ไม่ใช่ too-far
  ({ room } = await makeTown());
  p = await enter(room, "shop-key-dup");
  const here = at(room, p);
  assert.ok(Math.hypot(here.x - BUYER.x, here.y - BUYER.y) > TALK_RANGE, "เข้าใหม่ไกลร้าน");
  const again = (await sell(p, jelly("dup", 3))) as SellResult;
  assert.deepEqual({ ...again, inventory: undefined }, { ...first, inventory: undefined });
  bag = await bagOf(p.playerId);
  assert.deepEqual([coinsOf(bag), qtyOf(bag, JELLY)], [6, 7], "เข้าใหม่ส่งซ้ำไม่ขายซ้ำ");
  await p.sdk.leave();
});

test("ปิดเปิดเซิร์ฟเวอร์: เงินและของอยู่ครบ · ส่งคำขอเดิมไม่ขายซ้ำ", async () => {
  const key = "shop-key-restart";
  let { room } = await makeTown({ layout: NEAR_BUYER });
  let p = await enter(room, key);
  await give(p.playerId, JELLY, 8);
  const first = (await sell(p, jelly("restart", 5))) as SellResult;
  assert.equal(first.coinsGained, 10);

  await colyseus.cleanup();
  await services.save.close();
  services = createDurableServices(file);
  setServices(services);

  ({ room } = await makeTown({ layout: NEAR_BUYER }));
  p = await enter(room, key);
  assert.deepEqual(p.inventories[0], first.inventory, "กระเป๋าตอนเข้าหลังเปิดใหม่ตรงกับหลังขาย");
  const again = (await sell(p, jelly("restart", 5))) as SellResult;
  assert.deepEqual(again, first);
  const bag = await bagOf(p.playerId);
  assert.deepEqual([coinsOf(bag), qtyOf(bag, JELLY)], [10, 3]);
  await p.sdk.leave();
});

test("(G7.3) กระเป๋าหนักเต็มความจุ: เก็บเพิ่มไม่ได้ แต่ขายได้และได้เงินครบ", async () => {
  const { room } = await makeTown({ layout: NEAR_BUYER });
  const p = await enter(room, "shop-key-full");
  const full = bagCapacity(GROWTH.stats.base.str) / itemWeight(JELLY);
  await give(p.playerId, JELLY, full);
  const [extra] = services.loot.spawnDrops({ monsterId: "m", x: 0, y: 0, topDamagePlayerId: p.playerId, now: 0, drops: [{ itemTypeId: JELLY, qty: 1 }] });
  const blocked = await services.loot.pickup({ requestId: "full-room", playerId: p.playerId, playerX: 0, playerY: 0, dropId: extra!.dropId, now: 1 });
  assert.equal(blocked.ok ? "ok" : blocked.reason, "bag-full", "กระเป๋าเต็มจริง");
  const r = (await sell(p, jelly("full", 1))) as SellResult;
  assert.equal(r.ok, true);
  assert.equal(r.coinsGained, PRICE);
  assert.equal(qtyOf(r.inventory.stacks, JELLY), full - 1);
  assert.equal(coinsOf(r.inventory.stacks), PRICE);
  await p.sdk.leave();
});

test("ถือตั๋วย้ายแมพ: คำขอขายใหม่ถูกปฏิเสธ transferring ไม่มีอะไรเปลี่ยน · คำขอที่ตอบไปแล้วยังได้ผลเดิม", async () => {
  const { room } = await makeTown({ layout: AT_GATE });
  const p = await enter(room, "shop-key-gate");
  await give(p.playerId, JELLY, 4);
  const early = (await sell(p, jelly("before-gate", 1))) as SellResult;
  assert.equal(early.reason, "too-far", "ประตูอยู่ไกลจากร้าน");
  const moved = (room as any).waitForMessage(C2S.input);
  p.sdk.send(C2S.input, { seq: 1, moveX: 0, moveY: -1 });
  await moved;
  room.advance(1000);
  await until(() => p.transfers.length === 1, "ได้ตั๋วย้ายแมพ");
  const before = await bagOf(p.playerId);
  assert.deepEqual(await sell(p, jelly("while-moving", 1)), { requestId: "while-moving", reason: REJECT_TRANSFERRING });
  assert.deepEqual(await bagOf(p.playerId), before);
  assert.deepEqual(await sell(p, jelly("before-gate", 1)).then((a) => (a as SellResult).reason), "too-far");
  await p.sdk.leave();
});

test("บริการที่ไม่มีร้าน (เช่นตัวจำลองในหน่วยความจำ): ตอบ rejected shop-unavailable", async () => {
  const { room } = await makeTown({ layout: NEAR_BUYER });
  const p = await enter(room, "shop-key-none");
  const { shop: _shop, ...withoutShop } = services;
  setServices(withoutShop);
  try {
    assert.deepEqual(await sell(p, jelly("no-shop", 1)), { requestId: "no-shop", reason: "shop-unavailable" });
  } finally {
    setServices(services);
  }
  await p.sdk.leave();
});

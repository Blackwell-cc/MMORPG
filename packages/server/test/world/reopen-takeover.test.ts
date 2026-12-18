// (G18.26 แชมป์ 18 ธ.ค.) เปิดหน้าเกมใหม่ขณะหน้าเก่ายังต่ออยู่ (ลืมแท็บ อีกเครื่อง เบราว์เซอร์ค้างซ็อกเก็ต)
// หน้าใหม่รับช่วงตัวละครในหน่วยความจำ (ไม่โหลดจากบันทึกใหม่) หน้าเก่าถูกตัดด้วย CLOSE_CODE_MOVED
// ห้องจริง + SQLite จริง · งานที่ค้างบันทึกตอนรับช่วง (รางวัล เก็บของ ใช้ยา ซื้อ) บันทึกครั้งเดียว กระเป๋าหลังงานเสร็จไปหน้าใหม่
import { test, before, after, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join as joinPath } from "node:path";
import type { ColyseusTestServer } from "@colyseus/testing";
import type { Room as SdkRoom } from "@colyseus/sdk";
import {
  C2S,
  CLOSE_CODE_MOVED,
  PICKUP_RANGE,
  S2C,
  readJoinRedirect,
  type InventorySnapshot,
  type JoinRedirect,
  type RewardEvent,
} from "@upclass/shared";
import { CONSUMABLES } from "@upclass/shared/data/consumables.ts";
import { ITEM } from "@upclass/shared/data/items.ts";
import { TOWN_01, type MapLayout } from "@upclass/shared/data/maps.ts";
import { NPC_BY_ID } from "@upclass/shared/data/npcs.ts";
import { buyPriceOf } from "@upclass/shared/data/shop.ts";
import { ROOM_TOWN, TOWN_MAP_ID } from "@upclass/shared/data/world.ts";
import { createServer } from "../../src/app.ts";
import { createDurableServices, type DurableServices } from "../../src/persistence/index.ts";
import { resetFieldRoomConfig } from "../../src/rooms/config.ts";
import {
  AmberRootRoom,
  CaravanCampRoom,
  CrystalCavernRoom,
  FieldRoom,
  ForestStairsRoom,
  HollowwoodRoom,
  WatchtowerRoom,
  WindmillBluffRoom,
} from "../../src/rooms/FieldRoom.ts";
import { getServices, setServices, type ServerServices } from "../../src/services.ts";
import { configureTownRoom, resetTownRoomConfig, type TownRoomOverrides } from "../../src/town/config.ts";
import type { TownRoom } from "../../src/town/TownRoom.ts";
import { getPresence, resetPresence } from "../../src/world/presence.ts";
import { resetTransferDesk } from "../../src/world/transfer-desk.ts";
import { bootFreePort } from "../rooms/boot-free-port.ts";
import { makeRoom, sleep, until } from "../rooms/helpers.ts";

const dir = mkdtempSync(joinPath(tmpdir(), "upclass-takeover-"));
const file = joinPath(dir, "save.sqlite");
let colyseus: ColyseusTestServer;
let services: DurableServices;

before(async () => {
  services = createDurableServices(file);
  colyseus = await bootFreePort(createServer(services));
});
beforeEach(() => {
  resetTransferDesk();
  resetPresence();
});
afterEach(async () => {
  // เทสต์ที่ค้างงานบันทึก (gate) คืนชุดบริการจริง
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

const POTION = ITEM.hpPotionS;
const COIN = ITEM.coin;
const HEAL = CONSUMABLES[POTION]!.heal;
const SELLER = NPC_BY_ID.get("potion-seller")!;
const PRICE = buyPriceOf(SELLER.id, POTION)!;
const NEAR_SELLER: MapLayout = { ...TOWN_01, spawn: { x: SELLER.x, y: SELLER.y, clearRadius: 0 } };
const FIELD_SPAWN = { x: 1000, y: 800 };

/** หน้าเกมหนึ่งหน้า: เก็บข้อความที่ใช้ในเทสต์ และรหัสที่เซิร์ฟเวอร์ใช้ตัดหน้านี้ (null = ยังต่ออยู่) */
interface Page {
  sdk: SdkRoom;
  sessionId: string;
  rewards: RewardEvent[];
  inventories: InventorySnapshot[];
  answers: { type: string; msg: any }[];
  closedWith: number | null;
}

async function open(room: FieldRoom | TownRoom, playerKey: string): Promise<Page> {
  const sdk = (await colyseus.sdk.joinById(room.roomId, { playerKey, name: "Tk" })) as SdkRoom;
  const page: Page = { sdk, sessionId: sdk.sessionId, rewards: [], inventories: [], answers: [], closedWith: null };
  sdk.onMessage(S2C.reward, (m: RewardEvent) => page.rewards.push(m));
  sdk.onMessage(S2C.inventory, (m: InventorySnapshot) => page.inventories.push(m));
  for (const type of [S2C.pickupResult, S2C.useItemResult, S2C.buyResult, S2C.rejected]) sdk.onMessage(type, (msg: unknown) => page.answers.push({ type, msg }));
  sdk.onMessage("*", () => {});
  sdk.onLeave((code: number) => {
    page.closedWith = code;
  });
  await (sdk as any).waitForInitialState();
  return page;
}

/** หน้าเก่าถูกตัดด้วย CLOSE_CODE_MOVED (ไม่ต่อใหม่เอง) */
async function movedAway(page: Page) {
  await until(() => page.closedWith !== null, "หน้าเก่าถูกตัด");
  assert.equal(page.closedWith, CLOSE_CODE_MOVED);
}

async function townRoom(overrides: TownRoomOverrides = {}): Promise<TownRoom> {
  configureTownRoom({ manualClock: { t: 3_000_000 }, random: () => 0.5, playerSpawnJitter: 0, ...overrides });
  return (await colyseus.createRoom(ROOM_TOWN, {})) as unknown as TownRoom;
}

async function playerIn(playerKey: string, mapId?: string): Promise<string> {
  const { playerId } = await services.save.loadOrCreatePlayer(playerKey, "Tk");
  if (mapId) await services.world.setLastMap(playerId, mapId);
  return playerId;
}

/**
 * ค้างทุกการเรียก getServices()[service][method] ไว้จนเทสต์สั่ง open() (จำลองบันทึกช้า) · calls = จำนวนครั้งที่เรียกจริง
 * afterEach คืนชุดบริการจริง
 */
function gate(service: "save" | "loot" | "items", method: string) {
  let release!: () => void;
  const opened = new Promise<void>((resolve) => (release = resolve));
  let calls = 0;
  const current = getServices();
  const real = current[service] as object;
  const proxy = new Proxy(real, {
    get(target, key) {
      const value = Reflect.get(target, key, target);
      if (typeof value !== "function") return value;
      if (key !== method) return value.bind(target);
      return async (...args: unknown[]) => {
        calls++;
        await opened;
        return value.apply(target, args);
      };
    },
  });
  setServices({ ...current, [service]: proxy } as ServerServices);
  return { open: release, calls: () => calls };
}

let giveSeq = 0;
async function give(playerId: string, itemTypeId: string, qty: number) {
  const [drop] = services.loot.spawnDrops({ monsterId: "m", x: 0, y: 0, topDamagePlayerId: playerId, now: 0, drops: [{ itemTypeId, qty }] });
  const got = await services.loot.pickup({ requestId: `takeover-give-${++giveSeq}`, playerId, playerX: 0, playerY: 0, dropId: drop!.dropId, now: 1 });
  assert.equal(got.ok, true);
}

const qtyOf = (stacks: { itemTypeId: string; qty: number }[] | undefined, itemTypeId: string) =>
  (stacks ?? []).filter((s) => s.itemTypeId === itemTypeId).reduce((sum, s) => sum + s.qty, 0);
const lastBag = (page: Page, itemTypeId: string) => qtyOf(page.inventories.at(-1)?.stacks, itemTypeId);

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

// ---------- ทุ่ง ----------

test("รับช่วงตอนรางวัลและการเก็บของยังบันทึกไม่เสร็จ: EXP ของ และรางวัลบันทึกครั้งเดียว รางวัลกับกระเป๋าไปหน้าใหม่", async () => {
  const { room } = await makeRoom(colyseus, { slimes: [{ x: FIELD_SPAWN.x + 60, y: FIELD_SPAWN.y }], spawn: FIELD_SPAWN });
  const KEY = "takeover-key-pickup";
  const id = await playerIn(KEY);
  const old = await open(room, KEY);
  await until(() => old.inventories.length > 0, "ได้กระเป๋าตอนเข้า");
  const rewardSave = gate("save", "applyKillReward");
  const pickupSave = gate("loot", "pickup");

  // ฆ่าสไลม์: EXP ขึ้นในห้องทันที แต่บันทึกค้าง (ยังไม่ส่ง S2C.reward)
  for (let i = 0; i < 12 && rewardSave.calls() === 0; i++) {
    const m = room.monster("slime-1")!.state;
    const handled = (room as any).waitForMessage(C2S.attack);
    old.sdk.send(C2S.attack, { requestId: `tk-kill-${i}`, kind: "basic", aimX: m.x, aimY: m.y });
    await handled;
    room.advance(450);
    await sleep(20);
  }
  await until(() => rewardSave.calls() === 1, "รางวัลรอบันทึก");
  const me = room.state.players.get(old.sessionId)!;
  const drop = [...room.state.drops.values()].find((d) => d.priorityOwnerId === me.id && Math.hypot(d.x - me.x, d.y - me.y) <= PICKUP_RANGE);
  assert.ok(drop, "มีของตกในระยะเก็บ");
  const loot = { id: drop.id, itemTypeId: drop.itemTypeId, qty: drop.qty };
  const bagBefore = qtyOf(await services.save.getInventory(id), loot.itemTypeId);
  // หน้าเก่าขอเก็บของ บันทึกค้าง
  old.sdk.send(C2S.pickup, { requestId: "tk-pick", dropId: loot.id });
  await until(() => pickupSave.calls() === 1, "การเก็บรอบันทึก");
  const inRoom = { level: me.level, exp: me.exp, x: me.x, y: me.y, hp: me.hp };

  // หน้าใหม่ด้วย playerKey เดิม: รับช่วงตัวละครในหน่วยความจำ (EXP ที่ยังไม่บันทึกก็มา) หน้าเก่าถูกตัด
  const fresh = await open(room, KEY);
  await movedAway(old);
  assert.equal(room.state.players.size, 1, "ตัวละครในห้องตัวเดียว");
  assert.equal((room as any).runtimes.has(old.sessionId), false, "ข้อความจากหน้าเก่าไม่มีตัวละครให้สั่งแล้ว");
  const live = room.state.players.get(fresh.sessionId)!;
  assert.deepEqual({ level: live.level, exp: live.exp, x: live.x, y: live.y, hp: live.hp }, inRoom, "รับสถานะเดิม ไม่โหลดจากบันทึก");

  rewardSave.open();
  pickupSave.open();
  await until(() => fresh.rewards.length === 1, "รางวัลไปหน้าใหม่");
  await until(() => lastBag(fresh, loot.itemTypeId) === bagBefore + loot.qty, "กระเป๋าหลังเก็บเสร็จไปหน้าใหม่");
  await room.settleSaves();
  await sleep(50);
  assert.equal(old.rewards.length, 0, "หน้าเก่าไม่ได้รางวัล");
  assert.equal(fresh.rewards.length, 1, "รางวัลครั้งเดียว");
  assert.equal(rewardSave.calls(), 1, "บันทึกรางวัลครั้งเดียว");
  assert.equal(pickupSave.calls(), 1, "บันทึกการเก็บครั้งเดียว");
  const saved = await services.save.loadOrCreatePlayer(KEY, "Tk");
  assert.deepEqual({ level: saved.level, exp: saved.exp }, { level: fresh.rewards[0]!.level, exp: fresh.rewards[0]!.exp }, "EXP ในบันทึกได้ครั้งเดียว");
  assert.deepEqual({ level: live.level, exp: live.exp }, { level: saved.level, exp: saved.exp }, "ในห้องตรงกับบันทึก");
  assert.equal(qtyOf(await services.save.getInventory(id), loot.itemTypeId), bagBefore + loot.qty, "ของในบันทึกได้ครั้งเดียว");
  assert.equal(room.state.drops.has(loot.id), false, "ของหายจากพื้น");

  // หน้าใหม่ส่งคำขอเก็บเดิมซ้ำ: ไม่ได้ของซ้ำ
  fresh.sdk.send(C2S.pickup, { requestId: "tk-pick", dropId: loot.id });
  await until(() => fresh.answers.some((a) => a.type === S2C.pickupResult), "ตอบคำขอซ้ำ");
  assert.equal(qtyOf(await services.save.getInventory(id), loot.itemTypeId), bagBefore + loot.qty);
});

test("รับช่วงตอนใช้ยายังบันทึกไม่เสร็จ: ยาหักครั้งเดียว ฟื้นที่ตัวใหม่ กระเป๋าไปหน้าใหม่ คูลดาวน์ติดมาด้วย", async () => {
  const { room } = await makeRoom(colyseus, { slimes: [], spawn: FIELD_SPAWN });
  const KEY = "takeover-key-potion";
  const id = await playerIn(KEY);
  await give(id, POTION, 1);
  const old = await open(room, KEY);
  await until(() => old.inventories.length > 0, "ได้กระเป๋าตอนเข้า");
  room.state.players.get(old.sessionId)!.hp = 10;
  const useSave = gate("items", "use");
  old.sdk.send(C2S.useItem, { requestId: "tk-use", itemTypeId: POTION });
  await until(() => useSave.calls() === 1, "การใช้ยารอบันทึก");

  const fresh = await open(room, KEY);
  await movedAway(old);
  const live = room.state.players.get(fresh.sessionId)!;
  assert.equal(live.hp, 10, "รับ HP เดิม");
  useSave.open();
  await until(() => live.hp > 10, "ฟื้นที่ตัวใหม่");
  assert.equal(live.hp, Math.min(live.maxHp, 10 + HEAL));
  await until(() => fresh.inventories.length > 1 && lastBag(fresh, POTION) === 0, "กระเป๋าหลังใช้ยาไปหน้าใหม่");
  assert.equal(qtyOf(await services.save.getInventory(id), POTION), 0, "ยาหักครั้งเดียว");

  // เปิดหน้าใหม่ไม่ล้างคูลดาวน์ยา
  await give(id, POTION, 1);
  fresh.sdk.send(C2S.useItem, { requestId: "tk-use-2", itemTypeId: POTION });
  await until(() => fresh.answers.some((a) => a.msg?.requestId === "tk-use-2"), "ตอบการใช้ยาครั้งที่สอง");
  assert.equal(fresh.answers.find((a) => a.msg?.requestId === "tk-use-2")!.msg.reason, "cooldown");
  assert.equal(useSave.calls(), 1, "ไม่บันทึกการใช้ยาเพิ่ม");
});

test("สองหน้าสลับกันเปิด 5 ครั้ง: ตัวละครในห้องตัวเดียวเสมอ หน้าก่อนหน้าถูกตัดทุกครั้ง ทะเบียนไม่ค้าง ไม่มีข้อผิดพลาดค้าง", async () => {
  const { room } = await makeRoom(colyseus, { slimes: [], spawn: FIELD_SPAWN });
  const KEY = "takeover-key-alternate";
  const unhandled: unknown[] = [];
  const onUnhandled = (reason: unknown) => unhandled.push(reason);
  process.on("unhandledRejection", onUnhandled);
  try {
    const pages: Page[] = [];
    for (let i = 0; i < 5; i++) {
      pages.push(await open(room, KEY));
      assert.equal(room.state.players.size, 1, `เปิดครั้งที่ ${i + 1}: ตัวละครตัวเดียว`);
    }
    for (const p of pages.slice(0, 4)) await movedAway(p);
    const last = pages[4]!;
    await sleep(50);
    assert.equal(last.closedWith, null, "หน้าล่าสุดยังเล่นอยู่");
    assert.equal(room.state.players.size, 1);
    const me = room.state.players.get(last.sessionId)!;
    assert.equal(me.disconnected, false);
    assert.equal(getPresence().where(me.id)?.roomId, room.roomId);
    await last.sdk.leave();
    await until(() => room.state.players.size === 0, "ออกแล้วห้องว่าง");
    await until(() => getPresence().where(me.id) === undefined, "ทะเบียนว่าง");
    await sleep(50);
  } finally {
    process.off("unhandledRejection", onUnhandled);
  }
  assert.deepEqual(unhandled, []);
});

test("ทุ่งทุกห้อง (Hollowwood และทุ่งตะวันตก) ใช้ onJoin onDrop onLeave ของ FieldRoom: รับช่วงแบบเดียวกัน", () => {
  for (const R of [HollowwoodRoom, ForestStairsRoom, WatchtowerRoom, CaravanCampRoom, WindmillBluffRoom, AmberRootRoom, CrystalCavernRoom]) {
    for (const hook of ["onJoin", "onDrop", "onLeave"] as const) {
      assert.equal(R.prototype[hook], FieldRoom.prototype[hook], `${R.name}.${hook}`);
    }
  }
});

// ---------- เมือง ----------

test("เมือง: รับช่วงตอนซื้อยายังบันทึกไม่เสร็จ: ตำแหน่งเดิม ซื้อครั้งเดียว กระเป๋าไปหน้าใหม่ ส่งซ้ำได้ผลเดิม", async () => {
  const town = await townRoom({ layout: NEAR_SELLER });
  const KEY = "takeover-key-buy";
  const id = await playerIn(KEY, TOWN_MAP_ID);
  await give(id, COIN, 50);
  const old = await open(town, KEY);
  await until(() => old.inventories.length > 0, "ได้กระเป๋าตอนเข้าเมือง");
  const buySave = gate("items", "buy");
  old.sdk.send(C2S.buy, { requestId: "tk-buy", npcId: SELLER.id, itemTypeId: POTION, qty: 1 });
  await until(() => buySave.calls() === 1, "การซื้อรอบันทึก");
  const me = town.state.players.get(old.sessionId)!;
  const at = { x: me.x, y: me.y, level: me.level, exp: me.exp };

  const fresh = await open(town, KEY);
  await movedAway(old);
  assert.equal(town.state.players.size, 1, "ตัวละครในเมืองตัวเดียว");
  const live = town.state.players.get(fresh.sessionId)!;
  assert.deepEqual({ x: live.x, y: live.y, level: live.level, exp: live.exp }, at, "รับตำแหน่งเดิม");
  buySave.open();
  await until(() => lastBag(fresh, POTION) === 1, "กระเป๋าหลังซื้อไปหน้าใหม่");
  const bag = await services.save.getInventory(id);
  assert.deepEqual([qtyOf(bag, POTION), qtyOf(bag, COIN)], [1, 50 - PRICE], "ซื้อครั้งเดียว หักเงินครั้งเดียว");

  // หน้าใหม่ส่ง requestId เดิมซ้ำ: ผลเดิม (งานเดิมติดมากับตัวละคร) ไม่บันทึกเพิ่ม
  fresh.sdk.send(C2S.buy, { requestId: "tk-buy", npcId: SELLER.id, itemTypeId: POTION, qty: 1 });
  await until(() => fresh.answers.some((a) => a.type === S2C.buyResult), "ตอบคำขอซื้อซ้ำ");
  assert.equal(fresh.answers.find((a) => a.type === S2C.buyResult)!.msg.ok, true);
  assert.equal(buySave.calls(), 1, "ไม่บันทึกการซื้อเพิ่ม");
  const after = await services.save.getInventory(id);
  assert.deepEqual([qtyOf(after, POTION), qtyOf(after, COIN)], [1, 50 - PRICE]);
});

test("เล่นอยู่เมือง เปิดหน้าใหม่ที่ทุ่งโดยไม่มีตั๋ว: ถูกส่งไปเมือง (หน้าเก่ายังเล่นต่อ) · เข้าเมืองแล้วรับช่วง หน้าเก่าถูกตัด", async () => {
  const town = await townRoom();
  const { room: field } = await makeRoom(colyseus, { slimes: [], spawn: FIELD_SPAWN });
  const KEY = "takeover-key-cross";
  const id = await playerIn(KEY, TOWN_MAP_ID);
  const old = await open(town, KEY);
  assert.deepEqual(await redirected(open(field, KEY)), { reason: "in-other-room", mapId: TOWN_MAP_ID, roomName: ROOM_TOWN });
  await sleep(50);
  assert.equal(old.closedWith, null, "ทุ่งไม่แย่งตัวละครจากเมือง");
  const fresh = await open(town, KEY);
  await movedAway(old);
  assert.equal(town.state.players.size, 1);
  assert.equal(field.state.players.size, 0);
  assert.equal(town.state.players.get(fresh.sessionId)!.id, id);
  assert.equal(getPresence().where(id)?.roomId, town.roomId);
});

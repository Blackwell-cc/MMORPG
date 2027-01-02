// อุปกรณ์ขั้น B ผ่านห้องจริง + SQLite จริง · เพิ่มโดย Session B 14 ธันวาคม 2026
// เมือง: สวม · ถอด · สลับ · เลเวลไม่ถึง · กระเป๋าเต็ม · ส่งซ้ำ · ขายของที่สวมไม่ได้ · ผิดรูป · ไม่มีบริการ
// ทุ่ง: สวมได้ · ล้มอยู่ = dead · ปิดเปิดเซิร์ฟเวอร์แล้วของที่สวมอยู่ครบ requestId เดิมได้ผลเดิม
// ช่อง เลเวล ราคาเป็นค่าทดลอง ยังไม่อนุมัติ · เทสต์อ่านจากตาราง
import { test, after, before, afterEach } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join as joinPath } from "node:path";
import type { ColyseusTestServer } from "@colyseus/testing";
import type { Room as SdkRoom } from "@colyseus/sdk";
import { C2S, FIRST_MAP, S2C, type EquipResult, type InventorySnapshot, type ItemStack, type RejectedEvent, type SellResult } from "@upclass/shared";
import { equipmentOf } from "@upclass/shared/data/equipment.ts";
import { ITEM } from "@upclass/shared/data/items.ts";
import { TOWN_01, type MapLayout } from "@upclass/shared/data/maps.ts";
import { NPC_BY_ID } from "@upclass/shared/data/npcs.ts";
import { ROOM_TOWN, TOWN_MAP_ID } from "@upclass/shared/data/world.ts";
import { setTrialClasses } from "../../src/trial-classes.ts";
import { playtestIdentity } from "../../src/rooms/mage.ts";
import { createServer } from "../../src/app.ts";
import { createEquipmentService } from "../../src/items/equipment-service.ts";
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

const dir = mkdtempSync(joinPath(tmpdir(), "upclass-equip-room-"));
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

const SWORD = ITEM.travelerSword;
const SWORD2 = ITEM.trackerSword; // เลเวลต่ำสุด 5 · ช่องเดียวกับ SWORD (สลับได้)
const SHIELD = ITEM.travelerShield;
const CAP = ITEM.leatherCap;
const JELLY = ITEM.slimeJelly;
const TRADER = NPC_BY_ID.get("town-buyer")!;
const NEAR_TRADER: MapLayout = { ...TOWN_01, spawn: { x: TRADER.x, y: TRADER.y, clearRadius: 0 } };
const FIELD = { slimes: [{ x: 3000, y: 3000 }], spawn: { x: 1000, y: 800 } };

type Answer = { type: string; msg: EquipResult | RejectedEvent | SellResult };
interface Client {
  sdk: SdkRoom;
  playerId: string;
  answers: Answer[];
  inventories: InventorySnapshot[];
}

function watch(sdk: SdkRoom, playerId: string): Client {
  const c: Client = { sdk, playerId, answers: [], inventories: [] };
  for (const type of [S2C.equipResult, S2C.rejected, S2C.sellResult]) sdk.onMessage(type, (msg: Answer["msg"]) => c.answers.push({ type, msg }));
  sdk.onMessage(S2C.inventory, (m: InventorySnapshot) => c.inventories.push(m));
  for (const type of [S2C.quest, S2C.transfer, S2C.action, S2C.hit, S2C.reward, S2C.pickupResult, S2C.interaction]) sdk.onMessage(type, () => {});
  return c;
}

async function enterTown(playerKey: string, overrides: TownRoomOverrides = {}, trial: { mageTrial?: boolean; archerTrial?: boolean } = {}): Promise<{ room: TownRoom; c: Client; me: { level: number } }> {
  const clock: ManualClock = { t: 3_000_000 };
  configureTownRoom({ manualClock: clock, random: () => 0.5, playerSpawnJitter: 0, ...overrides });
  const room = (await colyseus.createRoom(ROOM_TOWN, {})) as unknown as TownRoom;
  const { playerId } = await services.save.loadOrCreatePlayer(playtestIdentity(playerKey, trial).playerKey, "Smith");
  await services.world.setLastMap(playerId, TOWN_MAP_ID);
  const sdk = (await colyseus.sdk.joinById(room.roomId, { ...trial, playerKey, name: "Smith" })) as SdkRoom;
  const c = watch(sdk, playerId);
  await (sdk as any).waitForInitialState();
  await until(() => c.inventories.length > 0, "ได้กระเป๋าตอนเข้าเมือง");
  return { room, c, me: room.state.players.get(sdk.sessionId)! };
}

async function enterField(playerKey: string, trial: { mageTrial?: boolean; archerTrial?: boolean } = {}): Promise<{ room: FieldRoom; c: Client; me: any }> {
  const { room } = await makeRoom(colyseus, FIELD);
  const { playerId } = await services.save.loadOrCreatePlayer(playtestIdentity(playerKey, trial).playerKey, "User");
  const sdk = (await colyseus.sdk.joinById(room.roomId, { ...trial, playerKey, name: "User" })) as SdkRoom;
  const c = watch(sdk, playerId);
  await (sdk as any).waitForInitialState();
  await until(() => c.inventories.length > 0, "ได้กระเป๋าตอนเข้าทุ่ง");
  return { room, c, me: room.state.players.get(sdk.sessionId)! };
}

async function ask<T extends Answer["msg"]>(c: Client, type: string, msg: unknown): Promise<{ type: string; msg: T }> {
  const before = c.answers.length;
  c.sdk.send(type, msg);
  await until(() => c.answers.length > before, `คำตอบของ ${type}`);
  return c.answers[before] as { type: string; msg: T };
}
const equip = (c: Client, requestId: string, stackId: unknown) => ask<EquipResult>(c, C2S.equip, { requestId, stackId });
const unequip = (c: Client, requestId: string, slot: unknown) => ask<EquipResult>(c, C2S.unequip, { requestId, slot });

let seq = 0;
/** ให้ของ 1 ชิ้นแล้วคืนรหัสกอง */
async function give(playerId: string, itemTypeId: string): Promise<string> {
  const before = new Set((await services.save.getInventory(playerId)).map((s) => s.stackId));
  const [drop] = services.loot.spawnDrops({ monsterId: "m", x: 0, y: 0, topDamagePlayerId: playerId, now: 0, drops: [{ itemTypeId, qty: 1 }] });
  const got = await services.loot.pickup({ requestId: `equip-room-give-${++seq}`, playerId, playerX: 0, playerY: 0, dropId: drop!.dropId, now: 1 });
  assert.equal(got.ok, true);
  return (await services.save.getInventory(playerId)).find((s) => !before.has(s.stackId))!.stackId;
}
const bagOf = (playerId: string) => services.save.getInventory(playerId);
const stackIds = (bag: ItemStack[]) => bag.map((s) => s.stackId);
const strip = <T extends object>(m: T) => ({ ...m, inventory: undefined });

test("ข้อมูลทดลอง: ดาบนักเดินทางช่องมือขวาเลเวล 1 · ดาบพรานป่าเลเวล 5", () => {
  assert.deepEqual([equipmentOf(SWORD)?.slot, equipmentOf(SWORD)?.minLevel], ["right-hand", 1]);
  assert.equal(equipmentOf(SWORD2)?.minLevel, 5);
});

test("สวมในเมือง: สำเร็จ ออกจากกระเป๋า คำตอบมีกระเป๋าและ equipped แล้วส่ง S2C.inventory ตาม (มี equipped) · ไม่ต้องอยู่ใกล้ร้าน", async () => {
  const { c } = await enterTown("equip-town-ok");
  const sword = await give(c.playerId, SWORD);
  const jelly = await give(c.playerId, JELLY);
  const invBefore = c.inventories.length;
  const { type, msg } = await equip(c, "e1", sword);
  assert.equal(type, S2C.equipResult);
  assert.deepEqual(strip(msg), strip({ requestId: "e1", ok: true, slot: "right-hand", inventory: { stacks: [] } }));
  assert.deepEqual(stackIds(msg.inventory.stacks), [jelly]);
  assert.deepEqual(msg.inventory.equipped, [{ slot: "right-hand", stackId: sword, itemTypeId: SWORD }]);
  await until(() => c.inventories.length > invBefore, "S2C.inventory หลังสวม");
  assert.deepEqual(c.inventories.at(-1)!.equipped, msg.inventory.equipped);
  assert.deepEqual(stackIds(c.inventories.at(-1)!.stacks), [jelly]);
  await c.sdk.leave();
});

test("ถอด: ได้ของกลับด้วยรหัสเดิม · ช่องว่าง = slot-empty · ช่องผิดรูป = slot-empty · ไม่มีอะไรเปลี่ยน", async () => {
  const { c } = await enterTown("equip-town-off");
  const sword = await give(c.playerId, SWORD);
  await equip(c, "o1", sword);
  const off = (await unequip(c, "o2", "right-hand")).msg;
  assert.equal(off.ok, true);
  assert.equal(off.slot, "right-hand");
  assert.deepEqual(off.inventory.equipped, []);
  assert.deepEqual(stackIds(off.inventory.stacks), [sword]);
  const empty = (await unequip(c, "o3", "right-hand")).msg;
  assert.deepEqual([empty.ok, empty.reason], [false, "slot-empty"]);
  assert.equal((await unequip(c, "o4", "accessory-1")).msg.reason, "slot-empty");
  assert.equal((await unequip(c, "o5", 42)).msg.reason, "slot-empty");
  assert.deepEqual(stackIds(await bagOf(c.playerId)), [sword]);
  await c.sdk.leave();
});

test("สลับ: ช่องมีของแล้วสวมชิ้นใหม่ ของเดิมกลับกระเป๋า (เลเวลถึงแล้วจึงสวมดาบพรานป่าได้)", async () => {
  const { c, me } = await enterTown("equip-town-swap");
  me.level = 5;
  const a = await give(c.playerId, SWORD);
  const b = await give(c.playerId, SWORD2);
  await equip(c, "s1", a);
  const swapped = (await equip(c, "s2", b)).msg;
  assert.equal(swapped.ok, true);
  assert.deepEqual(swapped.inventory.equipped, [{ slot: "right-hand", stackId: b, itemTypeId: SWORD2 }]);
  assert.deepEqual(stackIds(swapped.inventory.stacks), [a]);
  await c.sdk.leave();
});

test("เลเวลไม่ถึง: level-too-low ไม่มีอะไรเปลี่ยน · ส่ง requestId เดิมซ้ำได้ผลเดิม (ห้องจำผล) · เลเวลถึงแล้วคำขอใหม่สวมได้", async () => {
  const { c, me } = await enterTown("equip-town-level");
  const sword = await give(c.playerId, SWORD2);
  const low = (await equip(c, "lv1", sword)).msg;
  assert.deepEqual([low.ok, low.reason], [false, "level-too-low"]);
  assert.deepEqual(low.inventory.equipped, []);
  assert.deepEqual(stackIds(await bagOf(c.playerId)), [sword]);
  me.level = 5;
  assert.equal((await equip(c, "lv1", sword)).msg.reason, "level-too-low", "ห้องจำผลของ requestId เดิม");
  assert.equal((await equip(c, "lv2", sword)).msg.ok, true);
  await c.sdk.leave();
});

test("ไม่มีกอง / ของไม่ใช่อุปกรณ์ / รหัสไม่ใช่ข้อความ: not-found · not-equippable · ไม่มีอะไรเปลี่ยน", async () => {
  const { c } = await enterTown("equip-town-bad");
  const jelly = await give(c.playerId, JELLY);
  assert.equal((await equip(c, "b1", "no-such")).msg.reason, "not-found");
  assert.equal((await equip(c, "b2", 7)).msg.reason, "not-found");
  assert.equal((await equip(c, "b3", jelly)).msg.reason, "not-equippable");
  assert.deepEqual(stackIds(await bagOf(c.playerId)), [jelly]);
  await c.sdk.leave();
});

test("กระเป๋าเต็ม: สลับ/ถอดไม่ได้ = bag-full ไม่มีอะไรเปลี่ยน · มีที่แล้วคำขอใหม่สำเร็จ", async () => {
  const real = getServices();
  setServices({ ...real, equipment: createEquipmentService(services.save, { bag: { maxBagStacks: 1 } }) });
  try {
    const { c, me } = await enterTown("equip-town-full");
    me.level = 5;
    const a = await give(c.playerId, SWORD);
    assert.equal((await equip(c, "f1", a)).msg.ok, true);
    const jelly = await give(c.playerId, JELLY); // กระเป๋า 1 กอง = เต็ม (เพดาน 1)
    const off = (await unequip(c, "f2", "right-hand")).msg;
    assert.deepEqual([off.ok, off.reason], [false, "bag-full"]);
    const b = await give(c.playerId, SWORD2); // กระเป๋า 2 กอง เกินเพดาน: สลับไม่มีที่ให้ของเดิม
    const swap = (await equip(c, "f3", b)).msg;
    assert.deepEqual([swap.ok, swap.reason], [false, "bag-full"]);
    assert.deepEqual(swap.inventory.equipped, [{ slot: "right-hand", stackId: a, itemTypeId: SWORD }]);
    assert.deepEqual(new Set(stackIds(await bagOf(c.playerId))), new Set([jelly, b]));
    await services.save.commitSale({ requestId: "free", playerId: c.playerId, npcId: "town-buyer", itemTypeId: JELLY, qty: 1, unitPrice: 2 });
    await services.save.commitSale({ requestId: "free2", playerId: c.playerId, npcId: "town-buyer", itemTypeId: SWORD2, qty: 1, unitPrice: 2 });
    assert.equal((await unequip(c, "f4", "right-hand")).msg.ok, true, "มีที่แล้ว");
    await c.sdk.leave();
  } finally {
    setServices(real);
  }
});

test("ส่งซ้ำ: requestId เดิม 4 ครั้งติดกันได้ผลเดิม สวมครั้งเดียว · ส่งอีกหลังถอดก็ไม่สวมกลับ", async () => {
  const { c } = await enterTown("equip-town-dup");
  const sword = await give(c.playerId, SWORD);
  const before = c.answers.length;
  for (let i = 0; i < 4; i++) c.sdk.send(C2S.equip, { requestId: "dup", stackId: sword });
  await until(() => c.answers.length >= before + 4, "คำตอบ 4 ครั้ง");
  const replies = c.answers.slice(before).map((a) => strip(a.msg as EquipResult));
  for (const r of replies) assert.deepEqual(r, replies[0]);
  assert.equal((replies[0] as unknown as EquipResult).ok, true);
  assert.deepEqual(await bagOf(c.playerId), []);
  await unequip(c, "dup-off", "right-hand");
  assert.deepEqual(strip((await equip(c, "dup", sword)).msg), replies[0]);
  assert.deepEqual(stackIds(await bagOf(c.playerId)), [sword], "ไม่สวมกลับ");
  await c.sdk.leave();
});

test("ขายของที่สวมอยู่ไม่ได้: ร้านรับซื้อตอบ not-enough · ของยังสวมอยู่ · ถอดแล้วขายได้", async () => {
  const { c } = await enterTown("equip-town-sell", { layout: NEAR_TRADER });
  const sword = await give(c.playerId, SWORD);
  await equip(c, "x1", sword);
  const sale = await ask<SellResult>(c, C2S.sell, { requestId: "x2", npcId: TRADER.id, itemTypeId: SWORD, qty: 1 });
  assert.equal(sale.msg.ok, false);
  assert.equal(sale.msg.reason, "not-enough");
  assert.deepEqual(sale.msg.inventory.equipped, [{ slot: "right-hand", stackId: sword, itemTypeId: SWORD }]);
  await unequip(c, "x3", "right-hand");
  assert.equal((await ask<SellResult>(c, C2S.sell, { requestId: "x4", npcId: TRADER.id, itemTypeId: SWORD, qty: 1 })).msg.ok, true);
  await c.sdk.leave();
});

test("คำขอผิดรูปและไม่มีบริการ: ไม่มี requestId = bad-request · ไม่มี equipment = item-unavailable", async () => {
  const { c } = await enterTown("equip-town-malformed");
  const bad = await ask<RejectedEvent>(c, C2S.equip, { stackId: "x" });
  assert.equal(bad.type, S2C.rejected);
  assert.equal((bad.msg as RejectedEvent).reason, "bad-request");
  assert.equal(((await ask<RejectedEvent>(c, C2S.unequip, { slot: "head" })).msg as RejectedEvent).reason, "bad-request");
  await c.sdk.leave();

  const real = getServices();
  setServices({ ...real, equipment: undefined });
  try {
    const noSvc = await enterTown("equip-town-nosvc");
    const r = await ask<RejectedEvent>(noSvc.c, C2S.equip, { requestId: "n1", stackId: "x" });
    assert.deepEqual(r.msg, { requestId: "n1", reason: "item-unavailable" });
    assert.deepEqual(noSvc.c.inventories.at(-1)!.equipped, [], "ไม่มีบริการ = equipped ว่าง");
    await noSvc.c.sdk.leave();
  } finally {
    setServices(real);
  }
});

test("ทุ่ง: สวมและถอดได้ · ล้มอยู่ = dead ไม่มีอะไรเปลี่ยน · ลุกแล้วคำขอใหม่สำเร็จ", async () => {
  const { c, me } = await enterField("equip-field");
  const cap = await give(c.playerId, CAP);
  me.hp = 0;
  const dead = (await equip(c, "d1", cap)).msg;
  assert.deepEqual([dead.ok, dead.reason], [false, "dead"]);
  assert.deepEqual(stackIds(await bagOf(c.playerId)), [cap]);
  me.hp = me.maxHp;
  const ok = (await equip(c, "d1b", cap)).msg;
  assert.deepEqual([ok.ok, ok.slot], [true, "head"]);
  assert.deepEqual(ok.inventory.equipped, [{ slot: "head", stackId: cap, itemTypeId: CAP }]);
  me.hp = 0;
  assert.equal((await unequip(c, "d2", "head")).msg.reason, "dead");
  me.hp = me.maxHp;
  assert.equal((await unequip(c, "d2b", "head")).msg.ok, true);
  assert.deepEqual(stackIds(await bagOf(c.playerId)), [cap]);
  await c.sdk.leave();
});

test("ปิดเปิดเซิร์ฟเวอร์: ของที่สวมยังอยู่ครบ เข้าห้องแล้วกระเป๋ามี equipped · requestId เดิมได้ผลเดิม ไม่สวมซ้ำ", async () => {
  const KEY = "equip-restart";
  const town = await enterTown(KEY);
  const sword = await give(town.c.playerId, SWORD);
  const shield = await give(town.c.playerId, SHIELD);
  const first = strip((await equip(town.c, "r1", sword)).msg);
  await equip(town.c, "r2", shield);
  await town.c.sdk.leave();

  await colyseus.cleanup();
  await services.save.close();
  services = createDurableServices(file);
  setServices(services);

  const { playerId } = await services.save.loadOrCreatePlayer(KEY, "Smith");
  assert.deepEqual(await bagOf(playerId), []);
  await services.world.setLastMap(playerId, TOWN_MAP_ID);
  const again = await enterTown(KEY);
  assert.deepEqual(
    again.c.inventories.at(-1)!.equipped,
    [{ slot: "right-hand", stackId: sword, itemTypeId: SWORD }, { slot: "left-hand", stackId: shield, itemTypeId: SHIELD }],
  );
  assert.deepEqual(strip((await equip(again.c, "r1", sword)).msg), first);
  assert.deepEqual(await bagOf(playerId), []);
  await again.c.sdk.leave();
  await services.world.setLastMap(playerId, FIRST_MAP.id);
  const field = await enterField(KEY);
  assert.equal(field.c.inventories.at(-1)!.equipped!.length, 2, "ทุ่งก็ส่ง equipped ตอนเข้า");
  await field.c.sdk.leave();
});

for (const zone of ["town", "field"] as const) {
  for (const role of ["mage", "archer", "warrior"] as const) {
    test(`G7.61 ${zone} ${role}: common outfit and protected hand slots`, async () => {
      const before = setTrialClasses(true);
      const trial = { mageTrial: role === "mage", archerTrial: role === "archer" };
      const key = `fit-${zone}-${role}`;
      try {
        const room = zone === "town" ? await enterTown(key, {}, trial) : await enterField(key, trial);
        const { c } = room;
        try {
          const state = room.room.state.players.get(c.sdk.sessionId)!;
          assert.equal(state.mageTrial, trial.mageTrial);
          assert.equal(state.archerTrial, trial.archerTrial);
          for (const id of [CAP, ITEM.travelerOutfit, ITEM.travelerPants]) {
            const stack = await give(c.playerId, id);
            assert.equal((await equip(c, "wear-" + stack, stack)).msg.ok, true);
            assert.equal(state.gear.get(equipmentOf(id)!.slot), id);
          }
          for (const id of [SHIELD, SWORD]) {
            const stackId = await give(c.playerId, id);
            const slot = equipmentOf(id)!.slot;
            const reply = (await ask<EquipResult>(c, C2S.equip, {
              requestId: "hand-" + stackId, stackId, role: "warrior", mageTrial: false, archerTrial: false,
            })).msg;
            const allowed = role === "warrior";
            assert.equal(reply.ok, allowed);
            if (!allowed) assert.equal(reply.reason, "not-equippable");
            assert.equal(stackIds(await bagOf(c.playerId)).includes(stackId), !allowed);
            assert.equal(state.gear.get(slot), allowed ? id : undefined);
            assert.equal(reply.inventory.equipped?.some(e => e.stackId === stackId), allowed);
          }
          assert.equal(state.gear.size, role === "warrior" ? 5 : 3);
        } finally { await c.sdk.leave(); }
      } finally { setTrialClasses(before); }
    });
  }
}

test("G7.61 old Mage shield is inactive, removable and cannot be re-equipped", async () => {
  const previous = setTrialClasses(true);
  try {
    const key = "legacy-mage";
    const trial = { mageTrial: true };
    const { playerId } = await services.save.loadOrCreatePlayer(playtestIdentity(key, trial).playerKey, "User");
    const stackId = await give(playerId, SHIELD);
    const legacy = await services.equipment!.answer({ requestId: "legacy", playerId, kind: "equip", stackId, role:"warrior", level: 1, dead: false });
    assert.equal(legacy.ok, true);
    const { c, me } = await enterField(key, trial);
    try {
      assert.equal(me.gear.has("left-hand"), false);
      assert.equal(c.inventories.at(-1)?.equipped?.[0]?.stackId, stackId);
      const cloth = await give(playerId, CAP);
      assert.equal((await equip(c, "wear-cap", cloth)).msg.ok, true);
      assert.equal(me.gear.has("left-hand"), false);
      assert.equal((await unequip(c, "safe-remove", "left-hand")).msg.ok, true);
      assert.equal((await equip(c, "retry", stackId)).msg.reason, "not-equippable");
      assert.deepEqual(stackIds(await bagOf(playerId)), [stackId]);
    } finally { await c.sdk.leave(); }
  } finally { setTrialClasses(previous); }
});

test("G7.14 แหวนอำพันที่มีอยู่ในกระเป๋า: Lv.5 สวมช่องเครื่องประดับได้ HP สูงสุดขึ้น แหวนสองวงสลับกัน ถอดแล้วค่ากลับ", async () => {
  const { c, me } = await enterTown("equip-amber-ring");
  const live = me as unknown as { level: number; maxHp: number };
  const ring = await give(c.playerId, ITEM.amberRing);
  const second = await give(c.playerId, ITEM.amberRing);
  live.level = 4;
  assert.equal((await equip(c, "ar1", ring)).msg.ok, false);
  live.level = 5;
  const on = (await equip(c, "ar2", ring)).msg;
  assert.equal(on.ok, true);
  assert.deepEqual(on.inventory.equipped, [{ slot: "accessory-1", stackId: ring, itemTypeId: ITEM.amberRing }]);
  await new Promise((r) => setTimeout(r, 150));
  const worn = live.maxHp;
  // (G7.205) วงที่สองลงช่อง 2 · เลือกช่อง 1 เอง = แทนวงแรก
  const both = (await equip(c, "ar3", second)).msg;
  assert.deepEqual(both.inventory.equipped!.map((e) => [e.slot, e.stackId]), [["accessory-1", ring], ["accessory-2", second]]);
  await until(() => live.maxHp === worn + 25, "สองวงได้ HP สองเท่า");
  assert.equal((await unequip(c, "ar3b", "accessory-2")).msg.ok, true);
  const swapped = (await ask<EquipResult>(c, C2S.equip, { requestId: "ar3c", stackId: second, slot: "accessory-1" })).msg;
  assert.deepEqual([swapped.ok, swapped.inventory.equipped![0]!.stackId, stackIds(swapped.inventory.stacks)], [true, second, [ring]]);
  await until(() => live.maxHp === worn, "เหลือวงเดียว");
  assert.equal((await unequip(c, "ar4", "accessory-1")).msg.ok, true);
  await until(() => live.maxHp <= worn - 25, `ถอดแล้ว HP สูงสุดลดจาก ${worn}`);
  const bare = live.maxHp;
  assert.equal((await equip(c, "ar5", second)).msg.ok, true);
  await until(() => live.maxHp === worn, `ใส่ใหม่ได้ ${worn} จาก ${bare}`);
  assert.equal((await unequip(c, "ar6", "accessory-1")).msg.ok, true);
  assert.deepEqual(stackIds(await bagOf(c.playerId)).sort(), [ring, second].sort());
  await c.sdk.leave();
});

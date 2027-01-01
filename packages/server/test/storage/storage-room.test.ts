// คลัง N10 ผ่านห้องจริง + SQLite จริง · เพิ่มโดย will 14 ธันวาคม 2026
// เมือง: คุยกับเจ้าหน้าที่คลังได้ของในคลัง · ฝาก/ถอนในระยะ · ไกลเกิน = too-far · NPC ผิด = not-storage · ส่งซ้ำ = ผลเดิม
//   requestId ผิดรูป = bad-request · ไม่มีบริการ = storage-unavailable · ถือตั๋วย้ายแมพไม่ได้ทดสอบที่นี่ (กติกาเดียวกับสวม/ถอด)
// ทุ่ง: ฝาก/ถอน = not-here
// จำนวนช่อง (STORAGE_SLOTS) เป็นค่าทดลอง รอเจ้าของ · เทสต์อ่านจากค่าคงที่
import { test, after, before, afterEach } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join as joinPath } from "node:path";
import type { ColyseusTestServer } from "@colyseus/testing";
import type { Room as SdkRoom } from "@colyseus/sdk";
import { C2S, S2C, type InteractionEvent, type InventorySnapshot, type RejectedEvent, type StorageResult } from "@upclass/shared";
import { ITEM } from "@upclass/shared/data/items.ts";
import { TOWN_01, type MapLayout } from "@upclass/shared/data/maps.ts";
import { NPC_BY_ID, TALK_RANGE } from "@upclass/shared/data/npcs.ts";
import { STORAGE_NPC_ID, STORAGE_SLOTS } from "@upclass/shared/data/storage.ts";
import { TOWN_V69_MARKERS } from "@upclass/shared/data/town-v69.generated.ts";
import { ROOM_TOWN, TOWN_MAP_ID } from "@upclass/shared/data/world.ts";
import { distance } from "@upclass/shared/rules/geometry.ts";
import { createServer } from "../../src/app.ts";
import { createDurableServices, type DurableServices } from "../../src/persistence/index.ts";
import type { ManualClock } from "../../src/rooms/config.ts";
import { resetFieldRoomConfig } from "../../src/rooms/config.ts";
import { getServices, setServices } from "../../src/services.ts";
import { configureTownRoom, resetTownRoomConfig, type TownRoomOverrides } from "../../src/town/config.ts";
import { resetPresence } from "../../src/world/presence.ts";
import { resetTransferDesk } from "../../src/world/transfer-desk.ts";
import { bootFreePort } from "../rooms/boot-free-port.ts";
import { makeRoom, until } from "../rooms/helpers.ts";

const dir = mkdtempSync(joinPath(tmpdir(), "upclass-storage-room-"));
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

const JELLY = ITEM.slimeJelly;
const CLERK = NPC_BY_ID.get(STORAGE_NPC_ID)!;
const NEAR_CLERK: MapLayout = { ...TOWN_01, spawn: { x: CLERK.x, y: CLERK.y, clearRadius: 0 } };

type Msg = StorageResult | RejectedEvent | InteractionEvent;
interface Client {
  sdk: SdkRoom;
  playerId: string;
  answers: { type: string; msg: Msg }[];
  inventories: InventorySnapshot[];
}

function watch(sdk: SdkRoom, playerId: string): Client {
  const c: Client = { sdk, playerId, answers: [], inventories: [] };
  for (const type of [S2C.storageResult, S2C.rejected, S2C.interaction]) sdk.onMessage(type, (msg: Msg) => c.answers.push({ type, msg }));
  sdk.onMessage(S2C.inventory, (m: InventorySnapshot) => c.inventories.push(m));
  for (const type of [S2C.quest, S2C.transfer, S2C.action, S2C.hit, S2C.reward, S2C.pickupResult, S2C.growth]) sdk.onMessage(type, () => {});
  return c;
}

async function enterTown(playerKey: string, overrides: TownRoomOverrides = {}) {
  const clock: ManualClock = { t: 3_000_000 };
  configureTownRoom({ manualClock: clock, random: () => 0.5, playerSpawnJitter: 0, ...overrides });
  const room = await colyseus.createRoom(ROOM_TOWN, {});
  const { playerId } = await services.save.loadOrCreatePlayer(playerKey, "Keeper");
  await services.world.setLastMap(playerId, TOWN_MAP_ID);
  const sdk = (await colyseus.sdk.joinById(room.roomId, { playerKey, name: "Keeper" })) as SdkRoom;
  const c = watch(sdk, playerId);
  await (sdk as any).waitForInitialState();
  await until(() => c.inventories.length > 0, "ได้กระเป๋าตอนเข้าเมือง");
  return { c, me: (room.state as any).players.get(sdk.sessionId) as { x: number; y: number } };
}

async function ask<T extends Msg>(c: Client, type: string, msg: unknown): Promise<{ type: string; msg: T }> {
  const before = c.answers.length;
  c.sdk.send(type, msg);
  await until(() => c.answers.length > before, `คำตอบของ ${type}`);
  return c.answers[before] as { type: string; msg: T };
}
const deposit = (c: Client, requestId: unknown, stackId: unknown, qty: unknown, npcId: unknown = CLERK.id) =>
  ask<StorageResult>(c, C2S.storageDeposit, { requestId, npcId, stackId, qty });
const withdraw = (c: Client, requestId: unknown, slot: unknown, qty: unknown, npcId: unknown = CLERK.id) =>
  ask<StorageResult>(c, C2S.storageWithdraw, { requestId, npcId, slot, qty });

let seq = 0;
async function give(playerId: string, itemTypeId: string, qty: number): Promise<string> {
  const before = new Set((await services.save.getInventory(playerId)).map((s) => s.stackId));
  const [drop] = services.loot.spawnDrops({ monsterId: "m", x: 0, y: 0, topDamagePlayerId: playerId, now: 0, drops: [{ itemTypeId, qty }] });
  const got = await services.loot.pickup({ requestId: `storage-room-give-${++seq}`, playerId, playerX: 0, playerY: 0, dropId: drop!.dropId, now: 1 });
  assert.equal(got.ok, true);
  return (await services.save.getInventory(playerId)).find((s) => !before.has(s.stackId))!.stackId;
}

test("NPC เจ้าหน้าที่คลัง: รหัส storage-clerk ยืนที่ป้าย \"เจ้าหน้าที่คลัง\" (merchant ที่ 4420, 2990) ไม่ใช่พ่อค้าตลาดที่รหัสป้ายซ้ำ", () => {
  assert.deepEqual({ id: CLERK.id, name: CLERK.name, role: CLERK.role, x: CLERK.x, y: CLERK.y, storage: CLERK.storage, shop: CLERK.shop }, {
    id: "storage-clerk", name: "เรน · เจ้าหน้าที่คลัง", role: "talk", x: 4420, y: 2990, storage: true, shop: undefined,
  });
  assert.equal(TOWN_V69_MARKERS.filter((m) => m.kind === "talk" && m.id === "merchant").length, 2, "รหัสป้าย merchant ซ้ำจริง จึงหาด้วยชื่อป้าย");
  assert.equal(CLERK.mapId, TOWN_MAP_ID);
});

test("เมือง: คุยกับเจ้าหน้าที่คลังได้ storage (kind talk) · ฝาก ถอน ในระยะ · คำตอบมีกระเป๋าและคลัง · สำเร็จส่ง S2C.inventory ตาม · ส่งซ้ำได้ผลเดิม", async () => {
  const { c } = await enterTown("storage-town", { layout: NEAR_CLERK });
  const j = await give(c.playerId, JELLY, 12);
  const talk = (await ask<InteractionEvent>(c, C2S.interact, { requestId: "talk-1", targetId: CLERK.id })).msg as InteractionEvent;
  assert.deepEqual([talk.kind, talk.targetId, talk.storage], ["talk", CLERK.id, { maxSlots: STORAGE_SLOTS, stacks: [] }]);

  const invBefore = c.inventories.length;
  const d = (await deposit(c, "dep-1", j, 5)).msg as StorageResult;
  assert.deepEqual([d.ok, d.kind, d.itemTypeId, d.qty], [true, "deposit", JELLY, 5]);
  assert.deepEqual(d.storage, { maxSlots: STORAGE_SLOTS, stacks: [{ slot: 0, itemTypeId: JELLY, qty: 5 }] });
  assert.deepEqual(d.inventory.stacks.map((s) => [s.stackId, s.qty]), [[j, 7]]);
  await until(() => c.inventories.length > invBefore, "S2C.inventory หลังฝาก");

  const again = (await deposit(c, "dep-1", j, 5)).msg as StorageResult;
  assert.deepEqual([again.ok, again.qty, again.storage.stacks], [true, 5, [{ slot: 0, itemTypeId: JELLY, qty: 5 }]], "ไม่ฝากซ้ำ");

  const w = (await withdraw(c, "wd-1", 0, 2)).msg as StorageResult;
  assert.deepEqual([w.ok, w.kind, w.qty, w.storage.stacks], [true, "withdraw", 2, [{ slot: 0, itemTypeId: JELLY, qty: 3 }]]);
  assert.deepEqual(w.inventory.stacks.map((s) => [s.stackId, s.qty]), [[j, 9]]);

  const talk2 = (await ask<InteractionEvent>(c, C2S.interact, { requestId: "talk-2", targetId: CLERK.id })).msg as InteractionEvent;
  assert.deepEqual(talk2.storage?.stacks, [{ slot: 0, itemTypeId: JELLY, qty: 3 }]);
  assert.deepEqual(await services.save.getStorage(c.playerId), [{ slot: 0, itemTypeId: JELLY, qty: 3 }]);
  await c.sdk.leave();
});

test("เมือง: ไกลเกิน TALK_RANGE = too-far (คุยก็ไม่ได้) · NPC อื่น = not-storage · จำนวนผิด = bad-qty · ไม่มีอะไรเปลี่ยน", async () => {
  const { c, me } = await enterTown("storage-far");
  assert.ok(distance(me, CLERK) > TALK_RANGE, "จุดเกิดปกติไกลจากเจ้าหน้าที่คลัง");
  const j = await give(c.playerId, JELLY, 4);
  const talk = await ask<RejectedEvent>(c, C2S.interact, { requestId: "far-talk", targetId: CLERK.id });
  assert.deepEqual([talk.type, (talk.msg as RejectedEvent).reason], [S2C.rejected, "too-far"]);
  const far = (await deposit(c, "far-1", j, 1)).msg as StorageResult;
  assert.deepEqual([far.ok, far.reason, far.qty], [false, "too-far", 0]);
  assert.equal((await withdraw(c, "far-2", 0, 1)).msg.reason, "too-far");
  for (const npcId of ["town-buyer", "nobody", 7, null]) {
    assert.equal(((await deposit(c, `npc-${String(npcId)}`, j, 1, npcId)).msg as StorageResult).reason, "not-storage", String(npcId));
  }
  me.x = CLERK.x;
  me.y = CLERK.y;
  assert.equal(((await deposit(c, "near-bad", j, 0)).msg as StorageResult).reason, "bad-qty");
  assert.deepEqual((await services.save.getInventory(c.playerId)).map((s) => s.qty), [4]);
  assert.deepEqual(await services.save.getStorage(c.playerId), []);
  // ห้องจำคำตอบต่อ requestId (แบบร้าน/สวมถอด): ส่ง far-1 ซ้ำในห้องเดิม = ผลเดิม · requestId ใหม่ในระยะทำได้
  assert.equal(((await deposit(c, "far-1", j, 1)).msg as StorageResult).reason, "too-far");
  assert.equal(((await deposit(c, "near-1", j, 1)).msg as StorageResult).ok, true);
  assert.deepEqual(await services.save.getStorage(c.playerId), [{ slot: 0, itemTypeId: JELLY, qty: 1 }]);
  await c.sdk.leave();
});

test("เมือง: requestId ผิดรูป = bad-request · ไม่มีบริการคลัง = storage-unavailable (คุยได้ ไม่มี storage)", async () => {
  const { c } = await enterTown("storage-bad", { layout: NEAR_CLERK });
  for (const requestId of [undefined, "", 5, "x".repeat(200)]) {
    const r = await deposit(c, requestId, "s", 1);
    assert.deepEqual([r.type, (r.msg as RejectedEvent).reason], [S2C.rejected, "bad-request"], String(requestId));
  }
  const real = getServices();
  setServices({ ...real, storage: undefined });
  try {
    const r = await withdraw(c, "no-service", 0, 1);
    assert.deepEqual([r.type, (r.msg as RejectedEvent).reason], [S2C.rejected, "storage-unavailable"]);
    const talk = (await ask<InteractionEvent>(c, C2S.interact, { requestId: "talk-no-service", targetId: CLERK.id })).msg as InteractionEvent;
    assert.deepEqual([talk.kind, "storage" in talk], ["talk", false]);
  } finally {
    setServices(real);
  }
  await c.sdk.leave();
});

test("ทุ่ง: ฝาก/ถอน = not-here (ห้องไม่ตัดการเชื่อมต่อ)", async () => {
  const { room } = await makeRoom(colyseus, { slimes: [{ x: 3000, y: 3000 }], spawn: { x: 1000, y: 800 } });
  const { playerId } = await services.save.loadOrCreatePlayer("storage-field", "Field");
  const sdk = (await colyseus.sdk.joinById(room.roomId, { playerKey: "storage-field", name: "Field" })) as SdkRoom;
  const c = watch(sdk, playerId);
  await (sdk as any).waitForInitialState();
  for (const type of [C2S.storageDeposit, C2S.storageWithdraw]) {
    const r = await ask<RejectedEvent>(c, type, { requestId: `field-${type}`, npcId: CLERK.id, stackId: "s", slot: 0, qty: 1 });
    assert.deepEqual([r.type, (r.msg as RejectedEvent).reason], [S2C.rejected, "not-here"], type);
  }
  await sdk.leave();
});

// (G8.19 แชมป์ 16 ธ.ค.) หน้าต่างคลังแบบ A: "ฝากทั้งหมด" = คำขอทีละกองเรียงกัน · กองล็อกไม่ย้าย · ออกแล้วเข้าห้องใหม่ส่งรหัสเดิมซ้ำ = ผลเดิม
test("เมือง: ฝากทีละกองแบบทั้งหมด · กองล็อก = locked ไม่ย้าย · ออกแล้วเข้าใหม่ส่งรหัสเดิมซ้ำไม่ย้ายซ้ำ · ยอดรวมเท่าเดิม", async () => {
  const first = await enterTown("storage-bulk-a", { layout: NEAR_CLERK });
  const p = first.c.playerId;
  const j = await give(p, JELLY, 20);
  const s1 = await give(p, ITEM.travelerSword, 1);
  const s2 = await give(p, ITEM.travelerSword, 1);
  const pot = await give(p, ITEM.hpPotionS, 7);
  assert.equal(await services.save.setLocked(p, s2, true), "ok");
  const totals = async () => {
    const all = [...(await services.save.getInventory(p)), ...(await services.save.getStorage(p))];
    const sum = new Map<string, number>();
    for (const s of all) if (s.itemTypeId !== ITEM.coin) sum.set(s.itemTypeId, (sum.get(s.itemTypeId) ?? 0) + s.qty);
    return [...sum.entries()].sort(([a], [b]) => a.localeCompare(b));
  };
  const before = await totals();
  await ask(first.c, C2S.interact, { requestId: "bulk-talk", targetId: CLERK.id });
  const order = [j, s1, s2, pot];
  const results: StorageResult[] = [];
  for (const [i, stackId] of order.entries()) {
    const inv = (await services.save.getInventory(p)).find((s) => s.stackId === stackId)!;
    results.push((await deposit(first.c, `bulk-${i}`, stackId, inv.qty)).msg as StorageResult);
  }
  assert.deepEqual(results.map((r) => [r.ok, r.reason ?? ""]), [[true, ""], [true, ""], [false, "locked"], [true, ""]]);
  assert.deepEqual((await services.save.getStorage(p)).map((s) => [s.itemTypeId, s.qty]), [[JELLY, 20], [ITEM.travelerSword, 1], [ITEM.hpPotionS, 7]]);
  assert.deepEqual((await services.save.getInventory(p)).filter((s) => s.itemTypeId !== ITEM.coin).map((s) => [s.stackId, s.locked === true]), [[s2, true]], "กองล็อกอยู่ในกระเป๋า");
  assert.deepEqual(await totals(), before);
  await first.c.sdk.leave();

  // ต่อใหม่ (ห้องใหม่ ผู้เล่นเดิม) แล้วส่งคำขอเดิมซ้ำทุกตัว เหมือนเครื่องผู้เล่นส่งซ้ำหลังหลุด
  const second = await enterTown("storage-bulk-a", { layout: NEAR_CLERK });
  assert.equal(second.c.playerId, p);
  const talk = (await ask<InteractionEvent>(second.c, C2S.interact, { requestId: "bulk-talk-2", targetId: CLERK.id })).msg as InteractionEvent;
  assert.equal(talk.storage?.stacks.length, 3, "คลังเดิมหลังเข้าใหม่");
  for (const [i, stackId] of order.entries()) {
    const again = (await deposit(second.c, `bulk-${i}`, stackId, 1)).msg as StorageResult;
    if (results[i]!.ok) assert.deepEqual([again.ok, again.itemTypeId, again.qty], [true, results[i]!.itemTypeId, results[i]!.qty], `bulk-${i} ผลเดิม`);
    else assert.equal(again.reason, "locked", "ยังล็อก = ยังไม่ย้าย");
  }
  assert.deepEqual(await totals(), before, "ส่งซ้ำแล้วยอดเท่าเดิม");
  assert.equal((await services.save.getStorage(p)).length, 3);
  // ถอนทั้งหมดกลับ ทีละช่อง
  for (const s of await services.save.getStorage(p)) assert.equal(((await withdraw(second.c, `back-${s.slot}`, s.slot, s.qty)).msg as StorageResult).ok, true);
  assert.deepEqual(await services.save.getStorage(p), []);
  assert.deepEqual(await totals(), before);
  await second.c.sdk.leave();
});

// G8.48: real room messages authorize both account access and moves at the clerk.
test("shared storage room: browser protocol unlock, deposit and withdraw only at clerk",async()=>{
  const {Accounts}=await import("../../src/auth/accounts.ts");
  const accounts=new Accounts(file);
  try{
    accounts.db.prepare("INSERT INTO login_accounts VALUES(?,?,?,?)").run("vault-room","vault-room","unused",Date.now());
    const key="account.vault-room.main";
    const p=await services.save.loadOrCreatePlayer(key,"VaultKeeper");
    accounts.db.prepare("UPDATE players SET name_chosen=1, level=30, job_id='warrior' WHERE player_id=?").run(p.playerId);
    const {c,me}=await enterTown(key,{layout:NEAR_CLERK});
    const stack=await give(c.playerId,JELLY,5);
    await services.save.refundCoins!(c.playerId,"vault-room-coins",10_000);
    try{
      const initial=(await ask<InteractionEvent>(c,C2S.interact,{requestId:"v-talk",targetId:CLERK.id})).msg as InteractionEvent;
      assert.equal(initial.storage?.account?.unlocked,false);assert.equal(initial.storage?.account?.level,30);
      const access=async(requestId:string,action:"start"|"unlock")=>(await ask<StorageResult>(c,C2S.storageAccountAccess,{npcId:CLERK.id,requestId,action})).msg as StorageResult;
      assert.equal((await access("v-start","start")).storage.account?.quest,1);
      assert.equal(((await deposit(c,"v-deposit",stack,1)).msg as StorageResult).storage.account?.quest,2);
      assert.equal(((await withdraw(c,"v-withdraw",0,1)).msg as StorageResult).storage.account?.quest,3);
      const unlocked=await access("v-unlock","unlock");assert.equal(unlocked.storage.account?.unlocked,true);assert.equal(unlocked.storage.account?.coins,0);
      const revision=unlocked.storage.account!.revision;
      const send=(requestId:string,qty:number)=>(ask<StorageResult>(c,C2S.storageDeposit,{requestId,npcId:CLERK.id,stackId:stack,qty,scope:"account",expectedRevision:revision}));
      assert.equal(((await send("v-share",3)).msg as StorageResult).storage.account?.stacks[0]?.qty,3);
      assert.equal(((await send("v-share",3)).msg as StorageResult).storage.account?.stacks[0]?.qty,3);
      assert.equal(((await send("v-stale",1)).msg as StorageResult).reason,"account-stale");
      me.x=CLERK.x+TALK_RANGE+20;me.y=CLERK.y;
      const far=(await ask<StorageResult>(c,C2S.storageWithdraw,{requestId:"v-far",npcId:CLERK.id,slot:0,qty:1,scope:"account",expectedRevision:revision+1})).msg as StorageResult;
      assert.equal(far.reason,"too-far");assert.equal(far.storage.account?.stacks[0]?.qty,3);
    }finally{await c.sdk.leave();}
  }finally{accounts.close();}
});

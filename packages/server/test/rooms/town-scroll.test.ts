// (G7.175 แชมป์ 1 ม.ค. 2027) ใช้ใบวาปกลับเมืองในห้องจริง + SQLite จริง นาฬิกาเทสต์
// ใช้ไม่ได้ทุกเหตุต้องไม่เสียใบ ไม่มีตั๋วค้าง · ส่งซ้ำหรือหลุดเสียใบเดียวและไม่ได้เดินทางฟรี
import { after, afterEach, before, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { ColyseusTestServer } from "@colyseus/testing";
import { C2S, FIRST_MAP, S2C, type InventorySnapshot, type TransferEvent, type UseItemResult } from "@upclass/shared";
import { BAG_MAX_STACKS } from "@upclass/shared/data/bag-cap.ts";
import { ITEM } from "@upclass/shared/data/items.ts";
import { WARP_CALM_MS } from "@upclass/shared/data/warp.ts";
import { ROOM_TOWN, TOWN_MAP_ID } from "@upclass/shared/data/world.ts";
import { TOWN_01 } from "@upclass/shared/data/maps.ts";
import { createServer } from "../../src/app.ts";
import { createDurableServices, type DurableServices } from "../../src/persistence/index.ts";
import { resetFieldRoomConfig, type ManualClock } from "../../src/rooms/config.ts";
import type { FieldRoom } from "../../src/rooms/FieldRoom.ts";
import { configureTownRoom, resetTownRoomConfig } from "../../src/town/config.ts";
import type { TownRoom } from "../../src/town/TownRoom.ts";
import { resetPresence } from "../../src/world/presence.ts";
import { getTransferDesk, resetTransferDesk } from "../../src/world/transfer-desk.ts";
import { bootFreePort } from "./boot-free-port.ts";
import { makeRoom, newRequestId, sendAndWait, sleep, until, watch, type TestPlayer } from "./helpers.ts";

const dir = mkdtempSync(join(tmpdir(), "upclass-scroll-"));
let colyseus: ColyseusTestServer;
let services: DurableServices;

before(async () => {
  services = createDurableServices(join(dir, "save.sqlite"));
  colyseus = await bootFreePort(createServer(services));
});
beforeEach(() => { resetTransferDesk(); resetPresence(); });
afterEach(async () => {
  resetFieldRoomConfig();
  resetTownRoomConfig();
  await colyseus.cleanup();
});
after(async () => {
  await colyseus.shutdown();
  await services.save.close();
  rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
});

type Page = TestPlayer & { uses: UseItemResult[]; order: string[]; transfers: TransferEvent[]; bags: InventorySnapshot[]; playerId: string };

async function enter(room: FieldRoom | TownRoom, mapId: string = FIRST_MAP.id, qty = 10): Promise<Page> {
  const playerKey = newRequestId("scroll");
  const { playerId } = await services.save.loadOrCreatePlayer(playerKey, "Homer");
  if (qty) await services.save.commitBuy({ requestId: newRequestId("give"), playerId, npcId: "qa", itemTypeId: ITEM.townScroll, qty, unitPrice: 0,
    bagRules: { maxBagStacks: BAG_MAX_STACKS, maxStackQty: 99, stackable: true, maxWeight: Infinity } });
  await services.world.setLastMap(playerId, mapId);
  const sdk = await colyseus.sdk.joinById(room.roomId, { playerKey, name: "Homer" });
  const p = watch(sdk as never);
  const uses: UseItemResult[] = [], transfers: TransferEvent[] = [], bags: InventorySnapshot[] = [], order: string[] = [];
  sdk.onMessage(S2C.useItemResult, (m: UseItemResult) => { uses.push(m); order.push("result"); });
  sdk.onMessage(S2C.transfer, (m: TransferEvent) => { transfers.push(m); order.push("transfer"); });
  sdk.onMessage(S2C.inventory, (m: InventorySnapshot) => bags.push(m));
  await (sdk as any).waitForInitialState();
  return Object.assign(p, { uses, transfers, bags, order, playerId });
}
async function field(qty = 10): Promise<{ room: FieldRoom; clock: ManualClock; p: Page }> {
  const { room, clock } = await makeRoom(colyseus, { slimes: [], spawn: { x: 1000, y: 800 } });
  return { room, clock, p: await enter(room, FIRST_MAP.id, qty) };
}
const left = async (p: Page) => (await services.save.getInventory(p.playerId)).filter((x) => x.itemTypeId === ITEM.townScroll).reduce((n, x) => n + x.qty, 0);
const seat = (room: FieldRoom, p: Page) => (room as any).runtimes.get(p.sessionId);
async function use(room: FieldRoom | TownRoom, p: Page, requestId = newRequestId("go")): Promise<UseItemResult> {
  const n = p.uses.length;
  await sendAndWait(room as FieldRoom, p, C2S.useItem, { requestId, itemTypeId: ITEM.townScroll });
  await until(() => p.uses.length > n, "ผลใช้ใบวาป");
  return p.uses[n]!;
}
const kept = async (room: FieldRoom, clock: ManualClock, p: Page, why: string) => {
  assert.equal(await left(p), 10, why + ": ใบไม่หาย");
  assert.equal(p.transfers.length, 0, why + ": ไม่มีตั๋ว");
  assert.equal((room as any).exits.isFrozen(p.playerId, clock.t), false, why + ": เดินต่อได้");
};

test("ใช้ในทุ่ง: ฟรี เสีย 1 ใบ ผลมาก่อนตั๋ว ไปเมืองที่จุดมาถึงปกติ · กดซ้ำด้วยรหัสเดิมได้ผลเดิม ไม่หักและไม่ออกตั๋วเพิ่ม", async () => {
  const { room, p } = await field();
  const coins = (await services.save.getInventory(p.playerId)).filter((x) => x.itemTypeId === ITEM.coin);
  p.sdk.send(C2S.useItem, { requestId: "twice", itemTypeId: ITEM.townScroll });
  p.sdk.send(C2S.useItem, { requestId: "twice", itemTypeId: ITEM.townScroll });
  await until(() => p.uses.length === 2 && p.transfers.length > 0, "ผลสองครั้ง");
  await sleep(30);
  assert.deepEqual(p.uses.map((u) => [u.ok, u.itemTypeId, u.reason]), [[true, ITEM.townScroll, undefined], [true, ITEM.townScroll, undefined]]);
  assert.equal(p.order[0], "result");
  assert.equal(p.transfers.length, 1);
  assert.equal(await left(p), 9);
  assert.deepEqual((await services.save.getInventory(p.playerId)).filter((x) => x.itemTypeId === ITEM.coin), coins);
  assert.equal(p.uses[0]!.inventory.stacks.find((x) => x.itemTypeId === ITEM.townScroll)?.qty, 9);
  const t = p.transfers[0]!;
  assert.equal(t.toMapId, TOWN_MAP_ID);
  const seen = getTransferDesk().redeem({ ticketId: t.ticket, playerId: p.playerId, mapId: TOWN_MAP_ID, now: (room as any).readClock() });
  assert.ok(seen.ok);
  assert.deepEqual(seen.ticket.arrive, { x: TOWN_01.spawn.x, y: TOWN_01.spawn.y });
  // รหัสใหม่ระหว่างรอย้าย: ไม่หัก
  p.sdk.send(C2S.useItem, { requestId: "third", itemTypeId: ITEM.townScroll });
  await until(() => p.rejected.some((r) => r.requestId === "third"), "ปฏิเสธระหว่างย้าย");
  assert.equal(await left(p), 9);
});

test("เพิ่งสู้: บอกเวลาที่เหลือ ใบไม่หาย · ครบ 5 วินาทีใช้ได้", async () => {
  const { room, clock, p } = await field();
  seat(room, p).fightAt = clock.t;
  clock.t += WARP_CALM_MS - 1200;
  const no = await use(room, p);
  assert.deepEqual([no.ok, no.reason, no.leftMs], [false, "in-combat", 1200]);
  await kept(room, clock, p, "สู้");
  clock.t += 1200;
  assert.equal((await use(room, p)).ok, true);
  assert.equal(await left(p), 9);
});

test("ล้ม ดวล แลกของ ช่วยเพื่อนลุก: ใช้ไม่ได้ ใบไม่หาย", async () => {
  const { room, clock, p } = await field();
  const rt = seat(room, p), party = (room as any).party, pulls = (room as any).pulls;
  const hp = rt.state.hp;
  rt.state.hp = 0;
  assert.equal((await use(room, p)).reason, "dead");
  rt.state.hp = hp;
  await kept(room, clock, p, "ล้ม");
  const busyWith = party.busyWith;
  for (const [kind, reason] of [["duel", "duel"], ["trade", "trading"]] as const) {
    party.busyWith = () => kind;
    assert.equal((await use(room, p)).reason, reason);
    await kept(room, clock, p, kind);
  }
  party.busyWith = busyWith;
  pulls.pulls.set("friend", { helperId: p.playerId });
  assert.equal(pulls.helping(p.playerId), true);
  assert.equal((await use(room, p)).reason, "rescuing");
  pulls.pulls.delete("friend");
  await kept(room, clock, p, "ช่วยชุบ");
  assert.equal((await use(room, p)).ok, true, "พ้นทุกเหตุแล้วใช้ได้");
});

test("อยู่ในเมืองแล้ว: บอกเหตุผล ใบไม่หาย · ยาในเมืองยังตอบ not-here เหมือนเดิม", async () => {
  configureTownRoom({ manualClock: { t: 2_000_000 }, random: () => 0.5, playerSpawnJitter: 0 });
  const town = (await colyseus.createRoom(ROOM_TOWN, {})) as unknown as TownRoom;
  const p = await enter(town, TOWN_MAP_ID);
  assert.equal((await use(town, p)).reason, "in-town");
  assert.deepEqual([await left(p), p.transfers.length], [10, 0]);
  p.sdk.send(C2S.useItem, { requestId: "drink", itemTypeId: ITEM.hpPotionS });
  await until(() => p.rejected.some((r) => r.requestId === "drink" && r.reason === "not-here"), "ยาในเมือง");
});

test("ไม่มีใบ: ไม่ได้เดินทาง · รหัสที่เคยหักแล้วแต่ห้องจำไม่ได้: ไม่หักซ้ำและไม่พาไปฟรี", async () => {
  const { room, clock, p } = await field(0);
  assert.equal((await use(room, p)).reason, "none-left");
  assert.deepEqual([p.transfers.length, (room as any).exits.isFrozen(p.playerId, clock.t)], [0, false]);
  const q = await enter(room);
  assert.equal(await services.townScroll!.takeTownScroll(q.playerId, "old-id"), "taken");
  assert.equal((await use(room, q, "old-id")).reason, "used");
  assert.deepEqual([await left(q), q.transfers.length, (room as any).exits.isFrozen(q.playerId, clock.t)], [9, 0, false]);
});

test("ได้ตั๋วแล้วไม่ได้ย้ายจนหมดอายุ: คืนใบครั้งเดียว ส่งกระเป๋าใหม่ · ส่งรหัสเดิมอีกไม่ได้ไปฟรี", async () => {
  const { room, clock, p } = await field();
  assert.equal((await use(room, p, "lost")).ok, true);
  await until(() => p.transfers.length > 0, "ตั๋ว");
  assert.equal(await left(p), 9);
  const bags = p.bags.length;
  clock.t = p.transfers[0]!.expiresAt + 1;
  getTransferDesk().prune(clock.t);
  getTransferDesk().prune(clock.t + 1);
  await until(() => p.bags.length > bags, "กระเป๋าหลังคืน");
  assert.equal(await left(p), 10);
  seat(room, p).itemUses.clear();
  assert.equal((await use(room, p, "lost")).reason, "used");
  assert.deepEqual([await left(p), p.transfers.length], [10, 1]);
});

test("ระบบบันทึกพังตอนหักใบ: ไม่เสียใบ ไม่มีตั๋วค้าง กดใหม่ด้วยรหัสเดิมได้", async () => {
  const { room, clock, p } = await field();
  const real = services.townScroll!;
  services.townScroll = { takeTownScroll: async () => { throw new Error("disk"); }, returnTownScroll: async () => false };
  const error = console.error;
  console.error = () => {};
  try {
    p.sdk.send(C2S.useItem, { requestId: "disk", itemTypeId: ITEM.townScroll });
    await until(() => p.rejected.some((r) => r.requestId === "disk" && r.reason === "save-error"), "save-error");
  } finally {
    console.error = error;
    services.townScroll = real;
  }
  await kept(room, clock, p, "บันทึกพัง");
  assert.equal((await use(room, p, "disk")).ok, true);
});

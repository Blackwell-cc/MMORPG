// (G8.42 เจ้าของสั่ง 27 ธ.ค. 2026) วาร์ปได้เมื่อออกจากการต่อสู้ครบ 5 วินาที · ห้องจริง + SQLite จริง นาฬิกาเดินเอง
import { test, before, after, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join as joinPath } from "node:path";
import type { ColyseusTestServer } from "@colyseus/testing";
import { C2S, FIRST_MAP, S2C, type HitEvent, type TransferEvent } from "@upclass/shared";
import { NOVICE_BREATH } from "@upclass/shared/rules/novice-skills.ts";
import { startsFight, WARP_CALM_MS, WARP_COST, type WarpResult } from "@upclass/shared/data/warp.ts";
import { WARRIOR_SKILLS } from "@upclass/shared/data/warrior.ts";
import { ROOM_TOWN, TOWN_MAP_ID } from "@upclass/shared/data/world.ts";
import { createServer } from "../../src/app.ts";
import { createDurableServices, type DurableServices } from "../../src/persistence/index.ts";
import { resetFieldRoomConfig, type ManualClock } from "../../src/rooms/config.ts";
import type { FieldRoom } from "../../src/rooms/FieldRoom.ts";
import { configureTownRoom, resetTownRoomConfig } from "../../src/town/config.ts";
import type { TownRoom } from "../../src/town/TownRoom.ts";
import { resetPresence } from "../../src/world/presence.ts";
import { resetTransferDesk } from "../../src/world/transfer-desk.ts";
import { bootFreePort } from "./boot-free-port.ts";
import { makeRoom, newRequestId, sendAndWait, until, watch, type TestPlayer } from "./helpers.ts";

const dir = mkdtempSync(joinPath(tmpdir(), "upclass-warp-"));
const START = 1000;
let colyseus: ColyseusTestServer;
let services: DurableServices;
/** ยอดเหรียญของผู้เล่น (ห้องหักผ่าน services.warp ทางเดียว) */
const bank = new Map<string, number>();

before(async () => {
  services = createDurableServices(joinPath(dir, "save.sqlite"));
  services.warp = {
    chargeCoins: async (p, n) => {
      const have = bank.get(p) ?? START;
      if (have < n) return false;
      bank.set(p, have - n);
      return true;
    },
  };
  colyseus = await bootFreePort(createServer(services));
});
beforeEach(() => {
  resetTransferDesk();
  resetPresence();
});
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

type Traveller = TestPlayer & { warps: WarpResult[]; transfers: TransferEvent[]; playerId: string };

async function enter(room: FieldRoom | TownRoom, lastMap: string = FIRST_MAP.id): Promise<Traveller> {
  const playerKey = newRequestId("warp-fight");
  const { playerId } = await services.save.loadOrCreatePlayer(playerKey, "Warper");
  await services.world.setLastMap(playerId, FIRST_MAP.id);
  await services.world.setLastMap(playerId, lastMap);
  const sdk = await colyseus.sdk.joinById(room.roomId, { playerKey, name: "Warper" });
  const p = watch(sdk as never);
  const warps: WarpResult[] = [], transfers: TransferEvent[] = [];
  sdk.onMessage(S2C.warpResult, (m: WarpResult) => warps.push(m));
  sdk.onMessage(S2C.transfer, (m: TransferEvent) => transfers.push(m));
  await (sdk as any).waitForInitialState();
  return Object.assign(p, { warps, transfers, playerId });
}

async function field(): Promise<{ room: FieldRoom; clock: ManualClock; p: Traveller }> {
  // มอนไม่เข้าตีก่อน (monsterPack: null): การต่อสู้มาจากที่เทสต์สั่งเท่านั้น
  const { room, clock } = await makeRoom(colyseus, { slimes: [{ x: 1090, y: 800 }], spawn: { x: 1000, y: 800 } });
  return { room, clock, p: await enter(room) };
}

async function warp(room: FieldRoom | TownRoom, p: Traveller, toMapId: string = TOWN_MAP_ID, requestId = newRequestId("warp")): Promise<WarpResult> {
  const n = p.warps.length;
  await sendAndWait(room as FieldRoom, p, C2S.warp, { requestId, toMapId });
  await until(() => p.warps.length > n, "ผลวาร์ป");
  return p.warps[n]!;
}
const coins = (p: Traveller) => bank.get(p.playerId) ?? START;
const seat = (room: FieldRoom, p: Traveller) => (room as any).runtimes.get(p.sessionId);
const swing = (room: FieldRoom, p: Traveller, aimX = 0) =>
  sendAndWait(room, p, C2S.attack, { requestId: newRequestId(), kind: "basic", aimX, aimY: 800 });
const struck = (room: FieldRoom, p: Traveller, damage = 1) => {
  // เกมจริงตีในรอบคำนวณ ซึ่งอ่านนาฬิกาใหม่ก่อนเสมอ
  (room as any).now = (room as any).readClock();
  (room as any).hitPlayer(p.sessionId, seat(room, p), { actionId: newRequestId() }, damage, { x: 1090, y: 800 });
};

test("just arrived in a field: warp at once", async () => {
  const { room, p } = await field();
  assert.deepEqual((({ ok, cost }) => ({ ok, cost }))(await warp(room, p)), { ok: true, cost: WARP_COST });
  assert.equal(p.transfers[0]?.toMapId, TOWN_MAP_ID);
});

test("after a swing (even in the air): refused at 4.9 s with the time left, no coins, no ticket; allowed at 5 s and paid once", async () => {
  const { room, clock, p } = await field();
  await swing(room, p);
  await until(() => p.actions.length > 0, "ท่าตี");
  const t0 = clock.t;
  clock.t = t0 + 4900;
  const no = await warp(room, p, TOWN_MAP_ID, "same");
  assert.deepEqual(no, { requestId: "same", ok: false, reason: "in-combat", cost: 0, leftMs: 100 });
  assert.equal(coins(p), START);
  assert.equal(p.transfers.length, 0);
  assert.equal((room as any).exits.isFrozen(p.playerId, clock.t), false, "ไม่ติดตั๋วค้าง เดินต่อได้");
  clock.t = t0 + WARP_CALM_MS;
  assert.equal((await warp(room, p, TOWN_MAP_ID, "same")).ok, true, "รหัสที่ถูกปฏิเสธไปใช้ใหม่ได้");
  assert.equal(coins(p), START - WARP_COST);
  assert.equal((await warp(room, p, TOWN_MAP_ID, "same")).ok, false, "ส่งซ้ำหลังสำเร็จ");
  assert.equal(coins(p), START - WARP_COST, "ไม่หักซ้ำ");
  assert.equal(p.transfers.length, 1);
});

test("being hit starts the wait again, also when the hit was dodged or fully taken by a shield", async () => {
  const { room, clock, p } = await field();
  const rt = seat(room, p);
  struck(room, p);
  clock.t += 3000;
  assert.equal((await warp(room, p)).leftMs, 2000);
  struck(room, p);
  assert.equal((await warp(room, p)).leftMs, 5000, "นับใหม่");
  clock.t += WARP_CALM_MS - 1;
  rt.dash.dodging = () => true;
  const hp = rt.state.hp;
  struck(room, p, 5);
  await until(() => p.hits.some((h: HitEvent) => h.dodged), "หลบได้");
  assert.equal(rt.state.hp, hp);
  assert.equal((await warp(room, p)).leftMs, WARP_CALM_MS, "หลบได้ก็นับ");
  clock.t += WARP_CALM_MS - 1;
  delete rt.dash.dodging;
  rt.state.rootShieldUntil = clock.t + 1000;
  rt.state.rootShield = 999;
  struck(room, p, 5);
  assert.equal(rt.state.hp, hp);
  assert.equal((await warp(room, p)).leftMs, WARP_CALM_MS, "โล่รับไว้ก็นับ");
  clock.t += WARP_CALM_MS;
  assert.equal((await warp(room, p)).ok, true);
});

test("our own damage that lands later (arrow, burn) counts from the landing", async () => {
  const { room, clock, p } = await field();
  const rt = seat(room, p);
  await swing(room, p, 1090);
  await until(() => p.actions.length > 0, "ท่าตี");
  const started = rt.fightAt;
  await until(() => {
    room.advance(20);
    return p.hits.some((h) => h.targetKind === "monster");
  }, "โดนมอน");
  assert.ok(rt.fightAt > started, "เวลาที่โดน ไม่ใช่เวลาออกท่า");
});

test("buffs, walking and dashing do not count", async () => {
  // รายการท่าที่ไม่นับ = ท่า Warrior ที่ไม่มีดาเมจทุกท่า ไม่ขาดไม่เกิน
  for (const m of Object.values(WARRIOR_SKILLS)) assert.equal(startsFight(m.moveId), m.beats.some((b) => b.damage > 0), m.moveId);
  assert.equal(startsFight(NOVICE_BREATH), false);
  const { room, p } = await field();
  await sendAndWait(room, p, C2S.dash, { seq: 1, x: 1, y: 0 });
  assert.equal(seat(room, p).fightAt, -Infinity);
  assert.equal((await warp(room, p)).ok, true);
});

test("opening the game again in the same seat keeps the wait", async () => {
  const { room, p } = await field();
  struck(room, p);
  const at = seat(room, p).fightAt;
  assert.equal((room as any).takeOver(seat(room, p), "new-page").fightAt, at);
});

test("from town: at once", async () => {
  const clock: ManualClock = { t: 2_000_000 };
  configureTownRoom({ manualClock: clock, random: () => 0.5, playerSpawnJitter: 0 });
  const town = (await colyseus.createRoom(ROOM_TOWN, {})) as unknown as TownRoom;
  const p = await enter(town, TOWN_MAP_ID);
  const out = await warp(town, p, FIRST_MAP.id);
  assert.equal(out.reason, undefined);
  assert.equal(out.ok, true);
});

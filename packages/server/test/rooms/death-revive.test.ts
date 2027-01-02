// (G3.7 แชมป์ 25 ธ.ค. 2026) ล้มแล้วเลือก: ลุกตรงนั้นด้วยหยาดรุ่งอรุณ หรือกลับไปเกิดที่เมือง
// ห้องทุ่งและเมืองจริง + SQLite จริง นาฬิกาเดียวกัน (เดินเอง)
import { test, before, after, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join as joinPath } from "node:path";
import type { ColyseusTestServer } from "@colyseus/testing";
import type { Room as SdkRoom } from "@colyseus/sdk";
import { C2S, FIRST_MAP, S2C, readJoinRedirect, type InventorySnapshot, type RejectedEvent, type ReviveResult, type TransferEvent } from "@upclass/shared";
import { DEATH } from "@upclass/shared/data/death.ts";
import { ITEM } from "@upclass/shared/data/items.ts";
import { TOWN_01 } from "@upclass/shared/data/maps.ts";
import { PLAYER } from "@upclass/shared/data/player.ts";
import { ROOM_TOWN, TOWN_MAP_ID, TRANSFER_TICKET_MS } from "@upclass/shared/data/world.ts";
import { createServer } from "../../src/app.ts";
import type { ItemService } from "../../src/items/item-service.ts";
import { createDurableServices, type DurableServices } from "../../src/persistence/index.ts";
import { resetFieldRoomConfig, type ManualClock } from "../../src/rooms/config.ts";
import type { FieldRoom } from "../../src/rooms/FieldRoom.ts";
import { setServices } from "../../src/services.ts";
import { configureTownRoom, resetTownRoomConfig } from "../../src/town/config.ts";
import type { TownRoom } from "../../src/town/TownRoom.ts";
import { resetPresence } from "../../src/world/presence.ts";
import { resetPartyService } from "../../src/party/party-service.ts";
import type { PartyInvitesEvent, PartyResult, RescueNotice, RescueResult } from "@upclass/shared";
import { resetTransferDesk } from "../../src/world/transfer-desk.ts";
import { bootFreePort } from "./boot-free-port.ts";
import { makeRoom, sendAndWait, until } from "./helpers.ts";

const dir = mkdtempSync(joinPath(tmpdir(), "upclass-death-"));
let colyseus: ColyseusTestServer;
let services: DurableServices;

before(async () => {
  services = createDurableServices(joinPath(dir, "save.sqlite"));
  colyseus = await bootFreePort(createServer(services));
});
beforeEach(() => {
  resetTransferDesk();
  resetPresence();
  resetPartyService();
});
afterEach(async () => {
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

const DROP = ITEM.dawnDrop;
const SPOT = { x: 1500, y: 900 };

interface Page {
  sdk: SdkRoom;
  sessionId: string;
  revives: ReviveResult[];
  transfers: TransferEvent[];
  rejected: RejectedEvent[];
  inventories: InventorySnapshot[];
}

async function enter(room: FieldRoom | TownRoom, playerKey: string, extra: Record<string, unknown> = {}): Promise<Page> {
  return listen((await colyseus.sdk.joinById(room.roomId, { playerKey, name: "Fallen", ...extra })) as SdkRoom);
}

async function listen(sdk: SdkRoom): Promise<Page> {
  const p: Page = { sdk, sessionId: sdk.sessionId, revives: [], transfers: [], rejected: [], inventories: [] };
  sdk.onMessage(S2C.reviveResult, (m: ReviveResult) => p.revives.push(m));
  sdk.onMessage(S2C.transfer, (m: TransferEvent) => p.transfers.push(m));
  sdk.onMessage(S2C.rejected, (m: RejectedEvent) => p.rejected.push(m));
  sdk.onMessage(S2C.inventory, (m: InventorySnapshot) => p.inventories.push(m));
  sdk.onMessage("*", () => {});
  await (sdk as any).waitForInitialState();
  return p;
}

/** ห้องทุ่งกับตัวละครที่ถือหยาดรุ่งอรุณ drops ชิ้น ยืนที่ SPOT */
async function field(playerKey: string, drops = 0): Promise<{ room: FieldRoom; clock: ManualClock; a: Page; playerId: string }> {
  const { room, clock } = await makeRoom(colyseus, { slimes: [{ x: 1540, y: 900 }], spawn: { x: 1000, y: 800 } });
  room.autoDispose = false;
  const { playerId } = await services.save.loadOrCreatePlayer(playerKey, "Fallen");
  if (drops) await give(playerId, drops);
  const a = await enter(room, playerKey);
  const me = seat(room, a).state;
  me.x = SPOT.x;
  me.y = SPOT.y;
  await until(() => a.inventories.length > 0, "เข้าห้องเสร็จ");
  return { room, clock, a, playerId };
}

async function openTown(clock: ManualClock): Promise<TownRoom> {
  configureTownRoom({ manualClock: clock, random: () => 0.5, playerSpawnJitter: 0 });
  const town = (await colyseus.createRoom(ROOM_TOWN, {})) as unknown as TownRoom;
  town.autoDispose = false;
  return town;
}

let given = 0;
async function give(playerId: string, qty: number, itemTypeId: string = DROP): Promise<void> {
  const [drop] = services.loot.spawnDrops({ monsterId: "m", x: 0, y: 0, topDamagePlayerId: playerId, now: 0, drops: [{ itemTypeId, qty }] });
  const got = await services.loot.pickup({ requestId: `death-give-${++given}`, playerId, playerX: 0, playerY: 0, dropId: drop!.dropId, now: 1 });
  assert.equal(got.ok, true);
}
const dropsOf = async (playerId: string) =>
  (await services.save.getInventory(playerId)).filter((s) => s.itemTypeId === DROP).reduce((n, s) => n + s.qty, 0);
const mapOf = (playerId: string) => services.world.getLastMap(playerId);
const seat = (room: FieldRoom, p: Page) => (room as any).runtimes.get(p.sessionId);

/** ล้มด้วยทางเดียวกับโดนตีจน HP หมด */
function fall(room: FieldRoom, p: Page) {
  const rt = seat(room, p);
  rt.state.hp = 0;
  (room as any).onPlayerKilled(rt);
  return rt.state;
}

const revive = (room: FieldRoom | TownRoom, p: Page, requestId: string, mode: unknown) =>
  sendAndWait(room as FieldRoom, p as never, C2S.revive, { requestId, mode });
async function answer(room: FieldRoom | TownRoom, p: Page, requestId: string, mode: "here" | "town"): Promise<ReviveResult> {
  const before = p.revives.length;
  await revive(room, p, requestId, mode);
  await until(() => p.revives.length > before, `คำตอบของ ${requestId}`);
  return p.revives[before]!;
}

async function cutLine(room: FieldRoom, p: Page) {
  (p.sdk as any).reconnection.enabled = false;
  await p.sdk.leave(false);
  await until(() => room.state.players.get(p.sessionId)?.disconnected === true, "หลุด");
}

/** ให้การหักหยาดรุ่งอรุณรอจนสั่ง open หรือ fail */
function gateRevive() {
  const gate = { calls: 0, open: () => {}, fail: () => {} };
  const items: ItemService = {
    ...services.items,
    revive: (input) => {
      gate.calls++;
      return new Promise((resolve, reject) => {
        gate.open = () => resolve(services.items.revive(input));
        gate.fail = () => reject(new Error("disk full (จำลอง)"));
      });
    },
  };
  setServices({ ...services, items });
  return gate;
}

/** ตัวละครเลเวล level มี EXP exp ทั้งในห้องและในบันทึก */
async function setLevel(room: FieldRoom, p: Page, playerId: string, level: number, exp: number, expToNext: number) {
  await services.save.applyKillReward({ rewardId: `lv-${playerId}`, playerId, expGained: 0, newLevel: level, newExp: exp });
  Object.assign(seat(room, p).state, { level, exp, expToNext });
}
const saved = async (playerKey: string) => {
  const { level, exp } = await services.save.loadOrCreatePlayer(playerKey, "Fallen");
  return { level, exp };
};

test("G3.16: party rescue requires a current request, same party and nearby living helper; once per fall", async () => {
  const { room, a, playerId } = await field("key-party-rescue-a", 1);
  const b = await enter(room, "key-party-rescue-b");
  const outsider = await enter(room, "key-party-rescue-outsider");
  const partyResults: PartyResult[] = [], invites: PartyInvitesEvent[] = [];
  a.sdk.onMessage(S2C.partyResult, (r: PartyResult) => partyResults.push(r));
  b.sdk.onMessage(S2C.partyResult, (r: PartyResult) => partyResults.push(r));
  b.sdk.onMessage(S2C.partyInvites, (r: PartyInvitesEvent) => invites.push(r));
  await sendAndWait(room, a as never, C2S.partyInvite, { requestId: "invite-r", targetId: seat(room,b).playerId });
  await until(() => invites.some(v => v.invites.length > 0), "helper invite");
  const inv = invites.find(v => v.invites.length > 0)!.invites[0]!;
  await sendAndWait(room, b as never, C2S.partyAnswer, { requestId: "accept-r", inviteId: inv.inviteId, accept: true, rulesVersion: inv.rules.version });
  await until(() => partyResults.some(r => r.requestId === "accept-r" && r.ok), "party joined");
  const notices: RescueNotice[] = [], outsiderNotices: RescueNotice[] = [];
  b.sdk.onMessage(S2C.rescueNotice, (r: RescueNotice) => notices.push(r));
  outsider.sdk.onMessage(S2C.rescueNotice, (r: RescueNotice) => outsiderNotices.push(r));
  const results: RescueResult[] = [];
  for (const p of [a,b,outsider]) p.sdk.onMessage(S2C.rescueResult, (r: RescueResult) => results.push(r));
  const rescue = async (p: Page, requestId: string, action: "request"|"assist", downAt: number) => {
    await sendAndWait(room, p as never, C2S.rescue, { requestId, action, downAt, targetId: playerId });
    await until(() => results.some(r => r.requestId === requestId), requestId);
    return results.find(r => r.requestId === requestId)!;
  };
  await setLevel(room,a,playerId,31,500,10_000);
  const down = fall(room, a);
  const first = down.downAt;
  seat(room,b).state.x = down.x + DEATH.partyRescueRange + 30;
  seat(room,b).state.y = down.y;
  assert.equal((await rescue(b,"unasked","assist",first)).ok,false);
  assert.equal((await rescue(a,"request-one","request",first)).ok,true);
  await until(() => notices.length === 1,"rescue notice");
  assert.equal(outsiderNotices.length,0);
  assert.equal((await rescue(a,"request-repeat","request",first)).ok,true);
  assert.equal(notices.length,1,"no repeated notice");
  assert.equal((await rescue(outsider,"outside","assist",first)).reason,"not-party");
  assert.equal((await rescue(b,"far","assist",first)).reason,"out-of-range");
  seat(room,b).state.x = down.x + 20;
  assert.equal((await rescue(b,"near","assist",first)).phase,"start");
  assert.equal(down.hp,0,"(G3.18) pulling up takes time");
  room.advance(DEATH.partyRescuePullMs);
  assert.equal(down.hp,down.maxHp);
  assert.equal(down.exp,500);
  assert.equal(await dropsOf(playerId),1,"helper does not consume self-revive item");
  assert.equal((await rescue(b,"again","assist",first)).ok,false);
  room.advance(100);
  const second = fall(room,a).downAt;
  assert.notEqual(second,first);
  assert.equal((await rescue(a,"request-two","request",second)).ok,true);
  assert.equal((await rescue(b,"stale","assist",first)).ok,false);
  room.advance(DEATH.autoTownMs);
  assert.equal((await rescue(b,"late","assist",second)).ok,false,"cannot revive after the deadline");
});

// ---------- ลุกตรงนั้น ----------

test("here: หักหยาดรุ่งอรุณ 1 ชิ้น ลุกที่เดิม HP และมานาเต็ม · ส่งซ้ำรหัสเดิมไม่หักซ้ำ", async () => {
  const { room, a, playerId } = await field("key-dawn-here", 3);
  seat(room, a).growth.mp = 5;
  const me = fall(room, a);
  assert.deepEqual([me.downAt, me.townAt], [room.now, room.now + DEATH.autoTownMs]);
  assert.equal(await mapOf(playerId), TOWN_MAP_ID, "ล้มแล้วแมพล่าสุดเป็นเมืองทันที");

  const r = await answer(room, a, "here-1", "here");
  assert.deepEqual({ ...r, inventory: undefined }, { requestId: "here-1", ok: true, mode: "here", expLost: 0, safeUntil: room.now + DEATH.safeMs, inventory: undefined });
  assert.equal(r.inventory!.stacks.find((s) => s.itemTypeId === DROP)!.qty, 2, "คำตอบมีกระเป๋าใหม่");
  assert.deepEqual([me.x, me.y, me.hp, me.downAt, me.townAt, me.upAt], [SPOT.x, SPOT.y, me.maxHp, 0, 0, room.now]);
  assert.equal(seat(room, a).growth.mp, seat(room, a).growth.maxMp, "มานาเต็ม");
  assert.equal(await dropsOf(playerId), 2);
  assert.equal(await mapOf(playerId), FIRST_MAP.id, "ลุกแล้วแมพล่าสุดกลับเป็นทุ่ง");

  const again = await answer(room, a, "here-1", "here");
  assert.deepEqual([again.ok, again.repeated], [true, true]);
  assert.equal((await answer(room, a, "here-2", "here")).reason, "not-down");
  assert.equal(await dropsOf(playerId), 2, "ไม่หักซ้ำ");
  room.advance(DEATH.autoTownMs + 100);
  assert.equal(a.transfers.length, 0, "ลุกแล้วไม่ถูกพากลับเมือง");
});

test("here: รหัสเดิมหลายใบพร้อมกันหักครั้งเดียว · ล้มอีกครั้งแล้วรหัสเก่ามาซ้ำ ไม่ลุกฟรีและไม่หัก", async () => {
  const { room, a, playerId } = await field("key-dawn-burst", 5);
  fall(room, a);
  for (let i = 0; i < 4; i++) a.sdk.send(C2S.revive, { requestId: "burst", mode: "here" });
  await until(() => a.revives.length === 4, "ตอบครบ 4 ใบ");
  assert.ok(a.revives.every((r) => r.ok));
  assert.equal(a.revives.filter((r) => !r.repeated).length, 1);
  assert.equal(await dropsOf(playerId), 4);

  const me = fall(room, a);
  assert.deepEqual([(await answer(room, a, "burst", "here")).repeated, me.hp], [true, 0]);
  // ความจำของที่นั่งหาย (เข้าห้องใหม่) เหลือแต่ใบรับในฐานข้อมูล
  seat(room, a).death.answers.clear();
  assert.deepEqual([(await answer(room, a, "burst", "here")).repeated, me.hp], [true, 0]);
  assert.equal(await dropsOf(playerId), 4);
  assert.equal((await answer(room, a, "burst-new", "here")).ok, true, "รหัสใหม่ยังลุกได้");
  assert.equal(await dropsOf(playerId), 3);
});

test("here: ไม่มีของ = no-item ยังล้มอยู่ และยังเลือกกลับเมืองได้ · รหัสที่ใช้กับยาไปแล้วใช้ลุกไม่ได้", async () => {
  const { room, a, playerId } = await field("key-dawn-none");
  const me = fall(room, a);
  const no = await answer(room, a, "none-1", "here");
  assert.deepEqual([no.ok, no.reason, no.expLost, me.hp], [false, "no-item", 0, 0]);
  assert.ok(no.inventory, "มีกระเป๋าล่าสุดให้หน้าจอ");

  await give(playerId, 1, ITEM.hpPotionS);
  assert.notEqual(await services.items.use({ requestId: "potion-id", playerId, itemTypeId: ITEM.hpPotionS, healed: 1, hpAfter: 1, readyAt: 1 }), "none-left");
  await give(playerId, 1);
  assert.equal((await answer(room, a, "potion-id", "here")).reason, "bad-request");
  assert.equal(await dropsOf(playerId), 1);
  assert.equal((await answer(room, a, "none-2", "town")).ok, true);
});

test("here: 3 วินาทีแรกมอนมองไม่เห็นและตีไม่โดน แล้วกลับเป็นปกติ · ออกท่าโจมตีก่อน = จบทันที", async () => {
  const { room, a } = await field("key-dawn-safe", 2);
  const slime = room.monster("slime-1")!;
  const strike = () => {
    const before = seat(room, a).state.hp;
    room.resolveMonsterAttack(slime, { actionId: "t", targetSession: a.sessionId, move: { beats: [{ reach: 500, damage: 7 }] } } as never);
    return before - seat(room, a).state.hp;
  };
  fall(room, a);
  await answer(room, a, "safe-1", "here");
  assert.equal(room.targetablePlayer(a.sessionId), undefined);
  assert.equal(strike(), 0, "ตีไม่โดน");
  room.advance(DEATH.safeMs - 50);
  assert.equal(strike(), 0, "ยังไม่ครบ 3 วินาที");
  room.advance(50);
  assert.ok(room.targetablePlayer(a.sessionId), "ครบแล้วมอนเห็น");
  assert.ok(strike() > 0, "ครบแล้วตีโดน");

  fall(room, a);
  await answer(room, a, "safe-2", "here");
  room.advance(PLAYER.getUpMs);
  assert.equal(strike(), 0, "ลุกเสร็จแต่ยังไม่ออกท่า");
  await sendAndWait(room, a as never, C2S.attack, { requestId: "swing", kind: "basic", aimX: 1540, aimY: 900 });
  assert.ok(room.targetablePlayer(a.sessionId), "ออกท่าแล้วมอนเห็น");
  assert.ok(strike() > 0, "ออกท่าแล้วตีโดน");
});

test("here ระหว่างบันทึก: คำขออื่น busy · ครบ 30 วินาทีไม่ถูกพาไปเมือง · หลุดแล้วกลับมาก็ลุกแล้ว หักชิ้นเดียว", async () => {
  const { room, a, playerId } = await field("key-dawn-gate", 2);
  const gate = gateRevive();
  const me = fall(room, a);
  a.sdk.send(C2S.revive, { requestId: "slow", mode: "here" });
  await until(() => gate.calls === 1, "กำลังบันทึก");
  assert.equal((await answer(room, a, "slow-2", "here")).reason, "busy");
  assert.equal((await answer(room, a, "slow-3", "town")).reason, "busy");
  room.advance(DEATH.autoTownMs + 1000);
  assert.equal(a.transfers.length, 0);

  const token = a.sdk.reconnectionToken;
  await cutLine(room, a);
  gate.open();
  await until(() => me.hp > 0, "บันทึกเสร็จแล้วลุก");
  const back = await listen(await colyseus.sdk.reconnect(token));
  await until(() => room.state.players.get(a.sessionId)?.disconnected === false, "กลับมา");
  room.advance(200);
  assert.deepEqual([me.x, me.y, me.hp, me.townAt], [SPOT.x, SPOT.y, me.maxHp, 0]);
  const again = await answer(room, back, "slow", "here");
  assert.deepEqual([again.ok, again.repeated], [true, true]);
  assert.deepEqual([gate.calls, await dropsOf(playerId), back.transfers.length], [1, 1, 0]);
});

test("here: ระบบบันทึกพัง = save-error ยังล้มอยู่ ของไม่หาย ส่งรหัสเดิมใหม่ได้", async () => {
  const { room, a, playerId } = await field("key-dawn-broken", 1);
  const gate = gateRevive();
  const me = fall(room, a);
  a.sdk.send(C2S.revive, { requestId: "broken", mode: "here" });
  await until(() => gate.calls === 1, "กำลังบันทึก");
  gate.fail();
  await until(() => a.revives.length === 1, "คำตอบ");
  assert.deepEqual([a.revives[0]!.reason, a.revives[0]!.mode, me.hp, await dropsOf(playerId)], ["save-error", "here", 0, 1]);
  setServices(services);
  assert.equal((await answer(room, a, "broken", "here")).ok, true);
  assert.deepEqual([me.hp, await dropsOf(playerId)], [me.maxHp, 0]);
});

// ---------- กลับเมือง ----------

test("town: ได้ตั๋วไปเมือง ถึงจุดเกิดเมือง HP 1 แล้วฟื้นเต็มในเมือง · รหัสเดิมได้ตั๋วใบเดิม คำขออื่น transferring", async () => {
  const { room, clock, a, playerId } = await field("key-dawn-town", 1);
  const town = await openTown(clock);
  seat(room, a).growth.mp = 3;
  const me = fall(room, a);
  assert.deepEqual(await answer(room, a, "town-1", "town"), { requestId: "town-1", ok: true, mode: "town", expLost: 0 });
  await until(() => a.transfers.length === 1, "ได้ตั๋ว");
  assert.deepEqual([a.transfers[0]!.toMapId, a.transfers[0]!.roomName, me.hp], [TOWN_MAP_ID, ROOM_TOWN, 0]);
  assert.equal((await answer(room, a, "town-2", "here")).reason, "transferring");
  assert.equal((await answer(room, a, "town-3", "town")).reason, "transferring");
  assert.equal((await answer(room, a, "town-1", "town")).repeated, true);
  await until(() => a.transfers.length === 2, "ส่งตั๋วซ้ำ");
  assert.equal(a.transfers[1]!.ticket, a.transfers[0]!.ticket, "ใบเดิม");

  await a.sdk.leave();
  const b = await enter(town, "key-dawn-town", { transferTicket: a.transfers[0]!.ticket });
  const there = town.state.players.get(b.sessionId)!;
  assert.deepEqual([there.hp, there.downAt], [there.maxHp, 0], "(G4.67) เกิดในเมืองเลือดเต็มทันที");
  assert.ok(Math.hypot(there.x - TOWN_01.spawn.x, there.y - TOWN_01.spawn.y) < 60, "จุดเกิดเมือง");
  const rt = [...(town as any).runtimes.values()][0];
  assert.ok(rt.growth.maxMp > 3);
  assert.equal(rt.growth.mp, rt.growth.maxMp, "ล้มตอนมานาเหลือ 3 · เกิดในเมืองมานาเต็มทันที");
  assert.deepEqual([room.state.players.size, await mapOf(playerId), await dropsOf(playerId)], [0, TOWN_MAP_ID, 1]);
  assert.equal((await answer(town, b, "in-town", "here")).reason, "not-down", "เมืองไม่มีการล้ม");
});

test("ไม่เลือกใน 30 วินาที: กลับเมืองเอง · ไม่ไปตามตั๋วก็ได้ใบใหม่เรื่อย ๆ ไม่ค้างนอน", async () => {
  const { room, a } = await field("key-dawn-auto");
  const me = fall(room, a);
  room.advance(DEATH.autoTownMs - 50);
  assert.deepEqual([a.revives.length, me.hp], [0, 0]);
  room.advance(50);
  await until(() => a.transfers.length === 1, "ได้ตั๋ว");
  assert.deepEqual(a.revives, [{ requestId: "", ok: true, mode: "town", expLost: 0, auto: true }]);

  room.advance(TRANSFER_TICKET_MS - 50);
  assert.equal(a.transfers.length, 1);
  room.advance(100);
  await until(() => a.transfers.length === 2, "ตั๋วหมดอายุแล้วได้ใบใหม่");
  assert.notEqual(a.transfers[1]!.ticket, a.transfers[0]!.ticket);
  assert.equal(a.revives.length, 1, "บอกผลครั้งเดียว");
});

test("EXP: หลังเลเวล 30 กลับเมืองเสีย 2% ของเลเวลนั้นครั้งเดียว ไม่ลดเลเวล · ใช้หยาดรุ่งอรุณไม่เสีย", async () => {
  const { room, a, playerId } = await field("key-dawn-exp", 1);
  await setLevel(room, a, playerId, 60, 500, 10_000);
  const me = fall(room, a);
  assert.deepEqual([(await answer(room, a, "exp-here", "here")).expLost, me.exp], [0, 500], "ลุกด้วยของไม่เสีย");

  fall(room, a);
  assert.equal((await answer(room, a, "exp-1", "town")).expLost, 200);
  assert.equal((await answer(room, a, "exp-1", "town")).expLost, 200);
  room.advance(TRANSFER_TICKET_MS * 2 + 200);
  await room.settleSaves();
  assert.deepEqual([me.exp, await saved("key-dawn-exp")], [300, { level: 60, exp: 300 }], "ตั๋วใบใหม่ไม่หักซ้ำ");
  await a.sdk.leave();
  await until(() => room.state.players.size === 0, "ออกแล้ว");
  assert.deepEqual(await saved("key-dawn-exp"), { level: 60, exp: 300 }, "ออกหลังเลือกแล้วไม่หักซ้ำ");
});

test("EXP: มีน้อยกว่า 2% เหลือ 0 ในเลเวลเดิม · เลเวล 30 ไม่เสีย", async () => {
  const low = await field("key-dawn-exp-low");
  await setLevel(low.room, low.a, low.playerId, 50, 30, 10_000);
  const me = fall(low.room, low.a);
  assert.deepEqual([(await answer(low.room, low.a, "low", "town")).expLost, me.level, me.exp], [30, 50, 0]);
  await low.room.settleSaves();
  assert.deepEqual(await saved("key-dawn-exp-low"), { level: 50, exp: 0 });

  const young = await field("key-dawn-exp-young");
  await setLevel(young.room, young.a, young.playerId, 30, 9_000, 10_000);
  const she = fall(young.room, young.a);
  assert.deepEqual([(await answer(young.room, young.a, "young", "town")).expLost, she.exp], [0, 9_000]);
});

// ---------- ออกเกม หลุด เปิดหน้าใหม่ ----------

test("ออกเกมตอนล้ม: เข้าทุ่งไม่ได้ ต้องเข้าเมือง เลือดและมานาเต็ม (G4.67) · EXP หักเหมือนเลือกกลับเมือง", async () => {
  const { room, clock, a, playerId } = await field("key-dawn-quit", 1);
  await setLevel(room, a, playerId, 55, 4_000, 10_000);
  fall(room, a);
  await a.sdk.leave();
  await until(() => room.state.players.size === 0, "ออกแล้ว");
  await assert.rejects(enter(room, "key-dawn-quit"), (err) => readJoinRedirect(err)?.mapId === TOWN_MAP_ID);
  assert.deepEqual([await saved("key-dawn-quit"), await dropsOf(playerId)], [{ level: 55, exp: 3_800 }, 1]);
  const town = await openTown(clock);
  const b = await enter(town, "key-dawn-quit");
  const there = town.state.players.get(b.sessionId)!;
  const rt = [...(town as any).runtimes.values()][0];
  assert.deepEqual([there.hp, rt.growth.mp], [there.maxHp, rt.growth.maxMp]);
  assert.ok(there.maxHp > 1 && there.maxHp < 100_000 && rt.growth.maxMp > 0);
});

test("หลุดสั้น ๆ ตอนล้มแล้วที่นั่งเดิมต่อกลับ: เวลาที่เหลือเดินต่อ ไม่เริ่มนับใหม่ และยังเลือกลุกตรงนั้นได้", async () => {
  const { room, a, playerId } = await field("key-dawn-short", 1);
  const me = fall(room, a);
  const townAt = me.townAt;
  const token = a.sdk.reconnectionToken;
  await cutLine(room, a);
  room.advance(10_000);
  const back = await listen(await colyseus.sdk.reconnect(token));
  await until(() => room.state.players.get(a.sessionId)?.disconnected === false, "กลับมา");
  room.advance(DEATH.autoTownMs - 10_000 - 50);
  assert.deepEqual([me.townAt, me.hp, back.transfers.length, back.revives.length], [townAt, 0, 0, 0], "เวลาเดิม ยังไม่ครบ");
  assert.equal((await answer(room, back, "after-drop", "here")).ok, true);
  assert.deepEqual([me.hp, me.x, me.y, await dropsOf(playerId)], [me.maxHp, SPOT.x, SPOT.y, 0]);

  // ไม่เลือก: ครบเวลาเดิมแล้วไปเมือง ไม่ได้เวลาเพิ่มจากการหลุด
  const other = await field("key-dawn-short-2");
  const fell = fall(other.room, other.a);
  const key = other.a.sdk.reconnectionToken;
  await cutLine(other.room, other.a);
  other.room.advance(DEATH.autoTownMs - 1000);
  const again = await listen(await colyseus.sdk.reconnect(key));
  await until(() => other.room.state.players.get(other.a.sessionId)?.disconnected === false, "กลับมา");
  other.room.advance(950);
  assert.equal(again.transfers.length, 0);
  other.room.advance(50);
  await until(() => again.transfers.length === 1, "ครบเวลาเดิม");
  assert.deepEqual([again.transfers[0]!.toMapId, again.revives[0]?.auto, fell.hp], [TOWN_MAP_ID, true, 0]);
});

test("หลุดตอนล้มจนเลยเวลาแล้วต่อกลับ หรือเปิดหน้าใหม่: ไปเมืองทันที ไม่ลุกฟรีในทุ่ง ไม่ค้าง", async () => {
  const { room, a } = await field("key-dawn-drop");
  const me = fall(room, a);
  const token = a.sdk.reconnectionToken;
  await cutLine(room, a);
  room.advance(DEATH.autoTownMs + 500);
  assert.equal(me.hp, 0, "หลุดอยู่ยังนอนรอ");
  const back = await listen(await colyseus.sdk.reconnect(token));
  await until(() => room.state.players.get(a.sessionId)?.disconnected === false, "กลับมา");
  room.advance(50);
  await until(() => back.transfers.length === 1, "ได้ตั๋วไปเมือง");
  assert.deepEqual([back.transfers[0]!.toMapId, back.revives[0]?.auto, me.hp], [TOWN_MAP_ID, true, 0]);

  const other = await field("key-dawn-page", 1);
  fall(other.room, other.a);
  await cutLine(other.room, other.a);
  const fresh = await enter(other.room, "key-dawn-page");
  const now = other.room.state.players.get(fresh.sessionId)!;
  assert.deepEqual([now.hp, now.downAt > 0, now.townAt > 0], [0, true, true], "หน้าใหม่เห็นว่ายังล้มอยู่");
  other.room.advance(50);
  await until(() => fresh.transfers.length === 1, "ได้ตั๋วไปเมือง");
  assert.equal(fresh.transfers[0]!.toMapId, TOWN_MAP_ID);
});

test("หลุดตอนล้มจนหมดเวลารอ: แมพล่าสุดเป็นเมือง EXP หักครั้งเดียว", async () => {
  const { room, a, playerId } = await field("key-dawn-lost");
  await setLevel(room, a, playerId, 70, 1_000, 10_000);
  fall(room, a);
  await cutLine(room, a);
  seat(room, a).reconnection.reject(new Error("หมดเวลารอ"));
  await until(() => room.state.players.size === 0, "เอาตัวออก");
  assert.equal(await mapOf(playerId), TOWN_MAP_ID);
  assert.deepEqual(await saved("key-dawn-lost"), { level: 70, exp: 800 });
});

test("ถือตั๋วย้ายแมพอยู่ก่อนแล้วล้ม: เลือกไม่ได้ (transferring) ไม่เสีย EXP ถ้าออกไปตามตั๋ว", async () => {
  const { room, a, playerId } = await field("key-dawn-ticket", 1);
  await setLevel(room, a, playerId, 60, 5_000, 10_000);
  assert.ok((room as any).exits.warp(playerId, TOWN_MAP_ID, room.now));
  fall(room, a);
  assert.equal((await answer(room, a, "t-1", "here")).reason, "transferring");
  assert.equal((await answer(room, a, "t-2", "town")).reason, "transferring");
  await a.sdk.leave();
  await until(() => room.state.players.size === 0, "ออกแล้ว");
  assert.deepEqual([await saved("key-dawn-ticket"), await dropsOf(playerId)], [{ level: 60, exp: 5_000 }, 1]);
});

test("ข้อความผิดรูป = bad-request ไม่หลุดจากห้อง · ยืนอยู่ = not-down", async () => {
  const { room, a, playerId } = await field("key-dawn-bad", 1);
  assert.equal((await answer(room, a, "stand", "here")).reason, "not-down");
  fall(room, a);
  for (const raw of [undefined, 5, {}, { mode: "here" }, { requestId: "x".repeat(65), mode: "here" }, { requestId: "ok-id", mode: "up" }]) {
    const before = a.revives.length;
    await sendAndWait(room, a as never, C2S.revive, raw);
    await until(() => a.revives.length > before, "คำตอบ");
    assert.deepEqual([a.revives.at(-1)!.ok, a.revives.at(-1)!.reason], [false, "bad-request"]);
  }
  assert.equal(a.revives.at(-1)!.requestId, "ok-id", "มีรหัสที่ใช้ได้ = ตอบรหัสนั้น");
  assert.equal(await dropsOf(playerId), 1);
});

// ห้องเมือง town-01 ผ่านเซิร์ฟเวอร์ทดสอบจริง + ระบบบันทึก SQLite จริง · เจ้าของไฟล์: ลูกทีม ข
// เข้าเมือง คุยกับ NPC (ระยะ ชนิด คำขอซ้ำ) ภารกิจแรกไม่นับซ้ำและอยู่รอดหลังปิดเปิด ตั๋วย้ายแมพ เดินเข้าประตู
import { test, after, before } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join as joinPath } from "node:path";
import type { ColyseusTestServer } from "@colyseus/testing";
import { bootFreePort } from "../rooms/boot-free-port.ts";
import type { Room as SdkRoom } from "@colyseus/sdk";
import {
  C2S,
  FIRST_MAP,
  ROOM_FIELD,
  S2C,
  type HitEvent,
  type InteractionEvent,
  type InventorySnapshot,
  type QuestEvent,
  type RejectedEvent,
  type TransferEvent,
} from "@upclass/shared";
import { MEADOW_01, TOWN_01, type MapLayout } from "@upclass/shared/data/maps.ts";
import { NPC_BY_ID, TALK_RANGE } from "@upclass/shared/data/npcs.ts";
import { TOWN_DUMMY, type DummyRound } from "@upclass/shared/data/town-dummy.ts";
import { FIRST_STEPS_QUEST } from "@upclass/shared/data/quests.ts";
import { ROOM_TOWN, TOWN_MAP_ID, TRANSFER_TICKET_MS } from "@upclass/shared/data/world.ts";
// Exercise first-steps on a server without the replacement tutorial.
// The tutorial-enabled journey is tested in tutorial-room.test.ts.
function legacyQuests({ tutorial: _tutorial, ...rest }: DurableServices) { return rest; }

import { createServer } from "../../src/app.ts";
import { setServices } from "../../src/services.ts";
import { createDurableServices, type DurableServices } from "../../src/persistence/index.ts";
import { configureTownRoom, resetTownRoomConfig, type TownRoomOverrides } from "../../src/town/config.ts";
import type { TownRoom } from "../../src/town/TownRoom.ts";
import { arrivalPoint } from "../../src/world/links.ts";
import { getTransferDesk, resetTransferDesk } from "../../src/world/transfer-desk.ts";
import { resetPresence } from "../../src/world/presence.ts";
import type { ManualClock } from "../../src/rooms/config.ts";

const dir = mkdtempSync(joinPath(tmpdir(), "upclass-town-"));
const file = joinPath(dir, "save.sqlite");
let colyseus: ColyseusTestServer;
let services: DurableServices;

before(async () => {
  resetTransferDesk();
  resetPresence();
  services = createDurableServices(file);
  colyseus = await bootFreePort(createServer(legacyQuests(services)));
});
after(async () => {
  resetTownRoomConfig();
  resetTransferDesk();
  await colyseus.shutdown();
  await services.save.close();
  rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
});

/** ผังเมืองจริงของหัวหน้า (v69 ขอบชนจริง) ห้องใช้ผังนี้เมื่อไม่ได้ตั้งผังเอง */
const TOWN = TOWN_01;
const SPAWN = { x: TOWN.spawn.x, y: TOWN.spawn.y };
/** ประตูเมือง v69 (ตะวันออกเฉียงเหนือ) ชี้กลับทุ่ง · ผังจริงเปิดแล้ว ตั้งซ้ำให้ชัดว่าเทสต์นี้ต้องการจุดเชื่อมเปิด */
const TOWN_LINKED: MapLayout = {
  ...TOWN_01,
  links: (TOWN_01.links ?? []).map((l) => (l.id === "meadow-gate" ? { ...l, to: FIRST_MAP.id } : l)),
};
const TOWN_GATE = TOWN_LINKED.links!.find((l) => l.id === "meadow-gate")!;
const CLERK = NPC_BY_ID.get("guild-clerk")!;
const BOARD = NPC_BY_ID.get("quest-board")!;

interface TownPlayer {
  sdk: SdkRoom;
  sessionId: string;
  interactions: InteractionEvent[];
  rejected: RejectedEvent[];
  /** คำตอบของ interact ทุกแบบ เรียงตามที่ได้รับ */
  answers: (InteractionEvent | RejectedEvent)[];
  quests: QuestEvent[];
  transfers: TransferEvent[];
  inventories: InventorySnapshot[];
  me(): { id: string; x: number; y: number };
}

async function makeTown(overrides: TownRoomOverrides = {}): Promise<{ room: TownRoom; clock: ManualClock }> {
  const clock: ManualClock = { t: 2_000_000 };
  configureTownRoom({ manualClock: clock, random: () => 0.5, playerSpawnJitter: 0, ...overrides });
  const room = (await colyseus.createRoom(ROOM_TOWN, {})) as unknown as TownRoom;
  return { room, clock };
}

async function enter(room: TownRoom, playerKey: string, extra: Record<string, unknown> = {}): Promise<TownPlayer> {
  // ไม่มีตั๋วต้องเข้าแมพล่าสุด: ตั้งให้ตัวละครทดสอบอยู่เมืองแล้ว (ตัวละครใหม่จะถูกส่งไปทุ่ง · ทดสอบใน cross-room.test.ts)
  const { playerId } = await services.save.loadOrCreatePlayer(playerKey, "Town");
  await services.world.setLastMap(playerId, TOWN_MAP_ID);
  const sdk = (await colyseus.sdk.joinById(room.roomId, { playerKey, name: "Town", ...extra })) as SdkRoom;
  const p: TownPlayer = {
    sdk,
    sessionId: sdk.sessionId,
    interactions: [],
    rejected: [],
    answers: [],
    quests: [],
    transfers: [],
    inventories: [],
    me: () => (sdk.state as any).players.get(sdk.sessionId),
  };
  sdk.onMessage(S2C.interaction, (m: InteractionEvent) => {
    p.interactions.push(m);
    p.answers.push(m);
  });
  sdk.onMessage(S2C.rejected, (m: RejectedEvent) => {
    p.rejected.push(m);
    p.answers.push(m);
  });
  sdk.onMessage(S2C.quest, (m: QuestEvent) => p.quests.push(m));
  sdk.onMessage(S2C.transfer, (m: TransferEvent) => p.transfers.push(m));
  sdk.onMessage(S2C.inventory, (m: InventorySnapshot) => p.inventories.push(m));
  await (sdk as any).waitForInitialState();
  await until(() => p.quests.length > 0 && p.inventories.length > 0, "ได้ภารกิจและกระเป๋าตอนเข้า");
  return p;
}

async function until(check: () => boolean, label: string, timeoutMs = 3000): Promise<void> {
  const started = Date.now();
  while (!check()) {
    if (Date.now() - started > timeoutMs) throw new Error(`รอไม่ครบเวลา: ${label}`);
    await new Promise((r) => setTimeout(r, 10));
  }
}
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** ส่งคำขอคุยแล้วรอคำตอบ (interaction หรือ rejected) */
async function interact(p: TownPlayer, requestId: string, targetId: string): Promise<InteractionEvent | RejectedEvent> {
  const before = p.answers.length;
  p.sdk.send(C2S.interact, { requestId, targetId });
  await until(() => p.answers.length > before, `คำตอบของ ${requestId}`);
  return p.answers[before]!;
}

/** กดเดินค้าง ms มิลลิวินาที แล้วปล่อย */
async function walk(room: TownRoom, p: TownPlayer, moveX: number, moveY: number, ms: number) {
  const moved = (room as any).waitForMessage(C2S.input);
  p.sdk.send(C2S.input, { seq: 1, moveX, moveY });
  await moved;
  room.advance(ms);
  const stopped = (room as any).waitForMessage(C2S.input);
  p.sdk.send(C2S.input, { seq: 2, moveX: 0, moveY: 0 });
  await stopped;
}

/** ตำแหน่งบนเซิร์ฟเวอร์ (ไม่ต้องรอสถานะชุดถัดไปเดินทางถึงเครื่องผู้เล่น) */
function at(room: TownRoom, p: TownPlayer): { x: number; y: number } {
  const s = room.state.players.get(p.sessionId)!;
  return { x: s.x, y: s.y };
}

async function playerIdOf(key: string): Promise<string> {
  return (await services.save.loadOrCreatePlayer(key, "Town")).playerId;
}

test("เข้าเมือง: แมพ town-01 ไม่มีมอนและของ เกิดที่จุดเกิด ได้กระเป๋า ภารกิจ 0/1 และจดแมพล่าสุด", async () => {
  const { room } = await makeTown();
  const p = await enter(room, "town-key-enter");
  const state = p.sdk.state as any;
  assert.equal(state.mapId, TOWN_MAP_ID);
  assert.deepEqual([...state.monsters.keys()], [TOWN_DUMMY.id], "(G3.12) มีแต่หุ่นวัดดาเมจ ไม่มีมอน");
  assert.equal(state.drops.size, 0);
  assert.deepEqual({ x: p.me().x, y: p.me().y }, SPAWN);
  assert.deepEqual(p.quests[0], { quests: [{ questId: FIRST_STEPS_QUEST.id, progress: 0, goal: 1, completed: false }] });
  await until(() => p.inventories.length === 1, "กระเป๋า");
  const id = p.me().id;
  assert.equal(await services.world.getLastMap(id), TOWN_MAP_ID);
  await p.sdk.leave();
});

test("คุย: ไกลเกิน too-far · ยามหน้ากิลด์และยามประตูเมือง not-interactive · ไม่รู้จัก unknown-target · ผิดรูปแบบ bad-request", async () => {
  const { room } = await makeTown();
  const p = await enter(room, "town-key-reject");
  assert.ok(Math.hypot(CLERK.x - SPAWN.x, CLERK.y - SPAWN.y) > TALK_RANGE, "จุดเกิดอยู่นอกระยะคุยของเจ้าหน้าที่");
  assert.deepEqual(await interact(p, "r-far", "guild-clerk"), { requestId: "r-far", reason: "too-far" });
  assert.deepEqual(await interact(p, "r-guard", "gate-guard-west"), { requestId: "r-guard", reason: "not-interactive" });
  assert.deepEqual(await interact(p, "r-gate-w", "town-gate-guard-west"), { requestId: "r-gate-w", reason: "not-interactive" });
  assert.deepEqual(await interact(p, "r-gate-e", "town-gate-guard-east"), { requestId: "r-gate-e", reason: "not-interactive" });
  assert.deepEqual(await interact(p, "r-who", "nobody"), { requestId: "r-who", reason: "unknown-target" });
  const before = p.rejected.length;
  p.sdk.send(C2S.interact, { requestId: "r-bad" });
  await until(() => p.rejected.length > before, "bad-request");
  assert.deepEqual(p.rejected.at(-1), { requestId: "r-bad", reason: "bad-request" });
  // ภารกิจไม่เปลี่ยนจากการคุยที่ถูกปฏิเสธ
  assert.equal(p.quests.length, 1);
  await p.sdk.leave();
});

test("เดินไปหาเจ้าหน้าที่กิลด์แล้วคุย: ภารกิจ 1/1 · requestId เดิมได้คำตอบเดิมไม่แจ้งซ้ำ · คุยใหม่ยัง 1/1", async () => {
  const { room } = await makeTown();
  const p = await enter(room, "town-key-talk");
  await walk(room, p, 1, 0, 1000);
  const me = { ...at(room, p), id: p.me().id };
  assert.ok(me.x > SPAWN.x + 200, "เดินไปทางขวาได้จริง");
  assert.ok(Math.hypot(CLERK.x - me.x, CLERK.y - me.y) <= TALK_RANGE, "เดินจนอยู่ในระยะคุย");

  const first = await interact(p, "talk-1", "guild-clerk");
  assert.deepEqual(first, { requestId: "talk-1", targetId: "guild-clerk", kind: "talk", lines: [...CLERK.lines] });
  await until(() => p.quests.length === 2, "แจ้งความคืบหน้าภารกิจ");
  assert.deepEqual(p.quests[1], { quests: [{ questId: FIRST_STEPS_QUEST.id, progress: 1, goal: 1, completed: true }] });

  // ส่งคำขอเดิมซ้ำ (เน็ตไม่ดี): คำตอบเดิม ไม่มีแจ้งภารกิจรอบใหม่
  const replay = await interact(p, "talk-1", "guild-clerk");
  assert.deepEqual(replay, first);
  // คุยใหม่: ยัง 1/1 ไม่แจ้งเพราะไม่มีอะไรเปลี่ยน
  const second = await interact(p, "talk-2", "guild-clerk");
  assert.equal((second as InteractionEvent).kind, "talk");
  await sleep(60);
  assert.equal(p.quests.length, 2);
  assert.deepEqual(await services.world.getQuests(me.id), [
    { questId: FIRST_STEPS_QUEST.id, progress: 1, goal: 1, completed: true },
  ]);
  await p.sdk.leave();
});

test("เปิดกระดานภารกิจในระยะ: ได้ kind board ไม่นับภารกิจ", async () => {
  const layout = { ...TOWN, spawn: { x: BOARD.x + 30, y: BOARD.y + 50, clearRadius: 0 } };
  const { room } = await makeTown({ layout });
  const p = await enter(room, "town-key-board");
  const answer = await interact(p, "board-1", "quest-board");
  assert.deepEqual(answer, { requestId: "board-1", targetId: "quest-board", kind: "board", lines: [...BOARD.lines] });
  await sleep(60);
  assert.equal(p.quests.length, 1);
  assert.equal(p.quests[0]!.quests[0]!.progress, 0);
  await p.sdk.leave();
});

test("ปิดเปิดเซิร์ฟเวอร์แล้วภารกิจยัง 1/1 (บันทึกใน SQLite)", async () => {
  const key = "town-key-restart";
  const near = { ...TOWN, spawn: { x: CLERK.x - 60, y: CLERK.y + 40, clearRadius: 0 } };
  let { room } = await makeTown({ layout: near });
  let p = await enter(room, key);
  await interact(p, "restart-talk", "guild-clerk");
  await until(() => p.quests.length === 2, "ภารกิจครบ");

  // ปิดห้องทั้งหมดและไฟล์บันทึก แล้วเปิดไฟล์เดิมใหม่ เหมือนปิดเปิดเซิร์ฟเวอร์
  await colyseus.cleanup();
  await services.save.close();
  services = createDurableServices(file);
  setServices(legacyQuests(services));

  ({ room } = await makeTown({ layout: near }));
  p = await enter(room, key);
  assert.deepEqual(p.quests[0], { quests: [{ questId: FIRST_STEPS_QUEST.id, progress: 1, goal: 1, completed: true }] });
  // คุยอีกหลังเปิดใหม่ (requestId เดิมด้วย): ไม่นับเพิ่ม ไม่แจ้งเปลี่ยน
  await interact(p, "restart-talk", "guild-clerk");
  await sleep(60);
  assert.equal(p.quests.length, 1);
  await p.sdk.leave();
});

test("ตั๋วย้ายแมพ: ใช้ได้ครั้งเดียว · ส่งซ้ำ/ของคนอื่น/หมดอายุ = เข้าที่จุดเกิดปกติ และไม่เสียตั๋วของเจ้าของ", async () => {
  const { room, clock } = await makeTown();
  // ห้องว่างแล้วไม่ปิดเอง (ทดสอบเข้าออกห้องเดิมหลายรอบ) · ปิดเองตอนจบเสมอ แม้ทดสอบล้ม
  room.autoDispose = false;
  try {
    await ticketRounds(room, clock);
  } finally {
    await room.disconnect();
  }
});

async function ticketRounds(room: TownRoom, clock: ManualClock) {
  const owner = await playerIdOf("town-key-ticket-owner");
  const arrive = arrivalPoint(TOWN_LINKED, FIRST_MAP.id)!;
  const issue = (playerId: string) =>
    getTransferDesk().issue({ playerId, fromMapId: FIRST_MAP.id, toMapId: TOWN_MAP_ID, linkId: "town-gate", arrive, now: clock.t });

  // ของคนอื่น: คนแอบใช้เกิดที่จุดเกิด ตั๋วยังไม่หาย
  const t1 = issue(owner);
  const thief = await enter(room, "town-key-ticket-thief", { transferTicket: t1.id });
  assert.deepEqual({ x: thief.me().x, y: thief.me().y }, SPAWN);
  assert.deepEqual(room.lastRedeem.get(thief.me().id), { ok: false, reason: "not-yours" });
  await thief.sdk.leave();

  // เจ้าของใช้ได้: ยืนที่จุดมาถึง
  let p = await enter(room, "town-key-ticket-owner", { transferTicket: t1.id });
  assert.deepEqual({ x: p.me().x, y: p.me().y }, arrive);
  assert.equal(room.lastRedeem.get(owner)?.ok, true);
  await p.sdk.leave();

  // ส่งตั๋วเดิมซ้ำ (เข้าใหม่ด้วยตั๋วเดิม): จุดเกิดปกติ ไม่ได้อะไรซ้ำ
  p = await enter(room, "town-key-ticket-owner", { transferTicket: t1.id });
  assert.deepEqual({ x: p.me().x, y: p.me().y }, SPAWN);
  assert.deepEqual(room.lastRedeem.get(owner), { ok: false, reason: "used" });
  await p.sdk.leave();

  // หมดอายุ: 30 วินาทีหลังออกตั๋ว
  const t2 = issue(owner);
  clock.t += TRANSFER_TICKET_MS;
  p = await enter(room, "town-key-ticket-owner", { transferTicket: t2.id });
  assert.deepEqual({ x: p.me().x, y: p.me().y }, SPAWN);
  assert.deepEqual(room.lastRedeem.get(owner), { ok: false, reason: "expired" });
  await p.sdk.leave();

  // ตั๋วผิดรูปแบบไม่ทำให้เข้าห้องไม่ได้
  p = await enter(room, "town-key-ticket-owner", { transferTicket: 12345 });
  assert.deepEqual({ x: p.me().x, y: p.me().y }, SPAWN);
  assert.equal(room.lastRedeem.get(owner), null);
  await p.sdk.leave();
}

test("เดินขึ้นเหนือเข้าประตูเมือง v69: ได้ตั๋วไปทุ่ง (ห้อง field) 1 ใบ ผู้เล่นถูกแช่ ตั๋วใช้ที่ทุ่งได้ครั้งเดียว", async () => {
  // เกิดที่จุดลงใต้ประตูเมือง (ที่เดียวกับคนที่มาจากทุ่ง) ประตูอยู่ไกลจากจุดเกิดกลางเมือง
  const { room, clock } = await makeTown({ layout: { ...TOWN_LINKED, spawn: { ...TOWN_GATE.arrive, clearRadius: 0 } } });
  const p = await enter(room, "town-key-gate");
  const id = p.me().id;
  const gate = TOWN_GATE;
  // เดินขึ้นเหนือตรง ๆ (ผังชนจริง) จนเข้าวงประตู
  await walk(room, p, 0, -1, 1000);
  await until(() => p.transfers.length === 1, "ได้ตั๋วย้ายแมพ");
  const ev = p.transfers[0]!;
  assert.equal(ev.fromMapId, TOWN_MAP_ID);
  assert.equal(ev.toMapId, FIRST_MAP.id);
  assert.equal(ev.roomName, ROOM_FIELD);
  assert.equal(ev.linkId, "meadow-gate");
  assert.ok(ev.expiresAt > clock.t && ev.expiresAt <= clock.t + TRANSFER_TICKET_MS);
  const stoppedAt = at(room, p);
  assert.ok(Math.hypot(stoppedAt.x - gate.x, stoppedAt.y - gate.y) <= gate.radius, "หยุดในวงจุดเชื่อม");

  // ถูกแช่: กดเดินถอยลงก็ไม่ขยับ และไม่ได้ตั๋วเพิ่ม
  await walk(room, p, 0, 1, 500);
  await sleep(40);
  assert.deepEqual(at(room, p), stoppedAt);
  assert.equal(p.transfers.length, 1);

  // ห้องทุ่งใช้ตั๋ว (ลูกทีม ก จะต่อใน FieldRoom): ได้จุดมาถึงของทุ่ง ใช้ซ้ำไม่ได้
  const desk = getTransferDesk();
  const used = desk.redeem({ ticketId: ev.ticket, playerId: id, mapId: FIRST_MAP.id, now: clock.t });
  assert.equal(used.ok, true);
  assert.deepEqual(used.ok && used.ticket.arrive, arrivalPoint(MEADOW_01, TOWN_MAP_ID));
  assert.deepEqual(desk.redeem({ ticketId: ev.ticket, playerId: id, mapId: FIRST_MAP.id, now: clock.t }), {
    ok: false,
    reason: "used",
  });
  await p.sdk.leave();
});

test("เมืองไม่มีการต่อสู้: โจมตีและเก็บของตอบ no-combat", async () => {
  const { room } = await makeTown();
  const p = await enter(room, "town-key-combat");
  p.sdk.send(C2S.attack, { requestId: "atk-1", kind: "basic", aimX: 0, aimY: 0 });
  p.sdk.send(C2S.pickup, { requestId: "pick-1", dropId: "d1" });
  await until(() => p.rejected.length === 2, "ปฏิเสธทั้งสองคำขอ");
  assert.deepEqual(p.rejected, [
    { requestId: "atk-1", reason: "no-combat" },
    { requestId: "pick-1", reason: "no-combat" },
  ]);
  await p.sdk.leave();
});

test("(G3.12) หุ่นวัดดาเมจ: ไกล = no-combat ใกล้ = ตีได้ · สองคนตีพร้อมกันเลขแยกกัน · เปิดหน้าใหม่แล้วตีต่อได้ · ไม่ได้ EXP", async () => {
  const { room } = await makeTown();
  const a = await enter(room, "town-dummy-a");
  const b = await enter(room, "town-dummy-b");
  const listen = (p: TownPlayer) => {
    const got = { rounds: [] as DummyRound[], hits: [] as HitEvent[] };
    p.sdk.onMessage(S2C.dummyMeter, (m: DummyRound) => got.rounds.push(m));
    p.sdk.onMessage(S2C.hit, (m: HitEvent) => got.hits.push(m));
    p.sdk.onMessage(S2C.action, () => {});
    p.sdk.onMessage(S2C.growth, () => {});
    return got;
  };
  const la = listen(a);
  const lb = listen(b);
  const swing = async (p: TownPlayer, requestId: string) => {
    const got = (room as any).waitForMessage(C2S.attack);
    p.sdk.send(C2S.attack, { requestId, kind: "basic", targetId: TOWN_DUMMY.id, aimX: TOWN_DUMMY.x, aimY: TOWN_DUMMY.y });
    await got;
    room.advance(900);
  };
  // ยกเลิกการร่ายโดยไม่มีสนาม: ไม่ถูกตัดการเชื่อมต่อ
  a.sdk.send(C2S.mageCancel, {});
  const place = (p: TownPlayer, dx: number) => Object.assign(room.state.players.get(p.sessionId)!, { x: TOWN_DUMMY.x + dx, y: TOWN_DUMMY.y });
  place(a, 500);
  await swing(a, "far");
  await until(() => a.rejected.length === 1, "ไกลเกินระยะ");
  assert.deepEqual(a.rejected, [{ requestId: "far", reason: "no-combat" }]);

  place(a, 90);
  place(b, -90);
  await swing(a, "a1");
  await swing(a, "a2");
  await swing(b, "b1");
  await until(() => la.rounds.length === 2 && lb.rounds.length === 1, "ผลรอบของแต่ละคน");
  assert.deepEqual([la.rounds[1]!.hits, lb.rounds[0]!.hits], [2, 1], "ใครตีใครนับ");
  await until(() => la.hits.length === 3 && lb.hits.length === 3, "ทั้งสองคนเห็นดาเมจของกันและกัน");
  assert.equal(la.rounds[1]!.total, la.hits[0]!.damage + la.hits[1]!.damage);
  const seat = room.state.players.get(a.sessionId)!;
  assert.deepEqual([seat.exp, seat.level], [0, 1]);
  assert.equal(room.state.drops.size, 0);
  assert.equal(room.state.monsters.get(TOWN_DUMMY.id)!.hp, TOWN_DUMMY.shownHp);

  // เปิดหน้าใหม่: ที่เดิม นับรอบใหม่ เดินได้
  const again = await enter(room, "town-dummy-a");
  const lc = listen(again);
  await swing(again, "c1");
  await until(() => lc.rounds.length === 1, "ตีต่อได้หลังเปิดหน้าใหม่");
  assert.deepEqual([lc.rounds[0]!.round, lc.rounds[0]!.hits], [1, 1]);
  const from = at(room, again).x;
  await walk(room, again, 1, 0, 500);
  assert.ok(at(room, again).x > from + 60, "เดินต่อได้หลังตีหุ่น");

  // หลุดระหว่างตี: ท่าที่ค้างไม่ทำให้ห้องล้ม
  b.sdk.send(C2S.attack, { requestId: "b2", kind: "basic", targetId: TOWN_DUMMY.id, aimX: TOWN_DUMMY.x, aimY: TOWN_DUMMY.y });
  await b.sdk.leave();
  room.advance(1000);
  await again.sdk.leave();
});

test("(G18.30) closingPage in the village: hidden at once, socket dropped by the server, later input ignored, reconnect shows the body again", async () => {
  const { room } = await makeTown();
  const a = await enter(room, "key-town-page-close-a");
  const b = await enter(room, "key-town-page-close-b");
  const before = { ...a.me() };
  const token = a.sdk.reconnectionToken;
  (a.sdk as any).reconnection.enabled = false;
  let closedWith: number | undefined;
  a.sdk.onLeave((code: number) => (closedWith = code));
  a.sdk.send(C2S.closingPage);
  a.sdk.send(C2S.input, { seq: 1, moveX: 1, moveY: 0 });
  await until(() => closedWith !== undefined, "เซิร์ฟเวอร์ตัดซ็อกเก็ตเอง");
  assert.equal(closedWith, 4010, "ตัดแบบหลุด (MAY_TRY_RECONNECT) ไม่ใช่ออกถาวร");
  const seat = room.state.players.get(a.sessionId)!;
  assert.deepEqual([seat.pageClosed, seat.disconnected], [true, true]);
  await until(() => (b.sdk.state as any).players.get(a.sessionId)?.pageClosed === true, "B ได้ยินว่า A ปิดหน้า");
  room.advance(1000);
  assert.deepEqual([seat.x, seat.y], [before.x, before.y], "เดินต่อหลังปิดหน้าไม่ได้");

  const back = await colyseus.sdk.reconnect(token);
  assert.equal(back.sessionId, a.sessionId);
  await until(() => room.state.players.get(a.sessionId)?.disconnected === false, "กลับมาแล้ว");
  assert.equal(room.state.players.get(a.sessionId)!.pageClosed, false, "กลับมาแล้วเห็นตัวอีก");
  await until(() => (b.sdk.state as any).players.get(a.sessionId)?.pageClosed === false, "B เห็น A อีกครั้ง");
  await back.leave();
  await b.sdk.leave();
});

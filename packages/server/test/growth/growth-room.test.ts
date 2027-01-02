// ระบบเติบโตผ่านห้องจริง (เมืองและทุ่ง) + SQLite จริง · เจ้าของไฟล์: ลูกทีม ข (14 ธ.ค. 2026)
// S2C.growth ถึงเจ้าของคนเดียว · Job Lv อยู่ในสถานะห้อง (ทุกคนเห็น) · ลงแต้ม หลุด ต่อใหม่ ส่ง requestId เดิมซ้ำ = ไม่หักซ้ำ
// ส่งซ้ำพร้อมกัน · ออกแล้วเข้าห้องใหม่โหลดจากไฟล์ · requestId ผิดรูป · ถือตั๋วย้ายแมพ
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
  REJECT_TRANSFERRING,
  S2C,
  type AllocateStatsResult,
  type GrowthSnapshot,
  type LearnSkillsResult,
  type RejectedEvent,
  type TransferEvent,
} from "@upclass/shared";
import { ITEM } from "@upclass/shared/data/items.ts";
import { MAIN_QUEST_POINTS, MAIN_QUEST_DATA } from "@upclass/shared/data/main-quests.ts";
import { playerMaxHp } from "@upclass/shared/data/progression.ts";
import { bagRulesOf } from "../../src/shop/shop-service.ts";
import { GROWTH, SKILL_BY_ID } from "@upclass/shared/data/growth.ts";
import { TOWN_01, type MapLayout } from "@upclass/shared/data/maps.ts";
import { ROOM_TOWN, TOWN_MAP_ID } from "@upclass/shared/data/world.ts";
import { skillPointsEarned, statPointsEarned, zeroStats } from "@upclass/shared/rules/growth.ts";
import { createServer } from "../../src/app.ts";
import { createDurableServices, type DurableServices } from "../../src/persistence/index.ts";
import { resetFieldRoomConfig, type ManualClock } from "../../src/rooms/config.ts";
import type { FieldRoom } from "../../src/rooms/FieldRoom.ts";
import { configureTownRoom, resetTownRoomConfig, type TownRoomOverrides } from "../../src/town/config.ts";
import type { TownRoom } from "../../src/town/TownRoom.ts";
import { resetPresence } from "../../src/world/presence.ts";
import { resetTransferDesk } from "../../src/world/transfer-desk.ts";
import { bootFreePort } from "../rooms/boot-free-port.ts";
import { makeRoom } from "../rooms/helpers.ts";

const dir = mkdtempSync(joinPath(tmpdir(), "upclass-growth-"));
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

const SKILL1 = "warrior.thrust"; // (G5.92) ท่าที่ไม่ต้องเรียนท่าอื่นก่อน
const GATE = TOWN_01.links!.find((l) => l.id === "meadow-gate")!;
const AT_GATE: MapLayout = {
  ...TOWN_01,
  links: TOWN_01.links!.map((l) => (l.id === "meadow-gate" ? { ...l, to: FIRST_MAP.id } : l)),
  spawn: { ...GATE.arrive, clearRadius: 0 },
};

type Answer = { type: string; msg: AllocateStatsResult | LearnSkillsResult | RejectedEvent };

interface Grower {
  sdk: SdkRoom;
  sessionId: string;
  playerId: string;
  growths: GrowthSnapshot[];
  /** คำตอบ allocateStatsResult / learnSkillsResult / rejected ตามลำดับ */
  answers: Answer[];
  transfers: TransferEvent[];
}

function watch(sdk: SdkRoom, playerId: string): Grower {
  const p: Grower = { sdk, sessionId: sdk.sessionId, playerId, growths: [], answers: [], transfers: [] };
  sdk.onMessage(S2C.growth, (m: GrowthSnapshot) => p.growths.push(m));
  for (const type of [S2C.allocateStatsResult, S2C.learnSkillsResult, S2C.rejected]) {
    sdk.onMessage(type, (msg: Answer["msg"]) => p.answers.push({ type, msg }));
  }
  sdk.onMessage(S2C.transfer, (m: TransferEvent) => p.transfers.push(m));
  // ข้อความอื่นที่ห้องส่ง (กระเป๋า ภารกิจ ฯลฯ) ไม่ต้องใช้ในเทสต์นี้
  for (const type of [S2C.inventory, S2C.quest]) sdk.onMessage(type, () => {});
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

async function makeTown(overrides: TownRoomOverrides = {}): Promise<{ room: TownRoom; clock: ManualClock }> {
  const clock: ManualClock = { t: 5_000_000 };
  configureTownRoom({ manualClock: clock, random: () => 0.5, playerSpawnJitter: 0, ...overrides });
  const room = (await colyseus.createRoom(ROOM_TOWN, {})) as unknown as TownRoom;
  return { room, clock };
}

async function enterTown(room: TownRoom, playerKey: string): Promise<Grower> {
  const { playerId } = await services.save.loadOrCreatePlayer(playerKey, "Grower");
  await services.world.setLastMap(playerId, TOWN_MAP_ID);
  const sdk = (await colyseus.sdk.joinById(room.roomId, { playerKey, name: "Grower" })) as SdkRoom;
  const p = watch(sdk, playerId);
  await (sdk as any).waitForInitialState();
  await until(() => p.growths.length > 0, "ได้ S2C.growth ตอนเข้าเมือง");
  return p;
}

async function enterField(room: FieldRoom, playerKey: string): Promise<Grower> {
  const { playerId } = await services.save.loadOrCreatePlayer(playerKey, "Grower");
  const sdk = (await colyseus.sdk.joinById(room.roomId, { playerKey, name: "Grower" })) as SdkRoom;
  const p = watch(sdk, playerId);
  await (sdk as any).waitForInitialState();
  await until(() => p.growths.length > 0, "ได้ S2C.growth ตอนเข้าทุ่ง");
  return p;
}

/** ส่งคำขอแล้วรอคำตอบถัดไป */
async function ask<T extends Answer["msg"]>(p: Grower, type: string, msg: unknown): Promise<{ type: string; msg: T }> {
  const before = p.answers.length;
  p.sdk.send(type, msg);
  await until(() => p.answers.length > before, `คำตอบของ ${type}`);
  return p.answers[before] as { type: string; msg: T };
}
const allocate = (p: Grower, requestId: unknown, add: unknown) => ask<AllocateStatsResult>(p, C2S.allocateStats, { requestId, add });
const learn = (p: Grower, requestId: unknown, ranks: unknown) => ask<LearnSkillsResult>(p, C2S.learnSkills, { requestId, ranks });

async function drop(p: Grower): Promise<void> {
  (p.sdk as any).reconnection.enabled = false;
  await p.sdk.leave(false);
}

const saved = (playerId: string) => services.growth.loadGrowth(playerId);

test("เมือง: S2C.growth ถึงเจ้าของคนเดียว · Job Lv อยู่ในสถานะห้อง คนอื่นเห็น · ลงสเตตัสได้ผลพร้อม growth ใหม่", async () => {
  const { room } = await makeTown();
  const a = await enterTown(room, "growth-town-a");
  const b = await enterTown(room, "growth-town-b");
  const g0 = a.growths[0]!;
  assert.equal(g0.jobId, GROWTH.job.startJobId);
  assert.equal(g0.jobLevel, 1);
  assert.equal(g0.statPoints, statPointsEarned(1));
  assert.equal(g0.mp, g0.maxMp, "เข้าเกมมานาเต็ม");
  assert.deepEqual(g0.statsAdded, zeroStats());
  await until(() => (b.sdk.state as any).players.get(a.sessionId) !== undefined, "B เห็น A");
  assert.equal((b.sdk.state as any).players.get(a.sessionId).jobLevel, 1, "Job Lv สาธารณะ");
  assert.equal(b.growths.length, 1);

  const r = (await allocate(a, "town-a-1", { str: 2, int: 1 })).msg;
  assert.equal(r.ok, true);
  assert.deepEqual(r.added, { str: 2, int: 1 });
  assert.equal(r.spent, 3);
  assert.equal(r.repeated, undefined);
  assert.equal(r.growth.statPoints, statPointsEarned(1) - 3);
  assert.equal(r.growth.stats.str, GROWTH.stats.base.str + 2);
  await until(() => a.growths.length === 2, "ได้ growth ใหม่หลังลงแต้ม");
  assert.deepEqual(a.growths[1], r.growth);
  await sleep(60);
  assert.equal(b.growths.length, 1, "คนอื่นไม่ได้ข้อมูลเติบโตของ A");
  assert.equal(b.answers.length, 0);
  assert.deepEqual((await saved(a.playerId)).record.statsAdded, { ...zeroStats(), str: 2, int: 1 });

  // ไม่ผ่าน: ได้คำตอบ ok:false พร้อม growth ปัจจุบัน ไม่มีอะไรเปลี่ยน ไม่ส่ง growth แยก
  const bad = (await allocate(a, "town-a-2", { str: 99 })).msg;
  assert.deepEqual({ ...bad, growth: undefined }, { requestId: "town-a-2", ok: false, reason: "not-enough-points", spent: 0, growth: undefined });
  assert.deepEqual(bad.growth, r.growth);
  const unknown = (await allocate(a, "town-a-3", { atk: 1 })).msg;
  assert.equal(unknown.reason, "unknown-stat");
  await sleep(40);
  assert.equal(a.growths.length, 2);
  await a.sdk.leave();
  await b.sdk.leave();
});

test("เมือง: หลุดก่อนได้คำตอบ ต่อใหม่ได้ growth ซ้ำ ส่ง requestId เดิมได้ผลเดิม repeated ไม่หักซ้ำ · ส่งซ้ำพร้อมกันลงครั้งเดียว", async () => {
  const { room } = await makeTown();
  const a = await enterTown(room, "growth-town-lost");
  const token = a.sdk.reconnectionToken;
  const handled = (room as any).waitForMessage(C2S.allocateStats);
  a.sdk.send(C2S.allocateStats, { requestId: "lost-1", add: { vit: 2 } });
  await drop(a);
  await handled;
  const until2 = async () => {
    const started = Date.now();
    while ((await saved(a.playerId)).record.statsAdded.vit !== 2) {
      if (Date.now() - started > 4000) throw new Error("เซิร์ฟเวอร์ไม่ได้บันทึก");
      await sleep(10);
    }
  };
  await until2();

  const back = watch(await colyseus.sdk.reconnect(token), a.playerId);
  await until(() => back.growths.length >= 1, "ต่อใหม่แล้วได้ growth");
  assert.equal(back.growths[0]!.statsAdded.vit, 2);
  assert.equal(back.growths[0]!.statPoints, statPointsEarned(1) - 2);
  const replay = (await allocate(back, "lost-1", { vit: 2 })).msg;
  assert.equal(replay.ok, true);
  assert.equal(replay.repeated, true);
  assert.deepEqual(replay.added, { vit: 2 });
  assert.equal(replay.spent, 2);
  assert.equal(replay.growth.statPoints, statPointsEarned(1) - 2);
  assert.equal((await saved(a.playerId)).record.statsAdded.vit, 2, "ลงครั้งเดียว");

  // ส่ง requestId เดียวกันสองครั้งติดกัน (ยังไม่ทันได้คำตอบ)
  const before = back.answers.length;
  const growthsBefore = back.growths.length;
  back.sdk.send(C2S.allocateStats, { requestId: "dup-1", add: { dex: 1 } });
  back.sdk.send(C2S.allocateStats, { requestId: "dup-1", add: { dex: 1 } });
  await until(() => back.answers.length === before + 2, "สองคำตอบ");
  const [x, y] = back.answers.slice(before).map((r) => r.msg as AllocateStatsResult);
  assert.deepEqual([x!.ok, x!.spent, x!.repeated], [true, 1, undefined], "คำตอบแรกคือครั้งที่ลงจริง");
  assert.deepEqual([y!.ok, y!.spent, y!.repeated], [true, 1, true], "คำตอบที่สองบอกว่าซ้ำ");
  assert.equal((await saved(a.playerId)).record.statsAdded.dex, 1, "ลงครั้งเดียว");
  await sleep(40);
  assert.equal(back.growths.length, growthsBefore + 1, "growth ใหม่แค่ครั้งเดียว");
  await back.sdk.leave();
});

test("ออกจากเกมแล้วเข้าห้องใหม่: โหลดค่าจากไฟล์ (รองานที่ค้างก่อน) · requestId เดิมยังกันซ้ำข้ามห้อง", async () => {
  const first = await makeTown();
  const a = await enterTown(first.room, "growth-rejoin");
  a.sdk.send(C2S.allocateStats, { requestId: "rejoin-1", add: { agi: 3 } });
  await a.sdk.leave();
  const second = await makeTown();
  const again = await enterTown(second.room, "growth-rejoin");
  assert.equal(again.growths[0]!.statsAdded.agi, 3, "ห้องใหม่เห็นค่าที่ลงไปแล้ว");
  const replay = (await allocate(again, "rejoin-1", { agi: 3 })).msg;
  assert.equal(replay.repeated, true);
  assert.equal((await saved(a.playerId)).record.statsAdded.agi, 3);
  await again.sdk.leave();
});

test("ทุ่ง: Job Lv จากไฟล์ขึ้นสถานะห้อง · ลงสกิล หลุด ต่อใหม่ ส่งซ้ำไม่หักซ้ำ · ลงสเตตัสในทุ่งได้", async () => {
  const { playerId } = await services.save.loadOrCreatePlayer("growth-field", "Grower");
  await services.save.applyKillReward({ rewardId: "seed-job", playerId, expGained: 0, newLevel: 1, newExp: 0, newJobLevel: 3, newJobExp: 4 });
  const { room } = await makeRoom(colyseus, { slimes: [], spawn: { x: 600, y: 600 } });
  const a = await enterField(room, "growth-field");
  assert.equal(a.growths[0]!.jobLevel, 3);
  assert.equal(a.growths[0]!.jobExp, 4);
  assert.equal(a.growths[0]!.skillPoints, skillPointsEarned(3) + GROWTH.skillPoints.classStart, "Job 3 + แต้มตั้งต้นของผังอาชีพ (G5.92)");
  assert.equal((a.sdk.state as any).players.get(a.sessionId).jobLevel, 3);

  const target = SKILL_BY_ID.get(SKILL1)!.startRank + 1;
  const token = a.sdk.reconnectionToken;
  const handled = (room as any).waitForMessage(C2S.learnSkills);
  a.sdk.send(C2S.learnSkills, { requestId: "field-skill-1", ranks: { [SKILL1]: target } });
  await drop(a);
  await handled;
  const started = Date.now();
  while ((await saved(playerId)).record.skillsLearned[SKILL1] !== 1) {
    if (Date.now() - started > 4000) throw new Error("เซิร์ฟเวอร์ไม่ได้บันทึกสกิล");
    await sleep(10);
  }
  const back = watch(await colyseus.sdk.reconnect(token), playerId);
  await until(() => back.growths.length >= 1, "ต่อใหม่แล้วได้ growth");
  assert.equal(back.growths[0]!.skillRanks[SKILL1], target);
  const replay = (await learn(back, "field-skill-1", { [SKILL1]: target })).msg;
  assert.deepEqual([replay.ok, replay.repeated, replay.spent], [true, true, 1]);
  assert.deepEqual(replay.ranks, { [SKILL1]: target });
  // requestId ใหม่ เป้าเดิม = ไม่มีอะไรให้ลง
  const same = (await learn(back, "field-skill-2", { [SKILL1]: target })).msg;
  assert.equal(same.reason, "nothing-to-learn");
  const passive = (await learn(back, "field-skill-3", { "warrior.steadfast": 2 })).msg;
  assert.equal(passive.ok, true);
  assert.deepEqual((await saved(playerId)).record.skillsLearned, { [SKILL1]: 1, "warrior.steadfast": 2 });

  const stats = (await allocate(back, "field-stat-1", { luk: 1 })).msg;
  assert.equal(stats.ok, true);
  await back.sdk.leave();
});

test("requestId ผิดรูปถูกปฏิเสธ bad-request · ถือตั๋วย้ายแมพถูกปฏิเสธ transferring · ไม่มีอะไรเปลี่ยน · ไม่ถูกตัดการเชื่อมต่อ", async () => {
  const { room } = await makeTown({ layout: AT_GATE });
  const a = await enterTown(room, "growth-gate");
  assert.deepEqual((await allocate(a, undefined, { str: 1 })).msg, { reason: "bad-request" });
  assert.deepEqual((await allocate(a, "", { str: 1 })).msg, { reason: "bad-request" });
  assert.deepEqual((await learn(a, 42, { [SKILL1]: 3 })).msg, { reason: "bad-request" });
  // ยาวเกินกำหนด (128) = ผิดรูป ส่งกลับแค่ 128 ตัวแรก
  assert.deepEqual((await allocate(a, "x".repeat(129), { str: 1 })).msg, { requestId: "x".repeat(128), reason: "bad-request" });

  const moved = (room as any).waitForMessage(C2S.input);
  a.sdk.send(C2S.input, { seq: 1, moveX: 0, moveY: -1 });
  await moved;
  room.advance(1000);
  await until(() => a.transfers.length === 1, "ได้ตั๋วย้ายแมพ");
  assert.deepEqual((await allocate(a, "gate-1", { str: 1 })).msg, { requestId: "gate-1", reason: REJECT_TRANSFERRING });
  assert.deepEqual((await learn(a, "gate-2", { [SKILL1]: 3 })).msg, { requestId: "gate-2", reason: REJECT_TRANSFERRING });
  assert.deepEqual((await saved(a.playerId)).record.statsAdded, zeroStats());
  assert.equal(a.sdk.connection.isOpen, true, "ยังเชื่อมต่ออยู่");
  await a.sdk.leave();
});

test("G4.15 หัวใจเหล็กคิดจาก HP ฐานครั้งเดียวแม้ส่งซ้ำและต่อใหม่", async () => {
  const key = "growth-heart";
  const { playerId } = await services.save.loadOrCreatePlayer(key, "Heart");
  await services.save.applyKillReward({ rewardId: "seed-heart", playerId, expGained: 0, newLevel: 1, newExp: 0, newJobLevel: 7, newJobExp: 0 });
  const { room } = await makeRoom(colyseus, { slimes: [], spawn: { x: 600, y: 600 } });
  const a = await enterField(room, key);
  const ranks = { "warrior.steadfast": 5, "warrior.heart": 1 };
  const state = () => room.state.players.get(a.sessionId)!;
  const max = Math.round(state().maxHp * 1.03);
  const reply = (await learn(a, "heart-1", ranks)).msg;
  assert.equal(reply.spent, 6); // (G5.111) ตั้งหลัก 5 + หัวใจเหล็ก 1
  assert.deepEqual([state().maxHp, state().hp], [max, max]);
  assert.equal((await learn(a, "heart-1", ranks)).msg.repeated, true);
  assert.equal(state().maxHp, max);
  const token = a.sdk.reconnectionToken;
  await drop(a);
  const back = watch(await colyseus.sdk.reconnect(token), playerId);
  await until(() => back.growths.length >= 1, "ข้อมูลหลังต่อใหม่");
  assert.equal(back.growths[0]!.skillRanks["warrior.heart"], 1);
  assert.equal(state().maxHp, max);
});

test("G4.21 เมืองนับหัวใจเหล็กเหมือนทุ่ง: ลงในเมืองแล้ว HP สูงสุดขึ้นทันที · เข้าเมืองใหม่ยังนับ (สวิตช์ค่าพลังปิด)", async () => {
  const key = "growth-heart-town";
  const { playerId } = await services.save.loadOrCreatePlayer(key, "Heart");
  await services.save.applyKillReward({ rewardId: "seed-heart-town", playerId, expGained: 0, newLevel: 1, newExp: 0, newJobLevel: 7, newJobExp: 0 });
  const { room } = await makeTown();
  const a = await enterTown(room, key);
  const state = () => room.state.players.get(a.sessionId)!;
  const base = state().maxHp;
  const max = Math.round(base * 1.03);
  assert.equal((await learn(a, "heart-town-1", { "warrior.steadfast": 5, "warrior.heart": 1 })).msg.spent, 6);
  assert.deepEqual([state().maxHp, state().hp], [max, max]);
  await a.sdk.leave();
  const second = await makeTown();
  const b = await enterTown(second.room, key);
  const again = second.room.state.players.get(b.sessionId)!;
  assert.deepEqual([again.maxHp, again.hp], [max, max], "เข้าเมืองใหม่ HP สูงสุดเท่าห้องทุ่ง");
  await b.sdk.leave();
});

// G10.37 / G10-c15: room messages, saved skills, and actual reward refresh.
// Fixtures move only server coordinates and seed combat facts; quest confirmation
// and learning still go through the same network handlers as the normal game.
const heartRanks = { "warrior.steadfast": 5, "warrior.heart": 1 };
const heartMax = (level: number) => Math.round(playerMaxHp(level) * 1.03);
async function heartTown(key: string) {
 const {playerId}=await services.save.loadOrCreatePlayer(key,"Heart");
 await services.save.applyKillReward({rewardId:"seed-"+key,playerId,expGained:0,newLevel:1,newExp:0,newJobLevel:7,newJobExp:0});
 const {room}=await makeTown();const p=await enterTown(room,key);
 assert.equal((await learn(p,key+"-learn",heartRanks)).msg.ok,true);
 await until(()=>room.state.players.get(p.sessionId)!.maxHp===heartMax(1),"Heart learned in town applies max HP immediately");
 return {room,p};
}
function placeHeart(room: TownRoom|FieldRoom,p:Grower,at:{x:number;y:number}){const state=room.state.players.get(p.sessionId)!;state.x=at.x;state.y=at.y;}
async function heartCommand(room:TownRoom|FieldRoom,p:Grower,type:string,body:Record<string,unknown>,wait?:()=>Promise<void>){
 const replies:any[]=[];const response=type===C2S.tutorialConfirm?S2C.tutorialResult:"mainQuestResult";
 p.sdk.onMessage(response,(m:any)=>replies.push(m));const before=p.growths.length;
 p.sdk.send(type,body);await wait?.();await until(()=>replies.some(r=>r.requestId===body.requestId),"quest result");
 await until(()=>p.growths.length>before,"quest growth refresh finished");
 const result=replies.find(r=>r.requestId===body.requestId);assert.equal(result.ok,true);
 const state=room.state.players.get(p.sessionId)!;assert.equal(state.maxHp,heartMax(state.level));assert.ok(state.hp<=state.maxHp);
 return result;
}

test("G10.37 Heart learned in town persists on re-entry and retry never heals twice",async()=>{
 const key="heart-town-learn",{room,p}=await heartTown(key),st=room.state.players.get(p.sessionId)!;
 st.hp=12;assert.equal((await learn(p,key+"-learn",heartRanks)).msg.repeated,true);assert.equal(st.hp,12);assert.equal(st.maxHp,heartMax(1));
 assert.equal((await learn(p,key+"-same-rank",heartRanks)).msg.ok,false);assert.equal(st.hp,12);
 await p.sdk.leave();await until(()=>!room.state.players.has(p.sessionId),"left first town");
 const next=await makeTown(),back=await enterTown(next.room,key),returned=next.room.state.players.get(back.sessionId)!;
 assert.equal(returned.maxHp,heartMax(1));assert.equal(returned.hp,12,"(G4.62) เข้าเมืองด้วยเลือดเท่าเดิม แล้วค่อยฟื้นในเมือง");await back.sdk.leave();
});

test("G10.37 tutorial and main quest accept/turn-in retain Heart without repeated dialogue healing; field inspection and town entry agree",async()=>{
 const key="heart-quests",{room,p}=await heartTown(key);let st=room.state.players.get(p.sessionId)!;st.hp=20;
 placeHeart(room,p,MAIN_QUEST_POINTS.mina!);
 await heartCommand(room,p,C2S.tutorialConfirm,{requestId:"heart-signup",step:"join-guild"});assert.equal(st.hp,20);
 await heartCommand(room,p,C2S.tutorialConfirm,{requestId:"heart-signup",step:"join-guild"});assert.equal(st.hp,20);
 await services.tutorial.apply(p.playerId,{kind:"equip",itemTypeId:ITEM.travelerSword},TOWN_MAP_ID);
 await services.tutorial.apply(p.playerId,{kind:"buy",itemTypeId:ITEM.hpPotionS,qty:1,key:"fixture-buy"},TOWN_MAP_ID);
 for(let i=0;i<3;i++)await services.tutorial.apply(p.playerId,{kind:"kill",typeId:"slime.leaf",key:"fixture-slime"+i},FIRST_MAP.id);
 await services.save.commitPickup({playerId:p.playerId,requestId:"fixture-jelly",dropId:"heart-natural-jelly",itemTypeId:ITEM.slimeJelly,qty:1},bagRulesOf()(ITEM.slimeJelly));
 await services.tutorial.apply(p.playerId,{kind:"pickup",itemTypeId:ITEM.slimeJelly,qty:1,key:"heart-natural-jelly"},FIRST_MAP.id);
 await services.shop!.sell({playerId:p.playerId,requestId:"fixture-sell",npcId:"town-buyer",itemTypeId:ITEM.slimeJelly,qty:1});
 await services.tutorial.apply(p.playerId,{kind:"sell",itemTypeId:ITEM.slimeJelly,qty:1,key:"fixture-sell"},TOWN_MAP_ID);
 assert.equal((await services.tutorial.view(p.playerId,TOWN_MAP_ID)).step,"report-guild");
 // (G4.61) เลเวลขึ้นตอนส่งเควส = เลือดเต็ม · กดซ้ำไม่ฟื้นอีก
 let lv=st.level;const filled=()=>st.level>lv?st.maxHp:20;
 await heartCommand(room,p,C2S.tutorialConfirm,{requestId:"heart-tutorial-submit",step:"report-guild"});assert.equal(st.hp,filled());st.hp=20;
 await heartCommand(room,p,C2S.tutorialConfirm,{requestId:"heart-tutorial-submit",step:"report-guild"});assert.equal(st.hp,20);
 let v=await services.mainQuest!.view(p.playerId);placeHeart(room,p,v.npc);
 await heartCommand(room,p,"mainQuestAction",{requestId:"heart-q2-accept",questId:v.questId,action:"accept"});assert.equal(st.hp,20);
 const target=MAIN_QUEST_DATA[0]!.objectives[0]!.target as any;
 for(let i=0;i<5;i++)await services.mainQuest!.kill(p.playerId,{key:"heart-mushroom"+i,typeId:target.typeId,level:2,mapId:FIRST_MAP.id});
 v=await services.mainQuest!.view(p.playerId);placeHeart(room,p,v.objective!.target);
 await heartCommand(room,p,"mainQuestAction",{requestId:"heart-kai",questId:v.questId,action:"interact",objectiveKey:v.objective!.key});
 v=await services.mainQuest!.view(p.playerId);placeHeart(room,p,v.npc);
 lv=st.level;await heartCommand(room,p,"mainQuestAction",{requestId:"heart-q2-submit",questId:v.questId,action:"submit"});assert.equal(st.hp,filled());st.hp=20;
 await heartCommand(room,p,"mainQuestAction",{requestId:"heart-q2-submit",questId:v.questId,action:"submit"});assert.equal(st.hp,20);
 v=await services.mainQuest!.view(p.playerId);placeHeart(room,p,v.npc);
 await heartCommand(room,p,"mainQuestAction",{requestId:"heart-q3-accept",questId:v.questId,action:"accept"});
 for(let i=0;i<5;i++)await services.mainQuest!.kill(p.playerId,{key:"heart-bun"+i,typeId:"bun.sprout",level:4,mapId:FIRST_MAP.id});
 await p.sdk.leave();await until(()=>!room.state.players.has(p.sessionId),"left town for field fixture");await services.world.setLastMap(p.playerId,FIRST_MAP.id);
 const field=await makeRoom(colyseus,{slimes:[],spawn:{x:600,y:600}}),f=await enterField(field.room,key);st=field.room.state.players.get(f.sessionId)!;assert.equal(st.maxHp,heartMax(st.level));st.hp=20;
 v=await services.mainQuest!.view(f.playerId);placeHeart(field.room,f,v.objective!.target);
 let timing=false;f.sdk.onMessage("mainQuest:survey",()=>{timing=true;});
 await heartCommand(field.room,f,"mainQuestAction",{requestId:"heart-sign",questId:v.questId,action:"interact",objectiveKey:v.objective!.key},async()=>{await until(()=>timing,"survey started");field.room.advance(4000);st.hp=20;});assert.equal(st.hp,20);
 await f.sdk.leave();await until(()=>!field.room.state.players.has(f.sessionId),"left field");
 const backRoom=await makeTown(),back=await enterTown(backRoom.room,key);st=backRoom.room.state.players.get(back.sessionId)!;assert.equal(st.maxHp,heartMax(st.level));st.hp=20;
 v=await services.mainQuest!.view(back.playerId);placeHeart(backRoom.room,back,v.npc);
 lv=st.level;await heartCommand(backRoom.room,back,"mainQuestAction",{requestId:"heart-q3-submit",questId:v.questId,action:"submit"});assert.equal(st.hp,filled());await back.sdk.leave();
});

// (G10.87 แชมป์ 1 ม.ค. 2027) สำรวจจุดของเควสต้องยืนนิ่ง 4 วินาที · ห้องทุ่งจริง + SQLite จริง นาฬิกาเดินเอง
import { after, afterEach, before, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { ColyseusTestServer } from "@colyseus/testing";
import type { Room as SdkRoom } from "@colyseus/sdk";
import { C2S } from "@upclass/shared";
import { MAIN_QUEST_ACTION, MAIN_QUEST_DATA, MAIN_QUEST_GOALS, MAIN_QUEST_REACH, MAIN_QUEST_RESULT, MAIN_QUEST_STATE, type MainQuestResult, type MainQuestView } from "@upclass/shared/data/main-quests.ts";
import { SURVEY_MS, SURVEY_STARTED, surveyPoint, type SurveyStarted } from "@upclass/shared/data/survey.ts";
import { createServer } from "../../src/app.ts";
import { createDurableServices, type DurableServices } from "../../src/persistence/index.ts";
import { resetFieldRoomConfig } from "../../src/rooms/config.ts";
import type { FieldRoom } from "../../src/rooms/FieldRoom.ts";
import { setServices } from "../../src/services.ts";
import { resetPresence } from "../../src/world/presence.ts";
import { resetTransferDesk } from "../../src/world/transfer-desk.ts";
import { bootFreePort } from "./boot-free-port.ts";
import { makeRoom, sendAndWait, until } from "./helpers.ts";

const TICK = 50;
const QUEST = "main-return-03";
const KEY = "inspect-front";
const AT = surveyPoint(QUEST, KEY)!;
const dir = mkdtempSync(join(tmpdir(), "upclass-survey-"));
let colyseus: ColyseusTestServer;
let services: DurableServices;

before(async () => {
  services = createDurableServices(join(dir, "save.sqlite"));
  colyseus = await bootFreePort(createServer(services));
});
beforeEach(() => { resetTransferDesk(); resetPresence(); });
afterEach(async () => {
  setServices(services);
  resetFieldRoomConfig();
  await colyseus.cleanup();
});
after(async () => {
  await colyseus.shutdown();
  await services.save.close();
  rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
});

let serial = 0;
const step = async (playerId: string, questId: string, goal: number) => {
  for (let i = 0; i < goal; i++) await services.save.advanceQuest({ playerId, questId, goal, eventId: `${questId}-${i}` });
};

/** ผู้เล่นที่ล่าครบแล้ว เหลือสำรวจป้ายเก่า ยืนตรงจุด */
async function scene(opts: { hunted?: boolean } = {}) {
  const key = `survey-${++serial}`;
  const { playerId } = await services.save.loadOrCreatePlayer(key, "Scout");
  await step(playerId, "guild-journey", 3);
  for (const q of MAIN_QUEST_DATA as readonly any[]) {
    if (q.id === QUEST) break;
    await step(playerId, q.id, 2);
  }
  await step(playerId, QUEST, 1);
  const hunt = (MAIN_QUEST_DATA as readonly any[]).find((q) => q.id === QUEST).objectives[0];
  if (opts.hunted !== false) await step(playerId, `${QUEST}.${hunt.key}`, hunt.goal ?? MAIN_QUEST_GOALS[hunt.goalParameter]);
  const { room, clock } = await makeRoom(colyseus, { slimes: [], spawn: { x: 1000, y: 800 } });
  room.autoDispose = false;
  const sdk = (await colyseus.sdk.joinById(room.roomId, { playerKey: key, name: "Scout" })) as SdkRoom;
  const started: SurveyStarted[] = [], results: MainQuestResult[] = [], views: MainQuestView[] = [];
  sdk.onMessage(SURVEY_STARTED, (m: SurveyStarted) => started.push(m));
  sdk.onMessage(MAIN_QUEST_RESULT, (m: MainQuestResult) => results.push(m));
  sdk.onMessage(MAIN_QUEST_STATE, (m: MainQuestView) => views.push(m));
  sdk.onMessage("*", () => {});
  await (sdk as any).waitForInitialState();
  const rt = (room as any).runtimes.get(sdk.sessionId);
  Object.assign(rt.state, { x: AT.x, y: AT.y });
  const send = (type: string, payload: unknown) => sendAndWait(room, { sdk } as never, type, payload);
  /** ข้อความแบบเดียวกับที่ไคลเอนต์รุ่นเก่าส่ง */
  const press = async (requestId = `s-${++serial}`) => {
    const n = started.length + results.length;
    await send(MAIN_QUEST_ACTION, { requestId, questId: QUEST, action: "interact", objectiveKey: KEY });
    await until(() => started.length + results.length > n, "คำตอบของการกดสำรวจ");
    return requestId;
  };
  const saved = async () => (await services.save.getQuests(playerId)).find((r) => r.questId === `${QUEST}.${KEY}`)?.progress ?? 0;
  return { room, clock, sdk, rt, started, results, views, send, press, saved, playerId };
}

test("กดแล้วยังไม่ผ่านทันที ครบ 4 วินาทีจึงบันทึกขั้นครั้งเดียว แล้วเควสเปลี่ยนเป็นส่งได้", async () => {
  const s = await scene();
  const at = s.clock.t;
  const requestId = await s.press();
  assert.deepEqual(s.started, [{ requestId, questId: QUEST, objectiveKey: KEY, until: at + SURVEY_MS }]);
  s.room.advance(SURVEY_MS - TICK);
  assert.equal(s.results.length, 0);
  assert.equal(await s.saved(), 0, "ก่อนครบเวลายังไม่ผ่าน");
  s.room.advance(TICK);
  await until(() => s.results.length > 0, "ผลสำรวจ");
  assert.deepEqual([s.results[0]!.requestId, s.results[0]!.ok], [requestId, true]);
  await until(() => s.views.at(-1)?.status === "ready", "ส่งเควสได้");
  assert.equal(await s.saved(), 1);
  // ส่งซ้ำหลังผ่านแล้ว: ตอบสำเร็จ ไม่จับเวลาใหม่ ไม่ได้ขั้นซ้ำ
  await s.press(requestId);
  await s.press();
  assert.equal(s.started.length, 1);
  assert.ok(s.results.every((r) => r.ok));
  assert.equal(await s.saved(), 1);
});

test("กดรัวระหว่างสำรวจ: เวลาเดิมเดินต่อ ตอบผลครั้งเดียวตามคำขอล่าสุด", async () => {
  const s = await scene();
  const first = s.clock.t + SURVEY_MS;
  await s.press();
  s.room.advance(2000);
  await s.press();
  const last = await s.press();
  assert.deepEqual(s.started.map((m) => m.until), [first, first, first]);
  s.room.advance(2000);
  await until(() => s.results.length > 0, "ผลสำรวจ");
  s.room.advance(SURVEY_MS * 2);
  assert.deepEqual(s.results.map((r) => [r.requestId, r.ok]), [[last, true]]);
  assert.equal(await s.saved(), 1);
});

test("เดิน พุ่ง ตี ใช้สกิล ล้ม หรือออกนอกระยะ = หยุด ไม่ผ่าน และกดใหม่ได้ทันทีโดยเริ่มนับใหม่", async () => {
  const s = await scene();
  const ways: [string, () => Promise<unknown> | void, () => void][] = [
    ["survey-moved", () => s.send(C2S.input, { seq: 1, moveX: 1, moveY: 0 }), () => { s.rt.move = { x: 0, y: 0 }; }],
    ["survey-moved", () => s.send(C2S.dash, { seq: 1, dirX: 0, dirY: 1 }), () => s.room.advance(1000)],
    ["survey-acted", () => s.send(C2S.attack, { requestId: "hit", kind: "basic", aimX: AT.x + 50, aimY: AT.y }), () => s.room.advance(1000)],
    ["survey-acted", () => s.send(C2S.attack, { requestId: "skill", kind: "skill", aimX: AT.x + 50, aimY: AT.y }), () => s.room.advance(1000)],
    ["survey-far", () => { s.rt.state.x = AT.x + MAIN_QUEST_REACH + 5; }, () => {}],
    ["survey-down", () => { s.rt.state.hp = 0; (s.room as any).onPlayerKilled(s.rt); }, () => { s.rt.state.hp = s.rt.state.maxHp; }],
  ];
  for (const [reason, act, rest] of ways) {
    Object.assign(s.rt.state, { x: AT.x, y: AT.y });
    const n = s.results.length;
    const requestId = await s.press();
    assert.equal(s.started.at(-1)!.until, s.clock.t + SURVEY_MS, `${reason}: กดใหม่ได้ทันทีและนับใหม่`);
    s.room.advance(SURVEY_MS - 500);
    await act();
    s.room.advance(TICK);
    await until(() => s.results.length > n, reason);
    assert.deepEqual(s.results.slice(n), [{ requestId, ok: false, reason }]);
    rest();
    s.room.advance(SURVEY_MS);
    assert.equal(s.results.length, n + 1, `${reason}: หยุดแล้วไม่ผ่านทีหลัง`);
    assert.equal(await s.saved(), 0, reason);
  }
});

test("โดนมอนตีระหว่างสำรวจไม่หยุด", async () => {
  const s = await scene();
  await s.press();
  s.room.advance(1000);
  s.rt.state.hp -= 5;
  s.rt.lastDamagedAt = s.clock.t;
  s.room.advance(3000);
  await until(() => s.results.length > 0, "ผลสำรวจ");
  assert.equal(s.results[0]!.ok, true);
});

test("หลุดหรือออกจากห้องระหว่างสำรวจ = ไม่ผ่าน", async () => {
  const s = await scene();
  await s.press();
  s.room.advance(2000);
  s.rt.state.disconnected = true;
  s.room.advance(TICK);
  s.rt.state.disconnected = false;
  s.room.advance(SURVEY_MS);
  assert.equal(await s.saved(), 0, "หลุดแล้วต่อใหม่ต้องเริ่มใหม่");
  await s.press();
  s.room.advance(1000);
  s.sdk.reconnection.enabled = false;
  await s.sdk.leave(true);
  await until(() => s.room.state.players.size === 0, "ออกจากห้อง");
  s.room.advance(SURVEY_MS);
  assert.equal(await s.saved(), 0);
});

test("ไกลเกินระยะ กำลังเดิน หรือยังล่าไม่ครบ = ไม่เริ่มจับเวลา", async () => {
  const s = await scene();
  s.rt.state.x = AT.x + MAIN_QUEST_REACH + 5;
  await s.press();
  assert.equal(s.results.at(-1)!.reason, "too-far");
  s.rt.state.x = AT.x;
  s.rt.move = { x: 1, y: 0 };
  await s.press();
  assert.equal(s.results.at(-1)!.reason, "survey-moved");
  assert.equal(s.started.length, 0);
  const early = await scene({ hunted: false });
  await early.press();
  assert.equal(early.results.at(-1)!.reason, "wrong-step");
  assert.equal(early.started.length, 0);
});

test("ข้อความจากผู้เล่นข้ามเวลาไม่ได้ แม้แนบว่าสำรวจแล้ว", async () => {
  const s = await scene();
  await s.send(MAIN_QUEST_ACTION, { requestId: "cheat", questId: QUEST, action: "interact", objectiveKey: KEY, surveyed: true });
  await until(() => s.started.length > 0, "เริ่มจับเวลา");
  assert.equal(await s.saved(), 0);
  assert.equal((await services.mainQuest!.act(s.playerId, { requestId: "direct", questId: QUEST, action: "interact", objectiveKey: KEY }, AT.mapId, AT)).ok, false);
});

// (G5.204 แชมป์ 31 ธ.ค. 2026) Archer คลาส 2 ยังล็อก: เครื่องผู้เล่นที่ส่งข้อความเองต้องไม่ได้อะไรเลยทุกทาง
// ต่างจาก archer-ii-locked.test.ts ของ Codex (เลือกสายแล้วกดท่าใส่มอน): ที่นี่ลองทางอ้อม อาชีพอื่น ประลอง ต่อใหม่ การเรียน และตัวเลขของคลาส 1
import { test, before, after, afterEach } from "node:test";
import assert from "node:assert/strict";
import type { ColyseusTestServer } from "@colyseus/testing";
import { C2S, S2C } from "@upclass/shared";
import { archerIIPlayable, paths } from "@upclass/shared/data/archer-ii.ts";
import { PIERCE, VOLLEY } from "@upclass/shared/data/archer.ts";
import { SPAR } from "@upclass/shared/sparring.ts";
import { createServer } from "../../src/app.ts";
import { createDurableServices } from "../../src/persistence/index.ts";
import { setPlaytest, withPlaytestStart } from "../../src/playtest.ts";
import { resetFieldRoomConfig } from "../../src/rooms/config.ts";
import type { FieldRoom } from "../../src/rooms/FieldRoom.ts";
import { createSpar, DuelSeat } from "../../src/social/sparring.ts";
import { bootFreePort } from "./boot-free-port.ts";
import { giveSkills, learnStarters, makeRoom, newRequestId, sendAndWait, until, watch, type TestPlayer } from "./helpers.ts";

/* eslint-disable @typescript-eslint/no-explicit-any */
const services = withPlaytestStart(createDurableServices(":memory:", { sqlite: { checkpointWorker: false } }));
let server: ColyseusTestServer;
before(async () => { setPlaytest(true); server = await bootFreePort(createServer(services)); });
afterEach(async () => { resetFieldRoomConfig(); await server.cleanup(); });
after(async () => { setPlaytest(false); await server.shutdown(); await services.save.close(); });

const IDS = Object.values(paths).flat().map((s) => s.id);
const seat = (room: FieldRoom, p: TestPlayer) => room["runtimes"].get(p.sessionId)!;
type Kind = { archerTrial?: true; mageTrial?: true; assassinTrial?: true };
async function enter(room: FieldRoom, playerKey: string, kind: Kind) {
  const p = watch(await server.sdk.joinById(room.roomId, { playerKey, name: "Test", ...kind }) as never);
  const fx: unknown[] = [];
  p.sdk.onMessage("archerFx", (m: unknown) => fx.push(m));
  for (const type of [S2C.mageBolt, S2C.quest, S2C.nameRequired]) p.sdk.onMessage(type, () => {});
  await until(() => p.growths.length > 0, "growth แรก");
  return Object.assign(p, { fx });
}
async function field(kind: Kind = { archerTrial: true }) {
  const { room, clock } = await makeRoom(server, { spawn: { x: 1000, y: 800 }, slimes: [{ x: 1300, y: 800 }] });
  const key = newRequestId("archer-ii-closed");
  const p = await enter(room, key, kind);
  const m = room.monster("slime-1")!;
  m.state.maxHp = m.state.hp = 10_000_000;
  m.stun(room.now + 1e9);
  return { room, clock, key, p, m };
}
const attack = (extra: object) => ({ requestId: newRequestId(), targetId: "slime-1", aimX: 1300, aimY: 800, ...extra });
async function refused(room: FieldRoom, p: TestPlayer, msg: object, label: string) {
  const n = p.rejected.length;
  await sendAndWait(room, p, C2S.attack, msg);
  await until(() => p.rejected.length > n, label);
  return p.rejected.at(-1)!.reason;
}
/** ทุกอย่างที่ท่าหนึ่งเปลี่ยนได้ในห้อง */
const facts = (room: FieldRoom, p: TestPlayer) => {
  const rt = seat(room, p);
  return structuredClone({ mp: rt.growth.mp, hp: rt.state.hp, path: rt.state.archerPath, shield: rt.state.rootShield, ends: rt.actionEndsAt,
    ready: [...rt.skillReadyAt], buffered: !!rt.buffered, pending: room["pendingHits"].length, learned: { ...rt.growth.record.skillsLearned } });
};

test("G5.204 รหัสคลาส 2 ถูกปฏิเสธทุกแบบคำขอ: ตีธรรมดา สกิล บัฟ ไม่มีเป้า และไม่มีอะไรเปลี่ยน", async () => {
  assert.equal(archerIIPlayable, false);
  const { room, p, key, m } = await field();
  await learnStarters(room, p, "archer");
  const before = facts(room, p), saved = JSON.stringify(await services.save.loadOrCreatePlayer(key, "Test"));
  for (const choice of ["drake", "night", "", null, 7, { path: "drake" }, ["night"]]) await sendAndWait(room, p, "archerPath", choice);
  for (const skillId of IDS) {
    assert.equal(await refused(room, p, attack({ kind: "skill", skillId }), skillId), "not-learned");
    assert.equal(await refused(room, p, attack({ kind: "basic", skillId }), `${skillId} แบบตีธรรมดา`), "not-learned");
    assert.equal(await refused(room, p, attack({ kind: "skill", skillId, targetId: undefined }), `${skillId} ไม่มีเป้า`), "not-learned");
  }
  room.advance(20_000);
  assert.deepEqual({ ...facts(room, p), mp: before.mp }, before);
  assert.equal(m.state.hp, 10_000_000);
  assert.deepEqual([p.actions.length, p.hits.length, p.fx.length], [0, 0, 0]);
  assert.equal(JSON.stringify(await services.save.loadOrCreatePlayer(key, "Test")), saved);
});

test("G5.204 เรียนสกิลคลาส 2 หรือเปลี่ยนอาชีพเป็นสายคลาส 2 ไม่ได้ เซฟไม่เปลี่ยน", async () => {
  const { room, p } = await field();
  await giveSkills(room, p, { [VOLLEY.id]: 5, [PIERCE.id]: 5 });
  const learnt: any[] = [], jobs: any[] = [];
  p.sdk.onMessage(S2C.learnSkillsResult, (m: unknown) => learnt.push(m));
  p.sdk.onMessage(S2C.changeJobResult, (m: unknown) => jobs.push(m));
  const before = { ...seat(room, p).growth.record.skillsLearned };
  for (const id of IDS) {
    const n = learnt.length;
    p.sdk.send(C2S.learnSkills, { requestId: newRequestId(), ranks: { [id]: 1 } });
    await until(() => learnt.length > n, id);
    assert.equal(learnt.at(-1).ok, false, id);
  }
  for (const jobId of ["drake", "night", "drake-ranger", "nightstalker"]) {
    const n = jobs.length;
    p.sdk.send(C2S.changeJob, { requestId: newRequestId(), jobId });
    await until(() => jobs.length > n, jobId);
    assert.equal(jobs.at(-1).ok, false, jobId);
  }
  assert.deepEqual({ ...seat(room, p).growth.record.skillsLearned }, before);
});

test("G5.204 อาชีพอื่นส่งรหัสคลาส 2 ก็ถูกปฏิเสธ", async () => {
  for (const kind of [{}, { mageTrial: true }, { assassinTrial: true }] as Kind[]) {
    const { room, p, m } = await field(kind);
    const mp = seat(room, p).growth.mp;
    await sendAndWait(room, p, "archerPath", "night");
    for (const skillId of ["archer.drakeFang", "archer.drakeSeal", "archer.nightVolley", "archer.nightVeil"])
      assert.equal(await refused(room, p, attack({ kind: "skill", skillId }), skillId), "not-learned");
    assert.deepEqual([seat(room, p).state.archerPath, seat(room, p).growth.mp, m.state.hp, p.actions.length], ["", mp, 10_000_000, 0]);
    resetFieldRoomConfig();
  }
});

test("G5.204 ระหว่างประลอง: ท่าและบัฟคลาส 2 ถูกปฏิเสธ เลือดประลองไม่เปลี่ยน", async () => {
  const { room, p } = await field();
  const rt = seat(room, p), s = rt.state;
  const view = { sessionId: p.sessionId, playerId: rt.playerId, maxHp: s.maxHp, x: s.x, y: s.y } as any;
  const duel = new DuelSeat(createSpar(room["now"] - SPAR.countdown, view, { ...view, sessionId: "rival" }), 0);
  room["duels"].set(rt, duel);
  const hp = [duel.self.hp, duel.rival.hp];
  await sendAndWait(room, p, "archerPath", "drake");
  for (const skillId of IDS) assert.equal(await refused(room, p, attack({ kind: "skill", skillId, targetId: "rival" }), skillId), "not-learned");
  assert.deepEqual([s.archerPath, duel.self.hp, duel.rival.hp], ["", ...hp]);
  room["duels"].delete(rt);
});

test("G5.204 หลุดแล้วต่อใหม่ และเปิดหน้าใหม่รับช่วง: ไม่มีสายค้าง ยังถูกปฏิเสธ", async () => {
  const { room, p, key } = await field();
  await sendAndWait(room, p, "archerPath", "night");
  const token = p.sdk.reconnectionToken;
  await p.sdk.leave(false);
  const back = watch(await server.sdk.reconnect(token) as never);
  back.sdk.onMessage("*", () => {});
  await until(() => seat(room, back)?.state.disconnected === false, "ต่อใหม่");
  assert.equal(await refused(room, back, attack({ kind: "skill", skillId: "archer.nightVolley" }), "หลังต่อใหม่"), "not-learned");
  const next = await enter(room, key, { archerTrial: true });
  assert.equal(seat(room, next).state.archerPath, "");
  assert.equal(await refused(room, next, attack({ kind: "skill", skillId: "archer.drakeSeal" }), "หน้าใหม่"), "not-learned");
});

test("G5.204 ล็อกอยู่ = ตัวเลขคลาส 1 เท่าเดิม แม้มีชื่อสายค้างในสถานะห้อง", async () => {
  const shots = async (path: string) => {
    const { room, p } = await field();
    await giveSkills(room, p, { [VOLLEY.id]: 5, [PIERCE.id]: 5 });
    seat(room, p).state.archerPath = path;
    for (const extra of [{ kind: "basic" }, { kind: "skill", skillId: VOLLEY.id }, { kind: "skill", skillId: PIERCE.id }]) {
      const n = p.actions.length;
      await sendAndWait(room, p, C2S.attack, attack(extra));
      await until(() => p.actions.length > n, "ท่าออก");
      room.advance(6000);
    }
    await until(() => p.hits.length >= 5, "โดนครบ");
    const out = { mp: seat(room, p).growth.mp, fx: p.fx.length,
      actions: p.actions.map((a) => [a.moveId, a.rate, a.resolvesAt - a.startedAt]), hits: p.hits.map((h) => [h.hitIndex, h.damage, h.critical]) };
    resetFieldRoomConfig();
    return out;
  };
  const plain = await shots("");
  assert.equal(plain.fx, 0);
  assert.deepEqual(await shots("drake"), plain);
  assert.deepEqual(await shots("night"), plain);
});

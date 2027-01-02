// (G5.111 แชมป์ ทีม H 28 ธ.ค. 2026 · เจ้าของสั่งผังสกิลใหม่ทุกอาชีพ) ตัวละครเดิมได้แต้มสกิลคืนทั้งหมดฟรี 1 ครั้งต่อตัว
// ไฟล์บันทึก SQLite จริง · ห้องทุ่งและเมืองจริง · ไม่มีเสียง ไม่มีเบราว์เซอร์
// - เข้าเกมครั้งแรก: คืนครบ บันทึกก่อนเข้าห้อง บอกครั้งเดียว ไม่ใช้ตั๋วแม้เลเวลเกิน 30 · ลงใหม่ตามเงื่อนไขใหม่ได้ทันที
// - ออกแล้วเข้าใหม่ ย้ายห้อง หน้าที่สอง เข้าพร้อมกันสองทาง ปิดเปิดฐานข้อมูล: ไม่คืนซ้ำ แต้มที่ลงใหม่ไม่หาย
// - ตัวละครใหม่และตัวที่ยังไม่ลงแต้ม: ไม่มีข้อความ และไม่ถูกคืนแต้มทีหลัง
import { test, before, after, afterEach } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join as joinPath } from "node:path";
import type { ColyseusTestServer } from "@colyseus/testing";
import { C2S, S2C, type GrowthSnapshot, type LearnSkillsResult, type RejectedEvent, FIRST_MAP } from "@upclass/shared";
import { GROWTH } from "@upclass/shared/data/growth.ts";
import { ROOM_TOWN, TOWN_MAP_ID } from "@upclass/shared/data/world.ts";
import { skillPointsEarned } from "@upclass/shared/rules/growth.ts";
import { createServer } from "../../src/app.ts";
import { setNoviceMode } from "../../src/growth/novice-mode.ts";
import { SKILL_TREE_REFUND, loadEntryGrowth } from "../../src/growth/room-growth.ts";
import { createDurableServices, type DurableServices } from "../../src/persistence/index.ts";
import { resetFieldRoomConfig } from "../../src/rooms/config.ts";
import { resetPresence } from "../../src/world/presence.ts";
import { resetTransferDesk } from "../../src/world/transfer-desk.ts";
import { bootFreePort } from "./boot-free-port.ts";
import { makeRoom, newRequestId, until } from "./helpers.ts";

const dir = mkdtempSync(joinPath(tmpdir(), "upclass-skill-refund-"));
const file = joinPath(dir, "save.sqlite");
let colyseus: ColyseusTestServer;
let services: DurableServices;

before(async () => {
  setNoviceMode(true);
  resetTransferDesk();
  resetPresence();
  services = createDurableServices(file);
  colyseus = await bootFreePort(createServer(services));
});
afterEach(() => { setNoviceMode(true); resetFieldRoomConfig(); });
after(async () => {
  resetTransferDesk();
  await colyseus.shutdown();
  await services.save.close();
  setNoviceMode(false);
  rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
});

/** ผังเดิมก่อนรุ่นนี้: ศรผ่าแนวเปิดด้วยสามศรไล่เงา 2 และปีกหนุนศรเปิดด้วย 3 (ผิดเงื่อนไขใหม่) */
const OLD_ARCHER = { "archer.volley": 3, "archer.pierce": 4, "archer.wing": 2 };
const OLD_POINTS = 9;

async function saved(key: string, jobId: string, learned: Record<string, number>, level = 12) {
  const { playerId } = await services.save.loadOrCreatePlayer(key, "ผังเก่า");
  await services.save.applyKillReward({ rewardId: `${key}-to10`, playerId, expGained: 4240, newLevel: 10, newExp: 0 });
  if (jobId !== "novice") {
    const changed = await services.growth.changeFirstClass!({ playerId, requestId: `${key}-job`, level: 10, jobId } as never);
    assert.equal(changed.ok, true, JSON.stringify(changed));
    // (G4.60) Job 10 = 10 แต้ม
    await services.save.applyKillReward({ rewardId: `${key}-up`, playerId, expGained: 1, newLevel: level, newExp: 0, newJobLevel: 10, newJobExp: 0, rewardJobId: jobId });
  }
  if (Object.keys(learned).length) await services.growth.commitSkills({ playerId, requestId: `${key}-old`,
    decide: () => ({ ok: true, skillsLearned: learned, ranks: learned, spent: OLD_POINTS }) });
  return playerId;
}
const stored = async (playerId: string) => (await services.growth.loadGrowth(playerId)).record.skillsLearned;

async function enter(key: string, where: { room: any } | "town" | undefined = undefined) {
  const { playerId } = await services.save.loadOrCreatePlayer(key, "ผังเก่า");
  await services.world.setLastMap(playerId, where === "town" ? TOWN_MAP_ID : FIRST_MAP.id);
  const room: any = where === "town" ? await colyseus.createRoom(ROOM_TOWN, {}) : where?.room ?? (await makeRoom(colyseus, { slimes: [], spawn: { x: 600, y: 600 } })).room;
  const sdk = await colyseus.sdk.joinById(room.roomId, { playerKey: key, name: "ผังเก่า" });
  const growths: GrowthSnapshot[] = [], learns: LearnSkillsResult[] = [], rejected: RejectedEvent[] = [];
  sdk.onMessage(S2C.growth, (g: GrowthSnapshot) => growths.push(g));
  sdk.onMessage(S2C.learnSkillsResult, (r: LearnSkillsResult) => learns.push(r));
  sdk.onMessage(S2C.rejected, (r: RejectedEvent) => rejected.push(r));
  sdk.onMessage("*", () => {});
  await (sdk as any).waitForInitialState();
  await until(() => growths.length > 0, "growth on entry");
  return {
    room, sdk, growths, rejected,
    learn: async (ranks: Record<string, number>, requestId = newRequestId()) => {
      const n = learns.length;
      sdk.send(C2S.learnSkills, { requestId, ranks });
      await until(() => learns.length > n, "learn");
      return learns[n]!;
    },
    leave: async () => {
      (sdk as any).reconnection.enabled = false;
      await sdk.leave(true);
      await until(() => room.state.players.size === 0, "left");
    },
  };
}

test("G5.111 an old character gets every skill point back on entry: saved, told once, and free to spend under the new rules", async () => {
  const playerId = await saved("srefund-field", "archer", OLD_ARCHER);
  const earned = GROWTH.skillPoints.classStart + skillPointsEarned((await services.growth.loadGrowth(playerId)).jobLevel, "archer");
  const a = await enter("srefund-field");
  const g = a.growths[0]!;
  assert.equal(g.skillsRefunded, OLD_POINTS, "the first message says how many came back");
  assert.equal(g.skillPoints, earned);
  assert.ok(Object.values(g.skillRanks).every((r) => r === 0), JSON.stringify(g.skillRanks));
  assert.deepEqual(await stored(playerId), {}, "saved before the player is in the room");

  // ช่องลัดยังชี้ท่าเดิม: กดแล้วห้องตอบว่ายังไม่เรียน ไม่ล้ม ไม่เสียมานา
  const mp = g.mp, requestId = newRequestId();
  a.sdk.send(C2S.attack, { requestId, kind: "skill", skillId: "archer.wing", aimX: 700, aimY: 600 });
  await until(() => a.rejected.some((r) => r.requestId === requestId), "refused");
  assert.equal(a.rejected.find((r) => r.requestId === requestId)!.reason, "not-learned");
  assert.ok(a.growths.at(-1)!.mp >= mp - 0.001);

  assert.equal((await a.learn(OLD_ARCHER)).reason, "needs-prerequisite", "the old build breaks the new conditions");
  const id = newRequestId(), done = await a.learn({ "archer.volley": 5, "archer.pierce": 4 }, id);
  assert.equal(done.ok, true, JSON.stringify(done));
  assert.equal((await a.learn({ "archer.volley": 5, "archer.pierce": 4 }, id)).repeated, true);
  assert.ok(a.growths.slice(1).every((x) => x.skillsRefunded === undefined), "told once");
  await a.leave();

  for (const where of [undefined, "town"] as const) {
    const b = await enter("srefund-field", where);
    assert.equal(b.growths[0]!.skillsRefunded, undefined);
    assert.equal(b.growths[0]!.skillPoints, earned - 9);
    assert.equal(b.growths[0]!.skillRanks["archer.volley"], 5);
    await b.leave();
  }
  assert.deepEqual(await stored(playerId), { "archer.volley": 5, "archer.pierce": 4 });
});

test("G5.111 the town gives them back too, for every class, with no ticket above level 30", async () => {
  const builds: [string, Record<string, number>][] = [
    ["warrior", { "warrior.thrust": 1, "warrior.skill1": 3, "warrior.cleave": 3, "warrior.storm": 2 }],
    ["mage", { "mage541.fire.1": 6, "mage541.haste": 3 }],
    ["novice", { "novice.slash": 2, "novice.push": 3, "novice.body": 3 }],
  ];
  for (const [job, learned] of builds) {
    const key = `srefund-town-${job}`, playerId = await saved(key, job, learned, 40);
    const back = Object.values(learned).reduce((n, r) => n + r, 0);
    const a = await enter(key, "town");
    assert.equal(a.growths[0]!.skillsRefunded, back, job);
    assert.deepEqual(await stored(playerId), {}, job);
    await a.leave();
    const b = await enter(key, "town");
    assert.equal(b.growths[0]!.skillsRefunded, undefined, `${job}: no second notice`);
    assert.equal(b.growths[0]!.skillPoints, a.growths[0]!.skillPoints, `${job}: all points still there`);
    await b.leave();
  }
});

test("G4.60 a character already refunded by the 28 Dec round gets everything back once more, whatever the class", async () => {
  for (const job of ["warrior", "archer", "mage", "assassin", "cleric", "novice"]) {
    const key = `srefund-again-${job}`, playerId = await saved(key, job, {});
    await services.growth.resetSkills!({ playerId, requestId: "skill-refund:tree-5-10:v1", decide: () => ({ ok: true, refunded: 0 }) as never });
    const learned = { warrior: { "warrior.thrust": 10, "warrior.skill1": 8 }, archer: { "archer.volley": 10, "archer.pierce": 8 }, mage: { "mage541.fire.1": 10, "mage541.mana": 10 },
      assassin: { "assassin.gust": 10, "assassin.spin": 8 }, cleric: { "cleric.lance": 10, "cleric.verdict": 8 }, novice: { "novice.push": 3, "novice.body": 3 } }[job]! as Record<string, number>;
    await services.growth.commitSkills({ playerId, requestId: `${key}-spent`, decide: () => ({ ok: true, skillsLearned: learned, ranks: learned, spent: 18 }) });
    const a = await enter(key), g = a.growths[0]!;
    assert.equal(g.skillsRefunded, Object.values(learned).reduce((n, r) => n + r, 0), job);
    assert.equal(g.skillPoints, job === "novice" ? g.jobLevel - 1 : g.jobLevel, `${job}: 1 แต้มต่อ Job Lv`);
    assert.deepEqual(await stored(playerId), {}, job);
    await a.leave();
    const b = await enter(key);
    assert.equal(b.growths[0]!.skillsRefunded, undefined, `${job}: ครั้งเดียว`);
    await b.leave();
  }
});

test("G5.111 a second tab neither refunds again nor loses the new build", async () => {
  const playerId = await saved("srefund-tab", "archer", OLD_ARCHER);
  const a = await enter("srefund-tab");
  assert.equal((await a.learn({ "archer.seed": 4 })).ok, true);
  const b = await enter("srefund-tab", { room: a.room });
  assert.equal(b.growths[0]!.skillsRefunded, undefined);
  assert.equal(b.growths[0]!.skillRanks["archer.seed"], 4);
  assert.equal(a.room.state.players.size, 1, "one character");
  assert.deepEqual(await stored(playerId), { "archer.seed": 4 });
  await b.leave();
});

test("G5.111 two loads at the same moment, and a reopened save file, give the points back once", async () => {
  const playerId = await saved("srefund-race", "archer", OLD_ARCHER);
  const both = await Promise.all([loadEntryGrowth(playerId, 12, "test"), loadEntryGrowth(playerId, 12, "test")]);
  assert.equal(both.filter((x) => x.skillsRefunded === OLD_POINTS).length, 1);
  for (const x of both) assert.deepEqual(x.record.skillsLearned, {});
  const again = createDurableServices(file);
  try {
    const out = await again.growth.resetSkills!({ playerId, requestId: SKILL_TREE_REFUND, decide: () => { throw new Error("must not decide twice"); } });
    assert.equal(out.repeated, true);
  } finally { await again.save.close(); }
});

test("G5.111 a character with nothing learned hears nothing and is never refunded later", async () => {
  const playerId = await saved("srefund-new", "novice", {});
  const a = await enter("srefund-new");
  assert.equal(a.growths[0]!.skillsRefunded, undefined);
  assert.equal((await a.learn({ "novice.slash": 1 })).ok, false);
  await a.leave();
  await services.growth.commitSkills({ playerId, requestId: "srefund-new-learn", decide: () => ({ ok: true, skillsLearned: { "novice.push": 2 }, ranks: { "novice.push": 2 }, spent: 2 }) });
  const b = await loadEntryGrowth(playerId, 10, "test");
  assert.equal(b.skillsRefunded, undefined);
  assert.deepEqual(b.record.skillsLearned, { "novice.push": 2 });
});

test("G5.111 the older character path is left alone, and a save error never locks the player out", async (t) => {
  const playerId = await saved("srefund-error", "archer", OLD_ARCHER);
  setNoviceMode(false);
  assert.deepEqual((await loadEntryGrowth(playerId, 12, "test")).record.skillsLearned, OLD_ARCHER);
  setNoviceMode(true);
  const real = services.growth.resetSkills;
  t.mock.method(console, "error", () => {});
  services.growth.resetSkills = () => Promise.reject(new Error("disk"));
  try {
    const load = await loadEntryGrowth(playerId, 12, "test");
    assert.equal(load.skillsRefunded, undefined);
    assert.deepEqual(load.record.skillsLearned, OLD_ARCHER);
  } finally { services.growth.resetSkills = real!; }
  assert.equal((await loadEntryGrowth(playerId, 12, "test")).skillsRefunded, OLD_POINTS);
});

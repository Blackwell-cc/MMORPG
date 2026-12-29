// (G5.81 แชมป์ ทีม H 25 ธ.ค. 2026) ตัวละครจริงทุกตัวตอนนี้: เป็น Novice แต่ลงแต้มในสกิล Warrior ไปแล้ว (กติกาเดิม)
// ไฟล์บันทึก SQLite จริง · ห้องทุ่งจริง · ไม่มีเสียง ไม่มีเบราว์เซอร์
// - หลังอัปเดต: แต้มทั้งหมดลงในผัง Novice ได้ ไม่หายสักแต้ม และไม่มีแต้ม Warrior ค้างในผัง Novice
// - แต้มไม่ได้คืนซ้ำ: ลงครบแล้วลงเพิ่มไม่ได้ · รีเซ็ตคืนเท่าที่ลงในผัง Novice · ออกแล้วเข้าใหม่เท่าเดิม
// - เปลี่ยนอาชีพ (ทั้งก่อนและหลังรีเซ็ต): แต้ม Warrior เดิมไม่กลับมา · Job 1 ได้แค่ 5 แต้มของอาชีพใหม่ (G5.92)
import { test, before, after, afterEach } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join as joinPath } from "node:path";
import type { ColyseusTestServer } from "@colyseus/testing";
import { C2S, S2C, type ChangeJobResult, type GrowthSnapshot, type LearnSkillsResult, type ResetSkillsResult } from "@upclass/shared";
import { GROWTH, SKILL_BY_ID } from "@upclass/shared/data/growth.ts";
import { NOVICE_SKILLS } from "@upclass/shared/data/novice-skills.ts";
import { skillPointsEarned } from "@upclass/shared/rules/growth.ts";
import { createServer } from "../../src/app.ts";
import { setNoviceMode } from "../../src/growth/novice-mode.ts";
import { createDurableServices, type DurableServices } from "../../src/persistence/index.ts";
import { resetFieldRoomConfig } from "../../src/rooms/config.ts";
import { resetPresence } from "../../src/world/presence.ts";
import { resetTransferDesk } from "../../src/world/transfer-desk.ts";
import { bootFreePort } from "./boot-free-port.ts";
import { recordClassPathTalk } from "../../src/world/world-services.ts";
import { makeRoom, newRequestId, until } from "./helpers.ts";

const dir = mkdtempSync(joinPath(tmpdir(), "upclass-novice-old-"));
let colyseus: ColyseusTestServer;
let services: DurableServices;

before(async () => {
  setNoviceMode(true);
  resetTransferDesk();
  resetPresence();
  services = createDurableServices(joinPath(dir, "save.sqlite"));
  colyseus = await bootFreePort(createServer(services));
});
afterEach(() => resetFieldRoomConfig());
after(async () => {
  resetTransferDesk();
  await colyseus.shutdown();
  await services.save.close();
  setNoviceMode(false);
  rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
});

/** What a live Novice did before G5.81: 9 points (Job 10) in the Warrior tree. These are the saved rows
 * (points added on top of the free ranks of that time: skill1 2, thrust 1, steadfast 1); skills start at 0 since G5.92. */
const OLD_WARRIOR_RANKS = { "warrior.skill1": 3, "warrior.thrust": 3, "warrior.steadfast": 2, "warrior.cleave": 1 };
const CLASS_POINTS = GROWTH.skillPoints.classStart;
const NOVICE_IDS = NOVICE_SKILLS.map((s) => s.id);

async function oldNovice(key: string) {
  const { playerId } = await services.save.loadOrCreatePlayer(key, "มือใหม่เก่า");
  await services.save.applyKillReward({ rewardId: `${key}-to10`, playerId, expGained: 4240, newLevel: 10, newExp: 0, newJobLevel: 10, newJobExp: 0, rewardJobId: "hunter-trainee" });
  const old = await services.growth.commitSkills({ playerId, requestId: `${key}-old`, // (G5.111) that build no longer passes the prerequisites, so the old rows are written as they were saved
    decide: () => ({ ok: true, skillsLearned: { ...OLD_WARRIOR_RANKS }, ranks: OLD_WARRIOR_RANKS, spent: 9 }) });
  assert.ok(!old.repeated && old.decision.ok && old.decision.spent === 9, `old save spent all 9 points: ${JSON.stringify(old)}`);
  await recordClassPathTalk(playerId); // (G10.65) คุยกับครูนาเดียแล้ว จึงเปลี่ยนอาชีพได้
  return playerId;
}

async function enter(key: string) {
  const { room } = await makeRoom(colyseus, { slimes: [], spawn: { x: 600, y: 600 } });
  (room as unknown as { atTrainer: () => boolean }).atTrainer = () => true; // (G4.41) รีเซ็ตได้ที่ครูเท่านั้น เทสต์นี้ตรวจแต้มที่คืน
  const sdk = await colyseus.sdk.joinById(room.roomId, { playerKey: key, name: "มือใหม่เก่า" });
  const growths: GrowthSnapshot[] = [], learned: LearnSkillsResult[] = [], resets: ResetSkillsResult[] = [], jobs: ChangeJobResult[] = [];
  sdk.onMessage(S2C.growth, (g: GrowthSnapshot) => growths.push(g));
  sdk.onMessage(S2C.learnSkillsResult, (r: LearnSkillsResult) => learned.push(r));
  sdk.onMessage(S2C.resetSkillsResult, (r: ResetSkillsResult) => resets.push(r));
  sdk.onMessage(S2C.changeJobResult, (r: ChangeJobResult) => jobs.push(r));
  sdk.onMessage("*", () => {});
  await (sdk as any).waitForInitialState();
  await until(() => growths.length > 0, "growth on entry");
  const ask = async <T>(list: T[], type: string, body: Record<string, unknown>) => {
    const n = list.length;
    sdk.send(type, { requestId: newRequestId(), ...body });
    await until(() => list.length > n, type);
    return list[n]!;
  };
  return {
    room,
    first: growths[0]!,
    latest: () => growths.at(-1)!,
    learn: (ranks: Record<string, number>) => ask(learned, C2S.learnSkills, { ranks }),
    reset: () => ask(resets, C2S.resetSkills, {}),
    changeJob: (jobId: string) => ask(jobs, C2S.changeJob, { jobId }),
    leave: async () => {
      (sdk as any).reconnection.enabled = false;
      await sdk.leave(true);
      await until(() => room.state.players.size === 0, "left");
    },
  };
}

const stored = async (playerId: string) => (await services.growth.loadGrowth(playerId)).record.skillsLearned;

test("G5.81 live Novice with 9 Warrior points: all 9 spendable on the Novice tree, never twice, not back after reset or job change", async () => {
  const playerId = await oldNovice("old-novice-reset");
  const a = await enter("old-novice-reset");
  assert.equal(a.first.skillTree, "novice");
  assert.equal(a.first.skillPoints, 9, "all 9 points are free on the Novice tree");
  assert.deepEqual(Object.keys(a.first.skillRanks).sort(), [...NOVICE_IDS].sort(), "no Warrior skill shows on the Novice tree");
  assert.equal(a.first.skillRanks["novice.slash"], 1);

  const spend = await a.learn({ "novice.push": 3, "novice.vigor": 3, "novice.body": 3 });
  assert.equal(spend.ok, true, JSON.stringify(spend));
  assert.equal(a.latest().skillPoints, 0);
  const more = await a.learn({ "novice.calm": 1 });
  assert.equal(more.ok, false);
  assert.equal(more.reason, "not-enough-points", "the old Warrior points are not a second budget");

  const out = await a.reset();
  assert.deepEqual([out.ok, out.refunded, out.ticketUsed], [true, 9, false], "refund = the 9 Novice points, not 9 + the old 9");
  assert.equal(out.growth.skillPoints, 9);
  assert.deepEqual(await stored(playerId), {}, "the old Warrior rows are gone too");
  assert.equal((await a.reset()).reason, "nothing-to-reset");

  assert.equal((await a.learn({ "novice.push": 2 })).ok, true);
  await a.leave();
  const b = await enter("old-novice-reset");
  assert.equal(b.first.skillPoints, 7, "after a rejoin: same points, nothing returned");
  assert.equal(b.first.skillRanks["novice.push"], 2);

  const job = await b.changeJob("warrior");
  assert.equal(job.ok, true, JSON.stringify(job));
  const w = job.growth; // the job change answers with the new growth
  assert.equal(w.skillTree, "warrior");
  assert.equal(w.skillPoints, skillPointsEarned(1) + CLASS_POINTS, "Job 1: only the class points (G5.92)");
  for (const [id, rank] of Object.entries(OLD_WARRIOR_RANKS)) assert.equal(w.skillRanks[id], SKILL_BY_ID.get(id)!.startRank, `${id} back to its start rank, not ${rank}`);
  assert.deepEqual(await stored(playerId), {});
  assert.equal((await b.reset()).reason, "nothing-to-reset", "nothing to refund twice as a Warrior");
  await b.leave();
});

test("G5.81 live Novice changes class without a reset: the old Warrior points do not come back", async () => {
  const playerId = await oldNovice("old-novice-change");
  const a = await enter("old-novice-change");
  assert.equal(a.first.skillPoints, 9);
  assert.equal((await a.learn({ "novice.calm": 2 })).ok, true);
  const job = await a.changeJob("warrior");
  assert.equal(job.ok, true, JSON.stringify(job));
  const w = job.growth;
  assert.equal(w.skillPoints, CLASS_POINTS);
  for (const id of Object.keys(OLD_WARRIOR_RANKS)) assert.equal(w.skillRanks[id], SKILL_BY_ID.get(id)!.startRank, id);
  assert.deepEqual(await stored(playerId), {});
  await a.leave();
  const b = await enter("old-novice-change");
  assert.equal(b.first.skillTree, "warrior");
  assert.equal(b.first.skillPoints, CLASS_POINTS, "rejoin: still Job 1 with the class points");
  assert.equal(b.first.skillRanks["warrior.thrust"], SKILL_BY_ID.get("warrior.thrust")!.startRank);
  await b.leave();
});

// มานาและ Job EXP จากการล่าในห้องทุ่งจริง + SQLite จริง · เจ้าของไฟล์: ลูกทีม ก (14 ธ.ค. 2026 ขั้น 2 ของ coord/growth-contract.md)
// ใช้สกิลเสียมานา (หักตอนท่าเริ่ม ครั้งเดียว) · มานาไม่พอ = "no-mp" · มานาฟื้นตามเวลา · ล้มแล้วฟื้นมานาเต็ม
// Job EXP แบ่งตามดาเมจแบบ EXP · Job ตันที่ 10 · หลุดแล้วต่อใหม่ไม่ได้ซ้ำ · ปิดเปิดเซิร์ฟเวอร์แล้วยังอยู่
import { test, after, before, afterEach } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join as joinPath } from "node:path";
import type { ColyseusTestServer } from "@colyseus/testing";
import { C2S } from "@upclass/shared";
import { GROWTH } from "@upclass/shared/data/growth.ts";
import { DEATH } from "@upclass/shared/data/death.ts";
import { skillPointsEarned } from "@upclass/shared/rules/growth.ts";
import { createServer } from "../../src/app.ts";
import { setServices } from "../../src/services.ts";
import { createDurableServices, type DurableServices } from "../../src/persistence/index.ts";
import { resetFieldRoomConfig } from "../../src/rooms/config.ts";
import type { FieldRoom } from "../../src/rooms/FieldRoom.ts";
import { bootFreePort } from "./boot-free-port.ts";
import { join, joinReady, makeRoom, newRequestId, sendAndWait, standUp, until, watch, type TestPlayer } from "./helpers.ts";

const dir = mkdtempSync(joinPath(tmpdir(), "upclass-mana-"));
const file = joinPath(dir, "save.sqlite");
let colyseus: ColyseusTestServer;
let services: DurableServices;

before(async () => {
  services = createDurableServices(file);
  colyseus = await bootFreePort(createServer(services));
});
afterEach(async () => {
  resetFieldRoomConfig();
  await colyseus.cleanup();
});
after(async () => {
  await colyseus.shutdown();
  await services.save.close();
  rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
});

const SKILL = "warrior.skill1";
const FAR = { slimes: [{ x: 3000, y: 2000 }], spawn: { x: 1000, y: 800 } };
const NEAR = { slimes: [{ x: 1100, y: 800 }], spawn: { x: 1000, y: 800 } };

/** ค่าในห้องฝั่งเซิร์ฟเวอร์ (มานาจริง เศษที่ยังไม่ถึง 1) */
const seat = (room: FieldRoom, p: TestPlayer) => (room as any).runtimes.get(p.sessionId) as { growth: { mp: number; maxMp: number; jobLevel: number; jobExp: number }; mpCarry: number; state: any };

/** ตั้งมานาตรง ๆ (ทดสอบ) และล้างเศษที่ฟื้นค้าง */
function setMp(room: FieldRoom, p: TestPlayer, mp: number) {
  const rt = seat(room, p);
  rt.growth.mp = mp;
  rt.mpCarry = 0;
}

const skill = (requestId: string) => ({ requestId, kind: "skill", skillId: SKILL, aimX: 1100, aimY: 800 });
const basic = (requestId: string) => ({ requestId, kind: "basic", aimX: 1100, aimY: 800 });
const lastGrowth = (p: TestPlayer) => p.growths[p.growths.length - 1];

async function killSlime(room: FieldRoom, p: TestPlayer, hits = 5) {
  for (let i = 0; i < hits; i++) {
    const m = room.monster("slime-1")!.state;
    await sendAndWait(room, p, C2S.attack, { requestId: newRequestId("mana"), kind: "basic", aimX: m.x, aimY: m.y });
    room.advance(450);
  }
}

test("ดาบกวาดใช้มานา 8 ตอนท่าเริ่ม · ตีปกติไม่ใช้ · requestId เดิมส่งซ้ำไม่หักซ้ำ · เจ้าของได้ S2C.growth ค่าใหม่", async () => {
  const { room } = await makeRoom(colyseus, FAR);
  const a = await joinReady(colyseus, room, "mana-cost-a", "A");
  await until(() => a.growths.length >= 1, "ได้ growth ตอนเข้าห้อง");
  assert.equal(a.growths[0]!.mp, 120, "เข้าเกมมานาเต็ม (ตัวอย่าง Codex 120)");
  const rt = seat(room, a);

  await sendAndWait(room, a, C2S.attack, basic("b1"));
  assert.equal(rt.growth.mp, 120, "ตีปกติไม่ใช้มานา");
  room.advance(450);

  await sendAndWait(room, a, C2S.attack, skill("s1"));
  assert.equal(rt.growth.mp, 112, "หัก 8 ทันทีที่ท่าเริ่ม");
  await sendAndWait(room, a, C2S.attack, skill("s1"));
  await sendAndWait(room, a, C2S.attack, skill("s1"));
  assert.equal(rt.growth.mp, 112, "ส่งรหัสเดิมซ้ำ ไม่หักซ้ำ");
  room.advance(50);
  await until(() => lastGrowth(a)?.mp === 112, "เครื่องผู้เล่นเห็นมานา 112");
  assert.equal(a.actions.filter((e) => e.requestId === "s1").length, 1, "ประกาศท่าครั้งเดียว");
  assert.equal(a.rejected.length, 0);
});

test("คำขอสกิลที่รอคิวหลังท่าเดิม: หักมานาตอนเริ่มจริงครั้งเดียว (ไม่หักตอนรับเข้าคิว ส่งซ้ำไม่หักเพิ่ม)", async () => {
  const { room } = await makeRoom(colyseus, FAR);
  const a = await joinReady(colyseus, room, "mana-buffer-a", "A");
  setMp(room, a, 60);
  const rt = seat(room, a);

  await sendAndWait(room, a, C2S.attack, basic("b1"));
  room.advance(100); // ตีปกติจังหวะแรกยาว 225 · เหลือ 125 ≤ ช่วงจำคำขอ 150
  await sendAndWait(room, a, C2S.attack, skill("q1"));
  assert.equal(rt.growth.mp, 60, "ยังรอคิว ยังไม่หัก");
  await sendAndWait(room, a, C2S.attack, skill("q1"));
  room.advance(150); // ท่าเดิมจบ คำขอในคิวเริ่ม (ฟื้นสะสม 0.5 ยังไม่ถึง 1)
  assert.equal(rt.growth.mp, 52, "หักครั้งเดียวตอนเริ่ม");
  await until(() => a.actions.some((e) => e.requestId === "q1"), "ท่าในคิวเริ่มแล้ว");
  room.advance(300);
  assert.equal(a.actions.filter((e) => e.requestId === "q1").length, 1);
  assert.equal(rt.growth.mp, 53, "หลังจากนั้นฟื้นตามปกติ");
});

test("มานาไม่พอ: ปฏิเสธ no-mp ไม่มีท่า ไม่หัก (มาก่อนคูลดาวน์) · ตีปกติยังได้ · พอดี 8 ใช้ได้จนเหลือ 0", async () => {
  const { room } = await makeRoom(colyseus, FAR);
  const a = await joinReady(colyseus, room, "mana-low-a", "A");
  const rt = seat(room, a);
  setMp(room, a, 7);

  await sendAndWait(room, a, C2S.attack, skill("low1"));
  assert.equal(rt.growth.mp, 7);
  await sendAndWait(room, a, C2S.attack, basic("b1"));
  room.advance(450);
  setMp(room, a, 8);
  await sendAndWait(room, a, C2S.attack, skill("ok8"));
  assert.equal(rt.growth.mp, 0, "พอดีใช้ได้");
  await sendAndWait(room, a, C2S.attack, skill("low2")); // ติดคูลดาวน์ด้วย แต่มานาไม่พอบอกก่อน
  await until(() => a.rejected.length === 2, "ได้คำปฏิเสธ 2 รายการ");
  assert.deepEqual(a.rejected, [
    { requestId: "low1", reason: "no-mp" },
    { requestId: "low2", reason: "no-mp" },
  ]);
  assert.deepEqual(
    a.actions.filter((e) => e.actorKind === "player").map((e) => e.requestId),
    ["b1", "ok8"],
    "สกิลที่ถูกปฏิเสธไม่มีท่า",
  );
});

test("มานาฟื้น 2 ต่อวินาทีตอนยืนอยู่ · ส่ง growth เฉพาะเมื่อเลขเปลี่ยน · เต็มแล้วไม่ส่งอีก", async () => {
  const { room } = await makeRoom(colyseus, FAR);
  const a = await join(colyseus, room, "mana-regen-a", "A");
  await until(() => a.growths.length >= 1, "growth แรก");
  const rt = seat(room, a);
  setMp(room, a, 100);
  const from = a.growths.length;

  room.advance(450);
  assert.equal(rt.growth.mp, 100, "0.9 ยังไม่ถึง 1");
  room.advance(50);
  assert.equal(rt.growth.mp, 101);
  room.advance(1000);
  assert.equal(rt.growth.mp, 103);
  await until(() => a.growths.length - from === 3, "ได้ growth 3 ครั้ง");
  assert.deepEqual(a.growths.slice(from).map((g) => g.mp), [101, 102, 103], "ส่งเฉพาะรอบที่เลขจำนวนเต็มเปลี่ยน");

  setMp(room, a, 119);
  room.advance(2000);
  assert.equal(rt.growth.mp, 120, "ไม่เกินสูงสุด");
  await until(() => lastGrowth(a)?.mp === 120, "เห็นเต็ม");
  const full = a.growths.length;
  room.advance(1000);
  await new Promise((r) => setTimeout(r, 60));
  assert.equal(a.growths.length, full, "เต็มแล้วไม่ส่งซ้ำ");
});

test("ล้ม: มานาไม่ฟื้นระหว่างล้ม · ลุกแล้วมานาเต็มเหมือน HP (GROWTH.mp.refillOnRespawn)", async () => {
  const { room } = await makeRoom(colyseus, FAR);
  const a = await join(colyseus, room, "mana-down-a", "A");
  const rt = seat(room, a);
  setMp(room, a, 10);
  rt.state.hp = 0;
  (room as any).onPlayerKilled(rt);
  room.advance(DEATH.autoTownMs - 100);
  assert.equal(rt.growth.mp, 10, "ล้มอยู่ไม่ฟื้น");
  // (G3.7) ไม่ฟื้นเองในทุ่งแล้ว: ลุกด้วยหยาดรุ่งอรุณ (กลับเมืองก็มานาเต็ม ดู death-revive.test.ts)
  standUp(room, a);
  assert.equal(rt.state.hp, rt.state.maxHp, "ฟื้นแล้ว");
  assert.equal(rt.growth.mp, 120, "มานาเต็ม");
  await until(() => lastGrowth(a)?.mp === 120, "เครื่องผู้เล่นเห็นมานาเต็ม");
});

test("Job EXP แบ่งตามดาเมจแบบเดียวกับ EXP (ก้อน 12 × 0.5 = 6) บันทึกในรายการเดียวกัน · ทุกคนเห็น Job Lv", async () => {
  const { room } = await makeRoom(colyseus, NEAR);
  const a = await join(colyseus, room, "job-share-a", "A");
  const b = await join(colyseus, room, "job-share-b", "B");
  const calls: Array<{ rewardId: string; expGained: number; jobExpGained?: number; newJobLevel?: number; newJobExp?: number }> = [];
  const original = services.save.applyKillReward.bind(services.save);
  services.save.applyKillReward = async (input) => {
    calls.push(input);
    return original(input);
  };
  try {
    await killSlime(room, a, 3); // 18 + 24 + 36 = 78
    await killSlime(room, b, 2); // 18 + 24 = 42 → ตาย
    await until(() => a.rewards.length === 1 && b.rewards.length === 1, "ทั้งสองได้รางวัล");
    await room.settleSaves();
  } finally {
    services.save.applyKillReward = original;
  }
  assert.deepEqual([a.rewards[0]!.expGained, a.rewards[0]!.jobExpGained], [8, 4], "A 78/120: EXP 7.8→8 · Job 3.9→4");
  assert.deepEqual([b.rewards[0]!.expGained, b.rewards[0]!.jobExpGained], [4, 2], "B 42/120: EXP 4.2→4 · Job 2.1→2 · รวม 6 พอดี");
  assert.equal(calls.length, 2);
  for (const c of calls) {
    assert.equal(c.newJobLevel, 1);
    assert.equal(c.jobExpGained, c.newJobExp, "Job EXP ไปกับรางวัลรายการเดียวกับ EXP");
  }
  const idA = room.state.players.get(a.sessionId)!.id;
  const idB = room.state.players.get(b.sessionId)!.id;
  assert.equal((await services.growth.loadGrowth(idA)).jobExp, 4, "บันทึกแล้ว");
  assert.equal((await services.growth.loadGrowth(idB)).jobExp, 2);
  await until(() => lastGrowth(a)?.jobExp === 4 && lastGrowth(b)?.jobExp === 2, "เจ้าของเห็น Job EXP ใน growth");
  await until(() => b.state.players.get(a.sessionId)?.jobLevel === 1, "คนอื่นเห็น Job Lv");
});

test("Job ขึ้นถึง 10 แล้วตัน: ได้แต้มสกิลตามตาราง · ล่าต่อไม่ได้ Job EXP และไม่บันทึกส่วน Job", async () => {
  const player = await services.save.loadOrCreatePlayer("job-cap-a", "Cap");
  // Job 9 เหลืออีก 1 ถึง 10 (ขั้นสุดท้ายตามตาราง Novice · G6.92 25 ธ.ค. 1,510 เดิม 580)
  const last = GROWTH.job.expToNext[8]! - 1;
  await services.save.applyKillReward({ rewardId: "seed-job-cap", playerId: player.playerId, expGained: 0, newLevel: 1, newExp: 0, newJobLevel: 9, newJobExp: last });
  const { room } = await makeRoom(colyseus, NEAR);
  const a = await join(colyseus, room, "job-cap-a", "Cap");
  const b = await join(colyseus, room, "job-cap-b", "Watcher");
  await until(() => a.growths.length >= 1, "growth แรก");
  assert.deepEqual([a.growths[0]!.jobLevel, a.growths[0]!.jobExp], [9, last]);

  await killSlime(room, a);
  await until(() => a.rewards.length === 1, "ได้รางวัล");
  assert.deepEqual(
    [a.rewards[0]!.jobExpGained, a.rewards[0]!.jobLevel, a.rewards[0]!.jobLeveledUp],
    [6, GROWTH.job.maxLevel, true],
  );
  await until(() => lastGrowth(a)?.jobLevel === 10, "growth บอก Job 10");
  const g = lastGrowth(a)!;
  assert.deepEqual([g.jobExp, g.jobExpToNext, g.jobMaxLevel], [0, 0, 10], "เต็มแล้ว Job EXP 0 ไม่มีขั้นถัดไป");
  assert.equal(g.skillPoints, skillPointsEarned(10) + GROWTH.skillPoints.classStart, "Job ขึ้นได้แต้มสกิลตามตาราง (คิดจาก Job Lv) + 5 แต้มของผังอาชีพ (G5.92)");
  await until(() => b.state.players.get(a.sessionId)?.jobLevel === 10, "คนอื่นเห็น Job 10");

  // สไลม์เกิดใหม่แล้วล่าอีกตัว: ได้ EXP แต่ไม่ได้ Job EXP
  const jobSaves: Array<number | undefined> = [];
  const original = services.save.applyKillReward.bind(services.save);
  services.save.applyKillReward = async (input) => {
    jobSaves.push(input.newJobLevel);
    return original(input);
  };
  try {
    await until(() => {
      room.advance(500);
      return room.monster("slime-1")!.alive;
    }, "สไลม์เกิดใหม่", 5000);
    await killSlime(room, a);
    await until(() => a.rewards.length === 2, "ได้รางวัลรอบสอง");
    await room.settleSaves();
  } finally {
    services.save.applyKillReward = original;
  }
  assert.equal(a.rewards[1]!.expGained, 12);
  assert.equal(a.rewards[1]!.jobExpGained, undefined, "Job เต็มแล้ว ไม่บอก Job EXP");
  assert.deepEqual(jobSaves, [undefined], "ไม่บันทึกส่วน Job");
  const saved = await services.growth.loadGrowth(player.playerId);
  assert.deepEqual([saved.jobLevel, saved.jobExp], [10, 0]);
});

test("สกิลนักล่าคืนมานาเมื่อกำจัดมอน: ปิดในตาราง = ไม่คืน · เปิดแล้วระดับ 2 คืน 3", async () => {
  const hunt = GROWTH.mp.huntRefund as { enabled: boolean };
  const original = hunt.enabled;
  const { room } = await makeRoom(colyseus, NEAR);
  const a = await join(colyseus, room, "mana-hunt-a", "A");
  const rt = seat(room, a) as ReturnType<typeof seat> & { growth: { record: { skillsLearned: Record<string, number> } } };
  rt.growth.record = { ...rt.growth.record, skillsLearned: { "warrior.hunt": 2 } };
  try {
    hunt.enabled = false;
    setMp(room, a, 50);
    await killSlime(room, a);
    await until(() => a.rewards.length === 1, "รอบแรก");
    assert.equal(rt.growth.mp, 54, "ปิดอยู่: มีแค่มานาฟื้นตามเวลา (5 × 450 ms = 2.25 วินาที ได้ 4)");

    hunt.enabled = true;
    await until(() => {
      room.advance(500);
      return room.monster("slime-1")!.alive;
    }, "สไลม์เกิดใหม่", 5000);
    setMp(room, a, 50);
    await killSlime(room, a);
    await until(() => a.rewards.length === 2, "รอบสอง");
    assert.equal(rt.growth.mp, 50 + 4 + 3, "ฟื้นตามเวลา 4 + คืนจากสกิลนักล่าระดับ 2 = 3");
  } finally {
    hunt.enabled = original;
  }
});

test("หลุดแล้วต่อใหม่ไม่ได้ Job EXP ซ้ำ · รางวัลเดิมส่งซ้ำไม่บวก · ปิดเปิดเซิร์ฟเวอร์แล้ว Job ยังอยู่", async () => {
  const KEY = "job-restart-a";
  let { room } = await makeRoom(colyseus, NEAR);
  const a = await join(colyseus, room, KEY, "Re");
  const rewardIds: string[] = [];
  const original = services.save.applyKillReward.bind(services.save);
  services.save.applyKillReward = async (input) => {
    rewardIds.push(input.rewardId);
    return original(input);
  };
  try {
    await killSlime(room, a);
    await until(() => a.rewards.length === 1, "ได้รางวัล");
    await room.settleSaves();
  } finally {
    services.save.applyKillReward = original;
  }
  const playerId = room.state.players.get(a.sessionId)!.id;
  assert.equal((await services.growth.loadGrowth(playerId)).jobExp, 6);

  // หลุดแล้วต่อใหม่ภายในเวลารอ: ได้ growth ปัจจุบัน ไม่ได้รางวัลซ้ำ
  const token = a.sdk.reconnectionToken;
  (a.sdk as any).reconnection.enabled = false;
  await a.sdk.leave(false);
  await until(() => room.state.players.get(a.sessionId)?.disconnected === true, "หลุด");
  const back = watch(await colyseus.sdk.reconnect(token));
  await until(() => back.growths.length >= 1, "ต่อใหม่ได้ growth");
  assert.equal(back.growths[0]!.jobExp, 6, "ค่าเดิม ไม่บวกซ้ำ");
  assert.equal(back.rewards.length, 0, "ไม่มีรางวัลส่งซ้ำ");
  assert.equal(seat(room, back).growth.jobExp, 6);

  // รางวัลรหัสเดิมส่งซ้ำ (เช่นบันทึกซ้ำหลังเน็ตพัง): ไม่บวก
  await services.save.applyKillReward({ rewardId: rewardIds[0]!, playerId, expGained: 12, newLevel: 1, newExp: 24, jobExpGained: 6, newJobLevel: 1, newJobExp: 12 });
  assert.equal((await services.growth.loadGrowth(playerId)).jobExp, 6, "รหัสรางวัลเดิมไม่บวกซ้ำ");

  // ปิดเปิดเซิร์ฟเวอร์: ปิดห้องทั้งหมดและไฟล์บันทึก แล้วเปิดไฟล์เดิมใหม่
  await colyseus.cleanup();
  await services.save.close();
  services = createDurableServices(file);
  setServices(services);
  const loaded = await services.growth.loadGrowth(playerId);
  assert.deepEqual([loaded.jobLevel, loaded.jobExp], [1, 6], "ปิดเปิดแล้ว Job EXP ยังอยู่");
  ({ room } = await makeRoom(colyseus, NEAR));
  const again = await join(colyseus, room, KEY, "Re");
  await until(() => again.growths.length >= 1, "growth หลังเปิดใหม่");
  assert.deepEqual([again.growths[0]!.jobLevel, again.growths[0]!.jobExp, again.growths[0]!.mp], [1, 6, 120], "Job เดิม มานาเต็ม");
  await killSlime(room, again);
  await until(() => again.rewards.length === 1, "ล่าต่อได้");
  await room.settleSaves();
  assert.equal((await services.growth.loadGrowth(playerId)).jobExp, 12, "บวกต่อจากค่าที่บันทึก");
});

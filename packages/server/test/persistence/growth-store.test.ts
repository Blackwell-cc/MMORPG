// ฐานข้อมูลรุ่น 5: ระบบเติบโต (แต้มสเตตัส แต้มสกิล Job) · เจ้าของไฟล์: ลูกทีม ข (14 ธ.ค. 2026)
// คำขอที่สำเร็จแล้วส่งซ้ำได้ผลเดิมไม่หักแต้มซ้ำ (แม้ปิดเปิดเซิร์ฟเวอร์) · คำขอที่ไม่ผ่านไม่จำ · อัปเดตไฟล์รุ่น 4 ไม่เสียข้อมูล
// ผู้เล่นเดิมได้แต้มสเตตัสตามเลเวลที่มีอยู่ (แต้มคิดจากเลเวล − ที่ลงไปแล้ว ไม่ได้เก็บแยก)
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { GROWTH, SKILL_BY_ID } from "@upclass/shared/data/growth.ts";
import { decideAllocate, decideLearn, freshGrowth, growthSnapshot, statPointsEarned, zeroStats } from "@upclass/shared/rules/growth.ts";
import { SCHEMA_VERSION } from "../../src/persistence/index.ts";
import { migrate } from "../../src/persistence/schema.ts";
import type { GrowthLedger } from "../../src/persistence/types.ts";
import { createMemoryGrowthLedger } from "../../src/growth/memory-growth.ts";
import { memorySaves, tempSaves } from "./temp-save.ts";

const SKILL1 = "warrior.thrust"; // (G5.92) ท่าที่ไม่ต้องเรียนท่าอื่นก่อน (ดาบกวาดต้องมีแทงเปิดทางแล้ว)
const RICH_JOB = GROWTH.job.maxLevel;

const allocate = (ledger: GrowthLedger, playerId: string, requestId: string, level: number, add: unknown) =>
  ledger.commitStats({ playerId, requestId, decide: (cur) => decideAllocate(level, cur.statsAdded, add) });
const learn = (ledger: GrowthLedger, playerId: string, requestId: string, jobLevel: number, ranks: unknown) =>
  ledger.commitSkills({ playerId, requestId, decide: (cur) => decideLearn(jobLevel, cur.skillsLearned, ranks) });

/** ทั้งสองแบบ (SQLite จริง และในหน่วยความจำ) ต้องทำตัวเหมือนกัน */
const LEDGERS: Array<[string, (t: import("node:test").TestContext) => Promise<{ ledger: GrowthLedger; playerId: string }>]> = [
  [
    "SQLite",
    async (t) => {
      const s = memorySaves(t);
      const p = await s.save.loadOrCreatePlayer("growth-key", "G");
      return { ledger: s.growth, playerId: p.playerId };
    },
  ],
  ["หน่วยความจำ", async () => ({ ledger: createMemoryGrowthLedger(), playerId: "mem-player" })],
];

for (const [kind, make] of LEDGERS) {
  test(`${kind}: ผู้เล่นใหม่ได้ค่าเริ่มต้น (ฮันเตอร์ฝึกหัด Job 1 ยังไม่ลงอะไร)`, async (t) => {
    const { ledger, playerId } = await make(t);
    assert.deepEqual(await ledger.loadGrowth(playerId), { jobId: GROWTH.job.startJobId, jobLevel: 1, jobExp: 0, record: freshGrowth() });
  });

  test(`${kind}: ลงสเตตัส · requestId เดิมได้ผลเดิม repeated ไม่หักซ้ำ · requestId ใหม่ตัดสินใหม่`, async (t) => {
    const { ledger, playerId } = await make(t);
    const first = await allocate(ledger, playerId, "s-1", 1, { str: 2, dex: 1 });
    assert.equal(first.repeated, false);
    assert.ok(!first.repeated && first.decision.ok);
    assert.deepEqual(first.record.statsAdded, { ...zeroStats(), str: 2, dex: 1 });

    // ส่งซ้ำ (เช่นหลุดก่อนได้คำตอบ) แม้เนื้อหาต่าง: ได้ผลเดิม ไม่ตัดสินใหม่
    let decided = 0;
    const again = await ledger.commitStats({
      playerId,
      requestId: "s-1",
      decide: (cur) => {
        decided++;
        return decideAllocate(1, cur.statsAdded, { str: 1 });
      },
    });
    assert.equal(decided, 0, "ไม่เรียก decide สำหรับคำขอที่สำเร็จแล้ว");
    assert.deepEqual(again, { repeated: true, applied: { str: 2, dex: 1 }, spent: 3, record: first.record });

    // คำขอใหม่ที่เกินแต้มที่เหลือ: ไม่ผ่าน ไม่เขียน
    const left = statPointsEarned(1) - 3;
    const over = await allocate(ledger, playerId, "s-2", 1, { agi: left + 1 });
    assert.ok(!over.repeated && !over.decision.ok && over.decision.reason === "not-enough-points");
    assert.deepEqual(over.record, first.record);
    // ไม่ผ่านแล้วไม่จำ: เลเวลขึ้นแล้วส่ง requestId เดิมซ้ำ ตัดสินใหม่และผ่าน
    const later = await allocate(ledger, playerId, "s-2", 2, { agi: left + 1 });
    assert.ok(!later.repeated && later.decision.ok);
    assert.equal(later.record.statsAdded.agi, left + 1);
    assert.equal((await ledger.loadGrowth(playerId)).record.statsAdded.agi, left + 1);
  });

  test(`${kind}: ลงสกิล · requestId เดิมได้ผลเดิม · สเตตัสกับสกิลใช้ requestId ชุดเดียวกันได้ไม่ชนกัน`, async (t) => {
    const { ledger, playerId } = await make(t);
    // ระดับเริ่มต้นอ่านจากตาราง ไม่ผูกตัวเลข
    const base = SKILL_BY_ID.get(SKILL1)!.startRank;
    const first = await learn(ledger, playerId, "same-id", RICH_JOB, { [SKILL1]: base + 2 });
    assert.ok(!first.repeated && first.decision.ok);
    assert.deepEqual(first.record.skillsLearned, { [SKILL1]: 2 });
    const again = await learn(ledger, playerId, "same-id", RICH_JOB, { [SKILL1]: base + 5 });
    assert.deepEqual(again, { repeated: true, applied: { [SKILL1]: base + 2 }, spent: 2, record: first.record });
    // ชนิดต่างกัน requestId เดียวกัน = คนละคำขอ
    const stats = await allocate(ledger, playerId, "same-id", 1, { luk: 1 });
    assert.ok(!stats.repeated && stats.decision.ok);
    // ขึ้นต่ออีก 1 ระดับ (เขียนทับแถวเดิม)
    const more = await learn(ledger, playerId, "learn-2", RICH_JOB, { [SKILL1]: base + 3 });
    assert.deepEqual(more.record.skillsLearned, { [SKILL1]: 3 });
    assert.deepEqual((await ledger.loadGrowth(playerId)).record.skillsLearned, { [SKILL1]: 3 });
  });
}

test("SQLite: decide ล้ม = ย้อนทั้งรายการ ไม่มีค่าใดถูกเขียน · ผู้เล่นที่ไม่มีอยู่ = ล้ม", async (t) => {
  const { save, growth } = memorySaves(t);
  const p = await save.loadOrCreatePlayer("boom", "B");
  await assert.rejects(
    growth.commitStats({
      playerId: p.playerId,
      requestId: "boom-1",
      decide: () => {
        throw new Error("boom");
      },
    }),
    /boom/,
  );
  const ok = await allocate(growth, p.playerId, "boom-1", 1, { vit: 1 });
  assert.ok(!ok.repeated && ok.decision.ok, "requestId ที่ล้มไปแล้วใช้ใหม่ได้");
  await assert.rejects(growth.loadGrowth("nobody"), /ไม่พบผู้เล่น/);
  await assert.rejects(allocate(growth, "nobody", "x", 1, { vit: 1 }), /ไม่พบผู้เล่น/);
});

test("SQLite: Job EXP ไปกับรางวัลล่ามอนรายการเดียวกัน · รางวัลเดิมไม่บวกซ้ำ · ไม่ถอยหลัง · ไม่ใส่ = ไม่แตะ Job", async (t) => {
  const { save, growth } = memorySaves(t);
  const p = await save.loadOrCreatePlayer("job", "J");
  const kill = (rewardId: string, newJobLevel?: number, newJobExp?: number) =>
    save.applyKillReward({ rewardId, playerId: p.playerId, expGained: 10, newLevel: 1, newExp: 10, newJobLevel, newJobExp, jobExpGained: 5 });
  const progress = await kill("r1", 2, 3);
  assert.deepEqual(progress, { playerId: p.playerId, name: "J", level: 1, exp: 10 }, "ค่าที่คืนเหมือนเดิม (ไม่มีช่อง Job)");
  let g = await growth.loadGrowth(p.playerId);
  assert.deepEqual([g.jobLevel, g.jobExp], [2, 3]);
  await kill("r1", 5, 0);
  g = await growth.loadGrowth(p.playerId);
  assert.deepEqual([g.jobLevel, g.jobExp], [2, 3], "รางวัลเดิมไม่บวกซ้ำ");
  await kill("r2", 1, 50);
  g = await growth.loadGrowth(p.playerId);
  assert.deepEqual([g.jobLevel, g.jobExp], [2, 3], "ค่าที่มาช้ากว่าไม่ทับค่าใหม่");
  await save.applyKillReward({ rewardId: "r3", playerId: p.playerId, expGained: 1, newLevel: 1, newExp: 11 });
  g = await growth.loadGrowth(p.playerId);
  assert.deepEqual([g.jobLevel, g.jobExp], [2, 3]);
  await assert.rejects(kill("r4", 2, undefined), TypeError, "ใส่ไม่ครบคู่ = ผิด");
});

test("ปิดเปิดเซิร์ฟเวอร์: แต้มที่ลง Job และคำขอที่สำเร็จแล้วยังอยู่ (ส่งซ้ำหลังเปิดใหม่ก็ไม่หักซ้ำ)", async (t) => {
  const saves = tempSaves(t);
  let s = saves.open();
  const p = await s.save.loadOrCreatePlayer("restart", "R");
  await s.save.applyKillReward({ rewardId: "k", playerId: p.playerId, expGained: 0, newLevel: 3, newExp: 0, newJobLevel: 4, newJobExp: 9 });
  const a = await allocate(s.growth, p.playerId, "keep-1", 3, { int: 4 });
  assert.ok(!a.repeated && a.decision.ok);
  const rank = SKILL_BY_ID.get(SKILL1)!.startRank + 1;
  const l = await learn(s.growth, p.playerId, "keep-2", 4, { [SKILL1]: rank });
  assert.ok(!l.repeated && l.decision.ok, JSON.stringify(l));
  await s.save.close();

  s = saves.open();
  const g = await s.growth.loadGrowth(p.playerId);
  assert.deepEqual(g, { jobId: GROWTH.job.startJobId, jobLevel: 4, jobExp: 9, record: { statsAdded: { ...zeroStats(), int: 4 }, skillsLearned: { [SKILL1]: 1 } } });
  const replay = await allocate(s.growth, p.playerId, "keep-1", 3, { int: 4 });
  assert.deepEqual(replay, { repeated: true, applied: { int: 4 }, spent: 4, record: g.record });
  const replay2 = await learn(s.growth, p.playerId, "keep-2", 4, { [SKILL1]: rank });
  assert.equal(replay2.repeated, true);
  assert.deepEqual((await s.growth.loadGrowth(p.playerId)).record, g.record, "ไม่หักซ้ำ");
});

test("ไฟล์บันทึกรุ่น 4 อัปเดตเป็นรุ่น 5: ข้อมูลเดิมครบ ได้ค่าเริ่มต้นระบบเติบโต และแต้มสเตตัสตามเลเวลที่มีอยู่", async (t) => {
  const saves = tempSaves(t);
  mkdirSync(dirname(saves.file), { recursive: true });
  const v4 = new DatabaseSync(saves.file, { enableForeignKeyConstraints: true });
  migrate(v4, 4);
  v4.prepare("INSERT INTO players (player_id, player_key, name, level, exp, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)").run(
    "vet", "vet-key", "Veteran", 6, 120, 1, 1,
  );
  v4.prepare("INSERT INTO players (player_id, player_key, name, level, exp, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)").run(
    "newbie", "newbie-key", "Newbie", 1, 0, 1, 1,
  );
  v4.prepare("INSERT INTO item_stacks (stack_id, player_id, item_type_id, qty, created_at) VALUES (?, ?, ?, ?, ?)").run(
    "vet-jelly", "vet", "material.slime_jelly", 7, 1,
  );
  v4.prepare("INSERT INTO applied_rewards (player_id, reward_id, exp_gained, applied_at) VALUES (?, ?, ?, ?)").run("vet", "old-kill", 120, 1);
  v4.close();

  let s = saves.open();
  assert.deepEqual(await s.save.loadOrCreatePlayer("vet-key", "Veteran"), { playerId: "vet", name: "Veteran", level: 6, exp: 120 });
  const inv = await s.save.getInventory("vet");
  assert.deepEqual(inv.map((st) => [st.stackId, st.qty]), [["vet-jelly", 7]]);
  const g = await s.growth.loadGrowth("vet");
  assert.deepEqual(g, { jobId: GROWTH.job.startJobId, jobLevel: 1, jobExp: 0, record: freshGrowth() });
  const snap = growthSnapshot({ level: 6, jobId: g.jobId, jobLevel: g.jobLevel, jobExp: g.jobExp, mp: 0, maxMp: 0, record: g.record });
  assert.equal(snap.statPoints, statPointsEarned(6), "Lv 6 เดิมได้แต้มของ 6 เลเวลทันที");
  assert.equal(snap.skillPoints, GROWTH.skillPoints.start + GROWTH.skillPoints.classStart, "Job เริ่ม 1 (ยังไม่เคยมี Job EXP) + 5 แต้มของผังอาชีพ (G5.92)");
  // รางวัลเดิมยังกันซ้ำ (Job ไม่ขยับ)
  await s.save.applyKillReward({ rewardId: "old-kill", playerId: "vet", expGained: 120, newLevel: 9, newExp: 0, newJobLevel: 5, newJobExp: 0 });
  assert.equal((await s.growth.loadGrowth("vet")).jobLevel, 1);
  // ลงแต้มได้ทันทีหลังอัปเดต
  const spend = await allocate(s.growth, "vet", "vet-1", 6, { str: statPointsEarned(6) });
  assert.ok(!spend.repeated && spend.decision.ok);
  await s.save.close();

  // เปิดใหม่ (รอบสอง ไม่อัปเดตซ้ำ) ค่ายังอยู่
  s = saves.open();
  assert.equal((await s.growth.loadGrowth("vet")).record.statsAdded.str, statPointsEarned(6));
  assert.deepEqual(await s.growth.loadGrowth("newbie"), { jobId: GROWTH.job.startJobId, jobLevel: 1, jobExp: 0, record: freshGrowth() });
  const raw = new DatabaseSync(saves.file, { readOnly: true });
  try {
    assert.equal((raw.prepare("PRAGMA user_version").get() as { user_version: number }).user_version, SCHEMA_VERSION);
    assert.ok(SCHEMA_VERSION >= 5, "อัปเดตถึงรุ่นล่าสุด (รุ่น 5 เพิ่มระบบเติบโต · รุ่นถัดไปเป็นของร้านยาและอุปกรณ์)");
    // ค่าที่ผิดกติกาเขียนไม่ได้ (CHECK ในตาราง)
  } finally {
    raw.close();
  }
  const db = new DatabaseSync(saves.file);
  try {
    assert.throws(() => db.prepare("UPDATE players SET str_added = -1 WHERE player_id = 'vet'").run(), /CHECK/);
    assert.throws(() => db.prepare("UPDATE players SET job_level = 0 WHERE player_id = 'vet'").run(), /CHECK/);
    assert.throws(() => db.prepare("INSERT INTO skill_ranks (player_id, skill_id, learned, updated_at) VALUES ('vet', 'x', 0, 1)").run(), /CHECK/);
  } finally {
    db.close();
  }
});

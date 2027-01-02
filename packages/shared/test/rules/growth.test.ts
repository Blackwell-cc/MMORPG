// กติการะบบเติบโต (แต้มสเตตัส แต้มสกิล Job EXP) · เจ้าของไฟล์: ลูกทีม ข (14 ธ.ค. 2026)
// ทดสอบกติกา ไม่ได้ทดสอบตัวเลข: ตัวเลขทุกตัวอ่านจากตาราง data/growth.ts (ค่าชั่วคราว รอเจ้าของ) จึงเปลี่ยนตารางได้โดยไม่ต้องแก้ไฟล์นี้
import { test } from "node:test";
import assert from "node:assert/strict";
import { ARCHER_SKILL_BOOK } from "../../src/data/archer.ts";
import { FREE_RANKS_BEFORE_G592, GROWTH, SKILL_BY_ID, SKILLS, STAT_IDS, type SkillDef } from "../../src/data/growth.ts";
import { MAGE_SKILL_BOOK } from "../../src/data/mage-skills.ts";
import {
  applyJobExpGain,
  applyStatFormulasPending,
  classStartPoints,
  decideAllocate,
  decideLearn,
  effectiveStats,
  freshGrowth,
  growthSnapshot,
  jobExpFromBaseExp,
  jobExpToNext,
  playerMaxMp,
  skillPointsEarned,
  skillPointsLeft,
  skillRanksOf,
  statPointsEarned,
  statPointsLeft,
  zeroStats,
} from "../../src/rules/growth.ts";
import { warriorCombatStats } from "../../src/rules/derived-stats.ts";
import { applyExpGain } from "../../src/rules/progression.ts";
import { novicePointsEarned } from "../../src/rules/novice-skills.ts";
import { EXP_TO_NEXT, MAX_LEVEL } from "../../src/data/progression.ts";
import { FIRST_CLASSES } from "../../src/data/novice.ts";

const SKILL1 = "warrior.skill1";
const per = GROWTH.statPoints.perLevel;

test("ตารางเติบโต: 6 สเตตัสตามเอกสาร 3.2 · ฮันเตอร์ฝึกหัด Job สูงสุด 10 · ทุกสกิลมีรหัสไม่ซ้ำ ระดับเริ่มไม่เกินสูงสุด เงื่อนไขชี้สกิลที่มีจริง", () => {
  assert.deepEqual([...STAT_IDS], ["str", "agi", "vit", "int", "dex", "luk"]);
  assert.equal(GROWTH.job.maxLevel, 10);
  assert.equal(GROWTH.job.expToNext.length, GROWTH.job.maxLevel - 1, "Job 1→2 ถึง 9→10");
  // (G4.34 เจ้าของตัดสิน 27 ธ.ค. 2026) Job ของอาชีพสูงสุดเท่าเลเวลตัวละคร
  assert.equal(GROWTH.job.classMaxLevel, MAX_LEVEL);
  assert.equal(GROWTH.job.classExpToNext.length, GROWTH.job.classMaxLevel - 1, "Job 1→2 ถึง 49→50");
  assert.equal(SKILL_BY_ID.size, SKILLS.length);
  for (const s of SKILLS) {
    assert.ok(s.startRank >= 0 && s.startRank <= s.maxRank, s.id);
    if (s.needs) assert.ok(SKILL_BY_ID.has(s.needs.skillId), `${s.id} ต้องการ ${s.needs.skillId}`);
    for (const id of STAT_IDS) assert.ok(GROWTH.stats.base[id] <= GROWTH.stats.max);
  }
  assert.equal(SKILLS.length, 16);
  assert.ok(SKILLS.every(s => s.inGame));
});

test("แต้มสเตตัส: Lv 1 ได้แต้มเริ่มต้น · ทุกเลเวลที่ขึ้นได้เพิ่มตามตาราง · เลเวลผิดรูปถือเป็น 1", () => {
  assert.equal(statPointsEarned(1), GROWTH.statPoints.start);
  assert.equal(statPointsEarned(2), GROWTH.statPoints.start + per);
  assert.equal(statPointsEarned(10), GROWTH.statPoints.start + 9 * per);
  assert.equal(statPointsEarned(0), GROWTH.statPoints.start);
  assert.equal(statPointsEarned(Number.NaN), GROWTH.statPoints.start);
  // ผู้เล่นเดิม Lv 4 ที่ยังไม่เคยลง = ได้แต้มของ 4 เลเวลครบ (แต้มคิดจากเลเวล ไม่ได้เก็บแยก)
  assert.equal(statPointsLeft(4, zeroStats()), GROWTH.statPoints.start + 3 * per);
  // ตารางลดลงจนน้อยกว่าที่ลงไปแล้ว = เหลือ 0 ไม่ติดลบ
  assert.equal(statPointsLeft(1, { ...zeroStats(), str: 999 }), 0);
});

test("ลงแต้มสเตตัส: ได้ค่าใหม่และจำนวนที่ใช้ · ค่า 0 ไม่นับ · ผลคือค่าเริ่มต้น + ที่ลง", () => {
  const d = decideAllocate(1, zeroStats(), { str: 2, vit: 1, luk: 0 });
  assert.deepEqual(d, { ok: true, statsAdded: { ...zeroStats(), str: 2, vit: 1 }, added: { str: 2, vit: 1 }, spent: 3 });
  assert.equal(effectiveStats(d.ok ? d.statsAdded : zeroStats()).str, GROWTH.stats.base.str + 2);
  // ต่อจากค่าเดิม
  const again = decideAllocate(2, { ...zeroStats(), str: 2 }, { str: 1 });
  assert.equal(again.ok && again.statsAdded.str, 3);
});

test("ลงแต้มสเตตัส: ปฏิเสธรูปผิด รหัสไม่รู้จัก ว่าง เกินแต้ม เกินเพดาน", () => {
  const start = GROWTH.statPoints.start;
  const reason = (level: number, add: unknown, added = zeroStats()) => {
    const d = decideAllocate(level, added, add);
    return d.ok ? "ok" : d.reason;
  };
  for (const bad of [null, undefined, 3, "str", [1, 2], { str: -1 }, { str: 1.5 }, { str: "1" }, { str: Number.POSITIVE_INFINITY }]) {
    assert.equal(reason(1, bad), "bad-request", JSON.stringify(bad));
  }
  assert.equal(reason(1, { atk: 1 }), "unknown-stat");
  assert.equal(reason(1, { __proto__: 1 }), "nothing-to-add", "__proto__ ในวัตถุธรรมดาไม่ใช่คีย์");
  assert.equal(reason(1, {}), "nothing-to-add");
  assert.equal(reason(1, { str: 0 }), "nothing-to-add");
  assert.equal(reason(1, { str: start + 1 }), "not-enough-points");
  assert.equal(reason(1, { str: start }), "ok", "ใช้ครบพอดีได้");
  assert.equal(reason(2, { str: 1 }, { ...zeroStats(), agi: start + per }), "not-enough-points", "ใช้หมดแล้ว");
  // เพดาน: เลเวลสูงพอที่แต้มไม่ใช่ข้อจำกัด
  const room = GROWTH.stats.max - GROWTH.stats.base.int;
  const big = Math.ceil((room + 1) / per) + 1;
  const d = decideAllocate(big, zeroStats(), { int: room + 1 });
  assert.deepEqual(d, { ok: false, reason: "over-cap", stat: "int" });
  assert.equal(decideAllocate(big, zeroStats(), { int: room }).ok, true, "ถึงเพดานพอดีได้");
});

test("แต้มสกิล: Job Lv 1 ได้แต้มเริ่มต้น · ทุก Job Lv ที่ขึ้นได้เพิ่ม · ไม่เกิน Job สูงสุด", () => {
  const k = GROWTH.skillPoints.perJobLevel;
  assert.equal(skillPointsEarned(1), GROWTH.skillPoints.start);
  assert.equal(skillPointsEarned(3), GROWTH.skillPoints.start + 2 * k);
  assert.equal(skillPointsEarned(99), skillPointsEarned(GROWTH.job.maxLevel));
  // (G4.34 G4.39) อาชีพได้แต้มต่อถึง Job 50 · ก่อนเปลี่ยนอาชีพหยุดที่ Job 10
  for (const id of FIRST_CLASSES) assert.deepEqual([10, 11, 49, 50, 99].map((n) => skillPointsEarned(n, id)), [9, 10, 48, 49, 49], id);
  for (const id of ["novice", GROWTH.job.startJobId, undefined]) assert.equal(skillPointsEarned(49, id), 9, String(id));
  assert.equal(novicePointsEarned(49), 9);
  // ระดับจริง = ระดับเริ่มต้นในตาราง + ที่ลง
  const ranks = skillRanksOf({});
  for (const s of SKILLS) assert.equal(ranks[s.id], s.startRank);
  assert.equal(skillRanksOf({ [SKILL1]: 1 })[SKILL1], SKILL_BY_ID.get(SKILL1)!.startRank + 1);
});

test("ลงแต้มสกิล: ระบุระดับเป้าหมาย (ไม่ใช่จำนวนที่เพิ่ม) · ส่งเป้าเดิมซ้ำไม่ลงเพิ่ม", () => {
  const def = SKILL_BY_ID.get(SKILL1)!;
  const jobFor = (points: number) => 1 + Math.ceil((points - GROWTH.skillPoints.start) / GROWTH.skillPoints.perJobLevel);
  const job = jobFor(7);
  const had = { "warrior.thrust": 5 }; // (G5.92) ดาบกวาดต้องเรียนแทงเปิดทางก่อน (G5.111) ระดับ 5
  const d = decideLearn(job, had, { [SKILL1]: def.startRank + 2 });
  assert.deepEqual(d, { ok: true, skillsLearned: { ...had, [SKILL1]: 2 }, ranks: { [SKILL1]: def.startRank + 2 }, spent: 2 });
  assert.equal(skillPointsLeft(job, { ...had, [SKILL1]: 2 }), skillPointsEarned(job) - 7);
  // เป้าเดิมกับค่าปัจจุบัน = ไม่มีอะไรให้ลง (ส่งซ้ำแบบนี้ไม่หักแต้ม แม้ requestId ใหม่)
  const same = decideLearn(job, { ...had, [SKILL1]: 2 }, { [SKILL1]: def.startRank + 2 });
  assert.deepEqual(same, { ok: false, reason: "nothing-to-learn" });
  // สกิลอื่นที่เท่าระดับปัจจุบันข้ามได้ ไม่นับ
  const skip = decideLearn(job, had, { [SKILL1]: def.startRank + 1, "warrior.thrust": 5 });
  assert.equal(skip.ok && skip.spent, 1);
});

test("(G5.92 G4.60) ผังอาชีพเริ่ม 0 ทุกท่า · แต้มทั้งหมดเท่ากับ Job Lv ทุกอาชีพ: Job 1 มี 1 แต้ม Job 50 มี 50 แต้ม", () => {
  const trees = { warrior: SKILL_BY_ID, archer: ARCHER_SKILL_BOOK as ReadonlyMap<string, SkillDef>, mage: MAGE_SKILL_BOOK as ReadonlyMap<string, SkillDef> };
  assert.equal(classStartPoints(true), 0);
  for (const [job, table] of Object.entries(trees)) {
    for (const s of table.values()) assert.equal(s.startRank, 0, s.id);
    // (G5.111) ชุดฟรีเดิมใช้กับการคืนแต้มครั้งก่อนเท่านั้น: ทุกท่าในชุดยังมีในผังและไม่เกินระดับสูงสุด
    for (const [id, rank] of Object.entries(FREE_RANKS_BEFORE_G592[job]!)) assert.ok(rank <= table.get(id)!.maxRank, id);
    // 9 แต้มที่ Job 9 = ท่าแรกระดับ 5 และท่าที่สองระดับ 4
    const first = [...table.values()].find((s) => s.kind === "active" && !s.needs)!, second = [...table.values()].find((s) => s.needs?.skillId === first.id)!;
    const start = { [first.id]: 5, [second.id]: 4 };
    const d = decideLearn(9, {}, start, table, classStartPoints(false));
    assert.ok(d.ok && d.spent === 9, `${job} ${JSON.stringify(d)}`);
    assert.equal(decideLearn(8, {}, start, table, classStartPoints(false)).ok, false, "Job 8 มี 8 แต้ม ลง 9 ไม่ได้");
    assert.ok(decideLearn(1, {}, { [first.id]: 1 }, table, classStartPoints(false)).ok, "Job 1 เรียนท่าแรกได้ทันที");
  }
  for (const job of FIRST_CLASSES) for (let n = 1; n <= 50; n++) assert.equal(skillPointsLeft(n, {}, classStartPoints(false), job), n, `${job} Job ${n}`);
  for (const job of FIRST_CLASSES) assert.equal(skillPointsLeft(99, {}, classStartPoints(false), job), 50, job);
});

test("ลงแต้มสกิล: ปฏิเสธรูปผิด สกิลไม่รู้จัก ยังไม่มีในเกม ลดระดับ เกินสูงสุด แต้มไม่พอ", () => {
  const def = SKILL_BY_ID.get(SKILL1)!;
  const rich = GROWTH.job.maxLevel;
  const reason = (job: number, ranks: unknown, learned: Record<string, number> = {}) => {
    const d = decideLearn(job, learned, ranks);
    return d.ok ? "ok" : `${d.reason}${d.skillId ? `:${d.skillId}` : ""}`;
  };
  for (const bad of [null, "x", [1], 5]) assert.equal(reason(rich, bad), "bad-request");
  assert.equal(reason(rich, { [SKILL1]: 3.5 }), `bad-request:${SKILL1}`);
  assert.equal(reason(rich, { [SKILL1]: -1 }), `bad-request:${SKILL1}`);
  assert.equal(reason(rich, { "warrior.fly": 1 }), "unknown-skill:warrior.fly");
  assert.equal(reason(rich, { "warrior.steadfast": 2 }), "ok");
  assert.equal(reason(rich, { "warrior.cleave": 1 }), "needs-prerequisite:warrior.cleave");
  assert.equal(reason(rich, { [SKILL1]: 1 }, { [SKILL1]: 2 }), `rank-down:${SKILL1}`);
  assert.equal(reason(rich, { [SKILL1]: 1 }), `needs-prerequisite:${SKILL1}`, "(G5.92) แทงเปิดทางเริ่ม 0 แล้ว");
  assert.equal(reason(rich, { [SKILL1]: def.maxRank + 1 }), `over-cap:${SKILL1}`);
  assert.equal(reason(rich, {}), "nothing-to-learn");
  assert.equal(reason(1, { [SKILL1]: def.startRank + skillPointsEarned(1) + 1 }), "not-enough-points");
});

test("ลงแต้มสกิล: เงื่อนไขสกิลก่อนหน้าตรวจจากผลหลังลงทั้งชุด (ตารางทดสอบ)", () => {
  const a: SkillDef = { id: "t.a", codexId: "a", name: "A", kind: "active", startRank: 0, maxRank: 5, needs: null, mpCost: 1, inGame: true };
  const b: SkillDef = { id: "t.b", codexId: "b", name: "B", kind: "active", startRank: 0, maxRank: 5, needs: { skillId: "t.a", rank: 2 }, mpCost: 1, inGame: true };
  const table = new Map([a, b].map((s) => [s.id, s]));
  const job = GROWTH.job.maxLevel;
  assert.deepEqual(decideLearn(job, {}, { "t.b": 1 }, table), { ok: false, reason: "needs-prerequisite", skillId: "t.b" });
  assert.deepEqual(decideLearn(job, {}, { "t.a": 1, "t.b": 1 }, table), { ok: false, reason: "needs-prerequisite", skillId: "t.b" });
  const both = decideLearn(job, {}, { "t.a": 2, "t.b": 1 }, table);
  assert.deepEqual(both, { ok: true, skillsLearned: { "t.a": 2, "t.b": 1 }, ranks: { "t.a": 2, "t.b": 1 }, spent: 3 }, "ลงก่อนหน้าและถัดไปในคำขอเดียว");
  assert.equal(decideLearn(job, { "t.a": 2 }, { "t.b": 1 }, table).ok, true);
});

test("Job EXP: ขึ้น Job Lv เมื่อครบ ทบหลายขั้นได้ · ถึง Job สูงสุดแล้ว EXP เป็น 0 · ได้แต้มสกิลตาม Job Lv", () => {
  const need1 = jobExpToNext(1);
  assert.ok(need1 > 0);
  assert.deepEqual(applyJobExpGain(1, 0, need1 - 1), { jobLevel: 1, jobExp: need1 - 1, jobExpToNext: need1, leveledUp: false, levelsGained: 0 });
  const up = applyJobExpGain(1, need1 - 1, 1 + jobExpToNext(2));
  assert.equal(up.jobLevel, 3);
  assert.equal(up.levelsGained, 2);
  assert.equal(up.jobExp, 0);
  assert.equal(skillPointsEarned(up.jobLevel) - skillPointsEarned(1), 2 * GROWTH.skillPoints.perJobLevel);
  const capped = applyJobExpGain(GROWTH.job.maxLevel - 1, 0, 10_000_000);
  assert.deepEqual(capped, { jobLevel: GROWTH.job.maxLevel, jobExp: 0, jobExpToNext: 0, leveledUp: true, levelsGained: 1 });
  assert.deepEqual(applyJobExpGain(GROWTH.job.maxLevel, 0, 50), { jobLevel: GROWTH.job.maxLevel, jobExp: 0, jobExpToNext: 0, leveledUp: false, levelsGained: 0 });
  assert.equal(jobExpFromBaseExp(24), Math.floor(24 * GROWTH.job.expPerBaseExp));
  assert.equal(jobExpFromBaseExp(-5), 0);
});

test("(G4.27) ตาราง Job EXP สองชุด: ก่อนเปลี่ยนอาชีพใช้ตารางเดิม · Warrior Mage Archer ใช้ตารางคลาส", () => {
  const steps = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  // (G4.31 เจ้าของสั่ง 26 ธ.ค. "เวลไวขึ้น") ลดตามตาราง EXP ตัวละคร (เดิม 160…1510 และคลาส 250…2500)
  const trainee = [80, 120, 170, 240, 320, 410, 520, 640, 770, 0];
  for (const id of [undefined, "novice", GROWTH.job.startJobId, "unknown"]) assert.deepEqual(steps.map((lv) => jobExpToNext(lv, id)), trainee, String(id));
  // (G4.34 27 ธ.ค.) เก้าขั้นแรกคงเดิม · เดิม Job 10 คือสูงสุด (0) ตอนนี้ไปต่อถึง 50
  const cls = [175, 310, 485, 625, 800, 970, 1180, 1420, 1735, 1950];
  for (const id of ["warrior", "mage", "archer"]) assert.deepEqual(steps.map((lv) => jobExpToNext(lv, id)), cls, id);
  // EXP เท่ากัน อาชีพต่างกัน ขึ้นไม่เท่ากัน และยอดที่ต้องเก็บถัดไปมาจากตารางเดียวกัน
  assert.deepEqual(applyJobExpGain(1, 0, 390), { jobLevel: 4, jobExp: 20, jobExpToNext: 240, leveledUp: true, levelsGained: 3 });
  assert.deepEqual(applyJobExpGain(1, 0, 390, "mage"), { jobLevel: 2, jobExp: 215, jobExpToNext: 310, leveledUp: true, levelsGained: 1 });
  assert.deepEqual(applyJobExpGain(9, 0, 1734, "archer"), { jobLevel: 9, jobExp: 1734, jobExpToNext: 1735, leveledUp: false, levelsGained: 0 });
  assert.deepEqual(applyJobExpGain(9, 1734, 1, "archer"), { jobLevel: 10, jobExp: 0, jobExpToNext: 1950, leveledUp: true, levelsGained: 1 });
  // (G4.34) เซฟเดิมที่ Job 10 EXP 0 ไปต่อได้ทันที · Job 50 คือสูงสุด EXP เป็น 0
  assert.deepEqual(applyJobExpGain(10, 0, 1951, "warrior"), { jobLevel: 11, jobExp: 1, jobExpToNext: 2350, leveledUp: true, levelsGained: 1 });
  assert.deepEqual(applyJobExpGain(49, 0, 10_000_000, "mage"), { jobLevel: 50, jobExp: 0, jobExpToNext: 0, leveledUp: true, levelsGained: 1 });
  assert.deepEqual(applyJobExpGain(50, 0, 50, "mage"), { jobLevel: 50, jobExp: 0, jobExpToNext: 0, leveledUp: false, levelsGained: 0 });
  // (G4.39) คนที่ตัน Job 49 ของรุ่นก่อน (EXP 0) ไปต่อได้ทันที
  assert.deepEqual(applyJobExpGain(49, 0, 50, "mage"), { jobLevel: 49, jobExp: 50, jobExpToNext: 20500, leveledUp: false, levelsGained: 0 });
  assert.deepEqual(applyJobExpGain(10, 0, 5000, "novice"), { jobLevel: 10, jobExp: 0, jobExpToNext: 0, leveledUp: false, levelsGained: 0 });
  // หน้าต่างของผู้เล่นได้ยอดจากตารางของอาชีพตัวเอง
  const view = (jobId: string) => growthSnapshot({ level: 10, jobId, jobLevel: 1, jobExp: 0, mp: 0, maxMp: 1, record: freshGrowth() }).jobExpToNext;
  assert.deepEqual([view("novice"), view("warrior")], [80, 175]);
});

test("(G4.34) ตาราง Job ของอาชีพ: ขั้นไม่ถอยหลังและไม่กระโดด · ล่าอย่างเดียวถึง Job 10 ราว Lv 15 และ Job 49 ราว Lv 49 ไม่ก่อน Lv 47", () => {
  const table = GROWTH.job.classExpToNext;
  for (let i = 1; i < table.length; i++) {
    assert.ok(table[i]! > table[i - 1]!, `Job ${i + 1}`);
    if (i >= 9) assert.ok(table[i]! <= table[i - 1]! * 1.25, `Job ${i + 1} กระโดด`);
  }
  // มอนตัวละ 30–700 EXP ปัดลงทุกตัวเหมือนในเกม · เปลี่ยนอาชีพตอน Lv 10 พอดี
  for (const perLevel of [3, 9, 15]) {
    let hero = { level: 10, exp: 0 }, job = { jobLevel: 1, jobExp: 0 };
    const at: Record<number, number> = {};
    for (let kills = 0; job.jobLevel < 50; kills++) {
      assert.ok(kills < 200_000, "Job 50 ไปถึงได้");
      const exp = perLevel * hero.level + (kills % 7);
      hero = applyExpGain(hero.level, hero.exp, exp);
      job = applyJobExpGain(job.jobLevel, job.jobExp, jobExpFromBaseExp(exp), "archer");
      at[job.jobLevel] ??= hero.level + (hero.level < MAX_LEVEL ? hero.exp / EXP_TO_NEXT[hero.level - 1]! : 0);
    }
    assert.ok(at[10]! >= 14.8 && at[10]! <= 15.4, `Job 10 ตอน Lv ${at[10]}`);
    assert.ok(at[50]! >= 49.4 && at[50]! <= 50, `Job 50 ตอน Lv ${at[50]}`);
  }
});

test("ข้อมูลส่งเจ้าของ (S2C.growth) คิดจากค่าบนเซิร์ฟเวอร์ทั้งหมด · มานาและสูตรสเตตัสยังคืนค่าเดิม", () => {
  const record = { ...freshGrowth(), statsAdded: { ...zeroStats(), agi: 2 } };
  const g = growthSnapshot({ level: 3, jobId: GROWTH.job.startJobId, jobLevel: 2, jobExp: 7, mp: 50, maxMp: 120, record });
  assert.deepEqual(g, {
    jobId: GROWTH.job.startJobId,
    jobLevel: 2,
    jobMaxLevel: GROWTH.job.maxLevel,
    jobExp: 7,
    jobExpToNext: jobExpToNext(2),
    mp: 50,
    maxMp: 120,
    stats: effectiveStats(record.statsAdded),
    statsAdded: record.statsAdded,
    statPoints: statPointsEarned(3) - 2,
    skillRanks: skillRanksOf({}),
    skillPoints: skillPointsEarned(2) + GROWTH.skillPoints.classStart, // (G5.92)
    // (G4.20) ค่าพลังต่อสู้ สวิตช์ปิด (combatLive ไม่ใส่) = ค่าที่เกมใช้วันนี้ · ตัวเลขตรวจใน derived-stats.test.ts
    combat: warriorCombatStats({ level: 3, jobId: GROWTH.job.startJobId, stats: effectiveStats(record.statsAdded), skillRanks: skillRanksOf({}) }, false),
  });
  assert.notEqual(g.statsAdded, record.statsAdded, "สำเนา ไม่ใช่ตัวเดียวกับที่เซิร์ฟเวอร์ถือ");
  assert.equal(playerMaxMp(10, effectiveStats({ ...zeroStats(), int: 50 })), GROWTH.mp.max);
  const combat = { maxHp: 208, attackMultiplier: 1 };
  assert.deepEqual(applyStatFormulasPending(combat, effectiveStats({ ...zeroStats(), str: 30, vit: 30 })), combat);
});

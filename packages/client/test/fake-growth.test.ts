// โหมดจำลอง (?fake=1) มีระบบเติบโตครบช่องเดียวกับเซิร์ฟเวอร์ ให้ทีม ค ทำหน้าต่างได้ก่อน · เจ้าของไฟล์: ลูกทีม ข (14 ธ.ค. 2026)
import { test } from "node:test";
import assert from "node:assert/strict";
import type { AllocateStatsResult, GrowthSnapshot, LearnSkillsResult } from "@upclass/shared";
import { GROWTH, SKILL_BY_ID } from "@upclass/shared/data/growth.ts";
import { statPointsEarned, zeroStats } from "@upclass/shared/rules/growth.ts";
import { FakeLink } from "../src/fake/fake-link.ts";

async function until(check: () => boolean, label: string, timeoutMs = 3000): Promise<void> {
  const started = Date.now();
  while (!check()) {
    if (Date.now() - started > timeoutMs) throw new Error(`รอไม่ครบเวลา: ${label}`);
    await new Promise((r) => setTimeout(r, 5));
  }
}

test("โหมดจำลอง: ได้ growth ตอนเชื่อมต่อ · ลงสเตตัสได้ผลและ growth ใหม่ · requestId เดิมได้ repeated ไม่หักซ้ำ · สกิลไม่มีแต้มถูกปฏิเสธ", async (t) => {
  const link = new FakeLink({ name: "ทดสอบ", lagMs: 0 });
  t.after(() => clearInterval((link as unknown as { timer: ReturnType<typeof setInterval> }).timer));
  const growths: GrowthSnapshot[] = [];
  const stats: AllocateStatsResult[] = [];
  const skills: LearnSkillsResult[] = [];
  link.on("growth", (g) => growths.push(g));
  link.on("allocateStatsResult", (r) => stats.push(r));
  link.on("learnSkillsResult", (r) => skills.push(r));
  link.start();
  await until(() => growths.length === 1, "growth ตอนเชื่อมต่อ");
  const g0 = growths[0]!;
  assert.equal(g0.jobId, GROWTH.job.startJobId);
  assert.equal(g0.jobLevel, 1);
  assert.equal(g0.statPoints, statPointsEarned(1));
  assert.deepEqual(g0.statsAdded, zeroStats());
  assert.equal(g0.skillRanks["warrior.skill1"], SKILL_BY_ID.get("warrior.skill1")!.startRank);
  const self = link.state!.players.get(link.sessionId)!;
  assert.equal(self.jobLevel, 1, "Job Lv อยู่ในสถานะสาธารณะ");

  assert.equal(link.sendAllocateStats({ requestId: "fake-1", add: { str: 2 } }), true);
  await until(() => stats.length === 1 && growths.length === 2, "ผลลงแต้มและ growth ใหม่");
  assert.deepEqual([stats[0]!.ok, stats[0]!.spent, stats[0]!.repeated], [true, 2, undefined]);
  assert.equal(stats[0]!.growth.statPoints, statPointsEarned(1) - 2);
  assert.deepEqual(growths[1], stats[0]!.growth);

  link.sendAllocateStats({ requestId: "fake-1", add: { str: 2 } });
  await until(() => stats.length === 2, "ผลส่งซ้ำ");
  assert.deepEqual([stats[1]!.ok, stats[1]!.spent, stats[1]!.repeated], [true, 2, true]);
  assert.equal(stats[1]!.growth.statPoints, statPointsEarned(1) - 2, "ไม่หักซ้ำ");

  link.sendLearnSkills({ requestId: "fake-2", ranks: { "warrior.thrust": 5, "warrior.skill1": 5 } });
  await until(() => skills.length === 1, "ผลลงสกิล");
  assert.deepEqual([skills[0]!.ok, skills[0]!.reason], [false, "not-enough-points"], "(G5.108) Job 1 มีแต้มตั้งต้น 9 ไม่พอ 10 แต้ม");
  await new Promise((r) => setTimeout(r, 30));
  assert.equal(growths.length, 2, "ไม่ผ่านไม่ส่ง growth แยก");
});

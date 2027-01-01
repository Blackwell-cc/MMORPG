// (G4.57 เจ้าของเลือก 60 ชั่วโมง 1 ม.ค. 2027) ตาราง EXP เลเวล 50–80 · เกมยังตันที่ 50 จนกว่ามอน Lv 50 ขึ้นไปและคลาส 2 พร้อม
import assert from "node:assert/strict";
import { test } from "node:test";
import { GROWTH } from "../../src/data/growth.ts";
import { EXP_TO_NEXT, HUNT_EXP, MAX_LEVEL } from "../../src/data/progression.ts";
import { PART2_EXP_TO_NEXT, PART2_JOB_EXP_TO_NEXT, PART2_LEVEL_CAP } from "../../src/data/progression-part2.ts";
import { applyExpGain } from "../../src/rules/progression.ts";

const sum = (a: readonly number[]) => a.reduce((x, y) => x + y, 0);

test("ตารางพาร์ท 2 ครบ 30 ขั้นทั้งตัวละครและ Job เพิ่มขึ้นทุกขั้น และต่อจาก Lv 49 โดยไม่ลดลง", () => {
  for (const [table, before] of [[PART2_EXP_TO_NEXT, EXP_TO_NEXT[48]!], [PART2_JOB_EXP_TO_NEXT, GROWTH.job.classExpToNext[48]!]] as const) {
    assert.equal(table.length, PART2_LEVEL_CAP - 50);
    table.forEach((n, i) => assert.ok(Number.isInteger(n) && n > (i ? table[i - 1]! : before), `ขั้น ${50 + i}`));
  }
});

test("รวมราว 60 ชั่วโมงเมื่อล่ามอนเลเวลเท่ากัน 22 ตัวต่อนาที และขั้นแรก 45 นาที ขั้นสุดท้ายไม่เกิน 3.5 ชั่วโมง", () => {
  const minutes = PART2_EXP_TO_NEXT.map((need, i) => need / (22 * (HUNT_EXP.pct / 100) * (210 + 5.5 * (i + 1))));
  const hours = sum(minutes) / 60;
  assert.ok(hours > 58 && hours < 62, `${hours}`);
  assert.ok(Math.abs(minutes[0]! - 45) < 1 && minutes[29]! < 210);
});

test("ล่าอย่างเดียว Job 80 มาก่อนเลเวล 80 เล็กน้อย (Job EXP ที่ได้ = ครึ่งหนึ่งของ EXP)", () => {
  const share = sum(PART2_JOB_EXP_TO_NEXT) / GROWTH.job.expPerBaseExp / sum(PART2_EXP_TO_NEXT);
  assert.ok(share > 0.94 && share <= 1, `${share}`);
});

test("เกมวันนี้ยังตันที่ 50 ทั้งตัวละครและ Job ตารางที่ใช้จริงยาวเท่าตัน", () => {
  assert.equal(MAX_LEVEL, 50);
  assert.equal(GROWTH.job.classMaxLevel, MAX_LEVEL);
  assert.equal(EXP_TO_NEXT.length, MAX_LEVEL - 1);
  assert.equal(GROWTH.job.classExpToNext.length, MAX_LEVEL - 1);
  assert.equal(EXP_TO_NEXT[48], 47_400);
  assert.equal(GROWTH.job.classExpToNext[48], 20_500);
  assert.deepEqual(applyExpGain(50, 0, 1_000_000), { level: 50, exp: 0, expToNext: 0, leveledUp: false, levelsGained: 0 });
});

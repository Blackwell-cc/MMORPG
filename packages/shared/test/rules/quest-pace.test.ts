import { test } from "node:test";
import assert from "node:assert/strict";
import { MAIN_QUEST_DATA as ALL_QUESTS, MAIN_QUEST_GOALS } from "../../src/data/main-quests.ts";
import { MAIN_QUEST_EXP, mainQuestReward } from "../../src/data/quest-pace.ts";
import { EXP_TO_NEXT } from "../../src/data/progression.ts";
import { applyJobExpGain } from "../../src/rules/growth.ts";
import { applyExpGain } from "../../src/rules/progression.ts";
import { MONSTER_TYPES } from "../../src/data/slime.ts";

/** ตาราง EXP ของ G5.80 ใช้กับตอน 2–6 เท่านั้น · ตอน 7 ขึ้นไปและสายเสริม (G10.73) ใช้ค่าตามข้อมูลเควส ตรวจแยกข้างล่าง */
const MAIN_QUEST_DATA = ALL_QUESTS.filter((q) => q.episode <= 6);
const toLv10 = EXP_TO_NEXT.slice(0, 9).reduce((s, n) => s + n, 0);

test("G5.80 ทุกตอนของเควสหลักมีแถวในตาราง EXP และตารางไม่มีรหัสเกิน", () => {
  assert.deepEqual(Object.keys(MAIN_QUEST_EXP), MAIN_QUEST_DATA.map((q) => q.id));
});

test("G5.80 เปลี่ยนเฉพาะ EXP: เหรียญและของรางวัลเท่าข้อมูลเควสเดิม", () => {
  for (const q of MAIN_QUEST_DATA) {
    const r = mainQuestReward(q);
    assert.equal(r.coins, q.reward.coins);
    assert.deepEqual(r.items, q.reward.items);
    assert.deepEqual([r.baseExp, r.jobExp], [MAIN_QUEST_EXP[q.id]!.base, MAIN_QUEST_EXP[q.id]!.job]);
  }
});

test("G5.80 ตอนหลังให้มากกว่าหรือเท่าตอนก่อนยกเว้นตอนปิดเรื่อง และตอน 2–5 อย่างเดียวยังไม่ถึง Lv 10 (G4.31 เควสให้ราว 9 ใน 10)", () => {
  const base = MAIN_QUEST_DATA.map((q) => MAIN_QUEST_EXP[q.id]!.base);
  for (let i = 1; i < base.length - 1; i++) assert.ok(base[i]! > base[i - 1]!);
  // (G4.31) ตอนสุดท้ายส่งตอน Lv 9–10 แล้ว รางวัลของมันจึงไปอยู่ที่ Lv 10→11
  const total = base.slice(0, -1).reduce((s, n) => s + n, 0);
  assert.ok(total < toLv10, "ต้องล่ามอนด้วย");
  // (G3.9 G6.92) ฝูงมอนกับตีหมู่ทำให้ล่าเร็วขึ้น ส่วนของเควสจึงลดจากเกิน 80% เหลือราว 75% · ยังเป็นส่วนใหญ่เพราะเวลาคุยและเดินเควสยาว
  assert.ok(total > toLv10 * 0.7, "เควสกินเวลาเกินครึ่งจึงต้องให้ EXP เป็นส่วนใหญ่");
});

test("G5.80 เควสที่ไม่มีในตารางใช้ค่าตามข้อมูลของมัน", () => {
  const reward = { experience: 7, jobExperience: 3, coins: 1, items: [] };
  assert.deepEqual(mainQuestReward({ id: "later", reward }), { baseExp: 7, jobExp: 3, coins: 1, items: [] });
});

test("G4.31 ทำเควสต่อกัน: รับแต่ละตอนตอนเลเวลเดียวกับมอนของตอนนั้น ไม่มีเควสที่ต่ำกว่าตัวละครเกิน 1 เลเวล · Lv 10 ก่อนจบตอนสุดท้าย · Job ไปพร้อมกัน", () => {
  // จบบทเรียน Lv 2 · EXP จากมอนของเควสเอง (ตัวละราว 14 + 3 × (Lv − 2)) กับมอนระหว่างทางอีก 0.3–1.5 เท่า
  for (const passing of [1.3, 2.5]) {
    let hero = { level: 2, exp: 0 }, job = { jobLevel: 1, jobExp: 15 };
    for (const q of MAIN_QUEST_DATA) {
      const hunt = q.objectives.find((o) => o.kind === "kill")!.target as { minLevel: number; maxLevel: number; quantity: number };
      assert.ok(hero.level >= hunt.minLevel - 1 && hero.level <= hunt.maxLevel + 1, `${q.id} (มอน Lv ${hunt.minLevel}–${hunt.maxLevel}) รับตอน Lv ${hero.level}`);
      const kills = Math.round(hunt.quantity * passing * (14 + 3 * ((hunt.minLevel + hunt.maxLevel) / 2 - 2)));
      const pay = mainQuestReward(q);
      hero = applyExpGain(hero.level, hero.exp, kills + pay.baseExp);
      job = applyJobExpGain(job.jobLevel, job.jobExp, Math.floor(kills / 2) + pay.jobExp);
      assert.ok(Math.abs(job.jobLevel - hero.level) <= 1, `${q.id} Lv ${hero.level} Job ${job.jobLevel}`);
    }
    assert.ok(hero.level === 10 || hero.level === 11, `จบเรื่องที่ Lv ${hero.level}`);
    assert.equal(job.jobLevel, 10);
  }
});

test("G10.73 ตอน 7–42 ทำต่อกันตั้งแต่ Lv 10: รับแต่ละตอนตอนเลเวลใกล้มอนของตอนนั้น รางวัลมากขึ้นทุกตอน และจบไม่เกิน Lv 45", () => {
  const story = ALL_QUESTS.filter((q) => q.episode > 6 && !("lane" in q));
  assert.equal(story.length, 36);
  // มอนที่ล่าระหว่างทางนอกเป้า: ไม่มีเลย หรืออีกครึ่งหนึ่งของเป้า
  for (const passing of [1, 1.5]) {
    let hero = { level: 10, exp: 0 }, last = 0;
    for (const q of story) {
      const o = q.objectives.find((x) => x.kind === "kill") as unknown as { goalParameter: string; target: { typeId: string; minLevel: number } };
      assert.ok(Math.abs(hero.level - o.target.minLevel) <= 2, `${q.id} มอน Lv ${o.target.minLevel} รับตอน Lv ${hero.level}`);
      const pay = mainQuestReward(q), kills = MAIN_QUEST_GOALS[o.goalParameter]! * passing * MONSTER_TYPES[o.target.typeId]!.exp;
      assert.ok(pay.baseExp > last, q.id);
      last = pay.baseExp;
      hero = applyExpGain(hero.level, hero.exp, Math.round(kills + pay.baseExp));
    }
    assert.ok(hero.level >= 41 && hero.level <= 45, `จบที่ Lv ${hero.level}`);
  }
});

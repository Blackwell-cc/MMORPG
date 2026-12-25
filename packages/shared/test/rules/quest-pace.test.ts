import { test } from "node:test";
import assert from "node:assert/strict";
import { MAIN_QUEST_DATA } from "../../src/data/main-quests.ts";
import { MAIN_QUEST_EXP, mainQuestReward } from "../../src/data/quest-pace.ts";
import { EXP_TO_NEXT } from "../../src/data/progression.ts";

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

test("G5.80 ตอนหลังให้มากกว่าหรือเท่าตอนก่อนยกเว้นตอนปิดเรื่อง และเควสอย่างเดียวยังไม่ถึง Lv 10 (G6.92 ฝูงมอน: เควสให้ราว 3 ใน 4)", () => {
  const base = MAIN_QUEST_DATA.map((q) => MAIN_QUEST_EXP[q.id]!.base);
  for (let i = 1; i < base.length - 1; i++) assert.ok(base[i]! > base[i - 1]!);
  const total = base.reduce((s, n) => s + n, 0);
  assert.ok(total < toLv10, "ต้องล่ามอนด้วย");
  // (G3.9 G6.92) ฝูงมอนกับตีหมู่ทำให้ล่าเร็วขึ้น ส่วนของเควสจึงลดจากเกิน 80% เหลือราว 75% · ยังเป็นส่วนใหญ่เพราะเวลาคุยและเดินเควสยาว
  assert.ok(total > toLv10 * 0.7, "เควสกินเวลาเกินครึ่งจึงต้องให้ EXP เป็นส่วนใหญ่");
});

test("G5.80 เควสที่ไม่มีในตารางใช้ค่าตามข้อมูลของมัน", () => {
  const reward = { experience: 7, jobExperience: 3, coins: 1, items: [] };
  assert.deepEqual(mainQuestReward({ id: "later", reward }), { baseExp: 7, jobExp: 3, coins: 1, items: [] });
});

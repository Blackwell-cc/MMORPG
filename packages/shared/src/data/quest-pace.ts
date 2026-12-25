// (G5.80 แชมป์ 24 ธ.ค. 2026) EXP ของเควสหลักตามเป้าเวลาที่เจ้าของรับ: ถึง Lv 10 ใน 15–20 นาที
// วัดจริง (G18.77): ทำเควสไปด้วยใช้ 33.5 นาที เพราะเควสกินเวลาเกินครึ่งแต่ให้ EXP แค่ 770 จาก 4,240
// ตาราง EXP ต่อเลเวล (progression.ts) เท่าเดิม: คนที่ล่ามอนล้วนใช้ราว 16 นาทีอยู่แล้ว · ทำเควสครบตอนที่ 5 ถึงราว Lv 10
// ข้อมูลเควสของ Codex (data/Quest/main-story · data/main-quests.ts) ไม่แก้ · เหรียญและของรางวัลเท่าเดิม
// เซิร์ฟเวอร์ (ตอนส่งเควส) และหน้าจอ (แผ่นรับและส่งเควส) อ่าน mainQuestReward ที่นี่ที่เดียว

/** EXP และ Job EXP ของแต่ละตอน · ตอนที่ไม่มีในตารางใช้ค่าตามข้อมูลเควส */
export const MAIN_QUEST_EXP: Readonly<Record<string, { base: number; job: number }>> = {
  // (G3.9 G6.92 ทีม H 25 ธ.ค.) ×2.4 ตามตาราง EXP Lv 2–10 ที่ใหญ่ขึ้น (เดิม 300 600 950 1200 1000 · Job ครึ่งหนึ่ง)
  // รวม 9,720 จาก 13,010 ถึง Lv 10: เควสยังให้ EXP เป็นส่วนใหญ่ เพราะเวลาคุยและเดินของเควสยาวกว่าเวลาล่าที่ได้คืน
  "main-return-02": { base: 720, job: 360 },
  "main-return-03": { base: 1440, job: 720 },
  "main-return-04": { base: 2280, job: 1140 },
  "main-return-05": { base: 2880, job: 1440 },
  "main-return-06": { base: 2400, job: 1200 },
};

export interface MainQuestReward {
  baseExp: number;
  jobExp: number;
  coins: number;
  items: readonly { itemTypeId: string; qty: number }[];
}

/** รางวัลที่ผู้เล่นได้จริงเมื่อส่งเควสหลัก */
export function mainQuestReward(q: {
  id: string;
  reward: { experience: number; jobExperience: number; coins: number; items: readonly { itemTypeId: string; qty: number }[] };
}): MainQuestReward {
  const exp = MAIN_QUEST_EXP[q.id];
  return { baseExp: exp?.base ?? q.reward.experience, jobExp: exp?.job ?? q.reward.jobExperience, coins: q.reward.coins, items: q.reward.items };
}

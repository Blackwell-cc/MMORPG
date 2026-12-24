// (G5.80 แชมป์ 24 ธ.ค. 2026) EXP ของเควสหลักตามเป้าเวลาที่เจ้าของรับ: ถึง Lv 10 ใน 15–20 นาที
// วัดจริง (G18.77): ทำเควสไปด้วยใช้ 33.5 นาที เพราะเควสกินเวลาเกินครึ่งแต่ให้ EXP แค่ 770 จาก 4,240
// ตาราง EXP ต่อเลเวล (progression.ts) เท่าเดิม: คนที่ล่ามอนล้วนใช้ราว 16 นาทีอยู่แล้ว · ทำเควสครบตอนที่ 5 ถึงราว Lv 10
// ข้อมูลเควสของ Codex (data/Quest/main-story · data/main-quests.ts) ไม่แก้ · เหรียญและของรางวัลเท่าเดิม
// เซิร์ฟเวอร์ (ตอนส่งเควส) และหน้าจอ (แผ่นรับและส่งเควส) อ่าน mainQuestReward ที่นี่ที่เดียว

/** EXP และ Job EXP ของแต่ละตอน · ตอนที่ไม่มีในตารางใช้ค่าตามข้อมูลเควส */
export const MAIN_QUEST_EXP: Readonly<Record<string, { base: number; job: number }>> = {
  "main-return-02": { base: 300, job: 150 },
  "main-return-03": { base: 600, job: 300 },
  "main-return-04": { base: 950, job: 475 },
  "main-return-05": { base: 1200, job: 600 },
  "main-return-06": { base: 1000, job: 500 },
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

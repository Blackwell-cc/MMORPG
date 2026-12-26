// (G5.80 แชมป์ 24 ธ.ค. 2026) EXP ของเควสหลักตามเป้าเวลาที่เจ้าของรับ: ถึง Lv 10 ใน 15–20 นาที
// วัดจริง (G18.77): ทำเควสไปด้วยใช้ 33.5 นาที เพราะเควสกินเวลาเกินครึ่งแต่ให้ EXP แค่ 770 จาก 4,240
// (G4.31 เจ้าของสั่ง 26 ธ.ค. "เวลไวขึ้น") เป้าใหม่ Lv 10 ใน 8–10 นาทีของการเล่นจริงรวมเควส
// ข้อมูลเควสของ Codex (data/Quest/main-story · data/main-quests.ts) ไม่แก้ · เหรียญและของรางวัลเท่าเดิม
// เซิร์ฟเวอร์ (ตอนส่งเควส) และหน้าจอ (แผ่นรับและส่งเควส) อ่าน mainQuestReward ที่นี่ที่เดียว

/** EXP และ Job EXP ของแต่ละตอน · ตอนที่ไม่มีในตารางใช้ค่าตามข้อมูลเควส */
export const MAIN_QUEST_EXP: Readonly<Record<string, { base: number; job: number }>> = {
  // (G4.31 26 ธ.ค.) ลดพร้อมตาราง EXP (เดิม 720 1440 2280 2880 2400 · Job ครึ่งหนึ่ง) ให้ส่งแต่ละตอนแล้วได้เลเวลของมอนตอนถัดไปพอดี:
  // เริ่มตอน 2–6 ที่ Lv 2 · 4 · 6 · 8 · 9–10 (มอนของตอน Lv 2–3 · 4–5 · 6–7 · 8 · 9) จึงไม่มีเควสที่ต่ำกว่าตัวละครมาก
  // ตอน 2–5 รวม 5,680 จาก 6,330 ที่ต้องใช้จาก Lv 2 ถึง Lv 10: เวลาส่วนใหญ่ของเควสคือเดินกับคุย EXP จึงมากับรางวัล
  "main-return-02": { base: 480, job: 240 },
  "main-return-03": { base: 1050, job: 525 },
  "main-return-04": { base: 1750, job: 875 },
  "main-return-05": { base: 2400, job: 1200 },
  "main-return-06": { base: 1600, job: 800 },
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

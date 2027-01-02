// (G5.80 แชมป์ 24 ธ.ค. 2026) EXP ของเควสหลักตามเป้าเวลาที่เจ้าของรับ: ถึง Lv 10 ใน 15–20 นาที
// วัดจริง (G18.77): ทำเควสไปด้วยใช้ 33.5 นาที เพราะเควสกินเวลาเกินครึ่งแต่ให้ EXP แค่ 770 จาก 4,240
// (G4.31 เจ้าของสั่ง 26 ธ.ค. "เวลไวขึ้น") เป้าใหม่ Lv 10 ใน 8–10 นาทีของการเล่นจริงรวมเควส
// ข้อมูลเควสของ Codex (data/Quest/main-story · data/main-quests.ts) ไม่แก้ · เหรียญและของรางวัลเท่าเดิม
// เซิร์ฟเวอร์ (ตอนส่งเควส) และหน้าจอ (แผ่นรับและส่งเควส) อ่าน mainQuestReward ที่นี่ที่เดียว

// (G10.86 เจ้าของสั่ง 1 ม.ค. 2027 "Lv 48 ทำ 1 เควสได้ 50% เยอะเกินไปมาก ๆ … รวมถึงแรก ๆ ด้วย … ให้ผู้เล่นได้เล่นนานขึ้นหน่อย")
//   เดิมเควสหลัก Lv 10+ จ่ายตอนละ 70% ของเลเวล เควสแมพ 30/38/45% รวมแล้วเควสอย่างเดียวพาจาก Lv 10 ถึง Lv 50 ได้
//   ใหม่จ่ายเป็นส่วนของ EXP ที่เลเวลแนะนำต้องใช้ (QUEST_EXP_SHARE) เควสที่เพิ่มทีหลังได้สัดส่วนเดียวกันเอง · ตอน 2–6 เหลือราวครึ่งของเดิม
import { expToNextLevel, MAX_LEVEL } from "./progression.ts";

/** EXP และ Job EXP ของตอน 2–6 · ตอนที่ไม่มีในตารางใช้ QUEST_EXP_SHARE หรือค่าตามข้อมูลเควส */
export const MAIN_QUEST_EXP: Readonly<Record<string, { base: number; job: number }>> = {
  // (G4.31 26 ธ.ค.) 480 1050 1750 2400 1600 → (G10.86) ล่ามอนระหว่างตอนด้วยจึงถึง Lv 10 (เป้าเดิมของเจ้าของ 15–20 นาที)
  "main-return-02": { base: 300, job: 150 },
  "main-return-03": { base: 600, job: 300 },
  "main-return-04": { base: 950, job: 475 },
  "main-return-05": { base: 1250, job: 625 },
  "main-return-06": { base: 650, job: 325 },
};

/**
 * รางวัล EXP กี่ % ของเลเวลที่แนะนำ: เควสหลักตอน 7+ · เควสแมพงานที่ 1 2 3
 * ประเมินแล้ว (25 ตัวต่อนาที เดินเควสละ 2.2 นาที): Lv 10→50 ทำเควสทุกงาน 4.5 → 6.4 ชั่วโมง เควสหลักอย่างเดียวเร็วพอ ๆ กับล่าล้วน
 * ตัวละคร Lv 48 ได้ไม่เกิน 20% ของเลเวลจากเควสเดียว (เดิม 54%)
 */
export const QUEST_EXP_SHARE = { story: 25, region: [12, 15, 18] } as const;
/** เควสหลักตอน 7+ รับได้เมื่อเลเวลต่ำกว่าเลเวลแนะนำไม่เกินเท่านี้ (มอนของตอนนั้นจะได้ไม่แรงเกินตัว) */
export const STORY_LEVEL_SLACK = 2;
const STORY_FIRST_LEVEL = 10;

export interface MainQuestReward {
  baseExp: number;
  jobExp: number;
  coins: number;
  items: readonly { itemTypeId: string; qty: number }[];
}

export interface PacedQuest {
  id: string;
  episode?: number;
  lane?: string;
  category?: string;
  recommendedLevel?: readonly number[];
  minPlayerLevel?: number;
}

/** เควสหลักตั้งแต่ตอน 7 (ไม่ใช่เควสแมพ สำรวจ หรือสอนเล่น) */
const laterStory = (q: PacedQuest): boolean => !q.lane && (q.episode ?? 0) > 6;

function sharePct(q: PacedQuest): number | undefined {
  if (laterStory(q)) return QUEST_EXP_SHARE.story;
  if (q.category !== "regional") return undefined;
  const at = Number(/-(\d+)$/.exec(q.id)?.[1] ?? 1) - 1;
  return QUEST_EXP_SHARE.region[at] ?? QUEST_EXP_SHARE.region.at(-1);
}

/** เลเวลต่ำสุดที่รับเควสนี้ได้ */
export function questMinLevel(q: PacedQuest): number {
  return q.minPlayerLevel ?? (laterStory(q) ? Math.max(STORY_FIRST_LEVEL, (q.recommendedLevel?.[0] ?? 1) - STORY_LEVEL_SLACK) : 1);
}

/** รางวัลที่ผู้เล่นได้จริงเมื่อส่งเควสหลัก */
export function mainQuestReward(q: PacedQuest & {
  reward: { experience: number; jobExperience: number; coins: number; items: readonly { itemTypeId: string; qty: number }[] };
}): MainQuestReward {
  const rest = { coins: q.reward.coins, items: q.reward.items };
  const exp = MAIN_QUEST_EXP[q.id];
  if (exp) return { baseExp: exp.base, jobExp: exp.job, ...rest };
  // เฉลี่ยหัวท้ายของช่วงเลเวลที่แนะนำ: ตอนที่ช่วงเริ่มเท่ากันแต่จบสูงกว่าได้มากกว่า
  const pct = sharePct(q), levels = q.recommendedLevel ?? [];
  // A monster band can extend past the player cap. Do not average a real cost with zero.
  const low=levels[0]===undefined?0:expToNextLevel(Math.min(levels[0],MAX_LEVEL-1));
  const high=levels.at(-1)===undefined?0:expToNextLevel(levels.at(-1)!)||low;
  const need = pct === undefined || !levels.length ? 0 : (low+high)/2;
  if (pct !== undefined && need > 0) {
    const base = Math.round((need * pct) / 1000) * 10;
    return { baseExp: base, jobExp: base / 2, ...rest };
  }
  return { baseExp: q.reward.experience, jobExp: q.reward.jobExperience, ...rest };
}

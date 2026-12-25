import { SKILL_BY_ID, SKILLS } from "@upclass/shared/data/growth.ts";
import { NOVICE_SKILL_BOOK } from "@upclass/shared/data/novice-skills.ts";
import { decideLearn } from "@upclass/shared/rules/growth.ts";
import { learnBlock, rankOf } from "./skill-tree.ts";

// เก็บเฉพาะระดับเป้าหมายที่เปลี่ยนไป สอดคล้องกับ learnSkills ไม่แก้ snapshot จากเซิร์ฟเวอร์
export type SkillPlan = Readonly<Record<string, number>>;
interface Source {
  jobLevel: number;
  skillRanks?: Record<string, number>;
  skillPoints?: number;
  /** (G5.82) ผังที่เซิร์ฟเวอร์บอก · "novice" = ตรวจกับตาราง Novice */
  skillTree?: string;
}

export function previewPlan(source: Source | undefined, plan: SkillPlan) {
  const base = source?.skillRanks;
  const ranks = base && { ...base, ...plan };
  let spent = 0;
  for (const [id, rank] of Object.entries(plan)) spent += rank - rankOf(base, id);
  const left = source?.skillPoints === undefined ? undefined : source.skillPoints - spent;
  return { ranks, spent, left };
}

// ไม่ลดระดับที่เป็นเงื่อนไขของสกิลอื่นในแผนโดยเงียบ ๆ
export function dependent(plan: SkillPlan, id: string) {
  return SKILLS.find(s => plan[s.id] !== undefined && s.needs?.skillId === id && s.needs.rank >= plan[id]!);
}

export function changeRank(source: Source | undefined, plan: SkillPlan, id: string, delta: 1 | -1): SkillPlan {
  if (!source?.skillRanks || source.skillPoints === undefined) return plan;
  const { ranks, left } = previewPlan(source, plan);
  if (delta > 0 && learnBlock(id, ranks, left)) return plan;
  if (delta < 0 && (!plan[id] || dependent(plan, id))) return plan;
  const next = { ...plan };
  const rank = rankOf(ranks, id) + delta;
  if (rank <= rankOf(source.skillRanks, id)) delete next[id];
  else next[id] = rank;
  return next;
}

/** ทวนทั้งแผนเมื่อได้ snapshot ใหม่และก่อนส่ง ใช้กติกาเดียวกับเซิร์ฟเวอร์ */
export function validPlan(source: Source | undefined, plan: SkillPlan): boolean {
  if (!source?.skillRanks || source.skillPoints === undefined) return false;
  // (G5.82) ผัง Novice: ตารางของทีม H · แต้มที่ใช้ได้ดูจากเซิร์ฟเวอร์ (skillPoints) อย่างเดียว ไม่ใช้สูตรแต้มของ Warrior
  const novice = source.skillTree === "novice";
  const book = novice ? NOVICE_SKILL_BOOK : SKILL_BY_ID;
  const learned: Record<string, number> = {};
  for (const def of book.values()) {
    const added = rankOf(source.skillRanks, def.id) - def.startRank;
    if (added > 0) learned[def.id] = added;
  }
  // (G5.92) แต้มที่ใช้ได้ดูจากเซิร์ฟเวอร์ (skillPoints) ทุกผัง: ผังอาชีพมีแต้มตั้งต้นที่สูตรในเครื่องไม่รู้ (ตรวจข้างล่าง)
  const decision = decideLearn(source.jobLevel, learned, plan, book, Number.MAX_SAFE_INTEGER);
  return decision.ok && decision.spent <= source.skillPoints
    && Object.keys(decision.ranks).length === Object.keys(plan).length;
}

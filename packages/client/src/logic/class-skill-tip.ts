// (G5.128 แชมป์ 30 ธ.ค. 2026) ป้ายตอนชี้หรือกดค้างสกิลบนแถบลัด ของอาชีพที่ตารางกลางมีคำอธิบาย (Mage Cleric)
// อาชีพใหม่ที่ใส่ detail ใน data/class-books.ts ได้ป้ายนี้เอง · Novice Warrior Archer Assassin มีป้ายของตัวเองอยู่แล้ว
import { castMs, keyOf } from "@upclass/shared/data/cleric-plan.ts";
import { classOfSkill, skillCooldownMs, skillDetail, skillOf, type SkillRanks } from "@upclass/shared/data/class-books.ts";
import { skillMpCost } from "@upclass/shared/rules/mana.ts";

const seconds = (ms: number) => Number((ms / 1000).toFixed(2));

export function classSkillTip(id: string | undefined, ranks: SkillRanks): { name: string; lines: string[] } | undefined {
  const def = skillOf(id);
  const detail = id ? skillDetail(id) : "";
  if (!id || !def || !detail || classOfSkill(id) === "novice") return undefined;
  const rank = ranks[id] ?? def.startRank;
  const cooldown = skillCooldownMs(id, ranks);
  const cast = classOfSkill(id) === "cleric" ? castMs(keyOf(id), ranks["cleric.haste"] ?? 0) : undefined;
  const numbers = [
    `${skillMpCost(id, rank)} MP`,
    ...(cast === undefined ? [] : [cast ? `ร่าย ${seconds(cast)} วิ` : "ใช้ทันที"]),
    ...(cooldown ? [`คูลดาวน์ ${seconds(cooldown)} วิ`] : []),
  ];
  return { name: `${def.name} · ${rank > 0 ? `Lv. ${rank}` : "ยังไม่เรียน"}`, lines: [detail, numbers.join(" · ")] };
}

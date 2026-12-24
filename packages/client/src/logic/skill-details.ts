import { SKILL_BY_ID } from "@upclass/shared/data/growth.ts";
import { getMove } from "@upclass/shared/data/moves.ts";
import { warriorGuardBuff, warriorSkillDamage, TRAITS, traitValue, type Trait } from "@upclass/shared/data/warrior.ts";

import { BONUS_LEVELS, WARRIOR_BONUSES } from "@upclass/shared/data/warrior-bonuses.ts";
import { isNoviceSkill, noviceDetails } from "./novice-tree.ts";

export interface Milestone {
  level: number;
  text: string;
  state: "active" | "planned" | "next" | "locked";
}

function milestones(key: string, actual: number, planned: number): Milestone[] {
  const rows = WARRIOR_BONUSES[key];
  if (!rows) return [];
  return rows.map((text, index) => {
    const level = BONUS_LEVELS[index]!;
    return {
      level, text,
      state: actual >= level ? "active" : planned >= level ? "planned" : planned + 1 === level ? "next" : "locked",
    };
  });
}

export function skillDetails(id: string, actual: number, planned: number) {
  // (G5.82) สกิล Novice: ผลเป็นเปอร์เซ็นต์ต่อระดับจากตารางทีม H ไม่มีโบนัส Lv.5 / 10
  if (isNoviceSkill(id)) return noviceDetails(id, actual, planned);
  const def = SKILL_BY_ID.get(id);
  if (!def) return undefined;
  const move = def.inGame ? getMove(id) : undefined;
  const key = def.codexId as Trait;
  const trait = TRAITS[key];
  const guard = !!move?.guard;
  const taunt = move?.taunt;
  const label = trait ? trait[0] : def.codexId === "storm" ? "ดาเมจกายภาพต่อครั้ง" : guard ? "พลังป้องกันและระยะเวลา" :
    taunt ? "ระยะเวลาล่อศัตรู" : "ดาเมจกายภาพพื้นฐาน";
  const damage = (level: number) => warriorSkillDamage(id, level, move?.beats[0]?.damage ?? 0);
  const value = (level: number) => {
    if (level === 0) return "ยังไม่เรียน";
    if (trait) return `${traitValue(key, level)}${trait[3]}`;
    if (!move) return "—";
    if (guard) {
      const buff = warriorGuardBuff(level);
      return `+${buff.defPct}% · ${buff.durationMs / 1000} วิ`;
    }
    if (taunt) return `${taunt.durationMs / 1000} วินาที`;
    return String(damage(level));
  };
  const next = planned < def.maxRank ? planned + 1 : undefined;
  const columns = [{ kind: "actual", title: "ปัจจุบัน", rank: actual, value: value(actual) }];
  if (planned > actual) columns.push({ kind: "plan", title: "ในแผน", rank: planned, value: value(planned) });
  if (next !== undefined) columns.push({ kind: "next", title: "ถัดไป", rank: next, value: value(next) });
  let delta = "ระดับสูงสุด";
  if (next !== undefined) {
    if (!planned) delta = "เมื่อเรียนครั้งแรก";
    else if (value(planned) === value(next)) delta = "ค่าเดิม";
    else if (trait) delta = `+${trait[2]}${trait[3]}`;
    else if (guard) {
      const before = warriorGuardBuff(planned), after = warriorGuardBuff(next);
      const time = (after.durationMs - before.durationMs) / 1000;
      delta = `DEF +${after.defPct - before.defPct}%${time ? " · +" + time + " วิ" : ""}`;
    } else delta = `+${damage(next) - damage(planned)} หน่วย`;
  }
  return {
    label, columns, delta, bonuses: milestones(def.codexId, actual, planned),
  };
}

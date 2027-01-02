// (G4.49) ค่าที่ได้จากสกิลหนึ่งครั้งที่แต่ละระดับ คิดจากตารางสกิลจริง · ใช้คิดและตรวจมานาตามระดับ (data/mana-ranks.ts)
// คืนหลาย "มุม" (โดนตัวเดียว · โดนทั้งกลุ่ม · ดาเมจกับฮีล) มานาต้องคุ้มทุกมุม ไม่ใช่เฉพาะค่าเฉลี่ย
// มุมไหนไม่คิดพรสวรรค์ติดตัว ออปชัน หรือค่าพลัง: คูณเท่ากันทุกระดับ จึงไม่เปลี่ยนการเทียบ
import * as archer from "../../src/data/archer.ts";
import * as knife from "../../src/data/assassin.ts";
import { CLASS_SKILLS, SKILL_CLASSES } from "../../src/data/class-books.ts";
import { solarPercent, verdictPercent, VERDICT_PATH } from "../../src/data/cleric.ts";
import { between } from "../../src/data/cleric-plan.ts";
import { trialMageAttack } from "../../src/data/mage-541.ts";
import { noviceSkillEffect } from "../../src/data/novice-skills.ts";
import type { NoviceClass } from "../../src/data/novice.ts";
import { traitValue, warriorGuardBuff, warriorTauntMs, WARRIOR_SKILL_TUNING } from "../../src/data/warrior.ts";
import { WARRIOR_BONUS_RULES as B } from "../../src/data/warrior-bonuses.ts";

const { power: soulPower } = (await import("../../src/data/soul-plan.mjs" as string)) as { power: Record<string, (r: number) => number> };

export type Views = Readonly<Record<string, number>>;
/** (G5.243 G5.252) Soul Binder: ดาเมจจากตารางเดียวกับห้องจริงและหน้าสกิล (soul-plan.mjs power) */
const soul = (r: number, a: number, b: number) => Math.round((a + ((r - 1) * (b - a)) / 9) * 10) / 10;
const pct = (id: string, r: number) => WARRIOR_SKILL_TUNING[id]!.basePct + WARRIOR_SKILL_TUNING[id]!.stepPct * (r - 1);

const SPECIAL: Readonly<Record<string, (r: number) => Views>> = {
  // ระดับ 10: ทุก 3 ครั้งมีคลื่นซ้ำ 80%
  "warrior.skill1": (r) => ({ ดาเมจ: pct("warrior.skill1", r) * (r >= 10 ? 1 + B.sweep.wavePct / 100 / B.sweep.interval : 1) }),
  "warrior.cleave": (r) => ({ ตัวเดียว: pct("warrior.cleave", r), "4 ตัว": pct("warrior.cleave", r) * (1 + 3 * (r >= 5 ? B.cleave.sidePct / 100 : 0.7)) }),
  "warrior.storm": (r) => ({ ดาเมจ: pct("warrior.storm", r) * (r >= 10 ? B.storm.hits : 3) }),
  "warrior.guard": (r) => ({ "DEF × เวลา": warriorGuardBuff(r).defPct * warriorGuardBuff(r).durationMs / 1000 }),
  "warrior.rally": (r) => ({ เวลาล่อ: warriorTauntMs(r) / 1000 }),
  "warrior.valor": (r) => ({ "ATK × เวลา": traitValue("valor", r) * (r >= 10 ? B.valor.seconds : 10) }),
  "archer.volley": (r) => ({ ตัวเดียว: 3 * archer.volleyPercent(r), "3 ตัว": 3 * archer.volleyPercent(r) * (1 + 2 * archer.volleyEchoPct(r) / 100) }),
  "archer.pierce": (r) => ({ ดาเมจ: archer.piercePercent(r) }),
  "archer.wing": (r) => ({ ความเร็ว: archer.wingPercent(r) }),
  "archer.tempest": (r) => ({ ดาเมจ: archer.tempestPercent(r, 0) }),
  "archer.brand": (r) => ({ ดาเมจ: archer.brandPercent(r) }),
  "archer.rain": (r) => ({ ดาเมจ: 3 * archer.rainPercent(r) }),
  "archer.burst": (r) => ({ เวลา: archer.burstDurationMs(r) / 1000 }),
  "archer.seed": (r) => ({ ดาเมจ: archer.seedPercent(r) }),
  "archer.thorns": (r) => ({ ดาเมจ: archer.thornPercent(r, false), ต่อเมล็ด: archer.thornPercent(r, true) }),
  "archer.roots": (r) => ({ โล่: archer.rootShieldPct(r) }),
  "assassin.step": (r) => ({ ความเร็ว: knife.stepPercent(r) }),
  "cleric.lance": (r) => ({ ดาเมจ: solarPercent(r) }),
  "cleric.verdict": (r) => ({ ดาเมจ: verdictPercent(r), ระเบิดตรา: verdictPercent(r) + VERDICT_PATH.combo }),
  "cleric.sun": (r) => ({ ดาเมจ: 85 + 15 * r }),
  "cleric.stream": (r) => ({ ดาเมจ: between(r, 100, 175), ฮีล: between(r, 20, 45) }),
  "cleric.blessing": (r) => ({ ฮีล: between(r, 120, 250) }),
  "cleric.tide": (r) => ({ ฮีล: between(r, 35, 65, 5), ดาเมจ: 25 + 5 * r }),
  "cleric.rupture": (r) => ({ ดาเมจ: between(r, 115, 195) }),
  "cleric.shield": (r) => ({ โล่: between(r, 100, 220) }),
  "soul.grasp": (r) => ({ ดาเมจ: soulPower.grasp!(r) }),
  "soul.keeper": (r) => ({ "ดาเมจ × เวลา": soulPower.keeper!(r) * soul(r, 20, 35), "HP ทหาร": soul(r, 60, 100) }),
  "soul.ward": (r) => ({ โล่: 6 + 2 * r, โล่แตก: soulPower.break!(r) }),
  "soul.crescent": (r) => ({ ดาเมจ: soulPower.crescent!(r) }),
  "soul.hook": (r) => ({ ดาเมจ: soulPower.hook!(r) }),
  "soul.edge": (r) => ({ "ฟันที่ 3 × เวลา": (30 + 10 * r) * (7 + r) }),
  "soul.seeker": (r) => ({ ดาเมจ: 3 * soulPower.seeker!(r) }),
  "soul.rend": (r) => ({ ดาเมจ: 3 * soulPower.rend!(r) }),
  "soul.recall": (r) => ({ ดาเมจ: soulPower.recall!(r) + soulPower.back!(r) }),
  "cleric.temple": (r) => ({ ลดดาเมจ: between(r, 10, 20, 5), ดาเมจ: 125 + 25 * r }),
};

/** ค่าที่ได้ต่อการกดหนึ่งครั้ง (หน่วยของสกิลนั้นเอง เทียบข้ามสกิลไม่ได้) */
export function skillViews(id: string, rank: number): Views {
  const special = SPECIAL[id];
  if (special) return special(rank);
  if (id.startsWith("novice.")) return { ผล: noviceSkillEffect(id, rank) };
  if (WARRIOR_SKILL_TUNING[id]) return { ดาเมจ: pct(id, rank) };
  const spell = id.startsWith("mage541.") ? trialMageAttack(id, rank) : undefined;
  if (spell) return { ดาเมจ: spell.move.beats.reduce((n, b) => n + b.damage, 0) };
  const cut = knife.KNIFE_MOVES.get(id);
  if (cut) return { ดาเมจ: cut.percent(rank) };
  throw new Error(`ยังไม่มีค่าของ ${id}: เติมใน mana-value.ts`);
}

/** แรงขึ้นกี่เท่าจากระดับ a ถึง b (มุมที่ขึ้นน้อยที่สุด) */
export function growth(id: string, a: number, b: number): number {
  const from = skillViews(id, a), to = skillViews(id, b);
  return Math.min(...Object.keys(from).map((k) => to[k]! / from[k]!));
}

/** สกิลที่ใช้มานาของทุกอาชีพ */
export const manaSkills = (): { job: NoviceClass; id: string; name: string; max: number; base: number }[] =>
  SKILL_CLASSES.flatMap((job) => [...CLASS_SKILLS[job].book.values()].filter((s) => s.inGame && s.mpCost > 0)
    .map((s) => ({ job, id: s.id, name: s.name, max: s.maxRank, base: s.mpCost })));

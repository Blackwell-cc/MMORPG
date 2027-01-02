import { SOUL_SKILLS } from "./soul-skills.ts";
// (G5.128 แชมป์ 30 ธ.ค. 2026 เจ้าของสั่ง) ตารางกลางของสกิลทุกอาชีพ: อาชีพ → สมุดสกิล คูลดาวน์ คำอธิบาย
// แถบลัด AUTO ชื่อสกิล มานา และคูลดาวน์ อ่านจากที่นี่ที่เดียว แทนการไล่สมุดทีละอาชีพในแต่ละไฟล์
// เดิมเพิ่มอาชีพใหม่แล้วลืมบางไฟล์ สกิลจึงไม่ลงแถบและ AUTO ไม่ใช้ (Assassin 29 ธ.ค. · Cleric 30 ธ.ค.)
//
// เพิ่มอาชีพใหม่: เติม NoviceClass กับ FIRST_CLASSES ใน novice.ts แล้วเติม 1 แถวใน CLASS_SKILLS (ไม่เติม = typecheck ไม่ผ่าน)
// แล้วทำตาม docs/new-class-checklist.md · เทสต์กันลืม: packages/client/test/class-skills-guard.test.ts
// ตัวเลขทุกตัวเป็นของตารางอาชีพนั้น ไฟล์นี้ไม่ตั้งค่าเอง

import { ARCHER_BRAND, ARCHER_PIERCE, ARCHER_RAIN, ARCHER_SKILL_BOOK, ARCHER_TEMPEST, ARCHER_THORNS, ARCHER_VOLLEY, BRAND, BURST, FIRE_BURST, PIERCE, RAIN, ROOT_GUARD, ROOTS, TEMPEST, THORNS, VOLLEY, WING, WING_TIME } from "./archer.ts";
import { ASSASSIN_SKILL_BOOK, KNIFE_MOVES } from "./assassin.ts";
import { book as CLERIC_SKILL_BOOK, byId as CLERIC_SKILLS, cooldownMs as clericCooldownMs, firstSlot, keyOf, spellId, supports } from "./cleric-plan.ts";
import { SKILL_BY_ID, type SkillDef } from "./growth.ts";
import { mageBonus, trialMageAttack } from "./mage-541.ts";
import { MAGE_SKILL_BOOK } from "./mage-skills.ts";
import { NOVICE_SKILL_BOOK } from "./novice-skills.ts";
import type { NoviceClass } from "./novice.ts";
import { WARRIOR_SKILLS } from "./warrior.ts";

export type SkillRanks = Readonly<Record<string, number>>;

export interface ClassSkills {
  book: ReadonlyMap<string, SkillDef>;
  /** คูลดาวน์ของท่ากดใช้ (มิลลิวินาที) ก่อนบัฟและออปชันของเซิร์ฟเวอร์ · 0 = ยิงซ้ำได้เมื่อจบท่า */
  cooldownMs(id: string, ranks: SkillRanks): number;
  /** คำอธิบายสั้น · ไม่มี = หน้าต่างสกิลของอาชีพนั้นเขียนเอง */
  detail?(id: string): string;
}

const ARCHER_COOLDOWN: Readonly<Record<string, number>> = {
  [VOLLEY.id]: ARCHER_VOLLEY.cooldownMs, [PIERCE.id]: ARCHER_PIERCE.cooldownMs, [TEMPEST.id]: ARCHER_TEMPEST.cooldownMs,
  [BRAND.id]: ARCHER_BRAND.cooldownMs, [RAIN.id]: ARCHER_RAIN.cooldownMs, [THORNS.id]: ARCHER_THORNS.cooldownMs,
  [WING.id]: WING_TIME.cooldownMs, [BURST.id]: FIRE_BURST.cooldownMs, [ROOTS.id]: ROOT_GUARD.cooldownMs,
};

/** ทุกอาชีพ · อาชีพที่ขาดในตารางนี้ทำให้ typecheck ไม่ผ่าน */
export const CLASS_SKILLS: Readonly<Record<NoviceClass, ClassSkills>> = {
  novice: {
    book: NOVICE_SKILL_BOOK,
    cooldownMs: (id) => NOVICE_SKILL_BOOK.get(id)?.cooldownMs ?? 0,
    detail: (id) => NOVICE_SKILL_BOOK.get(id)?.detail ?? "",
  },
  warrior: { book: SKILL_BY_ID, cooldownMs: (id) => WARRIOR_SKILLS[id]?.cooldownMs ?? 0 },
  mage: {
    book: MAGE_SKILL_BOOK,
    cooldownMs: (id, ranks) => Math.round((trialMageAttack(id, ranks[id])?.move.cooldownMs ?? 0) * (1 - mageBonus("mage541.cooldown", ranks["mage541.cooldown"] ?? 0) / 100)),
    detail: (id) => MAGE_SKILL_BOOK.get(id)?.detail ?? "",
  },
  archer: { book: ARCHER_SKILL_BOOK, cooldownMs: (id) => ARCHER_COOLDOWN[id] ?? 0 },
  assassin: { book: ASSASSIN_SKILL_BOOK, cooldownMs: (id) => KNIFE_MOVES.get(id)?.cooldownMs ?? 0 },
  "soul-binder": { book: SOUL_SKILLS, cooldownMs:id=>SOUL_SKILLS.get(id)?.cd ?? 0, detail:id=>SOUL_SKILLS.get(id)?.effect ?? "" },
  cleric: {
    book: CLERIC_SKILL_BOOK,
    cooldownMs: (id, ranks) => (CLERIC_SKILL_BOOK.has(id) ? clericCooldownMs(keyOf(id), ranks["cleric.bell"] ?? 0) : 0),
    detail: (id) => CLERIC_SKILLS[keyOf(id)]?.effect ?? "",
  },
};

export const SKILL_CLASSES = Object.keys(CLASS_SKILLS) as readonly NoviceClass[];

const CLASS_OF: ReadonlyMap<string, NoviceClass> = new Map(SKILL_CLASSES.flatMap((c) => [...CLASS_SKILLS[c].book.keys()].map((id) => [id, c] as const)));

/** สกิลนี้เป็นของอาชีพไหน · ไม่รู้จัก = undefined */
export function classOfSkill(id: string | undefined): NoviceClass | undefined {
  return id === undefined ? undefined : CLASS_OF.get(id);
}

/** สกิลนี้ในสมุดของอาชีพเจ้าของ (ทุกอาชีพ รวมสกิลติดตัว) */
export function skillOf(id: string | undefined): SkillDef | undefined {
  const owner = classOfSkill(id);
  return owner && CLASS_SKILLS[owner].book.get(id!);
}

export function skillCooldownMs(id: string, ranks: SkillRanks = {}): number {
  const owner = classOfSkill(id);
  return owner ? CLASS_SKILLS[owner].cooldownMs(id, ranks) : 0;
}

/** คำอธิบายสั้นของสกิล · "" = อยู่ในหน้าต่างสกิลของอาชีพนั้น */
export function skillDetail(id: string): string {
  const owner = classOfSkill(id);
  return (owner && CLASS_SKILLS[owner].detail?.(id)) || "";
}

/** ท่ากดใช้ของอาชีพ (โจมตี ฮีล บัฟ) ตามลำดับที่ควรลงแถบ · ไม่นับสกิลติดตัวและท่าที่ยังไม่มีในเกม */
export function castableSkills(job: NoviceClass): readonly SkillDef[] {
  const { book } = CLASS_SKILLS[job];
  const list = [...book.values()].filter((s) => s.inGame && s.kind !== "passive");
  if (job !== "cleric") return list;
  // Cleric เรียงตามลำดับช่องที่ตารางของอาชีพตั้งไว้ (firstSlot)
  const order = firstSlot.map(spellId);
  return list.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
}

/** ท่าช่วยเหลือที่ไม่ได้เล็งมอน (ฮีล โล่ วิหารอารักษ์): เซิร์ฟเวอร์รับโดยไม่มีเป้า AUTO ไม่ใช้เป็นท่าตีมอน */
export const SUPPORT_SKILLS: ReadonlySet<string> = new Set(["novice.breath", ...supports.map(spellId)]);
/** ในนั้น ท่าที่ฟื้นเลือด: AUTO ใช้เมื่อเลือดลดเท่านั้น */
export const HEAL_SKILLS: ReadonlySet<string> = new Set(["novice.breath", spellId("blessing"), spellId("tide")]);

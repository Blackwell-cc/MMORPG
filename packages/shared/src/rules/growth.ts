// กติการะบบเติบโต: แต้มสเตตัส แต้มสกิล ตรวจคำขอลงแต้ม เลเวลอาชีพ · เจ้าของไฟล์: ลูกทีม ข (เพิ่ม 14 ธ.ค. 2026)
// ตัวเลขทั้งหมดอยู่ใน data/growth.ts (ค่าชั่วคราว รอเจ้าของ) · เซิร์ฟเวอร์ตัดสินด้วยฟังก์ชันเหล่านี้ เครื่องผู้เล่นใช้แสดงตัวอย่างก่อนยืนยัน
//
// แต้มคงเหลือไม่บันทึก: คิดจาก "แต้มที่ได้ทั้งหมดตามเลเวล − แต้มที่ลงไปแล้ว" ทุกครั้ง
// - ขึ้นเลเวลแล้วได้แต้มเอง ไม่ต้องมีรายการ "ให้แต้ม" ที่อาจบันทึกซ้ำ
// - ผู้เล่นเดิม (ก่อนไฟล์บันทึกรุ่น 5) ได้แต้มตามเลเวลที่มีอยู่ทันที
// - เจ้าของเปลี่ยนตัวเลขในตารางแล้วมีผลกับทุกคนทันที (ถ้าลดลงจนต่ำกว่าที่ลงไปแล้ว แต้มคงเหลือเป็น 0 ไม่ติดลบ ค่าที่ลงไว้ยังอยู่)

import { GROWTH, SKILL_BY_ID, SKILLS, STAT_IDS, type SkillDef } from "../data/growth.ts";
import { GROWTH_RESET, GROWTH_RESET_SCOPES, type GrowthResetRules, type GrowthResetScope } from "../data/growth-reset.ts";
import type { GrowthSnapshot, ResetGrowthFailReason } from "../protocol.ts";
import type { GrowthRecord, StatBlock, StatId } from "../services.ts";

/** จำนวนเต็มตั้งแต่ 0 (ค่าผิดรูป NaN ไม่ใช่ตัวเลข = 0) */
const whole = (n: unknown) => (typeof n === "number" && Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0);
/** เลเวลตั้งแต่ 1 (ค่าผิดรูป = 1) */
const lvl = (n: unknown) => Math.max(1, whole(n));

/** สเตตัสว่าง (ทุกค่า 0) */
export function zeroStats(): StatBlock {
  return { str: 0, agi: 0, vit: 0, int: 0, dex: 0, luk: 0 };
}

/** ตัวละครใหม่: ยังไม่ลงแต้มอะไร */
export function freshGrowth(): GrowthRecord {
  return { statsAdded: zeroStats(), skillsLearned: {} };
}

export function isStatId(value: unknown): value is StatId {
  return typeof value === "string" && (STAT_IDS as readonly string[]).includes(value);
}

/** แต้มสเตตัสที่ได้ทั้งหมดเมื่อถึงเลเวลนี้ (รวมแต้มตอนเลเวล 1) */
export function statPointsEarned(level: number): number {
  return GROWTH.statPoints.start + GROWTH.statPoints.perLevel * (lvl(level) - 1);
}

export function sumStats(block: StatBlock): number {
  let total = 0;
  for (const id of STAT_IDS) total += whole(block[id]);
  return total;
}

/** แต้มสเตตัสที่ยังลงได้ (ไม่ติดลบ) */
export function statPointsLeft(level: number, statsAdded: StatBlock): number {
  return Math.max(0, statPointsEarned(level) - sumStats(statsAdded));
}

/** ค่าสเตตัสจริง = ค่าเริ่มต้นในตาราง + ที่ลง */
export function effectiveStats(statsAdded: StatBlock): StatBlock {
  const out = zeroStats();
  for (const id of STAT_IDS) out[id] = GROWTH.stats.base[id] + whole(statsAdded[id]);
  return out;
}

/** แต้มสกิลที่ได้ทั้งหมดเมื่อถึง Job Lv นี้ */
export function skillPointsEarned(jobLevel: number): number {
  return GROWTH.skillPoints.start + GROWTH.skillPoints.perJobLevel * (Math.min(lvl(jobLevel), GROWTH.job.maxLevel) - 1);
}

export function sumLearned(learned: Readonly<Record<string, number>>): number {
  let total = 0;
  for (const n of Object.values(learned)) total += whole(n);
  return total;
}

/** แต้มสกิลที่ยังลงได้ (ไม่ติดลบ) */
export function skillPointsLeft(jobLevel: number, learned: Readonly<Record<string, number>>): number {
  return Math.max(0, skillPointsEarned(jobLevel) - sumLearned(learned));
}

/** ระดับจริงของทุกสกิลในตาราง = ระดับเริ่มต้น + ที่ลง (ไม่เกินระดับสูงสุด) · skills ใส่ตารางอื่นได้ (ทดสอบ) */
export function skillRankOf(learned: Readonly<Record<string, number>>, skill: SkillDef): number {
  return Math.min(skill.maxRank, skill.startRank + whole(learned[skill.id]));
}

export function skillRanksOf(learned: Readonly<Record<string, number>>, skills: Iterable<SkillDef> = SKILLS): Record<string, number> {
  const out: Record<string, number> = {};
  for (const s of skills) out[s.id] = skillRankOf(learned, s);
  return out;
}

// ---------- ลงแต้มสเตตัส ----------

export type AllocateDecision =
  | { ok: true; statsAdded: StatBlock; added: Partial<StatBlock>; spent: number }
  | { ok: false; reason: "bad-request" | "unknown-stat" | "nothing-to-add" | "not-enough-points" | "over-cap"; stat?: StatId };

/**
 * ตรวจและคิดผลคำขอลงแต้มสเตตัส (ยังไม่บันทึก) · add = แต้มที่จะเพิ่มในแต่ละค่า (ค่าที่ไม่ใส่ = 0)
 * ผิดรูป (ไม่ใช่วัตถุ จำนวนไม่ใช่จำนวนเต็มตั้งแต่ 0) = bad-request · รหัสที่ไม่รู้จัก = unknown-stat
 * รวมแล้วเป็น 0 = nothing-to-add · เกินแต้มที่มี = not-enough-points · ค่าใดเกินเพดาน = over-cap (บอก stat)
 */
export function decideAllocate(level: number, statsAdded: StatBlock, add: unknown): AllocateDecision {
  if (typeof add !== "object" || add === null || Array.isArray(add)) return { ok: false, reason: "bad-request" };
  const entries = Object.entries(add as Record<string, unknown>);
  const clean: Partial<StatBlock> = {};
  let spent = 0;
  for (const [key, value] of entries) {
    if (!isStatId(key)) return { ok: false, reason: "unknown-stat" };
    if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0) return { ok: false, reason: "bad-request", stat: key };
    if (value === 0) continue;
    clean[key] = value;
    spent += value;
  }
  if (spent === 0) return { ok: false, reason: "nothing-to-add" };
  if (spent > statPointsLeft(level, statsAdded)) return { ok: false, reason: "not-enough-points" };
  const next: StatBlock = { ...statsAdded };
  for (const id of STAT_IDS) {
    const plus = clean[id] ?? 0;
    if (plus === 0) continue;
    next[id] = whole(statsAdded[id]) + plus;
    if (GROWTH.stats.base[id] + next[id] > GROWTH.stats.max) return { ok: false, reason: "over-cap", stat: id };
  }
  return { ok: true, statsAdded: next, added: clean, spent };
}

// ---------- ลงแต้มสกิล ----------

export type LearnDecision =
  | { ok: true; skillsLearned: Record<string, number>; ranks: Record<string, number>; spent: number }
  | {
      ok: false;
      reason: "bad-request" | "unknown-skill" | "skill-not-ready" | "rank-down" | "nothing-to-learn" | "over-cap" | "needs-prerequisite" | "not-enough-points";
      skillId?: string;
    };

/**
 * ตรวจและคิดผลคำขอลงแต้มสกิล (ยังไม่บันทึก) · ranks = **ระดับที่ต้องการหลังยืนยัน** ของแต่ละสกิล (ไม่ใช่จำนวนที่เพิ่ม)
 * ส่งซ้ำด้วยระดับเดิมจึงไม่เกินที่ตั้งใจ แม้ requestId จะต่างกัน · เท่าระดับปัจจุบัน = ข้าม
 * ตรวจเงื่อนไขสกิลก่อนหน้าจากผลหลังลงทั้งชุด จึงลงสกิลก่อนหน้าและสกิลถัดไปในคำขอเดียวได้
 * skills = ตารางสกิล (ค่าเริ่มต้นตารางจริง · ทดสอบใส่ตารางอื่นได้)
 */
export function decideLearn(
  jobLevel: number,
  learned: Readonly<Record<string, number>>,
  ranks: unknown,
  skills: ReadonlyMap<string, SkillDef> = SKILL_BY_ID,
): LearnDecision {
  if (typeof ranks !== "object" || ranks === null || Array.isArray(ranks)) return { ok: false, reason: "bad-request" };
  const current = skillRanksOf(learned, skills.values());
  const next: Record<string, number> = {};
  for (const [k, v] of Object.entries(learned)) if (whole(v) > 0) next[k] = whole(v);
  const changed: Record<string, number> = {};
  let spent = 0;
  for (const [skillId, target] of Object.entries(ranks as Record<string, unknown>)) {
    const def = skills.get(skillId);
    if (!def) return { ok: false, reason: "unknown-skill", skillId };
    if (typeof target !== "number" || !Number.isSafeInteger(target) || target < 0) return { ok: false, reason: "bad-request", skillId };
    const now = current[skillId]!;
    if (target === now) continue;
    if (target < now) return { ok: false, reason: "rank-down", skillId };
    if (!def.inGame) return { ok: false, reason: "skill-not-ready", skillId };
    if (target > def.maxRank) return { ok: false, reason: "over-cap", skillId };
    spent += target - now;
    next[skillId] = target - def.startRank;
    changed[skillId] = target;
  }
  if (spent === 0) return { ok: false, reason: "nothing-to-learn" };
  if (spent > skillPointsLeft(jobLevel, learned)) return { ok: false, reason: "not-enough-points" };
  const after = skillRanksOf(next, skills.values());
  for (const skillId of Object.keys(changed)) {
    const need = skills.get(skillId)!.needs;
    if (need && (after[need.skillId] ?? 0) < need.rank) return { ok: false, reason: "needs-prerequisite", skillId };
  }
  return { ok: true, skillsLearned: next, ranks: changed, spent };
}

// ---------- รีเซ็ตแต้ม (G4.8 แชมป์ 17 ธ.ค. · กติกาใน data/growth-reset.ts ปิดไว้จนเจ้าของรับ) ----------

export type ResetCost = { kind: "free" } | { kind: "ticket"; itemTypeId: string };

export type ResetDecision =
  | {
      ok: true;
      scope: GrowthResetScope;
      cost: ResetCost;
      /** ค่าที่ต้องบันทึกหลังรีเซ็ต */
      record: GrowthRecord;
      /** แต้มที่คืน */
      refunded: { stats: number; skills: number };
    }
  | { ok: false; reason: ResetGrowthFailReason };

export function isResetScope(value: unknown): value is GrowthResetScope {
  return typeof value === "string" && (GROWTH_RESET_SCOPES as readonly string[]).includes(value);
}

/**
 * ตรวจและคิดผลคำขอรีเซ็ต (ยังไม่บันทึก) · เซิร์ฟเวอร์เรียกในรายการเดียวกับการเขียน
 * level = เลเวลตัวละครบนเซิร์ฟเวอร์ · ticketsOwned = จำนวนตั๋ว (rules.ticketItemId) ในกระเป๋าตอนนี้
 * ลำดับ: ปิดอยู่ → คำขอผิดรูป → ขอบเขตไม่เปิด → ไม่มีอะไรคืน → ฟรี (ต่ำกว่า freeBelowLevel) → ใช้ตั๋ว → กติกายังไม่ครบ
 * คืนเฉพาะที่ผู้เล่นลงเอง: สเตตัสที่ลง = 0 · สกิลที่ลง = ว่าง (ระดับเริ่มต้นฟรียังอยู่)
 */
export function decideReset(input: {
  level: number;
  record: GrowthRecord;
  scope: unknown;
  ticketsOwned: number;
  rules?: GrowthResetRules;
}): ResetDecision {
  const rules = input.rules ?? GROWTH_RESET;
  if (!rules.enabled) return { ok: false, reason: "disabled" };
  const scope = input.scope;
  if (!isResetScope(scope)) return { ok: false, reason: "bad-request" };
  if (!rules.scopes.includes(scope)) return { ok: false, reason: "scope-not-allowed" };
  const stats = scope === "skills" ? 0 : sumStats(input.record.statsAdded);
  const skills = scope === "stats" ? 0 : sumLearned(input.record.skillsLearned);
  if (stats + skills === 0) return { ok: false, reason: "nothing-to-reset" };
  let cost: ResetCost;
  if (rules.freeBelowLevel !== null && lvl(input.level) < rules.freeBelowLevel) cost = { kind: "free" };
  else if (rules.ticketItemId === null) return { ok: false, reason: "rules-pending" };
  else if (whole(input.ticketsOwned) < 1) return { ok: false, reason: "needs-ticket" };
  else cost = { kind: "ticket", itemTypeId: rules.ticketItemId };
  const record: GrowthRecord = {
    statsAdded: scope === "skills" ? { ...input.record.statsAdded } : zeroStats(),
    skillsLearned: scope === "stats" ? { ...input.record.skillsLearned } : {},
  };
  return { ok: true, scope, cost, record, refunded: { stats, skills } };
}

// ---------- เลเวลอาชีพ (ทีม ก ใช้ในขั้น 2) ----------

/** Job EXP ที่ต้องใช้ขึ้น Job Lv ถัดไป · ถึงเลเวลอาชีพสูงสุดแล้ว = 0 */
export function jobExpToNext(jobLevel: number): number {
  if (lvl(jobLevel) >= GROWTH.job.maxLevel) return 0;
  return GROWTH.job.expToNext[lvl(jobLevel) - 1] ?? 0;
}

export interface JobLevelResult {
  jobLevel: number;
  jobExp: number;
  jobExpToNext: number;
  leveledUp: boolean;
  levelsGained: number;
}

/** บวก Job EXP แล้วขึ้น Job Lv เมื่อครบ (กติกาเดียวกับ applyExpGain) · ถึงสูงสุดแล้ว Job EXP เป็น 0 */
export function applyJobExpGain(jobLevel: number, jobExp: number, gained: number): JobLevelResult {
  let lv = lvl(jobLevel);
  let xp = whole(jobExp) + whole(gained);
  const start = lv;
  while (lv < GROWTH.job.maxLevel) {
    const need = jobExpToNext(lv);
    if (need <= 0 || xp < need) break;
    xp -= need;
    lv += 1;
  }
  if (lv >= GROWTH.job.maxLevel) {
    lv = GROWTH.job.maxLevel;
    xp = 0;
  }
  return { jobLevel: lv, jobExp: xp, jobExpToNext: jobExpToNext(lv), leveledUp: lv > start, levelsGained: lv - start };
}

/** Job EXP จากการล่า = EXP ตัวละครที่ได้ × อัตราในตาราง (ปัดลง) · ทีม ก ใช้ในขั้น 2 */
export function jobExpFromBaseExp(baseExp: number): number {
  return Math.floor(whole(baseExp) * GROWTH.job.expPerBaseExp);
}

// ---------- ข้อมูลที่ส่งให้เจ้าของตัวละคร ----------

export interface GrowthInput {
  /** เลเวลตัวละคร (ใช้คิดแต้มสเตตัส) */
  level: number;
  jobId: string;
  jobLevel: number;
  jobExp: number;
  mp: number;
  maxMp: number;
  record: GrowthRecord;
}

/** สร้าง S2C.growth จากค่าบนเซิร์ฟเวอร์ (ทุกห้องและโหมดจำลองใช้ตัวเดียวกัน) */
export function growthSnapshot(g: GrowthInput): GrowthSnapshot {
  return {
    jobId: g.jobId,
    jobLevel: lvl(g.jobLevel),
    jobMaxLevel: GROWTH.job.maxLevel,
    jobExp: whole(g.jobExp),
    jobExpToNext: jobExpToNext(g.jobLevel),
    mp: whole(g.mp),
    maxMp: whole(g.maxMp),
    stats: effectiveStats(g.record.statsAdded),
    statsAdded: { ...g.record.statsAdded },
    statPoints: statPointsLeft(g.level, g.record.statsAdded),
    skillRanks: skillRanksOf(g.record.skillsLearned),
    skillPoints: skillPointsLeft(g.jobLevel, g.record.skillsLearned),
  };
}

// ---------- มานาและผลของสเตตัส (ยังไม่มีสูตร) ----------

/** มานาสูงสุด · ตอนนี้ค่าคงที่จากตาราง ยังไม่คิดจากเลเวลหรือสเตตัส (รอสูตรจากเจ้าของ) */
export function playerMaxMp(_level: number, _stats: StatBlock): number {
  return GROWTH.mp.max;
}

/** ค่าการต่อสู้ที่สเตตัสจะไปเปลี่ยนในอนาคต */
export interface CombatNumbers {
  maxHp: number;
  attackMultiplier: number;
}

/**
 * **ยังไม่ทำอะไร: คืนค่าเดิมทุกตัว** สเตตัสยังไม่มีผลกับดาเมจและ HP จนกว่าเจ้าของจะให้สูตร
 * จุดเดียวที่ต้องแก้เมื่อได้สูตร (เช่นเดโม Codex STR → ATK ×2 · VIT → HP ×10 ซึ่งเป็นตัวอย่าง ไม่ได้ใช้)
 */
export function applyStatFormulasPending(current: CombatNumbers, _stats: StatBlock): CombatNumbers {
  return { ...current };
}

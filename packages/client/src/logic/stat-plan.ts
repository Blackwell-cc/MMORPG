// หน้าต่างสเตตัส (G4.4 · แชมป์ 15 ธ.ค. 2026): แต้มที่ผู้เล่นจัดไว้ในเครื่องก่อนกดยืนยัน
// ค่าจริงมาจาก S2C.growth เท่านั้น · ที่นี่คิดแค่ "ที่จัดไว้" (ยังไม่ส่ง) และตรวจก่อนส่งด้วยกติกาเดียวกับเซิร์ฟเวอร์
// แบบ Codex previews/inventory/app.mjs: + ลงได้เมื่อยังมีแต้มเหลือ · − ได้เฉพาะแต้มที่เพิ่งจัด (ไม่ลดของที่ยืนยันแล้ว)
// คืนแต้ม = ล้างที่จัดไว้ (การคืนแต้มที่ยืนยันแล้วคือตั๋วรีเซ็ต G4.8 ทำภายหลัง)

import { GROWTH, STAT_IDS } from "@upclass/shared/data/growth.ts";
import type { StatId } from "@upclass/shared";
import { SIGHT } from "@upclass/shared/data/archer.ts";
import { NOVICE } from "@upclass/shared/data/novice.ts";
import { noviceStatCost, novicePlanCost } from "@upclass/shared/rules/novice.ts";

const SIGHT_ID = SIGHT.id;

export type StatPlan = Record<StatId, number>;

/** ข้อมูลจาก S2C.growth ที่หน้าต่างสเตตัสใช้ */
export interface StatSource {
  stats: Record<StatId, number>;
  statPoints: number;
  /**
   * (G4.29) แต้มที่ลงไว้แล้ว (S2C.growth.statsAdded) เฉพาะตัวละครทาง Novice (combat.profile = "novice")
   * มี = ค่ายิ่งสูงยิ่งใช้แต้มมาก (noviceStatCost ของ 5 + แต้มที่ลงเอง) · ไม่มี = ตัวละครแบบเดิม 1 แต้มต่อ +1 เหมือนเดิม
   */
  added?: Readonly<Record<StatId, number>>;
}

export function emptyPlan(): StatPlan {
  return { str: 0, agi: 0, vit: 0, int: 0, dex: 0, luk: 0 };
}

export function planTotal(plan: StatPlan): number {
  let n = 0;
  for (const id of STAT_IDS) n += plan[id];
  return n;
}

/**
 * ค่าที่ใช้ตรวจเพดานลงแต้ม: ค่าที่เซิร์ฟเวอร์แสดง (S2C.growth.stats) หักส่วนที่ไม่ใช่แต้มที่ลง
 * DEX จากเนตรเวหา (sight) · (G7.108) สเตตัสจากของที่สวมของทาง Novice (worn) เพราะ allocateNovice นับเพดานเฉพาะพื้นฐาน อาชีพ และแต้มที่ลง
 */
/**
 * (G5.78) DEX จากเนตรเวหาที่รวมในสเตตัสที่เซิร์ฟเวอร์ส่งมา: ค่าที่เซิร์ฟเวอร์บอก (sightDex) ถ้ามี ไม่มี = ระดับสกิล (Archer ทางเดิม)
 * หน้าตัวละครและหน้าสกิลใช้ค่านี้ค่าเดียว จึงหักออกครั้งเดียวเท่าที่เซิร์ฟเวอร์บวก
 */
export function sightDexOf(g: { sightDex?: number; skillRanks?: Readonly<Record<string, number>> } | undefined): number {
  return g?.sightDex ?? g?.skillRanks?.[SIGHT_ID] ?? 0;
}

export function capStats(shown: Record<StatId, number>, sight = 0, worn?: Partial<Record<StatId, number>>): Record<StatId, number> {
  const out = { ...shown };
  out.dex -= sight;
  if (worn) for (const id of STAT_IDS) out[id] -= worn[id] ?? 0;
  return out;
}

// (G4.29 · แชมป์ ทีม G 23 ธ.ค. 2026 · เจ้าของอนุมัติ coord/balance-proposal-v2.md ข้อ 4) ค่ายิ่งสูง ยิ่งใช้แต้มมาก
// ค่า 5–19 ใช้ 1 แต้มต่อ +1 · 20–29 ใช้ 2 · 30–39 ใช้ 3 ... นับจาก 5 + แต้มที่ลงเอง ไม่นับโบนัสอาชีพ อุปกรณ์ และ DEX จากสกิล
// ทุกฟังก์ชันด้านล่างนับ "แต้มที่ใช้" ไม่ใช่ "จำนวนครั้งที่กด +" · เซิร์ฟเวอร์ (allocateNovice) เป็นผู้คิดแต้มจริง

/** เพดานของค่า: ทาง Novice ใช้ NOVICE.statCap ตัวเดียวกับเซิร์ฟเวอร์ · แบบเดิมใช้ GROWTH */
function capOf(src: StatSource): number {
  return src.added ? NOVICE.statCap : GROWTH.stats.max;
}

/** แต้มที่ +1 ครั้งถัดไปของค่านี้ใช้ (นับที่จัดไว้แล้วในค่านี้ด้วย) */
export function stepCost(src: StatSource | undefined, plan: StatPlan, id: StatId): number {
  return src?.added ? noviceStatCost(NOVICE.base[id] + src.added[id] + plan[id]) : 1;
}

/** แต้มทั้งหมดที่แผนนี้จะใช้ */
export function planCost(src: StatSource | undefined, plan: StatPlan): number {
  return src?.added ? novicePlanCost(plan, src.added) : planTotal(plan);
}

/** แต้มที่เหลือหลังหักที่จัดไว้ (ไม่ติดลบ) */
export function planLeft(src: StatSource | undefined, plan: StatPlan): number {
  return Math.max(0, (src?.statPoints ?? 0) - planCost(src, plan));
}

/** +1 ครั้งถัดไป: ใช้กี่แต้ม · ขาดอีกกี่แต้ม (0 = พอ) · ถึงเพดานแล้วหรือยัง */
export interface NextStep {
  cost: number;
  missing: number;
  atCap: boolean;
  cap: number;
  /** (G4.29) ทาง Novice: ค่าที่ใช้คิดแต้ม = 5 + แต้มที่ลงเอง + ที่จัดไว้ (ไม่นับโบนัสอาชีพ อุปกรณ์ และ DEX จากสกิล) */
  counted?: number;
}
export function nextStep(src: StatSource | undefined, plan: StatPlan, id: StatId): NextStep | undefined {
  if (!src) return undefined;
  const cost = stepCost(src, plan, id), cap = capOf(src);
  const next: NextStep = { cost, missing: Math.max(0, cost - planLeft(src, plan)), atCap: src.stats[id] + plan[id] >= cap, cap };
  if (src.added) next.counted = NOVICE.base[id] + src.added[id] + plan[id];
  return next;
}

/** กด + ได้: แต้มที่เหลือพอสำหรับ +1 ครั้งถัดไป และค่าหลังจัดยังไม่ถึงเพดาน */
export function canAdd(src: StatSource | undefined, plan: StatPlan, id: StatId): boolean {
  const next = nextStep(src, plan, id);
  return !!next && !next.atCap && next.missing === 0;
}

/** กด − ได้: เฉพาะแต้มที่จัดไว้ในเครื่อง */
export function canRemove(plan: StatPlan, id: StatId): boolean {
  return plan[id] > 0;
}

export function addPoint(src: StatSource | undefined, plan: StatPlan, id: StatId): StatPlan {
  return canAdd(src, plan, id) ? { ...plan, [id]: plan[id] + 1 } : plan;
}

export function removePoint(plan: StatPlan, id: StatId): StatPlan {
  return canRemove(plan, id) ? { ...plan, [id]: plan[id] - 1 } : plan;
}

/** ข้อความ add ของ C2S.allocateStats: เฉพาะค่าที่จัดไว้มากกว่า 0 */
export function planToAdd(plan: StatPlan): Partial<Record<StatId, number>> {
  const add: Partial<Record<StatId, number>> = {};
  for (const id of STAT_IDS) if (plan[id] > 0) add[id] = plan[id];
  return add;
}

/**
 * ได้ข้อมูลใหม่จากเซิร์ฟเวอร์ (เช่น ยืนยันจากอีกหน้าต่าง หรือเจ้าของลดตาราง): ตัดที่จัดไว้ให้ไม่เกินแต้มที่เหลือและเพดาน
 * ตัดจากค่าท้ายตาราง (LUK → STR) ทีละ 1 จนแต้มที่แผนใช้พอดีกับที่เหลือ เพื่อให้ผลแน่นอน
 * (G4.29) +1 ท้ายสุดของค่าหนึ่งคือขั้นที่แพงที่สุดของค่านั้น ตัดทีละขั้นจึงเหลือแผนมากที่สุดเท่าที่แต้มพอ
 */
export function fitPlan(src: StatSource | undefined, plan: StatPlan): StatPlan {
  if (!src) return emptyPlan();
  const out = { ...plan };
  const cap = capOf(src);
  for (const id of STAT_IDS) out[id] = Math.max(0, Math.min(Math.floor(out[id]), cap - src.stats[id]));
  const budget = Math.max(0, src.statPoints);
  for (const id of [...STAT_IDS].reverse()) {
    while (out[id] > 0 && planCost(src, out) > budget) out[id]--;
  }
  return out;
}

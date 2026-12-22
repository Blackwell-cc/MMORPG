// หน้าต่างสเตตัส (G4.4 · แชมป์ 15 ธ.ค. 2026): แต้มที่ผู้เล่นจัดไว้ในเครื่องก่อนกดยืนยัน
// ค่าจริงมาจาก S2C.growth เท่านั้น · ที่นี่คิดแค่ "ที่จัดไว้" (ยังไม่ส่ง) และตรวจก่อนส่งด้วยกติกาเดียวกับเซิร์ฟเวอร์
// แบบ Codex previews/inventory/app.mjs: + ลงได้เมื่อยังมีแต้มเหลือ · − ได้เฉพาะแต้มที่เพิ่งจัด (ไม่ลดของที่ยืนยันแล้ว)
// คืนแต้ม = ล้างที่จัดไว้ (การคืนแต้มที่ยืนยันแล้วคือตั๋วรีเซ็ต G4.8 ทำภายหลัง)

import { GROWTH, STAT_IDS } from "@upclass/shared/data/growth.ts";
import type { StatId } from "@upclass/shared";
import { SIGHT } from "@upclass/shared/data/archer.ts";

const SIGHT_ID = SIGHT.id;

export type StatPlan = Record<StatId, number>;

/** ข้อมูลจาก S2C.growth ที่หน้าต่างสเตตัสใช้ */
export interface StatSource {
  stats: Record<StatId, number>;
  statPoints: number;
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

/** แต้มที่เหลือหลังหักที่จัดไว้ (ไม่ติดลบ) */
export function planLeft(src: StatSource | undefined, plan: StatPlan): number {
  return Math.max(0, (src?.statPoints ?? 0) - planTotal(plan));
}

/** กด + ได้: มีแต้มเหลือ และค่าหลังจัดยังไม่ถึงเพดาน */
export function canAdd(src: StatSource | undefined, plan: StatPlan, id: StatId): boolean {
  if (!src) return false;
  return planLeft(src, plan) > 0 && src.stats[id] + plan[id] < GROWTH.stats.max;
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
 * ตัดจากค่าท้ายตาราง (LUK → STR) เพื่อให้ผลแน่นอน
 */
export function fitPlan(src: StatSource | undefined, plan: StatPlan): StatPlan {
  if (!src) return emptyPlan();
  const out = { ...plan };
  for (const id of STAT_IDS) out[id] = Math.max(0, Math.min(out[id], GROWTH.stats.max - src.stats[id]));
  let over = planTotal(out) - Math.max(0, src.statPoints);
  for (const id of [...STAT_IDS].reverse()) {
    if (over <= 0) break;
    const cut = Math.min(out[id], over);
    out[id] -= cut;
    over -= cut;
  }
  return out;
}

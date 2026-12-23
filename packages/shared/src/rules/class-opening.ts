import type { StatBlock } from "../services.ts";
import { GROWTH } from "../data/growth.ts";
import { ARCHER_BASIC } from "../data/archer.ts";
import { MAGE_BASIC } from "../data/mage.ts";
import { WARRIOR_BASIC_COMBO } from "../data/warrior.ts";
import { playerAttackMultiplier } from "../data/progression.ts";
import type { CombatStatsView } from "../protocol.ts";

// G4.25. Class trials are already independent characters. Never write the
// starting points into statsAdded or infer a class from the item in hand.
export const OPENING = {
  warrior: { ...GROWTH.stats.base },
  mage: { str: 3, agi: 9, vit: 10, int: 19, dex: 14, luk: 5 },
  archer: { str: 6, agi: 15, vit: 8, int: 3, dex: 22, luk: 6 },
} as const satisfies Record<string, StatBlock>;
export type OpeningClass = keyof typeof OPENING;
export function dodgePct(agi: number) {
  return Math.min(15, Math.max(0, Math.round(agi * 3) / 10));
}

// No blanket multiplier on spells or skills. Only the two normal projectiles
// need compensating for their much longer cycles compared with the 3 swings.
export function basicPower(role: OpeningClass, moveId: string, original: number) {
  if (role === "mage" && moveId === MAGE_BASIC.moveId) return 93;
  if (role === "archer" && moveId === ARCHER_BASIC.moveId) return 55;
  return original;
}
/**
 * (21 ธ.ค. เจ้าของสั่งปรับสมดุล) ตัวคูณดาเมจสกิลของ Archer และ Mage ตามเลขในข้อมูลท่า · ปรับที่นี่ที่เดียว
 * ก่อนปรับ: ศรธรรมดา 17 ต่อ 0.64 วิ (27/วิ) เมจ 17 ต่อ 1.04 วิ (16/วิ) นักดาบ 84/วิ ส่วนสกิลธนูเท่าศรธรรมดา
 * และสกิลเมจขั้น I (13 ต่อครั้ง · 13 MP) แพ้ตีธรรมดา · ตีธรรมดาใช้ basicPower (55 / 93 ≈ 86 / 89 ต่อวินาที)
 * Archer: เปอร์เซ็นต์ในข้อมูลคิดจากศรธรรมดา 17 จึงคูณ 55/17 ให้ตามศรที่แรงขึ้น (ไม่เพิ่มอีก: MP แค่ 1 จึงยิงสกิลได้เกือบทุกครั้ง)
 * Mage: ร่ายหนึ่งครั้งใช้เวลา 1.05 วิ เท่ากับตีธรรมดาหนึ่งครั้ง (93) จึงต้องแรงกว่าราว 1.1 เท่าถึงคุ้ม MP (วงระเบิดและสถานะเสริมอีกชั้น)
 * (G4.26 เจ้าของอนุมัติ 23 ธ.ค.) Archer คูณเพิ่ม 20/17 ให้เวลาล่าใกล้ Warrior เมื่อมีมานาพอ · Mage เพิ่มที่พลังท่าขั้น I–III ใน mage-541.ts
 */
export const RANGED_SKILL_SCALE = { archer: (55 / 17) * (20 / 17), mage: 8 } as const;
export function rangedSkillScale(moveId: string): number {
  if (moveId.startsWith("archer.") && moveId !== ARCHER_BASIC.moveId) return RANGED_SKILL_SCALE.archer;
  if (moveId.startsWith("mage541.")) return RANGED_SKILL_SCALE.mage;
  return 1;
}
export function openingFactor(role: OpeningClass, level: number, c: Pick<CombatStatsView,"atk"|"matk">) {
  // MATK starts at 42 and grows by one per level. +2 MATK from INT
  // yields the same change in multiplier as +1 ATK from DEX or STR.
  return role === "mage" ? Math.max(.02, playerAttackMultiplier(level) + (c.matk - (42 + level - 1)) / 100)
    : Math.max(1,c.atk) / 50;
}
export function basicCycle(role: OpeningClass) {
  const moves = role === "mage" ? [MAGE_BASIC] : role === "archer" ? [ARCHER_BASIC] : WARRIOR_BASIC_COMBO;
  const period = moves.reduce((t,m)=>t+m.durationMs,0);
  return { moves, period, perSecond: moves.length * 1000 / period };
}
// Before splitting party credit. Never mint experience for zero-credit kills.
export function openingJobExp(exp: number) {
  return Math.floor((Math.max(0,Math.floor(exp))*55 + 50)/100);
}

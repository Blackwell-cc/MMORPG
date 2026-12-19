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

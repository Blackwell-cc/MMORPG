import type { SkillDef } from "./growth.ts";
import type { MoveDef } from "./moves.ts";

export const GUST = {
  id: "assassin.gust", codexId: "gust", name: "วายุสะบั้น", kind: "active",
  startRank: 0, maxRank: 10, needs: null, mpCost: 6, inGame: true,
} as const satisfies SkillDef;
export const ASSASSIN_SKILL_BOOK: ReadonlyMap<string, SkillDef> = new Map([[GUST.id, GUST]]);
export const GUST_TARGETS = 3;
export const gustPercent = (rank: number) => 115 + 5 * (rank - 1);
export const GUST_MOVE = {
  moveId: GUST.id, name: GUST.name, actor: "player", targeting: "cone",
  durationMs: 620, cooldownMs: 2000, telegraphed: false, spread: Math.PI * .8,
  beats: [170, 350].map(atMs => ({
    atMs, damage: 24, reach: 105, push: 0, hitStopMs: 0, lunge: 0,
  })),
} as const satisfies MoveDef;

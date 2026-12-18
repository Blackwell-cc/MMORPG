import type { MoveDef } from "./moves.ts";

// G5.31 • timings and dimensions from the approved Archer stage 6 trial.
export const ARCHER_RANGE = 500;
export const ARCHER_SPEED = 1380;
export const ARCHER_SCALE = .228 * 1.23;
export const SHAFT = 211 * ARCHER_SCALE;
export const ARCHER_BASIC = {
  moveId: "archer.basic", name: "ลูกศรแสงขาว", actor: "player",
  targeting: "lock", telegraphed: false,
  durationMs: 800, cooldownMs: 800,
  beats: [{ atMs: 444, damage: 17, reach: ARCHER_RANGE, push: 0, hitStopMs: 0, lunge: 0 }],
} as const satisfies MoveDef;

export function rangedTrial(p?: { mageTrial?: boolean; archerTrial?: boolean }) {
  return !!(p?.mageTrial || p?.archerTrial);
}

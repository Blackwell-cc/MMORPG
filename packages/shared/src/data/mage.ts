import type { MoveDef } from "./moves.ts";

// G5.8 · accepted normal cast (Mage Hunt 5f952c2). Tuning is trial-only.
export const MAGE_RATE = 1.2;
export const MAGE_RANGE = 500;
export const MAGE_SPEED = 740;
export const MAGE_RELEASE_MS = 500 / MAGE_RATE;
export const MAGE_PERIOD_MS = 1250 / MAGE_RATE;
export const MAGE_BASIC = {
  moveId: "mage.basic",
  name: "ลูกพลังเวท",
  actor: "player",
  targeting: "lock",
  telegraphed: false,
  durationMs: MAGE_PERIOD_MS,
  cooldownMs: MAGE_PERIOD_MS,
  beats: [{ atMs: MAGE_RELEASE_MS, damage: 17, reach: MAGE_RANGE, push: 0, hitStopMs: 0, lunge: 0 }],
} as const satisfies MoveDef;

// In world pixels at the exact release frame. Visual bob stays client-side.
export const MAGE_TIP = { x: 71.4694342, y: -70.3783141 };
export const AIM_HEIGHT: Readonly<Record<string, number>> = {
  "leaf-slime": 24, puffcap: 31, "sprout-bun": 32, "pebble-crab": 28,
  "acorn-beetle": 31, "rookie-goblin": 44,
};

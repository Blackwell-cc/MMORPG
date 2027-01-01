import { mageII, magePaths } from "./mage-ii.ts";
import type { MoveDef } from "./moves.ts";

// G5.95 · keep the original 500/1250 staff motion, at 1.25x the former basic rate.
export const MAGE_RATE = 1.5;
export const MAGE_RANGE = 500;
/** (G4.38 28 ธ.ค. 2026) เดิม 740: ลูกเวทถึงช้า เป้าตายก่อน ท่าถัดไปจึงเสียเปล่า Mage ล่าช้ากว่าอีกสองอาชีพ · เซิร์ฟเวอร์และภาพใช้ค่านี้ร่วมกัน */
export const MAGE_SPEED = mageII?.speed ?? 1100;
export const MAGE_RELEASE_MS = mageII?.release ?? 500 / MAGE_RATE;
export const MAGE_PERIOD_MS = mageII?.period ?? 1250 / MAGE_RATE;
export const MAGE_BASIC = {
  moveId: "mage.basic",
  name: "ลูกพลังเวท",
  actor: "player",
  targeting: "lock",
  telegraphed: false,
  durationMs: MAGE_PERIOD_MS,
  cooldownMs: MAGE_PERIOD_MS,
  beats: [{ atMs: MAGE_RELEASE_MS, damage: mageII?.power ?? 17, reach: MAGE_RANGE, push: 0, hitStopMs: 0, lunge: 0 }],
} as const satisfies MoveDef;

// A permanent branch belongs to one caster. Do not switch the whole room.
export function mageBasicFor(path?: keyof typeof magePaths): MoveDef {
  if (!path) return MAGE_BASIC;
  const spec = magePaths[path];
  return {...MAGE_BASIC,durationMs:spec.period,cooldownMs:spec.period,
    beats:[{...MAGE_BASIC.beats[0],atMs:spec.release,damage:spec.power}]};
}

// In world pixels at the exact release frame. Visual bob stays client-side.
export const MAGE_TIP = mageII?.tip ?? { x: 71.4694342, y: -70.3783141 };
export const AIM_HEIGHT: Readonly<Record<string, number>> = {
  "leaf-slime": 24, puffcap: 31, "sprout-bun": 32, "pebble-crab": 28,
  "acorn-beetle": 31, "rookie-goblin": 44,
};

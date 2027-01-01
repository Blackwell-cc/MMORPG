import { clericII, clericIITip } from "./cleric-ii.ts";
import type { SkillDef } from "./growth.ts";
import { MAGE_BASIC, AIM_HEIGHT } from "./mage.ts";

// G5.122 · Dedicated class (PlayerView.clericTrial). Reuse the existing staff
// transport so all players receive casts over the regular ranged channel.
export const CLERIC_BASIC = {
  ...MAGE_BASIC,
  name: clericII?.attack ?? "ลูกแสงสุริยัน",
  durationMs: clericII?.duration ?? 960,
  cooldownMs: clericII?.duration ?? 960,
  beats: [{ ...MAGE_BASIC.beats[0], atMs: clericII?.release ?? 360 }],
} as const;
export const CLERIC_CLOCK = MAGE_BASIC.durationMs / CLERIC_BASIC.durationMs;
type Point = { x: number; y: number };
export function clericAim(p: Point, target: Point) {
  const dx = Math.max(55, Math.abs(target.x - p.x) - 30);
  return Math.max(-34, Math.min(36, (Math.atan2(target.y - p.y + 58, dx) * 180) / Math.PI));
}
// Grip at the release frame of the selected path. Per-foot bob stays on the client.
export function clericTip(p: Point, enemy: Point, kind: string | undefined, otherStaff = false) {
  const aim = clericAim(p, { x: enemy.x, y: enemy.y - (AIM_HEIGHT[kind ?? ""] ?? 30) });
  if (clericII) {
    const socket = clericIITip(clericII, aim);
    return { x: p.x + (enemy.x < p.x ? -socket.x : socket.x), y: p.y + socket.y };
  }
  const angle = ((89 + aim) * Math.PI) / 180,
    length = otherStaff ? 111 : 145;
  return {
    x: p.x + (enemy.x < p.x ? -1 : 1) * (99.850405 + length * Math.sin(angle)) * 0.28044,
    y: p.y + (-206.097944 - length * Math.cos(angle)) * 0.28044,
  };
}

export const SOLAR = {
  id: "cleric.lance",
  codexId: "lance",
  name: "ศรสุริยัน",
  kind: "active",
  startRank: 0,
  maxRank: 10,
  needs: null,
  mpCost: 7,
  inGame: true,
} as const satisfies SkillDef;
export const VERDICT = {
  id: "cleric.verdict",
  codexId: "verdict",
  name: "แสงพิพากษา",
  kind: "active",
  startRank: 0,
  maxRank: 10,
  needs: { skillId: SOLAR.id, rank: 5 },
  mpCost: 14,
  inGame: true,
} as const satisfies SkillDef;
export const VERDICT_PATH = { radius: 210, targets: 5, combo: 40, cooldownMs: 2500 } as const;
export const verdictPercent = (rank: number) =>
  rank > 0 ? Math.round(150 + (110 * (Math.min(10, rank) - 1)) / 9) : 0;
export const CLERIC_SKILLS: ReadonlyMap<string, SkillDef> = new Map<string, SkillDef>([
  [SOLAR.id, SOLAR],
  [VERDICT.id, VERDICT],
]);
export const LIGHT_EVENT = "cleric.light";
export type LightPoint = { x: number; y: number };
export type LightFx = { actor: string; id: string; action: string } & (
  | { kind: "cast"; ms: number; cd: number; focus: string[] }
  | { kind:"sin"; target:string; stacks:number; ms:number; point:LightPoint }
  | { kind: "faith"; value: number }
  | { kind: "ray"; echo?: boolean; start?: LightPoint; origin: LightPoint; dx: number; dy: number; length: number }
  | { kind: "strike"; stacks?:number; target: string; combo: boolean; mark: boolean; point: LightPoint }
  | { kind: "pulse"; point: LightPoint; size: number; index: number }
  | { kind: "aid"; point: LightPoint; target: string; value: number; seconds: number; bonus: string }
  | { kind: "drain"; point: LightPoint; sources: LightPoint[]; target: string }
  | { kind: "slow"; targets: string[]; ms: number }
  | { kind: "end" }
);
export const SOLAR_MOVE = { ...CLERIC_BASIC, moveId: SOLAR.id, name: SOLAR.name, cooldownMs: 1000 } as const;
export const SOLAR_PATH = {
  speed: 1380,
  halfWidth: 39,
  nose: 16,
  targets: 3,
  shaft: 62,
  markMs: 4000,
  reach: 620,
} as const;
export const solarPercent = (rank: number) =>
  rank > 0 ? 110 + 10 * Math.min(SOLAR.maxRank, Math.floor(rank)) : 0;

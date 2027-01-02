import { archerRange, ARCHER_RANGE, ARCHER_SPEED, ARCHER_SCALE, SHAFT } from "@upclass/shared/data/archer.ts";
import { createHash } from "node:crypto";
import { CHAIN_LIMIT, type TrialMageAttack } from "@upclass/shared/data/mage-541.ts";
import { AIM_HEIGHT, MAGE_RANGE, MAGE_SPEED, MAGE_TIP } from "@upclass/shared/data/mage.ts";
import { distance, type Point } from "@upclass/shared/rules/geometry.ts";
import { lineOfSight } from "@upclass/shared/rules/skill-area.ts";
import type { CollisionWorld } from "@upclass/shared/rules/collision.ts";
import { handsAllowCast } from "@upclass/shared/data/equipment.ts";
import { playtestOn } from "../playtest.ts";
import { trialClassesAllowed } from "../trial-classes.ts";
import type { MonsterBrain } from "./monsters.ts";
import type { PlayerState } from "./state.ts";

// Playtest, or the trial-classes switch on the beta (G18.29 UPCLASS_TRIAL_CLASSES). Both rooms derive the same save identity, even across transfers.
export function playtestIdentity(key: string, options: unknown) {
  const enabled = mageTrial(options);
  const archerTrial = !enabled && trialClassesAllowed() && typeof options === "object" && options !== null &&
    "archerTrial" in options && options.archerTrial === true;
  const assassinTrial = playtestOn() && !enabled && !archerTrial && typeof options === "object" && options !== null &&
    "assassinTrial" in options && options.assassinTrial === true;
  const clericTrial = playtestOn() && !enabled && !archerTrial && !assassinTrial && typeof options === "object" && options !== null &&
    "clericTrial" in options && options.clericTrial === true;
  // Internal identities exceed the valid raw join key length. Keep both older namespaces intact.
  const prefix = enabled ? "mage:" : archerTrial ? "archer:" : assassinTrial ? "assassin:" : clericTrial ? "cleric:" : "";
  const playerKey = prefix ? prefix + createHash("sha256").update(key).digest("hex") : key;
  return { playerKey, mageTrial: enabled || clericTrial, archerTrial, ...(clericTrial ? { clericTrial } : {}), ...(assassinTrial ? { assassinTrial } : {}) };
}

export function mageTrial(options: unknown): boolean {
  return trialClassesAllowed() &&
    typeof options === "object" && options !== null && "mageTrial" in options && options.mageTrial === true;
}

export interface MageFlight {
  spawn: number;
  shot?: Point & { lastAt: number; traveled: number };
  /** (G3.14) จุดยืนของผู้ยิงตอนปล่อยลูก: ปลายหนึ่งของแนวพื้นที่ใช้ดูว่ามีตัวขวางไหม */
  from?: Point;
}

export function canCast(p: PlayerState, m: MonsterBrain | undefined, sight: CollisionWorld, now: number): m is MonsterBrain {
  return !!m && m.alive && !(m.shielded && m.shieldedFrom(p)) && !p.disconnected && p.hp > 0 &&
    // (G7.64) ถืออาวุธของอาชีพตัวเองได้ (คทา ตำรา ธนู) · ของอาชีพอื่นในมือ = ร่าย/ยิงไม่ได้
    p.dashUntil <= now && handsAllowCast(p, p.gear) &&
    distance(p, m.state) <= (p.archerTrial ? archerRange(p, now) : MAGE_RANGE) && lineOfSight(sight, p, m.state);
}

/**
 * (G18.171) ท่านี้มีทางโดนตัวที่ยืนตรง at ไหม ดูจากระยะอย่างเดียว (กว้างกว่ารูปจริงของ trialMageTargets เสมอ)
 * ใช้ตัดตัวไกลทิ้งก่อนลากเส้นสายตา · เส้น = จากจุดปล่อย · วงและโซ่ = จากจุดเล็ง โซ่ต่อได้ไม่เกิน CHAIN_LIMIT ช่วง
 */
export function mageMayReach(spell: Pick<TrialMageAttack, "shape" | "size">, origin: Point, focus: Point, at: Point): boolean {
  if (spell.shape === "line") return distance(origin, at) <= MAGE_RANGE + spell.size + 1;
  return distance(focus, at) <= spell.size * (spell.shape === "chain" ? CHAIN_LIMIT : 1) + 1;
}

/** (G2.17) ยิงปกติที่ไม่ได้ส่งเป้ามา = ยิงลมไปทางเมาส์ */
export const airShot = (msg: { kind: string; targetId?: string }): boolean => msg.kind === "basic" && !msg.targetId;

/** (G2.17) ยิงลมได้ไหม: เงื่อนไขของตัวผู้ยิงเหมือน canCast ไม่มีส่วนของเป้า */
export const canShootAir = (p: PlayerState, now: number): boolean =>
  !p.disconnected && p.hp > 0 && p.dashUntil <= now && handsAllowCast(p, p.gear);

/** (G2.17) จุดปล่อยลูกและปลายทางของการยิงลม: ตรงไปตาม angle จนสุดระยะยิง หรือจนถึงของที่บัง · สูงเท่าลูกที่ยิงใส่มอน */
export function releaseAir(p: PlayerState, angle: number, sight: CollisionWorld, now: number): Point & { to: Point } {
  let length = p.archerTrial ? archerRange(p, now) : MAGE_RANGE;
  const end = () => ({ x: p.x + Math.cos(angle) * length, y: p.y + Math.sin(angle) * length });
  while (length > 60 && !lineOfSight(sight, p, end())) length -= 30;
  const to = end();
  const at = { state: to, def: {} } as MonsterBrain;
  const from = (p.archerTrial ? releaseArrow : releaseBolt)(p, at, now);
  return { x: from.x, y: from.y, to: { x: to.x, y: to.y - 30 } };
}

export function releaseBolt(p: Point, m: MonsterBrain, at: number): NonNullable<MageFlight["shot"]> {
  const side = m.state.x < p.x ? -1 : 1;
  return { x: p.x + MAGE_TIP.x * side, y: p.y + MAGE_TIP.y, lastAt: at, traveled: 0 };
}

// Rotate the serving around the actual grip at 444 ms. Foot bob is visual only.
export function releaseArrow(p: Point, m: MonsterBrain, at: number): NonNullable<MageFlight["shot"]> {
  const side = m.state.x < p.x ? -1 : 1;
  const handX = 141.52835393, handY = -235.22933282;
  const dx = (m.state.x - p.x) * side / ARCHER_SCALE - handX;
  const dy = (m.state.y - (AIM_HEIGHT[m.def.codexKey ?? ""] ?? 30) - p.y) / ARCHER_SCALE - handY + 24;
  const tilt = .65 * Math.atan2(dy, Math.max(18, dx)) - 1.6 * Math.PI / 180;
  return {
    x: p.x + side * (handX - 9 * Math.cos(tilt) + 24 * Math.sin(tilt)) * ARCHER_SCALE,
    y: p.y + (handY - 9 * Math.sin(tilt) - 24 * Math.cos(tilt)) * ARCHER_SCALE,
    lastAt: at, traveled: 0,
  };
}

// A locked bolt never transfers to a different monster or a new spawn.
export function advanceBolt(shot: NonNullable<MageFlight["shot"]>, m: MonsterBrain, now: number, arrow = false) {
  const aim = { x: m.state.x, y: m.state.y - (AIM_HEIGHT[m.def.codexKey ?? ""] ?? 30) };
  const d = distance(shot, aim);
  // First tick advances from the serving to the tip, including point-blank contact.
  const head = arrow && shot.traveled === 0 ? SHAFT : 0;
  const step = Math.min(d, head + (arrow ? ARCHER_SPEED : MAGE_SPEED) * Math.max(0, now - shot.lastAt) / 1000);
  const k = d > 0 ? step / d : 0;
  shot.x += (aim.x - shot.x) * k;
  shot.y += (aim.y - shot.y) * k;
  shot.traveled += step;
  shot.lastAt = now;
  if (shot.traveled > (arrow ? ARCHER_RANGE + SHAFT : MAGE_RANGE) + 200) return "expire";
  return d - step <= (arrow ? 0 : m.def.bodyRadius * 0.65) ? "hit" : "fly";
}

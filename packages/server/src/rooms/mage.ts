import { archerRange, ARCHER_RANGE, ARCHER_SPEED, ARCHER_SCALE, SHAFT } from "@upclass/shared/data/archer.ts";
import { createHash } from "node:crypto";
import { AIM_HEIGHT, MAGE_RANGE, MAGE_SPEED, MAGE_TIP } from "@upclass/shared/data/mage.ts";
import { distance, type Point } from "@upclass/shared/rules/geometry.ts";
import { lineOfSight } from "@upclass/shared/rules/skill-area.ts";
import type { CollisionWorld } from "@upclass/shared/rules/collision.ts";
import { handsAllowCast } from "@upclass/shared/data/equipment.ts";
import { trialClassesAllowed } from "../trial-classes.ts";
import type { MonsterBrain } from "./monsters.ts";
import type { PlayerState } from "./state.ts";

// Playtest, or the trial-classes switch on the beta (G18.29 UPCLASS_TRIAL_CLASSES). Both rooms derive the same save identity, even across transfers.
export function playtestIdentity(key: string, options: unknown) {
  const enabled = mageTrial(options);
  const archerTrial = !enabled && trialClassesAllowed() && typeof options === "object" && options !== null &&
    "archerTrial" in options && options.archerTrial === true;
  // Internal identities exceed the valid raw join key length. Keep both older namespaces intact.
  const prefix = enabled ? "mage:" : archerTrial ? "archer:" : "";
  const playerKey = prefix ? prefix + createHash("sha256").update(key).digest("hex") : key;
  return { playerKey, mageTrial: enabled, archerTrial };
}

export function mageTrial(options: unknown): boolean {
  return trialClassesAllowed() &&
    typeof options === "object" && options !== null && "mageTrial" in options && options.mageTrial === true;
}

export interface MageFlight {
  spawn: number;
  shot?: Point & { lastAt: number; traveled: number };
}

export function canCast(p: PlayerState, m: MonsterBrain | undefined, sight: CollisionWorld, now: number): m is MonsterBrain {
  return !!m && m.alive && !(m.shielded && m.shieldedFrom(p)) && !p.disconnected && p.hp > 0 &&
    // (G7.64) ถืออาวุธของอาชีพตัวเองได้ (คทา ตำรา ธนู) · ของอาชีพอื่นในมือ = ร่าย/ยิงไม่ได้
    p.dashUntil <= now && handsAllowCast(p, p.gear) &&
    distance(p, m.state) <= (p.archerTrial ? archerRange(p, now) : MAGE_RANGE) && lineOfSight(sight, p, m.state);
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

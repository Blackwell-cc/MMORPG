import { createHash } from "node:crypto";
import { AIM_HEIGHT, MAGE_RANGE, MAGE_SPEED, MAGE_TIP } from "@upclass/shared/data/mage.ts";
import { distance, type Point } from "@upclass/shared/rules/geometry.ts";
import { lineOfSight } from "@upclass/shared/rules/skill-area.ts";
import type { CollisionWorld } from "@upclass/shared/rules/collision.ts";
import { playtestOn } from "../playtest.ts";
import type { MonsterBrain } from "./monsters.ts";
import type { PlayerState } from "./state.ts";

// Playtest only. Both rooms derive the same save identity, even across transfers.
export function playtestIdentity(key: string, options: unknown) {
  const enabled = mageTrial(options);
  // Longer than any valid raw join key. A normal join cannot open a Mage save.
  const playerKey = enabled ? "mage:" + createHash("sha256").update(key).digest("hex") : key;
  return { playerKey, mageTrial: enabled };
}

export function mageTrial(options: unknown): boolean {
  return playtestOn() &&
    typeof options === "object" && options !== null && "mageTrial" in options && options.mageTrial === true;
}

export interface MageFlight {
  spawn: number;
  shot?: Point & { lastAt: number; traveled: number };
}

export function canCast(p: PlayerState, m: MonsterBrain | undefined, sight: CollisionWorld, now: number): m is MonsterBrain {
  return !!m && m.alive && !m.shielded && !p.disconnected && p.hp > 0 &&
    p.dashUntil <= now && !p.gear.has("right-hand") &&
    distance(p, m.state) <= MAGE_RANGE && lineOfSight(sight, p, m.state);
}

export function releaseBolt(p: Point, m: MonsterBrain, at: number): NonNullable<MageFlight["shot"]> {
  const side = m.state.x < p.x ? -1 : 1;
  return { x: p.x + MAGE_TIP.x * side, y: p.y + MAGE_TIP.y, lastAt: at, traveled: 0 };
}

// A locked bolt never transfers to a different monster or a new spawn.
export function advanceBolt(shot: NonNullable<MageFlight["shot"]>, m: MonsterBrain, now: number) {
  const aim = { x: m.state.x, y: m.state.y - (AIM_HEIGHT[m.def.codexKey ?? ""] ?? 30) };
  const d = distance(shot, aim);
  const step = Math.min(d, MAGE_SPEED * Math.max(0, now - shot.lastAt) / 1000);
  const k = d > 0 ? step / d : 0;
  shot.x += (aim.x - shot.x) * k;
  shot.y += (aim.y - shot.y) * k;
  shot.traveled += step;
  shot.lastAt = now;
  if (shot.traveled > MAGE_RANGE + 200) return "expire";
  return d - step <= m.def.bodyRadius * 0.65 ? "hit" : "fly";
}

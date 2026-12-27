import { SPAR, sparDamage, type SparFighter, type SparMove, type SparState } from "@upclass/shared/sparring.ts";
import { isAppearance } from "@upclass/shared/rules/appearance.ts";

export function createSpar(now: number, looks?: [string, string]): SparState {
  const start = now + SPAR.countdown;
  const fighter = (appearance?: string): SparFighter => ({
    appearance: isAppearance(appearance) ? appearance : "", hp: SPAR.hp,
    ready: { slash: 0, heavy: 0, guard: 0, dodge: 0 },
    freeAt: start, move: null, until: 0, lastHit: null,
  });
  return {
    start, end: start + SPAR.round, winner: null,
    fighters: [fighter(looks?.[0]), fighter(looks?.[1])],
  };
}

function strike(attacker: SparFighter, defender: SparFighter, at: number) {
  if (attacker.until !== at || (attacker.move !== "slash" && attacker.move !== "heavy")) return;
  const defense = defender.move === "guard" || defender.move === "dodge" ? defender.move : null;
  const hit = sparDamage(attacker.move);
  const defended = defense === "dodge" ? 0 : defense === "guard"
    ? (attacker.move === "heavy" ? Math.min(12, hit) : 0) : hit;
  const damage = Math.min(defended, defender.hp - SPAR.hpFloor);
  defender.lastHit = { at, damage, defense };
  defender.hp -= damage;
}

/** Resolve in server time, including both blows at the same instant, even on a late tick.
 * A defense protects through its final millisecond. No move from a client can backdate a block. */
export function advanceSpar(s: SparState, now: number, actor?: 0 | 1, move?: unknown): void {
  if (s.winner !== null || now < s.start) return;
  const [a, b] = s.fighters;
  while (a.move || b.move) {
    const at = Math.min(a.move ? a.until : Infinity, b.move ? b.until : Infinity);
    if (at > now || at > s.end) break;
    strike(a, b, at);
    strike(b, a, at);
    if (a.until === at) a.move = null;
    if (b.until === at) b.move = null;
    if (a.hp <= SPAR.hpFloor || b.hp <= SPAR.hpFloor) break;
  }
  if (now >= s.end || a.hp <= SPAR.hpFloor || b.hp <= SPAR.hpFloor) {
    s.winner = a.hp === b.hp ? "draw" : a.hp > b.hp ? 0 : 1;
    return;
  }
  if ((actor !== 0 && actor !== 1) || typeof move !== "string" || !Object.hasOwn(SPAR.moves, move)) return;
  const f = s.fighters[actor];
  const key = move as SparMove;
  if (now < f.freeAt || now < f.ready[key]) return;
  const rule = SPAR.moves[key];
  f.move = key;
  f.until = now + rule.duration;
  f.freeAt = f.until + rule.recovery;
  f.ready[key] = now + rule.cooldown;
}

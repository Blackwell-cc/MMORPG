import { SPAR, type SparState } from "@upclass/shared/sparring.ts";
import type { SeatView } from "../party/party-service.ts";

export function createSpar(now: number, a: SeatView, b: SeatView): SparState {
  const fighter = (p: SeatView) => ({ sid: p.sessionId, hp: p.maxHp, maxHp: p.maxHp });
  const start = now + SPAR.countdown;
  return {
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2,
    start,
    end: start + SPAR.round,
    fighters: [fighter(a), fighter(b)],
    winner: null,
  };
}
/** (G11.99) ได้ผลครั้งแรกเท่านั้นที่นับ */
export function finishSpar(s: SparState, winner: 0 | 1 | "draw", by: NonNullable<SparState["by"]>, now: number) {
  if (s.winner !== null) return;
  s.winner = winner;
  s.done = now;
  s.by = by;
}
export function advanceSpar(s: SparState, now: number) {
  if (s.winner !== null || now < s.end) return;
  const [a, b] = s.fighters;
  const diff = a.hp * b.maxHp - b.hp * a.maxHp;
  finishSpar(s, diff === 0 ? "draw" : diff > 0 ? 0 : 1, "time", now);
}
export class DuelSeat {
  stunUntil = 0;
  rootUntil = 0;
  slowUntil = 0;
  constructor(
    readonly state: SparState,
    readonly side: 0 | 1,
  ) {}
  get self() {
    return this.state.fighters[this.side];
  }
  get rival() {
    return this.state.fighters[this.side === 0 ? 1 : 0];
  }
  ready(now: number) {
    return this.state.winner === null && now >= this.state.start && now < this.state.end;
  }
  inside(p: { x: number; y: number }) {
    return Math.hypot(p.x - this.state.x, p.y - this.state.y) <= SPAR.radius;
  }
  hit(damage: number, now: number) {
    if (!this.ready(now) || damage <= 0) return 0;
    const f = this.self;
    const dealt = Math.min(
      f.hp - 1,
      Math.max(1, Math.round(damage * SPAR.pvpMultiplier)),
      Math.max(1, Math.floor(f.maxHp * SPAR.hitCap)),
    );
    f.hp -= dealt;
    if (f.hp <= 1) finishSpar(this.state, this.side === 0 ? 1 : 0, "ko", now);
    return dealt;
  }
}

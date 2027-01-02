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
/** (G11.128 เจ้าของสั่ง 2 ม.ค. 2027) เลือดในประลองลงสถานะห้อง: คนรอบนอกเห็นลดพร้อมกับคู่ประลอง · จบแล้ว = 0 */
export function showDuel(p: { duelHp: number; duelMaxHp: number }, seat: DuelSeat | undefined): void {
  const hp = seat?.self.hp ?? 0, max = seat?.self.maxHp ?? 0;
  if (p.duelHp !== hp) p.duelHp = hp;
  if (p.duelMaxHp !== max) p.duelMaxHp = max;
}
export class DuelSeat {
  stunUntil = 0;
  rootUntil = 0;
  slowUntil = 0;
  /** (G5.249) ท่าชะลอของ Soul Binder ลดความเร็ว 25% ตามคำอธิบายสกิล */
  soulSlowUntil = 0;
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
  /** ความเร็วเดินที่เหลือ: ท่าที่แรงสุดมีผลท่าเดียว เหมือนบนมอน */
  walk(now: number) {
    return this.slowUntil > now ? 0.65 : this.soulSlowUntil > now ? 0.75 : 1;
  }
  ready(now: number) {
    return this.state.winner === null && now >= this.state.start && now < this.state.end;
  }
  inside(p: { x: number; y: number }) {
    return Math.hypot(p.x - this.state.x, p.y - this.state.y) <= SPAR.radius;
  }
  /** ดาเมจที่ท่าเดียวกัน (actionId) ทำไปแล้ว · ท่าใหม่ของคู่ประลองอาจซ้อนกับพื้นเวทของท่าก่อน จึงจำแยกท่า */
  private readonly taken = new Map<string, number>();
  /** (G11.49 G11.98) เพดานนับรวมทั้งท่า ไม่ใช่ต่อครั้งที่โดน */
  hit(damage: number, now: number, action: string) {
    if (!this.ready(now) || damage <= 0) return 0;
    const f = this.self;
    const before = this.taken.get(action) ?? 0;
    const dealt = Math.min(
      f.hp - 1,
      Math.max(1, Math.round(damage * SPAR.pvpMultiplier)),
      Math.max(1, Math.floor(f.maxHp * SPAR.actionCap)) - before,
    );
    this.taken.set(action, before + dealt);
    f.hp -= dealt;
    if (f.hp <= 1) finishSpar(this.state, this.side === 0 ? 1 : 0, "ko", now);
    return dealt;
  }
  /** (G11.98) การรักษาทุกแบบในประลองลดด้วยตัวคูณเดียวกับดาเมจ จึงไม่สู้กันไม่จบ · คืนเลือดที่เพิ่มจริง */
  heal(amount: number, now: number) {
    if (!this.ready(now) || amount <= 0) return 0;
    const f = this.self;
    const gained = Math.min(f.maxHp - f.hp, Math.max(1, Math.round(amount * SPAR.pvpMultiplier)));
    f.hp += gained;
    return gained;
  }
}

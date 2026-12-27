/** G11.45 ฝึกจังหวะด้วยอาวุธและค่าพลังเดียวกัน ไม่อ่านหรือแก้สเตตัสตัวจริง */
export const SPAR = {
  countdown: 3_000, round: 60_000, hp: 100,
  hpFloor: 1, pvpMultiplier: 0.4, hitCap: 0.35,
  moves: {
    slash: { duration: 550, recovery: 280, cooldown: 1_500, base: 40 },
    heavy: { duration: 1_050, recovery: 450, cooldown: 3_000, base: 90 },
    guard: { duration: 850, recovery: 150, cooldown: 1_800, base: 0 },
    dodge: { duration: 550, recovery: 200, cooldown: 3_600, base: 0 },
  },
} as const;
export type SparMove = keyof typeof SPAR.moves;
/** G11-c2 shared by server and move tooltips, before guard/dodge. */
export function sparDamage(move: SparMove): number {
  return Math.floor(Math.min(SPAR.moves[move].base * SPAR.pvpMultiplier, SPAR.hp * SPAR.hitCap));
}
export interface SparFighter {
  appearance: string;
  hp: number;
  ready: Record<SparMove, number>;
  freeAt: number;
  move: SparMove | null;
  until: number;
  lastHit: { at: number; damage: number; defense: "guard" | "dodge" | null } | null;
}
export interface SparState {
  start: number;
  end: number;
  fighters: [SparFighter, SparFighter];
  winner: 0 | 1 | "draw" | null;
}

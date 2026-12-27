/** G11.45 ฝึกจังหวะด้วยอาวุธและค่าพลังเดียวกัน ไม่อ่านหรือแก้สเตตัสตัวจริง */
export const SPAR = {
  countdown: 3_000, round: 60_000, hp: 100,
  moves: {
    slash: { duration: 550, recovery: 280, cooldown: 1_500, damage: 16 },
    heavy: { duration: 1_050, recovery: 450, cooldown: 3_000, damage: 36 },
    guard: { duration: 850, recovery: 150, cooldown: 1_800, damage: 0 },
    dodge: { duration: 550, recovery: 200, cooldown: 3_600, damage: 0 },
  },
} as const;
export type SparMove = keyof typeof SPAR.moves;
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

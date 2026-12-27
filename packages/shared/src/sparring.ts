/** G11.46 ตำแหน่งโลกหน่วยเดียวกับ AUTO (64 หน่วยต่อเมตร) */
export const SPAR = { countdown: 5000, round: 60000, radius: 15 * 64, pvpMultiplier: 0.4, hitCap: 0.35 } as const;
export interface SparFighter {
  sid: string;
  hp: number;
  maxHp: number;
}
export interface SparState {
  x: number;
  y: number;
  start: number;
  end: number;
  fighters: [SparFighter, SparFighter];
  winner: 0 | 1 | "draw" | null;
}

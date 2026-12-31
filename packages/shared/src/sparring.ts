/** G11.46 ตำแหน่งโลกหน่วยเดียวกับ AUTO (64 หน่วยต่อเมตร) */
export const SPAR = { countdown: 5000, round: 60000, /** (G11.99) ประกาศผลค้างไว้เท่านี้ก่อนกลับฉากปกติ */ result: 3000, radius: 15 * 64, /** (G11.98) ตัวคูณดาเมจ การรักษา และการดูดเลือดในประลอง */ pvpMultiplier: 0.04, /** (G11.49) เพดานดาเมจรวมทั้งท่า เป็นสัดส่วนของเลือดสูงสุด */ actionCap: 0.06 } as const;
export interface SparFighter {
  sid: string;
  hp: number;
  maxHp: number;
  /** (G11.97) โล่ที่เหลือ คิดเป็นเลือดประลองที่กันได้จริง (คูณ pvpMultiplier แล้ว) · ไม่มีโล่ = ไม่ส่ง */
  shield?: number;
}
export interface SparState {
  x: number;
  y: number;
  start: number;
  end: number;
  fighters: [SparFighter, SparFighter];
  winner: 0 | 1 | "draw" | null;
  /** (G11.99) เวลาเซิร์ฟเวอร์ที่ได้ผล · ฉากประลองปิดเองที่ done + SPAR.result */
  done?: number;
  /** (G11.99) จบเพราะอะไร: เลือดหมด หมดเวลา ยอมแพ้ หรืออีกฝ่ายหลุด */
  by?: "ko" | "time" | "surrender" | "left";
}

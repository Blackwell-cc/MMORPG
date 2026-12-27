// (G8.18 · 21 ธ.ค. 2026 · will) วาร์ปจากหน้าแผนที่โลกไปแมพที่เปิดแล้ว · ค่าทดลอง รอเจ้าของรับตัวเลข
/** ค่าวาร์ปต่อครั้ง (เหรียญ) · ค่าทดลอง */
export const WARP_COST = 100;

/** (G8.42 เจ้าของสั่ง 27 ธ.ค. 2026) ต้องออกจากการต่อสู้ครบเท่านี้ก่อนวาร์ป (ms) */
export const WARP_CALM_MS = 5000;

/** ท่าของผู้เล่นที่ไม่นับว่าสู้: บัฟและท่าที่ไม่มีดาเมจ (ตั้งโล่ คำราม ธงชัย พักหายใจ) */
const CALM_MOVES: ReadonlySet<string> = new Set(["warrior.guard", "warrior.rally", "warrior.valor", "novice.breath"]);
/** ออกท่านี้แล้วนับว่าสู้ไหม (ตีวืดหรือยิงลมก็นับ) · เซิร์ฟเวอร์และหน้าแผนที่ใช้กติกาเดียวกัน */
export const startsFight = (moveId: string): boolean => !CALM_MOVES.has(moveId);

/** เวลาที่ยังต้องรอก่อนวาร์ปได้ (ms) · fightAt = ครั้งล่าสุดที่ตีหรือโดนตี · 0 = วาร์ปได้ */
export function warpCalmLeft(fightAt: number, now: number): number {
  return Math.max(0, fightAt + WARP_CALM_MS - now);
}

export type WarpFailure = "in-combat" | "bad-request" | "bad-map" | "same-map" | "coins" | "busy" | "dead" | "unavailable" | "not-visited";

export interface WarpMessage {
  requestId: string;
  toMapId: string;
}

export interface WarpResult {
  requestId: string;
  ok: boolean;
  reason?: WarpFailure;
  /** เหรียญที่หักจริง (0 เมื่อไม่สำเร็จ) */
  cost: number;
  /** (G8.42) เฉพาะ in-combat: อีกกี่ ms จึงวาร์ปได้ */
  leftMs?: number;
}

/** ตรวจรูปข้อความวาร์ปจากเครื่องผู้เล่น (ไม่ตรงรูป = undefined) */
export function parseWarp(raw: unknown): WarpMessage | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const { requestId, toMapId } = raw as Record<string, unknown>;
  if (typeof requestId !== "string" || !requestId || requestId.length > 128) return undefined;
  if (typeof toMapId !== "string" || !toMapId || toMapId.length > 64) return undefined;
  return { requestId, toMapId };
}

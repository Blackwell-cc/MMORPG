// (G8.18 · 21 ธ.ค. 2026 · will) วาร์ปจากหน้าแผนที่โลกไปแมพที่เปิดแล้ว · ค่าทดลอง รอเจ้าของรับตัวเลข
/** ค่าวาร์ปต่อครั้ง (เหรียญ) · ค่าทดลอง */
export const WARP_COST = 100;

export type WarpFailure = "bad-request" | "bad-map" | "same-map" | "coins" | "busy" | "dead" | "unavailable" | "not-visited";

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
}

/** ตรวจรูปข้อความวาร์ปจากเครื่องผู้เล่น (ไม่ตรงรูป = undefined) */
export function parseWarp(raw: unknown): WarpMessage | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const { requestId, toMapId } = raw as Record<string, unknown>;
  if (typeof requestId !== "string" || !requestId || requestId.length > 128) return undefined;
  if (typeof toMapId !== "string" || !toMapId || toMapId.length > 64) return undefined;
  return { requestId, toMapId };
}

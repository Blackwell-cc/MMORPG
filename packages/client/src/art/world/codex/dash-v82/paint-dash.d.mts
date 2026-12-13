// ชนิดข้อมูลของ paint-dash.mjs (ตัววาดของ Codex คัดไบต์ตรง) · สร้างด้วย tools/sync-visual-v82.mjs ห้ามแก้ด้วยมือ
/** เวลารวมของภาพ (วินาที) รวมช่วงรอยจาง */
export const durationS: number;
export interface DashPaintInput {
  /** พิกัดเท้าจริงในโลกเรียงตามเวลา ตั้งแต่ออกตัวถึงตำแหน่งปัจจุบันหรือจุดจบ ไม่มีจุดในอนาคต */
  path: ReadonlyArray<{ readonly x: number; readonly y: number }>;
  /** ช่วงเคลื่อนที่ (วินาที) = DASH.durationMs / 1000 */
  moveS?: number;
  /** ในเมือง: ฝุ่นสีพื้นหิน ไม่มีใบไม้ */
  town?: boolean;
}
/** วาดเป็นพิกเซลโลก หลังพื้น ก่อนตัวละคร · t = วินาทีนับจากเริ่มท่า · calm = โหมดลดเอฟเฟกต์ (เส้นเดียวจาง ๆ) */
export function paintDash(ctx: CanvasRenderingContext2D, t: number, input: DashPaintInput, calm?: boolean): void;

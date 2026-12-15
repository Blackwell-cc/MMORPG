// ชนิดข้อมูลของโมดูล Codex V99g ที่คัดไบต์ตรง (tools/sync-visual-v99g.mjs) · แชมป์เขียนเอง · เครื่องมือคัดไม่เขียนทับ
/** ความยาวคลื่นและรอยร้าว (วินาที) */
export const durationS: number;
/** คลื่นดาบกวาดและรอยร้าว (พิกเซลโลก รูปพัดเดียวกับที่เซิร์ฟเวอร์ตรวจโดน) · t = วินาทีจากจังหวะโดน · originTip เทียบกับ x, y */
export function paintSweep(
  c: CanvasRenderingContext2D,
  t: number,
  p: { x: number; y: number; angle: number; spread: number; radius: number; originTip?: [number, number]; visual?: unknown },
  calm?: boolean,
): void;

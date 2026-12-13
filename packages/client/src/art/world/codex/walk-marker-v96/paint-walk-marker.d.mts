// ชนิดข้อมูลของ paint-walk-marker.mjs (ตัววาดของ Codex คัดไบต์ตรง) · สร้างด้วย tools/sync-visual-v96.mjs ห้ามแก้ด้วยมือ
/** เวลารวมของภาพ (วินาที) */
export const durationS: number;
/** เวลาที่ปลายริ้วแสงบรรจบที่จุด (วินาที) */
export const touchS: number;
/** ผลของคำสั่งเดิน: direct = ถึงช่องที่คลิก · adjusted = ช่องที่ใกล้ที่สุดที่ไปได้ · no-route / blocked = กากบาท */
export type WalkMarkerResult = "direct" | "adjusted" | "no-route" | "blocked";
/** วาดเป็นพิกเซลโลก หลังพื้นและสะพาน ก่อนตัวละครและวงเตือน · t = วินาทีนับจากคลิก · calm = โหมดลดเอฟเฟกต์ (วงคงที่แล้วจาง) */
export function paintWalkMarker(
  ctx: CanvasRenderingContext2D,
  t: number,
  params: { x: number; y: number; result: WalkMarkerResult },
  calm?: boolean,
): void;

// ชนิดข้อมูลของท่าสตันที่คัดไบต์ตรง (tools/sync-visual-youngleaf.mjs) · แชมป์เขียนเอง · เครื่องมือคัดไม่เขียนทับ
import type { draw } from "../meadow-motion-v2/glade.mjs";
/** ท่าสตันของมอน key ในช่อง 512 · t = ความคืบหน้า 0–1 ของช่วงสตัน · draw = ตัววาดท่าของมอนตัวนั้น · calm = ลดการเคลื่อนไหว */
export function drawStun(ctx: CanvasRenderingContext2D, img: CanvasImageSource, key: string, t: number, draw: typeof draw, calm?: boolean): void;

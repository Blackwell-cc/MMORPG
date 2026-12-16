// ชนิดข้อมูลของโมดูล Codex V108 ที่คัดไบต์ตรง (tools/sync-visual-v108.mjs) · แชมป์เขียนเอง · เครื่องมือคัดไม่เขียนทับ
import type { Rig } from "../warrior-rig-v99/skeleton.mjs";
/** สถานะบัฟที่วาด · x y = เท้า (พิกเซลโลก) · left = วินาทีที่เหลือ · hitAge = วินาทีหลังโดนตีครั้งล่าสุดระหว่างบัฟ */
export interface WardParams { x: number; y: number; left: number; rank: number; hitAge: number }
/** วงเวทตอนร่าย (พื้น พิกเซลโลก) จนถึงจังหวะเปิดบัฟ */
export function paintCast(c: CanvasRenderingContext2D, t: number, p: { cast: { x: number; y: number; contact?: unknown } }, calm?: boolean): void;
/** แสงที่โล่ (พื้นที่โครง) */
export function paintEdge(c: CanvasRenderingContext2D, t: number, p: { rig: Rig; bits: number }, calm?: boolean): void;
/** วงและตราใบไม้ด้านหลังตัว (ชั้นพื้น) · t = วินาทีนับจากบัฟเริ่ม */
export function paintSigil(c: CanvasRenderingContext2D, t: number, p: WardParams, calm?: boolean): void;
/** ริบบิ้นและเกล็ดข้างตัว (ชั้นหน้า) */
export function paintShell(c: CanvasRenderingContext2D, t: number, p: WardParams, calm?: boolean): void;

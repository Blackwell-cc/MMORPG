// ชนิดข้อมูลของโมดูล Codex V100–V103 ที่คัดไบต์ตรง (tools/sync-visual-v103.mjs) · แชมป์เขียนเอง · เครื่องมือคัดไม่เขียนทับ
import type { Rig } from "../warrior-rig-v99/skeleton.mjs";
import type { WardrobeImages } from "../warrior-rig-v99b/wardrobe.mjs";
export const durationS: number, contactDurationS: number;
/** ทางพุ่ง (พิกเซลโลก) d = ระยะที่พุ่งถึงแล้ว limit = ระยะทั้งหมด */
export interface RushPath { x: number; y: number; dx: number; dy: number; d: number; limit: number; face: number }
export function paintRush(c: CanvasRenderingContext2D, t: number, p: { path: RushPath; images: WardrobeImages; bits: number; scale: number }, calm?: boolean): void;
export function paintPoint(c: CanvasRenderingContext2D, t: number, p: { rig: Rig; bits: number }, calm?: boolean): void;
export function paintContact(c: CanvasRenderingContext2D, t: number, p: { x: number; y: number; dx: number; dy: number }, calm?: boolean): void;

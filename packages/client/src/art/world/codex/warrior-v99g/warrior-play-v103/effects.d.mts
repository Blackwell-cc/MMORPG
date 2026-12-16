// ชนิดข้อมูลของโมดูล Codex V100–V103 ที่คัดไบต์ตรง (tools/sync-visual-v103.mjs) · แชมป์เขียนเอง · เครื่องมือคัดไม่เขียนทับ
import type { Rig } from "../warrior-rig-v99/skeleton.mjs";
import type { StrikeCast, StrikeContact, StrikeBurst } from "./moves.mjs";
export function ground(id: string, c: CanvasRenderingContext2D, t: number, p: { cast: StrikeCast; contact: StrikeContact | null }, calm?: boolean): void;
export function edge(id: string, c: CanvasRenderingContext2D, t: number, p: { rig: Rig; bits: number }, calm?: boolean): void;
export function burst(id: string, c: CanvasRenderingContext2D, t: number, p: StrikeBurst, calm?: boolean): void;
/** เครื่องหมายเหนือมอนที่ถูกเรียก (คำราม) · s = สถานะห้องทดลอง ใช้แค่ mobs time seconds */
export function markers(c: CanvasRenderingContext2D, s: { mobs: Map<{ x: number; y: number; hp: number }, { called: number; mark: number; cracked: number }>; time: number; seconds(): number }, calm?: boolean): void;

export function stormFront(c: CanvasRenderingContext2D, t: number, x: number, y: number, calm: boolean): void;

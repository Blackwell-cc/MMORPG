// ชนิดข้อมูลของโมดูล Codex V100–V103 ที่คัดไบต์ตรง (tools/sync-visual-v103.mjs) · แชมป์เขียนเอง · เครื่องมือคัดไม่เขียนทับ
import type { Rig } from "../warrior-rig-v99/skeleton.mjs";
import type { StrikeCast, StrikeContact, StrikeBurst } from "../warrior-play-v103/moves.mjs";
export const durationS: number, burstS: number;
export function trail(c: CanvasRenderingContext2D, t: number, p: { rig: Rig; bits: number; dy?: number }, calm?: boolean): void;
export function blade(c: CanvasRenderingContext2D, t: number, p: { rig: Rig; bits: number; dy?: number }, calm?: boolean): void;
export function paintQuake(c: CanvasRenderingContext2D, t: number, p: { cast: StrikeCast; contact: StrikeContact | null }, calm?: boolean): void;
export function paintRocks(c: CanvasRenderingContext2D, t: number, p: StrikeBurst, calm?: boolean): void;

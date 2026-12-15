// ชนิดข้อมูลของโมดูล Codex V99g ที่คัดไบต์ตรง (tools/sync-visual-v99g.mjs) · แชมป์เขียนเอง · เครื่องมือคัดไม่เขียนทับ
import type { Rig } from "../warrior-rig-v99/skeleton.mjs";
import type { RigAction } from "./poses.mjs";
export const durationS: number;
export function palette(a: RigAction, bits: number): string[];
/** t = เวลาท่า (วินาที จาก motionMs) · วาดในพิกัดภาพของโครง */
export function paintRibbon(c: CanvasRenderingContext2D, t: number, fx: { action: RigAction; bits: number }, calm?: boolean): void;
export function paintEdge(c: CanvasRenderingContext2D, t: number, fx: { action: RigAction; bits: number; rig: Rig }, calm?: boolean): void;

// ชนิดข้อมูลของโมดูล Codex V100–V103 ที่คัดไบต์ตรง (tools/sync-visual-v103.mjs) · แชมป์เขียนเอง · เครื่องมือคัดไม่เขียนทับ
import type { Rig } from "../warrior-rig-v99/skeleton.mjs";
import type { StrikeCast } from "../warrior-play-v103/moves.mjs";
export const wind: number, impact: number, hold: number, durationS: number;
export function bashPose(time: number, dy?: number, hit?: boolean): Rig;
export function contactPoint(cast: StrikeCast, bits: number, scale: number): { x: number; y: number };
export function shieldSocket(rig: Rig, bits: number): { center: { x: number; y: number }; rim: { x: number; y: number }; angle: number; rx: number; ry: number };

// ชนิดข้อมูลของโมดูล Codex V100–V103 ที่คัดไบต์ตรง (tools/sync-visual-v103.mjs) · แชมป์เขียนเอง · เครื่องมือคัดไม่เขียนทับ
import type { Rig } from "../warrior-rig-v99/skeleton.mjs";
/** ท่าที่ร่าย (พิกเซลโลก) · start = วินาทีนาฬิกาวาด · face = ทิศซ้ายขวาของภาพ */
export interface StrikeCast { x: number; y: number; dx: number; dy: number; angle: number; face: 1 | -1; start: number }
/** จังหวะโดน (พิกเซลโลก) · point = จุดกำเนิดแสง (ตั้งครั้งเดียวตอนโดน) · points = ตัวที่โดน */
export interface StrikeContact { time: number; hits: string[]; points: Array<{ x: number; y: number }>; point?: { x: number; y: number } }
export interface StrikeBurst { point: { x: number; y: number }; dx: number; dy: number; points: Array<{ x: number; y: number }>; cast: StrikeCast }
export interface MoveSpec { key: string; times: [number, number, number, number]; range: number; shake: number; tail: number; beats?: number[] }
export const moves: Record<"guard" | "rally" | "storm" | "quake" | "valor", MoveSpec>;
export function pose(id: string, t: number): Rig & { mirror?: number };
export function guarding(base: Rig, strength: number, kick: number, moving: boolean): Rig;
export function origin(id: string, cast: StrikeCast, bits: number, scale: number): { x: number; y: number };

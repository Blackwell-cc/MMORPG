// ชนิดข้อมูลของโมดูล Codex V100–V103 ที่คัดไบต์ตรง (tools/sync-visual-v103.mjs) · แชมป์เขียนเอง · เครื่องมือคัดไม่เขียนทับ
import type { Rig } from "../warrior-rig-v99/skeleton.mjs";
export const wind: number, launch: number, arrival: number, durationS: number;
export const reach: number, halfWidth: number;
export function advance(t: number): number;
export function thrustPose(t: number, dy?: number): Rig;

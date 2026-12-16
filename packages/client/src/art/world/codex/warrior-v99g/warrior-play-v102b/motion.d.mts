// ชนิดข้อมูลของโมดูล Codex V100–V103 ที่คัดไบต์ตรง (tools/sync-visual-v103.mjs) · แชมป์เขียนเอง · เครื่องมือคัดไม่เขียนทับ
import type { Rig } from "../warrior-rig-v99/skeleton.mjs";
export const launch: number, wind: number, impact: number, durationS: number, radius: number, flatten: number;
export function jumpPose(t: number, dy?: number, hit?: boolean): Rig & { lift?: number };
export function liftLabel(t: number): number;

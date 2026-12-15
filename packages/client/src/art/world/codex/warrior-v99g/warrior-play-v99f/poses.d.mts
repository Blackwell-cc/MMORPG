// ชนิดข้อมูลของโมดูล Codex V99g ที่คัดไบต์ตรง (tools/sync-visual-v99g.mjs) · แชมป์เขียนเอง · เครื่องมือคัดไม่เขียนทับ
import type { Rig } from "../warrior-rig-v99/skeleton.mjs";
/** สิ่งที่ตัวท่าอ่านจากแอ็กชัน (WarriorAction ของเกมมีครบ) · startAt/holdUntil = วินาทีนาฬิกาวาด */
export interface RigAction {
  kind: "basic" | "skill";
  combo: number;
  move: { moveId?: string; durationMs: number; beats: ReadonlyArray<{ swingAtMs?: number; atMs: number }> };
  startAt: number;
  holdUntil: number;
  hitStopped: boolean;
  visual?: unknown;
}
export function cutIndex(a: RigAction): number;
/** [swingAtMs, atMs, durationMs] จากตารางท่ากลาง */
export function timing(a: RigAction): [number, number, number];
/** เวลาในท่า (มิลลิวินาที) ณ นาฬิกาวาด now (วินาที) รวมค้างตอนโดน */
export function motionMs(a: RigAction, now: number): number;
export function poseAt(a: RigAction, ms: number): Rig;
export function strike(a: RigAction, now: number): Rig;
/** ด้ามและปลายดาบ (พิกัดภาพ) · bits&4 = ดาบหมาป่าคราม (ยาวกว่า) */
export function socket(rig: Rig, bits: number): { root: [number, number]; tip: [number, number] };
export function rollPose(u: number): { pose: Rig; angle: number; lift: number; center: number };

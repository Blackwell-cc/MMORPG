// ชนิดข้อมูลของโมดูล Codex V99g ที่คัดไบต์ตรง (tools/sync-visual-v99g.mjs) · แชมป์เขียนเอง · เครื่องมือคัดไม่เขียนทับ
import type { Rig } from "../warrior-rig-v99/skeleton.mjs";
/** พิกเซลโลกต่อพิกเซลภาพของ Warrior (.228 × 1.23) */
export const scale: number;
export const profiles: Record<"walk" | "jog", { stride: number; period: number; contact: number; flat: number; roll: number; heel: number; toe: number; lead: number }>;
/** ท่าเดินจากระยะทาง (พิกเซลภาพ) */
export function locomotion(name: "walk" | "jog", distance: number): Rig;

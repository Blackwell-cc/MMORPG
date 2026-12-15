// ชนิดข้อมูลของโมดูล Codex V108 ที่คัดไบต์ตรง (tools/sync-visual-v108.mjs) · แชมป์เขียนเอง · เครื่องมือคัดไม่เขียนทับ
import type { Rig } from "../warrior-rig-v99/skeleton.mjs";
/** [เริ่ม รวบพลัง เปิดบัฟ จบ] วินาที */
export const times: readonly [number, number, number, number];
/** ช่วงคืนท่าท้ายร่ายที่ก้าวมั่นคงลดได้ (วินาที) */
export const recovery: number;
/** ความยาวท่าร่าย (วินาที) · pace = เปอร์เซ็นต์ลดช่วงคืนท่า */
export function duration(pace: number): number;
export function wardPose(t: number, pace?: number): Rig;

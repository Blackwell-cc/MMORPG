// ชนิดข้อมูลของโมดูล Codex V99g ที่คัดไบต์ตรง (tools/sync-visual-v99g.mjs) · แชมป์เขียนเอง · เครื่องมือคัดไม่เขียนทับ
/** จุดข้อต่อในพิกัดภาพ (แกน Y ชี้ลง) a = มุมองศา */
export interface Joint { x: number; y: number; a: number }
export interface ArmChain { shoulder: Joint; elbow: Joint; hand: Joint }
export interface LegChain { hip: Joint; knee: Joint; ankle: Joint }
/** โครงที่แก้ท่าแล้ว (solve) */
export interface Rig { root: Joint; chest: Joint; neck: Joint; head: Joint; right: ArmChain; left: ArmChain; near: LegChain; far: LegChain }
/** ท่ากุญแจ (องศาและตำแหน่งเท้า) ก่อนแก้ข้อต่อ */
export type PoseKey = Record<string, number | number[]>;
export const RAD: number;
export const REST: PoseKey;
export const sizes: { upper: number; fore: number; thigh: number; shin: number };
export function at(o: Joint, x: number, y: number, a?: number): Joint;
export function solve(pose?: PoseKey): Rig;
export function blend(a: PoseKey, b: PoseKey, t: number): PoseKey;
export function track(keys: ReadonlyArray<readonly [number, PoseKey]>, ms: number): PoseKey;

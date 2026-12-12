// ชนิดข้อมูลแบบหลวมของฟังก์ชันวาดที่ดึงมาจาก Codex (painters.js สร้างอัตโนมัติ)
// ระบุเฉพาะที่ตัวเกมเรียก ฟังก์ชันวาดรับพิกัดหน่วยเดโม (ดู UNIT ใน art/world/units.ts)
/* eslint-disable @typescript-eslint/no-explicit-any */
type Ctx = CanvasRenderingContext2D;
type Pt = [number, number];

/** [x, y, w, h, จุดยึด x, จุดยึด y, สเกล?] ในแผ่นภาพ combo (0–8) และ between (9–14) */
export const WARRIOR_POSES: ReadonlyArray<readonly number[]>;
/** [ด้าม x, ด้าม y, ปลาย x, ปลาย y] ของดาบเหล็กในแต่ละท่า */
export const SWORD_MARKS: ReadonlyArray<readonly number[]>;
export const COMBAT_MOUNTS: ReadonlyArray<readonly number[]>;
export const IDLE_MOUNT: readonly number[];
export const RUN_MOUNT: readonly number[];
/** ตีปกติ 3 จังหวะของเดโม: เวลา (วินาที) และลำดับท่า [เวลา, ท่า] */
export const BASIC_ATTACKS: ReadonlyArray<{
  contact: number;
  end: number;
  activeFrom: number;
  activeTo: number;
  poses: ReadonlyArray<readonly [number, number]>;
}>;
export const ATTACK: {
  sweep: { radius: number; angle: number; contact: number; end: number; activeFrom: number; activeTo: number; poses: ReadonlyArray<readonly [number, number]> };
  [k: string]: any;
};
export const MAP: { width: number; height: number; depth: number };
export const STARTER_SLIME_STUDY: any;
export const SLAM_STUDY: any;
export const LEVEL_AT: number;
export const SKY_START: number;

export function clamp(v: number, min: number, max: number): number;
export function smooth(v: number): number;
export function ellipse(ctx: Ctx, x: number, y: number, rx: number, ry: number, color: any, line?: number): void;
export function paintBlade(ctx: Ctx, samples: any[], t: number, wide: boolean, calm: boolean, combo?: number): void;
export function paintBasicGlint(ctx: Ctx, samples: any[], t: number, finishing: boolean, calm: boolean): void;
export function paintBladeEdge(ctx: Ctx, blade: { root: Pt; tip: Pt }, wide: boolean, calm: boolean): void;
export function paintCharge(ctx: Ctx, blade: { root: Pt; tip: Pt }, progress: number, t: number, calm: boolean): void;
export function paintSparks(ctx: Ctx, effects: any[], t: number, calm: boolean, sheets: { slime: any; thrustFx: any; hitFx: any }): void;
export function paintNumbers(ctx: Ctx, effects: any[], t: number, calm: boolean, mobs: any[]): void;
export function paintWarriorGround(ctx: Ctx, effects: any[], action: any, player: any, time: number, calm: boolean): void;
export function slimeSlamPose(time: number, scene?: any): any;
export function paintSlamWarning(ctx: Ctx, time: number, scene: any, calm: boolean): void;
export function paintSlamSlime(ctx: Ctx, slime: any, pose: any): void;
export function paintSlamImpact(ctx: Ctx, time: number, scene: any, calm: boolean): void;
export function starterSlimePose(t: number, scene?: any): any;
export function paintWarriorHurt(ctx: Ctx, hit: any, time: number, sheet: any, calm: boolean): void;
export function paintAscension(c: Ctx, p: { x: number; y: number }, t: number, front: boolean, calm: boolean, painters: any): void;
export function playWarriorSound(audio: AudioContext, kind: string, index?: number, critical?: boolean): void;
export function makeLootPainters(
  c: Ctx,
  calm: { checked: boolean },
): {
  glow(x: number, y: number, rx: number, ry: number, color: string, opacity?: number): void;
  poly(points: Pt[], color: any, edge?: string, width?: number): void;
  star(x: number, y: number, r: number, color: string): void;
  icon(i: number, x: number, y: number, s: number, angle?: number): void;
  beacon(x: number, y: number, t: number, alpha: number): void;
  label(text: string, x: number, y: number, color: any, size: number): void;
};

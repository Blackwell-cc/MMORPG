// ภาพโล่แตกและสตันรอบตัวมอน (แชมป์ · G6.23/G6.10 · 15 ธ.ค. 2026 · ทดลองเล่น)
// ตัววาดเป็นของ Codex ที่คัดไบต์ตรง (codex/youngleaf/youngleaf-break/break-fx.mjs) · ตำแหน่งและขนาดตาม previews/youngleaf-hunt/paint.mjs
// เล่นเฉพาะเมื่อห้องยืนยันว่าโล่แตก/สตันแล้ว (ไม่มีภาพโล่ตอนปกติ)
import { breakFX } from "./codex/youngleaf/youngleaf-break/break-fx.mjs";
import type { StunLook } from "./youngleaf-look.ts";

const REDUCED = typeof matchMedia === "function" ? matchMedia("(prefers-reduced-motion: reduce)") : undefined;
export const calmNow = (): boolean => REDUCED?.matches ?? false;

/**
 * วาดชั้นหลังหรือชั้นหน้าของภาพโล่แตก · (x, footY) = เท้ามอน หน่วยเดโม · height = ความสูงตัว (หน่วยเดโม)
 * ภาพของ Codex อยู่ในพื้นที่สูง 100 หน่วย ศูนย์กลางที่กลางตัว: ย่อ/ขยาย max(0.75, height / 95) วางที่ 52% ของความสูง
 */
export function paintBreak(ctx: CanvasRenderingContext2D, x: number, footY: number, height: number, stun: StunLook, layer: "back" | "front"): void {
  const z = Math.max(0.75, height / 95);
  ctx.save();
  ctx.translate(x, footY - height * 0.52);
  ctx.scale(z, z);
  breakFX(ctx, stun.age, stun.duration, 0, layer, calmNow());
  ctx.restore();
}

/**
 * ภาพแตกช่วงระเบิด (1.1 วินาทีแรก) หนักที่สุด (วัด ~3 ms ต่อตัวที่ขนาดเต็ม) จึงเล่นพร้อมกันได้ไม่เกิน BURST_CAP ตัว
 * ตัวที่แตกเกินโควตาข้ามไปช่วงดาววนทันที (ยังเห็นว่าสตัน) · จองตอนได้ HitEvent ที่โล่แตก ไม่สลับไปมาระหว่างเฟรม
 */
export const BURST_CAP = 3;
const bursts = new Map<string, number>();
export function claimBurst(id: string, nowMs: number, lengthMs = 1100): boolean {
  for (const [k, until] of bursts) if (until <= nowMs) bursts.delete(k);
  if (bursts.size >= BURST_CAP && !bursts.has(id)) return false;
  bursts.set(id, nowMs + lengthMs);
  return true;
}

/** ป้ายระหว่างสตัน: โบนัสและเวลาที่เหลือ ("+35%  ·  0.8 วิ") ตาม paint.mjs */
export function stunTitle(bonusPct: number, leftMs: number): string {
  return `+${bonusPct}%  ·  ${(Math.max(0, leftMs) / 1000).toFixed(1)} วิ`;
}

// (G2.21) แป้นวงกลมเดิน: จุดที่นิ้วอยู่ → ทิศเดินยาว 1 · ไม่มี DOM · เจ้าของไฟล์: แชมป์
// ทิศที่ได้ไปทางเดียวกับ WASD (InputSender) เซิร์ฟเวอร์ยังเป็นผู้ตัดสินตำแหน่ง
import type { Vec2 } from "./input.ts";

export const STICK = {
  /** ลากห่างจุดกลางไม่ถึงเท่านี้ = ยังไม่เดิน (px) */
  dead: 10,
  /** ปุ่มกลางเลื่อนได้ไกลสุด ลากเกินนี้ฐานตามนิ้วไป (px) */
  radius: 52,
  /** ทิศแบ่ง 32 ส่วน: นิ้วสั่นนิดเดียวไม่ส่งทิศใหม่ */
  steps: 32,
} as const;

const ZERO: Vec2 = { x: 0, y: 0 };

/** ทิศจากระยะที่ลาก · อยู่ในช่องเดิมที่เกินครึ่งช่องไม่มาก = คงทิศเดิม */
export function stickDir(dx: number, dy: number, last?: Vec2): Vec2 {
  if (!(Math.hypot(dx, dy) >= STICK.dead)) return ZERO;
  const size = (Math.PI * 2) / STICK.steps;
  const angle = Math.atan2(dy, dx);
  if (last && (last.x !== 0 || last.y !== 0)) {
    const off = Math.atan2(Math.sin(angle - Math.atan2(last.y, last.x)), Math.cos(angle - Math.atan2(last.y, last.x)));
    if (Math.abs(off) < size * 0.75) return last;
  }
  const a = Math.round(angle / size) * size;
  const round = (v: number) => Math.round(v * 1000) / 1000 || 0;
  return { x: round(Math.cos(a)), y: round(Math.sin(a)) };
}

/** แป้นเดินหนึ่งอัน · รับนิ้วครั้งละนิ้ว นิ้วอื่นไม่แทรก */
export class TouchStick {
  private finger: number | undefined;
  private base: Vec2 = ZERO;
  private knobAt: Vec2 = ZERO;
  private now: Vec2 = ZERO;

  get dir(): Vec2 {
    return this.now;
  }
  get held(): boolean {
    return this.finger !== undefined;
  }
  /** กลางฐานบนจอ */
  get center(): Vec2 {
    return this.base;
  }
  /** ปุ่มกลางห่างจากฐาน */
  get knob(): Vec2 {
    return this.knobAt;
  }

  down(id: number, x: number, y: number): boolean {
    if (this.finger !== undefined) return false;
    this.finger = id;
    this.base = { x, y };
    this.knobAt = this.now = ZERO;
    return true;
  }

  move(id: number, x: number, y: number): void {
    if (id !== this.finger) return;
    let dx = x - this.base.x;
    let dy = y - this.base.y;
    const d = Math.hypot(dx, dy);
    if (d > STICK.radius) {
      // ฐานตามนิ้ว: กลับทิศได้ทันที ไม่ต้องลากกลับไกล
      const k = STICK.radius / d;
      this.base = { x: x - dx * k, y: y - dy * k };
      dx *= k;
      dy *= k;
    }
    this.knobAt = { x: dx, y: dy };
    this.now = stickDir(dx, dy, this.now);
  }

  up(id: number): void {
    if (id === this.finger) this.cancel();
  }

  /** นิ้วหลุดจอ สลับแอป หมุนจอ หน้าต่างเปิด ย้ายแมพ: หยุดทันที ต้องแตะใหม่ */
  cancel(): void {
    this.finger = undefined;
    this.knobAt = this.now = ZERO;
  }
}

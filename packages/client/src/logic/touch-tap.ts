// (G2.21) นิ้วบนฉาก: แตะ กดค้าง หรือสองนิ้วซูมกล้อง · ไม่มี DOM · เจ้าของไฟล์: แชมป์

export const TAP = {
  /** ขยับเกินนี้ = ไม่ใช่แตะ (px) */
  slop: 14,
  /** กดค้างนานเท่านี้ = เมนูผู้เล่น (ms) */
  holdMs: 450,
  /** สองนิ้วห่างขึ้นหรือลงเท่านี้ต่อหนึ่งขั้นซูม (px) */
  pinchStep: 36,
} as const;

export type TapResult = { kind: "tap" | "hold"; x: number; y: number } | { kind: "zoom"; steps: number };

interface Finger { x0: number; y0: number; x: number; y: number; at: number }

export class TouchTaps {
  private readonly fingers = new Map<number, Finger>();
  /** นิ้วชุดนี้ใช้ไปแล้ว (ลาก ซูม หรือกดค้าง): ปล่อยแล้วไม่นับเป็นแตะ */
  private spent = false;
  private spread = 0;

  down(id: number, x: number, y: number, now: number): void {
    if (this.fingers.size === 0) this.spent = false;
    this.fingers.set(id, { x0: x, y0: y, x, y, at: now });
    if (this.fingers.size > 1) {
      this.spent = true;
      this.spread = this.gap();
    }
  }

  move(id: number, x: number, y: number): TapResult | undefined {
    const f = this.fingers.get(id);
    if (!f) return undefined;
    f.x = x;
    f.y = y;
    if (Math.hypot(x - f.x0, y - f.y0) > TAP.slop) this.spent = true;
    if (this.fingers.size !== 2) return undefined;
    const steps = Math.trunc((this.gap() - this.spread) / TAP.pinchStep);
    if (steps === 0) return undefined;
    this.spread += steps * TAP.pinchStep;
    return { kind: "zoom", steps };
  }

  up(id: number): TapResult | undefined {
    const f = this.fingers.get(id);
    this.fingers.delete(id);
    return f && !this.spent ? { kind: "tap", x: f.x, y: f.y } : undefined;
  }

  /** เรียกทุกเฟรม: กดค้างครบเวลา */
  tick(now: number): TapResult | undefined {
    if (this.spent || this.fingers.size !== 1) return undefined;
    const [f] = this.fingers.values();
    if (!f || now - f.at < TAP.holdMs) return undefined;
    this.spent = true;
    return { kind: "hold", x: f.x, y: f.y };
  }

  cancel(): void {
    this.fingers.clear();
    this.spent = true;
  }

  private gap(): number {
    const [a, b] = this.fingers.values();
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  }
}

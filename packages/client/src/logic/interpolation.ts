// เลื่อนผู้เล่นอื่นและมอนอย่างนุ่มนวล: เก็บตำแหน่งที่ได้จากเซิร์ฟเวอร์พร้อมเวลาที่ได้รับ
// แล้ววาดย้อนหลังเล็กน้อย (interpDelayMs) โดยเฉลี่ยระหว่างสองจุดที่ใกล้ที่สุด

interface Sample {
  t: number;
  x: number;
  y: number;
}

export interface SnapshotBufferOptions {
  /** ระยะห่างปกติระหว่างข้อมูลสองชุดจากเซิร์ฟเวอร์ */
  nominalIntervalMs: number;
  /** เก็บข้อมูลย้อนหลังเท่านี้ */
  keepMs: number;
}

const DEFAULTS: SnapshotBufferOptions = { nominalIntervalMs: 50, keepMs: 1000 };

export class SnapshotBuffer {
  private samples: Sample[] = [];
  private readonly opts: SnapshotBufferOptions;

  constructor(opts: Partial<SnapshotBufferOptions> = {}) {
    this.opts = { ...DEFAULTS, ...opts };
  }

  /** ใส่ตำแหน่งใหม่ (เรียกเฉพาะตอนค่าเปลี่ยน) */
  push(t: number, x: number, y: number): void {
    const last = this.samples[this.samples.length - 1];
    if (last && t <= last.t) {
      last.x = x;
      last.y = y;
      return;
    }
    // ยืนนิ่งนานแล้วเพิ่งเริ่มขยับ: ใส่จุดเดิมไว้ก่อนหนึ่งจังหวะ
    // ไม่อย่างนั้นจะเฉลี่ยข้ามช่วงที่ยืนนิ่งทั้งหมด แล้วเห็นตัวไหลช้า ๆ ผิดความจริง
    if (last && t - last.t > this.opts.nominalIntervalMs * 2) {
      this.samples.push({ t: t - this.opts.nominalIntervalMs, x: last.x, y: last.y });
    }
    this.samples.push({ t, x, y });
    const cutoff = t - this.opts.keepMs;
    while (this.samples.length > 2 && this.samples[1]!.t < cutoff) this.samples.shift();
  }

  /** ตำแหน่ง ณ เวลา t ก่อนข้อมูลแรกใช้จุดแรก หลังข้อมูลล่าสุดค้างที่จุดล่าสุด */
  sample(t: number): { x: number; y: number } | undefined {
    const s = this.samples;
    if (s.length === 0) return undefined;
    const first = s[0]!;
    if (t <= first.t) return { x: first.x, y: first.y };
    for (let i = s.length - 1; i > 0; i--) {
      const a = s[i - 1]!;
      const b = s[i]!;
      if (t >= a.t) {
        if (t >= b.t) return { x: b.x, y: b.y };
        const k = (t - a.t) / (b.t - a.t);
        return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
      }
    }
    return { x: first.x, y: first.y };
  }

  /**
   * เส้นตำแหน่งที่วาดตั้งแต่เวลา from ถึง to: จุดที่ from, ข้อมูลจริงทุกจุดในช่วง (จุดเลี้ยว), จุดที่ to
   * (ลูกทีม ง รอบ 11 ใช้ทำทางของภาพท่าพุ่งคนอื่น) · to < from หรือไม่มีข้อมูล = []
   */
  between(from: number, to: number): Array<{ x: number; y: number }> {
    if (!(to >= from)) return [];
    const a = this.sample(from);
    if (!a) return [];
    const out = [a];
    for (const s of this.samples) if (s.t > from && s.t < to) out.push({ x: s.x, y: s.y });
    if (to > from) out.push(this.sample(to)!);
    return out;
  }

  /** ล้างแล้วเริ่มที่ตำแหน่งนี้ (ใช้ตอนเห็นครั้งแรกหรือวาร์ป) */
  reset(t: number, x: number, y: number): void {
    this.samples = [{ t, x, y }];
  }

  get length(): number {
    return this.samples.length;
  }
}

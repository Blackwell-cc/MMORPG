// ตัววัดความลื่น: เก็บเวลาแต่ละเฟรมย้อนหลังช่วงหนึ่ง แล้วสรุป FPS เฉลี่ย และเวลาเฟรมช้าสุด 5% (p95)
// ฟังก์ชันล้วน ไม่แตะจอ · กล่องบนจอ (?fps=1) และสคริปต์ทดสอบ (__upclass.stats()) อ่านจากตัวนี้

export interface FrameSummary {
  /** จำนวนเฟรมในช่วงที่วัด */
  frames: number;
  /** ช่วงเวลาที่วัดจริง มิลลิวินาที */
  spanMs: number;
  /** เฟรมต่อวินาทีเฉลี่ย = จำนวนเฟรม ÷ เวลารวม */
  avgFps: number;
  /** 95% ของเฟรมใช้เวลาไม่เกินนี้ (ms) · ค่ายิ่งต่ำยิ่งลื่น 60 FPS = 16.7 */
  p95Ms: number;
  /** เฟรมที่ช้าที่สุดในช่วงนี้ (ms) */
  worstMs: number;
}

/** เปอร์เซ็นไทล์แบบปัดขึ้น (nearest-rank) ของรายการที่เรียงแล้ว */
export function percentile(sorted: readonly number[], p: number): number {
  if (sorted.length === 0) return 0;
  const rank = Math.ceil((p / 100) * sorted.length);
  return sorted[Math.min(sorted.length, Math.max(1, rank)) - 1]!;
}

export class FrameStats {
  private readonly times: number[] = [];
  private total = 0;

  /** windowMs = สรุปจากเฟรมย้อนหลังไม่เกินเท่านี้ */
  constructor(private readonly windowMs = 10_000) {}

  /** เพิ่มเวลา 1 เฟรม (ms ตั้งแต่เฟรมก่อน) ค่าที่ไม่ใช่ตัวเลขบวกไม่นับ */
  push(frameMs: number): void {
    if (!Number.isFinite(frameMs) || frameMs <= 0) return;
    this.times.push(frameMs);
    this.total += frameMs;
    while (this.times.length > 1 && this.total - this.times[0]! >= this.windowMs) this.total -= this.times.shift()!;
  }

  reset(): void {
    this.times.length = 0;
    this.total = 0;
  }

  summary(): FrameSummary {
    const n = this.times.length;
    if (n === 0) return { frames: 0, spanMs: 0, avgFps: 0, p95Ms: 0, worstMs: 0 };
    const sorted = [...this.times].sort((a, b) => a - b);
    return {
      frames: n,
      spanMs: this.total,
      avgFps: (n * 1000) / this.total,
      p95Ms: percentile(sorted, 95),
      worstMs: sorted[n - 1]!,
    };
  }
}

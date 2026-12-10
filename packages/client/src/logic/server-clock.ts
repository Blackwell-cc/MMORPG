// ประมาณเวลาเซิร์ฟเวอร์จาก state.serverTime เพื่อวาดวงเตือนให้เต็มพอดีตอน resolvesAt
// ห้องยังไม่ได้ใช้ defineInput() ของ Colyseus จึงใช้ room.clock ไม่ได้ ต้องประมาณเอง
// หลักคิด: ค่า serverTime มาถึงช้ากว่าความจริงเสมอ (ต้องเดินทางผ่านเน็ต)
// ค่าต่าง (serverTime - เวลาเครื่องเรา) ที่ "มากที่สุด" จึงใกล้ความจริงที่สุด
// ใช้ค่ามากที่สุดแล้วค่อย ๆ ลดลงช้า ๆ เผื่อนาฬิกาสองฝั่งเดินไม่เท่ากัน

export interface ServerClockOptions {
  /** ลดค่าต่างลงกี่มิลลิวินาทีต่อวินาที เมื่อไม่มีตัวอย่างใหม่ที่ดีกว่า */
  decayMsPerSecond: number;
  /** ตัวอย่างที่ต่ำกว่าค่าปัจจุบันเกินนี้ แปลว่านาฬิกาเซิร์ฟเวอร์เปลี่ยนจริง ให้เริ่มใหม่ */
  resetBelowMs: number;
}

const DEFAULTS: ServerClockOptions = { decayMsPerSecond: 2, resetBelowMs: 1500 };

export class ServerClock {
  private offset: number | undefined;
  private lastServerTime = Number.NaN;
  private lastObservedAt = 0;
  private readonly opts: ServerClockOptions;

  constructor(opts: Partial<ServerClockOptions> = {}) {
    this.opts = { ...DEFAULTS, ...opts };
  }

  /** ป้อน state.serverTime ทุกครั้งที่อ่านสถานะ ค่าเดิมซ้ำจะถูกข้าม */
  observe(serverTime: number, localNow: number): void {
    if (!Number.isFinite(serverTime) || serverTime <= 0 || serverTime === this.lastServerTime) return;
    this.lastServerTime = serverTime;
    const sample = serverTime - localNow;
    if (this.offset === undefined) {
      this.offset = sample;
    } else {
      const elapsed = Math.max(0, localNow - this.lastObservedAt) / 1000;
      const decayed = this.offset - this.opts.decayMsPerSecond * elapsed;
      this.offset = sample < this.offset - this.opts.resetBelowMs ? sample : Math.max(sample, decayed);
    }
    this.lastObservedAt = localNow;
  }

  get ready(): boolean {
    return this.offset !== undefined;
  }

  /** ค่าต่างปัจจุบัน (เวลาเซิร์ฟเวอร์ - เวลาเครื่องเรา) */
  get offsetMs(): number {
    return this.offset ?? 0;
  }

  /** เวลาเซิร์ฟเวอร์โดยประมาณ ณ ตอนนี้ */
  now(localNow: number): number {
    return localNow + (this.offset ?? 0);
  }

  reset(): void {
    this.offset = undefined;
    this.lastServerTime = Number.NaN;
  }
}

/** สัดส่วนที่วงเตือนเต็มแล้ว 0 ถึง 1 */
export function telegraphProgress(serverNow: number, startedAt: number, resolvesAt: number): number {
  if (resolvesAt <= startedAt) return serverNow >= resolvesAt ? 1 : 0;
  const p = (serverNow - startedAt) / (resolvesAt - startedAt);
  return Math.min(1, Math.max(0, p));
}

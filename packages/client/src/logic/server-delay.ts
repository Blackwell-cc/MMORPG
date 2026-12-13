// ตำแหน่งในสถานะเซิร์ฟเวอร์ชุดหนึ่ง ตรงกับทางเดินของเราตรงไหน (ลูกทีม ง รอบ 10 แก้ตัวไถลกลับตอนหยุดเดิน)
//
// ทางของปุ่มเดินหนึ่งครั้ง:
//   ส่งปุ่ม → ถึงเซิร์ฟเวอร์ (ครึ่งรอบไปกลับ) → รอจังหวะถัดไป (0 ถึงหนึ่งจังหวะ)
//   → จังหวะนั้นเดินทีเดียวเต็มหนึ่งจังหวะ (เซิร์ฟเวอร์จึงเดินนำทางของเราไปก่อน เฉลี่ยครึ่งจังหวะ)
//   → สถานะรอรอบส่ง (patch) แล้วกลับมา (ครึ่งรอบไปกลับ) → รอเฟรมถัดไปของเรา
//
// เทียบกับเซิร์ฟเวอร์ด้วยสองค่า (LocalPredictor.reconcile):
//   lagMs  = ปุ่มที่ส่งก่อน (ตอนนี้ - lagMs) เซิร์ฟเวอร์ได้รับแล้ว = รอบไปกลับ + สถานะช้ากว่าปกติ + ส่วนคงที่ + หนึ่งเฟรม
//            (หนึ่งเฟรม: เฟรมที่ส่งปุ่ม ตัวเราเดินไปเต็มเฟรมทันที ทางเดินในประวัติจึงนำเวลาส่งปุ่มอยู่หนึ่งเฟรม)
//   leadMs = เซิร์ฟเวอร์เดินนำ = ครึ่งจังหวะ (คูณความเร็วเดินของเรา ณ ตอนนั้น)
// รอบไปกลับ: ping น้อยสุดของช่วงหลัง (ping แต่ละครั้งแกว่ง บางครั้งค้างเป็นร้อย ms ตอนเฟรมค้าง)
// สถานะช้ากว่าปกติ: (เวลาเครื่องเราตอนอ่าน - serverTime) ลบค่าน้อยสุดของช่วงหลัง = รอเฟรม เฟรมค้าง เน็ตกระตุก
//   (นาฬิกาสองเครื่องต่างกันคงที่ หักกันเองหมด · ไม่ใช้อายุจาก ServerClock: ช่วงเพิ่งเปิดหน้าฐานของมันยังขยับขึ้นเรื่อย ๆ
//    อายุเก่าที่คิดด้วยฐานเดิมจึงต่ำเกิน ทำให้ "ช้ากว่าปกติ" ใหญ่เกิน ตัวอย่างเริ่มเดินติดลบ)
// จังหวะ: ระยะห่างของ serverTime ที่เห็น (ค่ากลาง) · ปกติ 50 ms · นาฬิกา Windows หยาบทำให้เป็นราว 62 ms
// ส่วนคงที่ (hidden): สถานะรอรอบส่ง (รอบคำนวณกับรอบส่งของห้องเป็นตัวจับเวลาคนละตัว) และอื่น ๆ ที่วัดตรงไม่ได้
//   หาจากการเริ่มเดินจากที่นิ่ง: ส่งปุ่มตอน s · สถานะชุดแรกที่ตัวเราขยับมาถึงตอน a
//   a - s - rtt - ช้ากว่าปกติ = ส่วนคงที่ + เวลารอจังหวะ (สุ่ม 0 ถึงหนึ่งจังหวะ)
//   เวลารอจังหวะสุ่มเท่า ๆ กันใน 0 ถึงหนึ่งจังหวะ (T) · ตัวอย่างที่ k จากน้อยไปมากของ n ตัว คาดได้ = ส่วนคงที่ + T·k/(n+1)
//   → ใช้ตัวที่ราวหนึ่งในสี่จากล่าง ลบ T·k/(n+1) (ไม่ใช้ค่ากลาง: ช่วงเพิ่งเปิดหน้าเครื่องช้า ตัวอย่างพองขึ้นได้เป็นร้อย ms
//     ตัวที่พองอยู่ข้างบน ไม่ดึงค่านี้ · ตัวอย่างต่ำกว่าส่วนคงที่จริงเกิดยาก)
//
// สูตรเดิม (lag = rtt + 50 ไม่มี lead) ทำให้ตัวเรานำเซิร์ฟเวอร์ราว 50-70 ms (10-20 px ที่ 220 px/s)
// แล้วไถลกลับตอนหยุด · ที่ยังเหลือ: ปุ่มหยุดไปถึงตรงไหนของจังหวะ เครื่องเรารู้ไม่ได้ จึงคลาดได้ราวครึ่งจังหวะ
// (เซิร์ฟเวอร์จังหวะตรง 50 ms: ไม่เกินราว 5.5 px · นาฬิกา Windows จังหวะ 62 ms บางทีเดินสองจังหวะรวด: มากกว่านั้น)
import type { Vec2 } from "./input.ts";

export interface ServerDelayOptions {
  /** จังหวะเซิร์ฟเวอร์ตามกติกา (SERVER_TICK_MS) ใช้ก่อนเห็น serverTime พอ */
  tickMs: number;
  /** เซิร์ฟเวอร์ต้องนิ่งอย่างน้อยเท่านี้ก่อนเริ่มเดิน ตัวอย่างจึงใช้ได้ */
  restMs: number;
  /** รอบไปกลับ = ping น้อยสุดในช่วงนี้ */
  rttWindowMs: number;
  /** เก็บตัวอย่างการเริ่มเดินล่าสุดกี่ครั้ง */
  keepSamples: number;
  /** อายุสถานะปกติ = อายุน้อยสุดในช่วงนี้ */
  ageWindowMs: number;
}

export const SERVER_DELAY_DEFAULTS = (tickMs: number): ServerDelayOptions => ({
  tickMs,
  restMs: 150,
  rttWindowMs: 12_000,
  keepSamples: 11,
  ageWindowMs: 3_000,
});

/** ช่วงที่ใช้เทียบกับเซิร์ฟเวอร์ */
export interface CompareWindow {
  lagMs: number;
  leadMs: number;
}

const median = (xs: readonly number[]): number => {
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2;
};

export class ServerDelay {
  private lastPos: Vec2 | undefined;
  private lastMoveAt = Number.NEGATIVE_INFINITY;
  private walking = false;
  private start: { at: number; dir: Vec2; from: Vec2 } | undefined;
  private rtts: Array<{ at: number; ms: number }> = [];
  private ages: Array<{ at: number; ms: number }> = [];
  private lastAgeExtra = 0;
  private lastServerTime = Number.NaN;
  private readonly tickGaps: number[] = [];
  /** ตัวอย่างการเริ่มเดิน (ส่วนที่มองไม่เห็น + เวลารอจังหวะ) ล่าสุด */
  readonly samples: number[] = [];
  /** (ไว้ตรวจ) serverTime ใหม่ล่าสุด 40 ค่า กับเวลาเครื่องเราที่อ่านได้ · e2e ข้อ 14 ดูว่าเซิร์ฟเวอร์เดินจังหวะช้าตรงไหน */
  readonly ticks: Array<{ at: number; serverTime: number }> = [];

  constructor(private readonly opts: ServerDelayOptions) {}

  /** จังหวะเซิร์ฟเวอร์ที่เห็นจริง (ค่ากลางของระยะห่าง serverTime) */
  tickMs(): number {
    const t = this.opts.tickMs;
    if (this.tickGaps.length < 3) return t;
    return Math.min(2 * t, Math.max(0.8 * t, median(this.tickGaps)));
  }

  /** ส่วนคงที่ · ยังไม่มีตัวอย่าง = ครึ่งจังหวะ */
  hiddenMs(): number {
    const n = this.samples.length;
    if (n === 0) return this.tickMs() / 2;
    const k = Math.max(1, Math.round((n + 1) / 4));
    const kth = [...this.samples].sort((a, b) => a - b)[k - 1]!;
    return Math.max(0, kth - (this.tickMs() * k) / (n + 1));
  }

  /** รอบไปกลับที่ใช้: ping น้อยสุดในช่วง rttWindowMs (ยังไม่มี = 0) */
  rttMs(): number {
    let min = Number.POSITIVE_INFINITY;
    for (const r of this.rtts) min = Math.min(min, r.ms);
    return Number.isFinite(min) ? min : 0;
  }

  /** ช่วงที่ใช้เทียบสถานะชุดล่าสุดที่ observe · เรียกหลัง observe ของสถานะเดียวกัน · frameMs = ระยะเฟรมตอนนี้ */
  window(frameMs = 0): CompareWindow {
    const frame = Number.isFinite(frameMs) ? Math.min(Math.max(frameMs, 0), 50) : 0;
    return { lagMs: this.rttMs() + this.lastAgeExtra + this.hiddenMs() + frame, leadMs: this.tickMs() / 2 };
  }

  /** สถานะชุดล่าสุดช้ากว่าปกติเท่าไร (ms) */
  ageExtraMs(): number {
    return this.lastAgeExtra;
  }

  /** เราส่งทิศเดินใหม่ · เริ่มเดินจากที่นิ่ง (เซิร์ฟเวอร์ก็นิ่ง) = จับเวลาว่าเซิร์ฟเวอร์ตอบเมื่อไร */
  sent(dir: Vec2, now: number): void {
    const walking = dir.x !== 0 || dir.y !== 0;
    // หยุด หรือเปลี่ยนทิศก่อนเซิร์ฟเวอร์ตอบ: ตัวอย่างครั้งนี้ใช้ไม่ได้
    if (!walking || (this.start && (dir.x !== this.start.dir.x || dir.y !== this.start.dir.y))) this.start = undefined;
    else if (!this.walking && this.lastPos && now - this.lastMoveAt >= this.opts.restMs) {
      this.start = { at: now, dir: { x: dir.x, y: dir.y }, from: { ...this.lastPos } };
    }
    this.walking = walking;
  }

  /** ตัวเราขยับด้วยเหตุอื่น (พุ่ง ย้ายแมพ) ระหว่างรอ: ตัวอย่างครั้งนี้ใช้ไม่ได้ */
  cancel(): void {
    this.start = undefined;
  }

  /** ได้สถานะชุดใหม่ (อ่านตอน now): ตำแหน่งตัวเราบนเซิร์ฟเวอร์ · serverTime ของสถานะ · rttMs = ping ล่าสุด */
  observe(x: number, y: number, serverTime: number, now: number, rttMs: number): void {
    this.noteRtt(rttMs, now);
    this.noteTick(serverTime, now);
    this.lastAgeExtra = Number.isFinite(serverTime) && serverTime > 0 ? this.noteAge(now - serverTime, now) : 0;
    const last = this.lastPos;
    const moved = last !== undefined && Math.hypot(x - last.x, y - last.y) > 0.5;
    if (moved) {
      const s = this.start;
      if (s) {
        const along = (x - s.from.x) * s.dir.x + (y - s.from.y) * s.dir.y;
        if (along > 0) this.sample(now - s.at - this.lastAgeExtra - this.rttMs());
      }
      this.start = undefined;
      this.lastMoveAt = now;
    }
    this.lastPos = { x, y };
  }

  /** เข้าห้องใหม่: จังหวะของห้องใหม่ต่างจากเดิม เริ่มนับใหม่ */
  reset(): void {
    this.lastPos = undefined;
    this.lastMoveAt = Number.NEGATIVE_INFINITY;
    this.walking = false;
    this.start = undefined;
    this.rtts = [];
    this.ages = [];
    this.lastAgeExtra = 0;
    this.lastServerTime = Number.NaN;
    this.tickGaps.length = 0;
    this.samples.length = 0;
    this.ticks.length = 0;
  }

  private sample(ms: number): void {
    // เกินสามจังหวะ = เฟรมหรือเซิร์ฟเวอร์ค้างระหว่างรอ · ติดลบ = วัดผิด (เช่นยังไม่มี ping จริง) ไม่นับ
    if (!(ms >= -10 && ms <= 3 * this.opts.tickMs)) return;
    this.samples.push(Math.round(ms * 10) / 10);
    if (this.samples.length > this.opts.keepSamples) this.samples.shift();
  }

  private noteTick(serverTime: number, now: number): void {
    if (!Number.isFinite(serverTime) || serverTime <= 0 || serverTime === this.lastServerTime) return;
    const gap = serverTime - this.lastServerTime;
    this.lastServerTime = serverTime;
    this.ticks.push({ at: now, serverTime });
    if (this.ticks.length > 40) this.ticks.shift();
    if (!(gap > 0 && gap < 4 * this.opts.tickMs)) return;
    this.tickGaps.push(gap);
    if (this.tickGaps.length > 21) this.tickGaps.shift();
  }

  /** (เวลาเครื่องเรา - serverTime) เกินค่าน้อยสุดของช่วงหลังเท่าไร */
  private noteAge(ms: number, now: number): number {
    if (!Number.isFinite(ms)) return 0;
    this.ages.push({ at: now, ms });
    const cutoff = now - this.opts.ageWindowMs;
    while (this.ages.length > 1 && this.ages[0]!.at < cutoff) this.ages.shift();
    let min = ms;
    for (const a of this.ages) min = Math.min(min, a.ms);
    return Math.min(1_000, Math.max(0, ms - min));
  }

  private noteRtt(ms: number, now: number): void {
    if (!Number.isFinite(ms) || ms < 0) return;
    const last = this.rtts[this.rtts.length - 1];
    if (!last || last.ms !== ms || now - last.at >= 1_000) this.rtts.push({ at: now, ms });
    const cutoff = now - this.opts.rttWindowMs;
    while (this.rtts.length > 1 && this.rtts[0]!.at < cutoff) this.rtts.shift();
  }
}

// ---------- เวลาเฟรมของการเดินตัวเรา (ลูกทีม ง รอบ 13: e2e ข้อ 14 ไม่ผ่านบางรอบตอนเครื่องหนัก) ----------
// เซิร์ฟเวอร์เดินตามเวลาจริง ไม่ว่าเครื่องเราจะค้างหรือไม่ จึงต้องเดินตัวเราด้วยเวลาจริงเหมือนกัน:
// - delta ของ Phaser เกลี่ยเฟรมย้อนหลัง 10 เฟรม เฟรมค้าง 100 ms จึงค่อย ๆ นับเข้ามาทีละ 10 ms
//   ปล่อยปุ่มก่อนนับครบ = ตัวเราหยุดสั้นกว่าเซิร์ฟเวอร์ แล้วเลื่อนไปข้างหน้าตาม
// - เฟรมที่ปล่อยปุ่มค้าง: ปุ่มหยุดส่งออกไปตอนเฟรมนั้น เซิร์ฟเวอร์เดินต่อตลอดช่วงค้าง แต่ตัวเราหยุดที่ปลายเฟรมก่อน
//   ปกติส่วนนี้หักกันเองกับเฟรมแรกที่กดเดิน (เดินไปก่อนส่งปุ่มหนึ่งเฟรม) จึงเหลือเฉพาะส่วนที่ยาวกว่าเฟรมปกติ
// จำลอง (tools/e2e/check14-sim.mts): เฟรมค้างราว 1% ของเฟรม ข้อ 14 แบบ 8 ครั้ง ไม่ผ่าน 42% → 4% · แบบ 16 ครั้ง 29% → 0%

/** เวลาที่ใช้เดินตัวเราเฟรมนี้: เวลาจริงตั้งแต่เฟรมก่อน · เฟรมแรกหรือห่างเกิน maxMs (สลับแท็บ หลุด) ใช้ delta ของ Phaser */
export function ownStepMs(now: number, lastAt: number | undefined, delta: number, maxMs = 250): number {
  if (lastAt === undefined) return delta;
  const raw = now - lastAt;
  return raw >= 0 && raw <= maxMs ? raw : delta;
}

/** เฟรมที่ปล่อยปุ่มเดิน: เดินต่อทิศเดิมเท่าส่วนที่เฟรมนี้ยาวกว่าเฟรมปกติ (เซิร์ฟเวอร์ก็เดินช่วงนี้) */
export function releaseCreditMs(frameMs: number, usualMs: number, maxMs = 200): number {
  if (!Number.isFinite(frameMs) || !Number.isFinite(usualMs)) return 0;
  return Math.min(maxMs, Math.max(0, frameMs - usualMs));
}

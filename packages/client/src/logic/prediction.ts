// ตัวละครของเราขยับทันทีที่กดปุ่ม แล้วค่อย ๆ ปรับเข้าหาตำแหน่งที่เซิร์ฟเวอร์ยืนยัน
//
// ทำไมไม่ใช้ Predict/Reconciler ของ Colyseus 0.18: ตัวนั้นต้องให้ห้องเรียก defineInput()
// และส่งเลขลำดับคำขอที่ทำแล้วกลับมา ห้องตอนนี้รับ C2S.input แบบข้อความธรรมดาตามภาษากลางฉบับ 0
// จึงใช้วิธีเทียบกับ "ตำแหน่งของเราเองเมื่อราวหนึ่งรอบไปกลับก่อน" แทน:
//   ตำแหน่งที่เซิร์ฟเวอร์ส่งมาตอนนี้ คือผลของปุ่มที่เรากดเมื่อ (เวลาไปกลับ + หนึ่งจังหวะเซิร์ฟเวอร์) ที่แล้ว
//   ถ้าตำแหน่งนั้นต่างจากที่เราเคยทาย ก็ค่อย ๆ ขยับส่วนต่างนั้นเข้ามา
//   ต่างมากเกิน snapDistance ให้กระโดดไปเลย
// ถ้าวันหลังห้องส่งเลขลำดับคำขอล่าสุดกลับมา เปลี่ยนเป็นการเล่นซ้ำคำขอที่ยังไม่ยืนยันได้แม่นกว่านี้
import { normalize, type Vec2 } from "./input.ts";

export interface PredictorOptions {
  speed: number;
  bounds: { width: number; height: number };
  snapDistance: number;
  correctionRate: number;
  historyMs: number;
  deadZone: number;
}

interface HistoryPoint {
  t: number;
  x: number;
  y: number;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export class LocalPredictor {
  x = 0;
  y = 0;
  private history: HistoryPoint[] = [];
  private pending: Vec2 = { x: 0, y: 0 };
  private started = false;

  constructor(private readonly opts: PredictorOptions) {}

  get isStarted(): boolean {
    return this.started;
  }

  /** เริ่มใหม่ที่ตำแหน่งของเซิร์ฟเวอร์ (เข้าห้องครั้งแรก หรือเปลี่ยนห้อง) */
  reset(x: number, y: number, now: number): void {
    this.x = x;
    this.y = y;
    this.pending = { x: 0, y: 0 };
    this.history = [{ t: now, x, y }];
    this.started = true;
  }

  stop(): void {
    this.started = false;
    this.history = [];
    this.pending = { x: 0, y: 0 };
  }

  /**
   * เดินหนึ่งเฟรม dir เป็นทิศดิบจากปุ่ม
   * speedScale ตามกติกาเซิร์ฟเวอร์: ระหว่างฟันเดินช้าลง (PLAYER.attackMoveFactor) ตายอยู่ไม่เดิน (0)
   */
  step(dir: Vec2, dtMs: number, now: number, speedScale = 1): void {
    if (!this.started) return;
    const d = normalize(dir);
    const dt = Math.max(0, dtMs) / 1000;
    const speed = this.opts.speed * Math.max(0, speedScale);
    let nx = this.x + d.x * speed * dt;
    let ny = this.y + d.y * speed * dt;

    // ค่อย ๆ แก้ส่วนต่างที่ค้างอยู่ แบบลดลงเป็นสัดส่วนต่อเวลา จึงไม่ขึ้นกับเฟรมเรต
    const frac = 1 - Math.exp(-this.opts.correctionRate * dt);
    const ax = this.pending.x * frac;
    const ay = this.pending.y * frac;
    this.pending.x -= ax;
    this.pending.y -= ay;
    nx += ax;
    ny += ay;
    this.shiftHistory(ax, ay);

    this.x = clamp(nx, 0, this.opts.bounds.width);
    this.y = clamp(ny, 0, this.opts.bounds.height);
    this.history.push({ t: now, x: this.x, y: this.y });
    const cutoff = now - this.opts.historyMs;
    while (this.history.length > 2 && this.history[1]!.t < cutoff) this.history.shift();
  }

  /**
   * ได้ตำแหน่งจากเซิร์ฟเวอร์ lagMs คือเวลาตั้งแต่กดปุ่มจนผลกลับมา (ไปกลับ + จังหวะเซิร์ฟเวอร์)
   * คืนระยะคลาดที่วัดได้ ใช้ดูว่าทายแม่นแค่ไหน
   */
  reconcile(serverX: number, serverY: number, now: number, lagMs: number): number {
    if (!this.started) return 0;
    const then = this.positionAt(now - lagMs);
    const ex = serverX - then.x;
    const ey = serverY - then.y;
    const err = Math.hypot(ex, ey);
    if (err > this.opts.snapDistance) {
      this.x = clamp(this.x + ex, 0, this.opts.bounds.width);
      this.y = clamp(this.y + ey, 0, this.opts.bounds.height);
      this.shiftHistory(ex, ey);
      this.pending = { x: 0, y: 0 };
    } else if (err < this.opts.deadZone) {
      this.pending = { x: 0, y: 0 };
    } else {
      // แทนที่ (ไม่บวกสะสม) เพราะประวัติถูกเลื่อนตามส่วนที่แก้ไปแล้ว ค่าที่วัดใหม่จึงเป็นส่วนที่เหลือจริง
      this.pending = { x: ex, y: ey };
    }
    return err;
  }

  /** ตำแหน่งที่เราทายไว้ ณ เวลา t */
  positionAt(t: number): Vec2 {
    const h = this.history;
    if (h.length === 0) return { x: this.x, y: this.y };
    const first = h[0]!;
    if (t <= first.t) return { x: first.x, y: first.y };
    for (let i = h.length - 1; i > 0; i--) {
      const a = h[i - 1]!;
      const b = h[i]!;
      if (t >= a.t) {
        if (t >= b.t || b.t === a.t) return { x: b.x, y: b.y };
        const k = (t - a.t) / (b.t - a.t);
        return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
      }
    }
    return { x: first.x, y: first.y };
  }

  private shiftHistory(dx: number, dy: number): void {
    if (dx === 0 && dy === 0) return;
    for (const p of this.history) {
      p.x += dx;
      p.y += dy;
    }
  }
}

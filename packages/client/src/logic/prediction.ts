import { galeTrial } from "./gale-trial.ts";
// ตัวละครของเราขยับทันทีที่กดปุ่ม แล้วค่อย ๆ ปรับเข้าหาตำแหน่งที่เซิร์ฟเวอร์ยืนยัน
//
// ทำไมไม่ใช้ Predict/Reconciler ของ Colyseus 0.18: ตัวนั้นต้องให้ห้องเรียก defineInput()
// และส่งเลขลำดับคำขอที่ทำแล้วกลับมา ห้องตอนนี้รับ C2S.input แบบข้อความธรรมดาตามภาษากลางฉบับ 0
// จึงใช้วิธีเทียบกับ "ตำแหน่งของเราเองเมื่อ lagMs ก่อน" แทน (lagMs และ leadMs หาใน server-delay.ts):
//   ตำแหน่งที่เซิร์ฟเวอร์ส่งมาตอนนี้ คือผลของปุ่มที่เรากดถึงเมื่อ lagMs ที่แล้ว
//   บวกส่วนที่เซิร์ฟเวอร์เดินนำไปก่อน (จังหวะแรกเดินเต็มจังหวะทีเดียว) = ความเร็วเดิน ณ ตอนนั้น x leadMs
//   ถ้าตำแหน่งนั้นต่างจากที่เราเคยทาย ก็ค่อย ๆ ขยับส่วนต่างนั้นเข้ามา
//   ต่างมากเกิน snapDistance ให้กระโดดไปเลย
// ถ้าวันหลังห้องส่งเลขลำดับคำขอล่าสุดกลับมา เปลี่ยนเป็นการเล่นซ้ำคำขอที่ยังไม่ยืนยันได้แม่นกว่านี้
//
// ของกีดขวาง: เดินผ่าน moveBody กับโลกชนของแมพ (กติกาเดียวกับเซิร์ฟเวอร์) ชนแล้วไถลตามขอบ ไม่ทะลุ
// ไม่ให้โลกชนมาก็ชนแค่ขอบแมพเหมือนเดิม
import { emptyCollisionWorld, moveBody, pushOut, type CollisionWorld } from "@upclass/shared/rules/collision.ts";
import { normalize, type Vec2 } from "./input.ts";

export interface PredictorOptions {
  speed: number;
  /** ขอบแมพ ใช้เมื่อไม่ได้ให้ collision */
  bounds: { width: number; height: number };
  /** โลกชนของแมพและรัศมีตัว (PLAYER.bodyRadius) */
  collision?: { world: CollisionWorld; radius: number };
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

export class LocalPredictor {
  x = 0;
  y = 0;
  private history: HistoryPoint[] = [];
  private pending: Vec2 = { x: 0, y: 0 };
  /** (ไว้ตรวจ) ส่วนแก้ที่ใช้ไปแล้วรวมทั้งหมด (px) · e2e ข้อ 14 ดูว่าระหว่างเดินถูกดึงไปทางไหนเท่าไร */
  readonly corrected: Vec2 = { x: 0, y: 0 };
  private started = false;
  private world: CollisionWorld;
  private radius: number;

  constructor(private readonly opts: PredictorOptions) {
    this.world = opts.collision?.world ?? emptyCollisionWorld(opts.bounds.width, opts.bounds.height);
    this.radius = opts.collision?.radius ?? 0;
  }

  /** เปลี่ยนแมพ: ใช้โลกชนใหม่ ตำแหน่งที่ทายไว้ถูกดันออกจากของกีดขวางทันที */
  setWorld(world: CollisionWorld, radius = this.radius): void {
    this.world = world;
    this.radius = radius;
    if (this.started) this.place(this.x, this.y);
  }

  get isStarted(): boolean {
    return this.started;
  }

  /** (ไว้ตรวจ) ส่วนแก้ที่ยังค้างอยู่ (ค่อย ๆ ใช้ในเฟรมถัด ๆ ไป) */
  get pendingCorrection(): Vec2 {
    return { x: this.pending.x, y: this.pending.y };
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
    const pace = galeTrial && Math.hypot(dir.x,dir.y) < .65 ? .38 : 1;
    const speed = this.opts.speed * Math.max(0, speedScale) * pace;

    // ค่อย ๆ แก้ส่วนต่างที่ค้างอยู่ แบบลดลงเป็นสัดส่วนต่อเวลา จึงไม่ขึ้นกับเฟรมเรต
    const frac = 1 - Math.exp(-this.opts.correctionRate * dt);
    const ax = this.pending.x * frac;
    const ay = this.pending.y * frac;
    this.pending.x -= ax;
    this.pending.y -= ay;
    this.corrected.x += ax;
    this.corrected.y += ay;
    this.shiftHistory(ax, ay);

    // เดินกับส่วนที่แก้ไปพร้อมกันผ่านกติกาชน: ชนแล้วไถลตามขอบ ไม่ทะลุ ไม่ออกนอกแมพ
    const p = moveBody(this.world, this.x, this.y, d.x * speed * dt + ax, d.y * speed * dt + ay, this.radius);
    this.x = p.x;
    this.y = p.y;
    this.history.push({ t: now, x: this.x, y: this.y });
    const cutoff = now - this.opts.historyMs;
    while (this.history.length > 2 && this.history[1]!.t < cutoff) this.history.shift();
  }

  /**
   * ได้ตำแหน่งจากเซิร์ฟเวอร์ lagMs = ปุ่มที่กดก่อนเวลานี้เซิร์ฟเวอร์ได้รับแล้ว (ปุ่มหลังจากนั้นยังไม่ถึง)
   * leadMs = เซิร์ฟเวอร์เดินนำทางของเราไปเท่านี้ตามความเร็วเดิน ณ ตอนนั้น (0 = เทียบตำแหน่งตรง ๆ)
   * คืนระยะคลาดที่วัดได้ ใช้ดูว่าทายแม่นแค่ไหน
   */
  reconcile(serverX: number, serverY: number, now: number, lagMs: number, leadMs = 0): number {
    if (!this.started) return 0;
    const t = now - Math.max(0, lagMs);
    const then = this.positionAt(t);
    if (leadMs > 0) {
      const v = this.velocityAt(t);
      then.x += v.x * leadMs;
      then.y += v.y * leadMs;
    }
    const ex = serverX - then.x;
    const ey = serverY - then.y;
    const err = Math.hypot(ex, ey);
    if (err > this.opts.snapDistance) {
      this.place(this.x + ex, this.y + ey);
      this.corrected.x += ex;
      this.corrected.y += ey;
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

  /**
   * (ลูกทีม ก 14 ธ.ค. รอบ 19) ยืนนิ่งและต่างจากเซิร์ฟเวอร์น้อยกว่า deadZone: วางตัวตรงจุดของเซิร์ฟเวอร์เลย · ใช้ตอนเริ่มพุ่ง
   * ส่วนต่างเล็กกว่า deadZone ไม่ถูกแก้ตอนเดิน (กันตัวสั่น) แต่พุ่งชนมุมริมน้ำ ต่างกันไม่ถึง 1 px ก็ไถลคนละทางได้
   * (e2e 15c รอบ 18: เรา y 2080.0 เซิร์ฟเวอร์ y 2080.77 → ทายว่าหยุดที่ (4689.5, 2080) เซิร์ฟเวอร์ไถลไป (4669.5, 2096) ต่าง 25.6 px)
   * กำลังเดิน (ความเร็วไม่เป็นศูนย์) หรือต่างตั้งแต่ deadZone ขึ้นไป: ไม่ทำอะไร (การเทียบปกติดูแลเอง) · คืน true เมื่อวาง
   */
  settleTo(serverX: number, serverY: number, now: number): boolean {
    if (!this.started) return false;
    const ex = serverX - this.x;
    const ey = serverY - this.y;
    const err = Math.hypot(ex, ey);
    if (err === 0 || !(err < this.opts.deadZone)) return false;
    const v = this.velocityAt(now);
    if (v.x !== 0 || v.y !== 0) return false;
    this.x = serverX;
    this.y = serverY;
    this.corrected.x += ex;
    this.corrected.y += ey;
    this.shiftHistory(ex, ey);
    this.pending = { x: 0, y: 0 };
    return true;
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

  /**
   * ความเร็วเดินของเรา ณ เวลา t (px ต่อ ms) จากช่วงประวัติที่ครอบ t · ไม่รวมส่วนแก้ (ประวัติเลื่อนตามส่วนแก้ทั้งชุด)
   * ชนของแล้วช้าลงเองตามที่เดินได้จริง · ก่อนประวัติ = 0 · หลังประวัติล่าสุด = ช่วงสุดท้าย
   */
  velocityAt(t: number): Vec2 {
    const h = this.history;
    for (let i = h.length - 1; i > 0; i--) {
      const a = h[i - 1]!;
      const b = h[i]!;
      if (t >= a.t || i === 1) {
        if (t < a.t || b.t <= a.t) return { x: 0, y: 0 };
        return { x: (b.x - a.x) / (b.t - a.t), y: (b.y - a.y) / (b.t - a.t) };
      }
    }
    return { x: 0, y: 0 };
  }

  /** วางตัวที่จุดนี้ ถ้าซ้อนของกีดขวางหรือออกนอกแมพให้ดันออก */
  private place(x: number, y: number): void {
    const p = pushOut(this.world, x, y, this.radius);
    this.x = p.x;
    this.y = p.y;
  }

  private shiftHistory(dx: number, dy: number): void {
    if (dx === 0 && dy === 0) return;
    for (const p of this.history) {
      p.x += dx;
      p.y += dy;
    }
  }
}

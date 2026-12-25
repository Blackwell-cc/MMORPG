/**
 * (G5.91 แชมป์ 26 ธ.ค. 2026 · หัวหน้าสั่ง) เตรียมภาพที่จ่ายแค่ครั้งแรก "หลังจอเปิดแล้ว" ตอนเปลี่ยนอาชีพสด
 * คิวและงานเป็นชุดเดียวกับใต้จอโหลด (WarmQueue · art/first-use-warm.ts) ต่างแค่ที่วาด: แคนวาสที่ไม่แสดง (host.stage)
 * งานที่ทำที่นี่แล้วไม่ทำซ้ำใต้จอโหลดครั้งหน้า และกลับกัน
 *
 * - ตัวของอาชีพ (bodyReady): ขอทุกเฟรมที่หน้าเลือกอาชีพเปิดดูอาชีพนั้น หรือแสงกำลังรอ · ทำเฉพาะอาชีพที่ขอในเฟรมนั้น
 *   พร้อม = การ์ดจอรับงานแล้วและโลกวาดต่อได้อีก SETTLE_FRAMES เฟรม (ภาพค้างจบแล้ว จึงสลับชุด)
 *   ไม่เสร็จใน BODY_WAIT_MS = ไม่รอ (จ่ายตอนสลับเหมือนเดิม) แสงไม่ค้างเพราะงานนี้
 * - สกิลของอาชีพ (skillsOn): หลังข้อความจางหมด เฉพาะตอนว่าง (ฉากตัดสิน: ไม่สู้และยืนนิ่งครบ STAND_MS) · ใช้สกิลก่อนเตรียมเสร็จได้ตามเดิม
 *   ต้องยืนนิ่ง: ชิ้นเดียวทำให้การ์ดจอค้างได้ (วัดใต้จอโหลด Archer 100–700 ms) เดินอยู่จะเห็นเป็นจอกระตุก · ไม่เคยหยุด = จอโหลดครั้งหน้าทำแทน
 * - ครั้งละหนึ่งชิ้น: รอการ์ดจอรับชิ้นก่อน แล้วพัก QUIET_REST_MS เกมจึงได้เฟรมปกติคั่นทุกชิ้น
 */
import { WARM_FRAME_MS, type WarmJob, type WarmQueue } from "./first-use-warm.ts";

/** พักระหว่างชิ้น (ms) */
export const QUIET_REST_MS = 120;
/** ชิ้นสุดท้ายของตัวเสร็จแล้ว โลกต้องวาดได้อีกกี่เฟรมจึงนับว่าพร้อม */
export const SETTLE_FRAMES = 3;
/** รอวาดตัวนานสุดต่อการขอหนึ่งช่วง (ms) */
export const BODY_WAIT_MS = 1500;
/** ตัวเราอยู่กับที่นานเท่านี้จึงเตรียมภาพสกิล (ms) */
export const STAND_MS = 1500;
/** ไม่ได้ขอนานเท่านี้ = ช่วงใหม่ เริ่มนับเวลารอใหม่ (ms) */
const ASK_GAP_MS = 500;

/** ตัวเราอยู่กับที่มานานพอไหม (เดิน พุ่ง AUTO เดินตามคลิก = ขยับ) · เรียกทุกเฟรม */
export class StandStill {
  private x = Number.NaN;
  private y = Number.NaN;
  private since = 0;

  still(x: number, y: number, now: number): boolean {
    // เทียบกับจุดที่เริ่มยืน: ตำแหน่งที่แก้ตามเซิร์ฟเวอร์ไม่ถึงพิกเซลไม่นับเป็นการเดิน
    if (!(Math.hypot(x - this.x, y - this.y) < 1)) {
      this.x = x;
      this.y = y;
      this.since = now;
    }
    return now - this.since >= STAND_MS;
  }
}

export interface QuietHost<T> {
  /** ที่วาดของหนึ่งชิ้น (ล้างแล้ว) · undefined = ไม่มีแคนวาส */
  stage(): T | undefined;
  /** ส่งงานที่เพิ่งวาดให้การ์ดจอ */
  flush(): Promise<void>;
  /** ไม่มีงานแล้ว: คืนแคนวาส */
  idle(): void;
  /** ms */
  clock(): number;
}

interface Body {
  keys: readonly string[];
  since: number;
  askedAt: number;
  settled: number;
}

export class QuietWarm<T> {
  /** ฉากอนุญาตให้เตรียมสกิลตอนนี้ */
  skillsOn = false;
  private readonly bodies = new Map<string, Body>();
  private readonly skills = new Set<string>();
  private wanted: Body | undefined;
  private busy = false;
  private restUntil = 0;

  constructor(private readonly queue: WarmQueue<T>, private readonly host: QuietHost<T>) {}

  /** ขอวาดตัวของอาชีพนี้หนึ่งครั้งต่อหน้าเว็บ (เรียกซ้ำทุกเฟรมได้) · คืน true = สลับชุดได้ */
  bodyReady(cls: string, jobs: () => readonly WarmJob<T>[]): boolean {
    const now = this.host.clock();
    let body = this.bodies.get(cls);
    if (!body) {
      const made = jobs();
      this.queue.add(made);
      this.bodies.set(cls, body = { keys: made.map((j) => j.key), since: now, askedAt: now, settled: 0 });
    }
    if (now - body.askedAt > ASK_GAP_MS) body.since = now;
    body.askedAt = now;
    if (body.settled >= SETTLE_FRAMES) return true;
    this.wanted = body;
    return now - body.since >= BODY_WAIT_MS;
  }

  /** งานสกิลของอาชีพใหม่ (ชื่อที่คิวมีแล้วไม่เพิ่มซ้ำ) */
  addSkills(jobs: readonly WarmJob<T>[]): void {
    this.queue.add(jobs);
    for (const j of jobs) this.skills.add(j.key);
  }

  /** สกิลที่ยังไม่ได้เตรียม (ไว้ดูตอนพัฒนา) */
  skillsLeft(): number {
    let n = 0;
    for (const k of this.skills) if (!this.queue.isDone(k)) n++;
    return n;
  }

  /** ทุกเฟรมหลังโลกวาดเสร็จ เฉพาะตอนไม่มีจอโหลดบัง */
  frame(): void {
    const body = this.wanted;
    this.wanted = undefined;
    if (this.busy) return;
    if (body && body.keys.every((k) => this.queue.isDone(k))) {
      body.settled++;
      return;
    }
    const pick = body ? (key: string) => body.keys.includes(key) : this.skillsOn && this.skills.size > 0 ? (key: string) => this.skills.has(key) : undefined;
    const now = this.host.clock();
    if (now < this.restUntil) return;
    if (!pick || !this.queue.hasReady(pick)) return this.host.idle();
    const stage = this.host.stage();
    if (!stage) return;
    this.queue.step(stage, () => this.host.clock(), WARM_FRAME_MS, 1, pick);
    this.busy = true;
    const done = (): void => {
      this.busy = false;
      this.restUntil = this.host.clock() + QUIET_REST_MS;
    };
    void this.host.flush().then(done, done);
  }
}

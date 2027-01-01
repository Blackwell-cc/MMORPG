// พุ่ง (Shift) ฝั่งเกม · เจ้าของไฟล์: ลูกทีม ง (ควบคุม) เพิ่ม 13 ธันวาคม 2026
//
// เซิร์ฟเวอร์ (ลูกทีม ก · packages/server/src/rooms/dash.ts) ตัดสินการพุ่งจริง ฝั่งเกมแค่:
//  - ไม่ส่งคำขอตอนรู้ว่าเซิร์ฟเวอร์จะไม่รับ (ติดคูลดาวน์ ย้ายแมพ ล้มอยู่ เซิร์ฟเวอร์ยังไม่รองรับ)
//  - ทายการพุ่งไปก่อนทันทีที่กด ด้วยระยะ เวลา และกติกาชนเดียวกับเซิร์ฟเวอร์ (ตัวเราเลื่อนเร็วตามทิศพุ่ง)
//  - ระหว่างพุ่งและช่วงที่ผลยังเดินทางกลับมา ไม่เทียบตำแหน่งกับเซิร์ฟเวอร์ (จังหวะเริ่มต่างกันเล็กน้อย
//    ตอนเลื่อนเร็วทำให้คลาดหลายสิบพิกเซลชั่วคราว ถ้าแก้ตอนนั้นจะเห็นตัวกระตุก) หลังจากนั้นเทียบตามปกติ
//  - คูลดาวน์ที่แสดงใช้ค่าที่ทายไว้ แล้วเปลี่ยนเป็นค่าจากเซิร์ฟเวอร์ (PlayerView.dashReadyAt) เมื่อมาถึง
//
// แบบของเซิร์ฟเวอร์ที่ทายตาม: เริ่มพุ่งตอนคำขอถึง · ตำแหน่งตามเวลาที่ผ่านไป (ระยะ × เวลา/ระยะเวลา) ผ่าน moveBody
// · จังหวะ 50 ms ที่มีการพุ่งไม่เดินตามปุ่มเลยทั้งจังหวะ จึงเสียเวลาเดินราวหนึ่งจังหวะต่อการพุ่ง (ก่อนเริ่มและหลังจบ)
// ฝั่งเกมจึงหยุดเดินหลังพุ่งจบ walkPauseMs (ค่าเริ่ม 50 = หนึ่งจังหวะ) ให้ตำแหน่งตรงกันโดยเฉลี่ย
//
// เวลาทุกค่าในไฟล์นี้เป็นเวลาเครื่อง (performance.now()) ยกเว้นที่เขียนว่าเวลาเซิร์ฟเวอร์
import type { DashMessage } from "@upclass/shared";
import { normalize, type Vec2 } from "./input.ts";

export interface DashRules {
  distance: number;
  durationMs: number;
  cooldownMs: number;
}

export interface DashOptions {
  /** ส่งคำขอแล้วไม่เห็นผลภายในเวลานี้ เลิกใช้คูลดาวน์ที่ทายไว้ กลับไปเชื่อสถานะเซิร์ฟเวอร์ */
  pendingTimeoutMs: number;
  /** ไม่เทียบตำแหน่งต่ออีกเท่านี้หลังช่วงพุ่ง + เวลาไปกลับ (เผื่อจังหวะส่งสถานะ) */
  holdMarginMs: number;
  /** หยุดเดินหลังพุ่งจบเท่านี้ (เท่าเวลาเดินที่เซิร์ฟเวอร์เสียไปโดยเฉลี่ย) */
  walkPauseMs: number;
}

/** การพุ่งที่ฝั่งเกมกำลังเล่น (ทายไว้) */
export interface LocalDash {
  seq: number;
  /** ทิศยาว 1 */
  dir: Vec2;
  startAt: number;
  endAt: number;
  /** เซิร์ฟเวอร์ยืนยันแล้ว (dashUntil ในสถานะเปลี่ยน) */
  confirmed: boolean;
  /** เซิร์ฟเวอร์ปฏิเสธ (เหตุผล) */
  rejected?: string;
}

/**
 * หนึ่งเฟรมแบ่งเป็นช่วง ๆ ตามลำดับเวลา: เดินก่อนพุ่ง → พุ่ง → หยุดเดินหลังพุ่ง → เดินต่อ
 * ฉากเดินตัวเราทีละช่วง (ช่วงพุ่งใช้ dir ที่ความเร็วพุ่ง ช่วงหยุดไม่ขยับ ช่วงเดินใช้ทิศปุ่ม)
 */
export interface DashFrameSplit {
  beforeMs: number;
  dashMs: number;
  pauseMs: number;
  afterMs: number;
  dir: Vec2;
}

/** สิ่งที่ห้ามพุ่งตอนนี้ (ไม่ส่งคำขอ) */
export type DashBlock = "unsupported" | "cooldown" | "transfer" | "down" | "disconnected" | "no-direction" | "held";

/** เลือกทิศพุ่ง: ทิศที่กำลังเดิน (ปุ่มหรือคลิก) ถ้ายืนนิ่งใช้ทิศที่หัน · คืนทิศยาว 1 */
export function dashDirection(moving: Vec2, facing: number): Vec2 {
  if (moving.x !== 0 || moving.y !== 0) return normalize(moving);
  return { x: Math.cos(facing), y: Math.sin(facing) };
}

/** ความเร็วระหว่างพุ่ง พิกเซลต่อวินาที */
export function dashSpeed(rules: DashRules): number {
  return rules.durationMs > 0 ? (rules.distance * 1000) / rules.durationMs : 0;
}

const round4 = (v: number) => Math.round(v * 10_000) / 10_000;

export const DEFAULT_DASH_OPTIONS: DashOptions = { pendingTimeoutMs: 2500, holdMarginMs: 60, walkPauseMs: 50 };

export class DashControl {
  private seq = 0;
  /** เวลาที่พุ่งได้อีก (ทายไว้ตอนกด แล้วเปลี่ยนตามเซิร์ฟเวอร์) · -Infinity = พร้อม */
  private _readyAt = Number.NEGATIVE_INFINITY;
  private _active: LocalDash | undefined;
  /** ไม่เทียบตำแหน่งกับเซิร์ฟเวอร์ช่วง [holdFrom, holdUntil) */
  private holdFrom = Number.POSITIVE_INFINITY;
  private holdUntil = Number.NEGATIVE_INFINITY;
  /** dashUntil (เวลาเซิร์ฟเวอร์) ที่เห็นล่าสุด ใช้รู้ว่าเซิร์ฟเวอร์ยืนยันการพุ่งครั้งใหม่ */
  private seenDashUntil: number | undefined;
  /** คำขอที่ส่งแล้วยังไม่ได้ผล: หมดเวลานี้แล้วเชื่อค่าจากเซิร์ฟเวอร์แทน */
  private pendingUntil = Number.NEGATIVE_INFINITY;
  private readonly opts: DashOptions;

  constructor(
    readonly rules: DashRules,
    opts: Partial<DashOptions> = {},
  ) {
    this.opts = { ...DEFAULT_DASH_OPTIONS, ...opts };
  }

  get readyAt(): number {
    return this._readyAt;
  }

  get active(): LocalDash | undefined {
    return this._active;
  }

  get speed(): number {
    return dashSpeed(this.rules);
  }

  /** พร้อมพุ่ง (หมดคูลดาวน์) ณ เวลานี้ */
  ready(now: number): boolean {
    return now >= this._readyAt;
  }

  /** กำลังพุ่ง (ตามที่ทายไว้) */
  dashing(now: number): boolean {
    const a = this._active;
    return a !== undefined && now >= a.startAt && now < a.endAt;
  }

  /**
   * ขอพุ่งไปทาง dir (ยาวเท่าไรก็ได้ ไม่ใช่ 0) · lagMs = เวลาไปกลับ + หนึ่งจังหวะเซิร์ฟเวอร์ (ใช้กำหนดช่วงไม่เทียบตำแหน่ง)
   * คืนข้อความที่ต้องส่ง หรือ null เมื่อติดคูลดาวน์/ไม่มีทิศ (ไม่ส่งอะไร)
   */
  start(dir: Vec2, now: number, lagMs: number): DashMessage | null {
    const unit = normalize(dir);
    if (unit.x === 0 && unit.y === 0) return null;
    if (!this.ready(now)) return null;
    const seq = ++this.seq;
    const endAt = now + this.rules.durationMs;
    this._active = { seq, dir: unit, startAt: now, endAt, confirmed: false };
    this._readyAt = now + this.rules.cooldownMs;
    this.holdFrom = now;
    this.holdUntil = endAt + this.opts.walkPauseMs + Math.max(0, lagMs) + this.opts.holdMarginMs;
    this.pendingUntil = now + this.opts.pendingTimeoutMs;
    return { seq, dirX: round4(unit.x), dirY: round4(unit.y) };
  }

  /** แบ่งเฟรม [now - dtMs, now] เป็นช่วงเดินก่อนพุ่ง พุ่ง หยุดหลังพุ่ง และเดินต่อ (รวมกันเท่า dtMs) */
  split(now: number, dtMs: number): DashFrameSplit {
    const dt = Math.max(0, dtMs);
    const a = this._active;
    if (!a || dt === 0) return { beforeMs: dt, dashMs: 0, pauseMs: 0, afterMs: 0, dir: { x: 0, y: 0 } };
    if (now <= a.startAt) return { beforeMs: dt, dashMs: 0, pauseMs: 0, afterMs: 0, dir: a.dir };
    const from = now - dt;
    const pauseEnd = a.endAt + this.opts.walkPauseMs;
    // จุดแบ่งตามลำดับเวลา ตัดให้อยู่ในเฟรม: ก่อนพุ่ง | พุ่ง | หยุด | เดินต่อ
    const clampIn = (t: number) => Math.min(now, Math.max(from, t));
    const b1 = clampIn(a.startAt);
    const b2 = clampIn(a.endAt);
    const b3 = clampIn(pauseEnd);
    // พุ่งและหยุดจบแล้ว และเซิร์ฟเวอร์ยืนยันแล้ว: ไม่ต้องจำต่อ
    if (from >= pauseEnd && a.confirmed) this._active = undefined;
    return { beforeMs: b1 - from, dashMs: b2 - b1, pauseMs: b3 - b2, afterMs: now - b3, dir: a.dir };
  }

  /** ช่วงนี้ไม่ควรเทียบตำแหน่งตัวเรากับเซิร์ฟเวอร์ */
  holdReconcile(now: number): boolean {
    return now >= this.holdFrom && now < this.holdUntil;
  }

  /**
   * สถานะตัวเราจากเซิร์ฟเวอร์ทุกเฟรม · dashUntil/dashReadyAt เป็นเวลาเซิร์ฟเวอร์
   * toLocal แปลงเวลาเซิร์ฟเวอร์เป็นเวลาเครื่อง "ที่ถ้ากดตอนนั้น คำขอจะไปถึงเซิร์ฟเวอร์ตรงเวลานั้นพอดี"
   */
  observe(dashUntil: number, dashReadyAt: number, now: number, toLocal: (serverTime: number) => number): void {
    const first = this.seenDashUntil === undefined;
    const fresh = !first && dashUntil !== this.seenDashUntil && dashUntil > 0;
    this.seenDashUntil = dashUntil;
    const a = this._active;
    if (fresh && a && !a.confirmed && !a.rejected) {
      a.confirmed = true;
      this.pendingUntil = Number.NEGATIVE_INFINITY;
    }
    // ส่งคำขอไปแล้วยังไม่ได้ผล: ใช้คูลดาวน์ที่ทายไว้ก่อน (สถานะชุดที่มาถึงอาจยังเป็นของก่อนกด)
    if (now < this.pendingUntil) return;
    this._readyAt = dashReadyAt > 0 ? toLocal(dashReadyAt) : Number.NEGATIVE_INFINITY;
  }

  /**
   * เซิร์ฟเวอร์ไม่รับคำขอพุ่ง (requestId = String(seq) ตามสัญญาลูกทีม ก · ของคำขอเก่าที่ไม่ใช่ครั้งล่าสุดไม่สนใจ)
   * หยุดภาพพุ่งตรงนั้น แล้วให้การเทียบตำแหน่งดึงตัวกลับไปที่ที่เซิร์ฟเวอร์เห็นแบบนุ่ม
   * คูลดาวน์กลับไปใช้ค่าจากเซิร์ฟเวอร์ในเฟรมถัดไป · คืน true เมื่อเป็นการปฏิเสธการพุ่งครั้งล่าสุด
   */
  reject(reason: string, now: number, requestId?: string): boolean {
    const a = this._active;
    if (requestId !== undefined && a && requestId !== String(a.seq)) return false;
    if (a && !a.confirmed) {
      a.rejected = reason;
      a.endAt = Math.min(a.endAt, now);
      this._active = undefined;
    }
    this.holdUntil = Number.NEGATIVE_INFINITY;
    this.pendingUntil = Number.NEGATIVE_INFINITY;
    this._readyAt = Number.NEGATIVE_INFINITY;
    return true;
  }

  /** ย้ายแมพ/เปลี่ยนห้อง: ลืมการพุ่งที่เล่นอยู่ (คูลดาวน์มาจากสถานะห้องใหม่) · seq นับต่อ ไม่เริ่มใหม่ */
  reset(): void {
    this._active = undefined;
    this.holdFrom = Number.POSITIVE_INFINITY;
    this.holdUntil = Number.NEGATIVE_INFINITY;
    this.pendingUntil = Number.NEGATIVE_INFINITY;
    this.seenDashUntil = undefined;
    this._readyAt = Number.NEGATIVE_INFINITY;
  }
}

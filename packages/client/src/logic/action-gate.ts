// ตัดสินว่า "ตอนนี้ส่งคำขอโจมตีได้หรือยัง" และทายว่าเซิร์ฟเวอร์จะเริ่มท่าไหน (จังหวะคอมโบที่เท่าไร) เมื่อไร
//
// เซิร์ฟเวอร์รับคำขอที่มาถึงก่อนท่าเดิมจบได้ไม่เกิน inputBufferMs (เก็บไว้ 1 คำขอ แล้วเริ่มทันทีที่ท่าเดิมจบ)
// มาเร็วกว่านั้นจะตอบ "busy" · เราจึงส่งเมื่อคาดว่าคำขอจะไปถึงหลัง (เวลาที่ท่าเดิมจบ - sendEarlyMs)
// โดย sendEarlyMs น้อยกว่า inputBufferMs เผื่อเน็ตแกว่ง · ส่งได้ทีละ 1 คำขอที่ยังไม่มีคำตอบ
//
// เวลาทั้งหมดในไฟล์นี้เป็น "เวลาเซิร์ฟเวอร์" (ms) ฉากแปลงจากนาฬิกาเครื่องเองก่อนเรียก
// ค่าที่ยืนยันแล้วมาจาก ActionEvent ของเราเอง (startedAt + ความยาวท่าจากตารางท่า) เท่านั้น
import type { AttackKind } from "@upclass/shared";
import { getMove, type MoveDef } from "@upclass/shared/data/moves.ts";
import { nextComboIndex } from "@upclass/shared/rules/combat.ts";

export interface ActionGateConfig {
  basicMoveId: string;
  skillMoveId: string;
  /** จำนวนจังหวะคอมโบตีปกติ */
  comboStages: number;
  /** คลิกต่อภายในเวลานี้หลังจังหวะเดิมจบ ได้จังหวะถัดไป */
  comboWindowMs: number;
  /** ส่งคำขอให้ไปถึงก่อนท่าเดิมจบได้ไม่เกินเท่านี้ */
  sendEarlyMs: number;
}

export interface ActionPlan {
  kind: AttackKind;
  moveId: string;
  /** จังหวะคอมโบที่ทายไว้ (สกิลเป็น null) */
  comboIndex: number | null;
  move: MoveDef;
  /** เวลาเซิร์ฟเวอร์ที่ทายว่าท่าจะเริ่ม */
  startAt: number;
  /** ท่าจะเริ่มหลังคำขอไปถึงนานเท่านี้ (รอท่าเดิมจบ) */
  waitMs: number;
}

/** ท่าที่เซิร์ฟเวอร์ยืนยันแล้ว ส่วนที่ต้องใช้จาก ActionEvent */
export interface ConfirmedAction {
  requestId?: string;
  moveId: string;
  comboIndex?: number;
  startedAt: number;
}

export class ActionGate {
  private actionEndsAt = Number.NEGATIVE_INFINITY;
  private comboIndex: number | null = null;
  private comboEndsAt = Number.NEGATIVE_INFINITY;
  private skillReadyAt = Number.NEGATIVE_INFINITY;
  private outstanding: { requestId: string; plan: ActionPlan } | null = null;
  private lockedUntil = Number.NEGATIVE_INFINITY;

  constructor(private readonly cfg: ActionGateConfig) {}

  /**
   * ล้มหรือกำลังลุก: ห้ามส่งคำขอตีจนถึงเวลาเซิร์ฟเวอร์นี้ (+Infinity = จนกว่าจะบอกใหม่, -Infinity = ปลดล็อก)
   * ไม่มีช่วงส่งล่วงหน้าเหมือนท่าปกติ เพราะเซิร์ฟเวอร์ไม่เก็บคำขอไว้ระหว่างล้มหรือลุก
   */
  lockUntil(serverTime: number): void {
    this.lockedUntil = serverTime;
  }

  /** ตอนนี้ถูกล็อกเพราะล้มหรือลุกอยู่ */
  isLocked(arrival: number): boolean {
    return arrival < this.lockedUntil;
  }

  /** มีคำขอที่ยังรอคำตอบอยู่ */
  get waiting(): boolean {
    return this.outstanding !== null;
  }

  /** เวลาเซิร์ฟเวอร์ที่ท่าปัจจุบันจบ (ตามที่ยืนยันแล้ว) */
  get busyUntil(): number {
    return this.actionEndsAt;
  }

  /** สกิลพร้อมเมื่อไร รวมสกิลที่เพิ่งส่งไปแต่ยังไม่ได้คำตอบ */
  skillReadyAtServer(): number {
    const o = this.outstanding?.plan;
    if (o && o.kind === "skill") return Math.max(this.skillReadyAt, o.startAt + o.move.cooldownMs);
    return this.skillReadyAt;
  }

  /**
   * arrival = เวลาเซิร์ฟเวอร์ที่คาดว่าคำขอที่ส่งตอนนี้จะไปถึง
   * คืน null ถ้ายังไม่ควรส่ง
   */
  plan(kind: AttackKind, arrival: number): ActionPlan | null {
    if (this.outstanding) return null;
    if (this.isLocked(arrival)) return null;
    const readyAt = kind === "skill" ? Math.max(this.actionEndsAt, this.skillReadyAt) : this.actionEndsAt;
    if (arrival < readyAt - this.cfg.sendEarlyMs) return null;
    const startAt = Math.max(arrival, readyAt);
    if (kind === "basic") {
      const comboIndex = nextComboIndex({
        lastIndex: this.comboIndex,
        lastEndsAt: this.comboEndsAt,
        now: startAt,
        stageCount: this.cfg.comboStages,
        windowMs: this.cfg.comboWindowMs,
      });
      const move = getMove(this.cfg.basicMoveId, comboIndex);
      if (!move) return null;
      return { kind, moveId: move.moveId, comboIndex, move, startAt, waitMs: startAt - arrival };
    }
    const move = getMove(this.cfg.skillMoveId);
    if (!move) return null;
    return { kind, moveId: move.moveId, comboIndex: null, move, startAt, waitMs: startAt - arrival };
  }

  sent(requestId: string, plan: ActionPlan): void {
    this.outstanding = { requestId, plan };
  }

  /** ท่าของเราที่เซิร์ฟเวอร์ประกาศ (รวมท่าที่ไม่มี requestId เช่นหลังรีเฟรช) คืนท่าจากตาราง ถ้ารู้จัก */
  confirm(e: ConfirmedAction): MoveDef | undefined {
    if (this.outstanding && e.requestId === this.outstanding.requestId) this.outstanding = null;
    const move = getMove(e.moveId, e.comboIndex ?? 0);
    if (!move) return undefined;
    this.actionEndsAt = Math.max(this.actionEndsAt, e.startedAt + move.durationMs);
    if (e.moveId === this.cfg.basicMoveId) {
      this.comboIndex = e.comboIndex ?? 0;
      this.comboEndsAt = e.startedAt + move.durationMs;
    } else if (e.moveId === this.cfg.skillMoveId) {
      this.comboIndex = null;
      this.skillReadyAt = Math.max(this.skillReadyAt, e.startedAt + move.cooldownMs);
    }
    return move;
  }

  /** คำขอถูกปฏิเสธ หรือรอนานจนหมดเวลา: ปลดให้ส่งใหม่ได้ */
  drop(requestId: string): void {
    if (this.outstanding?.requestId === requestId) this.outstanding = null;
  }

  /** เปลี่ยนห้อง หรือเซิร์ฟเวอร์เปิดใหม่: นาฬิกาเดิมใช้ไม่ได้แล้ว */
  reset(): void {
    this.actionEndsAt = Number.NEGATIVE_INFINITY;
    this.comboIndex = null;
    this.comboEndsAt = Number.NEGATIVE_INFINITY;
    this.skillReadyAt = Number.NEGATIVE_INFINITY;
    this.outstanding = null;
    this.lockedUntil = Number.NEGATIVE_INFINITY;
  }
}

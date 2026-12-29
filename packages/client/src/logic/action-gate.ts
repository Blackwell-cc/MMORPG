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
import { eventRate, speedsUp } from "@upclass/shared/rules/attack-speed.ts";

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
  /** (G4.28) อัตราที่ทายไว้ (ตีไวล่าสุดจาก S2C.growth) · เวลาท่า = move ÷ rate · ท่าที่มีคูลดาวน์ = 1 */
  rate: number;
}

/** ท่าที่เซิร์ฟเวอร์ยืนยันแล้ว ส่วนที่ต้องใช้จาก ActionEvent */
export interface ConfirmedAction {
  requestId?: string;
  moveId: string;
  comboIndex?: number;
  startedAt: number;
  /** (G4.28) ActionEvent.rate · ไม่มี = 1 */
  rate?: number;
}

export class ActionGate {
  private actionEndsAt = Number.NEGATIVE_INFINITY;
  private comboIndex: number | null = null;
  private comboEndsAt = Number.NEGATIVE_INFINITY;
  /** (G5.19) คูลดาวน์แยกท่า: รหัสสกิล → เวลาเซิร์ฟเวอร์ที่ใช้ได้อีก (ตรงกับ skillReadyAt ของเซิร์ฟเวอร์) */
  private readonly skillReadyAt = new Map<string, number>();
  private outstanding: { requestId: string; plan: ActionPlan } | null = null;
  private lockedUntil = Number.NEGATIVE_INFINITY;
  /** (ลูกทีม ง 13 ธ.ค.) เวลาเซิร์ฟเวอร์ที่พุ่งล่าสุดตัดท่า: ท่าที่เริ่มก่อนนี้จบไม่เกินเวลานี้ */
  private cutAt = Number.NEGATIVE_INFINITY;
  /** (G4.28) ตีไวของเราตาม S2C.growth ล่าสุด: ใช้ทายท่าที่ยังไม่ได้คำตอบเท่านั้น เวลาที่ยืนยันแล้วมาจาก ActionEvent.rate */
  private rate = 1;

  constructor(private readonly cfg: ActionGateConfig) {}
  private assassin = false;
  setAssassin(enabled: boolean): void { this.assassin = enabled; }

  /** (G4.28) attackSpeedPct ÷ 100 จาก S2C.growth ล่าสุด */
  setRate(rate: number): void {
    this.rate = Number.isFinite(rate) && rate > 0 ? rate : 1;
  }

  /** เวลาเซิร์ฟเวอร์ที่ท่านี้จบจริง: ตามตารางท่า หรือเร็วกว่าถ้าถูกพุ่งตัด */
  endOf(e: Pick<ConfirmedAction, "startedAt" | "rate">, move: MoveDef): number {
    const end = e.startedAt + move.durationMs / eventRate(e);
    return e.startedAt <= this.cutAt ? Math.min(end, this.cutAt) : end;
  }

  /**
   * (ลูกทีม ง 13 ธ.ค.) พุ่ง: เซิร์ฟเวอร์ (ลูกทีม ก) จบท่าปัจจุบันตอนคำขอพุ่งไปถึง และทิ้งคำขอตีที่รอคิวโดยไม่ตอบอะไร
   * arrival = เวลาเซิร์ฟเวอร์ที่คาดว่าคำขอพุ่งไปถึง · คืน requestId ของคำขอตีที่คาดว่าถูกทิ้ง (ฉากลืมภาพที่ยังรอเล่น)
   * ไม่ทิ้งเองจะรอคำตอบที่ไม่มีวันมาจนหมดเวลา และตีต่อไม่ได้ระหว่างนั้น
   */
  cutForDash(arrival: number): string | undefined {
    this.cutAt = arrival;
    this.actionEndsAt = Math.min(this.actionEndsAt, arrival);
    const o = this.outstanding;
    if (!o || o.plan.startAt <= arrival) return undefined;
    this.outstanding = null;
    return o.requestId;
  }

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

  /** สกิลนี้พร้อมเมื่อไร (ไม่ระบุ = ดาบกวาด) รวมสกิลที่เพิ่งส่งไปแต่ยังไม่ได้คำตอบ */
  skillReadyAtServer(skillId: string = this.cfg.skillMoveId): number {
    const ready = this.skillReadyAt.get(skillId) ?? Number.NEGATIVE_INFINITY;
    const o = this.outstanding?.plan;
    if (o && o.kind === "skill" && o.moveId === skillId) return Math.max(ready, o.startAt + o.move.cooldownMs);
    return ready;
  }

  /**
   * arrival = เวลาเซิร์ฟเวอร์ที่คาดว่าคำขอที่ส่งตอนนี้จะไปถึง · skillId = สกิลที่กด (ไม่ระบุ = ดาบกวาด)
   * คืน null ถ้ายังไม่ควรส่ง
   */
  plan(kind: AttackKind, arrival: number, skillId: string = this.cfg.skillMoveId): ActionPlan | null {
    if (this.outstanding) return null;
    if (this.isLocked(arrival)) return null;
    const readyAt = kind === "skill" ? Math.max(this.actionEndsAt, this.skillReadyAt.get(skillId) ?? Number.NEGATIVE_INFINITY) : this.actionEndsAt;
    if (arrival < readyAt - this.cfg.sendEarlyMs) return null;
    const startAt = Math.max(arrival, readyAt);
    if (kind === "basic") {
      const comboIndex = nextComboIndex({
        lastIndex: this.comboIndex,
        lastEndsAt: this.comboEndsAt,
        now: startAt,
        stageCount: this.assassin ? 1 : this.cfg.comboStages,
        windowMs: this.cfg.comboWindowMs,
      });
      const move = getMove(this.assassin ? "assassin.basic" : this.cfg.basicMoveId, comboIndex);
      if (!move) return null;
      return { kind, moveId: move.moveId, comboIndex, move, startAt, waitMs: startAt - arrival, rate: this.rate };
    }
    const move = getMove(skillId);
    if (!move || move.moveId === this.cfg.basicMoveId) return null;
    return { kind, moveId: move.moveId, comboIndex: null, move, startAt, waitMs: startAt - arrival, rate: speedsUp(kind, move) ? this.rate : 1 };
  }

  sent(requestId: string, plan: ActionPlan): void {
    this.outstanding = { requestId, plan };
  }

  /** ท่าของเราที่เซิร์ฟเวอร์ประกาศ (รวมท่าที่ไม่มี requestId เช่นหลังรีเฟรช) คืนท่าจากตาราง ถ้ารู้จัก */
  confirm(e: ConfirmedAction): MoveDef | undefined {
    if (this.outstanding && e.requestId === this.outstanding.requestId) this.outstanding = null;
    const move = getMove(e.moveId, e.comboIndex ?? 0);
    if (!move) return undefined;
    this.actionEndsAt = Math.max(this.actionEndsAt, this.endOf(e, move));
    if (e.moveId === this.cfg.basicMoveId || e.moveId === "assassin.basic") {
      this.comboIndex = e.comboIndex ?? 0;
      this.comboEndsAt = e.startedAt + move.durationMs / eventRate(e);
    } else {
      // (G5.19) สกิลทุกท่า: คูลดาวน์ของท่านั้นนับจากเวลาเริ่ม (เซิร์ฟเวอร์ตั้งที่ startAttack)
      this.comboIndex = null;
      this.skillReadyAt.set(e.moveId, Math.max(this.skillReadyAt.get(e.moveId) ?? Number.NEGATIVE_INFINITY, e.startedAt + move.cooldownMs));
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
    this.skillReadyAt.clear();
    this.outstanding = null;
    this.lockedUntil = Number.NEGATIVE_INFINITY;
    this.cutAt = Number.NEGATIVE_INFINITY;
  }
}

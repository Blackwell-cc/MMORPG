// Dash ฝั่งเซิร์ฟเวอร์ ใช้ร่วมกันทั้งห้องทุ่งและห้องเมือง · เจ้าของไฟล์: ลูกทีม ก (13 ธ.ค. 2026)
// ห้องเรียก 4 ที่: รับคำขอ (request) · ทุกรอบก่อนเดิน (step) · ตอนได้ตั๋ว/ล้ม (stop) · ตอนมอนตีโดน (dodging)
// ค่าระยะ เวลา คูลดาวน์ ช่วงหลบ อยู่ใน @upclass/shared data/dash.ts (ข้อเสนอ รอเจ้าของอนุมัติ)
import type { DashMessage, DashRejectReason } from "@upclass/shared";
import { DASH, type DashDef } from "@upclass/shared/data/dash.ts";
import { PLAYER } from "@upclass/shared/data/player.ts";
import { moveBody, type CollisionWorld } from "@upclass/shared/rules/collision.ts";
import type { PlayerState } from "./state.ts";

/** ผลของคำขอ: "started" = เริ่มพุ่งแล้ว · "resent" = ส่งซ้ำของ Dash ที่รับไปแล้ว (ไม่ทำ ไม่ตอบ) · อื่น ๆ = ปฏิเสธ */
export type DashOutcome = "started" | "resent" | DashRejectReason;

/**
 * Dash ของผู้เล่น 1 คน (อยู่ใน runtime ของห้อง ย้ายตามเมื่อเปิดหน้าใหม่รับช่วงตัวละคร)
 * เวลาทุกค่าเป็นนาฬิกาของห้อง (เดียวกับ serverTime) · ตำแหน่งที่พุ่งไปคิดตามเวลา ไม่ขึ้นกับจำนวนรอบ
 */
export class DashMotor {
  private dirX = 0;
  private dirY = 0;
  private startedAt = 0;
  /** ระยะที่ตั้งใจพุ่งไปแล้ว (ชนของแล้วตัวจริงอาจไปได้น้อยกว่า) */
  private planned = 0;
  private active = false;
  /** seq ของ Dash ล่าสุดที่รับ ใช้กันส่งซ้ำ · null = ยังไม่เคยรับ */
  private acceptedSeq: number | null = null;

  constructor(readonly def: DashDef = DASH) {}

  /** กำลังพุ่งอยู่ (ห้องไม่ขยับตัวด้วยทิศเดินรอบนี้) */
  get dashing(): boolean {
    return this.active;
  }

  /** ท่ามอนที่โดนตอนนี้พลาด: อยู่ในช่วงหลบนับจากเริ่มพุ่ง */
  dodging(now: number): boolean {
    return this.acceptedSeq !== null && now >= this.startedAt && now < this.startedAt + this.def.invulnerableMs;
  }

  /**
   * รับคำขอ Dash · busy = ล้มอยู่ กำลังลุก ได้ตั๋วย้ายแมพแล้ว หรือหลุด (ห้องตัดสิน)
   * ลำดับตรวจ: ทิศผิด → ส่งซ้ำ → ไม่ว่าง/กำลังพุ่ง → คูลดาวน์ · คูลดาวน์ใช้เวลาเซิร์ฟเวอร์เท่านั้น ส่งถี่แค่ไหนก็ไม่สั้นลง
   */
  request(p: PlayerState, msg: DashMessage | null, now: number, busy: boolean): DashOutcome {
    if (!msg) return "dash-bad-direction";
    if (this.acceptedSeq === msg.seq && now < p.dashReadyAt) return "resent";
    if (busy || this.active) return "dash-busy";
    if (now < p.dashReadyAt) return "dash-cooldown";
    this.dirX = msg.dirX;
    this.dirY = msg.dirY;
    this.startedAt = now;
    this.planned = 0;
    this.active = true;
    this.acceptedSeq = msg.seq;
    p.dashUntil = now + this.def.durationMs;
    p.dashReadyAt = now + this.def.cooldownMs;
    p.facing = Math.atan2(msg.dirY, msg.dirX);
    return "started";
  }

  /**
   * ขยับตัวตามเวลาที่ผ่านไปตั้งแต่เริ่มพุ่ง ใช้ moveBody แบบเดียวกับเดิน (ก้าวย่อยครึ่งรัศมี ไม่ทะลุของบาง)
   * คืน true ถ้ารอบนี้ยังพุ่งอยู่หรือเพิ่งพุ่งจบ (ห้องข้ามการเดินรอบนี้)
   */
  step(world: CollisionWorld, p: PlayerState, now: number): boolean {
    if (!this.active) return false;
    const t = Math.min(1, Math.max(0, (now - this.startedAt) / this.def.durationMs));
    const want = this.def.distance * t;
    const d = want - this.planned;
    if (d > 0) {
      const next = moveBody(world, p.x, p.y, this.dirX * d, this.dirY * d, PLAYER.bodyRadius);
      p.x = next.x;
      p.y = next.y;
      this.planned = want;
    }
    if (t >= 1) this.active = false;
    return true;
  }

  /** หยุดพุ่งทันที (ได้ตั๋วย้ายแมพ ล้ม) · คูลดาวน์และช่วงหลบนับต่อตามเวลาเดิม */
  stop(p: PlayerState, now: number) {
    if (!this.active) return;
    this.active = false;
    p.dashUntil = Math.min(p.dashUntil, now);
  }
}

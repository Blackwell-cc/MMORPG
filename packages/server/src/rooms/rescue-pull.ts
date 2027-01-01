// (G3.18 แชมป์ · เจ้าของสั่ง 31 ธ.ค. 2026) ชุบเพื่อนในปาร์ตี้ต้องดึงขึ้น DEATH.partyRescuePullMs (5 วินาที)
// เซิร์ฟเวอร์จับเวลาและตัดสินทั้งหมด · ห้องเรียก tick ก่อนคิดผู้เล่นทุกรอบ
//
// - คนชุบยืนอยู่กับที่: เดิน พุ่ง ตี ใช้สกิล ล้ม ออกจากปาร์ตี้ หลุด เปลี่ยนแมพ หรือห่างเกินระยะ = ยกเลิก กดใหม่ได้ทันที · โดนมอนตีไม่ยกเลิก
// - ทีละคนต่อเพื่อนหนึ่งคน และคนชุบดึงได้ทีละคน · กดซ้ำระหว่างดึง = คำตอบเดิม ไม่เริ่มนับใหม่
// - ระหว่างดึง state.rescueBy มีค่า: waitDown (death.ts) ไม่พากลับเมืองกลางคัน · ยกเลิกแล้วเลยเวลาไปแล้ว = รอบเดียวกันพาไปตามเดิม
// - คนล้มใช้หยาดรุ่งอรุณหรือกดกลับเมืองเองได้ การดึงหยุด · หลุดชั่วครู่ไม่หยุดนับ แต่ครบเวลาแล้วยังไม่กลับมา = ยกเลิก
import type { RescueFailReason, RescueResult } from "@upclass/shared";
import { DEATH } from "@upclass/shared/data/death.ts";
import { partyRescueReady, rescueByParty, stillDown, type DeathHost, type DownPlayer } from "./death.ts";

export interface PullPlayer extends DownPlayer {
  sessionId: string;
  move: { x: number; y: number };
  buffered: unknown;
}

export interface PullHost<P extends PullPlayer> {
  death: DeathHost<P>;
  partyOf(playerId: string): string | undefined;
  tell(playerId: string, result: RescueResult): void;
}

interface Pull {
  requestId: string;
  helperId: string;
  /** ที่นั่งของคนชุบตอนเริ่ม: เปิดหน้าใหม่รับช่วงตัวละคร = ยกเลิก */
  helperSeat: string;
  targetId: string;
  partyId: string;
  downAt: number;
  until: number;
}

export class RescuePulls<P extends PullPlayer> {
  /** คีย์ = playerId ของคนล้ม */
  private readonly pulls = new Map<string, Pull>();
  private readonly host: PullHost<P>;

  constructor(host: PullHost<P>) {
    this.host = host;
  }

  /** คนชุบกดชุบ · คืนคำตอบของคำขอนี้ */
  start(helper: P, msg: { requestId: string; targetId: string | undefined; downAt: number }): RescueResult {
    const { death } = this.host;
    const now = death.now();
    const no = (reason: RescueFailReason): RescueResult => ({ requestId: msg.requestId, action: "assist", ok: false, reason, ...(msg.targetId ? { targetId: msg.targetId } : {}) });
    if (helper.state.hp <= 0 || death.holdsTicket(helper)) return no("busy");
    const partyId = this.host.partyOf(helper.playerId);
    const { targetId } = msg;
    if (!partyId || !targetId || targetId === helper.playerId || this.host.partyOf(targetId) !== partyId) return no("not-party");
    const running = this.pulls.get(targetId);
    if (running?.helperId === helper.playerId && running.downAt === msg.downAt) return started(running);
    if (running) return no("being-helped");
    const target = death.seatOf(targetId);
    if (!target || target.death.rescueParty !== partyId || !partyRescueReady(death, target, msg.downAt)) return no("not-down");
    if (tooFar(helper, target)) return no("out-of-range");
    if (this.of(helper.playerId)) return no("busy");
    if (moving(helper, now)) return no("moving");
    const pull: Pull = { requestId: msg.requestId, helperId: helper.playerId, helperSeat: helper.sessionId, targetId, partyId, downAt: msg.downAt, until: now + DEATH.partyRescuePullMs };
    this.pulls.set(targetId, pull);
    target.state.rescueBy = helper.playerId;
    target.state.rescueUntil = pull.until;
    helper.buffered = null; // ท่าที่รอคิวจากก่อนกดชุบ ไม่ออกมาระหว่างดึง
    return started(pull);
  }

  /** คนชุบกดยกเลิก ตี หรือใช้สกิล */
  stop(helperId: string, reason: RescueFailReason): void {
    const pull = this.of(helperId);
    if (pull) this.end(pull, reason);
  }

  /** (G7.175) กำลังดึงเพื่อนอยู่ไหม */
  helping(helperId: string): boolean {
    return this.of(helperId) !== undefined;
  }

  tick(): void {
    const { death } = this.host;
    for (const pull of [...this.pulls.values()]) {
      const target = death.seatOf(pull.targetId);
      const why = this.broken(pull, target);
      if (why) this.end(pull, why);
      // กำลังบันทึกการใช้หยาดรุ่งอรุณ: รอผลก่อน (สำเร็จ = ลุกแล้ว รอบถัดไปหยุดดึง)
      else if (death.now() >= pull.until && !target!.death.reviving)
        this.end(pull, target!.state.disconnected || !rescueByParty(death, target!, pull.downAt) ? "target-left" : undefined);
    }
  }

  private of(helperId: string): Pull | undefined {
    for (const pull of this.pulls.values()) if (pull.helperId === helperId) return pull;
    return undefined;
  }

  private broken(pull: Pull, target: P | undefined): RescueFailReason | undefined {
    const { death } = this.host;
    const helper = death.seatOf(pull.helperId);
    if (!helper || helper.sessionId !== pull.helperSeat || helper.state.disconnected || helper.state.hp <= 0 || death.holdsTicket(helper)) return "helper-left";
    if (!target) return "target-left";
    if (!stillDown(death, target, pull.downAt)) return target.state.hp > 0 ? "not-down" : "target-left";
    if (this.host.partyOf(pull.helperId) !== pull.partyId || this.host.partyOf(pull.targetId) !== pull.partyId) return "not-party";
    if (moving(helper, death.now())) return "moving";
    return tooFar(helper, target) ? "out-of-range" : undefined;
  }

  /** reason ว่าง = ชุบสำเร็จ */
  private end(pull: Pull, reason: RescueFailReason | undefined): void {
    this.pulls.delete(pull.targetId);
    const target = this.host.death.seatOf(pull.targetId);
    if (target) {
      target.state.rescueBy = "";
      target.state.rescueUntil = 0;
    }
    const result: RescueResult = { requestId: pull.requestId, action: "assist", phase: "end", ok: !reason, targetId: pull.targetId, ...(reason ? { reason } : {}) };
    this.host.tell(pull.helperId, result);
    if (!reason) this.host.tell(pull.targetId, result);
  }
}

const started = (pull: Pull): RescueResult => ({ requestId: pull.requestId, action: "assist", phase: "start", ok: true, targetId: pull.targetId, until: pull.until });
const moving = (p: PullPlayer, now: number): boolean => p.move.x !== 0 || p.move.y !== 0 || p.state.dashUntil > now;
const tooFar = (a: DownPlayer, b: DownPlayer): boolean => Math.hypot(a.state.x - b.state.x, a.state.y - b.state.y) > DEATH.partyRescueRange;

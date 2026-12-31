// (G3.7 แชมป์ 25 ธ.ค. 2026 เจ้าของสั่ง) ล้มแล้วเลือก: ลุกตรงนั้นด้วยหยาดรุ่งอรุณ หรือกลับไปเกิดที่เมือง
// ตัวเลขทั้งหมดอยู่ใน shared data/death.ts · ห้องทุ่งเรียกชุดนี้ (DeathHost) · ดันเจี้ยนมีกติกาแยก (G13.3)
//
// - ล้ม (fallDown): นอนรอ มี townAt = เวลาที่กลับเมืองเอง · แมพล่าสุดเป็นเมืองตั้งแต่วินาทีที่ล้ม (ห้องจด)
//   จึงออกเกม เซิร์ฟเวอร์ดับ หรือหลุดจนหมดเวลารอ แล้วกลับมา = อยู่เมือง HP เต็ม ไม่มีทางลุกฟรีในทุ่ง
// - here: หัก 1 ชิ้นในตารางคำขอใช้ของเดิม (ผู้เล่น + requestId) สำเร็จแล้วจึงลุก · ระหว่างบันทึกไม่มีใครพากลับเมือง
// - town: หัก EXP ครั้งเดียวต่อการล้ม แล้วไปด้วยตั๋วย้ายแมพแบบเดียวกับวาร์ป · ตั๋วหมดอายุแต่ยังนอนอยู่ = ออกใหม่ (waitDown)
// - หลุดสั้น ๆ แล้วที่นั่งเดิมต่อกลับ = เวลาที่เหลือเดินต่อ ไม่เริ่มนับใหม่ · เปิดหน้าใหม่ตอนล้ม (backWhileDown) = กลับเมืองทันที
import type { ReviveFailReason, ReviveMessage, ReviveResult } from "@upclass/shared";
import { DEATH, deathExpLoss } from "@upclass/shared/data/death.ts";
import type { ItemService } from "../items/item-service.ts";
import type { PlayerState } from "./state.ts";
import { parseRevive, reviveRequestIdOf } from "./validate.ts";

/** ผลที่จำต่อ requestId (กระเป๋าใส่ตอนส่ง) */
export type ReviveDecision = Omit<ReviveResult, "inventory">;

/** จำผลไว้ไม่เกินนี้ต่อที่นั่ง */
const ANSWER_MEMORY = 64;

/** สถานะการล้มของที่นั่งเดียว · เปิดหน้าใหม่รับช่วงตัวละครแล้วใช้วัตถุเดิมต่อ */
export class DeathSeat {
  /** กำลังบันทึกการใช้หยาดรุ่งอรุณ */
  reviving = false;
  /** เลือกกลับเมืองแล้ว (หรือหมดเวลา) */
  toTown = false;
  /** EXP ที่หักของการล้มครั้งนี้ · undefined = ยังไม่คิด */
  lost: number | undefined;
  /** ลุกด้วยหยาดรุ่งอรุณแล้วมอนทำอะไรไม่ได้ถึงเวลานี้ */
  safeUntil = 0;
  /** ปาร์ตี้ที่ได้รับคำขอของการล้มครั้งนี้ */
  rescueParty?: string;
  rescueAskedAt = 0;
  readonly answers = new Map<string, Promise<ReviveDecision>>();
}

export interface DownPlayer {
  playerId: string;
  state: PlayerState;
  death: DeathSeat;
}

/** สิ่งที่ห้องทำให้ */
export interface DeathHost<P extends DownPlayer> {
  now(): number;
  /** ถือตั๋วย้ายแมพที่ยังไม่หมดอายุ */
  holdsTicket(rt: P): boolean;
  /** ที่นั่งปัจจุบันของผู้เล่น (ระหว่างบันทึกอาจเปิดหน้าใหม่รับช่วงไปแล้ว) */
  seatOf(playerId: string): P | undefined;
  /** ลุกตรงที่ล้ม HP และมานาเต็ม */
  standUp(rt: P): void;
  /** ออกตั๋วไปเมือง (หรือส่งใบเดิมซ้ำ) */
  sendToTown(rt: P): void;
  /** บอกผลที่เซิร์ฟเวอร์ตัดสินเอง */
  tell(rt: P, result: ReviveDecision): void;
  /** บันทึก EXP ที่ลดแล้ว */
  saveExpLoss(rt: P): void;
}

const isDown = (rt: DownPlayer) => rt.state.hp <= 0 && rt.state.townAt > 0;

export function fallDown(rt: DownPlayer, now: number): void {
  rt.state.downAt = now;
  rt.state.townAt = now + DEATH.autoTownMs;
  rt.death.toTown = false;
  rt.death.lost = undefined;
  rt.death.safeUntil = 0;
  rt.death.rescueParty = undefined;
  rt.death.rescueAskedAt = 0;
}

/** ชุบจากปาร์ตี้ภายในเวลารอ โดยใช้เงื่อนไขเดียวกับการลุกด้วยไอเทม */
export function partyRescueReady<P extends DownPlayer>(host: DeathHost<P>, rt: P, downAt: number): boolean {
  return rt.state.downAt === downAt && host.now() < rt.state.townAt && !rt.state.disconnected && !blocked(host, rt);
}

/** (G3.18) ยังล้มครั้งเดิมและยังไม่เลือกกลับเมือง · กำลังใช้หยาดรุ่งอรุณ = ยังล้มอยู่ · ไม่ดูเวลารอ (ระหว่างดึงเลยเวลาได้) */
export function stillDown<P extends DownPlayer>(host: DeathHost<P>, rt: P, downAt: number): boolean {
  return rt.state.downAt === downAt && [undefined, "busy"].includes(blocked(host, rt));
}

/** ดึงครบเวลาแล้ว: ลุก (rescue-pull.ts) */
export function rescueByParty<P extends DownPlayer>(host: DeathHost<P>, rt: P, downAt: number): boolean {
  if (!stillDown(host, rt, downAt) || rt.death.reviving) return false;
  host.standUp(rt);
  rt.death.safeUntil = host.now() + DEATH.safeMs;
  rt.death.rescueParty = undefined;
  return true;
}

/** ลุกด้วยหยาดรุ่งอรุณแล้วยังอยู่ในช่วงกันโดน (มอนมองไม่เห็นและตีไม่โดน) */
export function isSafe(rt: DownPlayer, now: number): boolean {
  return now < rt.death.safeUntil;
}

/** เปิดหน้าใหม่ทั้งที่ล้มอยู่: รอบถัดไปพากลับเมือง (ยกเว้นงานลุกที่ค้างอยู่สำเร็จ) */
export function backWhileDown(rt: DownPlayer, now: number): void {
  if (isDown(rt)) rt.state.townAt = Math.min(rt.state.townAt, now);
}

/** ทุกรอบที่ยังล้มอยู่ */
export function waitDown<P extends DownPlayer>(host: DeathHost<P>, rt: P): void {
  if (!isDown(rt) || host.now() < rt.state.townAt) return;
  if (rt.death.reviving || rt.state.disconnected || host.holdsTicket(rt)) return;
  if (rt.state.rescueBy && !rt.death.toTown) return; // (G3.18) เพื่อนกำลังดึงอยู่: รอผลก่อน
  if (!rt.death.toTown) host.tell(rt, chooseTown(host, rt, "", true));
  host.sendToTown(rt);
}

/** ออกจากห้องทั้งที่ล้มอยู่ = กลับเมือง (EXP หักเหมือนเลือกเอง) · ถือตั๋วไปแมพอื่นตั้งแต่ก่อนล้ม หรืองานลุกค้างอยู่ = ไม่หัก */
export function leaveWhileDown<P extends DownPlayer>(host: DeathHost<P>, rt: P): void {
  if (!isDown(rt) || rt.death.reviving || (!rt.death.toTown && host.holdsTicket(rt))) return;
  payExp(host, rt);
}

/** requestId เดิม = ผลเดิม (repeated) ไม่ทำซ้ำ · ระบบบันทึกพัง = โยนต่อ และลืมคำขอ ส่งใหม่ได้ */
export function answerRevive<P extends DownPlayer>(host: DeathHost<P>, rt: P, msg: ReviveMessage, items: ItemService | undefined): Promise<ReviveDecision> {
  const { answers } = rt.death;
  const seen = answers.get(msg.requestId);
  if (seen) return seen.then((r) => ({ ...r, repeated: true }));
  const job = msg.mode === "town" ? Promise.resolve(chooseTown(host, rt, msg.requestId, false)) : reviveHere(host, rt, msg.requestId, items);
  answers.set(msg.requestId, job);
  if (answers.size > ANSWER_MEMORY) answers.delete(answers.keys().next().value!);
  job.catch(() => {
    if (answers.get(msg.requestId) === job) answers.delete(msg.requestId);
  });
  return job;
}

/** ห้องที่ไม่มีการล้ม (เมือง) และข้อความผิดรูป */
export function refuseRevive(raw: unknown, reason: ReviveFailReason = "not-down"): ReviveDecision {
  const msg = parseRevive(raw);
  return msg ? refused(msg.requestId, msg.mode, reason) : refused(reviveRequestIdOf(raw), "here", "bad-request");
}

const refused = (requestId: string, mode: ReviveMessage["mode"], reason: ReviveFailReason): ReviveDecision =>
  ({ requestId, ok: false, reason, mode, expLost: 0 });

/** ทำไมเลือกตอนนี้ไม่ได้ · undefined = เลือกได้ */
function blocked<P extends DownPlayer>(host: DeathHost<P>, rt: P): ReviveFailReason | undefined {
  if (!isDown(rt)) return "not-down";
  if (rt.death.toTown || host.holdsTicket(rt)) return "transferring";
  return rt.death.reviving ? "busy" : undefined;
}

function chooseTown<P extends DownPlayer>(host: DeathHost<P>, rt: P, requestId: string, auto: boolean): ReviveDecision {
  const why = blocked(host, rt);
  if (why) return refused(requestId, "town", why);
  rt.death.toTown = true;
  rt.state.townAt = Math.min(rt.state.townAt, host.now());
  return { requestId, ok: true, mode: "town", expLost: payExp(host, rt), ...(auto ? { auto: true } : {}) };
}

async function reviveHere<P extends DownPlayer>(host: DeathHost<P>, rt: P, requestId: string, items: ItemService | undefined): Promise<ReviveDecision> {
  const seat = rt.death;
  const why = blocked(host, rt);
  // ยืนอยู่แล้วแต่คำขอนี้เคยสำเร็จ (คำตอบหายระหว่างทาง แล้วความจำของที่นั่งหายไปแล้ว): บอกผลเดิม ไม่หักซ้ำ
  const paidBefore = async () => {
    const use = await items?.findUse(rt.playerId, requestId);
    return use && { requestId, ok: use.itemTypeId === DEATH.item, mode: "here" as const, expLost: 0,
      ...(use.itemTypeId === DEATH.item ? { repeated: true } : { reason: "bad-request" as const }) };
  };
  if (why === "not-down") return (await paidBefore()) ?? refused(requestId, "here", why);
  if (why) return refused(requestId, "here", why);
  if (!items) return refused(requestId, "here", "no-item");
  seat.reviving = true;
  try {
    // ล้มอีกครั้งแล้วคำขอเก่าของการล้มครั้งก่อนมาถึงซ้ำ: ไม่หัก และไม่ลุกฟรี
    const old = await paidBefore();
    if (old) return old;
    const used = await items.revive({ requestId, playerId: rt.playerId, healed: 0, hpAfter: rt.state.maxHp, readyAt: host.now() });
    if (used === "none-left") return refused(requestId, "here", "no-item");
    host.standUp(host.seatOf(rt.playerId) ?? rt);
    seat.safeUntil = host.now() + DEATH.safeMs;
    return { requestId, ok: true, mode: "here", expLost: 0, safeUntil: seat.safeUntil };
  } finally {
    seat.reviving = false;
  }
}

/** หัก EXP ครั้งเดียวต่อการล้ม */
function payExp<P extends DownPlayer>(host: DeathHost<P>, rt: P): number {
  const seat = rt.death;
  if (seat.lost === undefined) {
    const p = rt.state;
    seat.lost = deathExpLoss(p.level, p.exp, p.expToNext);
    if (seat.lost > 0) {
      p.exp -= seat.lost;
      host.saveExpLoss(rt);
    }
  }
  return seat.lost;
}

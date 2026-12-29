// โต๊ะออกตั๋วย้ายแมพ · เจ้าของไฟล์: ลูกทีม ข (เพิ่ม 12 ธันวาคม 2026 งานหมู่บ้าน v68)
// ห้องต้นทางออกตั๋ว → เครื่องผู้เล่นออกห้องแล้วเข้าห้องปลายทางพร้อมตั๋ว → ห้องปลายทางใช้ตั๋ว
// ตั๋วผูก playerId แมพต้นทาง แมพปลายทาง และจุดมาถึง ใช้ได้ครั้งเดียว หมดอายุ TRANSFER_TICKET_MS
// ตั๋วอยู่ในหน่วยความจำของเซิร์ฟเวอร์ตัวนี้เท่านั้น (เซิร์ฟเวอร์หลายตัวต้องย้ายไปเก็บที่ส่วนกลาง เช่น Redis)
// เวลา now ทุกค่าต้องเป็นนาฬิกาเดียวกันทุกห้อง (Date.now() ตอนเล่นจริง)

import { randomUUID } from "node:crypto";
import { TRANSFER_TICKET_MS } from "@upclass/shared/data/world.ts";
import type { Point } from "@upclass/shared/rules/geometry.ts";

export interface TransferTicket {
  id: string;
  playerId: string;
  fromMapId: string;
  toMapId: string;
  linkId: string;
  /** จุดยืนในแมพปลายทาง null = ใช้จุดเกิดของแมพปลายทาง */
  arrive: Point | null;
  issuedAt: number;
  expiresAt: number;
  usedAt: number | null;
}

/** ใช้ตั๋วไม่ได้: ไม่รู้จัก ใช้แล้ว หมดอายุ ของคนอื่น หรือผิดแมพ · ทุกกรณีผู้เล่นเข้าที่จุดเกิดปกติ */
export type RedeemFailReason = "unknown" | "used" | "expired" | "not-yours" | "wrong-map";

export type RedeemResult = { ok: true; ticket: TransferTicket } | { ok: false; reason: RedeemFailReason };

export interface IssueInput {
  playerId: string;
  fromMapId: string;
  toMapId: string;
  linkId: string;
  arrive: Point | null;
  now: number;
}

const MAX_TICKET_LENGTH = 64;

export class TransferDesk {
  readonly #tickets = new Map<string, TransferTicket>();
  /** ตั๋วที่ยังไม่ใช้ล่าสุดของผู้เล่นแต่ละคน (ออกใบใหม่แล้วใบเก่ายกเลิก) */
  readonly #openByPlayer = new Map<string, string>();
  /** (G9.115) ตั๋วที่จ่ายเงินแล้ว: เรียกครั้งเดียวเมื่อตั๋วหมดสิทธิ์โดยไม่มีใครยื่นที่ห้องปลายทาง */
  readonly #whenUnused = new Map<string, () => void>();

  constructor(
    readonly ttlMs: number = TRANSFER_TICKET_MS,
    private readonly newId: () => string = randomUUID,
  ) {
    if (!Number.isFinite(ttlMs) || ttlMs <= 0) throw new RangeError("ttlMs ต้องมากกว่า 0");
  }

  issue(input: IssueInput): TransferTicket {
    const { playerId, fromMapId, toMapId, linkId, arrive, now } = input;
    for (const [label, v] of [["playerId", playerId], ["fromMapId", fromMapId], ["toMapId", toMapId], ["linkId", linkId]] as const) {
      if (typeof v !== "string" || v.length === 0) throw new TypeError(`${label} ต้องเป็นข้อความที่ไม่ว่าง`);
    }
    if (!Number.isFinite(now)) throw new TypeError("now ต้องเป็นตัวเลข");
    this.prune(now);
    this.revoke(playerId);
    const ticket: TransferTicket = {
      id: this.newId(),
      playerId,
      fromMapId,
      toMapId,
      linkId,
      arrive: arrive ? { x: arrive.x, y: arrive.y } : null,
      issuedAt: now,
      expiresAt: now + this.ttlMs,
      usedAt: null,
    };
    this.#tickets.set(ticket.id, ticket);
    this.#openByPlayer.set(playerId, ticket.id);
    return copy(ticket);
  }

  /**
   * ใช้ตั๋ว: สำเร็จครั้งเดียวเท่านั้น
   * ตั๋วของคนอื่นหรือผิดแมพไม่ถูกใช้ไป (เจ้าของตัวจริงยังใช้ได้ภายในเวลา)
   */
  redeem(input: { ticketId: unknown; playerId: string; mapId: string; now: number }): RedeemResult {
    const { playerId, now } = input;
    // ลบตั๋วหมดอายุทั้งหมด (รวมใบนี้) ก่อนตอบ
    const found = this.#find(input, true);
    if (!found.ok) return found;
    const ticket = found.ticket;
    ticket.usedAt = now;
    if (this.#openByPlayer.get(playerId) === ticket.id) this.#openByPlayer.delete(playerId);
    return { ok: true, ticket: copy(ticket) };
  }

  /**
   * ตรวจตั๋วโดยไม่ใช้ (กติกาเดียวกับ redeem) · ห้องตรวจตอน onAuth ก่อนตัดสินว่ารับผู้เล่นไหม
   * แล้วใช้จริงด้วย redeem ตอนวางตัวละครใน onJoin · ไม่เปลี่ยนตั๋วในโต๊ะ (ไม่ลบตั๋วหมดอายุ) · ตั๋วที่ได้เป็นสำเนา
   * (G9.115) ยื่นที่ห้องปลายทางแล้ว = ได้ย้าย ไม่คืนค่าวาร์ปอีก แม้ตั๋วหมดอายุพอดีก่อน redeem
   */
  check(input: { ticketId: unknown; playerId: string; mapId: string; now: number }): RedeemResult {
    const found = this.#find(input, false);
    if (found.ok) this.#whenUnused.delete(found.ticket.id);
    return found.ok ? { ok: true, ticket: copy(found.ticket) } : found;
  }

  #find(input: { ticketId: unknown; playerId: string; mapId: string; now: number }, prune: boolean): RedeemResult {
    const { ticketId, playerId, mapId, now } = input;
    if (typeof ticketId !== "string" || ticketId.length === 0 || ticketId.length > MAX_TICKET_LENGTH) {
      return { ok: false, reason: "unknown" };
    }
    const ticket = this.#tickets.get(ticketId);
    if (prune) this.prune(now);
    if (ticket && now >= ticket.expiresAt) return { ok: false, reason: "expired" };
    if (!ticket) return { ok: false, reason: "unknown" };
    if (ticket.playerId !== playerId) return { ok: false, reason: "not-yours" };
    if (ticket.toMapId !== mapId) return { ok: false, reason: "wrong-map" };
    if (ticket.usedAt !== null) return { ok: false, reason: "used" };
    return { ok: true, ticket };
  }

  /** (G9.115) จำว่าตั๋วนี้จ่ายเงินแล้ว · back ถูกเรียกไม่เกินครั้งเดียว และไม่ถูกเรียกเมื่อตั๋วถูกใช้หรือยื่นแล้ว */
  whenUnused(ticketId: string, back: () => void): void {
    if (this.#tickets.get(ticketId)?.usedAt === null) this.#whenUnused.set(ticketId, back);
  }

  /** ยกเลิกตั๋วที่ยังไม่ใช้ของผู้เล่น (เช่น ออกเกมไปแล้ว) */
  revoke(playerId: string): void {
    const id = this.#openByPlayer.get(playerId);
    const ticket = id === undefined ? undefined : this.#tickets.get(id);
    if (ticket) this.#drop(ticket);
    this.#openByPlayer.delete(playerId);
  }

  /** ลบตั๋วที่หมดอายุทั้งหมด (ใช้แล้วหรือยัง) */
  prune(now: number): void {
    for (const ticket of this.#tickets.values()) if (now >= ticket.expiresAt) this.#drop(ticket);
  }

  /** จำนวนตั๋วที่ยังจำอยู่ (ทดสอบ/ตรวจหน่วยความจำ) */
  get size(): number {
    return this.#tickets.size;
  }

  #drop(ticket: TransferTicket): void {
    this.#tickets.delete(ticket.id);
    if (this.#openByPlayer.get(ticket.playerId) === ticket.id) this.#openByPlayer.delete(ticket.playerId);
    const back = this.#whenUnused.get(ticket.id);
    this.#whenUnused.delete(ticket.id);
    if (ticket.usedAt === null) back?.();
  }
}

function copy(t: TransferTicket): TransferTicket {
  return { ...t, arrive: t.arrive ? { ...t.arrive } : null };
}

let shared: TransferDesk | null = null;

/** โต๊ะตั๋วตัวเดียวของทั้งเซิร์ฟเวอร์ ทุกห้องต้องใช้ตัวเดียวกัน */
export function getTransferDesk(): TransferDesk {
  shared ??= new TransferDesk();
  return shared;
}

/** ทดสอบเท่านั้น: เริ่มโต๊ะตั๋วใหม่ (ล้างตั๋วทั้งหมด) */
export function resetTransferDesk(next: TransferDesk = new TransferDesk()): TransferDesk {
  shared = next;
  return shared;
}

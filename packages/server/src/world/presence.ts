// ทะเบียนกลาง: ตัวละครแต่ละตัวอยู่ห้องไหน (ตัวละครเดียวอยู่ได้ห้องเดียวทั้งเซิร์ฟเวอร์) · เจ้าของไฟล์: ลูกทีม ข (เพิ่ม 12 ธันวาคม 2026)
// ห้องแมพลงทะเบียนเมื่อผู้เล่นได้ที่นั่ง (เข้าใหม่ หรือรับช่วงตัวละคร) และลบเมื่อออกจริง/ถูกปล่อย/ห้องปิด
// ที่นั่งที่หลุดรอต่อใหม่ยังนับว่าอยู่ในห้องนั้น
// อยู่ในหน่วยความจำของเซิร์ฟเวอร์ตัวนี้เท่านั้น (เหมือนโต๊ะตั๋ว) เซิร์ฟเวอร์หลายตัวต้องย้ายไปเก็บที่ส่วนกลาง

import { ServerError } from "colyseus";
import { JOIN_REDIRECT_CODE, type JoinRedirect } from "@upclass/shared";

export interface Seat {
  playerId: string;
  mapId: string;
  roomId: string;
  /** ชื่อห้องที่ลงทะเบียน (ROOM_FIELD / ROOM_TOWN) บอกเครื่องผู้เล่นว่าตัวละครอยู่ห้องไหน */
  roomName: string;
  /**
   * ห้องปล่อยตัวละครนี้ทันที (ผู้เล่นเข้าห้องใหม่ด้วยตั๋วย้ายแมพที่ถูกต้อง)
   * ต้อง: เอาตัวละครออก ปิดที่นั่งรอต่อใหม่ ตัดหน้าเก่า และรอการบันทึกที่ค้างให้เสร็จก่อนคืนค่า
   */
  release(): Promise<void>;
}

export class PresenceBoard {
  readonly #seats = new Map<string, Seat>();

  where(playerId: string): Seat | undefined {
    return this.#seats.get(playerId);
  }

  /** ลงทะเบียนที่นั่ง · ห้องเดิมลงซ้ำได้ (รับช่วงตัวละคร) · ห้องอื่นถืออยู่ = บั๊ก ต้องไม่เกิด */
  sit(seat: Seat): void {
    const held = this.#seats.get(seat.playerId);
    if (held && held.roomId !== seat.roomId) {
      throw new Error(`ตัวละคร ${seat.playerId} ยังอยู่ห้อง ${held.roomId} ลงทะเบียนห้อง ${seat.roomId} ไม่ได้`);
    }
    this.#seats.set(seat.playerId, { ...seat });
  }

  /** ลบที่นั่ง เฉพาะเมื่อห้องนี้เป็นเจ้าของอยู่ (ห้องเก่าที่ออกช้ากว่าไม่ลบที่นั่งของห้องใหม่) */
  stand(playerId: string, roomId: string): void {
    if (this.#seats.get(playerId)?.roomId === roomId) this.#seats.delete(playerId);
  }

  /** ห้องปิด: ลบทุกที่นั่งของห้องนี้ */
  standRoom(roomId: string): void {
    for (const [playerId, seat] of this.#seats) if (seat.roomId === roomId) this.#seats.delete(playerId);
  }

  /** ให้ห้องที่ถือตัวละครอยู่ปล่อยตัว แล้วลบที่นั่ง (ห้องปล่อยแล้วล้มก็ลบ ไม่ให้ตัวละครติดค้าง) */
  async release(playerId: string): Promise<void> {
    const seat = this.#seats.get(playerId);
    if (!seat) return;
    try {
      await seat.release();
    } finally {
      this.stand(playerId, seat.roomId);
    }
  }

  get size(): number {
    return this.#seats.size;
  }
}

let shared: PresenceBoard | null = null;

/** ทะเบียนตัวเดียวของทั้งเซิร์ฟเวอร์ ทุกห้องต้องใช้ตัวเดียวกัน */
export function getPresence(): PresenceBoard {
  shared ??= new PresenceBoard();
  return shared;
}

/** ทดสอบเท่านั้น: เริ่มทะเบียนใหม่ */
export function resetPresence(next: PresenceBoard = new PresenceBoard()): PresenceBoard {
  shared = next;
  return shared;
}

/** ข้อผิดพลาดตอนเข้าห้องที่บอกเครื่องผู้เล่นว่าต้องไปห้องไหน (รหัส JOIN_REDIRECT_CODE ข้อความเป็น JSON) */
export function joinRedirect(redirect: JoinRedirect): ServerError {
  return new ServerError(JOIN_REDIRECT_CODE, JSON.stringify(redirect));
}

/** ตัวละครยังอยู่ห้องอื่น = เข้าห้องนี้ไม่ได้ (เรียกตอนต้น onJoin ก่อนโค้ดที่ไม่มี await จนถึง sit) */
export function assertNotElsewhere(playerId: string, roomId: string, board: PresenceBoard = getPresence()): void {
  const seat = board.where(playerId);
  if (seat && seat.roomId !== roomId) {
    throw joinRedirect({ reason: "in-other-room", mapId: seat.mapId, roomName: seat.roomName });
  }
}

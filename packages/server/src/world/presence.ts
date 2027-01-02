// ทะเบียนกลาง: ตัวละครแต่ละตัวอยู่ห้องไหน (ตัวละครเดียวอยู่ได้ห้องเดียวทั้งเซิร์ฟเวอร์) · เจ้าของไฟล์: ลูกทีม ข (เพิ่ม 12 ธันวาคม 2026)
// ห้องแมพลงทะเบียนเมื่อผู้เล่นได้ที่นั่ง (เข้าใหม่ หรือรับช่วงตัวละคร) และลบเมื่อออกจริง/ถูกปล่อย/ห้องปิด
// ที่นั่งที่หลุดรอต่อใหม่ยังนับว่าอยู่ในห้องนั้น
// อยู่ในหน่วยความจำของเซิร์ฟเวอร์ตัวนี้เท่านั้น (เหมือนโต๊ะตั๋ว) เซิร์ฟเวอร์หลายตัวต้องย้ายไปเก็บที่ส่วนกลาง
// (รอบ 3) ห้องที่ปล่อยตัวละครแนบ "งานบันทึกที่ยังค้าง" (EXP / ของที่กำลังเก็บ / ภารกิจ) ไว้ได้
// ห้องถัดไปรอให้เสร็จก่อนโหลดตัวละคร จึงเห็นค่าล่าสุดเสมอ (ไม่มีของหายจากกระเป๋าที่เห็น)
// (รอบ 5) ห้องปิด (รวมปิดเซิร์ฟเวอร์) รองานบันทึกที่ค้างทั้งหมดใน onDispose ก่อน เซิร์ฟเวอร์จึงปิดไฟล์บันทึกหลังงานเสร็จ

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

/** รองานบันทึกที่ค้างได้นานสุดเท่านี้ แล้วไปต่อ (ฐานข้อมูลค้าง ไม่ให้ผู้เล่นเข้าเกมไม่ได้ หรือปิดเซิร์ฟเวอร์ไม่ได้ตลอดไป) */
export const SETTLE_WAIT_MS = 5000;

/** รองานให้เสร็จแต่ไม่เกิน maxWaitMs (งานล้มก็นับว่าจบ) · คืน true ถ้าจบทัน · เกินเวลาบันทึก log */
export async function waitAtMost(work: Promise<unknown>, maxWaitMs: number, label: string): Promise<boolean> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let finished = false;
  const done = work.then(
    () => {
      finished = true;
    },
    () => {
      finished = true;
    },
  );
  const giveUp = new Promise<void>((resolve) => {
    timer = setTimeout(() => {
      console.error(`${label}: รองานบันทึกเกิน ${maxWaitMs} ms ไปต่อโดยไม่รอ`);
      resolve();
    }, maxWaitMs);
  });
  try {
    await Promise.race([done, giveUp]);
  } finally {
    clearTimeout(timer);
  }
  return finished;
}

export class PresenceBoard {
  readonly #seats = new Map<string, Seat>();
  /** งานบันทึกที่ค้างจากห้องที่ตัวละครเพิ่งออก (ลบเองเมื่อเสร็จ) */
  readonly #settling = new Map<string, Promise<void>>();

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

  /**
   * ลบที่นั่ง เฉพาะเมื่อห้องนี้เป็นเจ้าของอยู่ (ห้องเก่าที่ออกช้ากว่าไม่ลบที่นั่งของห้องใหม่)
   * pending = งานบันทึกที่ยังไม่เสร็จของตัวละครนี้ ห้องถัดไปจะรอ (settled) ก่อนโหลดตัวละคร · ล้มก็ถือว่าเสร็จ
   */
  stand(playerId: string, roomId: string, pending?: Promise<unknown>): void {
    if (this.#seats.get(playerId)?.roomId !== roomId) return;
    this.#seats.delete(playerId);
    if (pending) this.#settleAfter(playerId, pending);
  }

  /** รองานบันทึกที่ค้างจากห้องที่ตัวละครเพิ่งออก · คืน true เมื่อมีงานค้าง (ห้องที่เรียกควรโหลดตัวละครใหม่) */
  async settled(playerId: string, maxWaitMs = SETTLE_WAIT_MS): Promise<boolean> {
    const pending = this.#settling.get(playerId);
    if (!pending) return false;
    await waitAtMost(pending, maxWaitMs, `[presence] ตัวละคร ${playerId} เข้าห้องใหม่`);
    return true;
  }

  /** (G1.28 แชมป์ ทีม H) ห้องที่ตัวละครเพิ่งออกยังบันทึกไม่เสร็จ (ใช้ตอนลบตัวละคร: ยังไม่เสร็จ = ยังไม่ให้ลบ) */
  isSettling(playerId: string): boolean {
    return this.#settling.has(playerId);
  }

  #settleAfter(playerId: string, pending: Promise<unknown>): void {
    const before = this.#settling.get(playerId);
    const done: Promise<void> = Promise.all([before, pending])
      .then(
        () => {},
        () => {},
      )
      .then(() => {
        if (this.#settling.get(playerId) === done) this.#settling.delete(playerId);
      });
    this.#settling.set(playerId, done);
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

  /** (G15.87) ตัวละครที่อยู่ในเกมตอนนี้ */
  ids(): string[] {
    return [...this.#seats.keys()];
  }
}

let shared: PresenceBoard | null = null;

/**
 * งานที่ยังไม่เสร็จต่อผู้เล่นในห้องหนึ่ง (เช่นคำขอเก็บของที่รอระบบบันทึก) ใช้แนบตอน stand / รอตอนปล่อยตัวละคร
 * งานล้มก็นับว่าจบ (ห้องจัดการข้อผิดพลาดเองที่จุดเรียก)
 */
export class PendingWork {
  readonly #byPlayer = new Map<string, Set<Promise<unknown>>>();

  /** จดงานไว้จนเสร็จ คืน promise เดิม (ใช้ await ต่อได้ ข้อผิดพลาดยังไปถึงผู้เรียก) */
  track<T>(playerId: string, work: Promise<T>): Promise<T> {
    let mine = this.#byPlayer.get(playerId);
    if (!mine) this.#byPlayer.set(playerId, (mine = new Set()));
    mine.add(work);
    const done = () => {
      mine.delete(work);
      if (mine.size === 0 && this.#byPlayer.get(playerId) === mine) this.#byPlayer.delete(playerId);
    };
    work.then(done, done);
    return work;
  }

  /** รอทุกงานของผู้เล่นนี้ที่จดไว้ตอนเรียก (ไม่ล้ม) */
  of(playerId: string): Promise<void> {
    const mine = this.#byPlayer.get(playerId);
    if (!mine || mine.size === 0) return Promise.resolve();
    return Promise.allSettled([...mine]).then(() => {});
  }

  count(playerId: string): number {
    return this.#byPlayer.get(playerId)?.size ?? 0;
  }

  /** รอทุกงานของทุกคนที่จดไว้ตอนเรียก (ไม่ล้ม) ใช้ตอนปิดห้อง */
  all(): Promise<void> {
    const every = [...this.#byPlayer.values()].flatMap((mine) => [...mine]);
    return Promise.allSettled(every).then(() => {});
  }
}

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

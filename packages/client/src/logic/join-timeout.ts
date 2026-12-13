// เข้าห้องค้างครึ่งทาง: จำกัดเวลารอ ลองใหม่ แล้วหยุดพร้อมปุ่มลองอีกครั้ง · เจ้าของไฟล์: ลูกทีม ก (14 ธ.ค. รอบ 19)
//
// SDK (@colyseus/sdk 0.18) ไม่มีเวลาหมดของ joinOrCreate / reconnect: ถ้า HTTP จองที่นั่งหรือ WebSocket ค้างกลางทาง
// promise ไม่จบเลย หน้าเกมค้าง "กำลังเชื่อมต่อ..." ตลอดไป ไฟล์นี้ให้ connection.ts ตั้งเวลาหมดและตัดสินว่าจะทำอะไรต่อ
//
// กันเข้าซ้อน: ครั้งที่หมดเวลาไปแล้วแต่เซิร์ฟเวอร์ตอบทีหลัง ส่งห้องนั้นให้ onLate (connection.ts ออกจากห้องนั้นทันที)
// ไม่เอามาใช้แทนครั้งใหม่ ห้องที่ใช้จึงมีได้ห้องเดียวเสมอ · เซิร์ฟเวอร์ยังกันตัวละครเดียวเล่นสองที่เอง (already-playing)

/** รอเข้าห้องได้นานสุดต่อครั้ง · วัดจริง: จองที่นั่ง + ต่อ WebSocket + ตาม 4310 ใช้ 1–4 วินาทีแม้เครื่องหนัก */
export const JOIN_TIMEOUT_MS = 12_000;
/** หมดเวลาติดกันครบเท่านี้ หยุดลองเอง ขึ้นข้อความพร้อมปุ่มลองอีกครั้ง */
export const JOIN_TIMEOUTS_BEFORE_GIVING_UP = 3;
/** พักก่อนลองใหม่หลังหมดเวลา (สั้น เพราะรอมานานแล้ว) */
export const JOIN_RETRY_DELAY_MS = 500;

export class JoinTimeoutError extends Error {
  constructor(readonly what: string, readonly ms: number) {
    super(`${what} timed out after ${ms} ms`);
    this.name = "JoinTimeoutError";
  }
}

export function isJoinTimeout(err: unknown): err is JoinTimeoutError {
  return err instanceof JoinTimeoutError;
}

/**
 * รอ promise ไม่เกิน ms · หมดเวลาแล้วโยน JoinTimeoutError
 * ถ้า promise ได้ค่าหลังหมดเวลา ส่งค่านั้นให้ onLate (ผู้เรียกต้องจัดการ เช่นออกจากห้อง) · ล้มหลังหมดเวลา = เงียบ
 */
export function withJoinTimeout<T>(promise: Promise<T>, ms: number, what: string, onLate: (value: T) => void): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      reject(new JoinTimeoutError(what, ms));
    }, ms);
    promise.then(
      (value) => {
        if (!timedOut) {
          clearTimeout(timer);
          resolve(value);
          return;
        }
        try {
          onLate(value);
        } catch (err) {
          console.warn("[link] late join handler failed", err);
        }
      },
      (err: unknown) => {
        if (timedOut) return;
        clearTimeout(timer);
        reject(err);
      },
    );
  });
}

export type TimeoutStep =
  /** ลองใหม่เองหลังพักสั้น ๆ */
  | { kind: "retry"; delayMs: number }
  /** หยุดลองเอง: ขึ้นข้อความและปุ่มลองอีกครั้ง */
  | { kind: "give-up" };

/** timeouts = จำนวนครั้งที่หมดเวลาติดกัน (รวมครั้งนี้) */
export function afterJoinTimeout(timeouts: number, max = JOIN_TIMEOUTS_BEFORE_GIVING_UP, delayMs = JOIN_RETRY_DELAY_MS): TimeoutStep {
  return timeouts >= max ? { kind: "give-up" } : { kind: "retry", delayMs };
}

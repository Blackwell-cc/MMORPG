import { galeTrial, trialDirection } from "./gale-trial.ts";
// แปลงปุ่ม WASD เป็นทิศเดิน และส่ง C2S.input เฉพาะตอนทิศเปลี่ยน
import type { InputMessage } from "@upclass/shared";

export interface Vec2 {
  x: number;
  y: number;
}

export interface MoveKeys {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
}

/** ทิศดิบจากปุ่ม ค่า -1, 0 หรือ 1 ต่อแกน กดสองปุ่มตรงข้ามพร้อมกันได้ 0 */
export function inputVector(keys: MoveKeys): Vec2 {
  return {
    x: (keys.right ? 1 : 0) - (keys.left ? 1 : 0),
    y: (keys.down ? 1 : 0) - (keys.up ? 1 : 0),
  };
}

/** ทำให้ยาว 1 เดินเฉียงจึงไม่เร็วกว่าเดินตรง (เซิร์ฟเวอร์ทำแบบเดียวกัน) */
export function normalize(v: Vec2): Vec2 {
  const len = Math.hypot(v.x, v.y);
  return len === 0 ? { x: 0, y: 0 } : { x: v.x / len, y: v.y / len };
}

/**
 * (G12.18 แชมป์ 23 ธ.ค.) ทิศเดินใหม่ส่งได้ไม่ถี่กว่าหนึ่งข้อความต่อหนึ่งจังหวะเซิร์ฟเวอร์ (50 ms)
 * เซิร์ฟเวอร์ใช้ทิศล่าสุดที่ได้ เดินทีละจังหวะ (FieldRoom.handleInput) ทิศที่อยู่ไม่ถึงจังหวะจึงหายอยู่แล้ว
 */
export const MOVE_SEND_MIN_MS = 50;
/** (G12.18) ไม่ได้สถานะจากเซิร์ฟเวอร์นานเกินนี้ (เน็ตค้าง): พักการส่งทิศใหม่ ได้สถานะแล้วส่งทิศล่าสุดทิศเดียว */
export const MOVE_STALE_MS = 1000;

/**
 * จำทิศล่าสุดที่ส่งไป แล้วสร้างข้อความใหม่เฉพาะตอนทิศเปลี่ยน
 * (G12.18) ให้ now: ทิศใหม่ห่างข้อความก่อนไม่ถึง MOVE_SEND_MIN_MS รอไว้ (เรียกทุกเฟรมด้วยทิศล่าสุด ทิศล่าสุดจึงชนะ)
 * หยุด (ทิศ 0) ส่งทันทีเสมอ · stale = ไม่ได้สถานะมานาน: พักทิศใหม่ (หยุดยังส่งทันที)
 * ตัวที่ทายต้องเดินด้วย current (ทิศที่ส่งจริง) ไม่ใช่ทิศที่อยากไป ไม่อย่างนั้นเซิร์ฟเวอร์ดึงตัวกลับ
 */
export class InputSender {
  private last: Vec2 = { x: 0, y: 0 };
  private seq = 0;
  private sentAt = Number.NEGATIVE_INFINITY;

  /** คืนข้อความที่ต้องส่ง หรือ null เมื่อทิศเหมือนเดิม (หรือยังต้องรอ) */
  next(dir: Vec2, now?: number, stale = false): InputMessage | null {
    if (galeTrial) dir = trialDirection(dir);
    if (dir.x === this.last.x && dir.y === this.last.y) return null;
    const stop = dir.x === 0 && dir.y === 0;
    if (!stop && now !== undefined && (stale || now - this.sentAt < MOVE_SEND_MIN_MS)) return null;
    return this.force(dir, now);
  }

  /** ส่งทิศปัจจุบันซ้ำแม้ไม่เปลี่ยน ใช้หลังต่อใหม่ เพราะเซิร์ฟเวอร์อาจลืมทิศเดิม */
  force(dir: Vec2, now?: number): InputMessage {
    this.last = { x: dir.x, y: dir.y };
    if (now !== undefined) this.sentAt = now;
    return { seq: ++this.seq, moveX: dir.x, moveY: dir.y };
  }

  get current(): Vec2 {
    return this.last;
  }
}

const MOVE_KEYS = ["up", "down", "left", "right"] as const;

/**
 * หลังย้ายแมพ (13 ธ.ค.): ปุ่มเดินที่กดค้างมาตั้งแต่ก่อนถึงแมพใหม่ไม่นับ จนกว่าจะปล่อยปุ่มนั้น
 * ปุ่มที่กดใหม่หลังมาถึงเดินได้ทันที · ไม่ให้ตัวละครเดินต่อเองตอนจอเปลี่ยนแมพยังบังอยู่
 */
export class HeldKeyBlock {
  private readonly blocked = new Set<keyof MoveKeys>();

  /** ปุ่มที่กดอยู่ตอนนี้ไม่นับจนกว่าจะปล่อย */
  blockHeld(keys: MoveKeys): void {
    for (const k of MOVE_KEYS) if (keys[k]) this.blocked.add(k);
  }

  /** ปุ่มที่ใช้ได้ · ปุ่มที่ปล่อยแล้วเลิกบล็อก */
  filter(keys: MoveKeys): MoveKeys {
    for (const k of MOVE_KEYS) if (!keys[k]) this.blocked.delete(k);
    return {
      up: keys.up && !this.blocked.has("up"),
      down: keys.down && !this.blocked.has("down"),
      left: keys.left && !this.blocked.has("left"),
      right: keys.right && !this.blocked.has("right"),
    };
  }

  get active(): boolean {
    return this.blocked.size > 0;
  }

  clear(): void {
    this.blocked.clear();
  }
}

/**
 * (G18.11) ปุ่มเดินที่ใช้ได้ในเฟรมนี้ · covered = ยังย้ายแมพอยู่ หรือจอเปลี่ยนแมพยังบังจอ
 * ห้องใหม่อาจมาถึงเร็วมาก (71 ms ในเครื่อง) แต่จอเปลี่ยนแมพยังบังอยู่จนแมพพร้อม (G9.77 ui/map-loading.ts อย่างน้อย MAP_COVER_MIN_MS):
 * ปุ่มที่กดตอนจอยังบังอยู่ (มองไม่เห็นแมพ) ไม่นับจนกว่าจะปล่อย ตัวจึงไม่ไหลเองใต้จอ (town-1920b ข้อ 7-2 ไหล 83 px)
 */
export function usableMoveKeys(block: HeldKeyBlock, keys: MoveKeys, covered: boolean): MoveKeys {
  if (covered) block.blockHeld(keys);
  return block.filter(keys);
}

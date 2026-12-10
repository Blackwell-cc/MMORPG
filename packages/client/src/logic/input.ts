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

/** จำทิศล่าสุดที่ส่งไป แล้วสร้างข้อความใหม่เฉพาะตอนทิศเปลี่ยน */
export class InputSender {
  private last: Vec2 = { x: 0, y: 0 };
  private seq = 0;

  /** คืนข้อความที่ต้องส่ง หรือ null เมื่อทิศเหมือนเดิม */
  next(dir: Vec2): InputMessage | null {
    if (dir.x === this.last.x && dir.y === this.last.y) return null;
    return this.force(dir);
  }

  /** ส่งทิศปัจจุบันซ้ำแม้ไม่เปลี่ยน ใช้หลังต่อใหม่ เพราะเซิร์ฟเวอร์อาจลืมทิศเดิม */
  force(dir: Vec2): InputMessage {
    this.last = { x: dir.x, y: dir.y };
    return { seq: ++this.seq, moveX: dir.x, moveY: dir.y };
  }

  get current(): Vec2 {
    return this.last;
  }
}

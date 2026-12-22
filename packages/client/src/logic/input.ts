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

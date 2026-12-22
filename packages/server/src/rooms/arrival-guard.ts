// (G9.77 · แชมป์ ทีม G 23 ธ.ค. 2026 · หัวหน้ารับแบบนี้) ช่วงกันโดนตอนมาถึงแมพ
// เครื่องผู้เล่นขึ้นจอโหลดเต็มจอจนแมพรอบตัวพร้อม (ui/map-loading.ts ของไคลเอนต์ และจอแรกตอนเข้าเกม)
// ระหว่างนั้นผู้เล่นมองไม่เห็นและกดอะไรไม่ได้: ห้องทำเหมือนตัวนี้ "หลุด" สำหรับมอน (ไม่ถูกเลือกเป็นเป้า ไม่โดนตี จึงไม่ถูกผลักและไม่ตาย)
//
// - เริ่ม: ทุกการเข้าห้องที่ได้ที่นั่งใหม่ (ตั๋วย้ายแมพ ส่งต่อห้อง เข้าเกมครั้งแรก เปิดหน้าใหม่รับช่วงตัวละคร)
//   ต่อใหม่ที่นั่งเดิม (onReconnect) ไม่เริ่มใหม่และไม่ต่อเวลา · เวลาตั้งที่เซิร์ฟเวอร์เท่านั้น
// - จบ: ข้อความเล่นเกมแรกจากตัวนั้น (เดินจริง ตี สกิล พุ่ง ยา ใช้ของ เก็บของ สวม/ถอด วาร์ป เควส ลงแต้ม ...)
//   หรือ C2S.arrived (จอโหลดปิด) หรือครบ ARRIVAL_GUARD_MS · อะไรมาก่อนก็จบตอนนั้น
// - ไม่จบ: C2S.arrived ไม่มีข้อมูล ส่งซ้ำไม่มีผล ไม่เริ่มและไม่ต่อเวลา · ปุ่มเดินทิศ 0 (หยุด) · ปิดหน้า · ตั้งชื่อ
//   แชต ปาร์ตี้ เพื่อน ส่งความเห็น ลงทะเบียนแยกจากตาราง messages ของห้อง จึงไม่จบช่วงนี้ (ไม่ใช่การเล่น)
// กันเปิดหน้าใหม่กลางไฟต์แล้วดื่มยาสบาย ๆ: ใช้ยาก็จบช่วงกันโดนทันที
import type { Client } from "colyseus";
import { ARRIVAL_GUARD_MS, C2S } from "@upclass/shared";
import type { Point } from "@upclass/shared/rules/geometry.ts";
import { parseInput } from "./validate.ts";

/** ช่วงกันโดนนานสุด (shared ARRIVAL_GUARD_MS) · หัวหน้าให้ 60 วินาที: เข้าแมพครั้งแรกบนเน็ตช้าอาจเกิน 20 วินาที (ระหว่างนี้ผู้เล่นทำอะไรไม่ได้อยู่แล้ว) */
export { ARRIVAL_GUARD_MS };

/** ข้อความในตาราง messages ที่ไม่ใช่การเล่น: ไม่จบช่วงกันโดน */
const NOT_PLAY: ReadonlySet<string> = new Set([C2S.closingPage, C2S.chooseName]);

/** ข้อความนี้จากตัวที่กำลังมาถึง = เริ่มเล่นแล้ว (จบช่วงกันโดน) */
export function endsArrival(type: string, msg: unknown): boolean {
  if (NOT_PLAY.has(type)) return false;
  if (type === C2S.input) {
    const m = parseInput(msg);
    return !!m && (m.moveX !== 0 || m.moveY !== 0);
  }
  return true;
}

/** ตัวละครในห้อง (PlayerRuntime ของ FieldRoom) ส่วนที่ใช้ที่นี่ */
interface Arriving {
  move: Point;
  buffered: unknown;
}

/** เวลาจบช่วงกันโดนต่อตัวละครในหน่วยความจำ (ผูกกับวัตถุตัวละคร: เปิดหน้าใหม่รับช่วงใช้วัตถุเดิม) */
export class ArrivalGuard {
  private readonly until = new WeakMap<object, number>();

  /** ได้ที่นั่งใหม่: เริ่มช่วงกันโดน · ms 0 = ไม่กัน (ชุดทดสอบเดิม) · ปุ่มเดินและท่าที่รอไว้ของหน้าเก่าทิ้ง ตัวจึงไม่ไหลใต้จอโหลด */
  start(rt: Arriving, now: number, ms = ARRIVAL_GUARD_MS): void {
    rt.move = { x: 0, y: 0 };
    rt.buffered = null;
    if (ms > 0) this.until.set(rt, now + ms);
    else this.until.delete(rt);
  }

  /** ยังมาไม่ถึง (มอนมองไม่เห็น ตีไม่โดน) · ครบเวลาแล้วลบทิ้ง */
  active(rt: object, now: number): boolean {
    const end = this.until.get(rt);
    if (end === undefined) return false;
    if (now < end) return true;
    this.until.delete(rt);
    return false;
  }

  /** จบช่วงกันโดน (ไม่มีช่วงอยู่ = ไม่ทำอะไร) · คืน true ถ้าเพิ่งจบ */
  end(rt: object): boolean {
    return this.until.delete(rt);
  }
}

type Handler = (this: unknown, client: Client, msg: unknown, ...rest: unknown[]) => unknown;

/**
 * ห่อตาราง messages ของห้อง: ข้อความเล่นเกมจบช่วงกันโดนก่อนทำงานตามเดิม และเพิ่มตัวรับ C2S.arrived
 * end(client) หาตัวละครเองและเรียก ArrivalGuard.end
 */
export function guardArrivalMessages<T extends Record<string, unknown>>(table: T, end: (client: Client) => void): T {
  const out: Record<string, unknown> = {};
  for (const [type, value] of Object.entries(table)) {
    if (typeof value !== "function") {
      out[type] = value;
      continue;
    }
    const fn = value as Handler;
    out[type] = function (this: unknown, client: Client, msg: unknown, ...rest: unknown[]) {
      if (endsArrival(type, msg)) end(client);
      return fn.call(this, client, msg, ...rest);
    };
  }
  out[C2S.arrived] = (client: Client) => end(client);
  return out as T;
}

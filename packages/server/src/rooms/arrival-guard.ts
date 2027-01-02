// (G9.77 · แชมป์ ทีม G 23 ธ.ค. 2026 · G1.31 เจ้าของสั่ง 27 ธ.ค.) ช่วงกันโดนตอนมาถึงแมพ
// เครื่องผู้เล่นขึ้นจอโหลดเต็มจอจนแมพรอบตัวพร้อม (ui/map-loading.ts ของไคลเอนต์ และจอแรกตอนเข้าเกม)
// ระหว่างนั้นผู้เล่นมองไม่เห็นและกดอะไรไม่ได้: ห้องทำเหมือนตัวนี้ "หลุด" สำหรับมอน (ไม่ถูกเลือก ไม่โดน ไม่ถูกผลัก)
//
// - เริ่ม: ทุกการเข้าห้องที่ได้ที่นั่งใหม่ (ตั๋วย้ายแมพ ส่งต่อห้อง เข้าเกมครั้งแรก เปิดหน้าใหม่รับช่วง) เวลาตั้งที่เซิร์ฟเวอร์เท่านั้น
// - จอโหลดปิด (C2S.arrived) หรือเริ่มเดิน: เหลืออีก ARRIVAL_GRACE_MS ให้ตั้งตัว (เดินระหว่างนั้นได้)
// - จบทันที: ลงมือเล่น (PLAY: ตี สกิล พุ่ง ใช้ของ เก็บของ สวม/ถอด วาร์ป เควส ลงแต้ม เปลี่ยนอาชีพ)
//   ใช้ยาก็จบ จึงเปิดหน้าใหม่กลางไฟต์แล้วดื่มยาสบาย ๆ ไม่ได้
// - ข้อความอื่นไม่จบ: เครื่องผู้เล่นส่งเองระหว่างจอโหลด (จุดเกิดมอน พื้นที่ AUTO ยกเลิกเล็ง) · G1.31 คือบั๊กจากตรงนี้:
//   เดิมนับทุกข้อความที่ไม่อยู่ในข้อยกเว้น คำขอจุดเกิดมอน (G18.69) จึงเลิกกันโดนตั้งแต่จอยังไม่ปิด
//   ข้อความใหม่ในอนาคตไม่จบช่วงนี้จนกว่าจะเติมใน PLAY
// - C2S.arrived ไม่มีข้อมูล ส่งซ้ำไม่มีผล ไม่เริ่มและไม่ต่อเวลา · ครบ arrivalGuardMs ของห้อง (5 นาที) จบเอง: ตัวที่ยังไม่ลงมือทำอะไรไม่ได้เปรียบใคร
// - ต่อใหม่ที่นั่งเดิม (onReconnect): ได้ช่วงตั้งตัว ARRIVAL_GRACE_MS (ระหว่างหลุดมอนไม่เห็นอยู่แล้ว)
// - (G17.77 เจ้าของสั่ง 2 ม.ค. 2027) หน้าที่เพิ่งรีเฟรชเพราะอัปเดตแต่ผู้เล่นยังไม่กลับมากดอ่าน (BetaJoinOptions.resting):
//   ช่วงเดียวกันแต่ไม่มีเวลาหมด จนหน้าเกมส่ง C2S.arrived ตอนกดปุ่ม หรือผู้เล่นลงมือเล่นเอง · ระหว่างนั้นไม่ได้ส่วนแบ่งปาร์ตี้
import type { Client } from "colyseus";
import { ARRIVAL_GUARD_MS, C2S } from "@upclass/shared";
import type { Point } from "@upclass/shared/rules/geometry.ts";
import { parseInput } from "./validate.ts";

/** ช่วงกันโดนนานสุด (shared ARRIVAL_GUARD_MS) · หัวหน้าให้ 60 วินาที: เข้าแมพครั้งแรกบนเน็ตช้าอาจเกิน 20 วินาที (ระหว่างนี้ผู้เล่นทำอะไรไม่ได้อยู่แล้ว) */
export { ARRIVAL_GUARD_MS };

/** (G1.31) ห้องรอจอโหลดได้นานเท่านี้ (แท็บถูกพับ เครื่องช้ามาก) · จอโหลดเองเปิดไม่เกิน 55 วินาที */
export const ARRIVAL_HOLD_MS = 5 * 60_000;
/** (G1.31) เวลาตั้งตัวหลังจอโหลดปิด หรือหลังต่อใหม่ */
export const ARRIVAL_GRACE_MS = 5000;

/** (G17.77) ยืนพักรอผู้เล่นกลับมา: ไม่มีเวลาหมด */
export const ARRIVAL_REST_MS = Infinity;
/** (G17.77) หน้าเกมบอกตอนเข้าห้องว่าเพิ่งรีเฟรชเพราะอัปเดต */
export const wantsRest = (options: unknown): boolean => (options as { resting?: unknown } | null | undefined)?.resting === true;

/** ข้อความที่เป็นการลงมือเล่น: จบช่วงกันโดนทันที · เดิน (C2S.input) ดูที่ arrivalStep */
const PLAY: ReadonlySet<string> = new Set([
  C2S.attack, C2S.dash, C2S.useItem, C2S.pickup, C2S.equip, C2S.unequip, C2S.warp, C2S.revive, C2S.rescue,
  C2S.allocateStats, C2S.learnSkills, C2S.resetSkills, C2S.changeJob, "mainQuestAction",
]);

/** ผลของข้อความต่อช่วงกันโดน: play = จบ · here = จอปิดแล้ว (เริ่มช่วงตั้งตัว) · undefined = ไม่มีผล */
export type ArrivalStep = "play" | "here" | undefined;

export function arrivalStep(type: string, msg: unknown): ArrivalStep {
  if (type === C2S.arrived) return "here";
  if (type === C2S.input) {
    const m = parseInput(msg);
    return m && (m.moveX !== 0 || m.moveY !== 0) ? "here" : undefined;
  }
  return PLAY.has(type) ? "play" : undefined;
}

/** ตัวละครในห้อง (PlayerRuntime ของ FieldRoom) ส่วนที่ใช้ที่นี่ */
interface Arriving {
  move: Point;
  buffered: unknown;
}

/** เวลาจบช่วงกันโดนต่อตัวละครในหน่วยความจำ (ผูกกับวัตถุตัวละคร: เปิดหน้าใหม่รับช่วงใช้วัตถุเดิม) */
export class ArrivalGuard {
  private readonly until = new WeakMap<object, number>();
  /** จอโหลดปิดแล้ว กำลังอยู่ในช่วงตั้งตัว */
  private readonly here = new WeakSet<object>();

  /** ได้ที่นั่งใหม่: เริ่มช่วงกันโดน · ms 0 = ไม่กัน (ชุดทดสอบเดิม) · ปุ่มเดินและท่าที่รอไว้ของหน้าเก่าทิ้ง ตัวจึงไม่ไหลใต้จอโหลด */
  start(rt: Arriving, now: number, ms = ARRIVAL_GUARD_MS): void {
    rt.move = { x: 0, y: 0 };
    rt.buffered = null;
    this.here.delete(rt);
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

  /** (G7.161) จอโหลดยังไม่ปิด */
  loading(rt: object, now: number): boolean {
    return this.active(rt, now) && !this.here.has(rt);
  }

  /** (G17.77) ยืนพักหลังอัปเดต ผู้เล่นยังไม่กลับมา */
  resting(rt: object): boolean {
    return this.until.get(rt) === Infinity;
  }

  /** จอโหลดปิดหรือเริ่มเดิน: เหลือช่วงตั้งตัว ครั้งเดียวต่อการมาถึง · ไม่มีช่วงกันโดนอยู่ = ไม่ทำอะไร */
  arrived(rt: object, now: number): void {
    if (!this.active(rt, now) || this.here.has(rt)) return;
    this.here.add(rt);
    this.until.set(rt, Math.min(this.until.get(rt)!, now + ARRIVAL_GRACE_MS));
  }

  /** ต่อใหม่ที่นั่งเดิม: ช่วงตั้งตัว · จอโหลดยังไม่ปิดตั้งแต่ก่อนหลุด = ช่วงเดิมเดินต่อ */
  back(rt: object, now: number): void {
    if (this.active(rt, now)) return;
    this.here.add(rt);
    this.until.set(rt, now + ARRIVAL_GRACE_MS);
  }

  /** จบช่วงกันโดน (ไม่มีช่วงอยู่ = ไม่ทำอะไร) · คืน true ถ้าเพิ่งจบ */
  end(rt: object): boolean {
    return this.until.delete(rt);
  }
}

type Handler = (this: unknown, client: Client, msg: unknown, ...rest: unknown[]) => unknown;

/**
 * ห่อตาราง messages ของห้อง: บอกห้องว่าข้อความนี้มีผลต่อช่วงกันโดนอย่างไรก่อนทำงานตามเดิม และเพิ่มตัวรับ C2S.arrived
 * onStep(client, step) หาตัวละครเองและเรียก ArrivalGuard.end / arrived
 */
export function guardArrivalMessages<T extends Record<string, unknown>>(table: T, onStep: (client: Client, step: "play" | "here") => void): T {
  const out: Record<string, unknown> = {};
  for (const [type, value] of Object.entries(table)) {
    if (typeof value !== "function") {
      out[type] = value;
      continue;
    }
    const fn = value as Handler;
    out[type] = function (this: unknown, client: Client, msg: unknown, ...rest: unknown[]) {
      const step = arrivalStep(type, msg);
      if (step) onStep(client, step);
      return fn.call(this, client, msg, ...rest);
    };
  }
  out[C2S.arrived] = (client: Client) => onStep(client, "here");
  return out as T;
}

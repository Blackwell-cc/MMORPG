// แสงจุดคลิกเดิน V96.4 ของ Codex: ผลของคำสั่งเดินและอายุแสงแต่ละจุด · เจ้าของไฟล์: ลูกทีม ง เพิ่ม 14 ธันวาคม 2026
//
// ภาพอย่างเดียว ไม่มีผลกับการเดิน ความเร็ว หรือเซิร์ฟเวอร์ (coord/visual-handoff-v96.md หัวข้อ การส่งให้ทีม Claude หลังอนุมัติ)
// - คลิกขวาที่พื้น (ตัวเราในเครื่องเท่านั้น ไม่นับคลิก NPC/มอน หรือคลิกที่ข้ามไป) = แสงหนึ่งจุดที่ปลายทางจริง
//   direct = ปลายทางอยู่ช่องเดียวกับจุดคลิก · adjusted = คนละช่อง (คลิกน้ำ/ของ ได้ช่องที่ไปได้ใกล้สุด) · no-route = จุดคลิก กากบาท
// - คลิกถี่: แสงเก่าจางตามเวลาของมันเอง เก็บได้ถึง 3 จุด แต่คำสั่งล่าสุดเท่านั้นเป็นจุดหมาย
// - จุดหมายล่าสุดเก็บแยกจากภาพ: ติดจริงระหว่างเดิน (ClickMover หยุดด้วย blocked) = กากบาทครั้งเดียวที่จุดหมาย แม้แสงหายไปแล้ว
// - หยุดด้วยเหตุอื่น (ถึงแล้ว เปลี่ยนใจ กด WASD คุย พุ่ง ล้ม หลุด ย้ายแมพ) = ลืมจุดหมาย ไม่มีกากบาท · ย้ายแมพ = ล้างภาพด้วย
// - blocked ที่มากับเฟรมที่ห่างจากเฟรมก่อนนาน (หน้าเว็บค้าง สลับแท็บกลับมา) ไม่ใช่ติดจริง: ClickMover ไม่เห็นตัวขยับเพราะไม่มีเฟรม
//   ลืมจุดหมาย ไม่มีกากบาท (นับไว้ใน stalledBlocked) · การเดินเป็นแบบเดิม (ClickMover หยุดเดินเอง ไม่ได้แก้ในงานนี้)
import { durationS, touchS } from "../art/world/codex/walk-marker-v96/paint-walk-marker.mjs";
import type { ClickMoveStop } from "./click-move.ts";
import type { RoutePoint } from "./route.ts";

export type WalkMarkerResult = "direct" | "adjusted" | "no-route" | "blocked";

export const WALK_MARKER = {
  /** เวลารวมของภาพ (วินาที) จากตัววาดของ Codex */
  durationS,
  touchS,
  /** ขอบวาดจากจุดยึด [ซ้าย บน ขวา ล่าง] พิกเซลโลก (manifest.bounds) ใช้ตัดนอกกล้อง */
  bounds: [-74, -74, 74, 60] as const,
  /** แสงที่ยังจางอยู่พร้อมกันได้มากสุด (manifest.policy) */
  maxLive: 3,
  logMax: 40,
  /** เฟรมที่รายงาน blocked ห่างจากเฟรมก่อนเกินนี้ (ms) = หน้าเว็บค้าง ไม่ใช่ติดจริง (ClickMover ถือว่าติดเมื่อไม่ขยับ 600 ms) */
  stallGapMs: 250,
} as const;

/** แสงหนึ่งจุด · startAt = performance.now() ตอนเกิด (ภาพอยู่ที่ t = 0) */
export interface WalkMarkerView {
  readonly id: number;
  readonly x: number;
  readonly y: number;
  readonly result: WalkMarkerResult;
  readonly startAt: number;
}

/** บันทึกให้สคริปต์ทดสอบอ่าน (หาอันใหม่ด้วย at ไม่ใช่จำนวน เพราะเก่าสุดถูกลบ) */
export interface WalkMarkerLogEntry {
  at: number;
  id: number;
  result: WalkMarkerResult;
  x: number;
  y: number;
  clicked?: RoutePoint;
}

/**
 * ผลของคำสั่งเดินบนพื้น · route = ทางที่ ClickMover หาได้ (undefined = หาไม่ได้)
 * เทียบช่องด้วยตารางหาทาง (grid.cellOf): ปลายทางถูกเลื่อนเข้ากลางช่องอยู่แล้ว เทียบพิกัดตรง ๆ จะไม่เท่ากันแทบทุกครั้ง
 */
export function classifyWalk(
  cellOf: (p: RoutePoint) => number,
  clicked: RoutePoint,
  route: readonly RoutePoint[] | undefined,
): { result: Exclude<WalkMarkerResult, "blocked">; x: number; y: number } {
  const end = route?.[route.length - 1];
  if (!end) return { result: "no-route", x: clicked.x, y: clicked.y };
  return { result: cellOf(end) === cellOf(clicked) ? "direct" : "adjusted", x: end.x, y: end.y };
}

const alive = (now: number) => (m: WalkMarkerView) => now - m.startAt < WALK_MARKER.durationS * 1000;

export class WalkMarkers {
  private seq = 0;
  private marks: WalkMarkerView[] = [];
  /** จุดหมายล่าสุดของการเดินบนพื้น · token = บันทึกของ ClickMover ของคำสั่งนั้น (กัน blocked ของคำสั่งเก่า) */
  private dest: { token: object; x: number; y: number } | undefined;
  readonly log: WalkMarkerLogEntry[] = [];
  /** blocked ที่ไม่วาดกากบาทเพราะมากับเฟรมที่หน้าเว็บค้าง (ไว้ตรวจ) */
  stalledBlocked = 0;

  /**
   * คลิกขวาที่พื้นแล้ว ClickMover หาทางเสร็จ (เรียกหลัง clickMove.start) · token = บันทึกการเดินของคำสั่งนี้
   * หาทางได้ = เป็นจุดหมายล่าสุด · หาไม่ได้ = ไม่มีจุดหมาย (ตัวไม่ได้เดิน)
   */
  click(token: object, clicked: RoutePoint, route: readonly RoutePoint[] | undefined, cellOf: (p: RoutePoint) => number, now: number): WalkMarkerView {
    const c = classifyWalk(cellOf, clicked, route);
    this.dest = c.result === "no-route" ? undefined : { token, x: c.x, y: c.y };
    return this.add(c.result, c.x, c.y, now, { x: clicked.x, y: clicked.y });
  }

  /**
   * ClickMover หยุดเดิน (ทุกเหตุ ทุกชนิดเป้า) · blocked ของคำสั่งล่าสุด = กากบาทครั้งเดียวที่จุดหมายล่าสุด
   * frameGapMs = เวลาจากเฟรมก่อนถึงเฟรมที่รายงาน · เกิน stallGapMs = หน้าเว็บค้าง ไม่วาดกากบาท · คืนแสงที่เพิ่ม (ถ้ามี)
   */
  stopped(token: object, reason: ClickMoveStop, now: number, frameGapMs = 0): WalkMarkerView | undefined {
    if (reason === "map" || reason === "transfer") {
      this.clear();
      return undefined;
    }
    const dest = this.dest;
    if (!dest || dest.token !== token) return undefined;
    this.dest = undefined;
    if (reason !== "blocked") return undefined;
    if (frameGapMs > WALK_MARKER.stallGapMs) {
      this.stalledBlocked++;
      return undefined;
    }
    return this.add("blocked", dest.x, dest.y, now);
  }

  /** ล้างทั้งภาพและจุดหมาย (เปลี่ยนแมพ) */
  clear(): void {
    this.marks = [];
    this.dest = undefined;
  }

  /** แสงที่ยังไม่หมดอายุ เก่าไปใหม่ (ทิ้งที่หมดแล้ว · รายการเดิมถ้าไม่มีอะไรเปลี่ยน) */
  live(now: number): readonly WalkMarkerView[] {
    if (this.marks.some((m) => !alive(now)(m))) this.marks = this.marks.filter(alive(now));
    return this.marks;
  }

  /** จุดหมายที่รอรับ blocked อยู่ (ไว้ตรวจ) */
  get destination(): RoutePoint | undefined {
    return this.dest ? { x: this.dest.x, y: this.dest.y } : undefined;
  }

  private add(result: WalkMarkerResult, x: number, y: number, now: number, clicked?: RoutePoint): WalkMarkerView {
    const m: WalkMarkerView = { id: ++this.seq, x, y, result, startAt: now };
    const next = [...this.marks.filter(alive(now)), m];
    while (next.length > WALK_MARKER.maxLive) next.shift();
    this.marks = next;
    this.log.push({ at: now, id: m.id, result, x, y, ...(clicked ? { clicked } : {}) });
    if (this.log.length > WALK_MARKER.logMax) this.log.shift();
    return m;
  }
}

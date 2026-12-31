// (G12.15 แชมป์ 23 ธ.ค.) เจ้าของสั่งจากรอบเล่นจริง: ตั้งค่า AUTO แล้วมีผลทันที ไม่มีปุ่มบันทึกหรือตกลง
// ส่วนที่ไม่แตะหน้าเว็บ (ทดสอบได้ด้วย node): ปุ่ม AUTO ทำอะไร · เขียนค่าลงเครื่องแบบรอสั้น ๆ · ทนสัญญาณหลุดสั้น ๆ
import { autoChoice, type AutoChoice } from "./auto-hunt.ts";

/** สัญญาณหลุดหรือสถานะห้องหายชั่วครู่ ไม่จบการล่า: รอได้นานเท่านี้ (มิลลิวินาที) ก่อนหยุด */
// (G12.37 เจ้าของสั่ง 31 ธ.ค. 2026) เดิม 2 วินาที: เน็ตสะดุดหรือแท็บที่พับอยู่ต่อใหม่ช้ากว่านั้น แล้ว AUTO หยุดเอง · ห้องเก็บที่ไว้ 30 วินาที
export const AUTO_BLIP_MS = 20_000;
/** เขียนค่าตั้ง AUTO ลงเครื่องหลังเลิกขยับนานเท่านี้ (ลากแถบเลื่อนไม่เขียนทุกพิกเซล) · ค่าในเกมเปลี่ยนทันที */
export const AUTO_SAVE_DELAY_MS = 200;

/**
 * กดปุ่มบนแถบ AUTO: settings = ปุ่มฟันเฟือง (เปิดหน้าตั้งค่า) · ไม่ใช่ = ปุ่ม AUTO (เริ่ม/หยุด)
 * (G12.15) เปิดหน้าตั้งค่าตอนกำลังล่า ไม่หยุดล่าแล้ว
 */
export function autoPress(running: boolean, settings: boolean): "stop" | "open" | "start" {
  if (settings) return "open";
  return running ? "stop" : "start";
}

/** ข้อความปุ่มหลักในหน้าต่าง AUTO: บอกสถานะตอนนี้ด้วยสิ่งที่กดแล้วจะเกิด */
export function autoGoLabel(running: boolean): string {
  return running ? "■   หยุดล่า" : "▶   เริ่มล่า";
}

/**
 * ค่าตั้งที่ใช้ล่าไม่ได้ระหว่างล่า (เช่นไม่เหลือเป้าหรือท่าโจมตี):
 * หน้าต่างเปิดอยู่ = พักรอให้แก้ (ผู้เล่นกำลังติ๊ก) · หน้าต่างปิด = หยุดพร้อมเหตุผล · ไม่มีปัญหา = ล่าต่อ
 */
export function autoProblemStep(problem: string | undefined, windowOpen: boolean): "go" | "pause" | "stop" {
  if (!problem) return "go";
  return windowOpen ? "pause" : "stop";
}

/**
 * (G12.15) สัญญาณหรือสถานะห้องหายชั่วครู่: จำเวลาที่เริ่มหาย ถ้ากลับมาก่อน AUTO_BLIP_MS ล่าต่อ ไม่งั้นหยุด
 * ok = เห็นห้อง ตัวเรา และเชื่อมต่ออยู่ในเฟรมนี้
 */
export function autoBlip(lostAt: number | undefined, ok: boolean, now: number, limit = AUTO_BLIP_MS): { lostAt?: number; stop: boolean } {
  if (ok) return { stop: false };
  const since = lostAt ?? now;
  return now - since >= limit ? { lostAt: since, stop: true } : { lostAt: since, stop: false };
}

/**
 * ค่าที่หน้าต่างส่งมาระหว่างติ๊ก → ค่าที่ AUTO ใช้ทันที
 * autoChoice เติม "ไม่ติ๊กมอนเลย" เป็นทุกชนิด (ใช้กับค่าที่โหลดจากเครื่อง) · ตอนติ๊กสด ๆ ต้องคงเป็นว่าง
 * ไม่งั้นหน้าต่างบอก 0 ชนิดแต่ AUTO ยังล่าทุกตัวเงียบ ๆ · ว่างแล้ว canHunt บอกเหตุผล AUTO พักหรือหยุดพร้อมเหตุผล
 */
export function autoLiveChoice(draft: AutoChoice, types: readonly string[]): AutoChoice {
  const config = autoChoice(draft, types);
  if (!draft.targets.some((id) => types.includes(id))) config.targets = [];
  return config;
}

type Timer = unknown;
/** เขียนค่าล่าสุดหลังเงียบไป delay มิลลิวินาที · flush เขียนที่ค้างทันที (ก่อนโหลดใหม่ เปลี่ยนแมพ หรือปิดฉาก) */
export class SaveSoon<T> {
  private pending: { value: T } | undefined;
  private timer: Timer | undefined;
  constructor(
    private readonly write: (value: T) => void,
    private readonly delay = AUTO_SAVE_DELAY_MS,
    private readonly later: (fn: () => void, ms: number) => Timer = (fn, ms) => setTimeout(fn, ms),
    private readonly clear: (t: Timer) => void = (t) => clearTimeout(t as ReturnType<typeof setTimeout>),
  ) {}
  get waiting() { return !!this.pending; }
  push(value: T): void {
    this.pending = { value };
    if (this.timer !== undefined) this.clear(this.timer);
    this.timer = this.later(() => this.flush(), this.delay);
  }
  flush(): void {
    if (this.timer !== undefined) this.clear(this.timer);
    this.timer = undefined;
    const p = this.pending;
    this.pending = undefined;
    if (p) this.write(p.value);
  }
}

/** (G12.29) จำมอนที่ตีเราไว้นานเท่านี้หลังโดน (หรือถูกง้างใส่) ครั้งสุดท้าย */
export const THREAT_MS = 5000;
/**
 * (G12.29) มอนตัวไหนกำลังตีเรา: จากเหตุการณ์ง้างท่าและโดนตีที่ห้องส่งมาอยู่แล้ว (ActionEvent.targetId, HitEvent) ไม่มีข้อความเครือข่ายใหม่
 * AUTO กำลังตีตัวนั้นอยู่ = จำต่อ (hold) จะได้ตีให้จบแม้มันสตันหรือตีพลาดอยู่
 */
export class ThreatWatch {
  private readonly until = new Map<string, number>();
  /** (G12.31) โดนตีจริงครั้งล่าสุดเมื่อไร (ไม่นับแค่ถูกง้างใส่) */
  private hurtAt = Number.NEGATIVE_INFINITY;
  hurt(id: string, now: number): void {
    this.struck(id, now);
    this.hurtAt = now;
  }
  /** (G12.31) เพิ่งโดนมอนตีภายในเวลานี้ไหม */
  hurtWithin(ms: number, now: number): boolean { return now - this.hurtAt <= ms; }
  struck(id: string, now: number): void { this.until.set(id, now + THREAT_MS); }
  has(id: string, now: number): boolean { return now < (this.until.get(id) ?? Number.NEGATIVE_INFINITY); }
  hold(id: string, now: number): void { if (this.has(id, now)) this.struck(id, now); }
  /** ลืมตัวที่หมดเวลา และตัวที่ตายหรือหายไป (มอนเกิดใหม่ใช้รหัสเดิม) */
  keep(alive: (id: string) => boolean, now: number): void {
    for (const id of this.until.keys()) if (!this.has(id, now) || !alive(id)) this.until.delete(id);
  }
}

/** (G12.33) ตัวสุดท้ายที่ตีเราจบแล้ว รอเท่านี้ก่อนหยุด: ฝูงเดียวกันที่กำลังวิ่งมาถึงช้ากว่าไม่ได้ตีตัวที่ยืนเฉย */
export const END_CALM_MS = 2500;
/** (G12.33) AUTO กำลังจะหยุด · foeAt = เห็นตัวที่ต้องสู้ล่าสุดเมื่อไร */
export type AutoEnding = { why: string; since: number; foeAt?: number; told?: boolean };
/**
 * (G12.33) หยุดได้หรือยัง · fighting = ยังมีตัวที่ต้องสู้ · chased = มีมอนใกล้ตัวกำลังไล่
 * ไม่มีใครตีและไม่มีใครไล่ตั้งแต่แรก = หยุดทันทีเหมือนเดิม
 */
export function endingStep(e: AutoEnding, fighting: boolean, chased: boolean, now: number): boolean {
  if (fighting) { e.foeAt = now; return false; }
  const from = e.foeAt ?? (chased ? e.since : Number.NEGATIVE_INFINITY);
  return now - from >= END_CALM_MS;
}

/** (G12.16) ตีเป้าเดิมนานเท่านี้ (นับเฉพาะเวลาที่ตีจริง) โดยมันถูกคืนเลือดซ้ำ ๆ หรือเลือดเต็มอยู่ตลอด = ตีไม่เข้า (เช่นยิงข้ามลำธาร) */
export const AUTO_STALL_MS = 8000;
/** (G12.16) เลือดไม่ลดต่ำกว่าเดิมเลยนานเท่านี้ แม้ไม่เต็ม = ฟื้นเร็วเท่าที่เราตี ก็ข้าม */
export const AUTO_STALL_SLOW_MS = 20_000;
/** (G12.16) ข้ามมอนตัวที่ตีไม่เข้านานเท่านี้ แล้วไปตัวถัดไป (ไม่หยุดล่า ไม่ขึ้นข้อความ) · ตัวนั้นตายหรือเกิดใหม่ = เลิกข้าม */
export const AUTO_STALL_SKIP_MS = 20_000;
/** เลือด+โล่ตั้งแต่สัดส่วนนี้ของค่าสูงสุดที่เห็น = "กลับมาเกือบเต็ม" */
export const AUTO_STALL_NEAR_FULL = 0.95;
/** ถูกคืนเกือบเต็มกี่ครั้งถึงนับว่าคืนซ้ำ ๆ */
const STALL_RESTORES = 3;
/** ช่วงห่างระหว่างการตัดสินใจตีสองครั้งที่นับเป็นเวลาตีได้มากที่สุด: ช่วงเดินเข้าหา เก็บของ หรือพัก ไม่นับ */
const STALL_GAP_MS = 1000;

/**
 * (G12.16) ดูว่าเป้าที่ AUTO กำลังตี "ตีเข้า" ไหม จากเลือด+โล่ (นับเฉพาะเวลาที่ตีจริง)
 * - คืนเกือบเต็ม = เลือดลงต่ำกว่า 95% ของค่าสูงสุดแล้วกลับมาถึง 95%: เริ่มนับค่าต่ำสุดใหม่จากตรงนั้น
 *   (ฟื้นครั้งเดียวกลางไฟต์ หรือมอนเกิดใหม่รหัสเดิม แล้วสู้ปกติ = ไม่ข้าม)
 * - ข้ามเมื่อ: คืนเกือบเต็มตั้งแต่ 3 ครั้ง และตีมาแล้ว 8 วินาทีนับจากครั้งแรก (ยิงข้ามน้ำ เซิร์ฟเวอร์คืนเลือดทุกครั้ง)
 *   หรือ 8 วินาทีไม่มีค่าต่ำใหม่ขณะยังเกือบเต็ม (ตีไม่เข้าเลย) หรือ 20 วินาทีไม่มีค่าต่ำใหม่เลย (ฟื้นเท่าที่ตี)
 * - (G12.35) refills = บอส: โล่เต็มใหม่ตามช่วงเลือด (และเลือดเพิ่มเมื่อมีคนมาร่วม) ไม่ใช่ตีไม่เข้า จึงเริ่มนับจากค่าใหม่ทุกครั้ง
 *   และไม่นับเป็นการถูกคืนเลือด · ข้ามเฉพาะเมื่อ 20 วินาทีไม่ลดเลย
 * ตัดสินฝั่งไคลเอนต์เท่านั้น กติกาเซิร์ฟเวอร์ไม่เปลี่ยน
 */
export class StallWatch {
  private id: string | undefined;
  private high = 0;
  private low = Number.POSITIVE_INFINITY;
  private spent = 0;
  private restores = 0;
  private restoreSpent = 0;
  private dipped = false;
  private prior = 0;
  private last = 0;

  /** เรียกทุกครั้งที่ AUTO สั่งตีเป้านี้ · คืน true = ตีไม่เข้าแล้ว ให้ข้ามตัวนี้ */
  attack(target: { id: string; hp: number; shield?: number | undefined }, now: number, refills = false): boolean {
    const life = target.hp + Math.max(0, target.shield ?? 0);
    if (target.id !== this.id) {
      this.clear();
      this.id = target.id;
      this.high = this.low = this.prior = life;
      this.last = now;
      return false;
    }
    const dt = Math.min(Math.max(0, now - this.last), STALL_GAP_MS);
    this.last = now;
    this.spent += dt;
    if (this.restores > 0) this.restoreSpent += dt;
    if (refills) {
      if (life < this.low || life > this.prior) {
        this.low = life;
        this.spent = 0;
      }
      this.prior = life;
      const stalled = this.spent >= AUTO_STALL_SLOW_MS;
      if (stalled) this.clear();
      return stalled;
    }
    if (life > this.high) this.high = life;
    const nearFull = life >= this.high * AUTO_STALL_NEAR_FULL;
    if (!nearFull) this.dipped = true;
    else if (this.dipped) {
      // ถูกคืนเกือบเต็ม: นับค่าต่ำสุดใหม่จากตรงนี้ (ไฟต์ปกติหลังฟื้นต้องไม่ถูกข้ามเพราะค่าต่ำเก่า)
      this.dipped = false;
      this.restores += 1;
      this.low = life;
      this.spent = 0;
    }
    if (life < this.low) {
      this.low = life;
      this.spent = 0;
    }
    const stalled = (this.restores >= STALL_RESTORES && this.restoreSpent >= AUTO_STALL_MS)
      || (nearFull && this.spent >= AUTO_STALL_MS)
      || this.spent >= AUTO_STALL_SLOW_MS;
    if (stalled) this.clear();
    return stalled;
  }

  clear(): void {
    this.id = undefined;
    this.high = 0;
    this.low = Number.POSITIVE_INFINITY;
    this.spent = this.restores = this.restoreSpent = 0;
    this.dipped = false;
  }
}

/**
 * (G12.16) รายการข้ามผูกกับรหัสมอน: ตัวที่ข้ามไว้ตาย หายไป หรือหมดเวลาข้าม = เอาออกจากรายการ
 * มอนเกิดใหม่ใช้รหัสเดิม (คนอื่นฆ่าตัวที่เราข้าม แล้วมันเกิดใหม่ใน 4 วินาที) ต้องตีได้อีก
 */
export function releaseStalled(stalled: Set<string>, avoid: Map<string, number>, alive: (id: string) => boolean): void {
  for (const id of stalled) {
    if (!avoid.has(id)) stalled.delete(id);
    else if (!alive(id)) {
      avoid.delete(id);
      stalled.delete(id);
    }
  }
}

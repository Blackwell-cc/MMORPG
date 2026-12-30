// (G9.77 แชมป์ ทีม G · เจ้าของสั่ง 23 ธ.ค.) จอโหลดตอนเปลี่ยนแมพ: ขึ้นเต็มจอทุกครั้ง เตรียมแมพให้พร้อมก่อน แล้วค่อยให้เข้าเล่น
//
// ลำดับ: ได้ตั๋ว → ออกห้องเดิม → เข้าห้องใหม่ทันที (ใช้ตั๋วภายในไม่กี่ร้อย ms ไม่เสี่ยงตั๋วหมดอายุ 30 วินาที)
//   → ห้องส่งตัวเรามา → ฉากสร้างแมพใหม่ที่จุดมาถึง → รอของในจอครบ (พื้น ของประกอบ ประตู คน มอน) ถอดรหัสแล้ว
//   และวาดลงจอติดกันหลายเฟรม → จางจอออก
// ไม่โหลดแมพก่อนเข้าห้อง: ก่อนเข้าห้องไม่รู้จุดมาถึงจริง (ห้องอาจพาไปห้องอื่น) และไม่รู้ว่ามอนตัวไหนอยู่ในจอ
//
// เปอร์เซ็นต์ = ขั้นที่ผ่านจริง + ส่วนของของในจอที่โหลดแล้ว (ไม่ใช่ตัวจับเวลา) · ถึง 100 เมื่อเปิดเท่านั้น

import { ARRIVAL_GUARD_MS } from "@upclass/shared";
import { TOWN_MAP_ID } from "@upclass/shared/data/world.ts";
import { ARRIVAL_MAX_MS, ARRIVAL_TOWN_MAX_MS } from "./loading.ts";
import { coverProgress, RestWait } from "./entry-rest.ts";

/**
 * (G9.123 เจ้าของแจ้ง 31 ธ.ค. 2026) เข้าห้องแล้วแต่ไม่มีตัวเรา (ค้างที่ 15%): ปกติมาในไม่ถึงครึ่งวินาที (เน็ตช้าวัดได้ 0.4)
 * นาน MAP_COVER_LOST_MS = ขึ้นปุ่มลองใหม่ที่โหลดหน้าใหม่ · นาน MAP_COVER_RELOAD_MS = โหลดหน้าใหม่ให้เอง (กลับที่นั่งเดิม ที่เดิม)
 */
export const MAP_COVER_LOST_MS = 8_000;
export const MAP_COVER_RELOAD_MS = 20_000;
/** โหลดหน้าใหม่เองได้ครั้งเดียวในช่วงนี้ (กันวนโหลดไม่จบ) หลังจากนั้นเหลือปุ่ม */
export const MAP_COVER_RELOAD_GAP_MS = 120_000;
/** แสดงอย่างน้อยเท่านี้ แมพที่อยู่ในแคชผ่านเร็วโดยไม่กะพริบ */
export const MAP_COVER_MIN_MS = 500;
/** ของในจอครบติดกันนานเท่านี้ (หลายเฟรมที่วาดจริง ไม่ใช่แค่ไฟล์มาครบ) ถึงเปิด */
export const MAP_COVER_PAINT_MS = 120;
/** มีไฟล์โหลดพลาด: ขอใหม่ทุกเท่านี้ ไม่เกิน MAP_COVER_AUTO_RETRIES รอบ */
export const MAP_COVER_RETRY_MS = 3000;
export const MAP_COVER_AUTO_RETRIES = 3;
/** ไม่มีอะไรคืบหน้านานเท่านี้ = ขึ้นข้อความพร้อมปุ่มลองใหม่ (ไฟล์ใหญ่สุดของแมพ ~2.7 MB ที่ 1.6 Mbps ใช้ ~14 วินาที) */
export const MAP_COVER_HELP_MS = 20000;
/** ลองใหม่ครบแล้วยังพลาด แต่ของในจอมาแล้วอย่างน้อยเท่านี้และนิ่ง: เปิดให้เล่น ชิ้นพื้นที่ขาดวาดจากภาพแผนที่ (เหมือนจอแรก) */
export const MAP_COVER_STALL_COVERAGE = 0.85;
export const MAP_COVER_STALL_MS = 5000;
/**
 * ห้องกันตัวเราจากมอนนานสุด ARRIVAL_GUARD_MS นับจากเข้าห้อง (server rooms/arrival-guard.ts)
 * จอยังบังอยู่ใกล้หมดช่วงนั้น: ขึ้นข้อความเสมอ ผู้เล่นรู้ตัว ไม่ถูกตีตายหลังจอเงียบ ๆ
 * (G9.77 หัวหน้าสั่ง) เน็ตยังมาและไม่มีไฟล์พลาด = ข้อความสงบไม่มีปุ่ม (calm) เพราะปุ่มลองใหม่ตอนนั้นไม่ช่วยอะไร
 */
export const MAP_COVER_GUARD_MS = ARRIVAL_GUARD_MS - 5000;

/**
 * (G9.82 หัวหน้าสั่ง 23 ธ.ค.) เพดานของจอเปลี่ยนแมพ เท่ากับจอแรก: แมพมีมอน 55 วินาที · เมือง 75 วินาที
 * นับจากตอนเครื่องได้ห้องใหม่ (ใกล้ตอนห้องเริ่มช่วงกันโดนที่สุดที่เครื่องรู้ · ห้องเริ่มก่อนได้ไม่เกินเวลาส่งคำตอบมา)
 * 55 + ห้องเริ่มก่อน 2 + จาง 0.42 วินาที < 60: ผู้เล่นเน็ตช้ามากไม่ถูกตีอยู่หลังจอ · ภาพยังโหลดต่อหลังจอเปิด (เหมือนจอแรก)
 */
export function mapCoverLimit(mapId: string | undefined): number {
  return mapId === TOWN_MAP_ID ? ARRIVAL_TOWN_MAX_MS : ARRIVAL_MAX_MS;
}

/** full = ของในจอครบ · stalled = ไฟล์เสียถาวร · capped = (G9.82) ถึงเพดานเวลา ภาพยังไม่ครบ */
export type MapCoverOpen = "full" | "stalled" | "capped";

/** ของที่จอโหลดเห็นในเฟรมนี้ */
export interface MapCoverInput {
  /** เข้าห้องใหม่แล้ว (ห้องตอบรับตั๋ว) */
  joined: boolean;
  /** ส่วนของของในจอที่พร้อมแล้ว 0–1 · undefined = ยังไม่มีตัวเราในแมพใหม่ */
  coverage: number | undefined;
  /** (G9.87) ของที่เหลือหลังของในจอครบ 0–1 (ภาพหน้าต่าง ไฟล์ที่เหลือของแมพ) · ไม่มี = ไม่รอ */
  rest?: number;
  /** ไฟล์ของแมพนี้ที่โหลดพลาดและยังไม่ได้ขอใหม่ */
  failures: number;
  /** เวลาที่ไบต์ของไฟล์ (แผ่นภาพมอน ภาพแมพในเธรดถอดรหัส) มาถึงล่าสุด นาฬิกาเดียวกับ now · ไบต์ยังไหลเข้า = ยังคืบหน้า */
  bytesAt?: number;
  /** (G9.82) เวลาที่เครื่องได้ห้องใหม่จริง (นาฬิกาเดียวกับ now) · ไม่มี = เฟรมแรกที่เห็น joined */
  joinedAt?: number;
  /** (G9.82) เพดานนับจากได้ห้องใหม่ (mapCoverLimit) · ไม่มี = ไม่มีเพดาน */
  maxMs?: number;
}

export interface MapCoverStep {
  percent: number;
  /** เปิดให้เล่นได้แล้ว */
  open?: MapCoverOpen;
  /** ขอไฟล์ที่พลาดใหม่ตอนนี้ */
  retry: boolean;
  /** ขึ้นข้อความโหลดนานพร้อมปุ่มลองใหม่ (ไม่มีอะไรมา MAP_COVER_HELP_MS หรือใกล้หมดช่วงกันโดนแล้วมีไฟล์พลาด) */
  help: boolean;
  /** (G9.77) ใกล้หมดช่วงกันโดน เน็ตยังมา: ข้อความสงบ ไม่มีปุ่ม */
  calm: boolean;
  /** (G9.123) อยู่ในห้องนานแล้วแต่ไม่มีตัวเรา: ปุ่มลองใหม่ต้องโหลดหน้าใหม่ ขอภาพใหม่ไม่ช่วย */
  lost?: boolean;
  /** (G9.123) นานเกินไปแล้ว: โหลดหน้าใหม่ให้เลย */
  reload?: boolean;
}

/** เปอร์เซ็นต์จากขั้นจริง: ยังไม่เข้าห้อง 0–10 · เข้าห้องแล้ว 15 · ตัวเราอยู่ในแมพใหม่ 20 + ของในจอ 79 ส่วน */
export function mapCoverPercent(joined: boolean, coverage: number | undefined): number {
  if (!joined) return 0;
  if (coverage === undefined) return 15;
  return Math.min(99, 20 + Math.floor(79 * Math.min(1, Math.max(0, coverage))));
}

/** ตัวตัดสินของจอโหลดหนึ่งรอบ (เวลาส่งเข้ามา ทดสอบได้โดยไม่ใช้นาฬิกาจริง) */
export class MapCoverGate {
  private readyAt: number | undefined;
  private best = -1;
  private progressAt: number;
  private retries = 0;
  private retryAt: number;
  private joined = false;
  private opened: MapCoverOpen | undefined;
  private joinedAt: number | undefined;
  private bestRest = 0;
  private lostAt: number | undefined;
  private readonly restWait = new RestWait();

  constructor(private readonly shownAt: number) {
    this.progressAt = shownAt;
    this.retryAt = shownAt;
  }

  /** ไฟล์อื่นของหน้าโหลดเสร็จ หรือกดลองใหม่ = ยังคืบหน้า */
  touch(now: number): void {
    this.progressAt = now;
  }

  /** กดปุ่มลองใหม่: นับรอบขอใหม่อัตโนมัติจากศูนย์ */
  manualRetry(now: number): void {
    this.retries = 0;
    this.retryAt = now;
    this.progressAt = now;
  }

  step(now: number, input: MapCoverInput): MapCoverStep {
    if (this.opened) return { percent: 100, open: this.opened, retry: false, help: false, calm: false };
    if (input.joined && !this.joined) {
      this.joined = true;
      // (G9.82) ใช้เวลาที่ได้ห้องจริง: เฟรมที่ช้า (แท็บซ่อน เครื่องยุ่ง) ไม่ทำให้เพดานเลื่อนออกไป
      this.joinedAt = input.joinedAt !== undefined && input.joinedAt <= now ? input.joinedAt : now;
      this.progressAt = now;
    }
    // (G9.77) ไฟล์ที่ยังรับไบต์อยู่ไม่นับว่านิ่ง: ไม่ขึ้นข้อความหรือปุ่มลองใหม่ระหว่างนั้น (ยกเว้นใกล้หมดช่วงกันโดน)
    if (input.bytesAt !== undefined && input.bytesAt > this.progressAt && input.bytesAt <= now) this.progressAt = input.bytesAt;
    const coverage = input.joined ? input.coverage : undefined;
    const score = coverage === undefined ? (input.joined ? 0 : -1) : 1 + coverage;
    if (score > this.best) {
      this.best = score;
      this.progressAt = now;
    }
    if (coverage !== undefined && coverage >= 1 && input.rest !== undefined && input.rest > this.bestRest) {
      this.bestRest = input.rest;
      this.progressAt = now;
    }
    const percent = mapCoverPercent(input.joined, coverage === undefined ? undefined : coverProgress(coverage, input.rest));
    let retry = false;
    if (input.failures > 0 && this.retries < MAP_COVER_AUTO_RETRIES && now - this.retryAt >= MAP_COVER_RETRY_MS) {
      this.retries++;
      this.retryAt = now;
      retry = true;
    }
    const still = now - this.progressAt;
    let open: MapCoverOpen | undefined;
    if (coverage !== undefined && coverage >= 1) {
      this.readyAt ??= now;
      const deadline = this.joinedAt !== undefined && input.maxMs !== undefined ? this.joinedAt + input.maxMs : undefined;
      const waiting = input.rest !== undefined && this.restWait.holds(now, input.rest, deadline);
      if (!waiting && now - this.readyAt >= MAP_COVER_PAINT_MS && now - this.shownAt >= MAP_COVER_MIN_MS) open = "full";
    } else {
      this.readyAt = undefined;
      // ไฟล์เสียถาวร (ลองครบแล้วยังพลาด) ไม่ขังผู้เล่นไว้หลังจอ: ของเกือบครบและนิ่ง = เข้าได้
      if (coverage !== undefined && coverage >= MAP_COVER_STALL_COVERAGE && input.failures > 0 &&
          this.retries >= MAP_COVER_AUTO_RETRIES && still >= MAP_COVER_STALL_MS && now - this.shownAt >= MAP_COVER_MIN_MS) open = "stalled";
      // (G9.82) ถึงเพดาน: เปิดแม้ภาพยังไม่ครบ (ตัวเราอยู่ในแมพใหม่แล้ว) · ก่อนนั้นกติกาข้อความ/ปุ่มลองใหม่ของ G9.77 เหมือนเดิม
      else if (coverage !== undefined && input.maxMs !== undefined && this.joinedAt !== undefined &&
          now - this.joinedAt >= input.maxMs && now - this.shownAt >= MAP_COVER_MIN_MS) open = "capped";
    }
    if (open) {
      this.opened = open;
      return { percent: 100, open, retry: false, help: false, calm: false };
    }
    const guardEnding = this.joinedAt !== undefined && now - this.joinedAt >= MAP_COVER_GUARD_MS;
    // ปุ่มลองใหม่ช่วยได้เฉพาะตอนไม่มีอะไรมาเลย หรือมีไฟล์พลาด · เน็ตช้าแต่ยังมา = ข้อความสงบ
    // (G9.123) สายหลุดอยู่ (joined = false) ไม่นับ: ตัวต่อเซิร์ฟเวอร์ต่อใหม่เอง
    if (!input.joined || coverage !== undefined) this.lostAt = undefined;
    else this.lostAt ??= now;
    const lostFor = this.lostAt === undefined ? 0 : now - this.lostAt;
    const lost = lostFor >= MAP_COVER_LOST_MS;
    const help = still >= MAP_COVER_HELP_MS || (guardEnding && input.failures > 0) || lost;
    return { percent, retry, help, calm: guardEnding && !help, ...(lost ? { lost } : {}), ...(lostFor >= MAP_COVER_RELOAD_MS ? { reload: true } : {}) };
  }
}

/** ของในจอ: นับเป็นชิ้น (ชิ้นพื้น ภาพของประกอบ/คน มอนแต่ละตัว) */
export interface ArrivalItems {
  done: number;
  total: number;
  /** ไฟล์ที่โหลดพลาดและยังไม่ได้ขอใหม่ */
  failures: number;
  /** เวลาที่ไบต์ของแผ่นภาพมอนหรือภาพแมพมาถึงล่าสุด (performance.now) */
  bytesAt?: number;
}

/** ส่วนที่พร้อม 0–1 · ไม่มีอะไรในจอเลย = พร้อม */
export function itemsCoverage(items: ArrivalItems): number {
  return items.total <= 0 ? 1 : Math.min(1, Math.max(0, items.done / items.total));
}

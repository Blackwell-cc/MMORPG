// ทางของภาพท่าพุ่ง V82 (เส้นลมและฝุ่นออกตัวของ Codex) ต่อคนต่อครั้ง · ลูกทีม ง รอบ 11 · 13 ธันวาคม 2026
//
// สัญญาจาก coord/visual-handoff-v82.md (สาขา codex/visual-team-v71):
//  - เวลาเริ่มภาพคิดจาก dashUntil − DASH.durationMs (เวลาห้อง) ทั้งตัวเราและคนอื่น · ข้อมูลมาช้าให้แสดงเฟรมตามอายุจริง
//  - path = พิกัดเท้าจริงในโลกเรียงตามเวลา จนถึงตำแหน่งที่ไปถึงจริง ไม่มีจุดในอนาคต
//    ชนแล้วไม่เพิ่มทาง (ตำแหน่งไม่เปลี่ยน = ไม่มีจุดใหม่) เก็บจุดสุดท้ายไว้จนรอยจาง · ไถลตามขอบ = มีจุดเลี้ยวตามจริง
//  - ทิ้งทางตอนล้ม (ตาย) ย้ายแมพ ผู้เล่นออก (และเมื่อเซิร์ฟเวอร์ไม่รับการพุ่งของเรา)
//  - ภาพนี้ไม่ตัดสินอะไร: ไม่มีจุดโจมตี ความเสียหาย คูลดาวน์ หรือการหลบ
//
// เวลาในไฟล์นี้เป็นเวลาเครื่อง (performance.now() มิลลิวินาที) ยกเว้นที่เขียนว่าเวลาห้อง
// - ตัวเรา: ภาพเริ่มตอนกด (DashControl.start) ซึ่งตามสัญญาของ DashControl คือเวลาเครื่องที่ toLocal(เวลาห้องที่เริ่มพุ่ง)
//   ชี้ถึงพอดี (คำขอไปถึงเซิร์ฟเวอร์ตอนนั้น) · ทางมาจากตำแหน่งที่ทายไว้และวาดอยู่ทุกเฟรม
// - คนอื่น: ภาพวาดย้อนหลัง interpDelayMs จากเวลาที่ได้รับ (SnapshotBuffer) จึงแปลงเวลาห้องเป็นเวลาในบัฟเฟอร์ด้วยชุดสถานะ
//   (RoomBufferClock: ค่ากลางของเฟรมที่เห็นสถานะเทียบ serverTime) แล้วบวก interpDelayMs · ทางมาจากบัฟเฟอร์ช่วงเดียวกับที่วาดตัว (มีจุดเลี้ยวครบ)
import type { Vec2 } from "./input.ts";

export interface DashTrailRules {
  /** ภาพยาวเท่านี้รวมช่วงจาง (durationS ของตัววาด × 1000) */
  showMs: number;
  /** ช่วงเคลื่อนที่ = DASH.durationMs */
  moveMs: number;
  /**
   * เก็บทางต่ออีกเท่านี้หลังช่วงเคลื่อนที่ (เซิร์ฟเวอร์ไม่เดินทั้งจังหวะที่พุ่งจบ ฝั่งเกมหยุดเดิน walkPauseMs)
   * ตำแหน่งสุดท้ายของการพุ่งจึงเข้ามาในทางแม้มาช้ากว่าเวลาพุ่งเล็กน้อย
   */
  tailMs: number;
  /**
   * คนอื่น: เริ่มเก็บทางก่อนเวลาเริ่มที่แปลงได้เท่านี้ (เวลาในบัฟเฟอร์คลาดได้ราว ±30 ms ตอนพุ่ง 1 px/ms
   * ถ้าเริ่มช้าไปจะเสียจุดออกตัวหลายสิบพิกเซล · เริ่มเร็วไปแค่ได้ทางเดินก่อนพุ่งไม่กี่พิกเซล)
   */
  remoteLeadMs: number;
  /**
   * คนอื่น: ถ้ายังไม่เห็นชุดสถานะที่จบพุ่ง (serverTime ≥ dashUntil) ภายในเท่านี้หลังเวลาเริ่ม เลิกเก็บทาง (กันค้าง)
   * ปกติเลิกเก็บที่ชุดสถานะนั้นพอดี (noteRoomTime) ไม่ขึ้นกับเฟรมที่สะดุด
   */
  remoteDeadlineMs: number;
  /**
   * ทางยาวไม่เกินนี้ (ระยะพุ่ง + เผื่อทางเดินก่อนพุ่งของ remoteLeadMs)
   * หน้าต่างที่ดูสะดุดตอนพุ่งจบ ชุดสถานะหลายชุดรวมเป็นภาพเดียว ถ้าคนพุ่งเดินต่อทันที ปลายทางเลยจุดจบพุ่งได้ไม่เกินค่านี้
   */
  maxLengthPx: number;
  /** ก้าวเดียวยาวกว่านี้ = วาร์ป/ดึงตำแหน่ง: เลิกเก็บทาง (ภาพยังจางต่อด้วยทางเดิม) */
  maxStepPx: number;
  /** จุดในทางไม่เกินเท่านี้ (เกินแล้วเลิกเก็บ) */
  maxPoints: number;
  /** จุดที่ห่างจากจุดก่อนน้อยกว่านี้ไม่เก็บ (ยืนชนอยู่กับที่) */
  minGapPx: number;
}

export const DEFAULT_DASH_TRAIL_RULES: Omit<DashTrailRules, "showMs" | "moveMs" | "maxLengthPx"> = {
  tailMs: 50,
  remoteLeadMs: 40,
  remoteDeadlineMs: 700,
  maxStepPx: 180,
  maxPoints: 120,
  minGapPx: 0.25,
};

/** ภาพท่าพุ่งหนึ่งครั้งที่ส่งให้ตัววาด */
export interface DashTrailView {
  /** เวลาเครื่องที่ภาพอยู่ที่ t = 0 */
  startAt: number;
  path: readonly Vec2[];
}

/**
 * เวลาห้อง → เวลาในบัฟเฟอร์ตำแหน่งของคนอื่น (SnapshotBuffer ประทับเวลาเฟรมที่เห็นค่าเปลี่ยน)
 * ตำแหน่งในชุดสถานะที่มี serverTime = stateServerTime ประทับเวลา now จุดในเวลาห้อง roomTime จึงอยู่ที่ now − (stateServerTime − roomTime)
 */
export function roomToBufferTime(roomTime: number, stateServerTime: number, now: number): number {
  return now - (stateServerTime - roomTime);
}

/**
 * เวลาห้อง → เวลาในบัฟเฟอร์ แบบนิ่ง: ค่ากลาง (median) ของ "เฟรมที่เห็น serverTime ค่าใหม่ − serverTime" ราว 1 วินาทีล่าสุด
 * ทำไมไม่ใช้ชุดเดียว: ห้องเดินจังหวะราว 62.5 ms แต่ส่งสถานะทุก 50 ms ค่าต่างของแต่ละชุดจึงแกว่ง 0–60 ms
 * ตำแหน่งในบัฟเฟอร์ก็ประทับด้วยเฟรมที่เห็นชุดเหล่านี้ ค่ากลางจึงตรงกับจังหวะที่ตัวในจอเคลื่อนที่สุด
 */
export class RoomBufferClock {
  private lastServerTime = Number.NaN;
  private readonly offsets: number[] = [];

  constructor(private readonly keep = 21) {}

  /** ทุกเฟรมที่มีสถานะ (เวลาเครื่อง now · serverTime ของชุดล่าสุด) */
  observe(serverTime: number, now: number): void {
    if (!Number.isFinite(serverTime) || serverTime === this.lastServerTime) return;
    this.lastServerTime = serverTime;
    this.offsets.push(now - serverTime);
    if (this.offsets.length > this.keep) this.offsets.shift();
  }

  /** เวลาห้อง → เวลาในบัฟเฟอร์ · ยังไม่มีข้อมูล = undefined */
  toBuffer(roomTime: number): number | undefined {
    const n = this.offsets.length;
    if (n === 0) return undefined;
    const sorted = [...this.offsets].sort((a, b) => a - b);
    const mid = n % 2 ? sorted[(n - 1) / 2]! : (sorted[n / 2 - 1]! + sorted[n / 2]!) / 2;
    return roomTime + mid;
  }

  /** (ไว้ตรวจ) ค่าต่างที่ใช้อยู่ */
  offsetMs(): number | undefined {
    return this.toBuffer(0);
  }

  /** ย้ายแมพ/เปลี่ยนห้อง (นาฬิกาห้องใหม่) */
  reset(): void {
    this.lastServerTime = Number.NaN;
    this.offsets.length = 0;
  }
}

/** dashUntil ที่เปลี่ยน: new = พุ่งครั้งใหม่ · stop = เซิร์ฟเวอร์หยุดกลางทาง (ล้ม ได้ตั๋วย้ายแมพ) · same = เดิม */
export type DashUntilChange = "new" | "stop" | "same";

interface Trail {
  startAt: number;
  /** เก็บทางถึงเวลานี้ (เวลาเครื่อง ตัวเรา / เวลาในบัฟเฟอร์ คนอื่น) */
  recordUntil: number;
  /** คนอื่น: เวลาในบัฟเฟอร์ที่เริ่มพุ่ง */
  bufferStart: number | undefined;
  /** คนอื่น: เวลาห้องที่พุ่งจบ (ชุดสถานะแรกที่ serverTime ถึงค่านี้มีตำแหน่งสุดท้ายของการพุ่ง) */
  dashUntil: number | undefined;
  path: Vec2[];
  /** ความยาวทางรวม */
  length: number;
  frozen: boolean;
}

export class DashTrails {
  readonly rules: DashTrailRules;
  private readonly trails = new Map<string, Trail>();
  private readonly seenUntil = new Map<string, number>();

  constructor(rules: Pick<DashTrailRules, "showMs" | "moveMs" | "maxLengthPx"> & Partial<DashTrailRules>) {
    this.rules = { ...DEFAULT_DASH_TRAIL_RULES, ...rules };
  }

  /** dashUntil ล่าสุดของคนนี้ (เวลาห้อง) เทียบกับที่เห็นครั้งก่อน · เห็นครั้งแรกและมีค่า = new (อายุจริงตัดสินว่ายังแสดงไหม) */
  noteDashUntil(key: string, dashUntil: number): DashUntilChange {
    const before = this.seenUntil.get(key);
    this.seenUntil.set(key, dashUntil);
    if (!(dashUntil > 0)) return before !== undefined && before > 0 ? "stop" : "same";
    if (before === undefined || dashUntil > before) return "new";
    if (dashUntil < before) return "stop";
    return "same";
  }

  // ---------- ตัวเรา (ตำแหน่งที่ทายและวาดอยู่) ----------

  /** เริ่มภาพพุ่งของตัวเราตอนกด ที่ตำแหน่งก่อนเริ่มเคลื่อน */
  startOwn(key: string, startAt: number, x: number, y: number): void {
    this.trails.set(key, {
      startAt,
      recordUntil: startAt + this.rules.moveMs + this.rules.tailMs,
      bufferStart: undefined,
      dashUntil: undefined,
      path: [{ x, y }],
      length: 0,
      frozen: false,
    });
  }

  /** ตำแหน่งตัวเราที่วาดในเฟรมนี้ */
  recordOwn(key: string, now: number, x: number, y: number): void {
    const tr = this.trails.get(key);
    if (!tr || tr.frozen || tr.bufferStart !== undefined || now < tr.startAt || now > tr.recordUntil) return;
    this.append(tr, x, y);
  }

  // ---------- คนอื่น (ตำแหน่งที่วาดย้อนหลังจากบัฟเฟอร์) ----------

  /**
   * พุ่งครั้งใหม่ของคนอื่น · dashUntil และ stateServerTime เป็นเวลาห้องจากชุดสถานะที่เพิ่งเห็น (now)
   * displayDelayMs = interpDelayMs (ตัวคนอื่นวาดย้อนหลังเท่านี้) · clock = นาฬิกาเวลาห้อง→บัฟเฟอร์แบบนิ่ง (ไม่มีใช้ชุดนี้ชุดเดียว)
   */
  startRemote(key: string, dashUntil: number, stateServerTime: number, now: number, displayDelayMs: number, clock?: RoomBufferClock): void {
    const room = dashUntil - this.rules.moveMs;
    const bufferStart = clock?.toBuffer(room) ?? roomToBufferTime(room, stateServerTime, now);
    this.trails.set(key, {
      startAt: bufferStart + displayDelayMs,
      recordUntil: bufferStart + this.rules.remoteDeadlineMs,
      bufferStart,
      dashUntil,
      path: [],
      length: 0,
      frozen: false,
    });
  }

  /**
   * คนอื่น: ทุกเฟรมหลังรับสถานะ (now = เวลาเฟรมเดียวกับที่ประทับตำแหน่งในบัฟเฟอร์)
   * ชุดสถานะแรกที่ serverTime ≥ dashUntil มีตำแหน่งสุดท้ายของการพุ่งแล้ว (ห้องขยับครบระยะในจังหวะนั้น)
   * ตำแหน่งนั้นจึงประทับเวลาไม่เกิน now: เก็บทางถึง now พอดี · หลังจากนั้นคือการเดินต่อ ไม่ใช่การพุ่ง
   */
  noteRoomTime(key: string, stateServerTime: number, now: number): void {
    const tr = this.trails.get(key);
    if (!tr || tr.dashUntil === undefined || tr.frozen) return;
    if (stateServerTime >= tr.dashUntil && now < tr.recordUntil) {
      tr.recordUntil = now;
      tr.dashUntil = undefined;
    }
  }

  /**
   * ทางของคนอื่นเฟรมนี้ = เส้นตำแหน่งที่วาดตั้งแต่เริ่มพุ่งถึงตอนนี้ (หรือถึงท้ายช่วงเก็บ)
   * between(จาก, ถึง) คืนจุดในบัฟเฟอร์ช่วงนั้นเรียงตามเวลา (SnapshotBuffer.between) · ไม่มีจุดในอนาคตเพราะ "ถึง" ไม่เกินเวลาที่วาด
   */
  recordRemote(key: string, now: number, displayDelayMs: number, between: (from: number, to: number) => readonly Vec2[]): void {
    const tr = this.trails.get(key);
    if (!tr || tr.frozen || tr.bufferStart === undefined) return;
    const shown = now - displayDelayMs;
    const from = tr.bufferStart - this.rules.remoteLeadMs;
    if (shown < from) return;
    const to = Math.min(shown, tr.recordUntil);
    tr.path = [];
    tr.length = 0;
    for (const p of between(from, to)) if (!tr.frozen) this.append(tr, p.x, p.y);
    if (shown >= tr.recordUntil) tr.frozen = true;
  }

  // ---------- ทิ้ง ----------

  drop(key: string): void {
    this.trails.delete(key);
  }

  /** ผู้เล่นออก: ลืมทั้งทางและ dashUntil ที่เห็น */
  forget(key: string): void {
    this.trails.delete(key);
    this.seenUntil.delete(key);
  }

  /** ย้ายแมพ/เปลี่ยนห้อง */
  clear(): void {
    this.trails.clear();
    this.seenUntil.clear();
  }

  /** เก็บเฉพาะคนที่ยังอยู่ (คนอื่นที่หายจากสถานะ = ออก) */
  retain(keys: ReadonlySet<string>): void {
    for (const key of [...this.seenUntil.keys()]) if (!keys.has(key)) this.forget(key);
    for (const key of [...this.trails.keys()]) if (!keys.has(key)) this.trails.delete(key);
  }

  /** ภาพของคนนี้ตอนนี้ · ภาพจบแล้วทิ้งและคืน null · ยังไม่ถึงเวลาเริ่ม (คนอื่นที่วาดย้อนหลัง) คืน null แต่ยังเก็บไว้ */
  view(key: string, now: number): DashTrailView | null {
    const tr = this.trails.get(key);
    if (!tr) return null;
    const age = now - tr.startAt;
    if (age >= this.rules.showMs) {
      this.trails.delete(key);
      return null;
    }
    if (age < 0 || tr.path.length < 2) return null;
    return { startAt: tr.startAt, path: tr.path };
  }

  /** (ไว้ตรวจ) ค่าภายในของทางคนนี้ */
  debugOf(key: string): { startAt: number; recordUntil: number; bufferStart: number | null; frozen: boolean; points: number } | undefined {
    const tr = this.trails.get(key);
    return tr ? { startAt: tr.startAt, recordUntil: tr.recordUntil, bufferStart: tr.bufferStart ?? null, frozen: tr.frozen, points: tr.path.length } : undefined;
  }

  /** อายุภาพ (มิลลิวินาที) ไว้ตรวจ · ไม่มี = undefined */
  ageOf(key: string, now: number): number | undefined {
    const tr = this.trails.get(key);
    return tr ? now - tr.startAt : undefined;
  }

  get size(): number {
    return this.trails.size;
  }

  private append(tr: Trail, x: number, y: number): void {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    const last = tr.path[tr.path.length - 1];
    if (last) {
      const step = Math.hypot(x - last.x, y - last.y);
      if (step < this.rules.minGapPx) return;
      if (step > this.rules.maxStepPx) {
        tr.frozen = true;
        return;
      }
      // ยาวเกินระยะพุ่ง: ตัดที่ระยะพุ่งพอดีแล้วเลิกเก็บ (ส่วนที่เกินคือเดินต่อหลังพุ่ง)
      const room = this.rules.maxLengthPx - tr.length;
      if (step > room) {
        const k = Math.max(0, room) / step;
        if (room > this.rules.minGapPx) tr.path.push({ x: last.x + (x - last.x) * k, y: last.y + (y - last.y) * k });
        tr.length = this.rules.maxLengthPx;
        tr.frozen = true;
        return;
      }
      tr.length += step;
    }
    if (tr.path.length >= this.rules.maxPoints) {
      tr.frozen = true;
      return;
    }
    tr.path.push({ x, y });
  }
}

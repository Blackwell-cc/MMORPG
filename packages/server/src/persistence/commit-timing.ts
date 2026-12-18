// (G18.24 แชมป์ 18 ธ.ค. 2026) วัดเวลา COMMIT ของการบันทึกแต่ละรายการ · ขั้นแรกของ G18.23 (วัดก่อน ยังไม่เปลี่ยนความทนทานของเซฟ)
// - เปิดด้วย UPCLASS_COMMIT_TIMING=1 เท่านั้น (ทุกโหมด) ไม่ตั้ง = ไม่สร้างตัววัด #transaction เช็กค่าว่างค่าเดียวแล้ว COMMIT ตามเดิม
// - เก็บในหน่วยความจำต่อชื่อรายการ: จำนวน เวลารวม สูงสุด ฮิสโตแกรมช่องคงที่ (p95 = ขอบบนของช่อง) และ COMMIT ที่ SQLite
//   ย้าย WAL เข้าไฟล์หลัก (checkpoint) ระหว่างนั้น · ไม่พิมพ์ log ต่อรายการ · อ่านได้ที่ /health ช่อง commits
// - ตรวจ checkpoint จากหัวไฟล์ -shm (wal-index ของ SQLite, https://sqlite.org/walformat.html):
//   mxFrame = เฟรมล่าสุดใน WAL (ไบต์ 16) · nBackfill = เฟรมที่ย้ายเข้าไฟล์หลักแล้ว (ไบต์ 96) · ค่าเรียงไบต์ตามเครื่อง
//   ระหว่าง COMMIT: nBackfill เพิ่ม = มี checkpoint · WAL เริ่มใหม่ (mxFrame ลด) แล้ว nBackfill > 0 = มี checkpoint หลังเริ่มใหม่
//   อ่านไม่ได้ (ฐานในหน่วยความจำ ไม่มี -shm) = ไม่ตรวจ checkpoint (checkpointDetect: false) เวลา COMMIT ยังวัดได้
import { closeSync, openSync, readSync } from "node:fs";
import { performance } from "node:perf_hooks";

/** ขอบบนของช่องฮิสโตแกรม (มิลลิวินาที) ช่องสุดท้ายรับทุกค่าที่เกิน */
export const COMMIT_BUCKETS_MS = [0.1, 0.25, 0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, Infinity] as const;

export interface CommitOpStats {
  count: number;
  totalMs: number;
  maxMs: number;
  /** ขอบบนของช่องที่มีลำดับที่ 95% (ค่าจริง ≤ ค่านี้) · ช่องสุดท้าย = maxMs */
  p95Ms: number;
  /** COMMIT ที่ไม่รอดิสก์ (synchronous NORMAL ผ่าน #withoutDiskWait) */
  relaxed: number;
  checkpoints: number;
  checkpointMaxMs: number;
  checkpointTotalMs: number;
  /** จำนวนต่อช่องตาม COMMIT_BUCKETS_MS (เอาสองครั้งมาลบกันได้ ใช้หา p95 ของช่วงเวลา) */
  buckets: number[];
}

export interface CommitTimingSnapshot {
  enabled: true;
  /** (G18.27) COMMIT ที่เห็น checkpoint แต่ worker กำลังทำอยู่พร้อมกัน (ไม่นับเป็นของเธรดเกม) */
  workerCheckpointsDuringCommit: number;
  /** (G18.27) สถานะเธรด checkpoint · ไม่มีช่องนี้ = เกม checkpoint เองแบบเดิม */
  checkpointWorker?: unknown;
  sinceMs: number;
  checkpointDetect: boolean;
  bucketsMs: readonly number[];
  all: CommitOpStats;
  byOperation: Record<string, CommitOpStats>;
}

/** ตัวอ่านหัว wal-index · undefined = อ่านไม่ได้ */
export type WalIndexReader = () => { mxFrame: number; nBackfill: number } | undefined;

function emptyStats(): CommitOpStats {
  return {
    count: 0, totalMs: 0, maxMs: 0, p95Ms: 0, relaxed: 0,
    checkpoints: 0, checkpointMaxMs: 0, checkpointTotalMs: 0,
    buckets: COMMIT_BUCKETS_MS.map(() => 0),
  };
}

function bucketOf(ms: number): number {
  let i = 0;
  while (ms > COMMIT_BUCKETS_MS[i]!) i++;
  return i;
}

function p95Of(s: CommitOpStats): number {
  if (s.count === 0) return 0;
  const want = Math.ceil(s.count * 0.95);
  let seen = 0;
  for (let i = 0; i < s.buckets.length; i++) {
    seen += s.buckets[i]!;
    if (seen >= want) return Number.isFinite(COMMIT_BUCKETS_MS[i]!) ? COMMIT_BUCKETS_MS[i]! : s.maxMs;
  }
  return s.maxMs;
}

function round(n: number): number {
  return Math.round(n * 1000) / 1000;
}

/** อ่านหัว wal-index จากไฟล์ -shm ของฐานนี้ (เปิดค้างไว้ อ่าน 104 ไบต์ต่อครั้ง) */
export function shmReader(dbFile: string): { read: WalIndexReader; close: () => void } | undefined {
  if (dbFile === ":memory:" || dbFile === "") return undefined;
  let fd: number;
  try {
    fd = openSync(`${dbFile}-shm`, "r");
  } catch {
    return undefined;
  }
  const buf = Buffer.alloc(104);
  const le = new Uint8Array(new Uint16Array([1]).buffer)[0] === 1;
  let open = true;
  return {
    read: () => {
      if (!open) return undefined;
      try {
        if (readSync(fd, buf, 0, 104, 0) < 104) return undefined;
      } catch {
        return undefined;
      }
      return le
        ? { mxFrame: buf.readUInt32LE(16), nBackfill: buf.readUInt32LE(96) }
        : { mxFrame: buf.readUInt32BE(16), nBackfill: buf.readUInt32BE(96) };
    },
    close: () => {
      if (!open) return;
      open = false;
      try {
        closeSync(fd);
      } catch {
        // ปิดไม่ได้ก็ไม่เป็นไร (โปรเซสกำลังปิดอยู่แล้ว)
      }
    },
  };
}

export class CommitTiming {
  readonly #byOp = new Map<string, CommitOpStats>();
  readonly #all = emptyStats();
  readonly #since = Date.now();
  #wal: WalIndexReader | undefined;
  #worker: { activityToken: () => number; stats: () => unknown } | undefined;
  #workerOverlaps = 0;
  readonly #now: () => number;

  constructor(options: { now?: () => number } = {}) {
    this.#now = options.now ?? (() => performance.now());
  }

  /** ต่อกับไฟล์ฐาน (ฐานเปิดเป็น WAL แล้ว) · เรียกจาก SqliteSaveBackend */
  attachWalIndex(reader: WalIndexReader | undefined): void {
    this.#wal = reader;
  }

  /** (G18.27) ต่อกับเธรด checkpoint: checkpoint ที่เกิดระหว่าง COMMIT ขณะ worker ทำงานเป็นของ worker */
  attachCheckpointWorker(worker: { activityToken: () => number; stats: () => unknown }): void {
    this.#worker = worker;
  }

  /** ทำ COMMIT (ส่งมาเป็นฟังก์ชัน) แล้วบันทึกเวลาและ checkpoint · ข้อผิดพลาดของ commit ส่งต่อตามเดิมและไม่นับ */
  time(operation: string, relaxed: boolean, commit: () => void): void {
    const token0 = this.#worker?.activityToken();
    const before = this.#wal?.();
    const t0 = this.#now();
    commit();
    const ms = this.#now() - t0;
    const after = before ? this.#wal?.() : undefined;
    const token1 = this.#worker?.activityToken();
    let checkpointed = false;
    if (before && after) {
      const restarted = after.mxFrame < before.mxFrame;
      checkpointed = restarted ? after.nBackfill > 0 : after.nBackfill > before.nBackfill;
    }
    // worker เริ่ม/จบ checkpoint ระหว่างนั้น (หรือกำลังทำอยู่ = เลขคี่): ไม่ใช่ของเธรดเกม
    if (checkpointed && token0 !== undefined && (token0 !== token1 || token0 % 2 === 1)) {
      checkpointed = false;
      this.#workerOverlaps++;
    }
    this.record(operation, ms, relaxed, checkpointed);
  }

  record(operation: string, ms: number, relaxed: boolean, checkpointed: boolean): void {
    let s = this.#byOp.get(operation);
    if (!s) this.#byOp.set(operation, (s = emptyStats()));
    for (const t of [s, this.#all]) {
      t.count++;
      t.totalMs += ms;
      if (ms > t.maxMs) t.maxMs = ms;
      t.buckets[bucketOf(ms)]!++;
      if (relaxed) t.relaxed++;
      if (checkpointed) {
        t.checkpoints++;
        t.checkpointTotalMs += ms;
        if (ms > t.checkpointMaxMs) t.checkpointMaxMs = ms;
      }
    }
  }

  snapshot(): CommitTimingSnapshot {
    const out = (s: CommitOpStats): CommitOpStats => ({
      ...s,
      totalMs: round(s.totalMs),
      maxMs: round(s.maxMs),
      p95Ms: round(p95Of(s)),
      checkpointMaxMs: round(s.checkpointMaxMs),
      checkpointTotalMs: round(s.checkpointTotalMs),
      buckets: [...s.buckets],
    });
    const byOperation: Record<string, CommitOpStats> = {};
    for (const [op, s] of [...this.#byOp].sort(([a], [b]) => a.localeCompare(b))) byOperation[op] = out(s);
    return {
      enabled: true,
      workerCheckpointsDuringCommit: this.#workerOverlaps,
      ...(this.#worker ? { checkpointWorker: this.#worker.stats() } : {}),
      sinceMs: this.#since,
      checkpointDetect: this.#wal !== undefined,
      bucketsMs: COMMIT_BUCKETS_MS.map((b) => (Number.isFinite(b) ? b : -1)),
      all: out(this.#all),
      byOperation,
    };
  }
}

/** UPCLASS_COMMIT_TIMING=1 (หรือ true/on) = สร้างตัววัด · อื่น ๆ = ไม่วัด */
export function commitTimingFromEnv(env: NodeJS.ProcessEnv = process.env): CommitTiming | undefined {
  const v = env.UPCLASS_COMMIT_TIMING?.trim().toLowerCase();
  return v === "1" || v === "true" || v === "on" ? new CommitTiming() : undefined;
}

let active: CommitTiming | undefined;

/** ตัววัดของเซิร์ฟเวอร์ที่เปิดอยู่ (ให้ /health อ่าน) · undefined = ไม่ได้เปิดวัด */
export function activeCommitTiming(): CommitTiming | undefined {
  return active;
}

export function setActiveCommitTiming(timing: CommitTiming | undefined): void {
  active = timing;
}

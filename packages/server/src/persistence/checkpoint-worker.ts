// (G18.28 แชมป์ 18 ธ.ค. 2026) ย้าย checkpoint ของ SQLite (คัดลอกหน้าจาก WAL เข้าไฟล์หลักแล้วรอดิสก์) ออกจากเธรดเกม
// วัดบนฮาร์ดดิสก์ (G18.23): checkpoint อัตโนมัติในรายการของเกมใช้ 77–118 ms ราวนาทีละครั้ง = เกมสะดุดทุกห้อง
// - เธรดเกม: PRAGMA wal_autocheckpoint = 0 (COMMIT ไม่ checkpoint เอง) · ความทนทานของแต่ละ COMMIT ไม่เปลี่ยน
// - เธรดแยก (worker): การเชื่อมต่อของตัวเอง สั่ง PRAGMA wal_checkpoint(PASSIVE) ทุก intervalMs
//   PASSIVE ไม่รอใครและไม่ขวางคนเขียน (เกมเขียนต่อได้ระหว่างนั้น) · หน้าที่ยังมีคนอ่านอยู่ค่อยคัดลอกรอบหน้า
// - (G18.99 แชมป์ 31 ธ.ค. 2026) ไม่ทำถี่เกินจำเป็น: รอจน WAL ค้างครบ minPages หรือค้างนาน maxAgeMs
//   ทุกครั้งที่ย้าย WAL ครบ COMMIT ถัดไปของเกมต้องเริ่ม WAL ใหม่ = รอดิสก์เพิ่มอีก 1 ครั้ง แม้เป็นรายการ NORMAL
//   (SQLite เขียนหัวไฟล์ใหม่แล้ว fsync ก่อน) · เดิมทำทุก 2 วินาที คนน้อย ๆ จึงเจอแทบทุกการบันทึก
//   ความทนทานเท่าเดิม: รายการ FULL อยู่ใน WAL ที่ fsync แล้ว ไฟดับแล้วเปิดใหม่ SQLite อ่านกลับเอง
// - ตาข่ายกันพลาด (เธรดเกม ทุก intervalMs อ่านหัว -shm 104 ไบต์):
//   WAL ค้างเกิน maxPendingPages = เตือน แล้ว checkpoint ในเธรดเกมเองครั้งหนึ่ง (แบบเดิม สะดุดแต่ไม่โต)
//   worker ตาย = เตือน แล้วคืน wal_autocheckpoint เป็นค่าเดิมของ SQLite (1000) เหมือนก่อนมีไฟล์นี้
// - ปิด: worker checkpoint รอบสุดท้ายแล้วปิดการเชื่อมต่อของตัวเองก่อน ฐานของเกมปิดทีหลังเป็นตัวสุดท้าย
//   SQLite จึง checkpoint ทั้งหมดและลบ -wal ตอนปิดตามปกติ (กู้คืน settleSave และสำรอง VACUUM INTO ใช้ได้เหมือนเดิม)
// - ช่องบอกสถานะร่วม (SharedArrayBuffer): [กำลัง checkpoint, จำนวนรอบที่จบ, หน้า WAL ที่ค้าง] ให้ตัววัด G18.24 แยกได้ว่า
//   checkpoint ที่เห็นระหว่าง COMMIT เป็นของ worker ไม่ใช่ของเธรดเกม
import { Worker } from "node:worker_threads";

export interface CheckpointWorkerOptions {
  /** ดูว่าถึงเวลาหรือยังทุกกี่มิลลิวินาที (ค่าเริ่มต้น 2000) */
  intervalMs?: number;
  /** (G18.99) checkpoint เมื่อ WAL ค้างครบกี่หน้า (ค่าเริ่มต้น 1000 ≈ 4 MB เท่าค่าเดิมของ SQLite) */
  minPages?: number;
  /** (G18.99) ค้างไม่ถึง minPages ก็ทำเมื่อค้างนานเท่านี้ (ค่าเริ่มต้น 60000) */
  maxAgeMs?: number;
  /** หน้า WAL ที่ยังไม่ได้คัดลอกเกินเท่านี้ = checkpoint ในเธรดเกมเอง (ค่าเริ่มต้น 8000 ≈ 32 MB ที่หน้า 4 KB) */
  maxPendingPages?: number;
  /** ตาข่ายกันพลาดตรวจทุกกี่มิลลิวินาที (ค่าเริ่มต้น = intervalMs) */
  guardIntervalMs?: number;
  /** ข้อความเตือน (ค่าเริ่มต้น console.warn) */
  onWarn?: (message: string) => void;
}

export const CHECKPOINT_DEFAULTS = { intervalMs: 2000, minPages: 1000, maxAgeMs: 60_000, maxPendingPages: 8000 } as const;
/** ค่า wal_autocheckpoint ของ SQLite เมื่อไม่ได้ตั้ง (คืนค่านี้ตอน worker ตาย) */
export const SQLITE_DEFAULT_AUTOCHECKPOINT = 1000;

export interface CheckpointWorkerStats {
  alive: boolean;
  runs: number;
  /** รอบที่ยังมีหน้าคัดลอกไม่ได้เพราะมีคนอ่านอยู่ (busy) */
  busy: number;
  errors: number;
  lastMs: number;
  maxMs: number;
  totalMs: number;
  /** ครั้งที่ตาข่ายกันพลาด checkpoint ในเธรดเกม */
  fallbacks: number;
  /** หน้า WAL ที่ยังไม่ได้คัดลอก (อ่านล่าสุด) · -1 = อ่านไม่ได้ */
  pendingPages: number;
  lastError: string | null;
}

/** ส่วนที่ฐานของเกมให้ worker ใช้ (ทั้งหมดรันในเธรดเกม) */
export interface GameConnectionHooks {
  /** checkpoint แบบ PASSIVE บนการเชื่อมต่อของเกม (ตาข่ายกันพลาด) */
  checkpointHere: () => void;
  /** คืน wal_autocheckpoint ของเกม (worker ตาย) */
  restoreAutocheckpoint: () => void;
  /** อ่านหัว wal-index: หน้าที่ยังไม่ได้คัดลอก = mxFrame - nBackfill · undefined = อ่านไม่ได้ */
  readWalIndex: () => { mxFrame: number; nBackfill: number } | undefined;
}

// โค้ดของ worker (JavaScript ล้วน รันแบบ eval จึงไม่ต้องพึ่งตัวแปลง TypeScript ในเธรดใหม่)
const WORKER_SOURCE = `
const { parentPort, workerData } = require("node:worker_threads");
const { DatabaseSync } = require("node:sqlite");
const { performance } = require("node:perf_hooks");
const flag = new Int32Array(workerData.shared);
let db;
try {
  db = new DatabaseSync(workerData.file, { timeout: 0 });
  db.exec("PRAGMA synchronous = FULL");
} catch (err) {
  parentPort.postMessage({ type: "fatal", message: String(err && err.message || err) });
  process.exit(1);
}
const stmt = db.prepare("PRAGMA wal_checkpoint(PASSIVE)");
function run() {
  Atomics.store(flag, 0, 1);
  const t0 = performance.now();
  try {
    const r = stmt.get();
    const ms = performance.now() - t0;
    parentPort.postMessage({ type: "ran", ms, busy: Number(r.busy), log: Number(r.log), checkpointed: Number(r.checkpointed) });
  } catch (err) {
    parentPort.postMessage({ type: "error", message: String(err && err.message || err) });
  } finally {
    Atomics.add(flag, 1, 1);
    Atomics.store(flag, 0, 0);
    // เพิ่งทำไป: ไม่ทำซ้ำด้วยเลขเก่า เธรดเกมเขียนเลขจริงให้รอบหน้า (-1 = อ่านไม่ได้ คงไว้)
    if (Atomics.load(flag, 2) > 0) Atomics.store(flag, 2, 0);
  }
}
let since;
function due() {
  // หน้าที่ยังไม่ได้คัดลอก เธรดเกมอ่านให้ (ไม่เปิด -shm ซ้ำในเธรดนี้: บน Linux การปิดไฟล์นั้นปล่อยล็อกของ SQLite ทั้งโปรเซส)
  const pages = Atomics.load(flag, 2);
  if (pages < 0) return run();
  if (pages === 0) return void (since = undefined);
  const now = performance.now();
  if (since === undefined) since = now;
  if (pages < workerData.minPages && now - since < workerData.maxAgeMs) return;
  since = undefined;
  run();
}
const timer = setInterval(due, workerData.intervalMs);
parentPort.on("message", (m) => {
  if (m && m.type === "now") {
    run();
    parentPort.postMessage({ type: "now-done", id: m.id });
  } else if (m && m.type === "stop") {
    clearInterval(timer);
    run();
    db.close();
    parentPort.postMessage({ type: "stopped" });
    parentPort.close();
  }
});
`;

export class CheckpointWorker {
  readonly #worker: Worker;
  readonly #hooks: GameConnectionHooks;
  readonly #warn: (message: string) => void;
  readonly #maxPending: number;
  readonly #flag: Int32Array;
  readonly #guard: ReturnType<typeof setInterval>;
  readonly #stats: CheckpointWorkerStats = {
    alive: true, runs: 0, busy: 0, errors: 0, lastMs: 0, maxMs: 0, totalMs: 0, fallbacks: 0, pendingPages: -1, lastError: null,
  };
  readonly #waiting = new Map<number, () => void>();
  #nextId = 1;
  #stopping: Promise<void> | undefined;
  #exited: Promise<void>;

  constructor(file: string, hooks: GameConnectionHooks, options: CheckpointWorkerOptions = {}) {
    const intervalMs = options.intervalMs ?? CHECKPOINT_DEFAULTS.intervalMs;
    this.#maxPending = options.maxPendingPages ?? CHECKPOINT_DEFAULTS.maxPendingPages;
    this.#warn = options.onWarn ?? ((m) => console.warn(`[save] ${m}`));
    this.#hooks = hooks;
    const minPages = options.minPages ?? CHECKPOINT_DEFAULTS.minPages;
    const maxAgeMs = options.maxAgeMs ?? CHECKPOINT_DEFAULTS.maxAgeMs;
    const shared = new SharedArrayBuffer(12);
    this.#flag = new Int32Array(shared);
    this.#sharePending();
    this.#worker = new Worker(WORKER_SOURCE, { eval: true, workerData: { file, intervalMs, minPages, maxAgeMs, shared } });
    this.#worker.unref();
    this.#worker.on("message", (m: { type: string; ms?: number; busy?: number; message?: string; id?: number }) => {
      const s = this.#stats;
      if (m.type === "ran") {
        s.runs++;
        s.lastMs = m.ms!;
        s.totalMs += m.ms!;
        if (m.ms! > s.maxMs) s.maxMs = m.ms!;
        if (m.busy) s.busy++;
      } else if (m.type === "error" || m.type === "fatal") {
        s.errors++;
        s.lastError = m.message ?? "unknown";
      } else if (m.type === "now-done") {
        this.#waiting.get(m.id!)?.();
        this.#waiting.delete(m.id!);
      }
    });
    this.#worker.on("error", (err) => {
      this.#stats.errors++;
      this.#stats.lastError = err instanceof Error ? err.message : String(err);
    });
    this.#exited = new Promise((resolve) => {
      this.#worker.once("exit", () => {
        this.#stats.alive = false;
        for (const done of this.#waiting.values()) done();
        this.#waiting.clear();
        if (!this.#stopping) {
          // ตายเอง: กลับไปให้เกม checkpoint เองแบบเดิม
          this.#warn(`checkpoint worker หยุดเอง (${this.#stats.lastError ?? "ไม่ทราบสาเหตุ"}) · กลับไปใช้ checkpoint อัตโนมัติในเธรดเกม`);
          try {
            this.#hooks.restoreAutocheckpoint();
          } catch {
            // ฐานปิดแล้ว
          }
        }
        resolve();
      });
    });
    this.#guard = setInterval(() => this.#checkPending(), options.guardIntervalMs ?? intervalMs);
    this.#guard.unref();
  }

  /** ค่าที่เปลี่ยนทุกครั้งที่ worker เริ่มหรือจบ checkpoint (เลขคี่ = กำลังทำ) · ให้ตัววัด COMMIT เทียบก่อน/หลัง */
  activityToken(): number {
    return Atomics.load(this.#flag, 1) * 2 + Atomics.load(this.#flag, 0);
  }

  stats(): CheckpointWorkerStats {
    return { ...this.#stats };
  }

  /** ทดสอบ: สั่ง checkpoint ทันทีแล้วรอจนเสร็จ */
  checkpointNow(): Promise<void> {
    if (!this.#stats.alive || this.#stopping) return Promise.resolve();
    const id = this.#nextId++;
    this.#worker.ref();
    return new Promise<void>((resolve) => {
      this.#waiting.set(id, resolve);
      this.#worker.postMessage({ type: "now", id });
    }).finally(() => {
      if (!this.#stopping && this.#waiting.size === 0) this.#worker.unref();
    });
  }

  /** ทดสอบ: จำลอง worker ตายเอง (ไม่ใช่การปิดปกติ) */
  async terminateForTest(): Promise<void> {
    await this.#worker.terminate();
    await this.#exited;
  }

  /** ปิด: checkpoint รอบสุดท้าย ปิดการเชื่อมต่อของ worker แล้วรอเธรดจบ (ไม่เกิน timeoutMs แล้วบังคับหยุด) */
  stop(timeoutMs = 5000): Promise<void> {
    if (this.#stopping) return this.#stopping;
    clearInterval(this.#guard);
    this.#stopping = (async () => {
      if (!this.#stats.alive) return;
      // ระหว่างรอปิด ให้เธรดนี้นับเป็นงานค้าง (ปกติ unref ไว้ไม่ให้ค้างโปรเซส) ไม่งั้นโปรเซสจบก่อน worker ปิดฐาน
      this.#worker.ref();
      this.#worker.postMessage({ type: "stop" });
      let timer: ReturnType<typeof setTimeout> | undefined;
      const timedOut = new Promise<"timeout">((resolve) => {
        timer = setTimeout(() => resolve("timeout"), timeoutMs);
      });
      const result = await Promise.race([this.#exited.then(() => "exited" as const), timedOut]);
      clearTimeout(timer);
      if (result === "timeout") {
        this.#warn("checkpoint worker ไม่ปิดภายในเวลา · บังคับหยุด (ฐานของเกมจะ checkpoint ตอนปิดเอง)");
        await this.#worker.terminate();
      }
    })();
    return this.#stopping;
  }

  /** บอก worker ว่า WAL ค้างกี่หน้า · -1 = อ่านไม่ได้ (worker ทำทุกรอบแบบเดิม) */
  #sharePending(): number {
    const wal = this.#hooks.readWalIndex();
    const pending = wal ? Math.max(0, wal.mxFrame - wal.nBackfill) : -1;
    if (wal) this.#stats.pendingPages = pending;
    Atomics.store(this.#flag, 2, pending);
    return pending;
  }

  #checkPending(): void {
    const pending = this.#sharePending();
    if (pending <= this.#maxPending) return;
    this.#stats.fallbacks++;
    this.#warn(`WAL ค้าง ${pending} หน้า (เกิน ${this.#maxPending}) · checkpoint ในเธรดเกมแทน 1 ครั้ง`);
    try {
      this.#hooks.checkpointHere();
    } catch (err) {
      this.#stats.errors++;
      this.#stats.lastError = err instanceof Error ? err.message : String(err);
    }
  }
}

/** UPCLASS_CHECKPOINT_WORKER=0 (หรือ false/off) = ไม่ใช้ worker (ให้เกม checkpoint เองแบบเดิม) · อื่น ๆ = ใช้ */
export function checkpointWorkerFromEnv(env: NodeJS.ProcessEnv = process.env): boolean {
  const v = env.UPCLASS_CHECKPOINT_WORKER?.trim().toLowerCase();
  return !(v === "0" || v === "false" || v === "off");
}

// (G17.22 แชมป์ ทีม F 19 ธ.ค. 2026) เก็บบันทึกเหตุการณ์ของเบต้าลงไฟล์ด้วย ไม่ใช่แค่ stdout
// เหตุ: รอบเล่นจริง 18–19 ธ.ค. เครื่องมืออื่นเปิดเซิร์ฟเวอร์ใหม่โดยไม่ส่งออกไปไฟล์ บรรทัดหลุด (drop) และรหัสปิดจึงอยู่แค่ในหน้าต่างคำสั่ง
// ไฟล์: <โฟลเดอร์>/server-YYYY-MM-DD.log (วันที่ตามเวลาเครื่อง) ต่อท้ายเสมอ ไม่ทับของเดิม
// ไม่ให้เกมสะดุด: เขียนแบบไม่รอ (fs.promises.appendFile) รวมหลายบรรทัดต่อครั้ง เรียงตามลำดับ · คิวเกิน maxQueuedBytes = ทิ้งและนับ
// เขียนไม่ได้ (ดิสก์เต็ม สิทธิ์ไม่พอ โฟลเดอร์หาย) = ไม่โยนข้อผิดพลาด นับ errors / dropped แล้วพัก retryMs ก่อนลองใหม่
// โปรเซสกำลังล้ม: flushSync() เขียนที่ค้างในคิวทันที (ตอนนั้นเกมหยุดอยู่แล้ว)
import { appendFileSync, mkdirSync, readdirSync, unlinkSync } from "node:fs";
import { appendFile, mkdir } from "node:fs/promises";
import { join, resolve } from "node:path";

export interface BetaLogFileOptions {
  /** เวลาปัจจุบัน (เทสต์ส่งเอง) */
  now?: () => Date;
  /** บรรทัดที่รอเขียนรวมกันเกินนี้ = ทิ้งบรรทัดใหม่ (ดิสก์ค้าง) · ตั้งต้น 1 MiB */
  maxQueuedBytes?: number;
  /** เขียนพลาดแล้วพักกี่มิลลิวินาทีก่อนลองใหม่ (ระหว่างพัก = ทิ้งและนับ) · ตั้งต้น 30 วินาที */
  retryMs?: number;
  /** close() รอได้นานสุดกี่มิลลิวินาที (ไม่ให้การปิดเซิร์ฟเวอร์ค้าง) · ตั้งต้น 2 วินาที */
  closeTimeoutMs?: number;
}

/** ตัวเลขที่ /health แสดงได้ (ไม่มีที่อยู่ไฟล์: /health เปิดผ่านลิงก์สาธารณะ) */
export interface BetaLogFileStats {
  lines: number;
  errors: number;
  dropped: number;
}

/** ชื่อไฟล์ของวันนั้นตามเวลาเครื่อง */
export function betaLogFileName(d: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `server-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}.log`;
}

/** (G17.48) เก็บไฟล์บันทึกย้อนหลังกี่วัน */
export const LOG_KEEP_DAYS = 14;

/** (G17.48 แชมป์ 28 ธ.ค. 2026) ลบไฟล์บันทึกของเซิร์ฟเวอร์ที่วันที่ในชื่อเก่ากว่า 14 วัน · ชื่ออื่นในโฟลเดอร์ไม่แตะ · คืนจำนวนที่ลบ */
export function removeOldBetaLogs(dir: string, now = new Date(), keepDays = LOG_KEEP_DAYS): number {
  const oldest = betaLogFileName(new Date(now.getFullYear(), now.getMonth(), now.getDate() - keepDays));
  let removed = 0;
  try {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      if (!e.isFile() || !/^server-\d{4}-\d{2}-\d{2}\.log$/.test(e.name) || e.name >= oldest) continue;
      try {
        unlinkSync(join(dir, e.name));
        removed++;
      } catch {
        // เปิดค้างอยู่หรือไม่มีสิทธิ์: รอบหน้าค่อยลบ
      }
    }
  } catch {
    // ยังไม่มีโฟลเดอร์
  }
  return removed;
}

interface Pending {
  file: string;
  text: string;
  bytes: number;
}

export class BetaLogFile {
  readonly dir: string;
  lines = 0;
  errors = 0;
  dropped = 0;
  lastError: string | null = null;
  readonly #now: () => Date;
  readonly #maxQueuedBytes: number;
  readonly #retryMs: number;
  readonly #closeTimeoutMs: number;
  #queue: Pending[] = [];
  /** ไบต์ที่รอเขียนรวมที่กำลังเขียนอยู่ */
  #queuedBytes = 0;
  #busy = false;
  #retryAt = 0;
  #dirReady: Promise<unknown> | null = null;
  #idle: Array<() => void> = [];

  constructor(dir: string, opts: BetaLogFileOptions = {}) {
    this.dir = resolve(dir);
    this.#now = opts.now ?? (() => new Date());
    this.#maxQueuedBytes = opts.maxQueuedBytes ?? 1 << 20;
    this.#retryMs = opts.retryMs ?? 30_000;
    this.#closeTimeoutMs = opts.closeTimeoutMs ?? 2_000;
  }

  /** ไฟล์ของวันนี้ (หรือวันที่ส่งมา) */
  fileFor(d: Date = this.#now()): string {
    return join(this.dir, betaLogFileName(d));
  }

  stats(): BetaLogFileStats {
    return { lines: this.lines, errors: this.errors, dropped: this.dropped };
  }

  /** ใส่คิวแล้วกลับทันที (ไม่รอดิสก์) · ไม่โยนข้อผิดพลาด */
  write(line: string): void {
    const now = this.#now();
    if (now.getTime() < this.#retryAt) {
      this.dropped++;
      return;
    }
    const text = line + "\n";
    const bytes = Buffer.byteLength(text);
    if (this.#queuedBytes + bytes > this.#maxQueuedBytes) {
      this.dropped++;
      return;
    }
    this.#queue.push({ file: this.fileFor(now), text, bytes });
    this.#queuedBytes += bytes;
    this.#pump();
  }

  /** เขียนที่ค้างในคิวทันที (ใช้ตอนโปรเซสกำลังล้ม) · ชุดที่กำลังเขียนอยู่ไม่รอ */
  flushSync(): void {
    const queue = this.#queue;
    this.#queue = [];
    for (const group of groupByFile(queue)) {
      try {
        mkdirSync(this.dir, { recursive: true });
        appendFileSync(group.file, group.text);
        this.lines += group.count;
      } catch (err) {
        this.#failed(err, group.count);
      }
      this.#queuedBytes -= group.bytes;
    }
  }

  /** รอจนเขียนครบ (นานสุด closeTimeoutMs) · ไม่ reject */
  close(): Promise<void> {
    if (!this.#busy && this.#queue.length === 0) return Promise.resolve();
    return new Promise<void>((done) => {
      const timer = setTimeout(done, this.#closeTimeoutMs);
      timer.unref?.();
      this.#idle.push(() => {
        clearTimeout(timer);
        done();
      });
    });
  }

  #pump(): void {
    if (this.#busy) return;
    if (this.#queue.length === 0) {
      const waiting = this.#idle;
      this.#idle = [];
      for (const done of waiting) done();
      return;
    }
    this.#busy = true;
    // บรรทัดที่ติดกันและไปไฟล์เดียวกัน (วันเดียวกัน) เขียนในครั้งเดียว
    const [group] = groupByFile(this.#queue.slice(0, countSameFile(this.#queue)));
    this.#queue.splice(0, group!.count);
    this.#dirReady ??= mkdir(this.dir, { recursive: true });
    this.#dirReady
      .then(() => appendFile(group!.file, group!.text))
      .then(
        () => {
          this.lines += group!.count;
        },
        (err: unknown) => {
          this.#dirReady = null;
          this.#failed(err, group!.count);
        },
      )
      .finally(() => {
        this.#queuedBytes -= group!.bytes;
        this.#busy = false;
        this.#pump();
      });
  }

  #failed(err: unknown, count: number): void {
    this.errors++;
    this.dropped += count;
    this.lastError = err instanceof Error ? err.message : String(err);
    this.#retryAt = this.#now().getTime() + this.#retryMs;
  }
}

function countSameFile(queue: Pending[]): number {
  let n = 0;
  while (n < queue.length && queue[n]!.file === queue[0]!.file) n++;
  return n;
}

function groupByFile(items: Pending[]): Array<{ file: string; text: string; bytes: number; count: number }> {
  const out: Array<{ file: string; text: string; bytes: number; count: number }> = [];
  for (const p of items) {
    const last = out.at(-1);
    if (last && last.file === p.file) {
      last.text += p.text;
      last.bytes += p.bytes;
      last.count++;
    } else out.push({ file: p.file, text: p.text, bytes: p.bytes, count: 1 });
  }
  return out;
}

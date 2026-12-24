// โหลด + ถอดรหัสภาพแมพนอกเธรดหลัก · เจ้าของไฟล์: ลูกทีม ก (รอบ 10 · 13 ธ.ค. 2026)
//
// วัดเข้าเมือง (tools/e2e/town-entry.mjs + trace ของ Chrome): createImageBitmap(blob, { resizeWidth, resizeQuality: "high" })
// ถอดรหัสในเธรดเบื้องหลังก็จริง แต่ย่อ/ขยายภาพในเธรดที่เรียก = เธรดหลักของเกม
// เข้าเมืองครั้งหนึ่งเธรดหลักเสีย 609 ms ใน 47 งาน (ชิ้นพื้นละ 20–30 ms · ภาพแผนที่ทั้งเมือง 248 ms) เฟรมค้าง 60–260 ms
// → ส่งงานไปเธรดถอดรหัส (bitmap-worker.ts) ได้ ImageBitmap ตัวเดียวกัน (ตัวเลือกเดียวกัน) โอนกลับมาแบบไม่คัดลอก
// ไม่มี Worker / Worker เปิดไม่ได้ / ?bitmapworker=0 = ทำในเธรดหลักแบบเดิมทุกอย่าง
// (G9.77) ไบต์ที่มาถึงระหว่างโหลด: onBytes ของผู้เรียก + lastDecodeBytesAt() ให้จอโหลดเปลี่ยนแมพรู้ว่าเน็ตยังมา
import { readCounted } from "./fetch-bytes.ts";

export type DecodePriority = "high" | "low";

export type DecodeRequest =
  /** (G9.86) blob = ไบต์ที่ดาวน์โหลดแล้ว (ไฟล์ที่ใช้ร่วมกับมินิแมป): ถอดรหัสอย่างเดียว ไม่โหลด url */
  | { t: "go"; id: number; url: string; opts: ImageBitmapOptions; priority: DecodePriority; blob?: Blob }
  | { t: "stop"; id: number };

export type DecodeReply =
  | { id: number; bitmap: ImageBitmap }
  | { id: number; error: string }
  /** (G9.77) ไบต์ที่ได้แล้วของไฟล์นี้ (ระหว่างโหลด ยังไม่ใช่คำตอบสุดท้าย) */
  | { id: number; loaded: number; total: number };

/** (G9.77) ไบต์ที่ได้แล้ว / ทั้งไฟล์ (รู้ขนาดจริงเท่านั้น) */
export type OnBytes = (loaded: number, total: number) => void;

/** ส่วนของ Worker ที่ใช้ (ทดสอบใส่ตัวปลอมได้) */
export interface WorkerLike {
  postMessage(msg: DecodeRequest): void;
  onmessage: ((ev: { data: DecodeReply }) => void) | null;
  onerror: ((ev: unknown) => void) | null;
  terminate?(): void;
}

export type Decode = (url: string, opts: ImageBitmapOptions, priority: DecodePriority, signal: AbortSignal, onBytes?: OnBytes) => Promise<ImageBitmap>;

/** ทางเดิม: โหลดและถอดรหัสในเธรดหลัก */
export const decodeOnMainThread: Decode = async (url, opts, priority, signal, onBytes) => {
  const res = await fetch(url, { signal, priority } as RequestInit);
  if (!res.ok) throw new Error(`${url} ${res.status}`);
  const blob = onBytes ? await readCounted(res, onBytes) : await res.blob();
  // (G9.88 ต่อ 4) ไบต์ครบ (ไม่รู้ขนาดก็บอกตอนนี้) เหมือนเธรดถอดรหัส
  onBytes?.(blob.size, blob.size);
  return createImageBitmap(blob, opts);
};

const abortError = (): Error => {
  const e = new Error("ยกเลิกการโหลดภาพ");
  e.name = "AbortError";
  return e;
};

interface Waiting {
  /** (G9.77) ไบต์มาถึงระหว่างโหลด */
  bytes: OnBytes;
  resolve(b: ImageBitmap): void;
  reject(e: unknown): void;
  /** เธรดถอดรหัสล่ม: ทำงานนี้ใหม่ในเธรดหลัก */
  retry(): void;
}

export class BitmapDecoder {
  private worker: WorkerLike | undefined;
  private broken = false;
  private nextId = 0;
  private readonly waiting = new Map<number, Waiting>();
  /** งานที่ส่งไปเธรดถอดรหัส / ที่ทำในเธรดหลัก (ไว้รายงานใน __upclassMapArt) */
  readonly stat = { worker: 0, main: 0 };
  /** (G9.77) เวลาที่ไบต์ของไฟล์ไหนก็ได้มาถึงล่าสุด (นาฬิกาเดียวกับ now) · ยังไม่เคย = -Infinity */
  bytesAt = -Infinity;

  constructor(
    private readonly makeWorker: () => WorkerLike | undefined,
    private readonly fallback: Decode = decodeOnMainThread,
    private readonly now: () => number = () => performance.now(),
  ) {}

  /** ภาพจาก url ถอดรหัสด้วย opts · ยกเลิกด้วย signal (ได้ AbortError) */
  readonly decode: Decode = (url, opts, priority, signal, onBytes) => {
    const bytes: OnBytes = (loaded, total) => {
      this.bytesAt = this.now();
      onBytes?.(loaded, total);
    };
    const w = this.ensureWorker();
    if (!w) {
      this.stat.main += 1;
      return this.fallback(url, opts, priority, signal, bytes);
    }
    return this.viaWorker(w, signal, bytes, (id) => ({ t: "go", id, url, opts, priority }), () => this.fallback(url, opts, priority, signal, bytes));
  };

  /**
   * (G9.86) ไบต์ที่ได้มาแล้ว (ดาวน์โหลดร่วม shared-bytes.ts): ถอดรหัสและย่อในเธรดถอดรหัสเหมือน decode
   * ไม่มีเธรดถอดรหัส = ถอดในเธรดหลักแบบทางสำรองเดิม · ยกเลิกด้วย signal (ได้ AbortError)
   */
  readonly decodeBlob = (blob: Blob, opts: ImageBitmapOptions, signal: AbortSignal): Promise<ImageBitmap> => {
    const onMain = (): Promise<ImageBitmap> => (signal.aborted ? Promise.reject(abortError()) : createImageBitmap(blob, opts));
    const w = this.ensureWorker();
    if (!w) {
      this.stat.main += 1;
      return onMain();
    }
    return this.viaWorker(w, signal, () => undefined, (id) => ({ t: "go", id, url: "", opts, priority: "high", blob }), onMain);
  };

  private viaWorker(w: WorkerLike, signal: AbortSignal, bytes: OnBytes, msg: (id: number) => DecodeRequest, again: () => Promise<ImageBitmap>): Promise<ImageBitmap> {
    if (signal.aborted) return Promise.reject(abortError());
    const id = ++this.nextId;
    this.stat.worker += 1;
    return new Promise<ImageBitmap>((resolve, reject) => {
      const onAbort = (): void => {
        if (!this.waiting.delete(id)) return;
        this.worker?.postMessage({ t: "stop", id });
        reject(abortError());
      };
      signal.addEventListener("abort", onAbort, { once: true });
      const done = (): void => signal.removeEventListener("abort", onAbort);
      this.waiting.set(id, {
        bytes,
        resolve: (b) => {
          done();
          resolve(b);
        },
        reject: (e) => {
          done();
          reject(e);
        },
        retry: () => {
          done();
          this.stat.worker -= 1;
          this.stat.main += 1;
          again().then(resolve, reject);
        },
      });
      w.postMessage(msg(id));
    });
  }

  /** (G9.86) ไบต์ของไฟล์ภาพแมพมาถึงจากทางอื่น (ดาวน์โหลดร่วม) · นับเหมือนไบต์ของ decode */
  heard(): void {
    this.bytesAt = this.now();
  }

  /** งานที่ยังรอคำตอบจากเธรดถอดรหัส */
  get inFlight(): number {
    return this.waiting.size;
  }

  private ensureWorker(): WorkerLike | undefined {
    if (this.broken) return undefined;
    if (this.worker) return this.worker;
    let w: WorkerLike | undefined;
    try {
      w = this.makeWorker();
    } catch {
      w = undefined;
    }
    if (!w) {
      this.broken = true;
      return undefined;
    }
    w.onmessage = (ev) => this.reply(ev.data);
    w.onerror = () => this.fail();
    this.worker = w;
    return w;
  }

  private reply(r: DecodeReply): void {
    const job = this.waiting.get(r.id);
    if ("loaded" in r) {
      job?.bytes(r.loaded, r.total);
      return;
    }
    if (!job) {
      // ยกเลิกไปแล้วแต่ภาพมาถึงทีหลัง: คืนหน่วยความจำทันที
      if ("bitmap" in r) r.bitmap.close();
      return;
    }
    this.waiting.delete(r.id);
    if ("bitmap" in r) job.resolve(r.bitmap);
    else job.reject(new Error(r.error));
  }

  /** เธรดถอดรหัสใช้ไม่ได้ (โหลดสคริปต์ไม่ได้/ล่ม): งานที่ค้างและงานต่อไปทำในเธรดหลักแบบเดิม */
  private fail(): void {
    if (this.broken) return;
    console.warn("[map-art] เธรดถอดรหัสภาพใช้ไม่ได้ ถอดรหัสในเธรดหลักแทน");
    this.broken = true;
    this.worker?.terminate?.();
    this.worker = undefined;
    const jobs = [...this.waiting.values()];
    this.waiting.clear();
    for (const j of jobs) j.retry();
  }
}

let shared: BitmapDecoder | undefined;

/** ตัวถอดรหัสของหน้าเกม (Worker ตัวเดียวใช้ร่วมทุกแมพ) */
export function sharedBitmapDecoder(): BitmapDecoder {
  shared ??= new BitmapDecoder(() => {
    if (typeof Worker === "undefined") return undefined;
    if (typeof location !== "undefined" && new URLSearchParams(location.search).get("bitmapworker") === "0") return undefined;
    return new Worker(new URL("./bitmap-worker.ts", import.meta.url), { type: "module", name: "upclass-bitmaps" }) as unknown as WorkerLike;
  });
  return shared;
}

/** (G9.77) เวลาที่ไบต์ของไฟล์ภาพแมพมาถึงล่าสุด (performance.now) · ยังไม่เคย = -Infinity */
export function lastDecodeBytesAt(): number {
  return shared?.bytesAt ?? -Infinity;
}

/** url เต็ม (Worker อ่าน path สัมพัทธ์เทียบกับไฟล์สคริปต์ของมันเอง ไม่ใช่หน้าเกม) */
export function absoluteUrl(url: string): string {
  const base = typeof document !== "undefined" ? document.baseURI : typeof location !== "undefined" ? location.href : undefined;
  return base ? new URL(url, base).href : url;
}

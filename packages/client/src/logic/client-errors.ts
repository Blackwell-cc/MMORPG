// (G9.124 แชมป์ 31 ธ.ค. 2026) เก็บข้อผิดพลาดในหน้าเกมแล้วส่งให้เซิร์ฟเวอร์บันทึก (เดิมหน้าเกมพังแล้วเซิร์ฟเวอร์ไม่รู้ ดู G9.123)
// - ข้อความเดียวกันครั้งเดียวต่อหน้า · ส่งไม่เกิน 5 ข้อความต่อหน้า · ไม่มีชื่อ อีเมล รหัส ลิงก์ แชต (shared/client-error.ts)
// - ยังไม่มีห้อง หรือเซิร์ฟเวอร์ยังไม่บอกว่ารับได้: เก็บใน sessionStorage ของแท็บ ส่งเมื่อต่อห้องได้ (รอดการโหลดหน้าใหม่)
// - ไฟล์นี้อยู่ในไฟล์แรกของหน้าเกม (main.ts): import ได้เฉพาะไฟล์เบา · ทุกทางห้ามโยนข้อผิดพลาดออกไป
import { cleanErrorId, cleanErrorText, firstFrame, type ClientErrorKind, type ClientErrorMessage } from "@upclass/shared/client-error.ts";
import { touchMode } from "./touch-mode.ts";
import { browserStore, pageBuild } from "./update-notice.ts";

export const ERRORS_PER_PAGE = 5;
export const ERROR_QUEUE_KEY = "upclass.client-errors";
const QUEUE_BYTES = 4096;

/** สิ่งที่รู้ตอนพัง · names = ชื่อผู้เล่นที่เห็นอยู่ ใช้ลบออกจากข้อความเท่านั้น ไม่ส่ง */
export interface ErrorPlace {
  map?: string | undefined;
  job?: string | undefined;
  names?: string[];
}

/** ส่วนของ GameLink ที่ใช้ */
export interface ErrorLink {
  sendClientError?(msg: ClientErrorMessage): boolean;
  on(event: "updateNotice", cb: (e: { errors?: boolean }) => void): unknown;
  on(event: "status", cb: (status: string) => void): unknown;
}

type Store = Pick<Storage, "getItem" | "setItem">;

export interface ClientErrorsOptions {
  store?: Store | undefined;
  page?: () => string;
  mobile?: () => boolean;
}

/** เสียงรบกวนที่ไม่ใช่เกมพัง: ส่วนเสริมของเบราว์เซอร์ และคำเตือนวัดขนาดกล่องที่ไม่มีผล */
const NOISE = /ResizeObserver loop|(?:chrome|moz|safari-web|safari)-extension:\/\//i;

function textOf(err: unknown): string {
  if (typeof err === "string") return err;
  const e = err as { name?: unknown; message?: unknown } | null | undefined;
  if (e && typeof e === "object" && typeof e.message === "string") return `${typeof e.name === "string" && e.name ? e.name : "Error"}: ${e.message}`;
  // อย่างอื่นไม่รู้ว่าข้างในมีอะไร: บอกแค่ชนิด
  return `non-error ${err === null ? "null" : typeof err}`;
}

export class ClientErrors {
  private readonly seen = new Set<string>();
  private queue: ClientErrorMessage[] = [];
  private sent = 0;
  private ready = false;
  private link: ErrorLink | undefined;
  private place: (() => ErrorPlace) | undefined;
  /** ที่อยู่ล่าสุดที่รู้: ตอนจอโหลดค้างห้องยังไม่มีตัวเรา */
  private last: ErrorPlace = {};
  private readonly store: Store | undefined;

  constructor(private readonly opts: ClientErrorsOptions = {}) {
    this.store = "store" in opts ? opts.store : browserStore("sessionStorage");
    this.queue = this.load();
  }

  /** ฟังข้อผิดพลาดที่หลุดถึงหน้า · คืนตัวเลิกฟัง */
  watch(page: Pick<Window, "addEventListener" | "removeEventListener">): () => void {
    const onError = (e: ErrorEvent) => {
      // ไฟล์ภาพโหลดไม่ได้ก็ยิง "error" แต่ไม่ถึง window ตรงนี้ (ไม่ bubble) · "Script error." = สคริปต์นอกเกม ไม่มีรายละเอียด
      if (!e.error && (!e.message || e.message === "Script error.")) return;
      const where = `${e.filename ?? ""}:${e.lineno ?? 0}:${e.colno ?? 0}`;
      this.report("error", e.error ?? e.message, { stack: (e.error as Error | undefined)?.stack ?? where });
    };
    const onRejection = (e: PromiseRejectionEvent) => this.report("rejection", e.reason);
    page.addEventListener("error", onError);
    page.addEventListener("unhandledrejection", onRejection);
    return () => {
      page.removeEventListener("error", onError);
      page.removeEventListener("unhandledrejection", onRejection);
    };
  }

  /** ตัวเกมพร้อม: ส่งทางห้องของ link · place อ่านแมพ อาชีพ และชื่อที่ต้องลบ */
  attach(link: ErrorLink, place: () => ErrorPlace): void {
    this.link = link;
    this.place = place;
    link.on("updateNotice", (e) => {
      this.ready = e.errors === true;
      this.flush();
    });
    link.on("status", (status) => {
      if (status === "connected") this.flush();
      else this.ready = false; // อาจต่อกลับไปเจอเซิร์ฟเวอร์รุ่นอื่น: รอให้บอกใหม่ก่อน
    });
  }

  /**
   * later = หน้ากำลังจะโหลดใหม่ ข้อความที่ส่งตอนนี้อาจไม่ทันออก: เก็บไว้ให้หน้าถัดไปส่ง (ไม่นับโควตาของหน้านี้)
   */
  report(kind: ClientErrorKind, err: unknown, how: { stack?: unknown; later?: boolean } = {}): void {
    try {
      const stack = how.stack ?? (err as { stack?: unknown } | null | undefined)?.stack;
      const raw = textOf(err);
      if (NOISE.test(raw) || (typeof stack === "string" && NOISE.test(stack))) return;
      const place = this.where();
      const text = cleanErrorText(raw, place.names);
      if (!text) return;
      const at = firstFrame(stack);
      // เลขในข้อความเปลี่ยนทุกครั้ง ไม่นับเป็นข้อความใหม่
      const same = `${text.replace(/\d+/g, "#")}|${at ?? ""}`;
      if (this.seen.has(same) || (!how.later && this.seen.size >= ERRORS_PER_PAGE)) return;
      this.seen.add(same);
      const page = cleanErrorId((this.opts.page ?? pageBuild)());
      const map = cleanErrorId(place.map);
      const job = cleanErrorId(place.job);
      this.queue.push({
        kind, text, device: (this.opts.mobile ?? touchMode)() ? "mobile" : "pc",
        ...(at ? { at } : {}), ...(page ? { page } : {}), ...(map ? { map } : {}), ...(job ? { job } : {}),
      });
      this.queue = this.queue.slice(-ERRORS_PER_PAGE);
      this.save();
      if (!how.later) this.flush();
    } catch {
      // ตัวรายงานพังต้องไม่ทำเกมพังเพิ่ม
    }
  }

  private where(): ErrorPlace {
    try {
      const now = this.place?.();
      if (now) this.last = { map: now.map ?? this.last.map, job: now.job ?? this.last.job, names: now.names?.length ? now.names : (this.last.names ?? []) };
    } catch {
      // ห้องยังไม่ครบ: ใช้ที่รู้ล่าสุด
    }
    return this.last;
  }

  private flush(): void {
    try {
      if (!this.ready || !this.link?.sendClientError) return;
      const before = this.queue.length;
      while (this.queue.length > 0 && this.sent < ERRORS_PER_PAGE) {
        if (!this.link.sendClientError(this.queue[0]!)) break;
        this.queue.shift();
        this.sent++;
      }
      if (this.queue.length !== before) this.save();
    } catch {
      // ส่งไม่ได้: ยังอยู่ในคิว
    }
  }

  private load(): ClientErrorMessage[] {
    try {
      const raw = this.store?.getItem(ERROR_QUEUE_KEY);
      const list: unknown = raw && raw.length <= QUEUE_BYTES * 2 ? JSON.parse(raw) : [];
      return Array.isArray(list) ? (list as ClientErrorMessage[]).filter((m) => typeof m?.text === "string" && typeof m.kind === "string").slice(-ERRORS_PER_PAGE) : [];
    } catch {
      return [];
    }
  }

  private save(): void {
    try {
      const text = JSON.stringify(this.queue);
      this.store?.setItem(ERROR_QUEUE_KEY, text.length <= QUEUE_BYTES ? text : "[]");
    } catch {
      // จำลงแท็บไม่ได้: ยังส่งจากหน่วยความจำได้
    }
  }
}

/** ตัวเดียวของหน้านี้ */
export const clientErrors = new ClientErrors();

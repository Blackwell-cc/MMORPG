// (G18.117 แชมป์ 31 ธ.ค. 2026) จำว่าหน้าเกมจบอย่างไร แล้วบอกเซิร์ฟเวอร์ตอนกลับเข้ามา (shared/last-visit.ts)
// - จดสั้น ๆ ในแท็บ (sessionStorage) และในเครื่อง (localStorage เผื่อเปิดแท็บใหม่): เวลา แมพ และสัญญาณล่าสุด ไม่มีชื่อหรือรหัส
// - หน้าที่ล้มไม่ได้ส่งสัญญาณอะไร จึงรู้จากการไม่มี: เปิดใหม่แล้วบันทึกเดิมยังเขียนว่ากำลังเล่นอยู่ = gone
// - หน้าเดิมที่สายขาดแล้วต่อได้ก็บอกด้วย (same) จึงแยกเน็ตขาดกับพับจอได้โดยไม่ต้องเปิดหน้าใหม่
// - ทุกทางห้ามโยนข้อผิดพลาดออกไป และไม่ทำงานในเฟรมของเกม (เขียนทุก 10 วินาทีกับตอนสัญญาณเปลี่ยน)
import { VISIT_ENDS, type LastVisitMessage, type VisitEnd } from "@upclass/shared/last-visit.ts";
import { browserStore } from "./update-notice.ts";

export const VISIT_KEY = "upclass.visit";
export const VISIT_BEAT_MS = 10_000;
/** จบไปนานกว่านี้ไม่บอก: ตามหาเฉพาะคนที่หลุดแล้วกลับเข้ามา */
export const VISIT_MAX_GAP_MS = 60 * 60_000;
/** บันทึกจากแท็บอื่นที่เพิ่งเต้น = แท็บนั้นยังเล่นอยู่ ไม่ใช่การเล่นครั้งก่อน */
const OTHER_TAB_MS = VISIT_BEAT_MS * 1.5;
/** ปิดหน้า: เบราว์เซอร์บางตัวบอกว่าหน้าถูกซ่อนก่อน pagehide ในจังหวะเดียวกัน */
const CLOSE_HIDES_MS = 1_500;
/** เพิ่งกลับมาหรือเพิ่งตื่น: สายที่ขาดตอนนี้ขาดไปตั้งแต่ตอนหลับ */
const JUST_BACK_MS = 5_000;

interface Visit {
  /** เปิดหน้าเมื่อไร */
  from: number;
  /** สัญญาณล่าสุดเมื่อไร */
  at: number;
  end?: VisitEnd;
  map?: string;
  /** ครั้งก่อนหน้านี้ที่จบไปโดยยังไม่ได้บอก */
  untold?: number;
}

type Store = Pick<Storage, "getItem" | "setItem">;

/** ส่วนของ GameLink ที่ใช้ */
export interface VisitLink {
  readonly state?: { mapId?: string } | undefined;
  sendLastVisit?(msg: LastVisitMessage): boolean;
  on(event: "updateNotice", cb: (e: { visits?: boolean }) => void): unknown;
  on(event: "status", cb: (status: string) => void): unknown;
}

export interface VisitPage {
  win: Pick<Window, "addEventListener">;
  doc: Pick<Document, "addEventListener" | "hidden">;
}

export interface LastVisitOptions {
  tab?: Store | undefined;
  device?: Store | undefined;
  now?: () => number;
}

const secondsOf = (ms: number): number => Math.max(0, Math.round(ms / 1000));

function read(store: Store | undefined): Visit | undefined {
  try {
    const v = JSON.parse(store?.getItem(VISIT_KEY) ?? "null") as Partial<Visit> | null;
    if (!v || !Number.isFinite(v.from) || !Number.isFinite(v.at)) return undefined;
    return {
      from: v.from!,
      at: v.at!,
      ...(VISIT_ENDS.includes(v.end as VisitEnd) ? { end: v.end! } : {}),
      ...(typeof v.map === "string" ? { map: v.map } : {}),
      ...(typeof v.untold === "number" && v.untold > 0 ? { untold: Math.min(99, v.untold) } : {}),
    };
  } catch {
    return undefined;
  }
}

export class LastVisit {
  private readonly tab: Store | undefined;
  private readonly device: Store | undefined;
  private readonly now: () => number;
  private readonly record: Visit;
  private pending: LastVisitMessage | undefined;
  private link: VisitLink | undefined;
  private page: VisitPage | undefined;
  private hiddenAt: number | undefined;
  /** ตื่นหรือกลับมาบนจอล่าสุด */
  private backAt = Number.NEGATIVE_INFINITY;
  private closed = false;
  /** สายขาดตั้งแต่เมื่อไร และตอนนั้นพับจออยู่ไหม */
  private lost: { at: number; hidden: boolean } | undefined;
  private connectedAt = 0;
  private readonly gone = new Set<EventTarget>();

  constructor(opts: LastVisitOptions = {}) {
    this.tab = "tab" in opts ? opts.tab : browserStore("sessionStorage");
    this.device = "device" in opts ? opts.device : browserStore("localStorage");
    this.now = opts.now ?? Date.now;
    const now = this.now();
    const before = this.before(now);
    if (before) {
      const how = before.end ?? "gone";
      const times = (before.untold ?? 0) + 1;
      this.pending = { how, ...(before.map ? { map: before.map } : {}), secs: secondsOf(before.at - before.from), gap: secondsOf(now - before.at), ...(times > 1 ? { times } : {}) };
    }
    this.record = { from: now, at: now, ...(this.pending ? { untold: this.pending.times ?? 1 } : {}) };
  }

  start(link: VisitLink, page: VisitPage = { win: window, doc: document }): void {
    try {
      this.link = link;
      this.page = page;
      if (page.doc.hidden) this.hiddenAt = this.now();
      page.doc.addEventListener("visibilitychange", () => this.turn());
      page.win.addEventListener("pagehide", () => this.hide());
      page.win.addEventListener("pageshow", (e) => {
        if ((e as PageTransitionEvent).persisted) this.show();
      });
      // เหตุการณ์ของผืนผ้าใบไม่ลอยขึ้นมาถึงหน้า แต่ผ่านหน้าลงไปก่อน (capture)
      for (const type of ["webglcontextlost", "contextlost"]) page.win.addEventListener(type, (e) => this.graphics(e.target, true), true);
      for (const type of ["webglcontextrestored", "contextrestored"]) page.win.addEventListener(type, (e) => this.graphics(e.target, false), true);
      link.on("status", (status) => this.status(status));
      link.on("updateNotice", (e) => this.tell(e.visits === true));
      this.save();
      setInterval(() => this.beat(), VISIT_BEAT_MS);
    } catch {
      // ตัวจดพังต้องไม่ทำเกมเปิดไม่ขึ้น
    }
  }

  private before(now: number): Visit | undefined {
    const mine = read(this.tab);
    const other = mine ?? read(this.device);
    if (!other || now - other.at > VISIT_MAX_GAP_MS || now < other.at) return undefined;
    return !mine && other.end !== "closed" && now - other.at < OTHER_TAB_MS ? undefined : other;
  }

  private beat(): void {
    const now = this.now();
    // ตัวจับเวลาหยุดเดินไปนาน = เครื่องหลับหรือเบราว์เซอร์พักหน้านี้ไว้
    if (now - this.record.at > VISIT_BEAT_MS * 2) this.backAt = now;
    this.save();
  }

  private turn(): void {
    if (this.closed) return;
    if (this.page?.doc.hidden) this.hiddenAt = this.now();
    else this.show();
    this.save();
  }

  private show(): void {
    this.closed = false;
    this.hiddenAt = undefined;
    this.backAt = this.now();
    this.save();
  }

  private hide(): void {
    if (this.hiddenAt === undefined || this.now() - this.hiddenAt < CLOSE_HIDES_MS) this.closed = true;
    this.save();
  }

  private graphics(canvas: EventTarget | null, lost: boolean): void {
    if (!canvas) return;
    if (lost) this.gone.add(canvas);
    else this.gone.delete(canvas);
    this.save();
  }

  private status(status: string): void {
    const now = this.now();
    if (status === "connected") {
      if (this.lost && !this.pending) {
        const { at, hidden } = this.lost;
        this.pending = { how: hidden ? "hidden" : "net", same: true, ...(this.record.map ? { map: this.record.map } : {}), secs: secondsOf(at - this.connectedAt), gap: secondsOf(now - at) };
      }
      this.lost = undefined;
      this.connectedAt = now;
    } else if (status === "reconnecting" && this.connectedAt > 0 && !this.closed) {
      // (หน้าที่กำลังปิดตัดสายเอง: net/page-close.ts)
      const slept = now - this.record.at > VISIT_BEAT_MS * 2;
      this.lost ??= { at: now, hidden: this.hiddenAt !== undefined || slept || now - this.backAt < JUST_BACK_MS };
    }
    this.save();
  }

  private tell(accepted: boolean): void {
    if (!accepted || !this.pending) return;
    try {
      if (!this.link?.sendLastVisit?.(this.pending)) return;
      this.pending = undefined;
      delete this.record.untold;
      this.save();
    } catch {
      // ส่งไม่ได้: บอกตอนต่อได้ครั้งหน้า
    }
  }

  /** สัญญาณที่บอกเหตุได้มากกว่ามาก่อน: พับจออยู่ > ภาพหาย > สายขาด > ปิดเอง */
  private endNow(): VisitEnd | undefined {
    if (this.hiddenAt !== undefined && !this.closed) return "hidden";
    if (this.gone.size > 0) return "gpu";
    if (this.lost) return "net";
    return this.closed ? "closed" : undefined;
  }

  private save(): void {
    try {
      const { record } = this;
      record.at = this.now();
      record.map = this.link?.state?.mapId ?? record.map;
      const end = this.endNow();
      if (end) record.end = end;
      else delete record.end;
      const text = JSON.stringify(record);
      this.tab?.setItem(VISIT_KEY, text);
      this.device?.setItem(VISIT_KEY, text);
    } catch {
      // จำไม่ได้ (โหมดส่วนตัว): แค่ไม่มีอะไรบอก
    }
  }
}

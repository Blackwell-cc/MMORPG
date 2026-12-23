// (G9.78) โหลดไฟล์ภาพของแมพถัดไปล่วงหน้าระหว่างผู้เล่นยังอยู่ในแมพนี้ · เจ้าของไฟล์: ทีม G (23 ธ.ค. 2026)
// เน็ต 1.6 Mbps เมือง→ทุ่งรอจอโหลด ~45–60 วินาที (ไฟล์ที่จอแรกของทุ่งต้องใช้ ~7.3 MB) · อยู่ในเมืองสักพักก่อน
// ไฟล์พวกนั้นรอในแคชของเบราว์เซอร์แล้ว ตอนเปลี่ยนแมพเหลือแค่ถามเซิร์ฟเวอร์ว่าไฟล์เดิมไหม (304 ไม่มีเนื้อไฟล์)
//
// - เริ่มเมื่อแมพนี้ว่างจริง (ไม่มีจอโหลด ไม่มีไฟล์ของแมพนี้หรือแผ่นภาพมอนกำลังโหลด) ต่อเนื่อง PRELOAD_QUIET_MS
// - ทีละ PRELOAD_PARALLEL ไฟล์ ความสำคัญต่ำ (2 ไฟล์: เน็ตไม่ว่างระหว่างรอคำตอบของไฟล์ถัดไป เน็ต 300 ms × ~24 ไฟล์)
//   ระหว่างไฟล์มีของในแมพนี้ต้องโหลด = ไฟล์ที่ค้างโหลดต่อจนจบ แต่ไม่เริ่มไฟล์ใหม่
//   (เซิร์ฟเวอร์ไม่รับขอต่อกลางไฟล์: หยุดกลางทางแล้วต้องโหลดใหม่ทั้งไฟล์ ไฟล์ใหญ่สุด ~1.8 MB)
// - ของในจอของแมพนี้รอไฟล์อยู่นานเกิน PRELOAD_URGENT_MS (เดินไปที่ใหม่ ชิ้นพื้นยังไม่มา) = หยุดไฟล์ที่ค้างทันที
//   (ถามซ้ำแบบ 304 ของไฟล์ที่เคยโหลดจบเร็วกว่านี้ ไม่ทำให้หยุด)
// - เปลี่ยนเป้าหรือย้ายไปแมพอื่นที่ไม่ใช่เป้า = ยกเลิกไฟล์ที่ค้าง · ย้ายไปแมพเป้าพอดี = ไฟล์ที่ค้างโหลดต่อ (จอแรกต้องใช้)
// - ไม่เก็บไบต์หรือภาพไว้ในเกม (ผู้ดาวน์โหลดอ่านแล้วทิ้ง) · ไฟล์ที่โหลดแล้วในรอบเล่นนี้ไม่โหลดซ้ำ
// - ตอนนี้ปิดไว้ก่อน เปิดด้วย ?preload=1 (G9.78 หัวหน้า 23 ธ.ค.) · เบราว์เซอร์บอกว่าประหยัดเน็ต (Save-Data) = ไม่โหลดล่วงหน้า (ผู้เรียกส่งเป้า undefined)

/** ปลายทางที่กำลังเดินไปห่างประตูไม่เกินเท่านี้ = กำลังเดินไปประตูนั้น (พิกเซลโลก) */
export const PRELOAD_HEADING_PX = 300;
/** ดาวน์โหลดล่วงหน้าพร้อมกันไม่เกินเท่านี้ไฟล์ */
export const PRELOAD_PARALLEL = 2;
/** ต้องว่างต่อเนื่องเท่านี้ก่อนเริ่มไฟล์ถัดไป (ms) */
export const PRELOAD_QUIET_MS = 1000;
/** นอกเมือง: ประตูที่เปิดอยู่ใกล้ตัวเราไม่เกินเท่านี้ (พิกเซลโลก) ถึงโหลดแมพหลังประตูนั้น */
export const PRELOAD_GATE_PX = 900;
/** ของในจอรอไฟล์ต่อเนื่องนานเท่านี้ = หยุดไฟล์ที่โหลดล่วงหน้าอยู่ (ms) */
export const PRELOAD_URGENT_MS = 1500;

export interface PreloadDeps {
  /** แมพนี้มีของต้องโหลด/จอโหลดขึ้นอยู่ */
  busy(): boolean;
  /** ของที่อยู่ในจอของแมพนี้ยังรอไฟล์ (ไม่นับไฟล์ที่โหลดพลาด) */
  urgent?(): boolean;
  /** ไฟล์ของจอแรกที่แมพ to (มาจาก from) เรียงตามลำดับที่ต้องการ */
  plan(to: string, from: string): Promise<readonly string[]>;
  /** ดาวน์โหลด url ไปรอในแคช คืนไบต์ */
  warm(url: string, signal: AbortSignal): Promise<number>;
}

export interface PreloadStats {
  /** "จาก>ไป" ที่กำลังโหลดล่วงหน้า */
  route: string | null;
  planned: number;
  done: number;
  failed: number;
  /** ไบต์ที่อ่านได้ทั้งรอบเล่น */
  bytes: number;
  /** ไฟล์ที่หยุดกลางทางเพราะของในจอรอ */
  stopped: number;
  /** ไฟล์ที่กำลังดาวน์โหลดล่วงหน้า */
  current: string[];
  quiet: boolean;
}

export class MapPreloader {
  private route: string | undefined;
  private target: string | undefined;
  private plan: readonly string[] | undefined;
  private readonly done = new Set<string>();
  private readonly failed = new Set<string>();
  private readonly running = new Map<string, AbortController>();
  private quietSince: number | undefined;
  private urgentSince: number | undefined;
  private stopped = 0;
  private bytes = 0;

  constructor(
    private readonly deps: PreloadDeps,
    private readonly now: () => number = () => performance.now(),
  ) {}

  /**
   * เรียกทุกเฟรม · here = แมพที่ตัวเราอยู่ (ยังไม่อยู่แมพไหน = undefined) · target = แมพที่จะโหลดล่วงหน้า (ไม่มี = undefined)
   */
  tick(here: string | undefined, target: string | undefined): void {
    const route = here && target && here !== target ? `${here}>${target}` : undefined;
    if (route !== this.route) {
      // ถึงแมพเป้าพอดี: ไฟล์ที่ค้างอยู่จอแรกของแมพนี้ต้องใช้ ปล่อยโหลดต่อ
      const arrived = here !== undefined && here === this.target;
      if (!arrived) this.abortAll();
      this.route = route;
      this.target = target;
      this.plan = undefined;
      if (route && here && target) {
        this.deps.plan(target, here).then(
          (urls) => {
            if (this.route === route) this.plan = urls;
          },
          () => {
            if (this.route === route) this.plan = [];
          },
        );
      }
    }
    const t = this.now();
    if (this.deps.busy()) this.quietSince = undefined;
    else this.quietSince ??= t;
    if (this.route && this.deps.urgent?.()) this.urgentSince ??= t;
    else this.urgentSince = undefined;
    if (this.running.size && this.urgentSince !== undefined && t - this.urgentSince >= PRELOAD_URGENT_MS) {
      this.stopped += this.running.size;
      this.abortAll();
    }
    if (!this.route || !this.plan) return;
    if (this.quietSince === undefined || t - this.quietSince < PRELOAD_QUIET_MS) return;
    // ไฟล์เพิ่งจบ: ไฟล์ถัดไปเริ่มเฟรมถัดไปถ้ายังว่างอยู่ (ไม่ต้องรอใหม่อีกวินาที)
    for (const url of this.plan) {
      if (this.running.size >= PRELOAD_PARALLEL) break;
      if (this.done.has(url) || this.failed.has(url) || this.running.has(url)) continue;
      this.start(url);
    }
  }

  private start(url: string): void {
    const ac = new AbortController();
    this.running.set(url, ac);
    this.deps.warm(url, ac.signal).then(
      (n) => {
        this.done.add(url);
        this.bytes += n;
      },
      () => {
        if (!ac.signal.aborted) this.failed.add(url);
      },
    ).finally(() => {
      if (this.running.get(url) === ac) this.running.delete(url);
    });
  }

  private abortAll(): void {
    for (const ac of this.running.values()) ac.abort();
    this.running.clear();
  }

  stats(): PreloadStats {
    const plan = this.plan ?? [];
    return {
      route: this.route ?? null,
      planned: plan.length,
      done: plan.filter((u) => this.done.has(u)).length,
      failed: plan.filter((u) => this.failed.has(u)).length,
      bytes: this.bytes,
      stopped: this.stopped,
      current: [...this.running.keys()],
      quiet: this.quietSince !== undefined && this.now() - this.quietSince >= PRELOAD_QUIET_MS,
    };
  }

  /** หยุดทั้งหมด (ฉากปิด) */
  stop(): void {
    this.abortAll();
    this.route = undefined;
    this.plan = undefined;
  }
}

export interface PreloadGate {
  x: number;
  y: number;
  to: string | null;
}

/**
 * แมพที่ควรโหลดล่วงหน้า · นำทางข้ามแมพอยู่ = แมพหลังประตูถัดไปของเส้นทาง
 * ในเมือง = ทุ่ง (ผู้เล่นใหม่ออกจากเมืองไปทุ่งก่อนเสมอ) · แมพอื่น = ประตูที่กำลังเดินไป (ปลายทางคลิกเดินใกล้ประตู)
 * ไม่งั้นแมพหลังประตูที่เปิดอยู่ที่ใกล้ตัวเราที่สุดในระยะ PRELOAD_GATE_PX · ไม่ใกล้ประตูไหน = ไม่โหลดล่วงหน้า
 */
export function preloadTarget(
  mapId: string | undefined,
  me: { x: number; y: number } | undefined,
  opts: { journeyTo?: string; gates?: readonly PreloadGate[]; heading?: { x: number; y: number }; town?: string; field?: string },
): string | undefined {
  if (!mapId) return undefined;
  if (opts.journeyTo && opts.journeyTo !== mapId) return opts.journeyTo;
  const gates = (opts.gates ?? []).filter((g) => g.to && g.to !== mapId);
  if (mapId === (opts.town ?? "town-01")) {
    const field = opts.field ?? "meadow-01";
    if (gates.some((g) => g.to === field)) return field;
  }
  return (opts.heading && nearestGate(gates, opts.heading, PRELOAD_HEADING_PX)) || (me && nearestGate(gates, me, PRELOAD_GATE_PX)) || undefined;
}

function nearestGate(gates: readonly PreloadGate[], p: { x: number; y: number }, within: number): string | undefined {
  let best: string | undefined;
  let bestD = within;
  for (const g of gates) {
    const d = Math.hypot(g.x - p.x, g.y - p.y);
    if (d <= bestD) {
      bestD = d;
      best = g.to ?? undefined;
    }
  }
  return best;
}

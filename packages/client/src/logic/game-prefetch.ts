// (G18.67 · แชมป์ ทีม G 24 ธ.ค. 2026) หน้าเลือกตัวละครโหลดสคริปต์ของหน้าเกมล่วงหน้าแบบลำดับต่ำ ระหว่างผู้เล่นเลือกหรือสร้างตัวละคร
// - เริ่มเมื่อภาพของหน้าเองโหลดครบและเงียบ PREFETCH_QUIET_MS · หน้ากลับมาโหลดภาพ (เปิดหน้าสร้างตัวละคร) = หยุดไฟล์ที่ค้าง แล้วต่อเมื่อเงียบอีก
// - ทีละไฟล์ fetch priority "low" เก็บในแคชของเบราว์เซอร์ (ไฟล์ /assets/ มีรหัสในชื่อ เก็บแคชได้นาน) หน้าเกมใช้จากแคชไม่ต้องโหลดใหม่
// - (G9.88 วัดเปิด/ปิด · แชมป์ ทีม G 25 ธ.ค.) ?prefetch=game = โหลดเฉพาะไฟล์ของหน้าเกม ไม่โหลดไฟล์ของเมือง (เทียบกับเปิดครบอย่างยุติธรรม)
// - Save-Data หรือ ?prefetch=0 = ไม่โหลดล่วงหน้า · ไฟล์ใดโหลดไม่ได้ (เน็ตหลุด ไฟล์ของรุ่นเก่าหายหลังอัปเดต) = ข้าม หน้าเกมโหลดเองตามปกติ

/** ส่วนของ chunk จาก build ที่ใช้หาไฟล์ของหน้าเกม (รับ OutputChunk ของ Vite/Rolldown ได้) */
export interface ChunkInfo {
  fileName: string;
  isEntry?: boolean;
  facadeModuleId?: string | null;
  imports: readonly string[];
  dynamicImports: readonly string[];
  css?: readonly string[];
}

/**
 * build: ไฟล์ที่หน้าเกม (index.html) ต้องใช้ก่อนเข้าแมพ = สคริปต์ของหน้า + game-start และทุกไฟล์ที่ดึงตรง + CSS ของไฟล์เหล่านั้น
 * ไม่รวมไฟล์ที่ game-start โหลดเมื่อใช้ (dynamic) · เรียงไฟล์ใหญ่ที่ต้องใช้ก่อน (game-start) ขึ้นก่อน
 */
export function gameFileList(chunks: readonly ChunkInfo[], page = "/index.html", game = "/src/game-start.ts"): string[] {
  const norm = (id: string | null | undefined) => (id ?? "").replace(/\\/g, "/");
  const byFile = new Map(chunks.map((c) => [c.fileName, c]));
  const entry = chunks.find((c) => c.isEntry && norm(c.facadeModuleId).endsWith(page));
  const start = entry?.dynamicImports.map((f) => byFile.get(f)).find((c) => c && norm(c.facadeModuleId).endsWith(game));
  if (!entry || !start) return [];
  const out: string[] = [];
  const add = (c: ChunkInfo | undefined) => {
    if (!c || out.includes(c.fileName)) return;
    out.push(c.fileName);
    for (const f of c.imports) add(byFile.get(f));
  };
  add(start);
  add(entry);
  const css = out.flatMap((f) => byFile.get(f)?.css ?? []);
  return [...out, ...css.filter((f, i) => css.indexOf(f) === i)].map((f) => "/" + f);
}

export const PREFETCH_META = "upclass-game-files";
/** (G18.67 ต่อ) ไฟล์ของการเข้าเมืองครั้งแรก (vite.config.ts townEntryList) */
export const TOWN_META = "upclass-town-files";
/** หน้าต้องเงียบ (ไม่มีภาพของหน้ากำลังโหลด) นานเท่านี้ก่อนเริ่ม และก่อนต่อหลังหยุด */
export const PREFETCH_QUIET_MS = 1500;
export const PREFETCH_POLL_MS = 250;
/**
 * (G18.67 ต่อ · แชมป์ ทีม G 25 ธ.ค. 2026 · หัวหน้าสั่ง) ไฟล์ของเมืองโหลดพร้อมกันได้เท่านี้ (ไฟล์ของหน้าเกมทีละไฟล์เหมือนเดิม)
 * ไฟล์ภาพเมือง ~180 ไฟล์ เฉลี่ย ~200 kB: ไฟล์เดียวต่อครั้ง = เน็ตว่างระหว่างไฟล์เท่ากับเวลาไปกลับของเน็ตทุกไฟล์ · 3 = ไม่ว่าง และยังเหลือช่องให้หน้า
 */
export const TOWN_SLOTS = 3;
/**
 * (G9.97 · แชมป์ ทีม G 25 ธ.ค. 2026 · หัวหน้าสั่ง) สคริปต์ของหน้าเกมโหลดพร้อมกันได้เท่านี้ · เดิม 1: เน็ต 60–80 ms ว่างเกือบตลอดระหว่างไฟล์เล็ก
 * ช่องเท่าไฟล์ของเมือง: สคริปต์ไฟล์สุดท้ายกำลังโหลด = ช่องที่เหลือเป็นไฟล์ของเมือง (ไม่รอให้สคริปต์เสร็จทุกไฟล์)
 */
export const GAME_SLOTS = 3;
/**
 * (G9.97 · วัด 25 ธ.ค. 5 Mbit) ไฟล์แรกของรายการเกม (game-start ไฟล์ใหญ่ที่สุด 2.8 MB: gameFileList เรียงไว้แรก) โหลดคนเดียวเต็มเน็ต
 * แบ่ง 3 ทางแล้วไม่เสร็จในเวลาที่ผู้เล่นอยู่หน้าเข้าสู่ระบบ (~6 วินาที) ถูกตัดตอนกดส่ง แล้วหน้าเกมโหลดใหม่ทั้งไฟล์
 * (ลองให้โหลดต่อหลังออกจากหน้าแบบ keepalive แล้ว: แย่งเน็ตกับภาพของหน้าถัดไป เข้าเมืองช้าลง จึงไม่ใช้)
 */
export const GAME_FIRST_SLOTS = 1;

export interface PrefetchHost {
  files: readonly string[];
  /** Save-Data (navigator.connection.saveData) หรือ ?prefetch=0 */
  off: boolean;
  /** หน้ากำลังโหลดภาพของตัวเอง */
  busy(): boolean;
  fetch(url: string, signal: AbortSignal): Promise<{ ok: boolean; body: ReadableStream<Uint8Array> | null }>;
  wait(ms: number): Promise<void>;
}

export interface PrefetchResult {
  done: string[];
  skipped: string[];
  /** ครั้งที่หยุดไฟล์กลางทางเพราะหน้ากลับมาโหลดภาพ */
  paused: number;
}

/**
 * (G18.67 ต่อ) คิวดาวน์โหลดล่วงหน้า (ไบต์เข้าแคชของเบราว์เซอร์ ไม่ถอดรหัส ไม่รันสคริปต์)
 * - รอหน้าเงียบ PREFETCH_QUIET_MS ก่อนเริ่ม และหลังหยุดทุกครั้ง · ระหว่างนั้นไฟล์ต่อกันทันที (เดิมรอเงียบใหม่ทุกไฟล์ = เน็ตว่าง 1.5 วินาทีต่อไฟล์)
 * - แต่ละไฟล์มีช่องของมัน (slots): ไฟล์ของหน้าเกม 1 · ไฟล์ของเมือง TOWN_SLOTS · ไฟล์แรกในคิวเริ่มได้เมื่อไฟล์ที่กำลังโหลดน้อยกว่าช่องของมัน
 *   และน้อยกว่าช่องของทุกไฟล์ที่กำลังโหลด (ไฟล์ของหน้าเกมโหลดอยู่ = ไฟล์ของเมืองยังไม่เริ่ม)
 * - หน้ากลับมาโหลดภาพ = หยุดทุกไฟล์ที่กำลังโหลด คืนหัวคิวตามลำดับเดิม · stop() = หยุดทั้งหมด ไม่เริ่มอะไรอีก (ผู้เล่นออกจากหน้า)
 * - add() ไฟล์ที่เคยใส่แล้วไม่ใส่ซ้ำ · คิวหมดแล้ว add() ใหม่ = เริ่มอีกรอบ
 */
export class PrefetchQueue {
  readonly result: PrefetchResult = { done: [], skipped: [], paused: 0 };
  private readonly queue: { url: string; slots: number }[] = [];
  private readonly flying = new Map<string, { ctrl: AbortController; slots: number; order: number; stopped: boolean }>();
  private readonly seen = new Set<string>();
  private order = 0;
  private running: Promise<PrefetchResult> = Promise.resolve(this.result);
  private looping = false;
  private stopped = false;
  private holding = true;
  private wake: (() => void) | undefined;

  constructor(private readonly host: Omit<PrefetchHost, "files">) {}

  /** ใส่ไฟล์ท้ายคิว · คืน promise ที่จบเมื่อคิวหมด (หรือหยุด) */
  add(files: readonly string[], slots = 1): Promise<PrefetchResult> {
    if (this.host.off || this.stopped) return this.running;
    for (const url of files) {
      if (this.seen.has(url)) continue;
      this.seen.add(url);
      this.queue.push({ url, slots: Math.max(1, slots) });
    }
    if (this.looping) this.fill();
    else {
      // คิวหมดไปแล้ว (หรือยังไม่เริ่ม): รอหน้าเงียบก่อนเริ่มรอบใหม่
      this.looping = true;
      this.holding = true;
      this.running = this.loop();
    }
    return this.running;
  }

  /** ผู้เล่นออกจากหน้า: หยุดไฟล์ที่กำลังโหลด ล้างคิว */
  stop(): void {
    if (this.stopped) return;
    this.stopped = true;
    this.queue.length = 0;
    for (const f of this.flying.values()) {
      f.stopped = true;
      f.ctrl.abort();
    }
    this.flying.clear();
    this.wake?.();
  }

  /** ไฟล์ที่ยังไม่ได้เริ่ม (ไว้ตรวจ) */
  get waiting(): readonly string[] {
    return this.queue.map((q) => q.url);
  }

  private async loop(): Promise<PrefetchResult> {
    try {
      await this.drain();
    } finally {
      this.looping = false;
    }
    return this.result;
  }

  private async drain(): Promise<void> {
    while (!this.stopped && (this.queue.length > 0 || this.flying.size > 0)) {
      if (this.holding) {
        // ภาพของหน้าเองก่อน: รอจนเงียบ
        for (let quiet = 0; quiet < PREFETCH_QUIET_MS && !this.stopped; ) {
          await this.host.wait(PREFETCH_POLL_MS);
          quiet = this.host.busy() ? 0 : quiet + PREFETCH_POLL_MS;
        }
        this.holding = false;
        this.fill();
        continue;
      }
      await Promise.race([this.host.wait(PREFETCH_POLL_MS), new Promise<void>((resolve) => (this.wake = resolve))]);
      this.wake = undefined;
      if (this.stopped) break;
      if (this.host.busy()) this.pause();
      else this.fill();
    }
  }

  /** หน้ากลับมาโหลดภาพ: ไฟล์ที่กำลังโหลดหยุด คืนหัวคิวตามลำดับเดิม แล้วรอเงียบใหม่ */
  private pause(): void {
    this.holding = true;
    if (this.flying.size === 0) return;
    const back = [...this.flying.entries()].sort((a, b) => a[1].order - b[1].order);
    this.flying.clear();
    for (const [, f] of back) {
      f.stopped = true;
      f.ctrl.abort();
    }
    this.queue.unshift(...back.map(([url, f]) => ({ url, slots: f.slots })));
    this.result.paused++;
  }

  /** เริ่มหัวคิวตามช่องที่ว่าง · หน้ากำลังโหลดภาพ = ไม่เริ่ม (รอบถัดไปของ drain หยุดไฟล์ที่ค้าง) */
  private fill(): void {
    if (this.stopped || this.holding || this.queue.length === 0 || this.host.busy()) return;
    // ช่องของไฟล์หัวคิว และไม่เกินช่องของไฟล์ที่กำลังโหลด: ไฟล์ของหน้าเกม (1 ช่อง) ยังโหลดอยู่ = ไฟล์ของเมืองรอ (ลำดับเคร่ง)
    const limit = (slots: number): number => Math.min(slots, ...[...this.flying.values()].map((f) => f.slots));
    while (this.queue.length > 0 && this.flying.size < limit(this.queue[0]!.slots)) {
      const next = this.queue.shift()!;
      this.start(next.url, next.slots);
    }
  }

  private start(url: string, slots: number): void {
    const ctrl = new AbortController();
    const flight = { ctrl, slots, order: this.order++, stopped: false };
    this.flying.set(url, flight);
    void (async () => {
      let ok = false;
      try {
        const res = await this.host.fetch(url, ctrl.signal);
        if (!res.ok || !res.body) throw new Error("not ok");
        const reader = res.body.getReader();
        while (!(await reader.read()).done);
        ok = true;
      } catch {
        ok = false;
      }
      if (flight.stopped) return; // หยุดเอง (หน้ากลับมาโหลดภาพ / ออกจากหน้า): ไม่ใช่โหลดพลาด
      this.flying.delete(url);
      if (ok) this.result.done.push(url);
      else this.result.skipped.push(url);
      this.fill();
      this.wake?.();
    })();
  }
}

export async function prefetchGame(host: PrefetchHost): Promise<PrefetchResult> {
  return new PrefetchQueue(host).add(host.files, 1);
}

/** รายชื่อไฟล์ใน <meta name> ที่ build ใส่ (ตอนพัฒนาไม่มี = ว่าง) */
function metaFiles(name: string): string[] {
  return document.querySelector<HTMLMetaElement>(`meta[name="${name}"]`)?.content.split(/\s+/).filter(Boolean) ?? [];
}

let page: PrefetchQueue | undefined;
let townWanted = false;
/** (G9.88 วัดเปิด/ปิด) ?prefetch=game: ไฟล์ของหน้าเกมเท่านั้น ไม่มีไฟล์ของเมือง */
const gameOnly = () => new URLSearchParams(location.search).get("prefetch") === "game";

/**
 * หน้าเลือกตัวละคร: รายชื่อไฟล์มาจาก <meta name="upclass-game-files"> ที่ build ใส่ (ตอนพัฒนาไม่มี = ไม่โหลด)
 * (G9.97) หน้าเข้าสู่ระบบก็เรียก: ผู้เล่นใหม่พิมพ์ชื่อบัญชีและรหัสผ่านอยู่ เน็ตว่าง · ไฟล์เป็นไฟล์สาธารณะ ไม่ขึ้นกับบัญชี
 * ไฟล์ที่โหลดเสร็จอยู่ในแคช หน้าถัดไป (หน้าเลือกตัวละคร) เริ่มคิวใหม่ ไฟล์ที่มีแล้วตอบจากแคชทันที
 */
export function startGamePrefetch(busy: () => boolean): Promise<PrefetchResult> {
  const files = metaFiles(PREFETCH_META);
  const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;
  const off = saveData || new URLSearchParams(location.search).get("prefetch") === "0";
  page?.stop();
  const q = new PrefetchQueue({
    off,
    busy,
    fetch: (url, signal) => fetch(url, { signal, credentials: "same-origin", priority: "low" } as RequestInit),
    wait: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  });
  page = q;
  // (G18.67 ต่อ) ออกจากหน้า (ปิด ย้อนกลับ ไปหน้าอื่น): หยุดทุกไฟล์
  addEventListener("pagehide", () => q.stop(), { once: true });
  const run = q.add(files.slice(0, 1), GAME_FIRST_SLOTS).catch(() => ({ done: [], skipped: [...files], paused: 0 }));
  q.add(files.slice(1), GAME_SLOTS);
  if (townWanted && !gameOnly()) q.add(metaFiles(TOWN_META), TOWN_SLOTS);
  return run;
}

/**
 * (G18.67 ต่อ · หัวหน้าสั่ง 25 ธ.ค. 2026) แมพถัดไปคือเมือง (บัญชียังไม่มีตัวละคร หรือเปิดหน้าตั้งชื่อ = ตัวละครใหม่เริ่มที่เมือง):
 * ต่อคิวด้วยไฟล์ของการเข้าเมืองครั้งแรก หลังไฟล์ของหน้าเกม · เรียกซ้ำได้ (ใส่ครั้งเดียว) · ยังไม่เริ่มคิว = ใส่ตอนเริ่ม
 */
export function prefetchTown(): void {
  townWanted = true;
  if (gameOnly()) return;
  void page?.add(metaFiles(TOWN_META), TOWN_SLOTS).catch(() => undefined);
}

/** (G18.67 ต่อ) ผู้เล่นออกจากหน้า (เข้าเกม): หยุดทุกไฟล์ที่กำลังโหลด ไม่แย่งเน็ตกับหน้าเกม */
export function stopGamePrefetch(): void {
  page?.stop();
}

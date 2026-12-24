// (G18.67 · แชมป์ ทีม G 24 ธ.ค. 2026) หน้าเลือกตัวละครโหลดสคริปต์ของหน้าเกมล่วงหน้าแบบลำดับต่ำ ระหว่างผู้เล่นเลือกหรือสร้างตัวละคร
// - เริ่มเมื่อภาพของหน้าเองโหลดครบและเงียบ PREFETCH_QUIET_MS · หน้ากลับมาโหลดภาพ (เปิดหน้าสร้างตัวละคร) = หยุดไฟล์ที่ค้าง แล้วต่อเมื่อเงียบอีก
// - ทีละไฟล์ fetch priority "low" เก็บในแคชของเบราว์เซอร์ (ไฟล์ /assets/ มีรหัสในชื่อ เก็บแคชได้นาน) หน้าเกมใช้จากแคชไม่ต้องโหลดใหม่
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
/** หน้าต้องเงียบ (ไม่มีภาพของหน้ากำลังโหลด) นานเท่านี้ก่อนเริ่มหรือต่อไฟล์ */
export const PREFETCH_QUIET_MS = 1500;
export const PREFETCH_POLL_MS = 250;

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

export async function prefetchGame(host: PrefetchHost): Promise<PrefetchResult> {
  const result: PrefetchResult = { done: [], skipped: [], paused: 0 };
  if (host.off) return result;
  const queue = [...host.files];
  while (queue.length) {
    for (let quiet = 0; quiet < PREFETCH_QUIET_MS; ) {
      await host.wait(PREFETCH_POLL_MS);
      quiet = host.busy() ? 0 : quiet + PREFETCH_POLL_MS;
    }
    const url = queue[0]!;
    const ctrl = new AbortController();
    let finished = false, interrupted = false;
    const watch = (async () => {
      while (!finished) {
        await host.wait(PREFETCH_POLL_MS);
        if (!finished && host.busy()) {
          interrupted = true;
          ctrl.abort();
          return;
        }
      }
    })();
    try {
      const res = await host.fetch(url, ctrl.signal);
      if (!res.ok || !res.body) throw new Error("not ok");
      const reader = res.body.getReader();
      while (!(await reader.read()).done);
      result.done.push(url);
      queue.shift();
    } catch {
      if (interrupted) result.paused++;
      else {
        result.skipped.push(url);
        queue.shift();
      }
    } finally {
      finished = true;
      await watch;
    }
  }
  return result;
}

/** หน้าเลือกตัวละคร: รายชื่อไฟล์มาจาก <meta name="upclass-game-files"> ที่ build ใส่ (ตอนพัฒนาไม่มี = ไม่โหลดล่วงหน้า) */
export function startGamePrefetch(busy: () => boolean): Promise<PrefetchResult> {
  const files = document.querySelector<HTMLMetaElement>(`meta[name="${PREFETCH_META}"]`)?.content.split(/\s+/).filter(Boolean) ?? [];
  const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;
  const off = saveData || new URLSearchParams(location.search).get("prefetch") === "0";
  return prefetchGame({
    files,
    off,
    busy,
    fetch: (url, signal) => fetch(url, { signal, credentials: "same-origin", priority: "low" } as RequestInit),
    wait: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  }).catch(() => ({ done: [], skipped: [...files], paused: 0 }));
}

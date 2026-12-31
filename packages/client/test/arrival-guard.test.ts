// (G18.57 · แชมป์ ทีม G 22 ธ.ค. 2026) รีโหลดแล้วค้างที่ "กำลังตรวจสอบตัวละคร":
// จอแรกเป็น HTML คงที่ ปุ่มลองใหม่ของเกมตั้งตอนฉากเกมเริ่มเท่านั้น สคริปต์โหลดไม่ครบหรือ boot() พัง = จอค้างเงียบ
// แก้: ตัวเฝ้าใน index.html (30 วินาที) · main.ts จับ error แล้วขึ้นปุ่มทันที · ฉากเกมรับจอต่อจากตัวเฝ้า
import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ARRIVAL_CHECKING, ARRIVAL_LOADING, type ArrivalLoader, failArrival, followLoader, startArrival } from "../src/ui/loading.ts";
import {
  ARRIVAL_CAP_MS, ARRIVAL_MAX_MS, ARRIVAL_READY_MS, ARRIVAL_RETRY_STALL_MS, ARRIVAL_STALL_MS, ARRIVAL_TOWN_MAX_MS, arrivalOpen, arrivalRetryDue, arrivalShare, loadFraction, loadingTitle,
} from "../src/logic/loading.ts";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const mainSrc = readFileSync(new URL("../src/main.ts", import.meta.url), "utf8");

/** ส่วนของ DOM ที่จอแรกใช้ (ไม่มี DOM จริงใน node) */
class El {
  hidden = false;
  textContent = "";
  dataset: Record<string, string> = {};
  onclick: (() => void) | null = null;
  isConnected = true;
  readonly classes = new Set<string>();
  readonly kids = new Map<string, El>();
  readonly classList = {
    add: (...c: string[]) => c.forEach((x) => this.classes.add(x)),
    remove: (...c: string[]) => c.forEach((x) => this.classes.delete(x)),
  };
  readonly style = { setProperty() {} };
  querySelector(sel: string) {
    return this.kids.get(sel) ?? null;
  }
  setAttribute() {}
  remove() {
    this.isConnected = false;
  }
}

function arrivalPage() {
  const root = new El();
  root.classes.add("checking-name");
  const h1 = new El();
  h1.textContent = ARRIVAL_LOADING;
  const button = new El();
  button.hidden = true;
  for (const [sel, el] of [["h1", h1], ["button", button], [".arrival-readout span", new El()], ["strong", new El()], [".arrival-track", new El()]] as const) root.kids.set(sel, el);
  const doc = {
    getElementById: (id: string) => (id === "arrival" && root.isConnected ? root : null),
    querySelector: (sel: string) => (sel === "#arrival" && root.isConnected ? root : null),
  };
  const timers: { fn: () => void; ms: number }[] = [];
  const intervals: { fn: () => void; ms: number; cleared?: boolean }[] = [];
  const observers = new Set<(url?: string) => void>();
  const reloads: number[] = [];
  const location = { reload: () => void reloads.push(1) };
  return { root, h1, button, doc, timers, intervals, observers, reloads, location };
}

/** สคริปต์ตัวเฝ้าใน index.html (สคริปต์ธรรมดาในหน้า ไม่ใช่ module) */
function guardScript(): string {
  const found = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1] ?? "").filter((s) => s.includes("G18.57"));
  assert.equal(found.length, 1, "index.html มีตัวเฝ้า G18.57 หนึ่งชุด");
  return found[0]!;
}

/**
 * ตัวเฝ้าใน index.html ด้วยนาฬิกาปลอม · tick(ms) เดินทีละวินาทีถึงเวลานั้น · fileDone() = ไฟล์ของหน้าโหลดเสร็จ (Resource Timing)
 * observer: false = เบราว์เซอร์ไม่มี PerformanceObserver
 */
function runGuard(page: ReturnType<typeof arrivalPage>, opts: { observer?: boolean } = {}) {
  let clock = 0;
  const watchers: { fn: () => void; cleared?: boolean }[] = [];
  const files = new Set<() => void>();
  class Observer {
    constructor(cb: () => void) {
      files.add(cb);
    }
    observe() {}
  }
  new Function("document", "location", "setInterval", "clearInterval", "performance", "PerformanceObserver", guardScript())(
    page.doc,
    page.location,
    (fn: () => void) => watchers.push({ fn }),
    (id: number) => void (watchers[id - 1] && (watchers[id - 1]!.cleared = true)),
    { now: () => clock },
    opts.observer === false ? undefined : Observer,
  );
  return {
    tick(toMs: number) {
      while (clock < toMs) {
        clock += 1000;
        for (const w of watchers) if (!w.cleared) w.fn();
      }
    },
    fileDone() {
      for (const cb of files) cb();
    },
    get running() {
      return watchers.some((w) => !w.cleared);
    },
  };
}

const saved = { document: (globalThis as Record<string, unknown>).document, window: (globalThis as Record<string, unknown>).window, location: (globalThis as Record<string, unknown>).location };
const savedObserver = Object.getOwnPropertyDescriptor(globalThis, "PerformanceObserver");
afterEach(() => {
  Object.assign(globalThis, saved);
  if (savedObserver) Object.defineProperty(globalThis, "PerformanceObserver", savedObserver);
});

/** ให้ startArrival / failArrival ใช้หน้าจำลองแทน DOM จริง */
function useGlobals(page: ReturnType<typeof arrivalPage>) {
  const win = {
    matchMedia: () => ({ matches: true }),
    addEventListener() {},
    removeEventListener() {},
    setTimeout: (fn: () => void, ms: number) => page.timers.push({ fn, ms }),
    setInterval: (fn: () => void, ms: number) => page.intervals.push({ fn, ms }),
    clearInterval: (id: number) => void (page.intervals[id - 1] && (page.intervals[id - 1]!.cleared = true)),
  };
  Object.assign(globalThis, { document: page.doc, window: win, location: page.location });
  // ไฟล์ของหน้าโหลดเสร็จ (Resource Timing): เทสต์เรียก page.observers เอง
  class FakeObserver {
    private readonly notify: (url?: string) => void;
    constructor(cb: (list: { getEntries: () => { name: string }[] }) => void) {
      this.notify = (url = "/art/game-file.webp") => cb({ getEntries: () => [{ name: url }] });
      page.observers.add(this.notify);
    }
    observe() {}
    disconnect() {
      page.observers.delete(this.notify);
    }
  }
  Object.defineProperty(globalThis, "PerformanceObserver", { value: FakeObserver, configurable: true, writable: true });
}

test("G18.57 the page guard runs before the game scripts, as a plain script", () => {
  const guard = html.indexOf("G18.57");
  const main = html.indexOf('src="/src/main.ts"');
  assert.ok(guard > 0 && main > guard, "ตัวเฝ้าอยู่ก่อน main.ts จึงทำงานแม้สคริปต์เกมยังโหลดไม่เสร็จ");
  assert.ok(guard > html.indexOf('id="arrival"'), "ตัวเฝ้าอยู่หลังจอแรก");
  assert.doesNotMatch(html.slice(html.lastIndexOf("<script", guard), guard), /type="module"/);
});

test("G18.57 game never takes over and nothing arrives: after 30 s the first screen says so and offers retry", () => {
  const page = arrivalPage();
  const guard = runGuard(page);
  guard.tick(29_000);
  assert.equal(page.button.hidden, true, "ก่อนครบเวลาไม่มีปุ่ม");
  guard.tick(30_000);
  assert.equal(page.h1.textContent, "โหลดเกมนานกว่าปกติ");
  assert.equal(page.button.hidden, false);
  assert.equal(page.root.dataset.boot, "slow");
  page.button.onclick?.();
  assert.equal(page.reloads.length, 1, "ลองใหม่ = โหลดหน้าอีกครั้ง");
});

test("G18.57 the guard leaves the screen alone once the game took it or it is gone", () => {
  const took = arrivalPage();
  const tookGuard = runGuard(took);
  took.root.dataset.boot = "game";
  tookGuard.tick(40_000);
  assert.equal(took.h1.textContent, ARRIVAL_LOADING);
  assert.equal(took.button.hidden, true);
  assert.equal(tookGuard.running, false, "เลิกเฝ้า");

  const failed = arrivalPage();
  const failedGuard = runGuard(failed);
  failed.root.dataset.boot = "failed";
  failed.h1.textContent = "เข้าเกมไม่สำเร็จ";
  failedGuard.tick(40_000);
  assert.equal(failed.h1.textContent, "เข้าเกมไม่สำเร็จ", "ไม่ทับข้อความที่บอกสาเหตุแล้ว");

  const gone = arrivalPage();
  const goneGuard = runGuard(gone);
  gone.root.remove();
  assert.doesNotThrow(() => goneGuard.tick(40_000));
  assert.equal(goneGuard.running, false);
});

test("G18.57 the field scene takes the screen over and hides a retry the guard already showed", () => {
  const page = arrivalPage();
  const guard = runGuard(page);
  guard.tick(30_000); // โหลดช้าเกิน 30 วินาที แล้วเกมมาทีหลัง
  assert.equal(page.button.hidden, false);
  useGlobals(page);
  const arrival = startArrival();
  assert.ok(arrival);
  assert.equal(page.root.dataset.boot, "game");
  assert.equal(page.button.hidden, true);
  assert.equal(page.h1.textContent, ARRIVAL_LOADING, "ยังไม่ต่อห้อง = กำลังโหลดเกม");
  // (G18.60) ฉากเกมเฝ้าความคืบหน้าเอง (ตรวจทุกครึ่งวินาที) แทนจับเวลาตายตัว 30 วินาที
  assert.equal(page.intervals.length, 1);
  guard.tick(31_000);
  assert.equal(guard.running, false, "ตัวเฝ้าของหน้าเลิกเมื่อฉากเกมรับจอ");
  assert.equal(page.button.hidden, true);
});

test("G18.57 a fresh load: the scene marks the screen so the guard never fires over the game", () => {
  const page = arrivalPage();
  const guard = runGuard(page);
  useGlobals(page);
  startArrival();
  guard.tick(60_000);
  assert.equal(page.h1.textContent, ARRIVAL_LOADING);
  assert.equal(page.button.hidden, true);
});

// (G18.61 แชมป์ ทีม G) ตัวเฝ้าของหน้าดูไฟล์ที่โหลดเสร็จจริง แทน 30 วินาทีตายตัว
// เน็ตช้า: ตัวเกม (~3.3 MB ไม่บีบอัด) โหลดหลังสคริปต์แรก ระหว่างนั้นไฟล์ทยอยเสร็จ (ชิ้นส่วนตัวเกม ตรวจบัญชี /beta) ไม่ต้องขึ้นปุ่ม

test("G18.61 page guard: files keep finishing past 30 s = no retry; 15 s of silence shows it; the next file hides it", () => {
  const page = arrivalPage();
  const guard = runGuard(page);
  for (let t = 5_000; t <= 60_000; t += 5_000) {
    guard.tick(t);
    guard.fileDone();
  }
  assert.equal(page.button.hidden, true, "เดิมขึ้นปุ่มที่ 30 วินาทีทั้งที่ไฟล์ยังเข้ามา");
  guard.tick(74_000);
  assert.equal(page.button.hidden, true);
  guard.tick(75_000);
  assert.equal(page.button.hidden, false);
  assert.equal(page.h1.textContent, "โหลดเกมนานกว่าปกติ");
  guard.fileDone();
  guard.tick(76_000);
  assert.equal(page.button.hidden, true);
  assert.equal(page.h1.textContent, ARRIVAL_LOADING, "คืนหัวข้อเดิม");
  assert.equal(page.root.dataset.boot, undefined);
  assert.equal(guard.running, true, "ยังเฝ้าต่อจนฉากเกมรับจอ");
});

test("G18.61 page guard: a browser without PerformanceObserver keeps the fixed 30 s", () => {
  const page = arrivalPage();
  const guard = runGuard(page, { observer: false });
  guard.tick(29_000);
  assert.equal(page.button.hidden, true);
  guard.tick(30_000);
  assert.equal(page.button.hidden, false);
});

test("G18.57 boot failure shows a clear title and retry at once", () => {
  const page = arrivalPage();
  useGlobals(page);
  assert.equal(failArrival(), true);
  assert.equal(page.h1.textContent, "เข้าเกมไม่สำเร็จ");
  assert.equal(page.button.hidden, false);
  assert.equal(page.root.dataset.boot, "failed");
  page.button.onclick?.();
  assert.equal(page.reloads.length, 1);
  // จอแรกหายไปแล้ว (เกมเล่นอยู่) = ไม่มีอะไรให้บอก
  page.root.remove();
  assert.equal(failArrival(), false);
});

test("G18.57 main.ts catches a failed boot instead of dropping the promise", () => {
  assert.doesNotMatch(mainSrc, /void boot\(\)/);
  assert.match(mainSrc, /boot\(\)\.catch\([\s\S]{0,200}failArrival\(\)/);
});

// ---- จอโหลดแผนที่ (หลังตรวจชื่อ): ภาพในจอไม่ครบ ต้องไม่ค้างตลอดไป ----
// วัดจากไฟล์ build จริง: ไฟล์พื้นใต้จุดเกิดหาย 1 ไฟล์ = ค้าง 97% ตลอดไป ลองใหม่ก็ค้างซ้ำ

test("G18.57 arrivalOpen: full, stalled near the end, or capped; slow progress keeps waiting", () => {
  assert.equal(arrivalOpen(1, 300, 0), "full");
  // เครื่องช้า (CPU 6 เท่า เน็ต 1.6 Mbps) ครบใน 6.4 วินาที โดยค่าไม่ขึ้นนานสุด 4.7 วินาที ตอนยัง 0: ต้องรอ ไม่เปิดก่อน
  assert.equal(arrivalOpen(0, 6400, 4700), undefined);
  assert.equal(arrivalOpen(0.6, 9000, ARRIVAL_STALL_MS + 1000), undefined, "ยังห่างจากครบ ไม่นับว่าค้าง");
  assert.equal(arrivalOpen(0.95, 3000, ARRIVAL_STALL_MS - 1), undefined);
  assert.equal(arrivalOpen(0.95, 3000, ARRIVAL_STALL_MS), "stalled");
  assert.equal(arrivalOpen(0.1, ARRIVAL_CAP_MS - 1, 0), undefined);
  assert.equal(arrivalOpen(0.1, ARRIVAL_CAP_MS, ARRIVAL_STALL_MS), "capped");
  // (G9.80 ต่อ) เกิน 20 วินาทีแล้วยังคืบหน้า = รอต่อ ไม่เกิน 60 วินาที
  assert.equal(arrivalOpen(0.1, ARRIVAL_CAP_MS, ARRIVAL_STALL_MS - 1), undefined);
  assert.equal(arrivalOpen(0.1, ARRIVAL_MAX_MS - 1, 0), undefined);
  assert.equal(arrivalOpen(0.1, ARRIVAL_MAX_MS, 0), "capped");
  assert.ok(ARRIVAL_CAP_MS >= 3 * 6400, "เพดานต้องเผื่อเครื่องช้าที่วัดได้หลายเท่า");
});

/** ขับจอโหลดจริงด้วยนาฬิกาปลอม: ตรวจชื่อเสร็จ แล้วส่งภาพในจอทีละเฟรม คืนเวลาที่จอเริ่มปิด */
function runArrival(coverageAt: (ms: number) => number, untilMs = 40_000) {
  const page = arrivalPage();
  useGlobals(page);
  const perf = globalThis.performance as { now: () => number };
  const realNow = perf.now;
  const warns: string[] = [];
  const realWarn = console.warn;
  let clock = 1000;
  perf.now = () => clock;
  console.warn = (...m: unknown[]) => void warns.push(m.join(" "));
  try {
    const arrival = startArrival()!;
    assert.equal(arrival.waitForName("connected", "ready", false), false, "ตรวจชื่อเสร็จ เริ่มโหลดแผนที่");
    const label = page.root.querySelector(".arrival-readout span")!;
    for (let ms = 0; ms <= untilMs; ms += 50) {
      clock = 1000 + ms;
      arrival.tick("connected", "หมู่บ้านนักผจญภัย", coverageAt(ms));
      if (label.textContent === "พร้อมแล้ว") return { openAt: ms, warns };
    }
    return { openAt: undefined, warns };
  } finally {
    perf.now = realNow;
    console.warn = realWarn;
  }
}

test("G18.57 loading screen: a full camera opens right away, without a warning", () => {
  const r = runArrival((ms) => (ms < 1500 ? ms / 1500 : 1));
  assert.ok(r.openAt !== undefined && r.openAt >= 1500 && r.openAt < 1800, String(r.openAt));
  assert.deepEqual(r.warns, []);
});

test("G18.57 loading screen: one missing tile (stuck at 95%) opens about 5 s after it stops, not never", () => {
  const r = runArrival((ms) => Math.min(0.95, ms / 1000));
  assert.ok(r.openAt !== undefined, "เดิมค้างตลอดไป");
  assert.ok(r.openAt >= 950 + ARRIVAL_STALL_MS && r.openAt < 950 + ARRIVAL_STALL_MS + 500, String(r.openAt));
  assert.match(r.warns.join(), /stalled/);
});

test("G18.57 loading screen: a bare world (map art never loads) opens at the 20 s cap", () => {
  const r = runArrival(() => 0.1);
  assert.ok(r.openAt !== undefined && r.openAt >= ARRIVAL_CAP_MS && r.openAt < ARRIVAL_CAP_MS + 500, String(r.openAt));
  assert.match(r.warns.join(), /capped/);
});

test("G18.57 loading screen: a slow device that keeps loading is not cut short", () => {
  // ขึ้นทีละขั้นทุก 2 วินาที ครบที่ 12 วินาที (ช้ากว่าเครื่องช้าที่วัดได้เกือบ 2 เท่า)
  const r = runArrival((ms) => Math.min(1, Math.floor(ms / 2000) / 6));
  assert.ok(r.openAt !== undefined && r.openAt >= 12_000 && r.openAt < 12_500, String(r.openAt));
  assert.deepEqual(r.warns, []);
});

// ── (G18.60 · แชมป์ ทีม G 22 ธ.ค. 2026) เน็ตช้าครั้งแรก ─────────────────────────────────────────────
// วัดจาก build จริง CPU ช้า 6 เท่า เน็ต 1.6 Mbps: จอ "กำลังตรวจสอบตัวละคร" นิ่ง 0% ~95 วินาทีระหว่างโหลดภาพก่อนเข้าฉาก
// (~11 MB) และปุ่มลองใหม่ขึ้นที่ 50 วินาทีทั้งที่ไบต์ยังเข้ามา กดแล้วเริ่มโหลดใหม่หมด
// แก้: ปุ่มขึ้นเมื่อไม่มีอะไรเข้ามา 15 วินาที · หัวข้อเดิมบอก "กำลังโหลดเกม N%" จากไบต์จริง

test("G18.60 retry is due after 15 s without progress; while the map loads it waits past the 20 s cap", () => {
  assert.equal(arrivalRetryDue(14_999, 0), false);
  assert.equal(arrivalRetryDue(ARRIVAL_RETRY_STALL_MS, 0), true);
  // ช่วงแผนที่: arrivalOpen เปิดเกมเองที่ 20 วินาที ปุ่มไม่โผล่ก่อน
  assert.equal(arrivalRetryDue(16_000, 0, 0), false);
  assert.equal(arrivalRetryDue(ARRIVAL_CAP_MS + 999, 0, 0), false);
  assert.equal(arrivalRetryDue(ARRIVAL_CAP_MS + 1000, 0, 0), true);
  assert.equal(arrivalRetryDue(ARRIVAL_CAP_MS + 5000, ARRIVAL_CAP_MS, 0), false, "ยังคืบอยู่");
});

test("G18.60 loadFraction counts finished files and bytes of files in flight; loadingTitle stops at 99%", () => {
  assert.equal(loadFraction(0, [], 0), 1, "ไม่มีไฟล์ให้โหลด");
  assert.equal(loadFraction(2, [0.5, 0.5], 4), 0.75);
  assert.equal(loadFraction(1, [-1], 4), 0.25, "ไม่รู้ขนาด (-1) นับ 0");
  assert.equal(loadFraction(4, [2], 4), 1);
  assert.equal(loadingTitle(0.374), "กำลังโหลดเกม 37%");
  assert.equal(loadingTitle(1), "กำลังโหลดเกม 99%");
});

/** ตัวโหลดของ Phaser แบบจำลอง: โหลดทีละไฟล์ด้วยความเร็วคงที่ ส่ง fileprogress / progress / complete แบบเดียวกับ Phaser */
function fakeLoader(sizesKb: number[], kbPerSecond: number) {
  const handlers = new Map<string, Set<() => void>>();
  const current = { percentComplete: -1 };
  let index = 0;
  let got = 0;
  const load: ArrivalLoader & { emit(e: string): void } = {
    totalToLoad: sizesKb.length,
    totalComplete: 0,
    totalFailed: 0,
    inflight: new Set([current]),
    on(e, fn) {
      if (!handlers.has(e)) handlers.set(e, new Set());
      handlers.get(e)!.add(fn);
    },
    off(e, fn) {
      handlers.get(e)?.delete(fn);
    },
    once(e, fn) {
      const one = () => {
        load.off(e, one);
        fn();
      };
      load.on(e, one);
    },
    emit(e) {
      for (const fn of [...(handlers.get(e) ?? [])]) fn();
    },
  };
  /** ไบต์เข้ามาเป็นเวลา ms */
  const flow = (ms: number) => {
    let kb = (kbPerSecond * ms) / 1000;
    while (kb > 0 && index < sizesKb.length) {
      const size = sizesKb[index]!;
      const take = Math.min(kb, size - got);
      got += take;
      kb -= take;
      current.percentComplete = got / size;
      load.emit("fileprogress");
      if (got >= size) {
        index++;
        got = 0;
        current.percentComplete = -1;
        load.totalComplete++;
        if (index === sizesKb.length) (load.inflight as Set<unknown>).clear();
        load.emit("progress");
        if (index === sizesKb.length) load.emit("complete");
      }
    }
  };
  return { load, flow, done: () => index === sizesKb.length };
}

/** ภาพก่อนเข้าฉากของ build จริง (KB): ตัวละคร 5 ไฟล์ สไลม์ เอฟเฟกต์ 2 ทุ่ง ไอคอน โครงข้อต่อ โล่ 2 = ~10.9 MB */
const PRELOAD_KB = [272, 926, 8, 1893, 2121, 41, 17, 93, 2342, 2017, 1323, 50, 64];

/** จอแรกครั้งแรกด้วยนาฬิกาปลอม (ก้าวละ 100 ms ตัวเฝ้าทำงานทุก 500 ms) */
function firstVisit() {
  const page = arrivalPage();
  useGlobals(page);
  const perf = globalThis.performance as { now: () => number };
  const realNow = perf.now;
  let clock = 1000;
  perf.now = () => clock;
  const arrival = startArrival()!;
  let at = 0;
  let retryAt: number | undefined;
  let firstRetryAt: number | undefined;
  const titles = new Map<number, string>();
  const run = (untilMs: number, each?: (ms: number) => void) => {
    while (at < untilMs) {
      at += 100;
      clock = 1000 + at;
      each?.(at);
      if (at % 500 === 0) for (const t of page.intervals) if (!t.cleared) t.fn();
      if (!page.button.hidden && retryAt === undefined) retryAt = at;
      if (!page.button.hidden) firstRetryAt ??= at;
      if (page.button.hidden) retryAt = undefined;
      titles.set(at, page.h1.textContent);
    }
  };
  return {
    page, arrival, run, titles,
    get retryAt() {
      return retryAt;
    },
    /** ปุ่มเคยขึ้นครั้งแรกเมื่อไร (แม้ซ่อนไปแล้ว) */
    get firstRetryAt() {
      return firstRetryAt;
    },
    restore: () => void (perf.now = realNow),
  };
}

test("G18.60 weak connection (~11 MB at 1.6 Mbps): no retry while bytes arrive, and the title counts up", () => {
  const v = firstVisit();
  try {
    const { load, flow, done } = fakeLoader(PRELOAD_KB, 200);
    followLoader(v.arrival, load);
    v.run(70_000, (ms) => !done() && flow(100));
    assert.ok(done(), "โหลดครบใน ~55 วินาที");
    assert.equal(v.firstRetryAt, undefined, "เดิมปุ่มขึ้นที่ 30 วินาทีหลังฉากเริ่ม ทั้งที่ยังโหลดอยู่");
    const at = (ms: number) => Number(/(\d+)%$/.exec(v.titles.get(ms) ?? "")?.[1]);
    assert.ok(at(5_000) > 0 && at(5_000) < at(25_000) && at(25_000) < at(50_000), `${at(5_000)} ${at(25_000)} ${at(50_000)}`);
    assert.equal(v.page.h1.textContent, ARRIVAL_LOADING, "(G9.77) โหลดครบแล้วแต่ยังไม่ต่อห้อง = กำลังโหลดเกม");
    // ต่อด้วยเชื่อมเซิร์ฟเวอร์ ตรวจชื่อ แล้วเข้าแผนที่ ไม่มีปุ่มเลย
    v.arrival.waitForName("connecting", undefined, false);
    assert.equal(v.page.h1.textContent, ARRIVAL_CHECKING, "เริ่มต่อห้อง = กำลังตรวจสอบตัวละคร");
    v.run(71_000);
    v.arrival.waitForName("connected", "checking", false);
    v.run(73_000);
    assert.equal(v.arrival.waitForName("connected", "ready", false), false);
    assert.equal(v.page.h1.textContent, "เตรียมเข้าสู่เกม");
    assert.equal(v.retryAt, undefined);
  } finally {
    v.restore();
  }
});

test("G18.60 nothing arrives for 15 s: retry shows; bytes again: it hides and loading goes on", () => {
  const v = firstVisit();
  try {
    const { load, flow } = fakeLoader(PRELOAD_KB, 200);
    followLoader(v.arrival, load);
    v.run(40_000, (ms) => (ms <= 10_000 ? flow(100) : undefined)); // เน็ตหลุดตั้งแต่วินาทีที่ 10
    assert.ok(v.retryAt !== undefined && v.retryAt >= 10_000 + ARRIVAL_RETRY_STALL_MS && v.retryAt <= 10_000 + ARRIVAL_RETRY_STALL_MS + 500, String(v.retryAt));
    assert.equal(v.page.h1.textContent, "โหลดเกมนานกว่าปกติ");
    v.run(40_500, () => flow(100)); // เน็ตกลับมา
    assert.equal(v.page.button.hidden, true);
    assert.match(v.page.h1.textContent, /^กำลังโหลดเกม \d+%$/);
  } finally {
    v.restore();
  }
});

test("G18.60 a quick load (under 2 s from its first byte) never changes the title, even when it starts late", () => {
  const v = firstVisit();
  try {
    const { load, flow, done } = fakeLoader(PRELOAD_KB, 7_000);
    followLoader(v.arrival, load);
    // วัดจริง: ฉากเริ่มโหลดหลังจอขึ้นหลายวินาที (เตรียม shader/เสียง) แล้วโหลดเสร็จใน 1.2–2 วินาที เดิมข้อความกะพริบ
    v.run(6_000, (ms) => ms > 4_000 && !done() && flow(100));
    assert.ok(done());
    assert.ok([...v.titles.values()].every((t) => t === ARRIVAL_LOADING), [...new Set(v.titles.values())].join());
  } finally {
    v.restore();
  }
});

test("G18.60 the name screen never counts as stalled; a failed name check keeps its retry", () => {
  const v = firstVisit();
  try {
    v.arrival.waitForName("connected", "ready", true);
    v.run(70_000, () => v.arrival.waitForName("connected", "ready", true)); // ผู้เล่นคิดชื่อนาน
    assert.equal(v.retryAt, undefined);
    v.arrival.waitForName("connected", "failed", false);
    v.run(70_500);
    assert.equal(v.page.button.hidden, false);
    for (const fn of v.page.observers) fn(); // ไฟล์อื่นโหลดเสร็จ ไม่ซ่อนปุ่มของตรวจชื่อไม่สำเร็จ
    v.arrival.loading(1);
    assert.equal(v.page.button.hidden, false);
    assert.equal(v.page.h1.textContent, "ตรวจสอบชื่อไม่สำเร็จ");
  } finally {
    v.restore();
  }
});

test("G18.60 other page files finishing (fonts, scripts) count as progress", () => {
  const v = firstVisit();
  try {
    v.arrival.waitForName("connecting", undefined, false); // ช่วงตรวจตัวละคร (ต่อห้องแล้ว)
    v.run(60_000, (ms) => {
      if (ms % 5_000 === 0) for (const fn of v.page.observers) fn();
    });
    assert.equal(v.retryAt, undefined);
    v.run(80_000);
    assert.ok(v.retryAt !== undefined && v.retryAt <= 60_000 + ARRIVAL_RETRY_STALL_MS + 500, String(v.retryAt));
    assert.equal(v.page.h1.textContent, "ตรวจสอบตัวละครนานกว่าปกติ");
  } finally {
    v.restore();
  }
});

test("G18.60 map phase: a bare world opens at the 20 s cap without a retry first; a stuck screen still gets one", () => {
  const bare = firstVisit();
  try {
    bare.arrival.waitForName("connected", "ready", false);
    let openAt: number | undefined;
    const label = bare.page.root.querySelector(".arrival-readout span")!;
    bare.run(25_000, (ms) => {
      bare.arrival.tick("connected", "หมู่บ้านนักผจญภัย", 0);
      if (openAt === undefined && label.textContent === "พร้อมแล้ว") openAt = ms;
    });
    assert.ok(openAt !== undefined && openAt >= ARRIVAL_CAP_MS, String(openAt));
    assert.equal(bare.firstRetryAt, undefined, "ปุ่มไม่โผล่ก่อนเกมเปิดเอง");
  } finally {
    bare.restore();
  }
  // ชื่อสถานที่ไม่มาเลย = เปิดเองไม่ได้: ปุ่มขึ้นหลังเพดาน
  const stuck = firstVisit();
  try {
    stuck.arrival.waitForName("connected", "ready", false);
    stuck.run(30_000, () => stuck.arrival.tick("connected", undefined, 1));
    assert.ok(stuck.retryAt !== undefined && stuck.retryAt >= ARRIVAL_CAP_MS + 1000 && stuck.retryAt <= ARRIVAL_CAP_MS + 1500, String(stuck.retryAt));
  } finally {
    stuck.restore();
  }
});

test("G9.77 first title: loading the game until the client starts connecting, then checking the character", () => {
  assert.match(html, new RegExp(`<h1>${ARRIVAL_LOADING}</h1>`), "index.html เริ่มที่กำลังโหลดเกม");
  const v = firstVisit();
  try {
    assert.equal(v.page.h1.textContent, ARRIVAL_LOADING);
    v.run(20_000); // ยังไม่ต่อห้อง ไม่มีอะไรคืบหน้า
    assert.equal(v.page.h1.textContent, "โหลดเกมนานกว่าปกติ", "ยังไม่ต่อห้อง ไม่บอกว่าตรวจตัวละครนาน");
    v.arrival.waitForName("connecting", undefined, false);
    assert.equal(v.page.h1.textContent, ARRIVAL_CHECKING);
    v.arrival.loading(1);
    assert.equal(v.page.h1.textContent, ARRIVAL_CHECKING, "ไฟล์ครบหลังต่อห้องแล้ว ไม่ย้อนกลับเป็นกำลังโหลดเกม");
  } finally {
    v.restore();
  }
});

// ── (G9.80 ต่อ · แชมป์ ทีม G 23 ธ.ค. 2026 · หัวหน้าสั่ง) จอแรกเปิดเมื่อเมืองครบ ─────────────────────────────
// วัดที่ 1.6 Mbps: จอแรกเปิดที่เพดาน 20 วินาที ภาพในจอ 16–17% เห็นแต่พื้นไม่มีอาคาร และอีก 10 วินาทีก็ยังไม่มี
// เจ้าของสั่งให้โหลดครบก่อนเข้า (เปลี่ยนแมพทำแบบนั้นแล้ว): ภาพในจอยังคืบหน้า = รอต่อถึง 60 วินาที

test("G9.80 first screen: in-view pictures still arriving past 20 s keep it up until complete, the percentage keeps climbing, and retry never shows", () => {
  const v = firstVisit();
  try {
    assert.equal(v.arrival.waitForName("connected", "ready", false), false);
    const label = v.page.root.kids.get(".arrival-readout span")!;
    const strong = v.page.root.kids.get("strong")!;
    const pct = new Map<number, number>();
    let openAt: number | undefined;
    v.run(70_000, (ms) => {
      if (openAt !== undefined) return;
      v.arrival.tick("connected", "หมู่บ้านนักผจญภัย", Math.min(1, ms / 45_000));
      pct.set(ms, Number(String(strong.textContent).replace("%", "")));
      if (label.textContent === "พร้อมแล้ว") openAt = ms;
    });
    assert.ok(openAt !== undefined && openAt >= 45_000 && openAt < 45_500, String(openAt));
    const p = (ms: number) => pct.get(ms)!;
    assert.ok(p(10_000) < p(20_000) && p(20_000) < p(30_000) && p(30_000) < p(44_000) && p(44_000) <= 99, `${p(10_000)} ${p(20_000)} ${p(30_000)} ${p(44_000)}`);
    assert.equal(v.firstRetryAt, undefined, "ภาพในจอยังคืบหน้า: ไม่มีปุ่มลองใหม่");
  } finally {
    v.restore();
  }
});

test("G9.80 first screen: past 20 s, 5 s with nothing arriving opens it as before (at any coverage); still loading at 55 s opens at the limit", () => {
  const stop = runArrival((ms) => Math.min(0.5, ms / 60_000), 70_000); // หยุดที่ 30 วินาที 50%
  assert.ok(stop.openAt !== undefined && stop.openAt >= 30_000 + ARRIVAL_STALL_MS && stop.openAt < 30_000 + ARRIVAL_STALL_MS + 500, String(stop.openAt));
  assert.match(stop.warns.join(), /capped/);
  const early = runArrival((ms) => Math.min(0.3, ms / 30_000), 70_000); // หยุดที่ 9 วินาที: เปิดที่ 20 วินาทีเหมือนเดิม
  assert.ok(early.openAt !== undefined && early.openAt >= ARRIVAL_CAP_MS && early.openAt < ARRIVAL_CAP_MS + 500, String(early.openAt));
  const long = runArrival((ms) => ms / 100_000, 70_000); // คืบตลอดแต่ช้า
  assert.ok(long.openAt !== undefined && long.openAt >= ARRIVAL_MAX_MS && long.openAt < ARRIVAL_MAX_MS + 500, String(long.openAt));
  assert.match(long.warns.join(), /capped/);
});

test("G9.80 first screen: picture bytes still arriving count as progress, so retry cannot show while they come in", () => {
  const v = firstVisit();
  try {
    v.arrival.waitForName("connected", "ready", false);
    let bytesAt = -Infinity;
    // ตัวเรายังไม่มาในแมพ (จอเปิดเองไม่ได้) แต่ไบต์ของไฟล์ภาพยังเข้า: เดิมปุ่มขึ้นที่ 21 วินาที
    v.run(40_000, (ms) => {
      if (ms <= 35_000) bytesAt = 1000 + ms;
      v.arrival.tick("connected", undefined, undefined, bytesAt);
    });
    assert.equal(v.firstRetryAt, undefined, "ไบต์ยังเข้า = ไม่มีปุ่ม");
    v.run(52_000, () => v.arrival.tick("connected", undefined, undefined, bytesAt));
    assert.ok(v.retryAt !== undefined && v.retryAt >= 35_000 + ARRIVAL_RETRY_STALL_MS && v.retryAt <= 35_000 + ARRIVAL_RETRY_STALL_MS + 600, String(v.retryAt));
  } finally {
    v.restore();
  }
});

// ── (G9.80 ต่อ 2 · แชมป์ ทีม G 23 ธ.ค. 2026 · หัวหน้าสั่ง) เน็ตยุ่งไม่ใช่เน็ตค้าง · เพดานสองค่า ─────────────────────
// วัด b5e22bd2 ที่ 1.6 Mbps: จอแรกเปิดที่ 31% ทั้งที่เน็ตยังเต็ม (ไฟล์ในจอต่อคิวหลังภาพหน้าสร้างตัวละครและหน้าต่าง 5 วินาที
// ภาพในจอไม่ขึ้น = เดิมนับว่าค้าง) · เข้าทุ่งตรง ๆ จอเปิด 1.2 วินาทีหลังช่วงกันโดน 60 วินาทีของห้องหมด
// แก้: ช่วงเงียบ = ไม่มีไบต์ของไฟล์ใดเลยเข้ามา · แมพที่มีมอนเพดาน 55 วินาที · เมือง 75 วินาที

/** จอแรกบนเน็ตที่ยังส่งไบต์มา (ไฟล์ไหนก็ได้) ถึง bytesUntil · files = ไฟล์หน้าเว็บโหลดเสร็จทุกวินาทีแทนไบต์ · คืนเวลาที่ขึ้น "พร้อมแล้ว" */
function runLine(coverageAt: (ms: number) => number, bytesUntil: number, maxMs?: number, files = false) {
  const page = arrivalPage();
  useGlobals(page);
  const perf = globalThis.performance as { now: () => number };
  const realNow = perf.now;
  const warns: string[] = [];
  const realWarn = console.warn;
  let clock = 1000;
  perf.now = () => clock;
  console.warn = (...m: unknown[]) => void warns.push(m.join(" "));
  try {
    const arrival = startArrival()!;
    arrival.waitForName("connected", "ready", false);
    const label = page.root.querySelector(".arrival-readout span")!;
    for (let ms = 0; ms <= 100_000; ms += 50) {
      clock = 1000 + ms;
      if (files && ms <= bytesUntil && ms % 1000 === 0) for (const fn of page.observers) fn();
      const bytesAt = files ? undefined : 1000 + Math.min(ms, bytesUntil);
      arrival.tick("connected", "ทุ่งหญ้า", coverageAt(ms), bytesAt, maxMs);
      if (label.textContent === "พร้อมแล้ว") return { openAt: ms, warns };
    }
    return { openAt: undefined, warns };
  } finally {
    perf.now = realNow;
    console.warn = realWarn;
  }
}

test("G9.80 cont. 2 a busy line is not a stalled line: in view stuck at 31% while other files still bring bytes keeps the first screen up to the 55 s limit", () => {
  // เดิม: ภาพในจอหยุดขึ้นที่ 9 วินาที = เปิดที่ 20 วินาที (เพดานเดิม + 5 วินาทีที่ภาพในจอไม่ขึ้น)
  const bytes = runLine((ms) => Math.min(0.31, ms / 30_000), Infinity);
  assert.ok(bytes.openAt !== undefined && bytes.openAt >= ARRIVAL_MAX_MS && bytes.openAt < ARRIVAL_MAX_MS + 500, String(bytes.openAt));
  assert.match(bytes.warns.join(), /capped/);
  // ไฟล์ของหน้าเว็บที่โหลดเสร็จเรื่อย ๆ (ไม่รู้ไบต์ เช่นภาพหน้าต่าง) ก็นับว่าเน็ตยังมา
  const files = runLine((ms) => Math.min(0.31, ms / 30_000), Infinity, undefined, true);
  assert.ok(files.openAt !== undefined && files.openAt >= ARRIVAL_MAX_MS && files.openAt < ARRIVAL_MAX_MS + 500, String(files.openAt));
  // เกือบครบ (90%) ก็รอต่อเมื่อไบต์ยังมา: "stalled" มีไว้สำหรับไฟล์เสีย
  const near = runLine((ms) => Math.min(0.9, ms / 10_000), Infinity);
  assert.ok(near.openAt !== undefined && near.openAt >= ARRIVAL_MAX_MS, String(near.openAt));
});

test("G9.80 cont. 2 the first screen opens early only when nothing at all has arrived for 5 s", () => {
  const quiet = runLine((ms) => Math.min(0.31, ms / 30_000), 40_000); // เน็ตหยุดที่ 40 วินาที
  assert.ok(quiet.openAt !== undefined && quiet.openAt >= 40_000 + ARRIVAL_STALL_MS && quiet.openAt < 40_000 + ARRIVAL_STALL_MS + 500, String(quiet.openAt));
  assert.match(quiet.warns.join(), /capped/);
  const broken = runLine((ms) => Math.min(0.95, ms / 3000), 3000); // ไฟล์สุดท้ายเสีย เน็ตเงียบตั้งแต่ 3 วินาที
  assert.ok(broken.openAt !== undefined && broken.openAt >= 3000 + ARRIVAL_STALL_MS && broken.openAt < 3000 + ARRIVAL_STALL_MS + 500, String(broken.openAt));
  assert.match(broken.warns.join(), /stalled/);
  const early = runLine((ms) => Math.min(0.31, ms / 30_000), 6000); // เงียบตั้งแต่ 9.3 วินาที (ภาพในจอขึ้นล่าสุด): เปิดที่ 20 วินาทีเหมือนเดิม
  assert.ok(early.openAt !== undefined && early.openAt >= ARRIVAL_CAP_MS && early.openAt < ARRIVAL_CAP_MS + 500, String(early.openAt));
  const full = runLine((ms) => Math.min(1, ms / 70_000), Infinity, ARRIVAL_TOWN_MAX_MS); // ครบก่อนเพดาน = เปิดทันที ไม่มีคำเตือน
  assert.ok(full.openAt !== undefined && full.openAt >= 70_000 && full.openAt < 70_500, String(full.openAt));
  assert.deepEqual(full.warns, []);
});

test("G9.80 cont. 2 two limits: maps with monsters 55 s, the town (no monsters) 75 s", () => {
  assert.equal(ARRIVAL_MAX_MS, 55_000);
  assert.equal(ARRIVAL_TOWN_MAX_MS, 75_000);
  const town = runLine(() => 0.5, Infinity, ARRIVAL_TOWN_MAX_MS);
  assert.ok(town.openAt !== undefined && town.openAt >= ARRIVAL_TOWN_MAX_MS && town.openAt < ARRIVAL_TOWN_MAX_MS + 500, String(town.openAt));
  // ฉากเลือกเพดานตามแมพ: เมือง = 75 วินาที ที่เหลือ (มีมอน) = 55 วินาที
  const scene = readFileSync(new URL("../src/scenes/FieldScene.ts", import.meta.url), "utf8");
  assert.match(scene, /const maxMs = map === TOWN_MAP_ID \? ARRIVAL_TOWN_MAX_MS : ARRIVAL_MAX_MS;/);
  assert.match(scene, /this\.arrival\.tick\([^;]*this\.world\.artBytesAt\?\.\(\), maxMs, rest, map \|\| undefined\)/);
});

test("G9.80 cont. 2 maps with monsters: the first screen is gone before the room's 60 s arrival shield ends, even with the room's clock 2 s earlier", async () => {
  const { ArrivalGuard, ARRIVAL_GUARD_MS } = await import("../../server/src/rooms/arrival-guard.ts");
  // ห้องเริ่มนับตอนได้ที่นั่ง จอนี้เริ่มนับตอนตรวจชื่อเสร็จ: วัดได้ห่าง ~0.3 วินาที ทดสอบที่ 0 ถึง 2 วินาที
  for (const lead of [0, 300, 1000, 2000]) {
    const guard = new ArrivalGuard();
    const player = { move: { x: 1, y: 0 }, buffered: {} };
    guard.start(player, 0);
    const r = runLine(() => 0.79, Infinity); // เน็ตยุ่งตลอด ภาพในจอไม่ครบ (วัดในทุ่ง 79%)
    assert.ok(r.openAt !== undefined);
    // "พร้อมแล้ว" ขึ้นแล้ว จอค่อยจาง 280 + 420 ms (เครื่องที่ไม่ลดภาพเคลื่อนไหว · ui/loading.ts) แล้วส่ง arrived
    const goneAt = lead + r.openAt + 280 + 420;
    assert.ok(guard.active(player, goneAt), `ห้องเริ่มก่อน ${lead} ms: จอหายที่ ${goneAt} ms ช่วงกันโดนต้องยังอยู่`);
    assert.ok(ARRIVAL_GUARD_MS - goneAt >= 2000, `เหลือ ${ARRIVAL_GUARD_MS - goneAt} ms`);
  }
  // ขอบบนตามตัวเลข: เพดาน + ห้องเริ่มก่อน 2 วินาที + เฟรมพร้อม + จาง + เฟรมช้า 100 ms ยังไม่ถึงช่วงกันโดน
  assert.ok(ARRIVAL_MAX_MS + 2000 + ARRIVAL_READY_MS + 280 + 420 + 100 < ARRIVAL_GUARD_MS);
});

test("G1.39 a press held on the first loading screen never attacks: the room keeps its arrival shield until the player sees the map", async () => {
  const { ArrivalGuard, arrivalStep } = await import("../../server/src/rooms/arrival-guard.ts");
  const { C2S } = await import("@upclass/shared");
  // ห้องนับการตีเป็นการลงมือเล่น จึงเลิกกันโดนทันที: เครื่องผู้เล่นต้องไม่ส่งตอนจอยังบัง
  const guard = new ArrivalGuard();
  const player = { move: { x: 0, y: 0 }, buffered: null };
  guard.start(player, 0);
  assert.equal(arrivalStep(C2S.attack, { kind: "basic" }), "play");
  guard.end(player);
  assert.equal(guard.active(player, 1), false);
  // Phaser ฟังเมาส์ที่ window ด้วย จึงเห็นปุ่มค้างแม้กดบนจอโหลด · ฉากข้ามการตี สกิล และ AUTO ทั้งหมดจนจอแรกหาย
  const scene = readFileSync(new URL("../src/scenes/FieldScene.ts", import.meta.url), "utf8").replace(/\r\n/g, "\n");
  const from = scene.indexOf("if (this.arrival || this.duelHeld){"); // (G11.99) duelHeld = ก่อนเริ่มประลองหรือประกาศผลอยู่
  assert.ok(from > 0);
  const branch = scene.slice(from, from + 420);
  assert.match(branch, /this\.leftClick=undefined;\n\s*this\.basicQueuedAt=Number\.NEGATIVE_INFINITY;\n\s*\} else if \(this\.town && !duel\)/);
  // ทุกทางที่เรียกการตีด้วยเมาส์อยู่ในกิ่งหลังจากนี้
  for (const call of ["this.handleTownInput(now, connected, esc);", "this.handleDummyInput(now, connected, esc, skillPressed);", "if (!this.castDuringAuto(now, connected, skillPressed)) this.auto.tick(now);", "else if (!this.auto.open) this.handleCombatInput(now, connected, skillPressed);"]) {
    assert.equal(scene.split(call).length, 2, call);
    assert.ok(scene.indexOf(call) > from, call);
  }
});

test("G9.80 cont. 2 the first screen counts the player's own character next to the map pieces", () => {
  assert.equal(arrivalShare({ done: 30, total: 40 }, { done: 0, total: 4 }), 30 / 44, "ตัวเรายังไม่มา = ยังไม่ครบ");
  assert.equal(arrivalShare({ done: 40, total: 40 }, { done: 3, total: 4 }), 43 / 44, "แผนที่ครบแต่ตัวเรายังขาด = ยังไม่เปิด");
  assert.equal(arrivalShare({ done: 40, total: 40 }, { done: 4, total: 4 }), 1);
  assert.equal(arrivalShare({ done: 0, total: 0 }, { done: 4, total: 4 }), 0, "แผนที่ยังไม่รู้ชิ้น = 0 เหมือนเดิม");
  assert.equal(arrivalShare(undefined, { done: 1, total: 4 }), 0.25, "ไม่มีภาพแผนที่แยกชิ้น: ตัวเราอย่างเดียว");
  assert.equal(arrivalShare(undefined, { done: 0, total: 0 }), 1);
  assert.match(readFileSync(new URL("../src/art/world/world.ts", import.meta.url), "utf8"),
    /arrivalCoverage\(\): number \{\s*return arrivalShare\(this\.props\?\.art\?\.arrivalItems\(\), this\.selfLookItems\(\)\);/);
});

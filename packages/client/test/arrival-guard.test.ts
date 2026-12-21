// (G18.57 · แชมป์ ทีม G 22 ธ.ค. 2026) รีโหลดแล้วค้างที่ "กำลังตรวจสอบตัวละคร":
// จอแรกเป็น HTML คงที่ ปุ่มลองใหม่ของเกมตั้งตอนฉากเกมเริ่มเท่านั้น สคริปต์โหลดไม่ครบหรือ boot() พัง = จอค้างเงียบ
// แก้: ตัวเฝ้าใน index.html (30 วินาที) · main.ts จับ error แล้วขึ้นปุ่มทันที · ฉากเกมรับจอต่อจากตัวเฝ้า
import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ARRIVAL_CHECKING, failArrival, startArrival } from "../src/ui/loading.ts";
import { ARRIVAL_CAP_MS, ARRIVAL_STALL_MS, arrivalOpen } from "../src/logic/loading.ts";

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
  h1.textContent = ARRIVAL_CHECKING;
  const button = new El();
  button.hidden = true;
  for (const [sel, el] of [["h1", h1], ["button", button], [".arrival-readout span", new El()], ["strong", new El()], [".arrival-track", new El()]] as const) root.kids.set(sel, el);
  const doc = {
    getElementById: (id: string) => (id === "arrival" && root.isConnected ? root : null),
    querySelector: (sel: string) => (sel === "#arrival" && root.isConnected ? root : null),
  };
  const timers: { fn: () => void; ms: number }[] = [];
  const reloads: number[] = [];
  const location = { reload: () => void reloads.push(1) };
  return { root, h1, button, doc, timers, reloads, location };
}

/** สคริปต์ตัวเฝ้าใน index.html (สคริปต์ธรรมดาในหน้า ไม่ใช่ module) */
function guardScript(): string {
  const found = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1] ?? "").filter((s) => s.includes("G18.57"));
  assert.equal(found.length, 1, "index.html มีตัวเฝ้า G18.57 หนึ่งชุด");
  return found[0]!;
}

function runGuard(page: ReturnType<typeof arrivalPage>) {
  const setTimeout = (fn: () => void, ms: number) => void page.timers.push({ fn, ms });
  new Function("document", "location", "setTimeout", guardScript())(page.doc, page.location, setTimeout);
}

const saved = { document: (globalThis as Record<string, unknown>).document, window: (globalThis as Record<string, unknown>).window, location: (globalThis as Record<string, unknown>).location };
afterEach(() => Object.assign(globalThis, saved));

/** ให้ startArrival / failArrival ใช้หน้าจำลองแทน DOM จริง */
function useGlobals(page: ReturnType<typeof arrivalPage>) {
  const win = {
    matchMedia: () => ({ matches: true }),
    addEventListener() {},
    removeEventListener() {},
    setTimeout: (fn: () => void, ms: number) => page.timers.push({ fn, ms }),
  };
  Object.assign(globalThis, { document: page.doc, window: win, location: page.location });
}

test("G18.57 the page guard runs before the game scripts, as a plain script", () => {
  const guard = html.indexOf("G18.57");
  const main = html.indexOf('src="/src/main.ts"');
  assert.ok(guard > 0 && main > guard, "ตัวเฝ้าอยู่ก่อน main.ts จึงทำงานแม้สคริปต์เกมยังโหลดไม่เสร็จ");
  assert.ok(guard > html.indexOf('id="arrival"'), "ตัวเฝ้าอยู่หลังจอแรก");
  assert.doesNotMatch(html.slice(html.lastIndexOf("<script", guard), guard), /type="module"/);
});

test("G18.57 game never takes over: after 30 s the first screen says so and offers retry", () => {
  const page = arrivalPage();
  runGuard(page);
  assert.equal(page.timers.length, 1);
  assert.equal(page.timers[0]!.ms, 30_000);
  assert.equal(page.button.hidden, true, "ก่อนครบเวลาไม่มีปุ่ม");
  page.timers[0]!.fn();
  assert.equal(page.h1.textContent, "โหลดเกมนานกว่าปกติ");
  assert.equal(page.button.hidden, false);
  assert.equal(page.root.dataset.boot, "slow");
  page.button.onclick?.();
  assert.equal(page.reloads.length, 1, "ลองใหม่ = โหลดหน้าอีกครั้ง");
});

test("G18.57 the guard leaves the screen alone once the game took it or it is gone", () => {
  const took = arrivalPage();
  runGuard(took);
  took.root.dataset.boot = "game";
  took.timers[0]!.fn();
  assert.equal(took.h1.textContent, ARRIVAL_CHECKING);
  assert.equal(took.button.hidden, true);

  const failed = arrivalPage();
  runGuard(failed);
  failed.root.dataset.boot = "failed";
  failed.h1.textContent = "เข้าเกมไม่สำเร็จ";
  failed.timers[0]!.fn();
  assert.equal(failed.h1.textContent, "เข้าเกมไม่สำเร็จ", "ไม่ทับข้อความที่บอกสาเหตุแล้ว");

  const gone = arrivalPage();
  runGuard(gone);
  gone.root.remove();
  assert.doesNotThrow(() => gone.timers[0]!.fn());
});

test("G18.57 the field scene takes the screen over and hides a retry the guard already showed", () => {
  const page = arrivalPage();
  runGuard(page);
  page.timers[0]!.fn(); // โหลดช้าเกิน 30 วินาที แล้วเกมมาทีหลัง
  useGlobals(page);
  const arrival = startArrival();
  assert.ok(arrival);
  assert.equal(page.root.dataset.boot, "game");
  assert.equal(page.button.hidden, true);
  assert.equal(page.h1.textContent, ARRIVAL_CHECKING);
  // ฉากเกมมีตัวจับเวลาลองใหม่ของตัวเอง (30 วินาที)
  assert.ok(page.timers.some((t) => t.ms === 30_000 && t !== page.timers[0]!));
});

test("G18.57 a fresh load: the scene marks the screen so the guard never fires over the game", () => {
  const page = arrivalPage();
  runGuard(page);
  useGlobals(page);
  startArrival();
  page.timers[0]!.fn();
  assert.equal(page.h1.textContent, ARRIVAL_CHECKING);
  assert.equal(page.button.hidden, true);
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
  assert.equal(arrivalOpen(0.1, ARRIVAL_CAP_MS, 0), "capped");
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

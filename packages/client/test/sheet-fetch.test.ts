// (G9.77 · แชมป์ ทีม G 23 ธ.ค. 2026) วัดที่ 1.6 Mbps: จอโหลดเปลี่ยนแมพนิ่ง 10–11.5 วินาทีระหว่างโหลดแผ่นภาพมอน
// (youngleaf 1.8 MB · ป่า 2.3–2.7 MB) เพราะโหลดภาพแบบธรรมดาไม่บอกความคืบหน้า ต่ำกว่า ~1 Mbps จะขึ้น "ลองใหม่" ทั้งที่ไฟล์ยังมา
// แก้: โหลดผ่าน fetch นับไบต์ (art/world/sheet-fetch.ts) แล้วส่งให้ภาพเป็น blob URL
import { test } from "node:test";
import assert from "node:assert/strict";
import { lastSheetBytesAt, loadSheetImage, sheetFailed, sheetFraction, sheetReady } from "../src/art/world/sheet-fetch.ts";

/** ภาพปลอมแบบเบราว์เซอร์: ยังไม่มี src = complete true (ตามมาตรฐาน) · ตั้ง src = กำลังโหลด */
class FakeImg {
  private s = "";
  complete = true;
  naturalWidth = 0;
  readonly srcs: string[] = [];
  private readonly on = new Map<string, Set<() => void>>();
  get src() {
    return this.s;
  }
  set src(v: string) {
    this.s = v;
    this.complete = false;
    this.naturalWidth = 0;
    this.srcs.push(v);
  }
  getAttribute(n: string) {
    return n === "src" && this.s ? this.s : null;
  }
  addEventListener(type: string, fn: () => void, opts?: { signal?: AbortSignal }) {
    const set = this.on.get(type) ?? new Set();
    set.add(fn);
    this.on.set(type, set);
    opts?.signal?.addEventListener("abort", () => set.delete(fn));
  }
  listeners(type: string) {
    return this.on.get(type)?.size ?? 0;
  }
  /** เบราว์เซอร์ถอดรหัสเสร็จ (ok) หรือพัง */
  finish(ok: boolean) {
    this.complete = true;
    this.naturalWidth = ok ? 512 : 0;
    for (const fn of [...(this.on.get(ok ? "load" : "error") ?? [])]) fn();
  }
}
const asImg = (i: FakeImg) => i as unknown as HTMLImageElement;

/** คำตอบที่ส่งทีละก้อนตามสั่ง · push(n) = ส่ง n ไบต์ · end() = จบ · fail() = ขาดกลางทาง */
function slowBody(headers: Record<string, string>) {
  let ctl!: ReadableStreamDefaultController<Uint8Array>;
  let cancelled = false;
  const body = new ReadableStream<Uint8Array>({
    start(c) {
      ctl = c;
    },
    cancel() {
      cancelled = true;
    },
  });
  return {
    res: new Response(body, { status: 200, headers }),
    push: (n: number) => ctl.enqueue(new Uint8Array(n)),
    end: () => ctl.close(),
    fail: () => ctl.error(new Error("reset")),
    get cancelled() {
      return cancelled;
    },
  };
}
const tick = () => new Promise((r) => setTimeout(r, 0));

function deps(res: Response | (() => Promise<Response>)) {
  const calls: string[] = [];
  const made: Blob[] = [];
  const revoked: string[] = [];
  let clock = 1000;
  return {
    calls, made, revoked,
    setClock: (t: number) => void (clock = t),
    d: {
      fetch: ((url: string) => {
        calls.push(url);
        return typeof res === "function" ? res() : Promise.resolve(res);
      }) as unknown as typeof fetch,
      now: () => clock,
      createObjectURL: (b: Blob) => {
        made.push(b);
        return `blob:sheet-${made.length}`;
      },
      revokeObjectURL: (u: string) => void revoked.push(u),
    },
  };
}

test("G9.77 a big sheet loads through fetch: bytes count toward the fraction and the byte clock; the image gets a blob URL, released when ready", async () => {
  const img = new FakeImg();
  const b = slowBody({ "content-length": "1000", "content-type": "image/png" });
  const t = deps(b.res);
  loadSheetImage(asImg(img), "/sheet.png", t.d);
  assert.equal(sheetFailed(asImg(img)), false, "ยังไม่มี src ระหว่าง fetch (complete เป็น true) ไม่นับว่าพลาด");
  assert.equal(sheetFraction(asImg(img)), 0);
  await tick();
  t.setClock(2000);
  b.push(400);
  await tick();
  assert.equal(sheetFraction(asImg(img)), 0.4);
  assert.equal(lastSheetBytesAt(), 2000);
  t.setClock(3000);
  b.push(600);
  b.end();
  await tick();
  await tick();
  assert.equal(lastSheetBytesAt(), 3000);
  assert.equal(img.src, "blob:sheet-1");
  assert.equal(t.made[0]!.size, 1000);
  assert.equal(t.made[0]!.type, "image/png");
  assert.equal(sheetFraction(asImg(img)), 0.95, "ไบต์ครบแต่ยังถอดรหัสไม่เสร็จ ไม่นับว่าพร้อม");
  assert.equal(sheetReady(asImg(img)), false);
  img.finish(true);
  assert.equal(sheetReady(asImg(img)), true);
  assert.equal(sheetFraction(asImg(img)), 1);
  assert.deepEqual(t.revoked, ["blob:sheet-1"], "คืน blob URL เมื่อภาพพร้อม");
  assert.equal(img.listeners("load") + img.listeners("error"), 0, "เลิกฟังทั้งสองแบบ");
  assert.deepEqual(t.calls, ["/sheet.png"], "ดาวน์โหลดครั้งเดียว");
  assert.deepEqual(img.srcs, ["blob:sheet-1"]);
});

test("G9.77 no Content-Length or a compressed answer: cancel right after the headers and load the image the plain way (no second full download)", async () => {
  const cases: Record<string, string>[] = [{ "content-type": "image/png" }, { "content-length": "500", "content-encoding": "gzip" }];
  for (const headers of cases) {
    const img = new FakeImg();
    const b = slowBody(headers);
    const t = deps(b.res);
    loadSheetImage(asImg(img), "/a.png", t.d);
    await tick();
    await tick();
    assert.equal(b.cancelled, true, JSON.stringify(headers));
    assert.deepEqual(img.srcs, ["/a.png"]);
    assert.equal(t.made.length, 0);
    img.finish(false);
    assert.equal(sheetFailed(asImg(img)), true, "โหลดแบบธรรมดาแล้วพัง = พลาด ให้จอโหลดขอใหม่");
  }
});

test("G9.77 fetch refused, a bad status, or the line drops mid-way: fall back to the plain image load", async () => {
  const thrown = new FakeImg();
  loadSheetImage(asImg(thrown), "/b.png", deps(() => Promise.reject(new TypeError("offline"))).d);
  await tick();
  assert.deepEqual(thrown.srcs, ["/b.png"]);

  const bad = new FakeImg();
  const res404 = new Response(new ReadableStream(), { status: 404, headers: { "content-length": "10" } });
  loadSheetImage(asImg(bad), "/c.png", deps(res404).d);
  await tick();
  assert.deepEqual(bad.srcs, ["/c.png"]);

  const cut = new FakeImg();
  const b = slowBody({ "content-length": "1000" });
  loadSheetImage(asImg(cut), "/d.png", deps(b.res).d);
  await tick();
  b.push(300);
  await tick();
  assert.equal(sheetFraction(asImg(cut)), 0.3);
  b.fail();
  await tick();
  await tick();
  assert.deepEqual(cut.srcs, ["/d.png"]);
  assert.equal(sheetFraction(asImg(cut)), 0, "ทางธรรมดาไม่รู้ไบต์");
});

test("G9.77 no fetch in this browser: the plain image load starts at once", () => {
  const img = new FakeImg();
  const realFetch = globalThis.fetch;
  Object.defineProperty(globalThis, "fetch", { value: undefined, configurable: true, writable: true });
  try {
    loadSheetImage(asImg(img), "/e.png");
    assert.deepEqual(img.srcs, ["/e.png"]);
  } finally {
    Object.defineProperty(globalThis, "fetch", { value: realFetch, configurable: true, writable: true });
  }
});

test("G9.77 a blob that fails to decode is released and counts as failed, so the cover's retry asks again", async () => {
  const img = new FakeImg();
  const b = slowBody({ "content-length": "4" });
  const t = deps(b.res);
  loadSheetImage(asImg(img), "/f.png", t.d);
  await tick();
  b.push(4);
  b.end();
  await tick();
  await tick();
  img.finish(false);
  assert.deepEqual(t.revoked, ["blob:sheet-1"]);
  assert.equal(sheetFailed(asImg(img)), true);
});

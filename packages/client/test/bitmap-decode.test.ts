import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { BitmapDecoder, type Decode, type DecodeReply, type DecodeRequest, type WorkerLike } from "../src/art/world/bitmap-decode.ts";

/** ImageBitmap ปลอม (node ไม่มี) จำว่าถูกคืนหน่วยความจำหรือยัง */
function fakeBitmap(name: string): ImageBitmap & { closed: boolean; name: string } {
  const b = { name, closed: false, width: 4, height: 4, close: () => (b.closed = true) };
  return b as unknown as ImageBitmap & { closed: boolean; name: string };
}

class FakeWorker implements WorkerLike {
  sent: DecodeRequest[] = [];
  onmessage: ((ev: { data: DecodeReply }) => void) | null = null;
  onerror: ((ev: unknown) => void) | null = null;
  terminated = false;
  postMessage(msg: DecodeRequest): void {
    this.sent.push(msg);
  }
  terminate(): void {
    this.terminated = true;
  }
  reply(r: DecodeReply): void {
    this.onmessage?.({ data: r });
  }
  lastGo(): Extract<DecodeRequest, { t: "go" }> {
    const go = this.sent.filter((m) => m.t === "go");
    return go[go.length - 1] as Extract<DecodeRequest, { t: "go" }>;
  }
}

const OPTS: ImageBitmapOptions = { resizeWidth: 1159, resizeHeight: 869, resizeQuality: "high" };
const noMain: Decode = () => Promise.reject(new Error("ไม่ควรถอดในเธรดหลัก"));

test("a job goes to the worker with the same url, options and priority, and resolves with its bitmap", async () => {
  const w = new FakeWorker();
  const d = new BitmapDecoder(() => w, noMain);
  const p = d.decode("http://x/art/v69/ground/5-1.webp", OPTS, "low", new AbortController().signal);
  const go = w.lastGo();
  assert.equal(go.url, "http://x/art/v69/ground/5-1.webp");
  assert.deepEqual(go.opts, OPTS);
  assert.equal(go.priority, "low");
  const b = fakeBitmap("5-1");
  w.reply({ id: go.id, bitmap: b });
  assert.equal(await p, b);
  assert.deepEqual(d.stat, { worker: 1, main: 0 });
  assert.equal(d.inFlight, 0);
});

test("several jobs in flight get their own replies in any order", async () => {
  const w = new FakeWorker();
  const d = new BitmapDecoder(() => w, noMain);
  const sig = new AbortController().signal;
  const pa = d.decode("a", {}, "high", sig);
  const pb = d.decode("b", {}, "low", sig);
  const ga = w.sent[0] as Extract<DecodeRequest, { t: "go" }>;
  const gb = w.sent[1] as Extract<DecodeRequest, { t: "go" }>;
  assert.notEqual(ga.id, gb.id);
  const bb = fakeBitmap("b");
  const ba = fakeBitmap("a");
  w.reply({ id: gb.id, bitmap: bb });
  w.reply({ id: ga.id, bitmap: ba });
  assert.equal(await pa, ba);
  assert.equal(await pb, bb);
});

test("abort rejects with AbortError, tells the worker to stop, and a late bitmap is closed", async () => {
  const w = new FakeWorker();
  const d = new BitmapDecoder(() => w, noMain);
  const ac = new AbortController();
  const p = d.decode("far-away.png", {}, "low", ac.signal);
  const go = w.lastGo();
  ac.abort();
  await assert.rejects(p, (e: Error) => e.name === "AbortError");
  assert.deepEqual(w.sent[w.sent.length - 1], { t: "stop", id: go.id });
  const late = fakeBitmap("late");
  w.reply({ id: go.id, bitmap: late });
  assert.equal(late.closed, true, "a bitmap nobody waits for must be released");
  assert.equal(d.inFlight, 0);
});

test("an already-aborted signal never reaches the worker", async () => {
  const w = new FakeWorker();
  const d = new BitmapDecoder(() => w, noMain);
  const ac = new AbortController();
  ac.abort();
  await assert.rejects(d.decode("x.png", {}, "low", ac.signal), (e: Error) => e.name === "AbortError");
  assert.equal(w.sent.length, 0);
});

test("a load error from the worker rejects with its message", async () => {
  const w = new FakeWorker();
  const d = new BitmapDecoder(() => w, noMain);
  const p = d.decode("missing.png", {}, "low", new AbortController().signal);
  w.reply({ id: w.lastGo().id, error: "missing.png 404" });
  await assert.rejects(p, /missing\.png 404/);
});

test("no Worker available: every job uses the old main-thread path", async () => {
  const calls: string[] = [];
  const main: Decode = async (url) => {
    calls.push(url);
    return fakeBitmap(url);
  };
  const d = new BitmapDecoder(() => undefined, main);
  const b = await d.decode("tile.webp", OPTS, "low", new AbortController().signal);
  assert.equal((b as unknown as { name: string }).name, "tile.webp");
  assert.deepEqual(calls, ["tile.webp"]);
  assert.deepEqual(d.stat, { worker: 0, main: 1 });
});

test("a worker that throws on creation falls back to the main thread", async () => {
  const main: Decode = async (url) => fakeBitmap(url);
  const d = new BitmapDecoder(() => {
    throw new Error("worker blocked");
  }, main);
  await d.decode("tile.webp", {}, "low", new AbortController().signal);
  assert.deepEqual(d.stat, { worker: 0, main: 1 });
});

test("a worker that dies redoes its waiting jobs on the main thread and stays off", async () => {
  const w = new FakeWorker();
  const calls: string[] = [];
  const main: Decode = async (url) => {
    calls.push(url);
    return fakeBitmap(url);
  };
  const d = new BitmapDecoder(() => w, main);
  const sig = new AbortController().signal;
  const p1 = d.decode("a.webp", {}, "low", sig);
  const p2 = d.decode("b.webp", {}, "low", sig);
  const warn = console.warn;
  console.warn = () => {};
  try {
    w.onerror?.(new Error("script failed to load"));
  } finally {
    console.warn = warn;
  }
  assert.equal(w.terminated, true);
  await p1;
  await p2;
  await d.decode("c.webp", {}, "low", sig);
  assert.deepEqual(calls, ["a.webp", "b.webp", "c.webp"]);
  assert.deepEqual(d.stat, { worker: 0, main: 3 });
  assert.equal(w.sent.filter((m) => m.t === "go").length, 2, "nothing new is sent to a dead worker");
});

// ---------- (G9.77) ไบต์ระหว่างโหลด: จอโหลดเปลี่ยนแมพรู้ว่าเน็ตยังมา ----------

test("G9.77 bytes the worker reports reach the caller and the decoder's byte clock; the job stays open until its bitmap", async () => {
  const w = new FakeWorker();
  let now = 100;
  const d = new BitmapDecoder(() => w, noMain, () => now);
  assert.equal(d.bytesAt, -Infinity);
  const seen: Array<[number, number]> = [];
  const p = d.decode("http://x/art/v64/stream-1.png", {}, "low", new AbortController().signal, (l, t) => seen.push([l, t]));
  const go = w.lastGo();
  now = 250;
  w.reply({ id: go.id, loaded: 400_000, total: 1_677_924 });
  assert.deepEqual(seen, [[400_000, 1_677_924]]);
  assert.equal(d.bytesAt, 250);
  assert.equal(d.inFlight, 1, "ไบต์ยังไม่ใช่คำตอบสุดท้าย");
  w.reply({ id: 999, loaded: 1, total: 2 });
  assert.equal(seen.length, 1, "งานที่ยกเลิกไปแล้ว/ไม่รู้จัก ไม่สนใจ");
  const b = fakeBitmap("stream-1");
  w.reply({ id: go.id, bitmap: b });
  assert.equal(await p, b);
  assert.equal(d.inFlight, 0);
});

test("G9.77 the main-thread fallback gets the same byte callback (no worker, or the worker broke mid-job)", async () => {
  const calls: Array<number> = [];
  const main: Decode = async (_u, _o, _p, _s, onBytes) => {
    onBytes?.(5, 10);
    return fakeBitmap("m");
  };
  let now = 7;
  const d = new BitmapDecoder(() => undefined, main, () => now);
  await d.decode("a", {}, "low", new AbortController().signal, (l) => calls.push(l));
  assert.deepEqual(calls, [5]);
  assert.equal(d.bytesAt, 7);
  const w = new FakeWorker();
  const d2 = new BitmapDecoder(() => w, main, () => (now = 9));
  const p = d2.decode("b", {}, "low", new AbortController().signal, (l) => calls.push(l));
  w.onerror?.({});
  await p;
  assert.deepEqual(calls, [5, 5], "งานที่ค้างทำใหม่ในเธรดหลัก ยังส่งไบต์ให้ผู้เรียก");
});

test("G9.77 the worker reads the body once through readCounted and posts progress no more than every PROGRESS_MS", () => {
  const src = readFileSync(new URL("../src/art/world/bitmap-worker.ts", import.meta.url), "utf8");
  assert.match(src, /return readCounted\(res, \(loaded, total\) => \{/);
  assert.match(src, /if \(t - sentAt < PROGRESS_MS \|\| signal\.aborted\) return;/);
  assert.doesNotMatch(src, /res\.blob\(\)/, "ไม่อ่านไฟล์ซ้ำ");
  // (G9.86) ไบต์ที่หน้าเกมดาวน์โหลดแล้ว: ถอดรหัสอย่างเดียว
  assert.match(src, /const blob = m\.blob \?\? \(await download\(m\.id, m\.url, m\.priority, ac\.signal\)\);/);
});

// (G9.86 · หัวหน้าสั่ง) ภาพแผนที่ทั้งแมพดาวน์โหลดร่วมกับมินิแมป (shared-bytes.ts) แล้วส่งไบต์ไปถอดรหัส
test("G9.86 decodeBlob sends the downloaded bytes to the worker (no url to fetch) with the same options, and resolves with its bitmap", async () => {
  const w = new FakeWorker();
  const d = new BitmapDecoder(() => w, noMain);
  const blob = { size: 1_160_000 } as unknown as Blob;
  const p = d.decodeBlob(blob, OPTS, new AbortController().signal);
  const go = w.lastGo();
  assert.equal(go.blob, blob);
  assert.equal(go.url, "");
  assert.deepEqual(go.opts, OPTS);
  const b = fakeBitmap("town-01");
  w.reply({ id: go.id, bitmap: b });
  assert.equal(await p, b);
  assert.deepEqual(d.stat, { worker: 1, main: 0 });
});

test("G9.86 decodeBlob: abort tells the worker to stop and rejects with AbortError; no worker or a dead one decodes the same bytes on the main thread", async () => {
  const g = globalThis as { createImageBitmap?: unknown };
  const prev = g.createImageBitmap;
  const made: { blob: unknown; opts: unknown }[] = [];
  g.createImageBitmap = (blob: unknown, opts: unknown) => {
    made.push({ blob, opts });
    return Promise.resolve(fakeBitmap("main"));
  };
  try {
    const w = new FakeWorker();
    const d = new BitmapDecoder(() => w, noMain);
    const ac = new AbortController();
    const p = d.decodeBlob({} as Blob, OPTS, ac.signal);
    const go = w.lastGo();
    ac.abort();
    await assert.rejects(p, { name: "AbortError" });
    assert.deepEqual(w.sent[w.sent.length - 1], { t: "stop", id: go.id });
    const blob = { size: 9 } as unknown as Blob;
    const q = d.decodeBlob(blob, OPTS, new AbortController().signal);
    w.onerror?.({});
    assert.equal(((await q) as unknown as { name: string }).name, "main");
    assert.deepEqual(made, [{ blob, opts: OPTS }], "เธรดถอดรหัสล่ม: ไบต์ชุดเดิมถอดในเธรดหลัก ไม่ดาวน์โหลดใหม่");
    const none = new BitmapDecoder(() => undefined, noMain);
    await none.decodeBlob(blob, {}, new AbortController().signal);
    assert.equal(made.length, 2);
    assert.deepEqual(none.stat, { worker: 0, main: 1 });
  } finally {
    g.createImageBitmap = prev;
  }
});

test("G9.86 bytes of a shared download count on the decoder's byte clock (map-change screen)", () => {
  let now = 5;
  const d = new BitmapDecoder(() => undefined, noMain, () => now);
  assert.equal(d.bytesAt, -Infinity);
  now = 42;
  d.heard();
  assert.equal(d.bytesAt, 42);
});

// (G9.88 ต่อ 4 · แชมป์ ทีม G 25 ธ.ค. 2026) ไบต์ครบก่อนถอดรหัส: หน้าเกมรู้ว่าไฟล์นี้ไม่ใช้เน็ตแล้ว (ช่องของไฟล์ที่เหลือของแมพใต้จอโหลด)
test("G9.88 ต่อ 4 the worker says when a file's bytes are all in, before decoding (not for bytes the page sent), and the main-thread path does the same", async () => {
  const src = readFileSync(new URL("../src/art/world/bitmap-worker.ts", import.meta.url), "utf8");
  assert.match(
    src,
    /const blob = m\.blob \?\? \(await download\([^)]*\)\);\s*(?:\/\/[^\n]*\n\s*)*if \(!m\.blob && !ac\.signal\.aborted\) scope\.postMessage\(\{ id: m\.id, loaded: blob\.size, total: blob\.size \}\);\s*const bitmap = await createImageBitmap\(blob, m\.opts\);/,
  );
  const { decodeOnMainThread } = await import("../src/art/world/bitmap-decode.ts");
  const g = globalThis as { fetch: typeof fetch; createImageBitmap?: unknown };
  const realFetch = g.fetch;
  const realCib = g.createImageBitmap;
  try {
    const order: string[] = [];
    // ไม่มี content-length: readCounted อ่านแบบ res.blob() ไม่ส่งความคืบหน้าระหว่างทาง
    g.fetch = (async () => new Response(new Uint8Array(12), { status: 200 })) as typeof fetch;
    g.createImageBitmap = async () => {
      order.push("decode");
      return fakeBitmap("main");
    };
    await decodeOnMainThread("/art/v71/x.png", {}, "low", new AbortController().signal, (l, t) => order.push(`${l}/${t}`));
    assert.deepEqual(order, ["12/12", "decode"], "บอกไบต์ครบก่อนถอดรหัส แม้ไม่รู้ขนาดล่วงหน้า");
  } finally {
    g.fetch = realFetch;
    if (realCib === undefined) delete g.createImageBitmap;
    else g.createImageBitmap = realCib;
  }
});

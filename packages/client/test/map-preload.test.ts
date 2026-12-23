// (G9.78) โหลดไฟล์ของแมพถัดไปล่วงหน้า · เจ้าของไฟล์: ทีม G (23 ธ.ค. 2026)
// เมือง→ทุ่งที่ 1.6 Mbps รอจอโหลด ~45–60 วินาที (ไฟล์จอแรกของทุ่ง ~7.3 MB) · อยู่ในเมืองสักพักแล้วไฟล์พวกนั้นรอในแคชของเบราว์เซอร์
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { MapPreloader, preloadTarget, PRELOAD_PARALLEL, PRELOAD_QUIET_MS, PRELOAD_URGENT_MS, type PreloadGate } from "../src/logic/map-preload.ts";
import { BitmapDecoder, type Decode, type DecodeReply, type DecodeRequest, type WorkerLike } from "../src/art/world/bitmap-decode.ts";
import { MapArt } from "../src/art/world/map-art.ts";

const src = (p: string) => readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8");
const flush = () => new Promise<void>((r) => setImmediate(r));

/** ตัวโหลดล่วงหน้ากับนาฬิกา/เน็ตปลอม: warm ค้างจนกว่าเทสต์จะสั่งจบ */
function rig(plan: readonly string[] = ["a", "b", "c"]) {
  let t = 0;
  let busy = false;
  let urgent = false;
  const warms: { url: string; signal: AbortSignal; done(n?: number): void; fail(): void }[] = [];
  const plans: string[] = [];
  const p = new MapPreloader(
    {
      busy: () => busy,
      urgent: () => urgent,
      plan: async (to, from) => {
        plans.push(`${from}>${to}`);
        return plan;
      },
      warm: (url, signal) =>
        new Promise<number>((resolve, reject) => {
          signal.addEventListener("abort", () => reject(new Error("abort")), { once: true });
          warms.push({ url, signal, done: (n = 100) => resolve(n), fail: () => reject(new Error("404")) });
        }),
    },
    () => t,
  );
  return {
    p,
    warms,
    plans,
    set busy(v: boolean) {
      busy = v;
    },
    set urgent(v: boolean) {
      urgent = v;
    },
    /** เดินนาฬิกา ms แล้วเรียก tick · target null = ไม่มีแมพเป้า */
    async step(ms: number, here = "town-01", target: string | null = "meadow-01") {
      t += ms;
      p.tick(here, target ?? undefined);
      await flush();
    },
  };
}

test("G9.78 preload waits until this map has been quiet for a second, then fetches two files at a time in plan order", async () => {
  const r = rig();
  r.busy = true;
  await r.step(0);
  await r.step(5000);
  assert.equal(r.warms.length, 0, "แมพนี้ยังโหลดของอยู่ = ไม่เริ่ม");
  r.busy = false;
  await r.step(16);
  await r.step(PRELOAD_QUIET_MS - 100);
  assert.equal(r.warms.length, 0, "ว่างยังไม่ครบวินาที");
  await r.step(200);
  assert.deepEqual(r.warms.map((w) => w.url), ["a", "b"], `ทีละ ${PRELOAD_PARALLEL} ไฟล์`);
  assert.equal(PRELOAD_PARALLEL, 2);
  await r.step(16);
  assert.equal(r.warms.length, 2);
  r.warms[0]!.done(1234);
  await flush();
  await r.step(16);
  assert.deepEqual(r.warms.map((w) => w.url), ["a", "b", "c"], "ไฟล์จบแล้วเริ่มไฟล์ถัดไปทันทีถ้ายังว่าง");
  assert.deepEqual(r.plans, ["town-01>meadow-01"], "วางแผนครั้งเดียวต่อเส้นทาง");
  const s = r.p.stats();
  assert.equal(s.route, "town-01>meadow-01");
  assert.equal(s.done, 1);
  assert.equal(s.bytes, 1234);
  assert.deepEqual(s.current, ["b", "c"]);
});

test("G9.78 preload: files already running keep going when this map gets busy, but no new file starts until it is quiet again", async () => {
  const r = rig();
  await r.step(0);
  await r.step(PRELOAD_QUIET_MS);
  assert.equal(r.warms.length, 2);
  r.busy = true;
  await r.step(16);
  assert.equal(r.warms[0]!.signal.aborted, false, "เซิร์ฟเวอร์ไม่รับขอต่อกลางไฟล์: ไม่หยุดเพราะแค่มีไฟล์รอบจอ");
  r.warms[0]!.done();
  r.warms[1]!.done();
  await flush();
  await r.step(3000);
  assert.equal(r.warms.length, 2, "ยังไม่ว่าง ไม่เริ่มไฟล์ใหม่");
  r.busy = false;
  await r.step(16);
  await r.step(PRELOAD_QUIET_MS);
  assert.deepEqual(r.warms.map((w) => w.url), ["a", "b", "c"]);
});

test("G9.78 preload stops the running files when something on screen has waited too long, and fetches them again later", async () => {
  const r = rig();
  await r.step(0);
  await r.step(PRELOAD_QUIET_MS);
  r.urgent = true;
  r.busy = true;
  await r.step(16);
  await r.step(PRELOAD_URGENT_MS - 100);
  assert.equal(r.warms[0]!.signal.aborted, false, "รอแป๊บเดียว (ถามซ้ำแบบ 304) ไม่หยุด");
  await r.step(200);
  assert.ok(r.warms.every((w) => w.signal.aborted), "ของในจอรอนาน = หยุด");
  assert.equal(r.p.stats().stopped, 2);
  r.urgent = false;
  r.busy = false;
  await r.step(16);
  await r.step(PRELOAD_QUIET_MS);
  assert.deepEqual(r.warms.map((w) => w.url), ["a", "b", "a", "b"], "ไฟล์ที่หยุดกลางทางยังไม่ได้ ขอใหม่");
});

test("G9.78 preload: changing target or walking into another map cancels the running files; arriving at the target lets them finish", async () => {
  const r = rig();
  await r.step(0);
  await r.step(PRELOAD_QUIET_MS);
  await r.step(16, "town-01", "bell-pines-01");
  assert.ok(r.warms.every((w) => w.signal.aborted), "เปลี่ยนเป้า = หยุด");
  await r.step(PRELOAD_QUIET_MS, "town-01", "bell-pines-01");
  assert.equal(r.warms.length, 4);
  await r.step(16, "bell-pines-01", "town-01");
  assert.ok(r.warms.slice(2).every((w) => !w.signal.aborted), "มาถึงแมพเป้า: จอแรกของแมพนี้ต้องใช้ไฟล์เหล่านี้ โหลดต่อ");
  assert.equal(r.p.stats().route, "bell-pines-01>town-01");
  r.p.stop();
  assert.ok(r.warms.every((w) => w.signal.aborted), "ฉากปิด = หยุดทั้งหมด");
  await r.step(16, "bell-pines-01", null);
  assert.equal(r.p.stats().route, null);
});

test("G9.78 preload: no target or already on it = nothing; a file that failed is not asked again in this session", async () => {
  const r = rig(["a", "b"]);
  await r.step(0, "town-01", null);
  await r.step(PRELOAD_QUIET_MS * 3, "town-01", null);
  await r.step(16, "meadow-01", "meadow-01");
  assert.equal(r.warms.length, 0);
  await r.step(16);
  await r.step(PRELOAD_QUIET_MS);
  r.warms[0]!.fail();
  r.warms[1]!.done();
  await flush();
  await r.step(16);
  await r.step(PRELOAD_QUIET_MS);
  assert.deepEqual(r.warms.map((w) => w.url), ["a", "b"]);
  const s = r.p.stats();
  assert.equal(s.failed, 1);
  assert.equal(s.done, 1);
  assert.deepEqual(s.current, []);
});

const TOWN_GATES: PreloadGate[] = [
  { x: 6060, y: 550, to: "meadow-01" },
  { x: 300, y: 2000, to: null },
];
const MEADOW_GATES: PreloadGate[] = [
  { x: 5500, y: 3990, to: "town-01" },
  { x: 7500, y: 1200, to: "bell-pines-01" },
];

test("G9.78 preloadTarget: town = meadow; a journey = its next map; elsewhere the gate being walked to or stood near", () => {
  assert.equal(preloadTarget("town-01", { x: 100, y: 100 }, { gates: TOWN_GATES }), "meadow-01", "ในเมือง = ทุ่งเสมอ");
  assert.equal(preloadTarget("town-01", undefined, { gates: TOWN_GATES, journeyTo: "bell-pines-01" }), "bell-pines-01", "นำทางอยู่ = แมพถัดไป");
  assert.equal(preloadTarget("meadow-01", { x: 5500, y: 3808 }, { gates: MEADOW_GATES }), "town-01", "ยืนใกล้ประตูเมือง");
  assert.equal(preloadTarget("meadow-01", { x: 3000, y: 2000 }, { gates: MEADOW_GATES }), undefined, "ไม่ใกล้ประตูไหน");
  assert.equal(preloadTarget("meadow-01", { x: 3000, y: 2000 }, { gates: MEADOW_GATES, heading: { x: 7450, y: 1250 } }), "bell-pines-01", "คลิกเดินไปประตู");
  assert.equal(preloadTarget("meadow-01", { x: 3000, y: 2000 }, { gates: MEADOW_GATES, journeyTo: "meadow-01" }), undefined, "ขาที่จบในแมพนี้แล้ว");
  assert.equal(preloadTarget(undefined, { x: 0, y: 0 }, { gates: TOWN_GATES }), undefined);
});

class FakeWorker implements WorkerLike {
  sent: DecodeRequest[] = [];
  onmessage: ((ev: { data: DecodeReply }) => void) | null = null;
  onerror: ((ev: unknown) => void) | null = null;
  postMessage(msg: DecodeRequest): void {
    this.sent.push(msg);
  }
  reply(r: DecodeReply): void {
    this.onmessage?.({ data: r });
  }
}
const noMain: Decode = () => Promise.reject(new Error("ไม่ควรถอดในเธรดหลัก"));

test("G9.78 BitmapDecoder.warm: download-only job in the worker, not counted as a decode and not moving the loading-screen byte clock", async () => {
  const w = new FakeWorker();
  const d = new BitmapDecoder(() => w, noMain, () => 42);
  const p = d.warm("http://x/art/v64/ground/5-5.webp", new AbortController().signal, () => Promise.reject(new Error("ไม่ควรใช้ทางสำรอง")));
  const msg = w.sent[0];
  assert.deepEqual(msg, { t: "warm", id: (msg as { id: number }).id, url: "http://x/art/v64/ground/5-5.webp" });
  assert.equal(d.inFlight, 0, "ไม่นับเป็นงานถอดรหัส (จอโหลดไม่รอ)");
  assert.equal(d.warmInFlight, 1);
  w.reply({ id: (msg as { id: number }).id, loaded: 10, total: 100 });
  assert.equal(d.bytesAt, -Infinity, "ไม่ขยับนาฬิกาไบต์ของจอโหลด");
  w.reply({ id: (msg as { id: number }).id, warmed: 231276 });
  assert.equal(await p, 231276);
  assert.equal(d.warmInFlight, 0);
  assert.deepEqual(d.stat, { worker: 0, main: 0 });
});

test("G9.78 BitmapDecoder.warm: abort sends stop and rejects; errors reject; no worker or a worker crash = main-thread fallback", async () => {
  const w = new FakeWorker();
  const d = new BitmapDecoder(() => w, noMain);
  const ac = new AbortController();
  const p = d.warm("u1", ac.signal);
  ac.abort();
  await assert.rejects(p, { name: "AbortError" });
  assert.deepEqual(w.sent.at(-1), { t: "stop", id: (w.sent[0] as { id: number }).id });
  const bad = d.warm("u2", new AbortController().signal);
  w.reply({ id: (w.sent.at(-1) as { id: number }).id, error: "u2 404" });
  await assert.rejects(bad, /404/);

  const fellBack: string[] = [];
  const fallback = async (url: string) => {
    fellBack.push(url);
    return 7;
  };
  const w2 = new FakeWorker();
  const d2 = new BitmapDecoder(() => w2, noMain);
  const pending = d2.warm("u3", new AbortController().signal, fallback);
  w2.onerror?.(new Event("error"));
  assert.equal(await pending, 7, "เธรดล่ม: ทำในเธรดหลักแทน");
  const d3 = new BitmapDecoder(() => undefined, noMain);
  assert.equal(await d3.warm("u4", new AbortController().signal, fallback), 7);
  assert.deepEqual(fellBack, ["u3", "u4"]);
});

/** MapArt สร้างใน node ไม่ได้ (import.meta.env) จึงตั้งค่าภายในตรง ๆ แบบ map-art-order.test.ts + โหมดวางแผน */
function planArt(opts: { paintedInGround?: boolean } = {}) {
  const art = Object.create(MapArt.prototype) as MapArt & Record<string, unknown>;
  const tiles = Array.from({ length: 48 }, (_, i) => {
    const c = i % 8, r = Math.floor(i / 8);
    return { file: `ground/${c}-${r}.webp`, x: c * 960, y: r * 720, worldWidth: 960, worldHeight: 720 };
  });
  const sprite = (file: string, x: number, y: number, w: number, h: number) => ({
    spec: { file, worldWidth: w, worldHeight: h, layer: "deck" }, left: x, top: y, right: x + w, bottom: y + h,
  });
  const deck = [sprite("stream-2.png", 5000, 3500, 900, 500), sprite("bridge.png", 6500, 3700, 400, 300), sprite("far.png", 200, 200, 300, 300)];
  const planned = new Map<string, number>([["/art/v71/map/meadow-01.webp", 1], ["prop-shadow.png", 1]]);
  Object.assign(art, {
    layout: { id: "meadow-01", paintedInGround: !!opts.paintedInGround },
    manifest: { width: 7680, height: 4320, tiles, sprites: {}, shadow: { file: "prop-shadow.png" }, minimap: { file: "minimap.png" } },
    base: "/art/v64/",
    groundPicture: "/art/v71/map/meadow-01.webp",
    planned,
    queue: new Map(), pending: new Map(), cache: new Map(), aborts: new Map(), partial: new Map(),
    decodeSize: new Map(), sheetFiles: new Set(),
    water: [], deck, depth: [], actors: [],
    stat: { loads: 0, releases: 0, failures: 0, tilesShown: 0, tilesFallback: 0, propsDrawn: 0, redecodes: 0 },
    disposed: false, focus: false, batching: false,
  });
  return art;
}

test("G9.78 MapArt plan mode lists the arrival files without loading: on-screen first, then near files; the boot-time ground picture is left out", () => {
  const files = planArt().plannedFiles({ x: 5500, y: 3808 }, { width: 1697, height: 954 });
  const urls = files.map((f) => f.url);
  const inView = files.filter((f) => f.inView).map((f) => f.url);
  assert.deepEqual(
    [...inView].sort(),
    ["/art/v64/ground/4-4.webp", "/art/v64/ground/5-4.webp", "/art/v64/ground/6-4.webp", "/art/v64/ground/4-5.webp", "/art/v64/ground/5-5.webp", "/art/v64/ground/6-5.webp", "/art/v64/stream-2.png", "/art/v64/prop-shadow.png"].sort(),
  );
  assert.ok(urls.indexOf("/art/v64/ground/7-4.webp") > inView.length - 1, "ชิ้นรอบจอหลังของในจอ");
  assert.ok(urls.includes("/art/v64/bridge.png"), "ของรอบจอ (ใช้ไม่นานหลังจอเปิด)");
  assert.ok(!urls.includes("/art/v64/far.png"), "ของไกลไม่โหลด");
  assert.ok(!urls.some((u) => u.includes("meadow-01.webp")), "ภาพพื้นรวมโหลดไว้ตั้งแต่เข้าเกม");
  const firstNear = files.findIndex((f) => !f.inView);
  assert.ok(files.slice(firstNear).every((f) => !f.inView), "ไม่สลับกัน");
});

test("G9.78 MapArt plan mode: a painted map (town) plans its one painting as the arrival file", () => {
  const files = planArt({ paintedInGround: true }).plannedFiles({ x: 960, y: 540 }, { width: 1697, height: 954 });
  assert.deepEqual(files.map((f) => [f.url, f.inView]), [["/art/v71/map/meadow-01.webp", true], ["/art/v64/prop-shadow.png", true]]);
});

test("G9.78 wiring: the world preloads through the decode worker, off unless ?preload=1 and off on data saver; the scene feeds it every frame", () => {
  const world = src("art/world/world.ts");
  assert.match(world, /new MapPreloader\(/);
  assert.match(world, /sharedBitmapDecoder\(\)\.warm\(url, signal\)/);
  assert.match(world, /const PRELOAD_OFF = typeof location === "undefined" \|\| new URLSearchParams\(location\.search\)\.get\("preload"\) !== "1";/, "ปิดไว้ก่อน (หัวหน้า 23 ธ.ค.)");
  assert.match(world, /saveData === true/);
  assert.match(world, /"meadow-01": \[youngleafAtlasUrl\]/);
  assert.match(world, /__upclassPreload/);
  const scene = src("scenes/FieldScene.ts");
  assert.match(scene, /this\.world\.preloadNext\(this\.mapId \|\| undefined, target\)/);
  const worker = src("art/world/bitmap-worker.ts");
  assert.match(worker, /m\.t === "warm"/);
  assert.match(worker, /priority: "low"/);
});

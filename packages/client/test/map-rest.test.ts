// (G9.88 · เจ้าของสั่ง 24 ธ.ค. 2026) "โหลดทุกอย่างของแมพนั้นให้เสร็จก่อน แล้วค่อยให้เข้า"
// ไฟล์ที่เหลือของแมพ (นอกจอและแถบรอบจอ) ดาวน์โหลดเป็นไบต์เข้าแคชของเบราว์เซอร์ใต้จอโหลด หลังของในจอครบ
// ใกล้กล้องก่อน · ไม่ถอดรหัส (หน่วยความจำไม่โต) · จอโหลดรอไม่เกิน 20 วินาที (FieldScene.coverRest) ที่เหลือโหลดต่อหลังจอเปิด
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { MapArt, downloadBytes } from "../src/art/world/map-art.ts";

const src = (p: string) => readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8");

type Rect = { x: number; y: number; width: number; height: number };
type Sprite = { file: string; x: number; y: number; w: number; h: number };
type Fetch = { url: string; signal: AbortSignal; bytes(loaded: number, total: number): void; ok(): void; fail(): void };

/** ทุ่ง v64: 8 × 6 ชิ้น ชิ้นละ 960 × 720 (แบบ map-art-order.test.ts) */
const MEADOW_TILES = Array.from({ length: 48 }, (_, i) => {
  const c = i % 8, r = Math.floor(i / 8);
  return { file: `ground/${c}-${r}.webp`, x: c * 960, y: r * 720, worldWidth: 960, worldHeight: 720 };
});
/** จุดมาถึงจากเมือง จอ 1366 × 768 ที่ซูม 100% */
const ARRIVAL: Rect = { x: 4652, y: 3331, width: 1697, height: 954 };
const STREAM = { file: "stream-2.png", x: 5000, y: 3500, w: 900, h: 500 }; // ในจอ
const STUMP = { file: "stump.png", x: 6400, y: 3600, w: 100, h: 100 }; // แถบรอบจอ (ห่าง 51)
const BRIDGE = { file: "bridge.png", x: 6700, y: 3700, w: 400, h: 300 }; // ห่าง 351
const TOWER = { file: "tower.png", x: 100, y: 100, w: 300, h: 500 }; // มุมแมพ
const url = (f: string) => `/art/v64/${f}`;

/** MapArt ตั้งค่าภายในตรง ๆ (สร้างใน node ไม่ได้) · start() = ตัวโหลดภาพ จดไว้ · fetchBytes = ไฟล์ที่เหลือ ควบคุมเองได้ */
function fakeArt(opts: { sprites?: Sprite[]; paintedInGround?: boolean } = {}) {
  const art = Object.create(MapArt.prototype) as MapArt & Record<string, unknown>;
  const started: string[] = [];
  const pending = new Map<string, number>();
  const cache = new Map<string, { bitmap?: object; failed?: boolean; bytes: number }>();
  const fetches: Fetch[] = [];
  const deck = (opts.sprites ?? []).map((s) => ({
    spec: { file: s.file, worldWidth: s.w, worldHeight: s.h, layer: "deck" },
    left: s.x, top: s.y, right: s.x + s.w, bottom: s.y + s.h,
  }));
  Object.assign(art, {
    layout: { id: "meadow-01", paintedInGround: !!opts.paintedInGround },
    base: "/art/v64/",
    manifest: { width: 7680, height: 4320, tiles: MEADOW_TILES, sprites: Object.fromEntries((opts.sprites ?? []).map((s) => [s.file, { file: s.file }])), shadow: { file: "prop-shadow.png" }, minimap: { file: "minimap.png" } },
    groundPicture: "/art/v71/map/meadow-01.webp",
    queue: new Map(), pending, cache,
    aborts: new Map(), partial: new Map(), frameNeed: new Map(), cutOnce: new Set(), decodeSize: new Map(), sheetFiles: new Set(),
    water: [], deck, depth: [], actors: [],
    stat: { loads: 0, releases: 0, failures: 0, tilesShown: 0, tilesFallback: 0, propsDrawn: 0, redecodes: 0 },
    disposed: false, focus: false, entry: false, leaving: false, batching: false,
    startedPri: new Map(), stillFrames: 0, ringFrom: 0, openedAt: 0, picturesOpen: false,
    scale: () => 1, // (G18.87) ประตูวางแผนอ่านสเกลถอดรหัสทุกเฟรม
    start(file: string) {
      pending.set(file, started.length);
      started.push(file);
    },
    fetchBytes(u: string, signal: AbortSignal, onBytes: (loaded: number, total: number) => void) {
      return new Promise<void>((resolve, reject) => {
        signal.addEventListener("abort", () => reject(new Error("aborted")));
        fetches.push({ url: u, signal, bytes: onBytes, ok: resolve, fail: () => reject(new Error("404")) });
      });
    },
  });
  /** ตัวโหลดภาพถอดไฟล์เสร็จ แล้วเริ่มคิวต่อ */
  const finish = (files: Iterable<string>) => {
    for (const f of [...files]) {
      pending.delete(f);
      cache.set(f, { bitmap: {}, bytes: 0 });
    }
    (art as unknown as { pump(): void }).pump();
  };
  const running = () => fetches.filter((f) => !f.signal.aborted && !(f as { over?: boolean }).over);
  /** ไฟล์ที่เหลือหนึ่งไฟล์จบ (มา / พลาด) แล้วรอให้ finally ทำงาน */
  const settle = async (f: Fetch, ok = true) => {
    (f as { over?: boolean }).over = true;
    if (ok) f.ok();
    else f.fail();
    for (let i = 0; i < 5; i++) await Promise.resolve();
  };
  return { art, started, pending, cache, fetches, finish, running, settle };
}

/** จอโหลดขึ้น ของในจอ (6 ชิ้นพื้น + ของในจอ) ครบแล้ว · entry = จอแรกตอนเข้าเกม */
function viewReady(entry: boolean, sprites: Sprite[] = [STREAM, STUMP, BRIDGE, TOWER]) {
  const r = fakeArt({ sprites });
  r.art.setFocus(true, entry);
  r.art.update(ARRIVAL);
  (r.art as unknown as { stat: { tilesShown: number } }).stat.tilesShown = 6;
  for (let i = 0; i < 3; i++) r.finish([...r.pending.keys()]);
  r.started.length = 0;
  return r;
}

test("G9.88 MapArt.restItems: the first call (view ready) lists every other tile and sprite of the map and starts the 4 nearest; the first screen leaves the band to it", () => {
  const { art, fetches, pending } = viewReady(true);
  assert.equal(pending.size, 0, "จอแรก: แถบรอบจอรอจอเปิด ตัวโหลดภาพไม่มีอะไรโหลด");
  assert.equal(fetches.length, 0, "ยังไม่ถูกเรียก = ยังไม่เริ่ม");
  const first = art.restItems();
  // 48 ชิ้นพื้น − 6 ในจอ (ถอดแล้ว) + ตอไม้ สะพาน หอ · ไม่นับภาพพื้นรวม มินิแมป เงา และของในจอ (ลำธาร)
  assert.deepEqual(first, { done: 0, total: 45 });
  // ใกล้กล้องก่อน: ตอไม้ 51 · สะพาน 351 · 7-4 7-5 ห่าง 371
  assert.deepEqual(fetches.map((f) => f.url), ["stump.png", "bridge.png", "ground/7-4.webp", "ground/7-5.webp"].map(url));
  art.restItems();
  assert.equal(fetches.length, 4, "เรียกทุกเฟรม: ไม่เริ่มซ้ำ ไม่เกิน 4 ไฟล์");
});

test("G9.88 MapArt.restItems: under a map-change screen the band is the screen's own count, so it is not in the list", () => {
  const { art, fetches } = viewReady(false);
  assert.deepEqual(art.restItems(), { done: 0, total: 44 }, "ไม่นับตอไม้ (แถบรอบจอ จอนับเองแล้ว)");
  assert.equal(fetches[0]!.url, url("bridge.png"));
});

test("G9.88 MapArt.restItems: bytes count as a fraction, a failed file counts as done, the next nearest starts, and the count never goes back", async () => {
  const { art, fetches, settle } = viewReady(true);
  art.restItems();
  const [stump, bridge, t74] = fetches as [Fetch, Fetch, Fetch, Fetch];
  bridge.bytes(50, 100);
  assert.deepEqual(art.restItems(), { done: 0.5, total: 45 });
  t74.bytes(10, 0); // ไม่รู้ขนาด (ไม่มี content-length): ไม่นับเศษ
  await settle(stump, false);
  assert.deepEqual(art.restItems(), { done: 1.5, total: 45 }, "ไฟล์พลาดนับว่าเสร็จ: จอไม่รอไฟล์เสีย");
  assert.equal(fetches.length, 5, "ช่องว่าง 1 ช่อง: ไฟล์ใกล้ถัดไปเริ่ม");
  assert.equal(fetches[4]!.url, url("ground/4-3.webp"), "แถว 3 ห่าง 451");
  art.setLeaving(true);
  assert.ok(fetches.every((f) => f.signal.aborted || f === stump), "ตั๋วย้ายแมพมา: ไฟล์ที่เหลือหยุด");
  assert.deepEqual(art.restItems(), { done: 1.5, total: 45 }, "เศษที่ยกเลิกไม่ทำให้ตัวเลขถอยหลัง");
  assert.equal(fetches.length, 5, "ระหว่างออกจากแมพไม่เริ่มอะไร");
});

test("G9.88 MapArt.restItems: a file the picture loader decoded meanwhile is done; nothing left (all decoded, or a map drawn as one picture) = done equals total", () => {
  const { art, fetches, cache } = viewReady(true, [STREAM]);
  for (const t of MEADOW_TILES) cache.set(t.file, { bitmap: {}, bytes: 0 });
  assert.deepEqual(art.restItems(), { done: 0, total: 0 });
  assert.equal(fetches.length, 0);
  const one = fakeArt({ paintedInGround: true });
  assert.deepEqual(one.art.restItems(), { done: 0, total: 0 });
  const two = viewReady(true, [STREAM]);
  assert.deepEqual(two.art.restItems(), { done: 0, total: 42 });
  two.cache.set("ground/0-0.webp", { bitmap: {}, bytes: 0 });
  two.cache.set("ground/1-0.webp", { failed: true, bytes: 0 });
  assert.deepEqual(two.art.restItems(), { done: 2, total: 42 });
});

test("G9.88 MapArt: after the open the rest goes on two at a time, only while no picture the player needs is loading; walking cancels rest files under half in, standing still lets them finish", async () => {
  const { art, fetches, pending, finish, running, settle } = viewReady(true);
  art.restItems();
  art.setFocus(false);
  const inner = art as unknown as { ringFrom: number; queue: Map<string, unknown> };
  inner.ringFrom = Infinity; // ไฟล์รอบจอยังไม่เริ่ม (ไม่ถึง 300 ms)
  art.update(ARRIVAL);
  assert.ok(inner.queue.size > 0, "ไฟล์รอบจอรอคิว");
  assert.equal(running().length, 4, "ยืนอยู่: ไฟล์ที่เหลือที่กำลังโหลดโหลดต่อ");
  await settle(fetches[0]!);
  art.update(ARRIVAL);
  assert.equal(fetches.length, 4, "ภาพรอบจอรออยู่: ไม่เริ่มไฟล์ที่เหลือใหม่");
  // ไฟล์รอบจอทั้งหมดโหลดเสร็จ (ตัวโหลดภาพ) = ไม่มีภาพที่ต้องใช้รอ
  inner.ringFrom = 0;
  for (let i = 0; i < 12; i++) {
    finish([...pending.keys()]);
    art.update(ARRIVAL);
  }
  const ringDone = fetches.length;
  for (const f of running()) await settle(f);
  art.update(ARRIVAL);
  assert.equal(running().length, 2, "หลังจอเปิด ไม่มีภาพรอ: ไฟล์ที่เหลือ 2 ไฟล์พร้อมกัน");
  assert.ok(fetches.length > ringDone);
  // เดิน และมีภาพในจอกำลังโหลด: ไฟล์ที่เหลือที่มาไม่ถึงครึ่งหลีกทาง ไฟล์ที่เกินครึ่งโหลดต่อ
  const [a, b] = running() as [Fetch, Fetch];
  a.bytes(60, 100);
  pending.set("ground/9-9.webp", 1);
  for (let x = 2; x <= 20; x += 2) art.update({ ...ARRIVAL, x: ARRIVAL.x - x });
  assert.equal(b.signal.aborted, true, "ไม่ถึงครึ่ง = ยกเลิก คืนเข้ากอง");
  assert.equal(a.signal.aborted, false, "เกินครึ่ง = โหลดต่อ");
  const again = fetches.length;
  pending.delete("ground/9-9.webp");
  for (let i = 0; i < 40; i++) art.update({ ...ARRIVAL, x: ARRIVAL.x - 20 });
  assert.ok(fetches.length > again, "ว่างแล้ว: ไฟล์ที่เหลือเริ่มต่อ");
  const left = (art as unknown as { rest: { left: Set<string> } }).rest.left;
  assert.ok(left.has(b.url.slice(url("").length)) || fetches.slice(again).some((f) => f.url === b.url), "ไฟล์ที่ยกเลิกกลับเข้ากอง");
});

test("G9.88 MapArt: when the screen opened before the rest was asked for (time cap), the rest starts once the pictures around the view are in", () => {
  const { art, fetches, pending, finish, running } = viewReady(true);
  art.setFocus(false);
  (art as unknown as { openedAt: number }).openedAt = -1e9; // ครบ 10 วินาทีหลังจอเปิด = picturesFree
  art.update(ARRIVAL);
  assert.equal(fetches.length, 0, "ไฟล์รอบจอรอคิว: ไฟล์ที่เหลือยังไม่เริ่ม");
  assert.ok((art as unknown as { rest?: unknown }).rest, "รายการไฟล์ที่เหลือตั้งแล้ว");
  (art as unknown as { ringFrom: number }).ringFrom = 0;
  for (let i = 0; i < 12; i++) {
    finish([...pending.keys()]);
    art.update(ARRIVAL);
  }
  assert.equal(running().length, 2, "ภาพรอบจอมาครบ: ไฟล์ที่เหลือเริ่ม 2 ไฟล์");
});

test("G9.88 downloadBytes reads the whole file into the browser cache, reports bytes as they arrive, and a bad status is a failure", async () => {
  const realFetch = globalThis.fetch;
  try {
    const seen: [number, number][] = [];
    let asked: RequestInit | undefined;
    globalThis.fetch = (async (_u: string, init?: RequestInit) => {
      asked = init;
      return new Response(new Uint8Array(10), { status: 200, headers: { "content-length": "10" } });
    }) as typeof fetch;
    await downloadBytes("/art/v64/ground/0-0.webp", new AbortController().signal, (l, t) => seen.push([l, t]));
    assert.deepEqual(seen.at(-1), [10, 10]);
    assert.equal((asked as { priority?: string }).priority, "low", "ไม่แย่งไฟล์ที่ต้องใช้ตอนนี้");
    globalThis.fetch = (async () => new Response("", { status: 404 })) as typeof fetch;
    await assert.rejects(downloadBytes("/x.webp", new AbortController().signal, () => {}));
  } finally {
    globalThis.fetch = realFetch;
  }
});

test("G9.88 world: mapRestItems hands the map art's rest count to the loading screen, and the art reports it in its stats", () => {
  const world = src("art/world/world.ts");
  assert.match(world, /mapRestItems\(\): \{ done: number; total: number \} \{\s*return this\.props\?\.art\?\.restItems\(\) \?\? \{ done: 0, total: 0 \};/);
  const art = src("art/world/map-art.ts");
  assert.match(art, /rest: \{ done: this\.rest\.done\.size, total: this\.rest\.total, inflight: this\.rest\.inflight\.size \}/);
  const scene = src("scenes/FieldScene.ts");
  assert.match(scene, /if \(!viewReady\) return 0;[\s\S]*?this\.world\.mapRestItems\?\.\(\)/, "จอเรียกหลังของในจอครบเท่านั้น");
});

// (G9.88 ต่อ 4 · แชมป์ ทีม G 25 ธ.ค. 2026 · หัวหน้าสั่ง) ใต้จอโหลด ไฟล์ของตัวโหลดภาพที่ไบต์ครบแล้ว (เหลือแต่ถอดรหัส ไม่ใช้เน็ต)
// ไม่กินช่องของไฟล์ที่เหลือ · เดิม: ไฟล์รอบจอ 3 ไฟล์ที่ตัวโหลดภาพถือไว้ = ไฟล์ที่เหลือได้ช่องเดียว
test("G9.88 ต่อ 4 under the screen a picture-loader file whose bytes are all in (only decoding) leaves its rest slot free; files still receiving bytes keep theirs", () => {
  const { art, fetches, pending } = viewReady(true);
  const inner = art as unknown as { bytesIn?: Set<string> };
  for (const f of ["ground/2-3.webp", "ground/2-4.webp", "ground/3-3.webp"]) pending.set(f, 1);
  art.restItems();
  assert.equal(fetches.length, 1, "ตัวโหลดภาพรับไบต์อยู่ 3 ไฟล์: ไฟล์ที่เหลือ 4 − 3 = 1");
  inner.bytesIn = new Set(["ground/2-3.webp", "ground/2-4.webp"]);
  art.update(ARRIVAL);
  assert.equal(fetches.length, 3, "2 ไฟล์ไบต์ครบ กำลังถอดรหัส: ไฟล์ที่เหลือได้ 3 ช่อง (รับไบต์พร้อมกันยังไม่เกิน 4)");
  inner.bytesIn.add("ground/3-3.webp");
  art.update(ARRIVAL);
  assert.equal(fetches.length, 4, "ไม่เกิน REST_SLOTS แม้ตัวโหลดภาพเหลือแต่ถอดรหัสทั้งหมด");
  // หลังจอเปิด กติกาเดิม: ตัวโหลดภาพถือไฟล์อยู่ (ถอดรหัสก็นับ) = ไม่เริ่มไฟล์ที่เหลือใหม่
  art.setFocus(false);
  for (const f of fetches) (f as { over?: boolean }).over = true;
  art.update(ARRIVAL);
  assert.equal(fetches.length, 4);
});

test("G9.88 ต่อ 4 MapArt marks a file all-bytes-in from the decoder's byte report, and forgets it when the file ends, restarts, is released or the map goes", () => {
  const art = src("art/world/map-art.ts");
  assert.match(art, /if \(total > 0 && loaded >= total\) \(this\.bytesIn \?\?= new Set\(\)\)\.add\(file\);/);
  assert.match(art, /this\.pending\.set\(file, ticket\);\s*this\.bytesIn\?\.delete\(file\);/, "เริ่มไฟล์ใหม่ (ถอดใหม่) ไม่ใช้สถานะเก่า");
  assert.match(art, /this\.pending\.delete\(file\);\s*this\.partial\.delete\(file\);\s*this\.bytesIn\?\.delete\(file\);\s*\}\s*this\.pump\(\);/);
  assert.match(art, /this\.partial\.clear\(\);\s*this\.bytesIn\?\.clear\(\);/);
  assert.match(art, /let slots = REST_SLOTS - this\.receiving\(\);/);
});

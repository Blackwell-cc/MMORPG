// (G9.116) ภาพแมพที่โหลดพลาดขอใหม่เองหลัง 1 3 8 วินาที ทีละไม่เกิน 2 ไฟล์ · ครบแล้วเลิก · ระหว่างจอโหลดไม่ยุ่ง (จอโหลดขอใหม่เอง)
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { MapArt } from "../src/art/world/map-art.ts";

const VIEW = { x: 0, y: 0, width: 1920, height: 720 };
const TILES = Array.from({ length: 4 }, (_, i) => ({ file: `ground/${i}.webp`, x: i * 480, y: 0, worldWidth: 480, worldHeight: 720 }));

/** MapArt สร้างใน node ไม่ได้ จึงตั้งค่าภายในตรง ๆ (แบบ map-art-order.test.ts) · start() จดชื่อแทนการโหลดจริง */
function fakeArt(manifest = true) {
  const art = Object.create(MapArt.prototype) as any;
  const started: string[] = [];
  Object.assign(art, {
    layout: { id: "meadow-01", paintedInGround: false },
    manifest: manifest ? { width: 1920, height: 720, tiles: TILES, sprites: {}, shadow: { file: "shadow.png" }, minimap: { file: "minimap.png" } } : undefined,
    groundPicture: "whole.webp",
    queue: new Map(), pending: new Map(), cache: new Map(), aborts: new Map(), partial: new Map(), frameNeed: new Map(), cutOnce: new Set(), decodeSize: new Map(), sheetFiles: new Set(),
    water: [], deck: [], depth: [], actors: [], startedPri: new Map(), stillFrames: 0, ringFrom: 0, scale: () => 1,
    stat: { loads: 0, releases: 0, failures: 0, tilesShown: 0, tilesFallback: 0, propsDrawn: 0, redecodes: 0, plans: 0 },
    disposed: false, focus: false, batching: false, leaving: false, manifestFailed: false, rest: {},
    pumpRest() {},
    start(file: string) { this.pending.set(file, 1); started.push(file); },
  });
  /** โหลดพลาด = ตอนจบแบบ catch/finally ของ start() จริง */
  const fail = (...files: string[]) => { for (const f of files) { art.pending.delete(f); art.cache.set(f, { failed: true, bytes: 0 }); art.noteFail(f); } };
  const finish = (f: string) => { art.pending.delete(f); art.cache.set(f, { bitmap: {}, bytes: 1 }); art.retries?.delete(f); };
  return { art, started, fail, finish };
}

function clock(t: any) {
  let now = 10_000;
  t.mock.method(performance, "now", () => now);
  return (ms: number) => { now += ms; };
}

test("G9.116 a failed map picture is asked for again after 1, 3 and 8 s, then left alone", (t) => {
  const pass = clock(t), { art, started, fail, finish } = fakeArt();
  art.update(VIEW);
  assert.deepEqual([...started].sort(), TILES.map((x) => x.file));
  for (const x of TILES.slice(1)) finish(x.file);
  const file = TILES[0]!.file, times = () => started.filter((f) => f === file).length;
  for (const [wait, tries] of [[1000, 2], [3000, 3], [8000, 4]] as const) {
    fail(file);
    pass(wait - 50);
    art.update(VIEW);
    assert.equal(times(), tries - 1, `not before ${wait} ms`);
    pass(60);
    art.update(VIEW);
    assert.equal(times(), tries, `again after ${wait} ms`);
  }
  fail(file);
  pass(600_000);
  art.update(VIEW);
  assert.equal(times(), 4, "a file that is really broken is not asked for all the time");
});

test("G9.116 at most two at a time, and none while the loading screen is up", (t) => {
  const pass = clock(t), { art, started, fail, finish } = fakeArt();
  art.update(VIEW);
  fail(...TILES.map((x) => x.file));
  started.length = 0;
  pass(1100);
  art.focus = true;
  art.update(VIEW);
  assert.deepEqual(started, []);
  art.focus = false;
  art.update(VIEW);
  assert.equal(started.length, 2);
  art.update(VIEW);
  assert.equal(started.length, 2, "the two are still loading");
  for (const f of [...started]) finish(f);
  art.update(VIEW);
  assert.equal(new Set(started).size, 4);
});

test("G9.116 the whole-map picture and the manifest are asked for again too", async (t) => {
  const pass = clock(t), { art, started, fail } = fakeArt();
  for (const x of TILES) art.cache.set(x.file, { bitmap: {}, bytes: 1, k: 1 });
  art.cache.set("shadow.png", { bitmap: {}, bytes: 1 });
  fail("whole.webp");
  pass(1100);
  art.update(VIEW);
  assert.ok(started.includes("whole.webp") || art.queue.has("whole.webp"));

  const empty = fakeArt(false).art;
  let asked = 0;
  empty.loadManifest = async () => { asked++; };
  empty.manifestFailed = true;
  empty.noteFail("<manifest>");
  empty.update(VIEW);
  assert.equal(asked, 0);
  pass(1100);
  empty.update(VIEW);
  empty.update(VIEW);
  assert.equal(asked, 1);
});

test("G9.116 the real loader notes failures and forgets them on success, and loads few files at once", () => {
  const text = readFileSync(new URL("../src/art/world/map-art.ts", import.meta.url), "utf8").replace(/\r/g, "");
  assert.match(text, /this\.cache\.set\(file, \{ failed: true, bytes: 0 \}\);\n\s+this\.noteFail\(file\);/);
  assert.match(text, /this\.retries\?\.delete\(file\);\n\s+if \(this\.loadedAt/);
  assert.match(text, /this\.manifestFailed = !this\.disposed;\n\s+this\.noteFail\(MANIFEST_KEY\);/);
  assert.ok(Number(/const MAX_INFLIGHT = (\d+);/.exec(text)![1]) <= 8);
});

// (G9.77 · แชมป์ ทีม G 23 ธ.ค. 2026) เจ้าของเล่นแล้วเห็น "เข้าแมพก่อน แล้วแมพค่อยโผล่รอบตัว" ไม่เป็นมืออาชีพ
// เดิม: การ์ดย้ายพื้นที่ (TransferScreen) จางออกตามเวลา 400 ms หลังห้องใหม่ส่งตัวเรามา ไม่รอภาพแมพเลย
// ใหม่: จอโหลดเต็มจอหน้าตาเดียวกับจอแรก ปิดเมื่อของในจอที่จุดมาถึงโหลด ถอดรหัส และวาดลงจอแล้วเท่านั้น
import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  itemsCoverage, MAP_COVER_AUTO_RETRIES, MAP_COVER_HELP_MS, MAP_COVER_MIN_MS, MAP_COVER_PAINT_MS, MAP_COVER_RETRY_MS,
  MAP_COVER_GUARD_MS, MAP_COVER_STALL_MS, MapCoverGate, mapCoverLimit, mapCoverPercent,
} from "../src/logic/map-loading.ts";
import { ARRIVAL_MAX_MS, ARRIVAL_TOWN_MAX_MS } from "../src/logic/loading.ts";
import { TOWN_MAP_ID } from "@upclass/shared/data/world.ts";
import { ARRIVAL_GUARD_MS } from "@upclass/shared";
import { MAP_COVER_TEXT, MapLoadingScreen } from "../src/ui/map-loading.ts";
import { isOptionalLoadingResource } from "../src/ui/loading-picture.ts";
import { MapArt } from "../src/art/world/map-art.ts";
import { SlimeView } from "../src/art/world/slime.ts";
import { YoungleafView, retryYoungleafAtlas } from "../src/art/world/youngleaf-view.ts";
import { YOUNGLEAF_LOOKS } from "../src/art/world/youngleaf-look.ts";

const src = (p: string) => readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8");
const full = { joined: true, coverage: 1, failures: 0 };

// ---------- ตัวตัดสิน (logic/map-loading.ts) ----------

test("G9.77 percent comes from real stages, not a timer: 0 before the new room, 15 joined, 20–99 by items in view, 100 only when open", () => {
  assert.equal(mapCoverPercent(false, 1), 0, "ยังไม่เข้าห้อง ของในจอไม่นับ");
  assert.equal(mapCoverPercent(true, undefined), 15);
  assert.equal(mapCoverPercent(true, 0), 20);
  assert.equal(mapCoverPercent(true, 0.5), 59);
  assert.equal(mapCoverPercent(true, 1), 99, "ครบแล้วยังไม่ 100 จนกว่าจะวาดลงจอและเปิด");
  const g = new MapCoverGate(0);
  assert.equal(g.step(0, { joined: false, coverage: undefined, failures: 0 }).percent, 0);
  assert.equal(g.step(5000, { joined: false, coverage: undefined, failures: 0 }).percent, 0, "เวลาผ่านไปเฉย ๆ ไม่เพิ่มเปอร์เซ็นต์");
});

test("G9.77 a cached map passes quickly without a flash: full from the first frame opens at MAP_COVER_MIN_MS, not before", () => {
  const g = new MapCoverGate(1000);
  for (let t = 1000; t < 1000 + MAP_COVER_MIN_MS; t += 16) assert.equal(g.step(t, full).open, undefined, `t ${t}`);
  const s = g.step(1000 + MAP_COVER_MIN_MS, full);
  assert.equal(s.open, "full");
  assert.equal(s.percent, 100);
  assert.ok(MAP_COVER_MIN_MS >= 400 && MAP_COVER_MIN_MS <= 600, "ราวครึ่งวินาที (หัวหน้าเสนอ 0.5)");
});

test("G9.77 opens only after the items stayed complete for MAP_COVER_PAINT_MS (frames really drawn), and a drop resets the wait", () => {
  const g = new MapCoverGate(0);
  g.step(0, { joined: true, coverage: 0.4, failures: 0 });
  assert.equal(g.step(2000, full).open, undefined, "ครบเฟรมแรก ยังไม่เปิด");
  assert.equal(g.step(2000 + MAP_COVER_PAINT_MS - 1, full).open, undefined);
  // กล้องขยับไปเจอชิ้นใหม่ที่ยังไม่มา: นับใหม่
  assert.equal(g.step(2000 + MAP_COVER_PAINT_MS - 1, { joined: true, coverage: 0.95, failures: 0 }).open, undefined);
  assert.equal(g.step(2200, full).open, undefined);
  assert.equal(g.step(2200 + MAP_COVER_PAINT_MS, full).open, "full");
  assert.equal(g.step(9999, { joined: true, coverage: 0, failures: 0 }).open, "full", "เปิดแล้วไม่ย้อน");
});

test("G9.77 never opens before the new room has our player, whatever the old map's art says", () => {
  const g = new MapCoverGate(0);
  for (let t = 0; t < 60_000; t += 250) assert.equal(g.step(t, { joined: false, coverage: 1, failures: 0 }).open, undefined);
  assert.equal(g.step(60_000, { joined: true, coverage: undefined, failures: 0 }).open, undefined);
});

test("G9.77 a failed file is asked again every MAP_COVER_RETRY_MS, at most MAP_COVER_AUTO_RETRIES times; the retry button starts the count again", () => {
  const g = new MapCoverGate(0);
  const fail = { joined: true, coverage: 0.5, failures: 1 };
  const retries: number[] = [];
  for (let t = 0; t <= 30_000; t += 100) if (g.step(t, fail).retry) retries.push(t);
  assert.deepEqual(retries, Array.from({ length: MAP_COVER_AUTO_RETRIES }, (_, i) => (i + 1) * MAP_COVER_RETRY_MS));
  g.manualRetry(31_000);
  assert.equal(g.step(31_000 + MAP_COVER_RETRY_MS, fail).retry, true, "กดลองใหม่แล้วขอใหม่อัตโนมัติได้อีก");
});

test("G9.77 no progress for MAP_COVER_HELP_MS shows the help (Thai text + retry button); any progress or finished page file hides it", () => {
  const g = new MapCoverGate(0);
  const stuck = { joined: true, coverage: 0.3, failures: 0 };
  g.step(0, stuck);
  assert.equal(g.step(MAP_COVER_HELP_MS - 1, stuck).help, false);
  assert.equal(g.step(MAP_COVER_HELP_MS, stuck).help, true);
  assert.equal(g.step(MAP_COVER_HELP_MS + 10, { joined: true, coverage: 0.31, failures: 0 }).help, false, "ของในจอเพิ่ม = คืบหน้า");
  g.touch(30_000);
  assert.equal(g.step(30_000 + MAP_COVER_HELP_MS - 1, { joined: true, coverage: 0.31, failures: 0 }).help, false, "ไฟล์ของหน้าโหลดเสร็จ = เน็ตยังมา");
  // จอยังขึ้นอยู่: ขึ้นปุ่มแต่ไม่ปล่อยเข้าเอง (ไม่มีไฟล์เสีย = แค่ช้า)
  assert.equal(g.step(200_000, { joined: true, coverage: 0.95, failures: 0 }).open, undefined);
});

test("G9.77 a file that stays broken after every retry does not lock the player out: nearly complete and still = enter (missing ground drawn from the map picture)", () => {
  const g = new MapCoverGate(0);
  const broken = { joined: true, coverage: 0.9, failures: 1 };
  let open: string | undefined;
  let at = 0;
  for (let t = 0; t <= 40_000 && !open; t += 100) {
    open = g.step(t, broken).open;
    at = t;
  }
  assert.equal(open, "stalled");
  assert.ok(at >= MAP_COVER_AUTO_RETRIES * MAP_COVER_RETRY_MS, `ลองครบก่อน (${at} ms)`);
  assert.ok(at >= MAP_COVER_STALL_MS);
  // ของมาไม่ถึงเกณฑ์: ไม่ปล่อย ขึ้นปุ่มลองใหม่แทน
  const low = new MapCoverGate(0);
  for (let t = 0; t <= 60_000; t += 100) assert.equal(low.step(t, { joined: true, coverage: 0.6, failures: 2 }).open, undefined);
});

test("G9.77 before the room's arrival protection (60 s from joining) runs out, a message always shows: calm without a button while files still arrive, the retry button when a file failed", () => {
  assert.ok(MAP_COVER_GUARD_MS < ARRIVAL_GUARD_MS && MAP_COVER_GUARD_MS >= ARRIVAL_GUARD_MS - 10_000);
  const g = new MapCoverGate(0);
  g.step(0, { joined: false, coverage: undefined, failures: 0 });
  let s = g.step(0, { joined: false, coverage: undefined, failures: 0 });
  let t = 1000;
  // ของในจอเพิ่มทีละนิดทุก 5 วินาที (ไม่ถึงเกณฑ์ "ไม่คืบหน้า")
  for (let c = 0.1; t < 1000 + MAP_COVER_GUARD_MS; t += 5000, c += 0.05) s = g.step(t, { joined: true, coverage: Math.min(0.95, c), failures: 0 });
  assert.deepEqual([s.help, s.calm], [false, false], "ยังไม่ใกล้หมดช่วงกันโดน");
  s = g.step(1000 + MAP_COVER_GUARD_MS, { joined: true, coverage: 0.96, failures: 0 });
  assert.deepEqual([s.help, s.calm], [false, true], "เน็ตยังมา: ข้อความสงบ ไม่มีปุ่ม (ปุ่มตอนนี้ไม่ช่วยอะไร)");
  s = g.step(1100 + MAP_COVER_GUARD_MS, { joined: true, coverage: 0.96, failures: 1 });
  assert.deepEqual([s.help, s.calm], [true, false], "มีไฟล์พลาด: ปุ่มลองใหม่");
  s = g.step(1200 + MAP_COVER_GUARD_MS, { joined: true, coverage: 0.97, failures: 0 });
  assert.deepEqual([s.help, s.calm], [false, true], "ขอใหม่แล้วมาต่อ: กลับเป็นข้อความสงบ");
  // ไม่มีอะไรมาเลย 20 วินาที (หลังช่วงกันโดน) = ปุ่มลองใหม่
  s = g.step(1200 + MAP_COVER_GUARD_MS + MAP_COVER_HELP_MS, { joined: true, coverage: 0.97, failures: 0 });
  assert.deepEqual([s.help, s.calm], [true, false]);
});

test("G9.77 bytes still arriving (big monster sheet) count as progress: no help or retry while they flow; help 20 s after they stop; the protection notice still shows", () => {
  const g = new MapCoverGate(0);
  g.step(0, { joined: true, coverage: 0.5, failures: 0 });
  // ชีต 2.7 MB ที่ 0.8 Mbps ~27 วินาที: ของในจอไม่เพิ่มเลย แต่ไบต์มาทุกวินาที
  for (let t = 1000; t <= 30_000; t += 1000) {
    const s = g.step(t, { joined: true, coverage: 0.5, failures: 0, bytesAt: t - 200 });
    assert.equal(s.help, false, `ไบต์ยังมา ไม่ขึ้นข้อความ (${t} ms)`);
  }
  assert.equal(g.step(30_000 + MAP_COVER_HELP_MS - 300, { joined: true, coverage: 0.5, failures: 0, bytesAt: 29_800 }).help, false);
  assert.equal(g.step(29_800 + MAP_COVER_HELP_MS, { joined: true, coverage: 0.5, failures: 0, bytesAt: 29_800 }).help, true, "ไบต์หยุด 20 วินาที = ขึ้นข้อความ");
  // เวลาไบต์ในอนาคตหรือเก่ากว่าความคืบหน้าล่าสุด ไม่ยืดเวลา
  const h = new MapCoverGate(0);
  h.step(0, { joined: true, coverage: 0.5, failures: 0 });
  assert.equal(h.step(MAP_COVER_HELP_MS, { joined: true, coverage: 0.5, failures: 0, bytesAt: 999_999 }).help, true);
  // ใกล้หมดช่วงกันโดน ไบต์ยังมา: ข้อความสงบ ไม่มีปุ่ม
  const p = new MapCoverGate(0);
  p.step(0, { joined: true, coverage: 0.5, failures: 0 });
  const before = p.step(MAP_COVER_GUARD_MS - 1, { joined: true, coverage: 0.5, failures: 0, bytesAt: MAP_COVER_GUARD_MS - 2 });
  assert.deepEqual([before.help, before.calm], [false, false]);
  const at = p.step(MAP_COVER_GUARD_MS, { joined: true, coverage: 0.5, failures: 0, bytesAt: MAP_COVER_GUARD_MS - 1 });
  assert.deepEqual([at.help, at.calm], [false, true]);
});

test("G9.77 itemsCoverage counts pieces; nothing in view is complete", () => {
  assert.equal(itemsCoverage({ done: 3, total: 4, failures: 0 }), 0.75);
  assert.equal(itemsCoverage({ done: 0, total: 0, failures: 0 }), 1);
});

// ---------- ภาพที่รอ: ชิ้นพื้น ไฟล์ของประกอบ/ประตู/คน (MapArt) และมอน ----------

/** MapArt สร้างใน node ไม่ได้ (import.meta.env) จึงตั้งค่าภายในตรง ๆ เพื่อทดสอบการนับ */
function fakeArt(opts: { tiles: number; fallback: number; files: Record<string, "ok" | "failed" | "loading">; failedTiles?: number; manifestFailed?: boolean; ready?: boolean; partial?: Record<string, number>; tilesPartial?: number }) {
  const art = Object.create(MapArt.prototype) as MapArt & Record<string, unknown>;
  const cache = new Map<string, { bitmap?: object; failed?: boolean; bytes: number }>();
  for (const [file, st] of Object.entries(opts.files)) {
    if (st === "ok") cache.set(file, { bitmap: {}, bytes: 1 });
    if (st === "failed") cache.set(file, { failed: true, bytes: 0 });
  }
  Object.assign(art, {
    manifest: opts.ready === false ? undefined : { tiles: [] },
    stat: { tilesShown: opts.tiles, tilesFallback: opts.fallback },
    visibleFiles: new Set(Object.keys(opts.files)),
    cache,
    failedTiles: opts.failedTiles ?? 0,
    partial: new Map(Object.entries(opts.partial ?? {})),
    tilesPartial: opts.tilesPartial ?? 0,
    manifestFailed: !!opts.manifestFailed,
    disposed: false,
  });
  return { art, cache };
}

test("G9.77 MapArt.arrivalItems: ground pieces in view drawn from real art + visible prop/gate/NPC files decoded; failures listed", () => {
  const { art } = fakeArt({ tiles: 4, fallback: 1, files: { "props/gate.webp": "ok", "props/tree.webp": "loading", "npc/a.webp": "failed" }, failedTiles: 1 });
  assert.deepEqual(art.arrivalItems(), { done: 4, total: 7, failures: 2 });
  assert.equal(art.arrivalCoverage(), 4 / 7, "จอแรกใช้ตัวนับเดียวกัน");
  const { art: none } = fakeArt({ tiles: 0, fallback: 0, files: {}, ready: false, manifestFailed: true });
  assert.deepEqual(none.arrivalItems(), { done: 0, total: 1, failures: 1 }, "manifest ยังไม่มา/พลาด = 0 จาก 1");
});

test("G9.77 MapArt.arrivalItems: map files still arriving count as a fraction (bytes from the decode worker), so the percent moves during big prop files", () => {
  const { art } = fakeArt({ tiles: 4, fallback: 2, tilesPartial: 0.5, files: { "props/stream-1.png": "loading", "props/gate.webp": "ok" }, partial: { "props/stream-1.png": 0.25 } });
  assert.deepEqual(art.arrivalItems(), { done: 6 - (2 - 0.5) - (1 - 0.25), total: 6, failures: 0 });
  const art2 = src("art/world/map-art.ts");
  assert.match(art2, /const url = absoluteUrl\(this\.urlOf\(file\)\);/);
  assert.match(art2, /decode\(url, opts, [^)]*ac\.signal, onBytes\)/, "ไบต์จากเธรดถอดรหัสส่งกลับมาที่ไฟล์นั้น");
  // (G9.86) ภาพรองของพื้นที่ดาวน์โหลดร่วมกับมินิแมป: ไบต์ส่งมาที่ไฟล์นั้นและนาฬิกาไบต์ของจอโหลด
  assert.match(art2, /sharedBytes\(url, ac\.signal, \(loaded, total\) => \{\s*decoder\.heard\(\);\s*onBytes\(loaded, total\);/);
  assert.match(art2, /this\.partial\.set\(file, Math\.min\(0\.95, loaded \/ total\)\)/, "ไบต์ครบแต่ยังถอดรหัสไม่เสร็จ ไม่นับเต็ม");
  assert.match(art2, /part \+= this\.partial\.get\(t\.file\) \?\? 0;/, "ชิ้นพื้นที่ยังวาดจากภาพแผนที่นับเศษที่มาแล้ว");
});

test("G9.77 MapArt.retryFailed forgets failed files so the next frame asks for them again, and reloads a failed manifest", async () => {
  const { art, cache } = fakeArt({ tiles: 2, fallback: 0, files: { "a.webp": "failed", "b.webp": "ok", "c.webp": "failed" } });
  assert.equal(art.retryFailed(), 2);
  assert.deepEqual([...cache.keys()], ["b.webp"]);
  const { art: m } = fakeArt({ tiles: 0, fallback: 0, files: {}, ready: false, manifestFailed: true });
  let fetched = 0;
  const realFetch = globalThis.fetch;
  globalThis.fetch = (async () => {
    fetched++;
    throw new Error("offline");
  }) as typeof fetch;
  try {
    Object.assign(m, { base: "/art/x/", layout: { id: "meadow-01", width: 1, height: 1 }, stat: { tilesShown: 0, tilesFallback: 0, failures: 0 } });
    assert.equal(m.retryFailed(), 1);
    await new Promise((r) => setTimeout(r, 5));
    assert.equal(fetched, 1, "ขอ manifest ใหม่");
    assert.deepEqual(m.arrivalItems(), { done: 0, total: 1, failures: 1 }, "พลาดอีก = รอรอบหน้า");
  } finally {
    globalThis.fetch = realFetch;
  }
});

test("G9.77 monster art: slime uses preloaded art; youngleaf waits for its sheet (drawn as a slime until then) and retries a failed sheet", () => {
  assert.equal(new SlimeView("s", "slime").artReady(), true);
  const images: Array<{ src: string; onload?: () => void; onerror?: () => void }> = [];
  class FakeImage {
    src = "";
    decoding = "";
    onload?: () => void;
    onerror?: () => void;
    constructor() {
      images.push(this);
    }
  }
  Object.defineProperty(globalThis, "Image", { value: FakeImage, configurable: true, writable: true });
  // ไม่มี fetch = โหลดภาพแบบธรรมดาทันที (ทางที่นับไบต์ทดสอบใน sheet-fetch.test.ts)
  const realFetch = globalThis.fetch;
  Object.defineProperty(globalThis, "fetch", { value: undefined, configurable: true, writable: true });
  try {
    const key = Object.keys(YOUNGLEAF_LOOKS).find((k) => k !== "leaf-slime")!;
    const v = new YoungleafView("y", "youngleaf." + key, YOUNGLEAF_LOOKS[key as keyof typeof YOUNGLEAF_LOOKS]);
    assert.equal(v.artReady(), false);
    assert.equal(images.length, 1, "ขอแผ่นภาพครั้งเดียว");
    images[0]!.onerror?.();
    assert.equal(v.artFailed(), true);
    assert.equal(v.artReady(), false);
    assert.equal(images.length, 1, "พลาดแล้วไม่ขอซ้ำทุกเฟรม");
    assert.equal(retryYoungleafAtlas(), 1);
    assert.equal(images.length, 2);
    assert.match(images[1]!.src, /concepts\.png\?retry=1$/, "ไม่ใช้แคชของครั้งที่พลาด");
    assert.equal(v.artFailed(), false);
  } finally {
    Reflect.deleteProperty(globalThis, "Image");
    Object.defineProperty(globalThis, "fetch", { value: realFetch, configurable: true, writable: true });
  }
});

test("G9.77 forest monsters count as ready only when their sheet decoded; a failed sheet is asked again with a new query", () => {
  const forest = src("art/world/forest-view.ts");
  assert.match(forest, /override artReady\(\)\{return sheetReady\(this\.atlas\)&&\(!this\.cloudwingAtlas\|\|sheetReady\(this\.cloudwingAtlas\)\);\}/);
  assert.match(forest, /override artFailed\(\)\{return sheetFailed\(this\.atlas\)\|\|!!this\.cloudwingAtlas&&sheetFailed\(this\.cloudwingAtlas\);\}/);
  assert.match(forest, /override artProgress\(\)\{return this\.cloudwingAtlas\?\(sheetFraction\(this\.atlas\)\+sheetFraction\(this\.cloudwingAtlas\)\)\/2:sheetFraction\(this\.atlas\);\}/, "ไบต์ที่มาแล้วนับเป็นเศษ");
  assert.match(forest, /export function retryForestSheets\(\)[\s\S]*?if\(!sheetFailed\(img\)\)continue;\s*loadSheetImage\(img,url\+/, "ขอใหม่เฉพาะแผ่นที่พลาด ไม่ขอซ้ำระหว่างโหลด");
  assert.equal((forest.match(/new Image\(\)/g) ?? []).length, 1, "สร้างภาพที่เดียว (sheetOf) แผ่นละครั้ง");
  assert.match(forest, /if\(!atlas\)\{atlas=new Image\(\);sheets\.set\(url,atlas\);loadSheetImage\(atlas,url\)\}/);
  const world = src("art/world/world.ts");
  assert.match(world, /mapChangeItems\(\)[\s\S]*?this\.props\?\.art\?\.arrivalItems\(\)[\s\S]*?m\.artReady\(\)/, "มอนในจอนับรวมกับของแมพ");
  assert.match(world, /else if \(m\.artFailed\(\)\) failures\+\+;\s*else done \+= m\.artProgress\(\);/, "แผ่นที่โหลดมาบางส่วนนับเป็นเศษ");
  assert.match(world, /const bytesAt = Math\.max\(lastSheetBytesAt\(\), lastDecodeBytesAt\(\)\);[\s\S]*?return \{ done, total, failures, bytesAt \};/, "ไบต์ของแผ่นภาพมอนหรือภาพแมพ");
  assert.match(world, /retryArt\(\): number \{\s*return \(this\.props\?\.art\?\.retryFailed\(\) \?\? 0\) \+ retryForestSheets\(\) \+ retryYoungleafAtlas\(\);/);
});

// ---------- จอ (ui/map-loading.ts) ----------

class FakeNode {
  hidden = false;
  textContent = "";
  className = "";
  src = "";
  alt = "";
  type = "";
  draggable = true;
  fetchPriority = "";
  decoding = "";
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  width = 0;
  height = 0;
  readonly attrs = new Map<string, string>();
  readonly kids: FakeNode[] = [];
  readonly listeners = new Map<string, Array<(e: unknown) => void>>();
  readonly props = new Map<string, string>();
  readonly classes = new Set<string>();
  readonly classList = {
    add: (...c: string[]) => c.forEach((x) => this.classes.add(x)),
    remove: (...c: string[]) => c.forEach((x) => this.classes.delete(x)),
    contains: (c: string) => this.classes.has(c),
  };
  readonly style = { setProperty: (k: string, v: string) => void this.props.set(k, v) };
  constructor(readonly tag: string) {}
  append(n: FakeNode) {
    this.kids.push(n);
  }
  setAttribute(k: string, v: string) {
    this.attrs.set(k, v);
    if (k === "src") this.src = v;
  }
  getAttribute(k: string) {
    return k === "src" ? this.src || null : (this.attrs.get(k) ?? null);
  }
  removeAttribute(k: string) {
    this.attrs.delete(k);
    if (k === "src") this.src = "";
  }
  addEventListener(type: string, fn: (e: unknown) => void) {
    this.listeners.set(type, [...(this.listeners.get(type) ?? []), fn]);
  }
  focus() {}
  remove() {}
  all(): FakeNode[] {
    return [this, ...this.kids.flatMap((k) => k.all())];
  }
}

const winKeys: Array<(e: KeyboardEvent) => void> = [];
let clock = 0;
const realNow = performance.now.bind(performance);
const reloads: number[] = [];
let current: MapLoadingScreen | undefined;
function screenPage() {
  winKeys.length = 0;
  reloads.length = 0;
  clock = 10_000;
  (performance as { now: () => number }).now = () => clock;
  const created: FakeNode[] = [];
  Object.assign(globalThis, {
    document: { createElement: (t: string) => { const elem = new FakeNode(t); created.push(elem); return elem; } },
    window: {
      addEventListener: (t: string, fn: (e: KeyboardEvent) => void) => t === "keydown" && winKeys.push(fn),
      removeEventListener: (t: string, fn: (e: KeyboardEvent) => void) => {
        const i = winKeys.indexOf(fn);
        if (t === "keydown" && i >= 0) winKeys.splice(i, 1);
      },
    },
    matchMedia: () => ({ matches: true }),
    location: { reload: () => void reloads.push(1) },
  });
  const body = new FakeNode("body");
  const screen = new MapLoadingScreen(body as unknown as HTMLElement);
  current = screen;
  const root = body.kids[0]!;
  const find = (pred: (n: FakeNode) => boolean) => root.all().find(pred)!;
  return {
    screen,
    created,
    root,
    button: find((n) => n.tag === "button"),
    title: find((n) => n.tag === "h1"),
  };
}
function key(k: string, extra: Partial<KeyboardEvent> = {}) {
  let blocked = false;
  const e = { key: k, ctrlKey: false, metaKey: false, altKey: false, target: null, preventDefault() { blocked = true; }, stopImmediatePropagation() {}, ...extra } as unknown as KeyboardEvent;
  for (const fn of [...winKeys]) fn(e);
  return blocked;
}
afterEach(() => {
  current?.destroy();
  current = undefined;
  (performance as { now: () => number }).now = realNow;
  for (const k of ["document", "window", "matchMedia", "location"]) Reflect.deleteProperty(globalThis, k);
});

const items = (done: number, total: number, failures = 0) => ({ done, total, failures });

test("G9.77 screen: Loading A markup (village picture, logo, track) with the destination name and badge; full-screen class shared with the first screen", () => {
  const { screen, root, title } = screenPage();
  assert.equal(root.className, "map-cover");
  assert.equal(root.hidden, true);
  screen.show("ทุ่งใบอ่อน", "meadow-01");
  assert.equal(root.hidden, false);
  const classes = root.all().map((n) => n.className);
  for (const c of ["arrival-landscape", "arrival-scene", "arrival-logo", "arrival-caption", "arrival-track", "arrival-fill", "arrival-readout"]) assert.ok(classes.includes(c), c);
  assert.match(root.all().find((n) => n.className === "arrival-scene")!.src, /art\/loading\/village-clean\.webp$/);
  assert.match(root.all().find((n) => n.className === "arrival-logo")!.src, /upclass-online\.webp$/);
  assert.equal(title.kids[1]!.textContent, "ทุ่งใบอ่อน");
  assert.match(screen.read().badge, /meadow-01-badge/);
  assert.equal(screen.read().text, `${MAP_COVER_TEXT.going} ทุ่งใบอ่อน`);
  const css = src("ui/loading.css");
  assert.match(css, /#arrival, \.map-cover \{\s*--art/);
  assert.match(css, /#arrival\.leaving, \.map-cover\.leaving \{/);
  assert.doesNotMatch(src("ui/town-panels.ts"), /class TransferScreen|\.tswitch/, "การ์ดเดิมที่จางตามเวลาเอาออกแล้ว");
});

test("(G9.117) loading picture is one sharp image to every edge: no blurred copy, no faded sides, cover fit on every page", () => {
  const css = src("ui/loading.css");
  assert.doesNotMatch(css, /blur\(|mask-image|205vh/, "ไม่มีภาพเบลอสองข้าง");
  assert.match(css, /\.arrival-scene \{\s*display: block;\s*width: 100%;\s*height: 100%;\s*object-fit: cover;/);
  assert.match(css, /#arrival\.naming \.arrival-scene \{ filter: brightness\(\.7\) \}/, "หน้าตั้งชื่อมืดลงอย่างเดียว");
});

test("S24: destination art loads lazily at low priority, falls back on failures, and ignores stale redirects", () => {
  const { screen, root, created } = screenPage();
  const scene = root.all().find(n => n.className === "arrival-scene")!;
  const pending = (key: string) => created.filter(n => !root.all().includes(n) && n.src.endsWith(`/${key}.webp`)).at(-1)!;
  assert.equal(created.filter(n => n.src.includes("/art/loading/")).length, 1);
  screen.show("ทุ่งใบอ่อน", "meadow-01");
  const meadow = pending("youngleaf");
  assert.equal(meadow.fetchPriority, "low");
  assert.match(scene.src, /village-clean\.webp$/);
  const stale = meadow.onload;
  screen.tick("connected", { joined: false, mapName: "ป่าโพรงไม้", mapId: "hollowwood-01" }, () => 0);
  stale?.();
  assert.match(scene.src, /village-clean\.webp$/);
  const forest = pending("hollowwood");
  forest.onload?.();
  assert.match(scene.src, /hollowwood\.webp$/);
  assert.equal(scene.fetchPriority, "low");
  assert.equal(root.getAttribute("data-loading-scene"), "hollowwood");
  screen.show("หมู่บ้านนักผจญภัย", "town-01");
  assert.match(scene.src, /village-clean\.webp$/);
  assert.equal(scene.fetchPriority, "");
  assert.equal(root.getAttribute("data-loading-scene"), "");
  screen.show("ถ้ำผลึก", "crystal-cavern-01");
  pending("crystal-cavern").onerror?.();
  assert.match(scene.src, /village-clean\.webp$/);
  for (const [mapId, key] of [["meadow-01", "youngleaf"], ["crystal-cavern-01", "crystal-cavern"], ["caravan-camp-01", "caravan-camp"], ["thunder-plateau-01", "thunder-plateau"]] as const) {
    screen.show(mapId, mapId);
    pending(key).onload?.();
    assert.ok(scene.src.endsWith(`/${key}.webp`));
    assert.equal(root.getAttribute("data-loading-scene"), key);
  }
  screen.show("อื่น ๆ", "unknown-map");
  assert.match(scene.src, /village-clean\.webp$/);
  assert.equal(created.some(n => /01-village|village-v2/.test(n.src)), false);
});

test("S24: only decorative destination images are excluded from loading progress resource timing", () => {
  for (const key of ["youngleaf", "hollowwood", "crystal-cavern", "caravan-camp", "thunder-plateau"]) {
    assert.equal(isOptionalLoadingResource(`https://example.test/game/art/loading/${key}.webp?v=1`), true);
  }
  assert.equal(isOptionalLoadingResource("/art/loading/village-clean.webp"), false);
  assert.equal(isOptionalLoadingResource("/art/v71/map/thunder-plateau.webp"), false);
  assert.equal(isOptionalLoadingResource("/art/loading/01-village-v2.webp"), false);
});

test("G9.77 screen: closes only when the arrival view is ready; real percent; keys blocked until then (keyup is never blocked)", () => {
  const { screen, root } = screenPage();
  screen.show("ทุ่งใบอ่อน", "meadow-01");
  const retry = () => 0;
  assert.equal(key("w"), true, "เดิน");
  assert.equal(key(" "), true, "ตี");
  assert.equal(key("b"), true, "หน้าต่าง");
  assert.equal(key("r", { ctrlKey: true }), false, "Ctrl+R ของเบราว์เซอร์ผ่านได้");
  assert.equal(key("F5"), false);
  assert.equal(screen.tick("transferring", { joined: false }, retry), false);
  assert.equal(screen.read().percent, 0);
  clock += 300;
  assert.equal(screen.tick("connected", { joined: true }, retry), false);
  assert.equal(screen.read().percent, 15);
  assert.equal(screen.read().text, `${MAP_COVER_TEXT.loading} ทุ่งใบอ่อน`);
  clock += 2000;
  assert.equal(screen.tick("connected", { joined: true, mapId: "meadow-01", mapName: "ทุ่งใบอ่อน", items: items(5, 10) }, retry), false);
  assert.equal(screen.read().percent, 59);
  assert.equal(root.props.get("--progress"), "59%");
  clock += 3000;
  assert.equal(screen.tick("connected", { joined: true, mapId: "meadow-01", mapName: "ทุ่งใบอ่อน", items: items(10, 10) }, retry), false, "ครบเฟรมแรกยังไม่เปิด");
  assert.equal(screen.isShown, true);
  clock += MAP_COVER_PAINT_MS;
  assert.equal(screen.tick("connected", { joined: true, mapId: "meadow-01", mapName: "ทุ่งใบอ่อน", items: items(10, 10) }, retry), true);
  assert.equal(screen.isShown, false, "เริ่มจาง = ให้เล่นได้");
  assert.equal(screen.read().percent, 100);
  assert.equal(screen.read().open, "full");
  assert.deepEqual(screen.read().openItems, items(10, 10));
  assert.equal(screen.read().lastShownMs, 5300 + MAP_COVER_PAINT_MS);
  assert.ok(root.classes.has("leaving"));
  assert.equal(key("w"), false, "จอเริ่มจาง ปุ่มกลับมาใช้ได้");
  assert.equal(winKeys.length, 0, "ถอดตัวกันปุ่มแล้ว");
});

test("G9.77 screen: a redirect to another room shows the map actually reached; a lost connection hides the screen so the game's message shows", () => {
  const { screen, title, root } = screenPage();
  screen.show("ทุ่งใบอ่อน", "meadow-01");
  screen.tick("connected", { joined: true, mapId: "town-01", mapName: "หมู่บ้าน", items: items(0, 4) }, () => 0);
  assert.equal(title.kids[1]!.textContent, "หมู่บ้าน");
  assert.match(screen.read().badge, /town-01-badge/);
  assert.equal(screen.tick("offline", { joined: false }, () => 0), false);
  assert.equal(root.hidden, true);
  assert.equal(winKeys.length, 0);
});

test("G9.77 screen: failed files retried automatically; after MAP_COVER_HELP_MS without progress a Thai message and retry button show", () => {
  const { screen, button } = screenPage();
  screen.show("ป่ากลวง", "hollowwood-01");
  let asked = 0;
  const retry = () => ++asked;
  const frame = { joined: true, mapId: "hollowwood-01", mapName: "ป่ากลวง", items: items(3, 9, 1) };
  for (let i = 0; i <= MAP_COVER_HELP_MS / 100; i++) {
    screen.tick("connected", frame, retry);
    clock += 100;
  }
  assert.equal(asked, MAP_COVER_AUTO_RETRIES, "ขอใหม่อัตโนมัติครบรอบ");
  assert.equal(button.hidden, false, "ขึ้นปุ่มลองใหม่");
  assert.equal(button.textContent, MAP_COVER_TEXT.retry);
  assert.equal(screen.read().text, `${MAP_COVER_TEXT.slow} ป่ากลวง`);
  assert.equal(screen.read().help, true);
  assert.equal(key("Tab"), true, "Tab ไปที่ปุ่ม (ไม่ส่งเข้าเกม)");
  assert.equal(key("Enter", { target: button as unknown as EventTarget }), false, "กดปุ่มด้วยคีย์บอร์ดได้");
  button.listeners.get("click")![0]!({});
  assert.equal(asked, MAP_COVER_AUTO_RETRIES + 1, "เข้าห้องแล้ว: ปุ่มขอภาพใหม่ ไม่โหลดหน้าใหม่");
  assert.equal(reloads.length, 0);
  assert.equal(button.hidden, true);
  assert.equal(screen.isShown, true, "ยังไม่ปล่อยเข้า");
});

test("G9.77 screen: slow line near the end of the arrival protection = a calm line without a button while bytes arrive; the retry button only once a file fails", () => {
  const { screen, button } = screenPage();
  screen.show("ทุ่งใบอ่อน", "meadow-01");
  const frame = (failures = 0) => ({ joined: true, mapId: "meadow-01", mapName: "ทุ่งใบอ่อน", items: { ...items(3, 9, failures), bytesAt: clock - 50 } });
  for (let t = 0; t < MAP_COVER_GUARD_MS; t += 500) {
    screen.tick("connected", frame(), () => 0);
    assert.equal(screen.read().calm || screen.read().help, false, `ไบต์ยังมา ยังไม่ใกล้หมดช่วงกันโดน (${t} ms)`);
    clock += 500;
  }
  screen.tick("connected", frame(), () => 0);
  assert.equal(screen.read().calm, true);
  assert.equal(screen.read().help, false);
  assert.equal(button.hidden, true, "ไม่มีปุ่ม: ตอนนี้กดแล้วไม่ช่วยอะไร");
  assert.equal(screen.read().text, `${MAP_COVER_TEXT.slowNet} ทุ่งใบอ่อน`);
  clock += 100;
  screen.tick("connected", frame(1), () => 0);
  assert.equal(button.hidden, false, "มีไฟล์พลาด: ปุ่มลองใหม่");
  assert.equal(screen.read().text, `${MAP_COVER_TEXT.slow} ทุ่งใบอ่อน`);
  assert.equal(screen.read().calm, false);
  clock += 100;
  screen.tick("connected", frame(), () => 0);
  assert.equal(button.hidden, true, "ขอใหม่แล้วมาต่อ: กลับเป็นข้อความสงบ");
  assert.equal(screen.read().text, `${MAP_COVER_TEXT.slowNet} ทุ่งใบอ่อน`);
});

test("G9.77 screen: stuck before the new room answers = the retry button reloads the page (ticket kept for 30 s in this tab)", () => {
  const { screen, button } = screenPage();
  screen.show("ทุ่งใบอ่อน", "meadow-01");
  for (let i = 0; i <= MAP_COVER_HELP_MS / 500; i++) {
    screen.tick("transferring", { joined: false }, () => 0);
    clock += 500;
  }
  assert.equal(button.hidden, false);
  button.listeners.get("click")![0]!({});
  assert.equal(reloads.length, 1);
});

// ---------- ฉาก (FieldScene.ts ส่วนย้ายแมพ) ----------

test("G9.77 scene: the transfer stays open (no input sent, journey waits) until the screen says the arrival view is ready", () => {
  const scene = src("scenes/FieldScene.ts");
  const body = scene.slice(scene.indexOf("private checkArrival("), scene.indexOf("private *targetCandidates("));
  const tick = body.indexOf("screen.tick(");
  assert.ok(tick > 0 && tick < body.indexOf("this.transferTo = undefined"), "ถามจอก่อนปล่อย");
  assert.match(body, /if \(!open\) return;/);
  assert.match(body, /this\.mapId === here \? \(this\.world\.mapChangeItems\?\.\(\)/, "นับของของแมพที่ตัวเราอยู่จริงเท่านั้น");
  assert.match(body, /this\.keyTaps\.clear\(\);/);
  assert.ok(body.indexOf("this.journey?.arrive(") > body.indexOf("this.transferTo = undefined"), "นำทางข้ามแมพไปต่อหลังจอปิด");
  assert.match(scene, /new MapLoadingScreen\(\)/);
  assert.ok(body.indexOf("this.link.sendArrived?.()") > body.indexOf("this.transferTo = undefined"), "จอเปิดแล้วบอกห้อง (จบช่วงกันโดน)");
  assert.match(scene, /this\.arrival = undefined;\s*\/\/[^\n]*\n\s*this\.link\.sendArrived\?\.\(\);/, "จอแรกปิดแล้วบอกห้องด้วย");
  const conn = src("net/connection.ts");
  assert.match(conn, /sendArrived\(\): boolean \{\s*if \(this\.roomName === ROOM_TOWN \|\| this\.resting\) return false;\s*return this\.send\(C2S\.arrived, \{\}\);/, "เมืองไม่มีตัวรับ arrived (Colyseus ตัดการเชื่อมต่อ) จึงไม่ส่ง");
  // (G9.96) the gate wait (timeout or walk again) is decided only while no transfer screen is up
  assert.match(scene, /if \(!this\.transferScreen\?\.isShown && this\.journey\) \{\s*const room = this\.roomSelf\(\);\s*const gateStep = this\.journey\.gateStep\(/, "จอโหลดขึ้นอยู่ไม่ยกเลิกนำทาง");
  // เดิมใช้อยู่แล้ว: ระหว่างย้ายแมพไม่ส่งคำสั่งเดิน/ตี (transferTo ยังอยู่จนจอเปิด)
  assert.match(scene, /connected: this\.link\.status === "connected" && this\.transferTo === undefined/);
});

// ---------- (G9.82 หัวหน้าสั่ง 23 ธ.ค.) เพดานของจอเปลี่ยนแมพ ----------

test("G9.82 the map-change cover opens at 55 s at the latest on maps with monsters and 75 s in town, counted from getting the new room", () => {
  assert.equal(mapCoverLimit("meadow-01"), ARRIVAL_MAX_MS, "เท่าจอแรก");
  assert.equal(mapCoverLimit(TOWN_MAP_ID), ARRIVAL_TOWN_MAX_MS);
  assert.equal(mapCoverLimit(undefined), ARRIVAL_MAX_MS, "ยังไม่รู้แมพ = เพดานที่สั้นกว่า");
  assert.deepEqual([ARRIVAL_MAX_MS, ARRIVAL_TOWN_MAX_MS], [55_000, 75_000]);
  for (const [map, limit] of [["meadow-01", 55_000], [TOWN_MAP_ID, 75_000]] as const) {
    const g = new MapCoverGate(0);
    g.step(0, { joined: false, coverage: undefined, failures: 0 });
    // เข้าห้องที่ 2 วินาที · เน็ตช้ามากแต่ยังมาตลอด: ภาพในจอค้าง 60%
    const at = (t: number) => g.step(t, { joined: true, coverage: 0.6, failures: 0, bytesAt: t - 100, joinedAt: 2000, maxMs: mapCoverLimit(map) });
    let s = at(2000);
    for (let t = 2500; t < 2000 + limit; t += 500) {
      s = at(t);
      assert.equal(s.open, undefined, `${map} ยังไม่ถึงเพดาน (${t} ms)`);
      assert.equal(s.help, false, "ไบต์ยังมา: ไม่มีปุ่มลองใหม่ (G9.77)");
    }
    s = at(2000 + limit);
    assert.equal(s.open, "capped", `${map}: เปิดที่ ${limit} ms หลังได้ห้อง`);
    assert.equal(s.percent, 100);
    assert.equal(at(2000 + limit + 500).open, "capped", "เปิดแล้วไม่ปิดกลับ");
  }
  // ภาพครบก่อนเพดาน = เปิดแบบครบเหมือนเดิม
  const quick = new MapCoverGate(0);
  quick.step(0, { joined: true, coverage: 1, failures: 0, maxMs: 55_000 });
  assert.equal(quick.step(MAP_COVER_MIN_MS, { joined: true, coverage: 1, failures: 0, maxMs: 55_000 }).open, "full");
});

test("G9.82 the limit counts from the real join time even if the first frame comes late; no limit before the room places our player or without maxMs", () => {
  // แท็บซ่อน/เครื่องยุ่ง: เฟรมแรกหลังได้ห้องมาช้า 9 วินาที · เพดานยังนับจากตอนได้ห้อง
  const late = new MapCoverGate(0);
  assert.equal(late.step(10_000, { joined: true, coverage: 0.5, failures: 0, joinedAt: 1000, maxMs: 55_000 }).open, undefined);
  assert.equal(late.step(55_999, { joined: true, coverage: 0.5, failures: 0, joinedAt: 1000, maxMs: 55_000 }).open, undefined);
  assert.equal(late.step(56_000, { joined: true, coverage: 0.5, failures: 0, joinedAt: 1000, maxMs: 55_000 }).open, "capped", "1 + 55 วินาที");
  // เวลาได้ห้องในอนาคต (นาฬิกาเพี้ยน) ไม่ยืดเพดาน: ใช้เวลาเฟรมนั้นแทน
  const future = new MapCoverGate(0);
  future.step(1000, { joined: true, coverage: 0.5, failures: 0, joinedAt: 999_999, maxMs: 55_000 });
  assert.equal(future.step(56_000, { joined: true, coverage: 0.5, failures: 0, maxMs: 55_000 }).open, "capped");
  // ห้องยังไม่ส่งตัวเรามา (coverage ยังไม่มี): ไม่เปิดไปเห็นแมพว่าง · ปุ่มลองใหม่ของ G9.77 ยังทำงาน
  const empty = new MapCoverGate(0);
  empty.step(0, { joined: true, coverage: undefined, failures: 0, joinedAt: 0, maxMs: 55_000 });
  const s = empty.step(60_000, { joined: true, coverage: undefined, failures: 0, joinedAt: 0, maxMs: 55_000 });
  assert.equal(s.open, undefined);
  assert.equal(s.help, true, "ไม่มีอะไรมา 20 วินาที = ข้อความกับปุ่มลองใหม่");
  assert.equal(empty.step(60_100, { joined: true, coverage: 0.4, failures: 0, joinedAt: 0, maxMs: 55_000 }).open, "capped", "ตัวเรามาแล้วเลยเพดาน = เปิด");
  // ยังไม่ได้ห้องใหม่: ห้องยังไม่เริ่มช่วงกันโดน ไม่นับเพดาน
  const waiting = new MapCoverGate(0);
  assert.equal(waiting.step(90_000, { joined: false, coverage: undefined, failures: 0, maxMs: 55_000 }).open, undefined);
  // ไม่ส่ง maxMs = ไม่มีเพดาน (ตัวตัดสินเดิมของ G9.77)
  const none = new MapCoverGate(0);
  none.step(0, { joined: true, coverage: 0.5, failures: 0 });
  assert.equal(none.step(120_000, { joined: true, coverage: 0.5, failures: 0, bytesAt: 119_900 }).open, undefined);
});

test("G9.82 maps with monsters: the cover is gone before the room's 60 s arrival shield ends, even with the room's clock 2 s earlier", async () => {
  const { ArrivalGuard, ARRIVAL_GUARD_MS: SERVER_GUARD_MS } = await import("../../server/src/rooms/arrival-guard.ts");
  assert.equal(SERVER_GUARD_MS, ARRIVAL_GUARD_MS);
  // ห้องเริ่มนับตอนเราเข้า (onJoin) · เครื่องรู้ตอนคำตอบมาถึง: ช้ากว่าห้อง 0–2 วินาที
  for (const lead of [0, 300, 1000, 2000]) {
    const guard = new ArrivalGuard();
    const player = { move: { x: 1, y: 0 }, buffered: {} };
    guard.start(player, 0);
    const g = new MapCoverGate(lead - 400); // จอขึ้นตอนได้ตั๋ว ก่อนเข้าห้องใหม่
    let openAt: number | undefined;
    for (let t = lead; t < 120_000 && openAt === undefined; t += 100) { // เฟรมช้า 100 ms
      if (g.step(t, { joined: true, coverage: 0.79, failures: 0, bytesAt: t - 50, joinedAt: lead, maxMs: mapCoverLimit("meadow-01") }).open) openAt = t;
    }
    assert.ok(openAt !== undefined);
    const goneAt = openAt + 420; // จาง 420 ms (ui/map-loading.ts)
    assert.ok(guard.active(player, goneAt), `ห้องเริ่มก่อน ${lead} ms: จอหายที่ ${goneAt} ms ช่วงกันโดนต้องยังอยู่`);
    assert.ok(ARRIVAL_GUARD_MS - goneAt >= 2000, `เหลือ ${ARRIVAL_GUARD_MS - goneAt} ms`);
  }
  assert.ok(ARRIVAL_MAX_MS + 2000 + 420 + 100 < ARRIVAL_GUARD_MS);
  assert.match(src("ui/map-loading.ts"), /this\.reduced \? 0 : 420\);/, "เวลาจางที่นับไว้ตรงกับจอจริง");
});

test("G9.82 screen and scene: the cover opens at the limit with the room's join time; pictures keep loading after it opens", () => {
  const { screen, button } = screenPage();
  screen.show("ทุ่งใบอ่อน", "meadow-01");
  const joinedAt = clock + 300;
  const frame = () => ({ joined: true, mapId: "meadow-01", mapName: "ทุ่งใบอ่อน", items: { ...items(3, 9), bytesAt: clock - 50 }, joinedAt, maxMs: mapCoverLimit("meadow-01") });
  clock += 300;
  for (; clock < joinedAt + ARRIVAL_MAX_MS; clock += 500) {
    assert.equal(screen.tick("connected", frame(), () => 0), false);
    assert.equal(button.hidden, true, "ไบต์ยังมา: ไม่มีปุ่มลองใหม่");
  }
  assert.equal(screen.tick("connected", frame(), () => 0), true, "ถึง 55 วินาที: เปิด");
  assert.equal(screen.read().open, "capped");
  assert.equal(screen.read().text, `${MAP_COVER_TEXT.ready} ทุ่งใบอ่อน`);
  const scene = src("scenes/FieldScene.ts");
  assert.match(scene, /if \(this\.transferTo\) \{\s*this\.transferJoined = true;[^}]*this\.transferJoinedAt \?\?= this\.link\.joinStartedAt \?\? performance\.now\(\);/, "จดเวลาได้ห้องตอนได้ห้องจริง · (G9.82 ต่อ) นับจากตอนเริ่มขอห้อง");
  assert.match(scene, /this\.transferTo = e\.toMapId;\s*this\.transferJoined = false;\s*this\.transferJoinedAt = undefined;/);
  assert.match(scene, /joinedAt: this\.transferJoinedAt \}[^\n]*\n\s*maxMs: mapCoverLimit\(here \?\? this\.transferTo\),/);
  // ภาพไม่หยุดโหลดเมื่อจอเปิด: ฉากไม่สั่งหยุด/ยกเลิกภาพแมพตอนมาถึง
  const body = scene.slice(scene.indexOf("private checkArrival("), scene.indexOf("private *targetCandidates("));
  assert.doesNotMatch(body, /cancel(Art|Pictures)|stopArt|abort/);
});

test("G9.123 joined but our own character never comes: button after 8 s, page reload after 20 s; a dropped link or a character that comes resets it", () => {
  const g = new MapCoverGate(0);
  const none = { joined: true, coverage: undefined, failures: 0 };
  g.step(0, { ...none, joined: false });
  assert.deepEqual([g.step(1000, none).lost, g.step(8999, none).help], [undefined, false]);
  const at8 = g.step(9000, none);
  assert.deepEqual([at8.lost, at8.help, at8.reload, at8.open], [true, true, undefined, undefined]);
  // หลุดกลางทาง: ตัวต่อเซิร์ฟเวอร์ต่อใหม่เอง นับใหม่หลังต่อได้
  assert.equal(g.step(15_000, { ...none, joined: false }).lost, undefined);
  assert.equal(g.step(16_000, none).lost, undefined);
  assert.equal(g.step(35_999, none).reload, undefined);
  assert.equal(g.step(36_000, none).reload, true);
  // ตัวเรามาแล้ว: ไม่โหลดหน้าใหม่ แม้ภาพยังช้า
  const slow = g.step(60_000, { ...none, coverage: 0.4 });
  assert.deepEqual([slow.lost, slow.reload], [undefined, undefined]);
});

test("G9.123 screen: the retry button reloads the page when our character is missing or drawing is broken; the automatic reload happens once", () => {
  const { screen, button } = screenPage();
  const saved = new Map<string, string>();
  Object.assign(globalThis, { sessionStorage: { getItem: (k: string) => saved.get(k) ?? null, setItem: (k: string, v: string) => void saved.set(k, v) } });
  try {
    screen.show("ทุ่ง", "meadow-01");
    const run = (from: number, to: number, frame: object) => { for (let t = from; t <= to; t += 500) { clock = 10_000 + t; screen.tick("connected", frame as never, () => 0); } };
    run(0, 8500, { joined: true });
    assert.equal(button.hidden, false, "ปุ่มขึ้นเอง");
    button.listeners.get("click")![0]!({});
    assert.equal(reloads.length, 1, "กดแล้วโหลดหน้าใหม่ ไม่ใช่ขอภาพ");
    run(9000, 30_000, { joined: true });
    assert.equal(reloads.length, 2, "โหลดเองครั้งเดียว");
    // หน้าใหม่แล้วยังค้างอีก: เหลือปุ่ม ไม่วนโหลดเอง
    screen.show("ทุ่ง", "meadow-01");
    run(31_000, 60_000, { joined: true });
    assert.equal(reloads.length, 2);
    // วาดพัง: ปุ่มขึ้นทันทีและโหลดหน้าใหม่ แม้ตัวเรามาแล้ว
    screen.show("ทุ่ง", "meadow-01");
    const here = { joined: true, mapId: "meadow-01", items: items(1, 4) };
    run(61_000, 61_500, here);
    assert.equal(button.hidden, true);
    screen.stuck();
    run(62_000, 62_500, here);
    assert.equal(button.hidden, false);
    button.listeners.get("click")![0]!({});
    assert.equal(reloads.length, 3);
  } finally {
    Reflect.deleteProperty(globalThis, "sessionStorage");
  }
});

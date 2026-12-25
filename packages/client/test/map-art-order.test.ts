// (G9.78) ลำดับเริ่มโหลดภาพแมพ: ของในจอก่อน · จอโหลดขึ้นอยู่ = ของรอบจอและภาพพื้นรวมรอ · เจ้าของไฟล์: ทีม G (23 ธ.ค. 2026)
// ที่มา: รอบทดสอบเน็ตช้า 1.6 Mbps (ทีม D, dbd816ac) เมือง→ทุ่ง 63.4 วินาที · แคชของเบราว์เซอร์บอกว่า
// ชิ้นพื้นแถวเหนือจอ 4 ชิ้น (ยังไม่เห็น) เริ่มก่อนชิ้นในจอทั้ง 6 และของรอบจอ 2.7 MB โหลดระหว่างจอขึ้น
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { MapArt } from "../src/art/world/map-art.ts";

const src = (p: string) => readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8");

type Rect = { x: number; y: number; width: number; height: number };
type Started = { file: string; pri: number };
type Sprite = { file: string; x: number; y: number; w: number; h: number };

/** ทุ่ง v64: 8 × 6 ชิ้น ชิ้นละ 960 × 720 เรียงแถวบนก่อนแบบใน manifest จริง (0-0 1-0 … 7-0 0-1 …) */
const MEADOW_TILES = Array.from({ length: 48 }, (_, i) => {
  const c = i % 8, r = Math.floor(i / 8);
  return { file: `ground/${c}-${r}.webp`, x: c * 960, y: r * 720, worldWidth: 960, worldHeight: 720 };
});
/** จุดมาถึงจากเมือง (5500, 3808) จอ 1366 × 768 ที่ซูม 100% (0.805) = กล้อง 1697 × 954 */
const ARRIVAL: Rect = { x: 4652, y: 3331, width: 1697, height: 954 };
const IN_VIEW = ["4-4", "5-4", "6-4", "4-5", "5-5", "6-5"].map((t) => `ground/${t}.webp`);
const NEAR = ["4-3", "5-3", "6-3", "7-3", "7-4", "7-5"].map((t) => `ground/${t}.webp`);

/** MapArt สร้างใน node ไม่ได้ (import.meta.env) จึงตั้งค่าภายในตรง ๆ · start() จดลำดับแทนการโหลดจริง */
function fakeArt(opts: { sprites?: Sprite[]; paintedInGround?: boolean } = {}) {
  const art = Object.create(MapArt.prototype) as MapArt & Record<string, unknown>;
  const started: Started[] = [];
  const pending = new Map<string, number>();
  const deck = (opts.sprites ?? []).map((s) => ({
    spec: { file: s.file, worldWidth: s.w, worldHeight: s.h, layer: "deck" },
    left: s.x, top: s.y, right: s.x + s.w, bottom: s.y + s.h,
  }));
  Object.assign(art, {
    layout: { id: "meadow-01", paintedInGround: !!opts.paintedInGround },
    manifest: { width: 7680, height: 4320, tiles: MEADOW_TILES, sprites: Object.fromEntries((opts.sprites ?? []).map((s) => [s.file, { file: s.file }])), shadow: { file: "prop-shadow.png" }, minimap: { file: "minimap.png" } },
    groundPicture: "/art/v71/map/meadow-01.webp",
    queue: new Map(),
    pending,
    cache: new Map(),
    aborts: new Map(),
    partial: new Map(),
    frameNeed: new Map(),
    cutOnce: new Set(),
    decodeSize: new Map(),
    sheetFiles: new Set(),
    water: [], deck, depth: [], actors: [],
    stat: { loads: 0, releases: 0, failures: 0, tilesShown: 0, tilesFallback: 0, propsDrawn: 0, redecodes: 0 },
    disposed: false,
    focus: false,
    batching: false,
    startedPri: new Map(),
    stillFrames: 0,
    ringFrom: 0,
    // (G18.87) สเกลถอดรหัส (ตัวสร้างจริงรับจาก world.ts) ประตูวางแผนอ่านทุกเฟรม
    scale: () => 1,
    start(file: string, _w: unknown, _h: unknown, pri: number) {
      pending.set(file, started.length);
      started.push({ file, pri });
    },
  });
  /** ไฟล์ที่เริ่มแล้วโหลดเสร็จ (ไม่เก็บภาพ) แล้วเริ่มคิวต่อ แบบ finally ของ start() จริง */
  const finish = (files: Iterable<string>) => {
    for (const f of [...files]) {
      pending.delete(f);
      (art as unknown as { cache: Map<string, unknown> }).cache.set(f, { bitmap: {} });
    }
    (art as unknown as { pump(): void }).pump();
  };
  const request = (file: string, pri: number) => (art as unknown as { request(f: string, w?: number, h?: number, p?: number): void }).request(file, undefined, undefined, pri);
  return { art, started, pending, finish, request };
}

test("G9.78 MapArt.update starts the six ground pieces in view first, not the row above the view that comes first in the manifest", () => {
  const { art, started } = fakeArt();
  art.update(ARRIVAL);
  assert.deepEqual(started.map((s) => s.file).sort(), [...IN_VIEW].sort(), "6 ช่องแรกเป็นชิ้นในจอทั้งหมด");
  assert.ok(started.every((s) => s.pri === 0));
});

test("G9.78 MapArt: while a loading screen covers the map, only files the first screen draws start; near files start in priority order when it opens, and (G9.80) the ground picture after them", () => {
  const stream = { file: "stream-2.png", x: 5000, y: 3500, w: 900, h: 500 }; // ในจอ
  const bridge = { file: "bridge.png", x: 6700, y: 3700, w: 400, h: 300 }; // รอบจอ (ในระยะโหลดล่วงหน้า ห่าง 351 เกินแถบที่จอโหลดรอ)
  const { art, started, pending, finish, request } = fakeArt({ sprites: [stream, bridge] });
  art.setFocus(true);
  // manifest มา: ภาพพื้นรวมกับเงาเข้าคิวก่อนเฟรมแรก (loadManifest)
  request("/art/v71/map/meadow-01.webp", 1);
  request("prop-shadow.png", 1);
  assert.deepEqual(started.map((s) => s.file), ["prop-shadow.png"], "ภาพพื้นรวมรอ เงา (เล็ก ใช้วาดทันที) เริ่มได้");
  art.update(ARRIVAL);
  (art as unknown as { stat: { tilesShown: number } }).stat.tilesShown = 6;
  assert.equal(pending.size, 6);
  finish([...pending.keys()]);
  finish([...pending.keys()]);
  const during = started.map((s) => s.file);
  assert.deepEqual([...during].sort(), ["prop-shadow.png", ...IN_VIEW, "stream-2.png"].sort(), "ระหว่างจอขึ้น: ชิ้นพื้นในจอ ของในจอ และเงาเท่านั้น");
  finish([...pending.keys()]);
  assert.equal(started.length, during.length, "ไม่มีอะไรเริ่มเพิ่มจนจอเปิด");
  art.setFocus(false);
  const after = () => started.slice(during.length).map((s) => s.file);
  assert.deepEqual(after(), [], "จอเปิด: ไฟล์รอบจอรอ 300 ms ให้รู้ทิศที่เดิน · (G9.80 ต่อ) ภาพพื้นรวมรอไฟล์รอบจอ");
  (art as unknown as { ringFrom: number }).ringFrom = 0;
  finish([]);
  // (G9.78 1.1) รอบจอ 3 ช่อง ใกล้ก่อน: สะพานห่างขอบขวา 351 · 7-4 7-5 ห่าง 371 · แถวบนห่าง 451
  assert.deepEqual(after(), ["bridge.png", "ground/7-4.webp", "ground/7-5.webp"], "ไฟล์รอบจอไม่เกิน 3 ไฟล์ ใกล้กล้องก่อน");
  finish([...pending.keys()]);
  assert.deepEqual(after().slice(3).sort(), ["ground/4-3.webp", "ground/5-3.webp", "ground/6-3.webp"].sort());
  finish([...pending.keys()]);
  assert.equal(after().at(-1), "ground/7-3.webp", "มุม (ห่าง 584) ท้ายสุดของรอบจอ");
  assert.equal(art.picturesFree, false, "รอบจอยังโหลด: ภาพแผนที่ทั้งแมพยังรอ");
  finish([...pending.keys()]);
  assert.equal(after().at(-1), "/art/v71/map/meadow-01.webp", "(G9.80 ต่อ) รอบจอครบ: ภาพพื้นรวม (= ภาพมินิแมป) เริ่มต่อทันที");
  assert.equal(art.picturesFree, true);
});

test("G9.80 MapArt: the whole-map picture starts 10 s after the open even while files around the view still load, and waits again under the next loading screen", () => {
  const { art, started, pending, finish, request } = fakeArt();
  const a = art as unknown as { stat: { tilesShown: number }; ringFrom: number; openedAt: number };
  art.setFocus(true);
  request("/art/v71/map/meadow-01.webp", 1);
  art.update(ARRIVAL);
  a.stat.tilesShown = 6;
  finish([...pending.keys()]);
  art.setFocus(false);
  a.ringFrom = 0;
  finish([]);
  assert.equal(pending.size, 3, "รอบจอ 3 ไฟล์กำลังโหลด");
  assert.ok(!started.some((s) => s.file.endsWith("meadow-01.webp")));
  a.openedAt = performance.now() - 9_999;
  finish([]);
  assert.ok(!started.some((s) => s.file.endsWith("meadow-01.webp")), "ยังไม่ครบ 10 วินาที");
  a.openedAt = performance.now() - 10_000;
  finish([]);
  assert.equal(started.at(-1)!.file, "/art/v71/map/meadow-01.webp", "ครบ 10 วินาทีหลังจอเปิด: เริ่ม (ช่องว่างยังเหลือ)");
  assert.equal(art.picturesFree, true);
  art.setFocus(true);
  assert.equal(art.picturesFree, false, "จอโหลดขึ้นใหม่: รอใหม่");
  art.setFocus(false);
  assert.equal(art.picturesFree, false, "จอเปิดรอบใหม่: นับ 10 วินาทีใหม่");
});

test("G9.80 MapArt: files behind the walking direction (they start only when the player stops) do not keep the whole-map picture waiting", () => {
  const { art, pending, finish } = fakeArt();
  const a = art as unknown as { stat: { tilesShown: number }; ringFrom: number; queue: Map<string, { pri: number; rank?: number }> };
  art.setFocus(true);
  art.update(ARRIVAL);
  a.stat.tilesShown = 6;
  finish([...pending.keys()]);
  art.setFocus(false);
  a.ringFrom = 0;
  for (let i = 0; i < 4; i++) finish([...pending.keys()]);
  assert.equal(pending.size, 0);
  a.queue.set("ground/0-0.webp", { pri: 3, rank: Infinity });
  assert.equal(art.picturesFree, true, "เหลือแต่ไฟล์ด้านหลังทิศที่เดิน = รอบจอครบแล้ว");
});

test("G9.78 MapArt: on a map drawn as one picture, the picture is the ground in view, so it does not wait for the loading screen", () => {
  const { art, started, request } = fakeArt({ paintedInGround: true });
  art.setFocus(true);
  request("/art/v71/map/meadow-01.webp", 1);
  assert.deepEqual(started.map((s) => s.file), ["/art/v71/map/meadow-01.webp"]);
});

test("G9.78 MapArt: queued files are ranked again every frame, so a file in view on an earlier frame does not keep its in-view rank", () => {
  const { art, started, pending, finish } = fakeArt();
  // เฟรมแรก กล้องยังอยู่ที่อื่น (แถว 2–3 กว้าง 4 ชิ้น = 8 ชิ้นในจอ): 6 ชิ้นเริ่ม 6-3 กับ 7-3 รอคิวด้วยลำดับในจอ
  art.update({ x: 3900, y: 1500, width: 3700, height: 900 });
  assert.deepEqual(started.map((s) => s.file), ["4-2", "5-2", "6-2", "7-2", "4-3", "5-3"].map((t) => `ground/${t}.webp`));
  // กล้องมาที่จุดมาถึง: 6-3 กับ 7-3 เหลือแค่รอบจอ · เดิมยังถือลำดับในจอและเข้าคิวก่อน จึงได้ช่องก่อนชิ้นในจอจริง
  art.update(ARRIVAL);
  finish([...pending.keys()]);
  assert.deepEqual(started.slice(6, 12).map((s) => s.file).sort(), [...IN_VIEW].sort(), "ชิ้นในจอตอนนี้ได้ 6 ช่องถัดไป");
  finish([...pending.keys()]);
  assert.ok(started.slice(12).some((s) => s.file === "ground/6-3.webp"), "ชิ้นที่เคยอยู่ในจอโหลดต่อทีหลังตามลำดับรอบจอ");
});

test("G9.78 MapArt.arrivalKnown: the list of things in view is complete only after the manifest, the first ground draw and the first file pass for this camera", () => {
  const { art } = fakeArt();
  const a = art as unknown as { arrivalKnown: boolean; stat: { tilesShown: number }; visibleFiles?: Set<string>; manifest?: unknown };
  assert.equal(a.arrivalKnown, false, "ยังไม่วาดพื้น");
  a.stat.tilesShown = 6;
  assert.equal(a.arrivalKnown, false, "วาดพื้นแล้วแต่ยังไม่ไล่ขอไฟล์ของกล้องนี้");
  art.update(ARRIVAL);
  assert.equal(a.arrivalKnown, true);
  a.manifest = undefined;
  assert.equal(a.arrivalKnown, false, "manifest ยังไม่มา");
  const { art: painted } = fakeArt({ paintedInGround: true });
  (painted as unknown as { stat: { tilesShown: number } }).stat.tilesShown = 1;
  assert.equal((painted as unknown as { arrivalKnown: boolean }).arrivalKnown, true, "แมพภาพเดียว: ไม่มีไฟล์ของประกอบแยก");
});

test("G9.78 world: the cover counts nothing until the map's list is known (leaf slimes ready at once no longer make an early 62% that then freezes), and the scene sets the loading-screen focus", () => {
  const world = src("art/world/world.ts");
  assert.match(world, /mapChangeItems\(\)[\s\S]*?if \(this\.props\?\.art && !this\.props\.art\.arrivalKnown\) return \{ done: 0, total: 1, failures, bytesAt \};[\s\S]*?for \(const m of this\.monsters\.values\(\)\)/, "ยังไม่รู้ของแมพ = 0 ก่อนนับมอน");
  assert.match(world, /if \(!this\.arrivalFocus \|\| this\.selfView\(\)\) art\.update\(view\);/, "จอโหลดขึ้น ตัวเรายังไม่มา = ยังไม่ขอไฟล์");
  assert.match(world, /if \(old && old !== art\) old\.dispose\(\);\s*art\?\.setFocus\(this\.arrivalFocus, this\.arrivalEntry\);/, "แมพใหม่รับโหมดจอโหลดตั้งแต่สร้าง");
  assert.match(world, /setArrivalFocus\(on: boolean, entry = false\): void \{\s*this\.arrivalFocus = on;\s*this\.arrivalEntry = on && entry;\s*this\.props\?\.art\?\.setFocus\(on, this\.arrivalEntry\);/);
  const scene = src("scenes/FieldScene.ts");
  assert.match(scene, /this\.world\.setArrivalFocus\?\.\(!!this\.arrival \|\| !!this\.transferScreen\?\.isShown, !!this\.arrival\);/, "จอแรกและจอเปลี่ยนแมพ · (G9.80 ต่อ) จอแรก = แถบรอบจอรอของในจอครบ");
});

/** (G9.78 1.1) จอเพิ่งเปิดที่จุดมาถึง ของในจอโหลดครบ · ไฟล์รอบจอยังรอ 300 ms จนเรียก wait() */
function opened(opts: { sprites?: Sprite[] } = {}) {
  const r = fakeArt(opts);
  r.art.setFocus(true);
  r.art.update(ARRIVAL);
  for (let i = 0; i < 4; i++) r.finish([...r.pending.keys()]);
  r.art.setFocus(false);
  r.finish([...r.pending.keys()]); // ภาพพื้นรวม
  const before = r.started.length;
  /** ผ่าน 300 ms หลังจอเปิดแล้ว */
  const wait = () => {
    (r.art as unknown as { ringFrom: number }).ringFrom = 0;
  };
  return { ...r, before, wait };
}
const shift = (dx: number, dy = 0): Rect => ({ ...ARRIVAL, x: ARRIVAL.x + dx, y: ARRIVAL.y + dy });

test("G9.78 1.1 MapArt: after the open, files around the view take at most 3 of the 6 slots, a file coming into view starts at once, and running downloads are not aborted", () => {
  const { art, started, pending, finish, before, wait } = opened();
  art.update(ARRIVAL);
  assert.equal(started.length, before, "300 ms แรกหลังจอเปิด: ยังไม่เริ่มไฟล์รอบจอ");
  wait();
  art.update(ARRIVAL);
  const ring = started.slice(before).map((s) => s.file);
  assert.equal(ring.length, 3, "ไม่เกิน 3 ไฟล์รอบจอ");
  assert.ok(ring.every((f) => NEAR.includes(f)));
  // ไปทางซ้าย 1000 (กล้องกระโดด = ไม่นับเป็นการเดิน): 3-4 3-5 เข้าจอ เริ่มทันทีในช่องที่ว่าง
  art.update(shift(-1000));
  const now = started.slice(before + 3).map((s) => s.file);
  assert.deepEqual(now.sort(), ["ground/3-4.webp", "ground/3-5.webp"], "ชิ้นที่เข้าจอเริ่มทันที");
  assert.ok(ring.every((f) => pending.has(f)), "ไฟล์รอบจอที่โหลดอยู่ไม่ถูกยกเลิก (เซิร์ฟเวอร์ไม่รับขอต่อกลางไฟล์)");
  // ไฟล์รอบจอจบ: ระหว่างที่ชิ้นในจอยังโหลด ไม่เริ่มไฟล์รอบจอใหม่ (เน็ตทั้งเส้นไปที่ของในจอ)
  finish(ring);
  assert.equal(started.length, before + 5, "ของในจอยังโหลดอยู่ = รอบจอรอ");
  finish(["ground/3-4.webp", "ground/3-5.webp"]);
  assert.ok(started.length > before + 5, "ของในจอครบ = รอบจอเริ่มต่อ");
});

test("G9.78 1.1 MapArt: while walking, only files ahead start (left or right alike); files behind or to the side wait until the player stops", () => {
  for (const [dir, ahead, behind] of [
    [-1, ["ground/3-4.webp", "ground/3-5.webp"], ["ground/7-4.webp", "ground/7-5.webp"]],
    [1, ["ground/7-4.webp", "ground/7-5.webp"], ["ground/3-4.webp", "ground/3-5.webp"]],
  ] as const) {
    const { art, started, before, wait } = opened();
    // เดินทีละ 2 px: กล้องเลื่อน 300 px ไปทาง dir (ชิ้นในจอยังเป็น 6 ชิ้นเดิม · 3-x และ 7-x อยู่ในระยะโหลดล่วงหน้าทั้งคู่)
    // ผู้เล่นเริ่มเดินใน 300 ms แรกหลังจอเปิด (ไฟล์รอบจอยังไม่เริ่ม) แล้วเดินต่อ
    const base = dir < 0 ? 0 : -300;
    art.update(shift(base));
    for (let x = 2; x <= 20; x += 2) art.update(shift(base + dir * x));
    wait();
    for (let x = 22; x <= 300; x += 2) art.update(shift(base + dir * x));
    const walking = started.slice(before).map((s) => s.file);
    assert.ok(walking.length > 0, `เดิน ${dir}: มีไฟล์ด้านหน้าเริ่ม`);
    assert.ok(walking.every((f) => !(behind as readonly string[]).includes(f) && !f.includes("-3.")), `เดิน ${dir}: ไม่เริ่มไฟล์ด้านหลังหรือแถวบน: ${walking}`);
    assert.ok(walking.some((f) => (ahead as readonly string[]).includes(f)), `เดิน ${dir}: ชิ้นด้านหน้าเริ่ม: ${walking}`);
  }
});

// (G9.80 ต่อ 5 · หัวหน้าสั่ง) วัดที่ 1.6 Mbps: เมืองเปิดแล้วเดินไปประตูทันที ไฟล์รอบจุดเกิดที่ยังวิ่งอยู่กินเน็ตของของบนทาง (พื้นเบลอ 11.2 วินาที)
test("G9.80 cont. 5 MapArt: walking after the open, a running file behind or beside the walk that is under half in is cancelled, once, so files ahead get the line; standing still, past half or already cancelled once = it keeps loading", () => {
  const { art, started, pending, before, wait } = opened();
  wait();
  art.update(ARRIVAL); // ยืนอยู่: ไฟล์รอบจอ 3 ไฟล์เริ่ม (ใกล้ก่อน: คอลัมน์ 7 และแถว 3)
  const ring = started.slice(before).map((s) => s.file);
  assert.equal(ring.length, 3);
  const inner = art as unknown as { aborts: Map<string, AbortController>; partial: Map<string, number>; pending: Map<string, number>; cutFiles: number };
  const acs = new Map(ring.map((f) => [f, new AbortController()] as const));
  for (const [f, ac] of acs) inner.aborts.set(f, ac);
  const [f0, f1, f2] = ring as [string, string, string];
  inner.partial.set(f1, 0.6); // มาเกินครึ่งแล้ว
  for (let i = 0; i < 40; i++) art.update(ARRIVAL);
  assert.equal(inner.cutFiles, 0, "ยืนเฉย ๆ = ไม่ยกเลิก");
  // เดินซ้ายทีละ 2 px จนคอลัมน์ 3 (ด้านหน้า) เข้าระยะโหลดล่วงหน้า · ไฟล์ที่โหลดอยู่อยู่ด้านหลังและด้านบน
  for (let x = 2; x <= 120; x += 2) art.update(shift(-x));
  assert.equal(acs.get(f0)!.signal.aborted, true, "ด้านหลัง ไม่ถึงครึ่ง = ยกเลิก");
  assert.equal(acs.get(f2)!.signal.aborted, true);
  assert.equal(acs.get(f1)!.signal.aborted, false, "เกินครึ่ง = โหลดต่อ");
  assert.ok(pending.has(f1) && !pending.has(f0) && !pending.has(f2));
  assert.equal(inner.cutFiles, 2);
  const ahead = started.slice(before + 3).map((s) => s.file);
  assert.ok(ahead.includes("ground/3-4.webp") && ahead.includes("ground/3-5.webp"), `ด้านหน้าได้ช่อง: ${ahead}`);
  // ไฟล์ที่เคยยกเลิกเริ่มใหม่ (เช่นหยุดเดินแล้วเดินต่อ): เดินอีกก็ไม่ยกเลิกซ้ำ · ไฟล์ด้านหน้าที่โหลดอยู่ก็ไม่ยกเลิก
  const again = new AbortController();
  inner.pending.set(f0, 99);
  inner.aborts.set(f0, again);
  const front = new AbortController();
  inner.aborts.set("ground/3-4.webp", front);
  for (let x = 122; x <= 160; x += 2) art.update(shift(-x));
  assert.equal(again.signal.aborted, false, "ยกเลิกได้ครั้งเดียว");
  assert.equal(front.signal.aborted, false, "ทางที่เดินไป = โหลดต่อ");
  assert.equal(inner.cutFiles, 2);
});

test("G9.80 cont. 5 MapArt.viewLoading is true only while a file in view is missing, and the scene passes it to the picture line every frame", () => {
  const { art, finish, pending } = opened();
  const v = () => (art as unknown as { viewLoading: boolean }).viewLoading;
  assert.equal(v(), false, "ของในจอครบ");
  art.update(shift(-1000)); // 3-4 3-5 เข้าจอ
  assert.equal(v(), true);
  finish(["ground/3-4.webp", "ground/3-5.webp"]);
  art.update(shift(-1000));
  assert.equal(v(), false, `ครบอีกครั้ง (ที่ค้าง: ${[...pending.keys()]})`);
  assert.match(src("art/world/world.ts"), /mapViewLoading\(\): boolean \{\s*return this\.props\?\.art\?\.viewLoading \?\? false;/);
  assert.match(src("scenes/FieldScene.ts"), /setLineBusy\(this\.world\.mapViewLoading\?\.\(\) \?\? false\);/);
});

test("G9.78 1.1 MapArt: standing still again (30 still frames) lets files on every side start, closest first", () => {
  const { art, started, pending, finish, wait } = opened();
  for (let x = 2; x <= 20; x += 2) art.update(shift(-x));
  wait();
  for (let x = 22; x <= 300; x += 2) art.update(shift(-x));
  finish([...pending.keys()]);
  const n = started.length;
  for (let i = 0; i < 32; i++) art.update(shift(-300));
  // กล้องที่ x 4352–6049: แถวบนห่าง 451 · คอลัมน์ 7 (ด้านหลัง) ห่าง 671
  assert.deepEqual(started.slice(n).map((s) => s.file).sort(), ["ground/4-3.webp", "ground/5-3.webp", "ground/6-3.webp"], "หยุดเดิน: ไฟล์รอบจอทุกด้านเริ่มได้ ใกล้ก่อน");
  finish([...pending.keys()]);
  assert.ok(started.slice(n + 3).some((s) => s.file === "ground/7-4.webp" || s.file === "ground/7-5.webp"), "แล้วด้านหลัง");
});

test("G9.78 1.1 MapArt: a queued file that is no longer near the view leaves the queue (it used to wait last forever, which also kept the map counted as busy)", () => {
  const { art } = fakeArt();
  const queue = (art as unknown as { queue: Map<string, unknown> }).queue;
  // กล้องแถว 2–3: แถว 1 อยู่ในระยะโหลดล่วงหน้า (ห่าง 60) เข้าคิว
  art.update({ x: 3900, y: 1500, width: 3700, height: 900 });
  assert.ok(queue.has("ground/4-1.webp"));
  // กล้องมาที่จุดมาถึง: แถว 1 ห่าง 1891 เกินระยะโหลดล่วงหน้า = ออกจากคิว
  art.update(ARRIVAL);
  assert.equal(queue.has("ground/4-1.webp"), false);
  assert.ok(queue.has("ground/7-3.webp"), "ชิ้นที่ยังอยู่ใกล้ยังรอคิว");
});

test("G9.78 1.1 MapArt: a file in view that has been loading for 15 s no longer holds back the ring (a map file has no time limit, so a hung download would block it for good)", () => {
  const { art, started, pending, finish, before, wait } = opened();
  wait();
  art.update(ARRIVAL);
  finish([...pending.keys()]);
  finish([...pending.keys()]);
  // ไปทางซ้าย 1000 (กล้องกระโดด): 3-4 3-5 เข้าจอ เริ่มทันที แล้วค้าง (ไม่จบไม่พลาด)
  art.update(shift(-1000));
  const hung = ["ground/3-4.webp", "ground/3-5.webp"];
  assert.ok(hung.every((f) => pending.has(f)));
  const n = started.length;
  art.update(shift(-1000));
  assert.equal(started.length, n, "ไฟล์ในจอเพิ่งเริ่ม: รอบจอรอ");
  const at = (art as unknown as { startedPri: Map<string, { pri: number; at: number }> }).startedPri;
  for (const f of hung) at.get(f)!.at -= 15001;
  art.update(shift(-1000));
  assert.ok(started.length > n, "ค้างเกิน 15 วินาที: รอบจอเริ่มต่อ");
  assert.ok(started.length - n <= 3, "ยังไม่เกิน 3 ช่อง");
  void before;
});

test("G9.78 1.2 MapArt: under the loading screen, files within 200 px of the view load after the files in view, nearest first, and the screen waits for them", () => {
  const near = { file: "rock.png", x: 6400, y: 3700, w: 100, h: 100 }; // ห่างขอบขวา 51 = ในแถบ
  const edge = { file: "bridge.png", x: 6520, y: 3700, w: 300, h: 200 }; // ห่าง 171 = ในแถบ
  const far = { file: "sign.png", x: 6600, y: 3700, w: 100, h: 100 }; // ห่าง 251 = รอจอเปิด
  const { art, started, pending, finish } = fakeArt({ sprites: [near, edge, far] });
  const a = art as unknown as { arrivalItems(): { done: number; total: number }; stat: { tilesShown: number; tilesFallback: number }; tilesPartial: number; ready: boolean };
  a.tilesPartial = 0;
  art.setFocus(true);
  art.update(ARRIVAL);
  a.stat.tilesShown = 6;
  a.stat.tilesFallback = 6;
  assert.deepEqual(started.map((s) => s.file).sort(), [...IN_VIEW].sort(), "ของในจอก่อน แถบรอบจอรอ");
  assert.equal(a.arrivalItems().total, 6 + 2, "จอโหลดนับชิ้นพื้นในจอ 6 + แถบรอบจอ 2 (ป้ายห่าง 251 ไม่นับ)");
  finish([...pending.keys()]);
  a.stat.tilesFallback = 0;
  assert.deepEqual(started.slice(6).map((s) => s.file), ["rock.png", "bridge.png"], "แถบรอบจอ ใกล้ก่อน");
  const mid = a.arrivalItems();
  assert.ok(mid.done < mid.total, "แถบยังไม่มา = จอโหลดยังไม่ครบ");
  finish([...pending.keys()]);
  const end = a.arrivalItems();
  assert.equal(end.done, end.total, "แถบมาครบ = จอโหลดครบ");
  assert.ok(!started.some((s) => s.file === "sign.png" || NEAR.includes(s.file)), "ไฟล์รอบจอที่ไกลกว่าแถบยังรอจอเปิด");
});

test("G9.78 1.2 MapArt: the band waits until nothing in view is loading, counts for at most 5 s after its first file starts, then unstarted band files wait for the screen to open", () => {
  const band = [21, 71, 121, 171].map((gap, i) => ({ file: `b${i}.png`, x: 6349 + gap, y: 3700, w: 40, h: 40 }));
  const { art, started, pending, finish } = fakeArt({ sprites: band });
  const a = art as unknown as { arrivalItems(): { done: number; total: number }; stat: { tilesShown: number; tilesFallback: number }; tilesPartial: number; bandUntil?: number };
  a.tilesPartial = 0;
  art.setFocus(true);
  art.update(ARRIVAL);
  a.stat.tilesShown = 6;
  a.stat.tilesFallback = 6;
  assert.deepEqual(started.map((s) => s.file).sort(), [...IN_VIEW].sort(), "ของในจอก่อน");
  assert.equal(a.bandUntil, undefined, "แถบยังไม่เริ่ม = ยังไม่จับเวลา");
  // ของในจอยังโหลดอยู่บางส่วน: แถบยังไม่เริ่ม (ไม่แย่งเน็ตของในจอ)
  finish([...pending.keys()].slice(0, 5));
  assert.ok(!started.some((s) => s.file.startsWith("b")), "ของในจอยังโหลด แถบไม่เริ่ม");
  const before = performance.now();
  finish([...pending.keys()]);
  a.stat.tilesFallback = 0;
  assert.deepEqual(started.slice(6).map((s) => s.file), ["b0.png", "b1.png", "b2.png"], "แถบ ใกล้ก่อน 3 ไฟล์");
  assert.ok(a.bandUntil! >= before + 5000 && a.bandUntil! <= performance.now() + 5000, "จับเวลา 5 วินาทีจากไฟล์แรกของแถบ");
  assert.equal(a.arrivalItems().total, 6 + 4, "แถบนับในจอโหลด");
  // เกิน 5 วินาที: แถบไม่นับแล้ว จอโหลดครบ · ไฟล์แถบที่ยังไม่เริ่มรอจอเปิด
  a.bandUntil = performance.now() - 1;
  const end = a.arrivalItems();
  assert.deepEqual([end.done, end.total], [6, 6], "เลิกนับแถบ");
  finish(["b0.png"]);
  assert.ok(!started.some((s) => s.file === "b3.png"), "ไฟล์แถบที่ยังไม่เริ่มรอจอเปิด");
  art.setFocus(false);
  art.setFocus(true);
  assert.equal(a.bandUntil, undefined, "จอโหลดขึ้นใหม่ = เริ่มนับใหม่");
});

test("G9.80 cont. 3 MapArt: under the first screen the band neither counts nor loads (files out of the camera wait for the open), then loads first after it, nearest first", () => {
  const band = [21, 71].map((gap, i) => ({ file: `b${i}.png`, x: 6349 + gap, y: 3700, w: 40, h: 40 }));
  const { art, started, pending, finish } = fakeArt({ sprites: band });
  const a = art as unknown as {
    arrivalItems(): { done: number; total: number };
    stat: { tilesShown: number; tilesFallback: number };
    tilesPartial: number;
    startedPri: Map<string, { pri: number; at: number }>;
    bandUntil?: number;
    ringFrom: number;
  };
  a.tilesPartial = 0;
  art.setFocus(true, true);
  art.update(ARRIVAL);
  a.stat.tilesShown = 6;
  a.stat.tilesFallback = 6;
  assert.equal(a.arrivalItems().total, 6, "จอแรก: นับเฉพาะของในกล้อง ไม่นับแถบรอบจอ");
  finish([...pending.keys()].slice(0, 5));
  a.stat.tilesFallback = 1;
  for (const s of a.startedPri.values()) s.at -= 15_001;
  art.update(ARRIVAL);
  assert.ok(!started.some((s) => s.file.startsWith("b")), "จอแรก: แถบไม่เริ่มระหว่างจอขึ้น");
  finish([...pending.keys()]);
  a.stat.tilesFallback = 0;
  art.update(ARRIVAL);
  assert.ok(!started.some((s) => s.file.startsWith("b")), "ของในกล้องครบแล้วแถบก็ยังรอจอเปิด");
  const full = a.arrivalItems();
  assert.equal(full.done, full.total, "ของในกล้องครบ = 100% เปิดได้เลย ไม่รอแถบ 5 วินาที");
  assert.equal(a.bandUntil, undefined, "แถบไม่ได้เริ่ม = ไม่จับเวลา");
  art.setFocus(false);
  finish([...pending.keys()]); // ภาพพื้นรวม
  a.ringFrom = 0;
  art.update(ARRIVAL);
  assert.deepEqual(started.filter((s) => s.file.startsWith("b")).map((s) => s.file), ["b0.png", "b1.png"], "จอเปิดแล้ว: แถบเริ่มก่อน ใกล้ก่อน");
});

// (G9.80 ต่อ 4 · หัวหน้าสั่ง) วัดที่ 1.6 Mbps: เมืองยังเริ่มชิ้นพื้นรอบประตู 4 ชิ้นกับของประกอบหลังได้ตั๋วเข้าทุ่ง (ราว 1.3 MB)
test("G9.80 cont. 4 MapArt: once a ticket to another map arrives, the old map starts nothing more and cancels its running downloads; if the new room is the same map after all, it loads on", () => {
  const { art, started, pending, finish, wait } = opened();
  wait();
  art.update(ARRIVAL); // รอบจอเริ่มโหลด
  assert.ok(pending.size > 0);
  const aborts = (art as unknown as { aborts: Map<string, AbortController> }).aborts;
  const running = [...pending.keys()].map((f) => {
    const ac = new AbortController();
    aborts.set(f, ac);
    return ac;
  });
  art.setLeaving(true); // ได้ตั๋วเข้าทุ่ง
  assert.ok(running.every((ac) => ac.signal.aborted), "ไฟล์ที่กำลังโหลดถูกยกเลิก");
  for (const f of [...pending.keys()]) pending.delete(f); // แบบ finally ของ start() หลังยกเลิก
  const n = started.length;
  art.update(shift(-1000)); // ใต้จอยังเดินอยู่ (กล้องขยับ)
  finish([]);
  assert.equal(started.length, n, "ระหว่างรอห้องใหม่ไม่เริ่มไฟล์ใหม่ (รวมชิ้นที่เข้ากล้อง)");
  art.setLeaving(false); // ห้องใหม่เป็นแมพเดิม
  art.update(shift(-1000));
  assert.ok(started.length > n, "โหลดต่อ");
  assert.ok(started.slice(n).some((s) => s.file === "ground/3-4.webp"), "ชิ้นในกล้องได้ก่อน");
});

test("G9.80 MapArt: under a map-change screen the band keeps the 15 s way out (unchanged), and leaving first-screen mode applies it at once", () => {
  const band = [21].map((gap, i) => ({ file: `b${i}.png`, x: 6349 + gap, y: 3700, w: 40, h: 40 }));
  const { art, started, pending, finish } = fakeArt({ sprites: band });
  const a = art as unknown as { startedPri: Map<string, { pri: number; at: number }> };
  art.setFocus(true, true);
  art.update(ARRIVAL);
  finish([...pending.keys()].slice(0, 5));
  for (const s of a.startedPri.values()) s.at -= 15_001;
  art.update(ARRIVAL);
  assert.ok(!started.some((s) => s.file === "b0.png"));
  art.setFocus(true, false);
  assert.ok(started.some((s) => s.file === "b0.png"), "จอเปลี่ยนแมพ: ไฟล์ในจอค้างเกิน 15 วินาที แถบเริ่มได้");
});

// ---------- (G18.87 แชมป์ ทีม G 25 ธ.ค. 2026 · หัวหน้าสั่ง) วางแผนไฟล์ไม่ทุกเฟรม ----------

/** นับครั้งที่ update() วางแผน (requestView) */
function countPlans(art: MapArt): () => number {
  const a = art as unknown as { requestView(...args: unknown[]): void };
  const real = a.requestView;
  let n = 0;
  a.requestView = function (this: unknown, ...args: unknown[]) {
    n++;
    return real.apply(this, args);
  };
  return () => n;
}

test("G18.87 MapArt.update: a still camera plans the files once in 10 frames; a file that finished plans on the next frame", () => {
  const { art, pending, finish } = fakeArt();
  const plans = countPlans(art);
  for (let i = 0; i < 10; i++) art.update(ARRIVAL);
  assert.equal(plans(), 1, "กล้องนิ่ง: เฟรม 0 วางแผน เฟรม 1–9 ใช้แผนเดิม");
  art.update(ARRIVAL);
  assert.equal(plans(), 2, "เฟรม 10 (ครบ 10 เฟรมหลังแผนก่อน)");
  finish([[...pending.keys()][0]!]);
  art.update(ARRIVAL);
  assert.equal(plans(), 3, "ไฟล์เสร็จระหว่างเฟรม: วางแผนเฟรมถัดไป");
  art.update(ARRIVAL);
  assert.equal(plans(), 3);
});

test("G18.87 MapArt.update: walking, a ground piece entering the preload band is asked for at most 32 later than planning every frame did; a dash plans every frame", () => {
  const FILE = "ground/3-4.webp";
  const askedAt = (everyFrame: boolean): number => {
    const { art, pending } = fakeArt();
    const a = art as unknown as { queue: Map<string, unknown>; cache: Map<string, unknown>; planGate?: { touch(): void } };
    for (let i = 0; i < 60; i++) {
      if (everyFrame) a.planGate?.touch();
      const x = ARRIVAL.x - 6 * i;
      art.update({ ...ARRIVAL, x });
      if (a.queue.has(FILE) || pending.has(FILE) || a.cache.has(FILE)) return x;
    }
    return NaN;
  };
  const today = askedAt(true);
  const now = askedAt(false);
  assert.ok(Number.isFinite(today) && Number.isFinite(now), `${today} ${now}`);
  assert.ok(today - now >= 0 && today - now <= 32, `ขอช้ากว่าเดิม ${today - now} (ไม่เกิน 32)`);
  const { art } = fakeArt();
  const plans = countPlans(art);
  for (let i = 0; i < 6; i++) art.update({ ...ARRIVAL, x: ARRIVAL.x + 40 * i });
  assert.equal(plans(), 6, "พุ่ง 40 ต่อเฟรม: วางแผนทุกเฟรม");
});

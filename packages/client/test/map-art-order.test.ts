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
    decodeSize: new Map(),
    sheetFiles: new Set(),
    water: [], deck, depth: [], actors: [],
    stat: { loads: 0, releases: 0, failures: 0, tilesShown: 0, tilesFallback: 0, propsDrawn: 0, redecodes: 0 },
    disposed: false,
    focus: false,
    batching: false,
    start(file: string, _w: unknown, _h: unknown, pri: number) {
      pending.set(file, started.length);
      started.push({ file, pri });
    },
  });
  /** ไฟล์ที่เริ่มแล้วโหลดเสร็จ (ไม่เก็บภาพ) แล้วเริ่มคิวต่อ แบบ finally ของ start() จริง */
  const finish = (files: Iterable<string>) => {
    for (const f of files) pending.delete(f);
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

test("G9.78 MapArt: while a loading screen covers the map, only files the first screen draws start; the ground picture and near files wait and start in priority order when it opens", () => {
  const stream = { file: "stream-2.png", x: 5000, y: 3500, w: 900, h: 500 }; // ในจอ
  const bridge = { file: "bridge.png", x: 6500, y: 3700, w: 400, h: 300 }; // รอบจอ (ในระยะโหลดล่วงหน้า)
  const { art, started, pending, finish, request } = fakeArt({ sprites: [stream, bridge] });
  art.setFocus(true);
  // manifest มา: ภาพพื้นรวมกับเงาเข้าคิวก่อนเฟรมแรก (loadManifest)
  request("/art/v71/map/meadow-01.webp", 1);
  request("prop-shadow.png", 1);
  assert.deepEqual(started.map((s) => s.file), ["prop-shadow.png"], "ภาพพื้นรวมรอ เงา (เล็ก ใช้วาดทันที) เริ่มได้");
  art.update(ARRIVAL);
  assert.equal(pending.size, 6);
  finish([...pending.keys()]);
  finish([...pending.keys()]);
  const during = started.map((s) => s.file);
  assert.deepEqual([...during].sort(), ["prop-shadow.png", ...IN_VIEW, "stream-2.png"].sort(), "ระหว่างจอขึ้น: ชิ้นพื้นในจอ ของในจอ และเงาเท่านั้น");
  finish([...pending.keys()]);
  assert.equal(started.length, during.length, "ไม่มีอะไรเริ่มเพิ่มจนจอเปิด");
  art.setFocus(false);
  const after = started.slice(during.length);
  assert.equal(after[0]?.file, "/art/v71/map/meadow-01.webp", "จอเปิด: ภาพพื้นรวม (รองชิ้นที่ยังไม่มา) ก่อน");
  assert.deepEqual(after.slice(1).map((s) => s.file).sort(), [...NEAR.slice(0, 5)].sort(), "แล้วชิ้นพื้นรอบจอ ตามช่องที่ว่าง");
  finish([...pending.keys()]);
  assert.ok(started.some((s) => s.file === "bridge.png") && started.at(-1)?.file === "bridge.png", "ของประกอบรอบจอท้ายสุด");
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
  assert.match(world, /if \(old && old !== art\) old\.dispose\(\);\s*art\?\.setFocus\(this\.arrivalFocus\);/, "แมพใหม่รับโหมดจอโหลดตั้งแต่สร้าง");
  assert.match(world, /setArrivalFocus\(on: boolean\): void \{\s*this\.arrivalFocus = on;\s*this\.props\?\.art\?\.setFocus\(on\);/);
  const scene = src("scenes/FieldScene.ts");
  assert.match(scene, /this\.world\.setArrivalFocus\?\.\(!!this\.arrival \|\| !!this\.transferScreen\?\.isShown\);/, "จอแรกและจอเปลี่ยนแมพ");
});

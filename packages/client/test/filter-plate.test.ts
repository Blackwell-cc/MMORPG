// (G18.93 แชมป์) filter สีของตัวละครผ่านแผ่นรองแผ่นเดียว: ชิ้นปกติลงแผ่น · ชิ้นบวกแสง (lighter) ลงโลกตรงหลังวางแผ่นที่ค้าง
// ctx ปลอมจดคำสั่ง (Node ไม่มีแคนวาส) · ภาพจริงเทียบในเบราว์เซอร์: tools/e2e/filter-plate-twins.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { NULL_CTX } from "../src/art/world/null-canvas.ts";
import { clipLayers, deviceRect, drawFiltered, layerClip, plateMode, plateStats, resetPlate } from "../src/art/world/filter-plate.ts";

type M = { a: number; b: number; c: number; d: number; e: number; f: number };
const I: M = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
const mul = (m: M, n: M): M => ({
  a: m.a * n.a + m.c * n.b, b: m.b * n.a + m.d * n.b, c: m.a * n.c + m.c * n.d, d: m.b * n.c + m.d * n.d,
  e: m.a * n.e + m.c * n.f + m.e, f: m.b * n.e + m.d * n.f + m.f,
});

class FakeCtx {
  log: string[];
  name: string;
  canvas: { width: number; height: number };
  globalAlpha = 1;
  globalCompositeOperation = "source-over";
  filter = "none";
  fillStyle: unknown = "#000";
  imageSmoothingEnabled = true;
  imageSmoothingQuality = "low";
  lineWidth = 1;
  dash: number[] = [];
  getLineDash() { return this.dash; }
  setLineDash(d: number[]) { this.dash = d; }
  m: M = { ...I };
  stack: { m: M; globalAlpha: number; globalCompositeOperation: string; filter: string }[] = [];
  constructor(name: string, log: string[], w = 800, h = 600) {
    this.name = name;
    this.log = log;
    this.canvas = { width: w, height: h };
  }
  save() { this.stack.push({ m: { ...this.m }, globalAlpha: this.globalAlpha, globalCompositeOperation: this.globalCompositeOperation, filter: this.filter }); }
  restore() { const s = this.stack.pop(); if (s) Object.assign(this, s); }
  getTransform() { return { ...this.m }; }
  setTransform(a: number | M, b?: number, c?: number, d?: number, e?: number, f?: number) { this.m = typeof a === "object" ? { ...a } : { a, b: b!, c: c!, d: d!, e: e!, f: f! }; }
  resetTransform() { this.m = { ...I }; }
  translate(x: number, y: number) { this.m = mul(this.m, { ...I, e: x, f: y }); }
  scale(x: number, y: number) { this.m = mul(this.m, { ...I, a: x, d: y }); }
  rotate(r: number) { this.m = mul(this.m, { a: Math.cos(r), b: Math.sin(r), c: -Math.sin(r), d: Math.cos(r), e: 0, f: 0 }); }
  beginPath() {}
  rect(x: number, y: number, w: number, h: number) { this.log.push(`${this.name}.rect(${x},${y},${w},${h}) e=${this.m.e}`); }
  clip() { this.log.push(`${this.name}.clip`); }
  clearRect() { this.log.push(`${this.name}.clear`); }
  fillRect(x: number) { this.log.push(`${this.name}.fillRect(${x}) op=${this.globalCompositeOperation} filter=${this.filter} a=${this.globalAlpha} e=${this.m.e}`); }
  fill() { this.log.push(`${this.name}.fill op=${this.globalCompositeOperation} filter=${this.filter}`); }
  drawImage(src: { tag?: string }, ...a: number[]) { this.log.push(`${this.name}.drawImage(${src.tag ?? "?"}) ${a.join(",")} filter=${this.filter} a=${this.globalAlpha} op=${this.globalCompositeOperation}`); }
}

function setup(w = 800, h = 600) {
  resetPlate();
  const log: string[] = [];
  const main = new FakeCtx("main", log, w, h);
  let made = 0;
  const plateCtx = new FakeCtx("plate", log, 0, 0);
  const make = () => {
    made++;
    const canvas = { tag: "plate", width: 0, height: 0, getContext: () => plateCtx };
    (plateCtx as unknown as { canvas: unknown }).canvas = canvas;
    return canvas as unknown as HTMLCanvasElement;
  };
  return { log, main, plateCtx, make, made: () => made };
}

test("กรอบบนจอ: ผ่าน transform (ซูม หมุน) ตัดในแคนวาส เผื่อขอบ · ไม่มีกรอบ = ทั้งแคนวาส · นอกแคนวาส = ว่าง", () => {
  const m = { a: 2, b: 0, c: 0, d: 2, e: 100, f: 50 };
  assert.deepEqual(deviceRect(m, { left: -10, right: 10, top: -20, bottom: 5 }, 800, 600, 0), { x: 80, y: 10, w: 40, h: 50 });
  assert.deepEqual(deviceRect(m, { left: -10, right: 10, top: -20, bottom: 5 }, 800, 600), { x: 76, y: 6, w: 48, h: 58 });
  assert.deepEqual(deviceRect(m, undefined, 800, 600), { x: 0, y: 0, w: 800, h: 600 });
  assert.equal(deviceRect(m, { left: 1000, right: 1100, top: 0, bottom: 10 }, 800, 600), undefined);
  const turn = { a: 0, b: 1, c: -1, d: 0, e: 300, f: 300 };
  assert.deepEqual(deviceRect(turn, { left: -10, right: 10, top: -40, bottom: 0 }, 800, 600, 0), { x: 300, y: 290, w: 40, h: 20 }, "หมุน 90°: กว้างกลายเป็นสูง");
  assert.deepEqual(deviceRect({ ...I, e: -5, f: 590 }, { left: 0, right: 20, top: 0, bottom: 20 }, 800, 600, 0), { x: 0, y: 590, w: 15, h: 10 }, "ตัดขอบแคนวาส");
});

test("แผ่นรับสถานะวาดของโลก (เส้น สี) · กรอบพ้นแคนวาส = ตัววาดยังเดินสถานะบน canvas เปล่า", () => {
  const s = setup();
  s.main.lineWidth = 7;
  s.main.fillStyle = "#123456";
  s.main.dash = [3, 2];
  let width = 0, fill: unknown, dash: number[] = [];
  drawFiltered(s.main as unknown as CanvasRenderingContext2D, "grayscale(1)", { left: 0, right: 10, top: 0, bottom: 10 }, (c) => { width = c.lineWidth; fill = c.fillStyle; dash = c.getLineDash(); }, s.make);
  assert.deepEqual([width, fill, dash], [7, "#123456", [3, 2]]);
  let got: unknown;
  drawFiltered(s.main as unknown as CanvasRenderingContext2D, "grayscale(1)", { left: 5000, right: 5100, top: 0, bottom: 10 }, (c) => { got = c; }, s.make);
  assert.equal(got, NULL_CTX);
});

test("ไม่มี filter หรือ canvas เปล่า (ผู้เล่นนอกจอ): วาดตรง ไม่มีแผ่น", () => {
  const s = setup();
  let got: unknown;
  drawFiltered(s.main as unknown as CanvasRenderingContext2D, undefined, undefined, (c) => { got = c; c.fillRect(1, 0, 1, 1); }, s.make);
  assert.equal(got, s.main);
  drawFiltered(NULL_CTX, "grayscale(1)", undefined, (c) => { got = c; }, s.make);
  assert.equal(got, NULL_CTX);
  assert.equal(s.made(), 0);
  assert.equal(plateStats.uses, 0);
});

test("ชิ้นปกติลงแผ่น (ความจางที่ชิ้น) · วางแผ่นครั้งเดียวด้วย filter ที่กรอบเดิม · ชิ้น lighter วางแผ่นก่อนแล้ววาดตรงพร้อม filter (ลำดับเดิม)", () => {
  const s = setup();
  s.main.translate(200, 100);
  s.main.globalAlpha = 0.4;
  const box = { left: -50, right: 50, top: -100, bottom: 20 };
  drawFiltered(s.main as unknown as CanvasRenderingContext2D, "grayscale(1)", box, (c) => {
    for (let i = 0; i < 3; i++) c.fillRect(i, 0, 1, 1);
    c.save();
    c.globalCompositeOperation = "lighter";
    c.fillRect(9, 0, 1, 1);
    c.restore();
    c.fillRect(5, 0, 1, 1);
  }, s.make);
  const draws = s.log.filter((l) => !l.endsWith(".clear"));
  assert.deepEqual(draws, [
    "plate.fillRect(0) op=source-over filter=none a=0.4 e=54",
    "plate.fillRect(1) op=source-over filter=none a=0.4 e=54",
    "plate.fillRect(2) op=source-over filter=none a=0.4 e=54",
    "main.drawImage(plate) 0,0,108,124,146,0,108,124 filter=grayscale(1) a=1 op=source-over",
    "main.fillRect(9) op=lighter filter=grayscale(1) a=0.4 e=200",
    "plate.fillRect(5) op=source-over filter=none a=0.4 e=54",
    "main.drawImage(plate) 0,0,108,124,146,0,108,124 filter=grayscale(1) a=1 op=source-over",
  ]);
  assert.equal(s.main.filter, "none", "คืน filter ของโลก");
  assert.equal(s.main.globalAlpha, 0.4);
  assert.equal(s.main.m.e, 200, "คืน transform ของโลก");
  assert.deepEqual(plateStats, { uses: 1, flushes: 2, direct: 1, grows: 1, clipFlushes: 0, fallbacks: 0 });
});

test("clip วางแผ่นที่ค้างก่อน · setTransform ของตัววาดไปถึงโลกพร้อมระยะห่างของแผ่น · แผ่นแผ่นเดียวใช้ซ้ำ ขยายเมื่อไม่พอ", () => {
  const s = setup();
  const ctx = s.main as unknown as CanvasRenderingContext2D;
  drawFiltered(ctx, "grayscale(1)", { left: 100, right: 200, top: 100, bottom: 150 }, (c) => {
    c.fillRect(1, 0, 1, 1);
    c.save();
    c.beginPath();
    c.rect(0, 0, 5, 5);
    c.clip();
    c.setTransform(1, 0, 0, 1, 130, 120);
    c.globalCompositeOperation = "lighter";
    c.fillRect(2, 0, 1, 1);
    c.restore();
  }, s.make);
  const l = s.log.filter((x) => !x.endsWith(".clear"));
  assert.ok(l.indexOf("main.clip") > l.findIndex((x) => x.startsWith("main.drawImage(plate)")), "วางแผ่นก่อน clip ของโลก");
  assert.equal(plateStats.clipFlushes, 0, "วางก่อน clip และชิ้น lighter ใน clip ไม่มีชิ้นค้าง");
  assert.ok(l.includes("main.fillRect(2) op=lighter filter=grayscale(1) a=1 e=130"), "พิกัดโลกเท่ากับที่ตัววาดตั้ง");
  drawFiltered(ctx, "grayscale(1)", { left: 100, right: 200, top: 100, bottom: 150 }, (c) => {
    const m = c.getTransform();
    assert.equal(m.e, 0, "getTransform ตอบพิกัดโลก");
    c.setTransform(1, 0, 0, 1, 130, 120);
    c.fillRect(6, 0, 1, 1);
  }, s.make);
  assert.ok(s.log.includes("plate.fillRect(6) op=source-over filter=none a=1 e=34"), "แผ่นอยู่ที่ 130 − ขอบแผ่น 96");
  drawFiltered(ctx, "grayscale(1)", { left: 0, right: 50, top: 0, bottom: 50 }, (c) => c.fillRect(3, 0, 1, 1), s.make);
  drawFiltered(ctx, "grayscale(1)", { left: 0, right: 300, top: 0, bottom: 300 }, (c) => c.fillRect(4, 0, 1, 1), s.make);
  assert.equal(s.made(), 1, "แผ่นเดียวทั้งหน้า");
  assert.equal(plateStats.grows, 2, "ขยายเฉพาะตอนเล็กไป (ครั้งแรก + ครั้งที่ใหญ่กว่า)");
  assert.equal(plateStats.uses, 4);
  // Path2D ไม่มีใน fake canvas: เปลี่ยนไปวาดตรงก่อน clip เพื่อไม่ให้ขอบถูกเกลี่ยซ้ำ
  drawFiltered(ctx, "grayscale(1)", { left: 0, right: 50, top: 0, bottom: 50 }, (c) => {
    c.save(); c.clip(); c.fillRect(8, 0, 1, 1); c.globalCompositeOperation = "lighter"; c.fillRect(9, 0, 1, 1); c.restore();
    c.fillRect(10, 0, 1, 1);
  }, s.make);
  assert.equal(plateStats.clipFlushes, 0);
  assert.equal(plateStats.fallbacks, 2);
});

test("?plate=0: ทางเดิม (filter บนโลก วาดตรง ไม่มีแผ่น) ไว้เทียบภาพและเวลา", () => {
  const s = setup();
  plateMode.on = false;
  try {
    drawFiltered(s.main as unknown as CanvasRenderingContext2D, "grayscale(1)", undefined, (c) => c.fillRect(7, 0, 1, 1), s.make);
  } finally {
    plateMode.on = true;
  }
  assert.deepEqual(s.log, ["main.fillRect(7) op=source-over filter=grayscale(1) a=1 e=0"]);
  assert.equal(s.made(), 0);
  assert.equal(s.main.filter, "none");
});

test("(G18.118) filter ที่วาดทีละชิ้น: ตัดกรอบลงพิกเซลเต็มพอดีตัวก่อนตั้ง filter · ไม่มีกรอบ ?plate=0 ?layerclip=0 = ไม่ตัด", () => {
  const s = setup();
  const ctx = s.main as unknown as CanvasRenderingContext2D;
  s.main.translate(200.3, 100.6);
  const box = { left: -50, right: 50, top: -100, bottom: 20 };
  const hurt = (b: typeof box | undefined) => { s.log.length = 0; drawFiltered(ctx, "brightness(1.56)", b, (c) => c.fillRect(1, 0, 1, 1), s.make); return [...s.log]; };
  const r = deviceRect(s.main.m, box, 800, 600)!;
  assert.deepEqual([r.x, r.y, r.w, r.h].map(Number.isInteger), [true, true, true, true], "พิกเซลเต็ม: ขอบไม่ถูกเกลี่ย");
  assert.deepEqual(hurt(box), [
    `main.rect(${r.x},${r.y},${r.w},${r.h}) e=0`,
    "main.clip",
    "main.fillRect(1) op=source-over filter=brightness(1.56) a=1 e=200.3",
  ]);
  assert.equal(s.main.filter, "none");
  assert.equal(s.main.m.e, 200.3, "คืน transform");
  assert.equal(hurt(undefined).length, 1);
  plateMode.on = false;
  try { assert.equal(hurt(box).length, 1); } finally { plateMode.on = true; }
  layerClip.on = false;
  try { assert.equal(hurt(box).length, 1); } finally { layerClip.on = true; }
  assert.equal(s.made(), 0, "ไม่เปิดแผ่น");
  clipLayers(NULL_CTX, box);
});

test("(G18.118) มอนทุ่ง: แสงขาวตอนโดนตัดกรอบก่อนตั้ง filter · กรอบครอบช่องภาพ 512 เผื่อครึ่งช่อง", () => {
  const src = readFileSync(new URL("../src/art/world/youngleaf-view.ts", import.meta.url), "utf8");
  assert.match(src, /clipLayers\(ctx, FLASH_BOX\);\s*ctx\.filter = "brightness\(0\) invert\(1\)";/);
  assert.equal((src.match(/ctx\.filter\s*=/g) ?? []).length, 1);
  assert.match(src, /FLASH_BOX: LocalBox = \{ left: -256, top: -256, right: 768, bottom: 768 \}/);
});

test("(G18.118) ตัวเตรียมวาดตัวสะดุ้งผ่านทางเดียวกับเกม ไม่ตั้ง ctx.filter ครอบทั้งตัวเอง", () => {
  const src = readFileSync(new URL("../src/art/skill-warmup.ts", import.meta.url), "utf8");
  assert.match(src, /drawFiltered\(ctx, filter, BODY_BOX,/);
  assert.doesNotMatch(src, /ctx\.filter = filter/);
});

test("world.ts: ล้ม เลือดหมด สะดุ้ง ผ่านแผ่นรอง · ไม่ตั้ง ctx.filter ครอบตัวแล้ว · CALM ไม่มี filter สะดุ้ง · กรอบจาก BODY_REACH", () => {
  const src = readFileSync(new URL("../src/art/world/world.ts", import.meta.url), "utf8");
  const start = src.indexOf("private drawWarrior(");
  const body = src.slice(start, src.indexOf("private drawBladeFront(", start));
  assert.equal((body.match(/drawFiltered\(ctx, filter, box\(/g) ?? []).length, 3);
  assert.doesNotMatch(body, /ctx\.filter\s*=/);
  assert.match(body, /if \(!CALM\) filter = hurtAge < 0\.038/);
  assert.match(body, /reachOf\(\{ self: false,/);
});

test("archer-art.ts mage-art.ts: แสงขาวตอนโดนผ่านแผ่นรอง หลังทางออก canvas เปล่า (ทางนั้นไม่เปิดแผ่น) · ไม่ตั้ง filter ครอบตัวแล้ว", () => {
  for (const file of ["archer-art.ts", "mage-art.ts"]) {
    const src = readFileSync(new URL(`../src/art/world/${file}`, import.meta.url), "utf8");
    assert.doesNotMatch(src, /\.filter\s*=\s*"brightness\(1\.45\)"/, file);
    assert.match(src, /const flash = !calm && p\.hurt && now-p\.hurt\.time < \.1 \? "brightness\(1\.45\)" : undefined;/, file);
    const draw = src.slice(src.indexOf("  draw("), src.indexOf("  front("));
    const nul = draw.indexOf("if (isNullCanvas(");
    const exit = draw.indexOf("return;", nul);
    const plate = draw.indexOf("drawFiltered(", exit);
    assert.ok(nul > 0 && exit > nul && plate > exit, file + ": drawFiltered ของตัวอยู่หลังทางออก canvas เปล่า");
    assert.doesNotMatch(draw.slice(nul, exit), /drawFiltered\(/, file + ": null-canvas ไม่เปิดแผ่น");
    const painter = file === "archer-art.ts" ? "player(c,images" : "studio.actor(ctx";
    assert.ok(draw.indexOf(painter) > plate, file + ": ตัวจริงวาดผ่าน drawFiltered");
    // Mage can draw a fallback stand before the posed-rig null-canvas exit;
    // the drawFiltered(NULL_CTX, ...) contract tested above covers that path.
    if (file === "mage-art.ts") {
      assert.match(draw.slice(0, nul), /drawFiltered\(ctx, flash, box, \(c\) => \{\s*c\.scale\([^\n]+\);\s*c\.drawImage\(stand,/);
    }
  }
});

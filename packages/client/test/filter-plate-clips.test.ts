import assert from "node:assert/strict";
import { test } from "node:test";
import { canGroupFilter, drawFiltered, plateMode, plateTee, resetPlate, plateStats } from "../src/art/world/filter-plate.ts";

type Rect = [number, number, number, number];
class FakePath {
  points: Rect[];
  constructor(source?: FakePath) { this.points = source ? source.points.map((point): Rect => [...point]) : []; }
  rect(x: number, y: number, w: number, h: number) { this.points.push([x, y, w, h]); }
}
Object.defineProperty(globalThis, "Path2D", { value: FakePath, configurable: true });

type State = { x: number; masks: string[]; gco: string; alpha: number; filter: string };
class Context {
  canvas = { width: 200, height: 200 };
  globalCompositeOperation = "source-over";
  globalAlpha = 1;
  filter = "none";
  masks: string[] = [];
  path: Rect[] = [];
  stack: State[] = [];
  x = 0;
  log: string[];
  name: string;
  constructor(log: string[], name: string) { this.log = log; this.name = name; }
  save() { this.stack.push({ x: this.x, masks: [...this.masks], gco: this.globalCompositeOperation, alpha: this.globalAlpha, filter: this.filter }); }
  restore() { const s = this.stack.pop()!; this.x = s.x; this.masks = s.masks; this.globalCompositeOperation = s.gco; this.globalAlpha = s.alpha; this.filter = s.filter; }
  getTransform() { return { a: 1, b: 0, c: 0, d: 1, e: this.x, f: 0 }; }
  setTransform(_a: number, _b: number, _c: number, _d: number, e: number, _f: number) { this.x = e; }
  translate(x: number, _y: number) { this.x += x; }
  beginPath() { this.path = []; }
  rect(x: number, y: number, w: number, h: number) { this.path.push([x + this.x, y, w, h]); }
  clip(p?: FakePath, rule?: string) {
    const points = p ? p.points.map(([x,y,w,h]) => [x + this.x, y, w, h]) : this.path;
    this.masks.push(`${JSON.stringify(points)}:${rule ?? "nonzero"}`);
  }
  fillRect(id: number) { this.log.push(`${this.name}.fill(${id})@${this.x} ${this.globalCompositeOperation} ${this.masks.join("+")}`); }
  drawImage(_canvas: unknown) { this.log.push(`${this.name}.flush ${this.masks.join("+")}`); }
  clearRect() { this.log.push(`${this.name}.clear ${this.masks.join("+")}`); }
}
function fixture() {
  resetPlate();
  const log: string[] = [];
  const main = new Context(log, "main");
  const plate = new Context(log, "plate");
  main.x = 40;
  main.filter = "grayscale(1)";
  plate.x = 20;
  const tee = plateTee(main as unknown as CanvasRenderingContext2D, plate as unknown as CanvasRenderingContext2D, { x: 20, y: 0, w: 200, h: 200 }, main.filter);
  return { ...tee, log, main, plate };
}

test("nonlinear hit filters use the old direct painter by default", () => {
  const f = fixture();
  assert.equal(canGroupFilter("grayscale(1)"), true);
  assert.equal(canGroupFilter("grayscale(0.8)"), true);
  assert.equal(canGroupFilter("grayscale(4e-7)"), true);
  assert.equal(canGroupFilter("grayscale(1.1)"), false);
  for (const filter of ["brightness(1.45)", "brightness(1.56)", "sepia(0.4) saturate(1.6) hue-rotate(329deg)"]) {
    assert.equal(canGroupFilter(filter), false);
    drawFiltered(f.main as unknown as CanvasRenderingContext2D, filter, undefined, c => {
      assert.equal(c.filter, filter);
      c.fillRect(1,0,1,1);
    }, () => { throw new Error("nonlinear filter must not create a plate"); });
  }
  assert.equal(plateStats.uses, 0);
  plateMode.experimental = true;
  try { assert.equal(canGroupFilter("brightness(1.45)"), true); }
  finally { plateMode.experimental = false; }
});

test("many intersecting clip subtrees compose once without double edge clipping or clipped clear", () => {
  const f = fixture();
  const c = f.ctx;
  c.fillRect(0,0,1,1);
  for (let i=0; i<32; i++) {
    c.save();
    c.beginPath(); c.rect(i,0,3,5); c.clip();
    c.fillRect(i+1,0,1,1);
    c.restore();
  }
  c.fillRect(33,0,1,1);
  f.flush();
  assert.equal(plateStats.flushes,1);
  assert.equal(plateStats.direct,0);
  assert.equal(plateStats.fallbacks,0);
  assert.deepEqual(f.log.filter(x => x.startsWith("main.")),["main.flush "]);
  assert.equal(f.log.filter(x => x.includes(".clear")).length,0);
});

test("lighter inside deferred nested clip replays snapshot at original transform and draws in order", () => {
  const f = fixture(); const c = f.ctx;
  c.fillRect(1,0,1,1);
  c.save();
  const path = new Path2D(); path.rect(2,3,4,5);
  c.clip(path, "evenodd");
  path.rect(999,999,1,1);
  c.translate(5,0);
  c.save(); c.beginPath(); c.rect(6,7,8,9); c.clip();
  c.fillRect(2,0,1,1);
  c.globalCompositeOperation = "lighter"; c.fillRect(3,0,1,1);
  c.restore(); c.fillRect(4,0,1,1);
  c.restore(); c.fillRect(5,0,1,1);
  f.flush();
  assert.deepEqual(f.log.filter(x => x.startsWith("main.")),[
    "main.flush ",
    "main.fill(3)@45 lighter [[42,3,4,5]]:evenodd+[[51,7,8,9]]:nonzero",
    "main.fill(4)@45 source-over [[42,3,4,5]]:evenodd",
    "main.fill(5)@40 source-over ",
  ]);
  assert.equal(plateStats.flushes,1); assert.equal(plateStats.fallbacks,1);
});

test("default path spanning transforms switches to direct before applying native clip", () => {
  const f = fixture(); const c = f.ctx;
  c.fillRect(1,0,1,1);
  c.save();
  c.beginPath(); c.rect(2,3,4,5); c.translate(7,0); c.rect(6,7,8,9); c.clip();
  c.fillRect(2,0,1,1); c.restore(); c.fillRect(3,0,1,1); f.flush();
  assert.deepEqual(f.log.filter(x => x.startsWith("main.")),[
    "main.flush ",
    "main.fill(2)@47 source-over [[42,3,4,5],[53,7,8,9]]:nonzero",
    "main.fill(3)@40 source-over ",
  ]);
  assert.equal(plateStats.fallbacks,1);
});

test("unsupported nested clip keeps the outer replay mask and world transform across restore", () => {
  const f = fixture(); const c = f.ctx;
  c.save(); c.beginPath(); c.rect(2,3,4,5); c.clip();
  c.fillRect(1,0,1,1);
  c.save(); c.beginPath(); c.rect(6,7,8,9); c.translate(7,0); c.rect(10,11,12,13); c.clip();
  c.fillRect(2,0,1,1);
  c.restore(); c.fillRect(3,0,1,1);
  c.restore(); c.fillRect(4,0,1,1); f.flush();
  assert.deepEqual(f.log.filter(x => x.startsWith("main.")),[
    "main.flush ",
    "main.fill(2)@47 source-over [[46,7,8,9],[57,11,12,13]]:nonzero+[[42,3,4,5]]:nonzero",
    "main.fill(3)@40 source-over [[42,3,4,5]]:nonzero",
    "main.fill(4)@40 source-over ",
  ]);
  assert.equal(plateStats.fallbacks,1);
});

test("only reusable flush outside a clip clears the plate before further batch draws", () => {
  const f = fixture(); const c = f.ctx;
  c.fillRect(1,0,1,1);
  c.save(); c.beginPath(); c.rect(2,3,4,5); c.clip(); c.fillRect(2,0,1,1); c.restore();
  c.globalCompositeOperation = "lighter"; c.fillRect(3,0,1,1);
  c.globalCompositeOperation = "source-over"; c.fillRect(4,0,1,1); f.flush();
  assert.equal(plateStats.flushes,2); assert.equal(plateStats.fallbacks,0);
  assert.deepEqual(f.log.filter(x => x.includes(".clear")),["plate.clear "]);
});

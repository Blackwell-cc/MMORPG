// (G18.87 แชมป์ ทีม G 25 ธ.ค. 2026 · หัวหน้าสั่ง) งานแมพที่ทำซ้ำทุกเฟรม (coord/slow-laptop-g1883.md ข้อ 3)
// 1. วางแผนโหลดไฟล์แมพ (requestView) ใหม่เฉพาะเมื่อกล้องเลื่อน ≥ 32, ไฟล์เสร็จ, ซูม/ทิศเดินเปลี่ยน หรือทุก 10 เฟรม
// 2. ของประกอบวาดด้วย setTransform ตรง ๆ: ภาพเดิมทุกพิกเซล และสถานะที่ทิ้งไว้ให้ตัวถัดไปเหมือนเดิม
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { REPLAN_FRAMES, REPLAN_MOVE, REPLAN_TURN_DEG, ViewPlanGate } from "../src/art/world/view-plan-gate.ts";
import { drawPlainProp } from "../src/art/world/plain-prop.ts";

const src = (p: string) => readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8");
const V = { x: 4652, y: 3331, width: 1697, height: 954 };
const at = (dx: number, dy = 0) => ({ ...V, x: V.x + dx, y: V.y + dy });
const deg = (d: number) => ({ x: Math.cos((d * Math.PI) / 180), y: Math.sin((d * Math.PI) / 180) });
/** เฟรมที่วางแผน: เรียก due แล้ว settle แบบที่ update() ทำทุกเฟรม */
const frames = (g: ViewPlanGate, list: Array<Parameters<ViewPlanGate["due"]>>, settleKey = (i: number) => list[i]![3]) =>
  list.flatMap((args, i) => {
    const plan = g.due(...args);
    g.settle(settleKey(i));
    return plan ? [i] : [];
  });

test("G18.87 gate: the first frame plans; a still camera plans again only every 10 frames", () => {
  assert.equal(REPLAN_FRAMES, 10);
  const g = new ViewPlanGate();
  assert.deepEqual(frames(g, Array.from({ length: 25 }, () => [V, 1, undefined, "k"] as const)), [0, 10, 20]);
});

test("G18.87 gate: the camera moving under 32 does not plan; 32 or more on either side does (from the last plan, not the last frame)", () => {
  assert.equal(REPLAN_MOVE, 32);
  const h = deg(0);
  // เดินขวาทีละ 10: วางแผนที่ 0 แล้ว 40 (ห่างแผนก่อน 40) 80 120
  assert.deepEqual(frames(new ViewPlanGate(), Array.from({ length: 13 }, (_, i) => [at(i * 10), 1, h, "k"] as const)), [0, 4, 8, 12]);
  // ขึ้นทีละ 16: ครบ 32 ทุกสองเฟรม
  assert.deepEqual(frames(new ViewPlanGate(), Array.from({ length: 5 }, (_, i) => [at(0, -16 * i), 1, deg(-90), "k"] as const)), [0, 2, 4]);
  // พุ่ง (dash) 40 ต่อเฟรม: ทุกเฟรม · วาร์ป (กล้องกระโดด) ทันที
  assert.deepEqual(frames(new ViewPlanGate(), Array.from({ length: 4 }, (_, i) => [at(i * 40), 1, h, "k"] as const)), [0, 1, 2, 3]);
  assert.deepEqual(frames(new ViewPlanGate(), [[V, 1, undefined, "k"], [at(3000, 900), 1, undefined, "k"]]), [0, 1]);
});

test("G18.87 gate: zoom (view size or decode scale), starting/stopping a walk or turning more than 20° plans at once", () => {
  assert.equal(REPLAN_TURN_DEG, 20);
  const g = () => new ViewPlanGate();
  assert.deepEqual(frames(g(), [[V, 1, undefined, "k"], [{ ...V, width: V.width * 0.95, height: V.height * 0.95 }, 1, undefined, "k"]]), [0, 1], "ซูม: กรอบกล้องเล็กลง");
  assert.deepEqual(frames(g(), [[V, 1, undefined, "k"], [V, 1.25, undefined, "k"]]), [0, 1], "สเกลถอดรหัสเปลี่ยน (ภาพต้องคมขึ้น)");
  assert.deepEqual(
    frames(g(), [[V, 1, undefined, "k"], [V, 1, deg(0), "k"], [V, 1, deg(10), "k"], [V, 1, deg(25), "k"], [V, 1, deg(30), "k"], [V, 1, undefined, "k"]]),
    [0, 1, 3, 5],
    "เริ่มเดิน · เลี้ยว 10° ไม่ · 25° จากแผนก่อน = วางแผน · 30° (ห่างแผนก่อน 5°) ไม่ · หยุด",
  );
});

test("G18.87 gate: a file that finished or was released between frames plans on the next frame; the plan's own starts and releases do not", () => {
  const g = new ViewPlanGate();
  assert.equal(g.due(V, 1, undefined, "c0 p0"), true);
  g.settle("c0 p6"); // แผนนี้เริ่ม 6 ไฟล์เอง
  assert.equal(g.due(V, 1, undefined, "c0 p6"), false, "ไม่มีอะไรเปลี่ยนนอกเฟรม");
  g.settle("c0 p6");
  assert.equal(g.due(V, 1, undefined, "c1 p5"), true, "ไฟล์หนึ่งเสร็จระหว่างเฟรม");
  g.settle("c1 p6");
  assert.equal(g.due(V, 1, undefined, "c1 p6"), false);
  g.touch();
  assert.equal(g.due(V, 1, undefined, "c1 p6"), true, "touch() = บังคับวางแผนเฟรมหน้า");
});

// ---------- 2. ของประกอบ ----------

type M6 = [number, number, number, number, number, number];
/** ผืนผ้าใบ 2D จำลอง: เมทริกซ์ตามสเปก (translate = M × T, scale = M × S) และกองสถานะของ save/restore */
class RefCtx {
  m: M6;
  globalAlpha: number;
  stack: Array<{ m: M6; alpha: number }> = [];
  calls = { save: 0, restore: 0, setTransform: 0, getTransform: 0 };
  drawn: Array<{ m: M6; alpha: number; args: number[] }> = [];
  constructor(m: M6, alpha = 1) {
    this.m = [...m];
    this.globalAlpha = alpha;
  }
  save() {
    this.calls.save++;
    this.stack.push({ m: [...this.m], alpha: this.globalAlpha });
  }
  restore() {
    this.calls.restore++;
    const s = this.stack.pop();
    if (s) [this.m, this.globalAlpha] = [s.m, s.alpha];
  }
  translate(x: number, y: number) {
    const [a, b, c, d] = this.m;
    this.m[4] += x * a + y * c;
    this.m[5] += x * b + y * d;
  }
  scale(sx: number, sy: number) {
    this.m[0] *= sx;
    this.m[1] *= sx;
    this.m[2] *= sy;
    this.m[3] *= sy;
  }
  getTransform() {
    this.calls.getTransform++;
    const [a, b, c, d, e, f] = this.m;
    return { a, b, c, d, e, f };
  }
  setTransform(...v: number[] | [{ a: number; b: number; c: number; d: number; e: number; f: number }]) {
    this.calls.setTransform++;
    const o = v[0];
    this.m = typeof o === "object" ? [o.a, o.b, o.c, o.d, o.e, o.f] : (v as M6);
  }
  drawImage(_img: unknown, ...args: number[]) {
    this.drawn.push({ m: [...this.m], alpha: this.globalAlpha, args });
  }
}

type Prop = { x: number; y: number; flip: boolean; ax: number; ay: number; w: number; h: number; alpha: number; src?: [number, number, number, number] };
/** วิธีเดิม: world.ts ห่อ save/scale(1/UNIT)/restore แล้ว drawSprite ทำ save/alpha/translate/flip/drawImage/restore */
function before(ctx: RefCtx, p: Prop, unit?: number) {
  if (unit !== undefined) {
    ctx.save();
    ctx.scale(unit, unit);
  }
  ctx.save();
  if (p.alpha < 1) ctx.globalAlpha = p.alpha;
  ctx.translate(p.x, p.y);
  if (p.flip) ctx.scale(-1, 1);
  if (p.src) ctx.drawImage({}, ...p.src, -p.ax, -p.ay, p.w, p.h);
  else ctx.drawImage({}, -p.ax, -p.ay, p.w, p.h);
  ctx.restore();
  if (unit !== undefined) ctx.restore();
}

const CAMERAS: M6[] = [
  [0.805, 0, 0, 0.805, -3745.86, -2681.46], // 1x ที่ 100%
  [2.415, 0, 0, 2.415, -11237.57 + 1.3, -8044.37 - 0.62], // 2x ที่ 150% สั่นจอ
  [1.25 * 0.8855, 0, 0, 1.25 * 0.8855, -5150.123456789, -3687.0001], // Windows 125% ซูม 110%
];
const PROPS: Prop[] = [
  { x: 3120.5, y: 1640.25, flip: false, ax: 210, ay: 388, w: 420, h: 400, alpha: 1 },
  { x: 2870, y: 1702.75, flip: true, ax: 136.4, ay: 290.1, w: 300.3, h: 300.7, alpha: 1 },
  { x: 4011.125, y: 980, flip: false, ax: 404, ay: 520, w: 805, h: 552, alpha: 0.38 },
  { x: 1999.9, y: 2222.2, flip: true, ax: 31, ay: 92, w: 62, h: 96, alpha: 0.6, src: [128.5, 0, 64.25, 96.75] },
];

test("G18.87 props: setTransform draws every prop with the same matrix, alpha and picture rectangle as save/translate/restore, and leaves the same state behind", () => {
  const UNIT = 1 / 0.75;
  for (const cam of CAMERAS)
    for (const unit of [undefined, 1 / UNIT])
      for (const alpha0 of [1, 0.5])
        for (const p of PROPS) {
          const a = new RefCtx(cam, alpha0);
          before(a, p, unit);
          const b = new RefCtx(cam, alpha0);
          drawPlainProp(b as unknown as CanvasRenderingContext2D, {} as CanvasImageSource, p.x, p.y, p.flip, p.ax, p.ay, p.w, p.h, p.alpha, unit, p.src);
          assert.deepEqual(b.drawn, a.drawn, `เมทริกซ์/alpha/กรอบภาพเท่ากันทุกบิต ${JSON.stringify({ cam, unit, alpha0, p })}`);
          assert.deepEqual([b.m, b.globalAlpha, b.stack.length], [a.m, a.globalAlpha, a.stack.length], "สถานะที่ทิ้งไว้เหมือนเดิม");
          assert.equal(b.calls.save + b.calls.restore, 0, "ไม่มี save/restore");
        }
});

test("G18.87 props: town props take the setTransform path; the effect maps and spinning props keep save/restore; world.ts no longer wraps each prop", () => {
  const map = src("art/world/map-art.ts");
  const body = map.slice(map.indexOf("  private drawSprite("), map.indexOf("  stats(): MapArtStats"));
  assert.match(body, /if \(!this\.effectProps && !\(s\.spin && !CALM\)\) \{\r?\n\s+drawPlainProp\(ctx, img, o\.p\.x, o\.p\.y, !!o\.p\.flip, o\.ax, o\.ay, s\.worldWidth, s\.worldHeight, alpha, unit, frameRect\);\r?\n\s+return;\r?\n\s+\}/);
  assert.match(map, /const EFFECT_PROP_MAPS = new Set\(\["ironwhorl-quarry-01", "thunder-plateau-01", "shadowveil-pavilion-01", "embercliff-flats-01", "frostglass-basin-01", "spirit-wreck-01"\]\)/);
  const world = src("art/world/world.ts");
  const loop = world.slice(world.indexOf("for (const o of this.props?.sortables(view, focus, now * 1000)"), world.indexOf("actors.sort((a, b) => a.y - b.y);"));
  assert.match(loop, /draw: \(\) => o\.draw\(ctx, 1 \/ UNIT\)/);
  assert.doesNotMatch(loop, /ctx\.save\(\)|ctx\.restore\(\)/);
});

// ---- (G18.87 measuring) the in-page pixel check and the two new counters ----
/** A canvas just big enough for propPixelCheck: a matrix and save/restore, alpha and friends, and pixels the props write. */
function fakeDocument(width: number, height: number) {
  return {
    createElement: () => {
      const canvas = { width, height, getContext: () => ctx };
      type S = { m: number[]; alpha: number };
      const stack: S[] = [];
      let m = [1, 0, 0, 1, 0, 0];
      const px = new Uint8ClampedArray(width * height * 4);
      const ctx = {
        px,
        globalAlpha: 1,
        globalCompositeOperation: "source-over",
        filter: "none",
        imageSmoothingEnabled: true,
        imageSmoothingQuality: "low",
        setTransform: (...n: number[]) => void (m = n),
        getTransform: () => ({ a: m[0], b: m[1], c: m[2], d: m[3], e: m[4], f: m[5] }),
        scale: (x: number, y: number) => void (m = [m[0]! * x, m[1]! * x, m[2]! * y, m[3]! * y, m[4]!, m[5]!]),
        save: () => void stack.push({ m: [...m], alpha: ctx.globalAlpha }),
        restore: () => {
          const s = stack.pop();
          if (s) (m = s.m), (ctx.globalAlpha = s.alpha);
        },
        getImageData: () => ({ data: px }),
      };
      return canvas;
    },
  };
}
type FakeCtx = { px: Uint8ClampedArray; globalAlpha: number; getTransform(): { a: number } };

test("G18.87 pixel check: same pictures both ways = 0 pixels; forceOld goes on for the old picture only and comes off; the scale reaches the old way", async () => {
  const { propPixelCheck } = await import("../src/art/world/prop-pixel-check.ts");
  const g = globalThis as { document?: unknown };
  const saved = g.document;
  g.document = fakeDocument(4, 2);
  try {
    let old = false;
    const calls: boolean[] = [];
    const scales: number[] = [];
    // a prop that paints pixel 1 red, wherever it is drawn from (unit given = new way; scale on the matrix = old way)
    const prop = { y: 1, draw: (ctx: CanvasRenderingContext2D, unit?: number) => {
      const c = ctx as unknown as FakeCtx;
      scales.push(unit ?? c.getTransform().a);
      c.px.set([255, 0, 0, 255], 4);
    } };
    const r = propPixelCheck([prop], 4, 2, [2, 0, 0, 2, -10, -20], 1 / 1.25, (on) => (calls.push(on), (old = on)));
    assert.deepEqual({ diff: r.diffPixels, max: r.maxDiff, covered: r.covered, props: r.props, state: r.stateDiffs }, { diff: 0, max: 0, covered: 1, props: 1, state: [] });
    assert.deepEqual(calls, [true, false], "the old path only while drawing the old picture");
    assert.equal(old, false);
    assert.deepEqual(scales, [0.8, 2 * 0.8], "new: unit handed to the prop · old: unit on the canvas matrix (save; scale; draw; restore)");
  } finally {
    g.document = saved;
  }
});

test("G18.87 pixel check: a prop that draws differently the old way is counted, with the largest difference; state left behind is reported", async () => {
  const { propPixelCheck } = await import("../src/art/world/prop-pixel-check.ts");
  const g = globalThis as { document?: unknown };
  const saved = g.document;
  g.document = fakeDocument(3, 1);
  try {
    let old = false;
    const differs = { y: 0, draw: (ctx: CanvasRenderingContext2D) => (ctx as unknown as FakeCtx).px.set(old ? [250, 0, 0, 255, 0, 0, 9, 255] : [255, 0, 0, 255, 0, 0, 0, 255], 0) };
    const leaksAlpha = { y: 1, draw: (ctx: CanvasRenderingContext2D, unit?: number) => void (unit !== undefined && ((ctx as unknown as FakeCtx).globalAlpha = 0.5)) };
    const r = propPixelCheck([differs, leaksAlpha], 3, 1, [1, 0, 0, 1, 0, 0], 1, (on) => (old = on));
    assert.equal(r.diffPixels, 2);
    assert.equal(r.maxDiff, 9);
    assert.equal(r.covered, 2);
    assert.equal(r.stateDiffs.length, 1, "only the new way leaked alpha (the old way's restore puts it back)");
    assert.match(r.stateDiffs[0]!, /^new #1: .*\|1\|source-over.* → .*\|0\.5\|source-over/);
  } finally {
    g.document = saved;
  }
});

test("G18.87 pixel check: the clock stands still while both pictures are drawn (mill sails turn with performance.now) and runs again after", async () => {
  const { propPixelCheck } = await import("../src/art/world/prop-pixel-check.ts");
  const g = globalThis as { document?: unknown };
  const saved = g.document;
  g.document = fakeDocument(2, 1);
  try {
    const seen: number[] = [];
    const sails = { y: 0, draw: (ctx: CanvasRenderingContext2D) => {
      const t = performance.now();
      seen.push(t);
      (ctx as unknown as FakeCtx).px.set([Math.floor(t * 1000) % 256, 0, 0, 255], 0);
    } };
    const slow = { y: 1, draw: () => { for (const end = Date.now() + 3; Date.now() < end; ); } };
    const r = propPixelCheck([sails, slow], 2, 1, [1, 0, 0, 1, 0, 0], 1, () => {});
    assert.equal(seen.length, 2);
    assert.equal(seen[0], seen[1], "both pictures see the same time");
    assert.equal(r.diffPixels, 0);
    assert.ok(Object.hasOwn(Performance.prototype, "now") && !Object.hasOwn(performance, "now"), "performance.now is the real one again");
    const a = performance.now();
    for (const end = Date.now() + 2; Date.now() < end; );
    assert.ok(performance.now() > a);
  } finally {
    g.document = saved;
  }
});

test("G18.87 counters: a prop in view without its picture counts as waiting (not drawn) for that frame; plans count the frames that planned", () => {
  const art = src("art/world/map-art.ts").replace(/\r\n/g, "\n");
  assert.match(art, /const img = this\.bitmap\(s\.file\);\n    if \(!img\) \{\n      this\.stat\.propsWaiting \+= 1;\n      return;\n    \}\n    this\.stat\.propsDrawn \+= 1;/);
  assert.match(art, /this\.stat\.propsDrawn = 0;\n    this\.stat\.propsWaiting = 0;/, "reset with propsDrawn at the start of each frame's drawing");
  assert.match(art, /if \(gate\.due\(view, this\.scale\(\), this\.heading, this\.filesKey\(\)\)\) \{\n      this\.stat\.plans \+= 1;/);
  assert.match(art, /propsWaiting: this\.stat\.propsWaiting,\n      plans: this\.stat\.plans,/);
  const world = src("art/world/world.ts");
  assert.match(world, /if \(import\.meta\.env\?\.DEV\) \(globalThis as \{ __upclassPropPixels\?/, "the pixel hook is only in DEV builds");
});

test("G18.87 props: plain-prop keeps the old scale/translate/flip steps (Chrome rounds setTransform's numbers to float 32: a matrix worked out in JS moved antialiased edges by ±1 in the real page) and only replaces save/restore", () => {
  const body = src("art/world/plain-prop.ts").replace(/\r\n/g, "\n");
  assert.match(body, /const m = ctx\.getTransform\(\);\n  if \(unit !== undefined\) ctx\.scale\(unit, unit\);\n  ctx\.translate\(x, y\);\n  if \(flip\) ctx\.scale\(-1, 1\);/);
  assert.match(body, /ctx\.setTransform\(m\.a, m\.b, m\.c, m\.d, m\.e, m\.f\);\n\}/, "six numbers (cheaper than passing the DOMMatrix)");
  assert.doesNotMatch(body, /ctx\.save\(\)|ctx\.restore\(\)|m\.e \+/);
});

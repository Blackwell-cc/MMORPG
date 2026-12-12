import { test } from "node:test";
import assert from "node:assert/strict";
import { LocalPredictor } from "../src/logic/prediction.ts";

const make = () =>
  new LocalPredictor({
    speed: 200,
    bounds: { width: 2_000, height: 2_000 },
    snapDistance: 150,
    correctionRate: 8,
    historyMs: 1_500,
    deadZone: 1,
  });

const near = (a: number, b: number, eps = 1e-6) => Math.abs(a - b) <= eps;

test("own character moves immediately on key press", () => {
  const p = make();
  p.reset(500, 500, 0);
  p.step({ x: 1, y: 0 }, 100, 100);
  assert.ok(near(p.x, 520));
  p.step({ x: 1, y: -1 }, 100, 200);
  const diag = 200 * 0.1 * Math.SQRT1_2;
  assert.ok(near(p.x, 520 + diag) && near(p.y, 500 - diag), "diagonal is not faster");
});

test("no correction when the server agrees with where we were one lag ago", () => {
  const p = make();
  p.reset(500, 500, 0);
  for (let t = 16; t <= 1_000; t += 16) p.step({ x: 1, y: 0 }, 16, t);
  const before = p.x;
  const lag = 150;
  const serverX = p.positionAt(1_000 - lag).x;
  const err = p.reconcile(serverX, 500, 1_000, lag);
  assert.ok(err < 1e-6);
  p.step({ x: 0, y: 0 }, 16, 1_016);
  assert.ok(near(p.x, before), "position unchanged when prediction was right");
});

test("drifts smoothly toward the server when the guess was off", () => {
  const p = make();
  p.reset(500, 500, 0);
  p.step({ x: 0, y: 0 }, 16, 16);
  p.reconcile(540, 500, 16, 0); // server says we are 40 px further right
  const xs: number[] = [];
  for (let t = 32; t <= 1_000; t += 16) {
    p.step({ x: 0, y: 0 }, 16, t);
    xs.push(p.x);
  }
  assert.ok(xs[0]! > 500 && xs[0]! < 510, `first frame moves only a little (${xs[0]})`);
  for (let i = 1; i < xs.length; i++) assert.ok(xs[i]! >= xs[i - 1]!, "moves monotonically, no bounce");
  assert.ok(near(xs[xs.length - 1]!, 540, 0.1), `ends at the server spot (${xs[xs.length - 1]})`);
});

test("repeated server updates do not double the correction", () => {
  const p = make();
  p.reset(500, 500, 0);
  let t = 0;
  for (let i = 0; i < 120; i++) {
    t += 16;
    p.step({ x: 0, y: 0 }, 16, t);
    if (i % 3 === 0) p.reconcile(530, 500, t, 50); // server keeps saying 530
  }
  // ไม่เลยเป้า และหยุดเมื่อเหลือน้อยกว่า deadZone (1 px)
  assert.ok(p.x <= 530 + 1e-9 && p.x >= 529, `settles at 530 instead of overshooting (${p.x})`);
});

test("snaps when the server position is far away", () => {
  const p = make();
  p.reset(500, 500, 0);
  p.step({ x: 0, y: 0 }, 16, 16);
  p.reconcile(900, 500, 16, 0);
  assert.ok(near(p.x, 900));
});

test("stays inside the map", () => {
  const p = make();
  p.reset(5, 5, 0);
  p.step({ x: -1, y: -1 }, 1_000, 1_000);
  assert.equal(p.x, 0);
  assert.equal(p.y, 0);
});

test("does nothing before it is started", () => {
  const p = make();
  p.step({ x: 1, y: 0 }, 100, 100);
  assert.equal(p.reconcile(100, 100, 100, 0), 0);
  assert.equal(p.isStarted, false);
});

test("speed scale follows the server: slower while attacking, still while dead", () => {
  const p = make();
  p.reset(100, 100, 0);
  p.step({ x: 1, y: 0 }, 1_000, 1_000, 0.58);
  assert.ok(Math.abs(p.x - (100 + 200 * 0.58)) < 1e-9);
  p.step({ x: 1, y: 0 }, 1_000, 2_000, 0);
  assert.ok(Math.abs(p.x - (100 + 200 * 0.58)) < 1e-9);
});

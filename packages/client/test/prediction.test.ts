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

// ---------- ของกีดขวาง (กติกาชนเดียวกับเซิร์ฟเวอร์) ----------
import { MEADOW_01 } from "@upclass/shared/data/maps.ts";
import { PLAYER } from "@upclass/shared/data/player.ts";
import { compileCollision, isBlocked, type CollisionWorld } from "@upclass/shared/rules/collision.ts";

const TREE = { x: 600, y: 500, r: 30 };
const treeWorld: CollisionWorld = { width: 2_000, height: 2_000, circles: [TREE], rects: [] };
const withWorld = (world: CollisionWorld, radius = PLAYER.bodyRadius) =>
  new LocalPredictor({
    speed: 220,
    bounds: { width: world.width, height: world.height },
    collision: { world, radius },
    snapDistance: 150,
    correctionRate: 8,
    historyMs: 1_500,
    deadZone: 1,
  });

test("walking straight into a tree stops at its edge and never passes through", () => {
  const p = withWorld(treeWorld);
  p.reset(400, 500, 0);
  for (let t = 16; t <= 3_000; t += 16) {
    p.step({ x: 1, y: 0 }, 16, t);
    assert.ok(Math.hypot(p.x - TREE.x, p.y - TREE.y) >= TREE.r + PLAYER.bodyRadius - 1e-6, `inside the tree at t=${t}`);
  }
  assert.ok(p.x < TREE.x, "still on the near side of the tree");
  assert.ok(near(p.x, TREE.x - TREE.r - PLAYER.bodyRadius, 0.5), `stopped at the edge (x=${p.x})`);
});

test("walking into a tree off-centre slides around it instead of sticking", () => {
  const p = withWorld(treeWorld);
  p.reset(400, 490, 0);
  for (let t = 16; t <= 3_000; t += 16) p.step({ x: 1, y: 0 }, 16, t);
  assert.ok(p.x > TREE.x + TREE.r, `got past the tree (x=${p.x})`);
  assert.ok(!isBlocked(treeWorld, p.x, p.y, PLAYER.bodyRadius));
});

test("a big server correction never puts us inside a tree", () => {
  const p = withWorld(treeWorld);
  p.reset(400, 500, 0);
  // เซิร์ฟเวอร์บอกว่าอยู่กลางต้นไม้ (เช่นเซิร์ฟเวอร์รุ่นที่ยังไม่มีกติกาชน) ต่างเกิน snapDistance
  p.reconcile(TREE.x, TREE.y, 0, 0);
  assert.ok(!isBlocked(treeWorld, p.x, p.y, PLAYER.bodyRadius), `pushed out to (${p.x}, ${p.y})`);
});

test("random walking on meadow-01 never ends a frame inside any obstacle", () => {
  const world = compileCollision(MEADOW_01);
  const p = withWorld(world);
  p.reset(MEADOW_01.spawn.x, MEADOW_01.spawn.y, 0);
  let seed = 7;
  const rnd = () => ((seed = (seed * 1_103_515_245 + 12_345) % 2_147_483_648) / 2_147_483_648);
  let dir = { x: 1, y: 0 };
  for (let t = 16; t <= 120_000; t += 16) {
    if (t % 800 === 0) dir = { x: Math.round(rnd() * 2 - 1), y: Math.round(rnd() * 2 - 1) };
    p.step(dir, 16, t);
    if (isBlocked(world, p.x, p.y, PLAYER.bodyRadius)) assert.fail(`inside an obstacle at t=${t} (${p.x.toFixed(1)}, ${p.y.toFixed(1)})`);
    assert.ok(p.x >= 0 && p.y >= 0 && p.x <= world.width && p.y <= world.height);
  }
});

// ---------- ผังเต็มพื้นที่ v64 (7680 × 4320) ----------
import { RouteFollower, RouteGrid, findRoute } from "../src/logic/route.ts";

/** สะพานกลาง: จุดยึด (4500, 2399) ราวเหนือ y 2200–2226 ราวใต้ y 2382–2408 ช่วงน้ำใต้สะพาน x ราว 4427–4573 */
const BRIDGE = { x: 4500, y: 2304, deckTop: 2226, deckBottom: 2382, waterWest: 4427, waterEast: 4573 };

test("meadow-01 v64: the map is 7680 × 4320 and the spawn point is clear", () => {
  const world = compileCollision(MEADOW_01);
  assert.equal(world.width, 7_680);
  assert.equal(world.height, 4_320);
  assert.equal(isBlocked(world, MEADOW_01.spawn.x, MEADOW_01.spawn.y, PLAYER.bodyRadius), false);
});

test("meadow-01 v64: walk spawn → middle bridge → east bank → back with WASD only, never inside anything, crossing water only on the bridge", () => {
  const world = compileCollision(MEADOW_01);
  const grid = new RouteGrid(world, { radius: PLAYER.bodyRadius });
  const spawn = { x: MEADOW_01.spawn.x, y: MEADOW_01.spawn.y };
  const east = grid.centerOf(grid.nearestFree({ x: BRIDGE.x + 400, y: BRIDGE.y }));
  const stops = [spawn, BRIDGE, east, BRIDGE, spawn];
  const p = withWorld(world);
  p.reset(spawn.x, spawn.y, 0);
  let t = 0;
  let crossings = 0;
  let side = Math.sign(p.x - (BRIDGE.waterWest + BRIDGE.waterEast) / 2);
  for (let leg = 1; leg < stops.length; leg++) {
    const route = findRoute(grid, { x: p.x, y: p.y }, stops[leg]!);
    assert.ok(route, `route for leg ${leg}`);
    const f = new RouteFollower(route);
    const legEnd = t + 30_000;
    while (!f.done && t < legEnd) {
      t += 16;
      p.step(f.steer({ x: p.x, y: p.y }), 16, t);
      if (isBlocked(world, p.x, p.y, PLAYER.bodyRadius)) assert.fail(`inside an obstacle at t=${t} (${p.x.toFixed(1)}, ${p.y.toFixed(1)})`);
      if (p.x > BRIDGE.waterWest && p.x < BRIDGE.waterEast) {
        assert.ok(p.y > BRIDGE.deckTop && p.y < BRIDGE.deckBottom, `over the water only on the bridge deck (${p.x.toFixed(0)}, ${p.y.toFixed(0)})`);
      }
      const now = Math.sign(p.x - (BRIDGE.waterWest + BRIDGE.waterEast) / 2);
      if (now !== side && now !== 0) {
        crossings++;
        side = now;
      }
    }
    assert.ok(f.done, `leg ${leg} reached in time`);
    const goal = route[route.length - 1]!;
    assert.ok(Math.hypot(p.x - goal.x, p.y - goal.y) <= 6, `leg ${leg} ends at its stop`);
  }
  assert.equal(crossings, 2, "crossed the stream over and back");
  assert.ok(t < 40_000, `whole walk takes ${t} ms at walking speed`);
});

test("meadow-01 v64: the stream north of the middle bridge stops a player walking east", () => {
  const world = compileCollision(MEADOW_01);
  const grid = new RouteGrid(world, { radius: PLAYER.bodyRadius });
  const start = grid.centerOf(grid.nearestFree({ x: 4_350, y: 2_000 }));
  const p = withWorld(world);
  p.reset(start.x, start.y, 0);
  for (let t = 16; t <= 8_000; t += 16) p.step({ x: 1, y: 0 }, 16, t);
  // ที่ y ราว 2000 น้ำเริ่มที่ x ราว 4598 ตัวละครต้องค้างอยู่ฝั่งตะวันตก
  assert.ok(p.x < 4_598 - PLAYER.bodyRadius + 1, `stopped west of the water (x ${p.x.toFixed(1)})`);
  assert.equal(isBlocked(world, p.x, p.y, PLAYER.bodyRadius), false);
});

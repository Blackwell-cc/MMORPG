import { test } from "node:test";
import assert from "node:assert/strict";
import { isBlocked, type CollisionWorld } from "@upclass/shared/rules/collision.ts";
import { RouteFollower, RouteGrid, eightWay, findRoute, routeLength, type RoutePoint } from "../src/logic/route.ts";

// กำแพงแนวตั้งที่ x 480–520 มีช่องเดียวที่ y 600–700
const wall: CollisionWorld = {
  width: 1_000,
  height: 1_000,
  circles: [],
  rects: [
    { x0: 480, y0: 0, x1: 520, y1: 600 },
    { x0: 480, y0: 700, x1: 520, y1: 1_000 },
  ],
};

test("8-way key direction picks the nearest of the eight", () => {
  assert.deepEqual(eightWay(10, 0), { x: 1, y: 0 });
  assert.deepEqual(eightWay(0, -3), { x: 0, y: -1 });
  assert.deepEqual(eightWay(5, 5), { x: 1, y: 1 });
  assert.deepEqual(eightWay(-10, 3), { x: -1, y: 0 }); // 17° ใกล้ซ้ายตรงกว่าเฉียง
  assert.deepEqual(eightWay(-10, 6), { x: -1, y: 1 }); // 31° ใกล้เฉียงกว่า
  assert.deepEqual(eightWay(0, 0), { x: 0, y: 0 });
});

test("route goes through the only gap in a wall, and every turn is a free spot", () => {
  const grid = new RouteGrid(wall, { radius: 16 });
  const found = findRoute(grid, { x: 200, y: 200 }, { x: 800, y: 200 });
  assert.ok(found, "found a route");
  const route: RoutePoint[] = found;
  // ทุกช่วงเดินตรง 8 ทิศ และผ่านแนวกำแพง (x 500) ตรงช่องเท่านั้น
  let crossedAt: number | undefined;
  for (let i = 1; i < route.length; i++) {
    const a = route[i - 1]!;
    const b = route[i]!;
    if ((a.x - 500) * (b.x - 500) <= 0 && a.x !== b.x) crossedAt = a.y + ((b.y - a.y) * (500 - a.x)) / (b.x - a.x);
  }
  assert.ok(crossedAt !== undefined && crossedAt > 600 + 16 && crossedAt < 700 - 16, `crosses x 500 inside the gap (y ${crossedAt})`);
  for (let i = 1; i < route.length; i++) {
    const a = route[i - 1]!;
    const b = route[i]!;
    const dx = Math.abs(b.x - a.x);
    const dy = Math.abs(b.y - a.y);
    assert.ok(dx === 0 || dy === 0 || Math.abs(dx - dy) < 1e-9, `segment ${i} is 8-way`);
    for (let t = 0; t <= 1; t += 0.02) {
      const x = a.x + (b.x - a.x) * t;
      const y = a.y + (b.y - a.y) * t;
      assert.ok(!isBlocked(wall, x, y, 16), `route point (${x.toFixed(0)}, ${y.toFixed(0)}) is free`);
    }
  }
  // อ้อมขึ้นลงผ่านช่อง ยาวกว่าเส้นตรงแต่ไม่อ้อมเกินเหตุ
  const len = routeLength(route);
  assert.ok(len > 600 && len < 1_400, `length ${len.toFixed(0)}`);
});

test("no route when the wall has no gap, and a blocked goal moves to the nearest free spot", () => {
  const closedWall: CollisionWorld = { ...wall, rects: [{ x0: 480, y0: 0, x1: 520, y1: 1_000 }] };
  const grid = new RouteGrid(closedWall, { radius: 16 });
  assert.equal(findRoute(grid, { x: 200, y: 200 }, { x: 800, y: 200 }), undefined);
  const route = findRoute(grid, { x: 200, y: 200 }, { x: 500, y: 200 }); // เป้าอยู่ในกำแพง
  assert.ok(route);
  const end = route[route.length - 1]!;
  assert.ok(end.x < 480 - 16, `stops on the near side (${end.x})`);
});

test("follower steers to each turn in order and stops at the end", () => {
  const f = new RouteFollower([
    { x: 0, y: 0 },
    { x: 100, y: 0 },
    { x: 100, y: 100 },
  ]);
  assert.deepEqual(f.steer({ x: 0, y: 0 }), { x: 1, y: 0 });
  assert.deepEqual(f.steer({ x: 95, y: 0 }), { x: 0, y: 1 }); // ถึงจุดเลี้ยวแล้วไปจุดถัดไป
  assert.deepEqual(f.steer({ x: 100, y: 98 }), { x: 0, y: 0 });
  assert.equal(f.done, true);
});

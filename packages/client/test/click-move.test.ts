// คลิกขวาเดิน (ลูกทีม ง 13 ธ.ค.): เดินอ้อมของกีดขวาง หยุดเมื่อถึง/ติด/ไม่มีทาง/ถูกสั่งหยุด
import { test } from "node:test";
import assert from "node:assert/strict";
import { MEADOW_01 } from "@upclass/shared/data/maps.ts";
import { PLAYER } from "@upclass/shared/data/player.ts";
import { compileCollision, isBlocked, moveBody, type CollisionWorld } from "@upclass/shared/rules/collision.ts";
import { ClickMover, type ClickMoveTarget } from "../src/logic/click-move.ts";
import { normalize } from "../src/logic/input.ts";

const R = PLAYER.bodyRadius;
const SPEED = PLAYER.walkSpeed;
const FRAME = 1000 / 60;

// กำแพงแนวตั้งที่ x 480–520 มีช่องเดียวที่ y 600–700 (เหมือน route.test.ts)
const wall: CollisionWorld = {
  width: 1_000,
  height: 1_000,
  circles: [],
  rects: [
    { x0: 480, y0: 0, x1: 520, y1: 600 },
    { x0: 480, y0: 700, x1: 520, y1: 1_000 },
  ],
};

/** เดินตามคลิกด้วยกติกาชนเดียวกับเกม (ทีละเฟรม) จนหยุด คืนตำแหน่งที่ผ่าน */
function walk(world: CollisionWorld, mover: ClickMover, from: { x: number; y: number }, startedAt = 0, maxMs = 20_000) {
  let pos = { ...from };
  const path = [pos];
  let now = startedAt;
  for (let t = 0; t < maxMs && mover.active; t += FRAME) {
    now += FRAME;
    const dir = normalize(mover.steer(pos, now));
    pos = moveBody(world, pos.x, pos.y, (dir.x * SPEED * FRAME) / 1000, (dir.y * SPEED * FRAME) / 1000, R);
    path.push(pos);
  }
  return { pos, path, now };
}

test("right-click walk goes around a wall through the only gap and stops at the clicked point", () => {
  const mover = new ClickMover({ radius: R });
  mover.setWorld(wall);
  const from = { x: 200, y: 200 };
  const to = { x: 800, y: 210 };
  assert.equal(mover.start(from, { x: to.x, y: to.y }, 1_000), true);
  const { pos, path } = walk(wall, mover, from, 1_000);
  assert.equal(mover.active, false);
  assert.equal(mover.lastStop, "arrived");
  assert.ok(Math.hypot(pos.x - to.x, pos.y - to.y) <= 16, `stopped near the click (${pos.x.toFixed(1)}, ${pos.y.toFixed(1)})`);
  assert.ok(path.every((p) => !isBlocked(wall, p.x, p.y, R - 0.5)), "never inside the wall");
  const crossing = path.find((p, i) => i > 0 && path[i - 1]!.x < 500 && p.x >= 500);
  assert.ok(crossing && crossing.y > 600 && crossing.y < 700, `crossed the wall inside the gap (y ${crossing?.y.toFixed(0)})`);
  const rec = mover.log.at(-1)!;
  assert.ok(rec.route && rec.route.length >= 3, "route has turns");
  assert.ok((rec.routePx ?? 0) > 600, "route is longer than the straight line");
});

test("clicking inside an obstacle walks to the nearest free spot next to it", () => {
  const mover = new ClickMover({ radius: R });
  mover.setWorld(wall);
  const from = { x: 300, y: 300 };
  assert.equal(mover.start(from, { x: 500, y: 300 }, 0), true);
  const { pos } = walk(wall, mover, from);
  assert.equal(mover.lastStop, "arrived");
  assert.ok(pos.x < 480 - R + 1 && pos.x > 480 - R - 30, `stops at the wall face (x ${pos.x.toFixed(1)})`);
  assert.ok(!isBlocked(wall, pos.x, pos.y, R - 0.5));
});

// ห้องปิดตายกลางแมพ
const boxed: CollisionWorld = {
    width: 1_000,
    height: 1_000,
    circles: [],
    rects: [
      { x0: 600, y0: 600, x1: 900, y1: 620 },
      { x0: 600, y0: 880, x1: 900, y1: 900 },
      { x0: 600, y0: 600, x1: 620, y1: 900 },
      { x0: 880, y0: 600, x1: 900, y1: 900 },
    ],
};

test("clicking inside a closed-off spot walks to the nearest point that can be reached (outside its wall)", () => {
  const mover = new ClickMover({ radius: R });
  mover.setWorld(boxed);
  const from = { x: 200, y: 750 };
  assert.equal(mover.start(from, { x: 680, y: 750 }, 0), true); // ใกล้ผนังตะวันตกกว่าตะวันออก
  const { pos } = walk(boxed, mover, from);
  assert.equal(mover.lastStop, "arrived");
  assert.ok(pos.x < 600 - R + 1 && pos.x > 600 - R - 30 && Math.abs(pos.y - 750) < 20, `stopped outside the west wall (${pos.x.toFixed(0)}, ${pos.y.toFixed(0)})`);
});

test("no reachable spot near the click (player shut in) is refused: nothing moves and the reason is no-route", () => {
  const mover = new ClickMover({ radius: R });
  mover.setWorld(boxed);
  const inside = { x: 750, y: 750 };
  const t0 = performance.now();
  assert.equal(mover.start(inside, { x: 100, y: 100 }, 0), false);
  assert.ok(performance.now() - t0 < 50, "refused without searching the whole map");
  assert.equal(mover.active, false);
  assert.equal(mover.lastStop, "no-route");
  assert.deepEqual(mover.steer(inside, 10), { x: 0, y: 0 });
});

test("not moving for a while (body held in place) stops the walk as blocked", () => {
  const mover = new ClickMover({ radius: R, stuckMs: 600 });
  mover.setWorld(wall);
  const pos = { x: 200, y: 200 };
  mover.start(pos, { x: 400, y: 200 }, 0);
  let now = 0;
  let dir = mover.steer(pos, now);
  assert.notDeepEqual(dir, { x: 0, y: 0 });
  while (mover.active && now < 2_000) {
    now += FRAME;
    dir = mover.steer(pos, now); // ตัวไม่ขยับเลย (เช่น ล้มอยู่ หรือชนสิ่งที่ทางไม่รู้)
  }
  assert.equal(mover.lastStop, "blocked");
  assert.ok(now >= 600 && now < 700, `gave up after about 600 ms (${now.toFixed(0)})`);
  assert.deepEqual(dir, { x: 0, y: 0 });
});

test("cancel (WASD pressed, map change, dialog) stops at once and records why", () => {
  const mover = new ClickMover({ radius: R });
  mover.setWorld(wall);
  mover.start({ x: 200, y: 200 }, { x: 400, y: 200 }, 0);
  mover.cancel("keys", { x: 210, y: 200 }, 50);
  assert.equal(mover.active, false);
  assert.equal(mover.lastStop, "keys");
  assert.deepEqual(mover.steer({ x: 210, y: 200 }, 60), { x: 0, y: 0 });
  // เปลี่ยนแมพ = หยุด
  mover.start({ x: 200, y: 200 }, { x: 400, y: 200 }, 100);
  mover.setWorld({ ...wall });
  assert.equal(mover.lastStop, "map");
  // คลิกใหม่ระหว่างเดิน = เปลี่ยนที่หมาย (ของเดิมบันทึกว่า replaced)
  mover.start({ x: 200, y: 200 }, { x: 400, y: 200 }, 200);
  mover.start({ x: 200, y: 200 }, { x: 200, y: 400 }, 210);
  assert.equal(mover.log.at(-2)!.stop, "replaced");
  assert.equal(mover.active, true);
});

test("right-click on an NPC or monster walks up to it and stops short, without passing it", () => {
  const mover = new ClickMover({ radius: R });
  mover.setWorld(wall);
  const from = { x: 200, y: 650 };
  const npc: ClickMoveTarget = { x: 800, y: 650, stopWithin: 110, kind: "npc", id: "npc-1" };
  mover.start(from, npc, 0);
  const { pos, path } = walk(wall, mover, from);
  assert.equal(mover.lastStop, "arrived");
  const d = Math.hypot(pos.x - npc.x, pos.y - npc.y);
  assert.ok(d <= 110 && d > 90, `stopped within talk distance, not on top (${d.toFixed(1)})`);
  assert.ok(path.every((p) => p.x <= npc.x), "never walked past it");
  assert.equal(mover.log.at(-1)!.kind, "npc");
});

test("a moving monster target: the walk re-aims when it moves away", () => {
  const mover = new ClickMover({ radius: R, retargetMs: 200, retargetPx: 30 });
  mover.setWorld(wall);
  const monster = { x: 400, y: 200 };
  const from = { x: 100, y: 200 };
  mover.start(from, { x: monster.x, y: monster.y, stopWithin: 90, follow: () => monster, kind: "monster", id: "m1" }, 0);
  let pos = { ...from };
  let now = 0;
  while (mover.active && now < 10_000) {
    now += FRAME;
    if (now > 400) monster.y = 380; // มอนเดินลงไปทางใต้
    const dir = normalize(mover.steer(pos, now));
    pos = moveBody(wall, pos.x, pos.y, (dir.x * SPEED * FRAME) / 1000, (dir.y * SPEED * FRAME) / 1000, R);
  }
  assert.equal(mover.lastStop, "arrived");
  assert.ok(Math.hypot(pos.x - monster.x, pos.y - monster.y) <= 90, `ended next to where the monster went (${pos.x.toFixed(0)}, ${pos.y.toFixed(0)})`);
});

test("meadow: a click across trees and water finds a walkable route quickly (grid built once per map)", () => {
  const world = compileCollision(MEADOW_01);
  const mover = new ClickMover({ radius: R });
  mover.setWorld(world);
  const spawn = MEADOW_01.spawn;
  const t0 = performance.now();
  assert.equal(mover.start(spawn, { x: spawn.x + 600, y: spawn.y + 300 }, 0), true);
  const first = performance.now() - t0;
  const t1 = performance.now();
  mover.start(spawn, { x: spawn.x - 500, y: spawn.y - 250 }, 10);
  const second = performance.now() - t1;
  const rec = mover.log.at(-1)!;
  assert.ok(rec.route && rec.route.every((p) => !isBlocked(world, p.x, p.y, R)), "every turn of the route is a free spot");
  // ไม่ใช่เกณฑ์ความเร็วของเครื่องเจ้าของ แค่กันพลาดหนัก (เช่น สร้างตารางใหม่ทุกคลิก)
  assert.ok(second < first || second < 60, `second click reuses the grid (first ${first.toFixed(1)} ms, second ${second.toFixed(1)} ms)`);
});

test("meadow bridge: turning a corner early into the end of the rail slides past it instead of getting stuck", () => {
  // เลี้ยวไกล (turnReach 40) จงใจให้เลี้ยวขวาตอนตัวยังอยู่ข้างปลายราวเหนือของสะพาน: ทิศขวาตรง ๆ ชนหน้าราว ไม่ไถล
  const world = compileCollision(MEADOW_01);
  const mover = new ClickMover({ radius: R, turnReach: 40 });
  mover.setWorld(world);
  const from = { x: 4_300, y: 2_100 };
  const to = { x: 4_600, y: 2_300 }; // บนพื้นสะพาน
  assert.equal(mover.start(from, to, 0), true);
  const { pos, path } = walk(world, mover, from);
  assert.equal(mover.lastStop, "arrived", `stopped ${mover.lastStop} at (${pos.x.toFixed(1)}, ${pos.y.toFixed(1)})`);
  assert.ok(Math.hypot(pos.x - to.x, pos.y - to.y) <= 24, `ended ${Math.hypot(pos.x - to.x, pos.y - to.y).toFixed(1)} px from the click`);
  for (const p of path) assert.equal(isBlocked(world, p.x, p.y, R - 0.5), false);
});

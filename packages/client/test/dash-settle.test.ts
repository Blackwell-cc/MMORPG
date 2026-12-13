// เริ่มพุ่งจากจุดเดียวกับเซิร์ฟเวอร์เมื่อยืนนิ่ง (ลูกทีม ก 14 ธ.ค. รอบ 19)
// ที่มา: e2e two-players 15c รอบ 18 ไม่ผ่าน · ก ยืนที่ y 2080.0 แต่เซิร์ฟเวอร์ y 2080.77 (ต่างน้อยกว่า deadZone 1.5 px จึงไม่ถูกแก้)
// พุ่งซ้ายชนมุมริมน้ำ: ก ทายว่าหยุดที่ (4689.5, 2080) เซิร์ฟเวอร์ไถลไป (4669.5, 2096) ต่าง 25.6 px · ตัวไหลไปหาเซิร์ฟเวอร์หลังพุ่ง
import { test } from "node:test";
import assert from "node:assert/strict";
import { compileCollision, moveBody } from "@upclass/shared/rules/collision.ts";
import { MEADOW_01 } from "@upclass/shared/data/maps.ts";
import { DASH } from "@upclass/shared/data/dash.ts";
import { GAME_RULES } from "../src/config/tuning.ts";
import { LocalPredictor } from "../src/logic/prediction.ts";

const WORLD = compileCollision(MEADOW_01);
const R = GAME_RULES.bodyRadius;

/** พุ่งตามแบบเซิร์ฟเวอร์: ระยะตามเวลา ก้าวทีละ stepMs ผ่าน moveBody */
function dash(x: number, y: number, dirX: number, stepMs = 50) {
  let p = { x, y };
  let done = 0;
  for (let t = stepMs; done < DASH.distance - 1e-9; t += stepMs) {
    const target = (DASH.distance * Math.min(t, DASH.durationMs)) / DASH.durationMs;
    p = moveBody(WORLD, p.x, p.y, dirX * (target - done), 0, R);
    done = target;
  }
  return p;
}

const make = () =>
  new LocalPredictor({
    speed: 220,
    bounds: { width: WORLD.width, height: WORLD.height },
    collision: { world: WORLD, radius: R },
    snapDistance: 180,
    correctionRate: 8,
    historyMs: 1_500,
    deadZone: 1.5,
  });

test("ริมธารฝั่งขวาพุ่งซ้าย: เริ่มต่างกันไม่ถึง 1 px จบห่างกัน 25 px (เหตุที่ 15c ไม่ผ่าน)", () => {
  const client = dash(4768.1, 2080.0, -1);
  const server = dash(4766.99, 2080.77, -1);
  assert.deepEqual([client.x, client.y].map((v) => +v.toFixed(1)), [4689.5, 2080]);
  assert.deepEqual([server.x, server.y].map((v) => +v.toFixed(1)), [4669.5, 2096]);
  assert.ok(Math.hypot(client.x - server.x, client.y - server.y) > 25);
});

test("settleTo: ยืนนิ่ง ต่างน้อยกว่า deadZone = วางตรงจุดเซิร์ฟเวอร์ แล้วพุ่งจบที่เดียวกัน", () => {
  const p = make();
  p.reset(4768.1, 2080.0, 0);
  p.step({ x: 0, y: 0 }, 16, 16);
  p.step({ x: 0, y: 0 }, 16, 32);
  assert.equal(p.settleTo(4766.99, 2080.77, 40), true);
  assert.deepEqual([p.x, p.y], [4766.99, 2080.77]);
  assert.deepEqual(p.pendingCorrection, { x: 0, y: 0 });
  const mine = dash(p.x, p.y, -1);
  const server = dash(4766.99, 2080.77, -1);
  assert.deepEqual(mine, server);
});

test("settleTo: กำลังเดิน ต่างตั้งแต่ deadZone หรือยังไม่เริ่ม = ไม่ขยับ", () => {
  const walking = make();
  walking.reset(1000, 1000, 0);
  walking.step({ x: 1, y: 0 }, 16, 16);
  walking.step({ x: 1, y: 0 }, 16, 32);
  const before = [walking.x, walking.y];
  assert.equal(walking.settleTo(walking.x - 1, walking.y, 32), false, "กำลังเดิน");
  assert.deepEqual([walking.x, walking.y], before);

  const far = make();
  far.reset(1000, 1000, 0);
  far.step({ x: 0, y: 0 }, 16, 16);
  assert.equal(far.settleTo(1001.5, 1000, 20), false, "ต่าง 1.5 px = ให้การเทียบปกติดูแล");
  assert.equal(far.settleTo(1000, 1000, 20), false, "ตรงกันอยู่แล้ว");
  assert.deepEqual([far.x, far.y], [1000, 1000]);

  assert.equal(make().settleTo(5, 5, 0), false, "ยังไม่เริ่ม");
});

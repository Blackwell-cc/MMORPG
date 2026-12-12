// ทดสอบกติกาการชนและผังแมพชั่วคราว · เจ้าของไฟล์: หัวหน้า
import { test } from "node:test";
import assert from "node:assert/strict";
import { MEADOW_01, PROP_DEFS, type MapLayout } from "../../src/data/maps.ts";
import { compileCollision, emptyCollisionWorld, isBlocked, moveBody, nearestFree, pushOut } from "../../src/rules/collision.ts";
import { PLAYER } from "../../src/data/player.ts";
import { FIRST_MAP } from "../../src/constants.ts";

const R = PLAYER.bodyRadius;

function oneProp(props: MapLayout["props"]): MapLayout {
  return { id: "t", width: 1000, height: 1000, spawn: { x: 500, y: 500, clearRadius: 0 }, paintedInGround: false, props };
}

test("วงกลมกีดขวาง: เดินเข้าหาแล้วหยุดที่ขอบ ไม่ทะลุ", () => {
  const w = compileCollision(oneProp([{ id: "temp.tree", x: 500, y: 500 }]));
  const p = moveBody(w, 400, 500, 300, 0, R);
  assert.ok(p.x <= 500 - 30 - R + 1e-6, `หยุดก่อนชน x=${p.x}`);
  assert.equal(isBlocked(w, p.x, p.y, R), false);
});

test("ชนเฉียงแล้วไถลไปตามขอบ ไม่ติดค้าง", () => {
  const w = compileCollision(oneProp([{ id: "temp.tree", x: 500, y: 500 }]));
  // เดินเฉียงขึ้นขวาจากด้านล่างซ้ายของต้นไม้ ต้องไปต่อได้ทางขวา
  let p = { x: 440, y: 520 };
  for (let i = 0; i < 40; i++) p = moveBody(w, p.x, p.y, 11, -2, R);
  assert.ok(p.x > 540, `ไถลผ่านไปได้ x=${p.x}`);
  assert.equal(isBlocked(w, p.x, p.y, R), false);
});

test("ก้าวยาวมาก (เฟรมกระตุก) ไม่ทะลุเสารั้ว", () => {
  const w = compileCollision(oneProp([{ id: "temp.post", x: 500, y: 500 }]));
  const p = moveBody(w, 440, 500, 200, 0, R);
  assert.ok(p.x < 500, `ยังอยู่ฝั่งเดิม x=${p.x}`);
});

test("กล่อง: ดันออกด้านที่ใกล้ที่สุด และกลับซ้ายขวาตาม flip", () => {
  const defs = { box: { id: "box", label: "กล่อง", height: 10, colliders: [{ shape: "rect", dx: 50, dy: 0, w: 100, h: 40 }] } } as const;
  const w = compileCollision(oneProp([{ id: "box", x: 500, y: 500 }]), defs);
  assert.deepEqual(w.rects[0], { x0: 500, y0: 480, x1: 600, y1: 520 });
  const p = pushOut(w, 550, 515, R);
  assert.equal(p.y, 520 + R, "ออกทางล่างเพราะใกล้สุด");
  const flipped = compileCollision(oneProp([{ id: "box", x: 500, y: 500, flip: true }]), defs);
  assert.deepEqual(flipped.rects[0], { x0: 400, y0: 480, x1: 500, y1: 520 });
});

test("ไม่มีของกีดขวาง: เดินได้เหมือนเดิม และยังบีบอยู่ในแมพ", () => {
  const w = emptyCollisionWorld(1000, 800);
  assert.deepEqual(moveBody(w, 10, 10, -50, 30, R), { x: 0, y: 40 });
});

test("หาจุดว่าง: จุดที่ทับต้นไม้ถูกเลื่อนออกมาที่ใกล้ที่สุดแบบตายตัว", () => {
  const w = compileCollision(oneProp([{ id: "temp.tree", x: 500, y: 500 }]));
  const a = nearestFree(w, 500, 500, 22);
  const b = nearestFree(w, 500, 500, 22);
  assert.deepEqual(a, b);
  assert.equal(isBlocked(w, a.x, a.y, 22), false);
  assert.ok(Math.hypot(a.x - 500, a.y - 500) <= 30 + 22 + 16);
});

test("ผังทุ่งใบอ่อนชั่วคราว: รู้จักของทุกชิ้น ขนาดตรงแมพ และจุดเกิดโล่งตามสัญญา", () => {
  assert.equal(MEADOW_01.id, FIRST_MAP.id);
  assert.equal(MEADOW_01.width, FIRST_MAP.width);
  assert.equal(MEADOW_01.height, FIRST_MAP.height);
  for (const p of MEADOW_01.props) assert.ok(PROP_DEFS[p.id], `รู้จัก ${p.id}`);
  const w = compileCollision(MEADOW_01);
  const { x, y, clearRadius } = MEADOW_01.spawn;
  for (const c of w.circles) assert.ok(Math.hypot(c.x - x, c.y - y) >= c.r + clearRadius, `ชิ้นที่ (${c.x},${c.y}) ห่างจุดเกิดพอ`);
});

test("ผังทุ่งใบอ่อนชั่วคราว: พื้นเดินได้อย่างน้อย 70% และเดินจากจุดเกิดไปทุกมุมของทุ่งได้", () => {
  const w = compileCollision(MEADOW_01);
  const cell = 20;
  const cols = MEADOW_01.width / cell;
  const rows = MEADOW_01.height / cell;
  const free: boolean[] = [];
  let count = 0;
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const ok = !isBlocked(w, (c + 0.5) * cell, (r + 0.5) * cell, R);
      free.push(ok);
      if (ok) count += 1;
    }
  assert.ok(count / free.length >= 0.7, `เดินได้ ${(100 * count / free.length).toFixed(1)}%`);
  // ไล่น้ำท่วมจากจุดเกิด: ช่องว่างส่วนใหญ่ต้องไปถึงได้ (ไม่มีพื้นที่ใหญ่ถูกปิดตาย)
  const seen = new Uint8Array(free.length);
  const start = Math.floor(MEADOW_01.spawn.y / cell) * cols + Math.floor(MEADOW_01.spawn.x / cell);
  const queue = [start];
  seen[start] = 1;
  let reached = 0;
  while (queue.length) {
    const i = queue.pop()!;
    reached += 1;
    const c = i % cols;
    const r = (i - c) / cols;
    for (const [nc, nr] of [[c + 1, r], [c - 1, r], [c, r + 1], [c, r - 1]] as const) {
      if (nc < 0 || nr < 0 || nc >= cols || nr >= rows) continue;
      const j = nr * cols + nc;
      if (!seen[j] && free[j]) {
        seen[j] = 1;
        queue.push(j);
      }
    }
  }
  assert.ok(reached / count >= 0.97, `ไปถึงได้ ${(100 * reached / count).toFixed(1)}% ของพื้นที่เดินได้`);
});

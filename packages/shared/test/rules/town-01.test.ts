// ผังลานกิลด์ town-01: ขอบชนลากตามภาพ square.png ของ Codex ต้องเดินถึงจุดสำคัญได้ทุกจุด
import assert from "node:assert/strict";
import { test } from "node:test";
import { MAP_LAYOUTS, PROP_DEFS, TOWN_01, TOWN_01_SPOTS } from "../../src/data/maps.ts";
import { compileCollision, isBlocked, type CollisionWorld } from "../../src/rules/collision.ts";
import { PLAYER } from "../../src/data/player.ts";

const R = PLAYER.bodyRadius;
const CELL = 8;

/** ช่องที่เดินถึงได้จากจุดเริ่ม (ตาราง CELL พิกเซล) */
function reach(w: CollisionWorld, sx: number, sy: number): Set<number> {
  const cols = Math.ceil(w.width / CELL);
  const rows = Math.ceil(w.height / CELL);
  const key = (c: number, r: number) => r * cols + c;
  const seen = new Set<number>();
  const start = [Math.floor(sx / CELL), Math.floor(sy / CELL)] as const;
  const q: (readonly [number, number])[] = [start];
  seen.add(key(...start));
  while (q.length) {
    const [c, r] = q.pop()!;
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const nc = c + dc;
      const nr = r + dr;
      if (nc < 0 || nr < 0 || nc >= cols || nr >= rows) continue;
      const k = key(nc, nr);
      if (seen.has(k)) continue;
      const x = nc * CELL + CELL / 2;
      const y = nr * CELL + CELL / 2;
      if (x < R || y < R || x > w.width - R || y > w.height - R) continue;
      if (isBlocked(w, x, y, R)) continue;
      seen.add(k);
      q.push([nc, nr]);
    }
  }
  return seen;
}

function reachableNear(w: CollisionWorld, seen: Set<number>, x: number, y: number, within: number): boolean {
  const cols = Math.ceil(w.width / CELL);
  for (const k of seen) {
    const cx = (k % cols) * CELL + CELL / 2;
    const cy = Math.floor(k / cols) * CELL + CELL / 2;
    if (Math.hypot(cx - x, cy - y) <= within) return true;
  }
  return false;
}

test("ลานกิลด์ town-01: ขนาด 1920 × 1080 ภาพติดพื้น ลงทะเบียนแล้ว จุดเกิดว่าง", () => {
  assert.equal(MAP_LAYOUTS["town-01"], TOWN_01);
  assert.equal(TOWN_01.width, 1920);
  assert.equal(TOWN_01.height, 1080);
  assert.equal(TOWN_01.paintedInGround, true);
  const w = compileCollision(TOWN_01, PROP_DEFS);
  assert.equal(isBlocked(w, TOWN_01.spawn.x, TOWN_01.spawn.y, TOWN_01.spawn.clearRadius), false);
  for (const p of TOWN_01.props) assert.ok(PROP_DEFS[p.id], `มีชนิด ${p.id}`);
});

test("ลานกิลด์ town-01: เดินถึงทางกลับทุ่ง เจ้าหน้าที่ กระดาน บันไดกิลด์ และถนนสามทาง", () => {
  const w = compileCollision(TOWN_01, PROP_DEFS);
  const seen = reach(w, TOWN_01.spawn.x, TOWN_01.spawn.y);
  const link = TOWN_01.links![0]!;
  assert.equal(isBlocked(w, link.arrive.x, link.arrive.y, R), false, "จุดลงจากทุ่งว่าง");
  assert.ok(Math.hypot(link.arrive.x - link.x, link.arrive.y - link.y) > link.radius + R, "จุดลงอยู่นอกวงจุดเชื่อม");
  assert.ok(reachableNear(w, seen, link.x, link.y, link.radius), "เดินเข้าวงทางกลับทุ่งได้");
  assert.ok(reachableNear(w, seen, link.arrive.x, link.arrive.y, CELL), "จุดลงต่อถึงลาน");
  // ระยะคุยทดลอง 140 (ลูกทีม ข) ต้องยืนถึงได้
  assert.ok(reachableNear(w, seen, TOWN_01_SPOTS.clerk.x, TOWN_01_SPOTS.clerk.y, 60), "ยืนข้างเจ้าหน้าที่ได้");
  assert.ok(reachableNear(w, seen, TOWN_01_SPOTS.board.x, TOWN_01_SPOTS.board.y, 60), "ยืนหน้ากระดานได้");
  assert.ok(reachableNear(w, seen, 960, 240, CELL * 2), "ขึ้นบันไดถึงหน้าประตูกิลด์");
  assert.ok(reachableNear(w, seen, 20, 530, CELL * 2), "ถนนตะวันตก");
  assert.ok(reachableNear(w, seen, 1890, 300, CELL * 2), "ถนนตะวันออก");
  assert.ok(reachableNear(w, seen, 120, 20, CELL * 3), "ถนนตะวันตกเฉียงเหนือ");
  assert.ok(reachableNear(w, seen, 1790, 20, CELL * 3), "ถนนตะวันออกเฉียงเหนือ");
  // ห้ามเดินเข้าหลังกระดาน ในศาลา หรือในบ้าน (ภาพเป็นชั้นเดียว บังตัวละครไม่ได้)
  for (const [x, y, what] of [[490, 300, "หลังกระดาน"], [1540, 320, "ในศาลา"], [80, 950, "บ้านซ้ายล่าง"], [1800, 950, "บ้านขวาล่าง"], [960, 120, "ในอาคารกิลด์"]] as const) {
    assert.equal(reachableNear(w, seen, x, y, CELL), false, what);
  }
});

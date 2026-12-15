// (G7.21 แชมป์ 15 ธ.ค. 2026) วางของดรอปหลายชิ้นจากมอนตัวเดียว: ตาราง 3 คอลัมน์รอบจุดที่ตาย (แบบ previews/youngleaf-hunt/room.mjs)
// ทุกชิ้นผ่าน nearestFree (ไม่ทับต้นไม้ หิน น้ำ) และห่างกันอย่างน้อย DROP_GAP · ไม่ใช้ตัวสุ่ม ผลเดิมทุกครั้ง
import { isBlocked, nearestFree, type CollisionWorld } from "@upclass/shared/rules/collision.ts";
import { distance, type Point } from "@upclass/shared/rules/geometry.ts";

/** ค่าทดลอง (room.mjs: คอลัมน์ห่าง 60 แถวห่าง 52 เลื่อนลง 14) */
export const DROP_GRID = { columns: 3, dx: 60, dy: 52, offsetY: 14 } as const;
/** รัศมีของบนพื้นที่ใช้ตรวจของกีดขวาง */
export const DROP_RADIUS = 12;
/** ของสองชิ้นห่างกันอย่างน้อยเท่านี้ (กลางถึงกลาง) */
export const DROP_GAP = 36;

/** ตำแหน่งของ count ชิ้นรอบจุด at · ชิ้นที่ช่องในตารางทับของอื่นหรือของกีดขวาง ค้นวงรอบออกไปหาที่ว่าง */
export function layoutDrops(world: CollisionWorld, at: Point, count: number): Point[] {
  const out: Point[] = [];
  if (count <= 0) return out;
  const columns = Math.min(DROP_GRID.columns, count);
  const rows = Math.ceil(count / columns);
  const clear = (p: Point) => !isBlocked(world, p.x, p.y, DROP_RADIUS) && out.every((q) => distance(p, q) >= DROP_GAP);
  for (let j = 0; j < count; j++) {
    const row = Math.floor(j / columns);
    const inRow = Math.min(columns, count - row * columns);
    const want = {
      x: at.x + ((j % columns) - (inRow - 1) / 2) * DROP_GRID.dx,
      y: at.y + DROP_GRID.offsetY + (row - (rows - 1) / 2) * DROP_GRID.dy,
    };
    let p = nearestFree(world, want.x, want.y, DROP_RADIUS);
    if (!clear(p)) p = search(world, p, clear) ?? p;
    out.push(p);
  }
  return out;
}

function search(world: CollisionWorld, from: Point, ok: (p: Point) => boolean): Point | undefined {
  const inside = (p: Point) => p.x >= DROP_RADIUS && p.y >= DROP_RADIUS && p.x <= world.width - DROP_RADIUS && p.y <= world.height - DROP_RADIUS;
  for (let ring = DROP_GAP / 2; ring <= DROP_GAP * 8; ring += DROP_GAP / 2) {
    const n = Math.max(8, Math.round((2 * Math.PI * ring) / (DROP_GAP / 2)));
    for (let k = 0; k < n; k++) {
      const a = (k / n) * 2 * Math.PI;
      const p = { x: from.x + Math.cos(a) * ring, y: from.y + Math.sin(a) * ring };
      if (inside(p) && ok(p)) return p;
    }
  }
  return undefined;
}

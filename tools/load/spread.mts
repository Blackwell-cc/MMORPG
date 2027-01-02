// (G18.69 แชมป์ E 23 ธ.ค. 2026) บอทกระจายทั่วแมพ (bots.mts --spread on) และตัววัดว่ากระจายจริงแค่ไหน
// จุดของบอทแต่ละตัว: ตารางตามจำนวนบอทและสัดส่วนแมพ เว้นขอบ · จุดที่ชนของกีดขวางหรือน้ำ ขยับหาจุดว่างใกล้สุด
// ขนาดแมพและของกีดขวางมาจากผังแมพ (กติกาชนเดียวกับเซิร์ฟเวอร์) ไม่ตายตัว
import { layoutForMap } from "@upclass/shared/data/world.ts";
import { compileCollision, isBlocked, type CollisionWorld } from "@upclass/shared/rules/collision.ts";

type Vec = { x: number; y: number };

const BODY = 40;
const worlds = new Map<string, CollisionWorld | null>();
function worldOf(mapId: string): CollisionWorld | null {
  if (!worlds.has(mapId)) {
    const layout = layoutForMap(mapId);
    worlds.set(mapId, layout ? compileCollision(layout) : null);
  }
  return worlds.get(mapId)!;
}

function freeNear(world: CollisionWorld, x: number, y: number): Vec | undefined {
  if (!isBlocked(world, x, y, BODY)) return { x: Math.round(x), y: Math.round(y) };
  for (let d = 50; d <= 800; d += 50) {
    for (let k = 0; k < 16; k++) {
      const a = (k * Math.PI) / 8;
      const px = x + Math.cos(a) * d, py = y + Math.sin(a) * d;
      if (px > 0 && py > 0 && px < world.width && py < world.height && !isBlocked(world, px, py, BODY)) return { x: Math.round(px), y: Math.round(py) };
    }
  }
  return undefined;
}

/** จุดของบอทในทุ่งลำดับ index (0..count-1) บนแมพนี้ · แมพไม่มีผัง = undefined (เดินรอบจุดเกิดเหมือนเดิม) */
export function spreadSpot(mapId: string, index: number, count: number, margin = 450): Vec | undefined {
  const world = worldOf(mapId);
  if (!world || count < 1) return undefined;
  const W = world.width, H = world.height;
  const cols = Math.max(1, Math.round(Math.sqrt((count * W) / H)));
  const rows = Math.max(1, Math.ceil(count / cols));
  const c = index % cols, r = Math.floor(index / cols) % rows;
  const x = margin + ((c + 0.5) * (W - 2 * margin)) / cols;
  const y = margin + ((r + 0.5) * (H - 2 * margin)) / rows;
  return freeNear(world, x, y);
}

/**
 * (G18.171 แชมป์ ทีม E 2 ม.ค. 2027) จุดตั้ง AUTO ของบอทที่เล่นแบบคนจริง: จุดเกิดมอนที่มีจุดอื่นรอบตัวมากที่สุด ไม่ไกลจากจุดของบอทเกิน 2200
 * คนจริงตั้ง AUTO กลางฝูงมอน ไม่ใช่กลางลานว่าง · sites จาก S2C.monsterSites ของห้อง
 */
export function huntSpot(from: Vec, sites: readonly (readonly [string, number, number])[], mapId: string): Vec {
  const world = worldOf(mapId);
  let best: Vec = from, score = -Infinity;
  for (const [, x, y] of sites) {
    const away = Math.hypot(x - from.x, y - from.y);
    if (away > 2200) continue;
    const near = sites.reduce((n, s) => n + (Math.hypot(s[1] - x, s[2] - y) <= 900 ? 1 : 0), 0);
    if (near - away / 400 > score) {
      score = near - away / 400;
      best = { x, y };
    }
  }
  return (world && freeNear(world, best.x, best.y)) ?? best;
}

/** กระจายแค่ไหน: ช่อง 1024×1024 ที่มีบอท และระยะถึงบอทตัวที่ใกล้สุด (มัธยฐาน) */
export function spreadStats(points: readonly Vec[]): { bots: number; cells1024: number; medianNearest: number } {
  const cells = new Set(points.map((p) => `${Math.floor(p.x / 1024)},${Math.floor(p.y / 1024)}`));
  const nearest = points.map((p, i) => {
    let best = Infinity;
    points.forEach((q, j) => {
      if (i !== j) best = Math.min(best, Math.hypot(p.x - q.x, p.y - q.y));
    });
    return best;
  }).filter(Number.isFinite).sort((a, b) => a - b);
  return { bots: points.length, cells1024: cells.size, medianNearest: nearest.length ? Math.round(nearest[Math.floor(nearest.length / 2)]!) : 0 };
}

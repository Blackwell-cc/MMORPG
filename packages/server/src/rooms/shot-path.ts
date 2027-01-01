// (G3.14 เจ้าของสั่ง 27 ธ.ค. 2026) ลูกธนูและลูกเวทโดนมอนที่บินผ่านจริง
// - คลิกพื้นว่าง (ยิงลม): ลูกบินตรงไป เจอมอนตัวแรกบนทาง = โดนตัวนั้นแล้วจบ ไม่ต้องคลิกที่ตัวมอน
// - ธนูตีปกติที่ล็อกเป้า: มีมอนตัวอื่นยืนขวางแนวอยู่ข้างหน้า = โดนตัวที่ขวาง
// วัดสองแบบแล้วเอาอันที่โดน: แนวพื้น (จากเท้าผู้ยิง) กับแนวที่ตาเห็น (จากมือ ผ่านกลางตัวมอน)
import { ARCHER_SPEED, SHAFT } from "@upclass/shared/data/archer.ts";
import { AIM_HEIGHT, MAGE_SPEED } from "@upclass/shared/data/mage.ts";
import type { CollisionWorld } from "@upclass/shared/rules/collision.ts";
import type { Point } from "@upclass/shared/rules/geometry.ts";
import { lineOfSight } from "@upclass/shared/rules/skill-area.ts";
import type { MonsterBrain } from "./monsters.ts";

/** ยิงลม: ผ่านใกล้ตัวเท่านี้ (px จากขอบตัว) ก็โดน · ผู้เล่นเล็งเองไม่มีล็อกช่วย จึงเผื่อให้ */
export const AIR_PAD = 10;
/** ธนูล็อกเป้า: ตัวอื่นต้องขวางแนวเกือบกลางตัว (สัดส่วนของรัศมีตัว) จึงรับแทน · แค่ยืนข้าง ๆ ไม่รับ */
export const BLOCK_PART = 0.7;

export interface Segment { a: Point; b: Point }
export interface AirFlight {
  /** แนวพื้น: เท้าผู้ยิง → ปลายทาง */
  ground: Segment;
  /** แนวที่ตาเห็น: มือ → ปลายทางที่ความสูงกลางตัว */
  body: Segment;
  length: number;
  /** หัวลูกอยู่หน้ามือเท่านี้ตอนปล่อย (ความยาวลูกธนู) */
  head: number;
  speed: number;
  releasedAt: number;
  /** สัดส่วนของทางที่ตรวจไปแล้ว 0–1 */
  done: number;
}

const between = (s: Segment, k: number): Point => ({ x: s.a.x + (s.b.x - s.a.x) * k, y: s.a.y + (s.b.y - s.a.y) * k });
export const part = (s: Segment, from: number, to: number): Segment => ({ a: between(s, from), b: between(s, to) });

/** สัดส่วนของเส้นนี้ (0–1) ที่เริ่มแตะวงกลม · undefined = ไม่แตะ */
function enters(s: Segment, c: Point, r: number): number | undefined {
  const dx = s.b.x - s.a.x, dy = s.b.y - s.a.y, ux = s.a.x - c.x, uy = s.a.y - c.y;
  if (ux * ux + uy * uy <= r * r) return 0;
  const a = dx * dx + dy * dy;
  if (a === 0) return undefined;
  const b = ux * dx + uy * dy;
  const root = b * b - a * (ux * ux + uy * uy - r * r);
  if (root < 0) return undefined;
  const k = (-b - Math.sqrt(root)) / a;
  return k >= 0 && k <= 1 ? k : undefined;
}

/** มอนตัวแรกที่ลูกแตะในช่วงนี้ของทาง · ข้ามตัวที่ตาย มีน้ำกั้น (shieldedFrom) หรืออยู่หลังของที่บัง */
export function firstOnPath(
  shooter: Point, ground: Segment, body: Segment, mobs: Iterable<MonsterBrain>, sight: CollisionWorld, radiusOf: (m: MonsterBrain) => number,
): MonsterBrain | undefined {
  let first: MonsterBrain | undefined;
  let best = Infinity;
  for (const m of mobs) {
    if (!m.alive || m.shieldedFrom(shooter)) continue;
    const r = radiusOf(m);
    const centre = { x: m.state.x, y: m.state.y - (AIM_HEIGHT[m.def.codexKey ?? ""] ?? 30) };
    const k = Math.min(enters(ground, m.state, r) ?? Infinity, enters(body, centre, r) ?? Infinity);
    if (k === Infinity || k > best || (k === best && first && m.id > first.id)) continue;
    if (!lineOfSight(sight, shooter, m.state)) continue;
    first = m;
    best = k;
  }
  return first;
}

export function launchAir(shooter: Point, from: Point & { speed?: number }, to: Point, arrow: boolean, now: number): AirFlight {
  const body = { a: { x: from.x, y: from.y }, b: { x: to.x, y: to.y } };
  return {
    ground: { a: { x: shooter.x, y: shooter.y }, b: { x: to.x, y: to.y + 30 } },
    body,
    length: Math.max(1, Math.hypot(body.b.x - body.a.x, body.b.y - body.a.y)),
    head: arrow ? SHAFT : 0,
    speed: arrow ? ARCHER_SPEED : (from.speed ?? MAGE_SPEED),
    releasedAt: now,
    done: 0,
  };
}

/** เลื่อนลูกถึงเวลานี้ · ได้มอนตัวแรกที่โดน · "fly" = ยังบินอยู่ · "gone" = สุดทาง ไม่โดนใคร */
export function flyAir(f: AirFlight, now: number, mobs: Iterable<MonsterBrain>, sight: CollisionWorld): MonsterBrain | "fly" | "gone" {
  const to = Math.min(1, (f.head + f.speed * Math.max(0, now - f.releasedAt) / 1000) / f.length);
  const hit = firstOnPath(f.ground.a, part(f.ground, f.done, to), part(f.body, f.done, to), mobs, sight, (m) => m.def.bodyRadius + AIR_PAD);
  f.done = to;
  return hit ?? (to >= 1 ? "gone" : "fly");
}

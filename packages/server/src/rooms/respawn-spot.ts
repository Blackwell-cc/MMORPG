// (G6.76 แชมป์ ทีม H 23 ธ.ค. 2026) มอนทุ่งใบอ่อนเกิดใหม่ 4 วินาที: ห้ามโผล่ทับผู้เล่น และห้ามบังของที่ดรอปไว้
// ห้องบอกว่าจุดไหนว่าง (spawnClearOf) · สมองมอนลองจุดเกิดตามข้อมูลก่อน ไม่ว่างก็ลองวงรอบจุดนั้น (respawnSpot)
// ทุกจุดที่ลองต้องไม่ชนต้นไม้ หิน น้ำ และเดินเป็นเส้นตรงจากจุดเกิดได้ (จึงอยู่ฝั่งน้ำเดียวกัน) · ไม่มีจุดว่างเลย = รอแล้วลองใหม่
import { isBlocked, type CollisionWorld } from "@upclass/shared/rules/collision.ts";
import type { Point } from "@upclass/shared/rules/geometry.ts";

/** ห่างผู้เล่นอย่างน้อย (ตัวมอน 22 + ตัวผู้เล่น 16 + ช่องว่าง) */
export const RESPAWN_PLAYER_CLEAR = 90;
/** ห่างของบนพื้นอย่างน้อย (ภาพมอนกว้างราว ±40 + ไอคอนของ) */
export const RESPAWN_DROP_CLEAR = 72;
/** (G6.92) ห่างมอนตัวอื่นที่ยังมีชีวิตอย่างน้อย: มอนในกลุ่มห่างกัน 95–130 และเดินเล่นได้ 40 · ตัวที่เกิดใหม่ไม่โผล่ทับเพื่อนในกลุ่ม */
export const RESPAWN_MONSTER_CLEAR = 60;
/** วงที่ลองรอบจุดเกิด (px) ทีละ 8 ทิศ */
export const RESPAWN_RINGS: readonly number[] = [90, 140, 190];
/** ไม่มีจุดว่างเลย: รอเท่านี้แล้วลองใหม่ */
export const RESPAWN_RETRY_MS = 1000;
/** ห่างขอบแมพ (เท่าที่มอนเดินได้ใน monsters.ts) */
const EDGE = 40;

/** (G6.92) มอนตัวอื่นที่ยังมีชีวิต (ตัวที่รอเกิดใหม่ตายอยู่ จึงไม่นับตัวเอง) */
export function* aliveMonsters(brains: Iterable<{ alive: boolean; state: { x: number; y: number } }>): Generator<{ x: number; y: number }> {
  for (const b of brains) if (b.alive) yield b.state;
}

/** จุด p ว่างพอให้มอนเกิด: ไม่มีผู้เล่น (ทุกสถานะที่อยู่ในห้อง) และของบนพื้นอยู่ใกล้ */
export function spawnClearOf(
  p: Point,
  players: Iterable<{ x: number; y: number }>,
  drops: Iterable<{ x: number; y: number }>,
  monsters: Iterable<{ x: number; y: number }> = [],
): boolean {
  for (const q of players) if (Math.hypot(q.x - p.x, q.y - p.y) < RESPAWN_PLAYER_CLEAR) return false;
  for (const d of drops) if (Math.hypot(d.x - p.x, d.y - p.y) < RESPAWN_DROP_CLEAR) return false;
  for (const m of monsters) if (Math.hypot(m.x - p.x, m.y - p.y) < RESPAWN_MONSTER_CLEAR) return false;
  return true;
}

function pathFree(world: CollisionWorld, a: Point, b: Point, r: number): boolean {
  const steps = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 12));
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    if (isBlocked(world, a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, r)) return false;
  }
  return true;
}

/**
 * จุดเกิดของชีวิตใหม่: site ถ้าว่าง · ไม่ว่างลองวง 90 140 190 px ทีละ 8 ทิศ (เริ่มทิศขวา ตามเข็มนาฬิกา) เอาจุดแรกที่ว่าง
 * คืน null = ไม่มีจุดว่าง (ห้องรอ RESPAWN_RETRY_MS แล้วลองใหม่) · ไม่สุ่ม ผลเดิมทุกครั้ง
 */
export function respawnSpot(world: CollisionWorld, site: Point, r: number, clear: (p: Point) => boolean): Point | null {
  if (clear(site)) return { x: site.x, y: site.y };
  for (const ring of RESPAWN_RINGS) {
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4;
      const p = { x: Math.round(site.x + Math.cos(a) * ring), y: Math.round(site.y + Math.sin(a) * ring) };
      if (p.x < EDGE + r || p.y < EDGE + r || p.x > world.width - EDGE - r || p.y > world.height - EDGE - r) continue;
      if (isBlocked(world, p.x, p.y, r) || !pathFree(world, site, p, r) || !clear(p)) continue;
      return p;
    }
  }
  return null;
}

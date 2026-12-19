// (G6.3 แชมป์ 15 ธ.ค. 2026) จุดเกิดมอนทุ่งใบอ่อน 5 ชนิด ชนิดละ 3 ตัว จากจุดของ Codex (data/youngleaf.ts YOUNGLEAF_SITES)
// สไลม์ 9 ตัวยังใช้ layoutSpawns ใน monsters.ts เหมือนเดิม · เซิร์ฟเวอร์วางเองทั้งหมด เครื่องผู้เล่นเปลี่ยนไม่ได้
import { MONSTER_TYPES, type MonsterTypeDef } from "@upclass/shared/data/slime.ts";
import { YOUNGLEAF_SPAWN_MIN_DISTANCE, type YoungleafSite } from "@upclass/shared/data/youngleaf.ts";
import { isBlocked, nearestFree, type CollisionWorld } from "@upclass/shared/rules/collision.ts";
import { clamp, distance, type Point } from "@upclass/shared/rules/geometry.ts";

/** ห่างขอบแมพอย่างน้อยเท่านี้ (เท่าที่มอนเดินได้ใน monsters.ts) */
const EDGE = 40;
/** ลองเลื่อนออกจากจุดเกิดผู้เล่นทีละเท่านี้ ไม่เกิน MAX_TRIES ครั้ง */
const PUSH_STEP = 16;
const MAX_TRIES = 40;

export interface PlannedMonster {
  /** รหัสในห้อง เช่น puffcap-1 (คำหน้าจุดของ typeId + ลำดับในชนิด) */
  id: string;
  def: MonsterTypeDef;
  home: Point;
}

/** คำหน้าจุดของ typeId ใช้ทำรหัสในห้อง (puffcap.sleepy → puffcap) */
export function monsterIdPrefix(typeId: string): string {
  if(typeId.startsWith("hollow."))return typeId;
  return typeId.split(".")[0] || typeId;
}

/**
 * วางมอนตามจุดของ Codex (ระยะจากจุดเกิดผู้เล่น) · จุดที่ใกล้จุดเกิดกว่า minDistance เลื่อนออกตามแนวจากจุดเกิด
 * ทุกจุดผ่าน nearestFree (ไม่ทับต้นไม้ หิน น้ำ) และอยู่ในแมพ · ที่ว่างที่ได้ยังใกล้เกิน ลองเลื่อนออกอีกทีละ 16 พิกเซล
 * ไม่ใช้ตัวสุ่ม ผลเดิมทุกครั้ง
 */
export function planYoungleaf(
  world: CollisionWorld,
  spawn: Point,
  sites: readonly YoungleafSite[],
  minDistance = YOUNGLEAF_SPAWN_MIN_DISTANCE,
): PlannedMonster[] {
  const counts = new Map<string, number>();
  const out: PlannedMonster[] = [];
  for (const site of sites) {
    const def = MONSTER_TYPES[site.typeId];
    if (!def) throw new Error(`ไม่มีชนิดมอน ${site.typeId}`);
    const r = def.bodyRadius;
    const len = Math.hypot(site.dx, site.dy);
    const ux = len > 0 ? site.dx / len : 1;
    const uy = len > 0 ? site.dy / len : 0;
    let reach = Math.max(len, minDistance);
    let home: Point | undefined;
    for (let k = 0; k < MAX_TRIES; k++, reach += PUSH_STEP) {
      const x = clamp(spawn.x + ux * reach, EDGE + r, world.width - EDGE - r);
      const y = clamp(spawn.y + uy * reach, EDGE + r, world.height - EDGE - r);
      const p = nearestFree(world, x, y, r);
      home = p;
      if (distance(p, spawn) >= minDistance && !isBlocked(world, p.x, p.y, r)) break;
    }
    const n = (counts.get(def.typeId) ?? 0) + 1;
    counts.set(def.typeId, n);
    out.push({ id: `${monsterIdPrefix(def.typeId)}-${n}`, def, home: home! });
  }
  return out;
}

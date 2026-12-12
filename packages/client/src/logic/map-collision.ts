// โลกชนของแมพ (ของกีดขวาง) สำหรับฝั่งเกม · ใช้กติกาเดียวกับเซิร์ฟเวอร์จาก @upclass/shared/rules/collision.ts
// แมพที่ยังไม่มีผังได้โลกว่าง (ชนแค่ขอบแมพ) เหมือนเดิม
import { MAP_LAYOUTS, type MapLayout } from "@upclass/shared/data/maps.ts";
import { compileCollision, emptyCollisionWorld, type CollisionWorld } from "@upclass/shared/rules/collision.ts";

const cache = new Map<string, CollisionWorld>();

/** ผังของประกอบของแมพนี้ ถ้ามี */
export function layoutFor(mapId: string): MapLayout | undefined {
  return MAP_LAYOUTS[mapId];
}

/** โลกชนของแมพ คำนวณครั้งเดียวต่อแมพ · ไม่มีผังได้โลกว่างตามขนาดที่ให้ */
export function collisionFor(mapId: string, fallback: { width: number; height: number }): CollisionWorld {
  let world = cache.get(mapId);
  if (!world) {
    const layout = layoutFor(mapId);
    world = layout ? compileCollision(layout) : emptyCollisionWorld(fallback.width, fallback.height);
    cache.set(mapId, world);
  }
  return world;
}

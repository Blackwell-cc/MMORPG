// (G12.17 แชมป์) น้ำในแมพสำหรับ AUTO: เส้นตรงระหว่างสองจุดผ่านลำธารไหม
// ใช้ของในผังที่ชื่อขึ้นต้นด้วย stream- (ชื่อเดียวกับที่เซิร์ฟเวอร์ใช้หาลำธาร) · สะพานไม่ใช่ของชน จึงเดินผ่านได้ไม่นับเป็นน้ำ
import { compileCollision, type CollisionWorld } from "@upclass/shared/rules/collision.ts";
import type { Point } from "@upclass/shared/rules/geometry.ts";
import { lineOfSight } from "@upclass/shared/rules/skill-area.ts";
import { layoutFor } from "./map-collision.ts";

export const isStreamProp = (id: string): boolean => id.startsWith("stream-");

const cache = new Map<string, CollisionWorld | null>();

/** แมพนี้มีลำธาร: คืนตัวตรวจว่าเส้นตรง a→b ผ่านน้ำ · ไม่มีลำธาร (หรือไม่มีผัง) = undefined (AUTO ทำเหมือนเดิมทุกอย่าง) */
export function waterBetween(mapId: string): ((a: Point, b: Point) => boolean) | undefined {
  let world = cache.get(mapId);
  if (world === undefined) {
    const layout = layoutFor(mapId);
    const water = layout?.props.filter((p) => isStreamProp(p.id)) ?? [];
    world = water.length && layout ? compileCollision({ ...layout, props: water }) : null;
    cache.set(mapId, world);
  }
  const w = world;
  return w ? (a, b) => !lineOfSight(w, a, b) : undefined;
}

// (G5.113) เลือกเป้าของเวทและธนูตอนผู้เล่นไม่ได้ชี้เอง: ใกล้สุดที่เส้นยิงโล่งก่อน (เดิมเลือกใกล้สุดแม้มีของบัง เซิร์ฟเวอร์จึงปฏิเสธ)
// เซิร์ฟเวอร์ยังเป็นคนตัดสิน (server/src/rooms/mage.ts canCast) · ที่นี่ใช้โลกบังสายตาแบบเดียวกัน
import { MEADOW_01 } from "@upclass/shared/data/maps.ts";
import { compileCollision, type CollisionWorld } from "@upclass/shared/rules/collision.ts";
import type { Point } from "@upclass/shared/rules/geometry.ts";
import { isStreamProp } from "./auto-water.ts";
import { collisionFor } from "./map-collision.ts";

let meadow: CollisionWorld | undefined;

/** ของที่บังสายตาในแมพนี้ · ทุ่งใบอ่อน: ลำธารไม่บัง (เหมือน sight ใน server/src/rooms/config.ts) แมพอื่นใช้ของกีดขวางทั้งหมด */
export function sightFor(mapId: string, fallback: { width: number; height: number }): CollisionWorld {
  if (mapId !== MEADOW_01.id) return collisionFor(mapId, fallback);
  return (meadow ??= compileCollision({ ...MEADOW_01, props: MEADOW_01.props.filter((p) => !isStreamProp(p.id)) }));
}

/**
 * เป้าจากมอนที่อยู่ในระยะ: ตัวที่ผู้เล่นเลือกไว้ (wanted) ถ้ายิงถึง → ใกล้สุดที่ยิงถึง · ทุกตัวมีของบัง = ไม่มี target
 * nearest = ใกล้สุดไม่ว่าบังหรือไม่ (มีแต่ไม่มี target = บอกผู้เล่นให้ขยับ)
 */
export function clearTarget<T extends Point & { id: string }>(me: Point, inReach: readonly T[], clear: (t: T) => boolean, wanted?: string): { target?: T; nearest?: T } {
  const far = (t: T) => Math.hypot(t.x - me.x, t.y - me.y);
  const near = [...inReach].sort((a, b) => far(a) - far(b));
  const chosen = wanted === undefined ? undefined : near.find((t) => t.id === wanted);
  const target = chosen && clear(chosen) ? chosen : near.find((t) => t !== chosen && clear(t));
  return { ...(target ? { target } : {}), ...(near[0] ? { nearest: near[0] } : {}) };
}

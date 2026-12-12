// ค่าตั้งของห้องเมือง ทดสอบเปลี่ยนได้ก่อนสร้างห้อง · เจ้าของไฟล์: ลูกทีม ข (เพิ่ม 12 ธันวาคม 2026)
// เครื่องผู้เล่นเปลี่ยนค่าเหล่านี้ไม่ได้

import { RECONNECT_WINDOW_SECONDS } from "@upclass/shared";
import { MAP_LAYOUTS, type MapLayout } from "@upclass/shared/data/maps.ts";
import { TOWN_MAP_ID, townFallbackLayout } from "@upclass/shared/data/world.ts";
import { compileCollision, type CollisionWorld } from "@upclass/shared/rules/collision.ts";
import type { ManualClock } from "../rooms/config.ts";

export interface TownRoomConfig {
  random: () => number;
  /** ใส่เมื่อทดสอบ: ห้องไม่เดินเวลาเอง ทดสอบเรียก room.advance(ms) แทน */
  manualClock?: ManualClock;
  /** ผังเมือง: MAP_LAYOUTS["town-01"] (TOWN_01 ของหัวหน้า ขอบชนจริง) ถ้าไม่มีใช้เมืองไม่มีของกีดขวาง 1920×1080 */
  layout: MapLayout;
  /** ขอบชนของผัง (คำนวณจาก layout ให้เองถ้าไม่ใส่) */
  collision: CollisionWorld;
  /** สุ่มจุดเกิดห่างจากจุดเกิดของผังไม่เกินนี้ */
  playerSpawnJitter: number;
  reconnectWindowSeconds: number;
}

export interface TownRoomOverrides extends Partial<TownRoomConfig> {
  /** ขนาดเมืองสำรอง ใช้เมื่อยังไม่มีผังจริงใน MAP_LAYOUTS และไม่ได้ใส่ layout เอง */
  size?: { width: number; height: number };
}

let defaultCache: { layout: MapLayout; collision: CollisionWorld } | undefined;

function townLayout(size?: { width: number; height: number }): MapLayout {
  if (Object.hasOwn(MAP_LAYOUTS, TOWN_MAP_ID)) return MAP_LAYOUTS[TOWN_MAP_ID]!;
  return townFallbackLayout(size);
}

let overrides: TownRoomOverrides = {};

/** ทดสอบเท่านั้น: ห้องเมืองที่สร้างหลังจากนี้ใช้ค่าตั้งนี้ */
export function configureTownRoom(next: TownRoomOverrides): void {
  overrides = { ...next };
}

export function resetTownRoomConfig(): void {
  overrides = {};
}

export function currentTownRoomConfig(): TownRoomConfig {
  const { size, layout: givenLayout, collision: givenCollision, ...rest } = overrides;
  let layout: MapLayout;
  let collision: CollisionWorld;
  if (givenLayout || size) {
    layout = givenLayout ?? townLayout(size);
    collision = givenCollision ?? compileCollision(layout);
  } else {
    defaultCache ??= (() => {
      const l = townLayout();
      return { layout: l, collision: compileCollision(l) };
    })();
    layout = defaultCache.layout;
    collision = givenCollision ?? defaultCache.collision;
  }
  return {
    random: Math.random,
    playerSpawnJitter: 48,
    reconnectWindowSeconds: RECONNECT_WINDOW_SECONDS,
    ...rest,
    layout,
    collision,
  };
}

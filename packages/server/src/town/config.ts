// ค่าตั้งของห้องเมือง ทดสอบเปลี่ยนได้ก่อนสร้างห้อง · เจ้าของไฟล์: ลูกทีม ข (เพิ่ม 12 ธันวาคม 2026)
// เครื่องผู้เล่นเปลี่ยนค่าเหล่านี้ไม่ได้

import { RECONNECT_WINDOW_SECONDS } from "@upclass/shared";
import type { MapLayout } from "@upclass/shared/data/maps.ts";
import { TOWN_MAP_ID, townFallbackLayout } from "@upclass/shared/data/world.ts";
import { compileCollision, type CollisionWorld } from "@upclass/shared/rules/collision.ts";
import type { ManualClock } from "../rooms/config.ts";
import { linkLayoutFor } from "../world/layouts.ts";
import { messageLimitFromEnv, type MessageLimit } from "../rooms/message-limit.ts";

export interface TownRoomConfig {
  random: () => number;
  /** ใส่เมื่อทดสอบ: ห้องไม่เดินเวลาเอง ทดสอบเรียก room.advance(ms) แทน */
  manualClock?: ManualClock;
  /** ผังเมือง: linkLayoutFor("town-01") = TOWN_01 ของหัวหน้า (ขอบชนจริง) หรือผังทดสอบ · ไม่มีผังใช้เมืองไม่มีของกีดขวาง 1920×1080 */
  layout: MapLayout;
  /** ขอบชนของผัง (คำนวณจาก layout ให้เองถ้าไม่ใส่) */
  collision: CollisionWorld;
  /** สุ่มจุดเกิดห่างจากจุดเกิดของผังไม่เกินนี้ */
  playerSpawnJitter: number;
  reconnectWindowSeconds: number;
  /** (G18.74) ข้อความต่อผู้เล่น (rooms/message-limit.ts) · ค่าเริ่มจาก UPCLASS_MESSAGE_LIMIT หรือ 200 ต่อวินาที ถัง 1000 */
  messageLimit: MessageLimit;
  /** (G9.98) ห้องทดสอบเท่านั้น: หยุดผู้เล่นที่ยังเดินเข้าวงประตูห่างวงเท่านี้ (world/gate-short.ts) · ไม่ใส่ = ไม่มีผล */
  gateShortPx?: number;
}

export interface TownRoomOverrides extends Partial<TownRoomConfig> {
  /** ทดสอบ: ใช้เมืองไม่มีของกีดขวางขนาดนี้แทนผังจริง (ไม่มีผลถ้าใส่ layout เอง) */
  size?: { width: number; height: number };
}

let defaultCache: { layout: MapLayout; collision: CollisionWorld } | undefined;

function townLayout(size?: { width: number; height: number }): MapLayout {
  return size ? townFallbackLayout(size) : (linkLayoutFor(TOWN_MAP_ID) ?? townFallbackLayout());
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
    // แปลงขอบชนครั้งเดียวต่อผัง (ผังทดสอบจาก configureLinkLayouts ได้ขอบชนของมันเอง)
    const l = townLayout();
    if (defaultCache?.layout !== l) defaultCache = { layout: l, collision: compileCollision(l) };
    layout = defaultCache.layout;
    collision = givenCollision ?? defaultCache.collision;
  }
  return {
    random: Math.random,
    playerSpawnJitter: 48,
    reconnectWindowSeconds: RECONNECT_WINDOW_SECONDS,
    messageLimit: messageLimitFromEnv(),
    ...rest,
    layout,
    collision,
  };
}

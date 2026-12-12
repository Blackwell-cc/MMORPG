// ผังที่ระบบย้ายแมพใช้ (จุดเชื่อม จุดมาถึง) · เจ้าของไฟล์: ลูกทีม ข (เพิ่ม 12 ธันวาคม 2026)
// ปกติคือผังจริงใน MAP_LAYOUTS (ผ่าน layoutForMap) · ทดสอบแทนผังได้ เช่นผังที่จุดเชื่อมมีปลายทาง
// ทั้งที่ผังจริงยังเป็น to: null โดยไม่ต้องแตะ maps.ts / town-01.ts ของหัวหน้า

import type { MapLayout } from "@upclass/shared/data/maps.ts";
import { layoutForMap } from "@upclass/shared/data/world.ts";

let overrides: Readonly<Record<string, MapLayout>> = {};

/** ทดสอบเท่านั้น: ห้องและตั๋วที่สร้างหลังจากนี้ใช้ผังเหล่านี้แทนผังจริง (แมพที่ไม่ได้ใส่ใช้ผังจริง) */
export function configureLinkLayouts(next: Readonly<Record<string, MapLayout>>): void {
  overrides = { ...next };
}

export function resetLinkLayouts(): void {
  overrides = {};
}

/** ผังของแมพสำหรับระบบย้ายแมพ: ผังทดสอบก่อน ไม่มีใช้ผังจริง ไม่รู้จักแมพ = undefined */
export function linkLayoutFor(mapId: string): MapLayout | undefined {
  return Object.hasOwn(overrides, mapId) ? overrides[mapId] : layoutForMap(mapId);
}

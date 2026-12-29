// (G9.113) ช่วงเลเวลมอนของแมพ ใช้ทั้งป้ายประตูเมือง แผนที่โลก และการเลือกทาง (G9.114)
// ตรงกับมอนที่เซิร์ฟเวอร์วางจริงทุกแมพ: test/map-levels.test.ts เทียบกับจุดเกิด
import { MEADOW_LEVEL_PROFILES } from "@upclass/shared/data/meadow-levels.ts";
import { suggested } from "../art/world/paint-meadow.ts";
import type { Range } from "../art/world/paint-village.ts";

const meadow = Object.values(MEADOW_LEVEL_PROFILES).flatMap((rows) => rows.map((r) => r.level));

/** ไม่มีมอน (เมือง) หรือยังไม่รู้ = undefined */
export const mapLevels = (mapId: string): Range | undefined =>
  mapId === "meadow-01" ? [Math.min(...meadow), Math.max(...meadow)] : suggested[mapId];

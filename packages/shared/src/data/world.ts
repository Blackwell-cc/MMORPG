// แมพไหนอยู่ห้องไหน และตั๋วย้ายแมพ · เจ้าของไฟล์: ลูกทีม ข (เพิ่ม 12 ธันวาคม 2026 งานหมู่บ้าน v68)
// 1 แมพ = 1 ห้อง Colyseus ผู้เล่นเดินเข้าวงจุดเชื่อม (MapLink ใน maps.ts) แล้วเซิร์ฟเวอร์ออกตั๋วให้ย้ายห้อง
// ผังเมืองจริงคือ TOWN_01 ของหัวหน้า (MAP_LAYOUTS["town-01"] · 1920×1080 แบบ 1:1 กับภาพอ้างอิง v68)

import { FIRST_MAP, ROOM_FIELD } from "../constants.ts";
import { HOLLOWWOOD_OPEN } from "./meadow-gates.ts";
import { DAWNSTEAM_OPEN, CLOUDWING_OPEN, JADECRAG_OPEN, WHITE_CROWN_OPEN, WINTERSTORM_OPEN, SHADOW_OPEN, EMBER_OPEN, FROST_OPEN, SPIRIT_OPEN, IRON_OPEN, THUNDER_OPEN, MOON_OPEN, WIND_OPEN, POLLEN_OPEN, WILDWOOD_OPEN, SUN_OPEN, PLUM_OPEN, PINES_OPEN, CRYSTAL_OPEN, AMBER_OPEN, MILL_OPEN, CAMP_OPEN, WEST_OPEN } from "./west-access.ts";
import { DAWNSTEAM_GORGE, CLOUDWING_RIDGE, JADECRAG_VALLEY, WHITE_CROWN_GLACIER, WINTERSTORM_PASS, SHADOWVEIL_PAVILION, EMBERCLIFF_FLATS, FROSTGLASS_BASIN, SPIRIT_WRECK, IRONWHORL_QUARRY, THUNDER_PLATEAU, MOON_MIRROR, WIND_RISE, POLLEN, WILDWOOD, SUN_RUINS, PLUM_RIDGE, BELL_PINES, CRYSTAL_CAVERN, AMBER_ROOT, WINDMILL_BLUFF, CARAVAN_CAMP, FOREST_STAIRS, WATCHTOWER, HOLLOWWOOD_01, MAP_LAYOUTS, TOWN_01, type MapLayout } from "./maps.ts";

/** เมืองแรก: ลานกิลด์ ฉากทดสอบ 1 จอ */
export const TOWN_MAP_ID = TOWN_01.id;
export const ROOM_STAIRS = "forest-stairs";
export const ROOM_MILL = "windmill-bluff";
export const ROOM_FROST = "frostglass-basin";
export const ROOM_EMBER = "embercliff-flats";
export const ROOM_DAWNSTEAM = "dawnsteam-gorge";
export const ROOM_CLOUDWING = "cloudwing-ridge";
export const ROOM_JADECRAG = "jadecrag-valley";
export const ROOM_WHITE_CROWN = "whitecrown-glacier";
export const ROOM_WINTERSTORM = "winterstorm-pass";
export const ROOM_SHADOW = "shadowveil-pavilion";
export const ROOM_SPIRIT = "spirit-wreck";
export const ROOM_IRON = "ironwhorl-quarry";
export const ROOM_THUNDER = "thunder-plateau";
export const ROOM_MOON = "moon-mirror";
export const ROOM_WIND = "wind-rise";
export const ROOM_POLLEN = "pollen-bells";
export const ROOM_WILDWOOD = "wildwood";
export const ROOM_SUN = "sun-ruins";
export const ROOM_PLUM = "plum-ridge";
export const ROOM_PINES = "bell-pines";
export const ROOM_CRYSTAL = "crystal-cavern";
export const ROOM_AMBER = "amber-root";
export const ROOM_CAMP = "caravan-camp";
export const ROOM_WATCHTOWER = "watchtower";
export const ROOM_HOLLOWWOOD = "hollowwood";
/** ชื่อห้องของเมือง (ใช้กับ client.joinOrCreate) */
export const ROOM_TOWN = "town";

/** แมพ → ชื่อห้อง แมพที่ไม่อยู่ในตารางนี้ย้ายไปไม่ได้ (จุดเชื่อมจะถูกข้าม) */
export const MAP_ROOMS: Readonly<Record<string, string>> = {
  [FIRST_MAP.id]: ROOM_FIELD,
  [TOWN_MAP_ID]: ROOM_TOWN,
  ...(MILL_OPEN ? { [WINDMILL_BLUFF.id]: ROOM_MILL } : {}),
  ...(FROST_OPEN ? { [FROSTGLASS_BASIN.id]: ROOM_FROST } : {}),
  ...(EMBER_OPEN ? { [EMBERCLIFF_FLATS.id]: ROOM_EMBER } : {}),
  ...(SHADOW_OPEN ? { [SHADOWVEIL_PAVILION.id]: ROOM_SHADOW } : {}),
  ...(WINTERSTORM_OPEN ? { [WINTERSTORM_PASS.id]: ROOM_WINTERSTORM } : {}),
  ...(DAWNSTEAM_OPEN ? { [DAWNSTEAM_GORGE.id]: ROOM_DAWNSTEAM } : {}),
  ...(CLOUDWING_OPEN ? { [CLOUDWING_RIDGE.id]: ROOM_CLOUDWING } : {}),
  ...(JADECRAG_OPEN ? { [JADECRAG_VALLEY.id]: ROOM_JADECRAG } : {}),
  ...(WHITE_CROWN_OPEN ? { [WHITE_CROWN_GLACIER.id]: ROOM_WHITE_CROWN } : {}),
  ...(SPIRIT_OPEN ? { [SPIRIT_WRECK.id]: ROOM_SPIRIT } : {}),
  ...(IRON_OPEN ? { [IRONWHORL_QUARRY.id]: ROOM_IRON } : {}),
  ...(THUNDER_OPEN ? { [THUNDER_PLATEAU.id]: ROOM_THUNDER } : {}),
  ...(MOON_OPEN ? { [MOON_MIRROR.id]: ROOM_MOON } : {}),
  ...(WIND_OPEN ? { [WIND_RISE.id]: ROOM_WIND } : {}),
  ...(POLLEN_OPEN ? { [POLLEN.id]: ROOM_POLLEN } : {}),
  ...(WILDWOOD_OPEN ? { [WILDWOOD.id]: ROOM_WILDWOOD } : {}),
  ...(SUN_OPEN ? { [SUN_RUINS.id]: ROOM_SUN } : {}),
  ...(PLUM_OPEN ? { [PLUM_RIDGE.id]: ROOM_PLUM } : {}),
  ...(PINES_OPEN ? { [BELL_PINES.id]: ROOM_PINES } : {}),
  ...(CRYSTAL_OPEN ? { [CRYSTAL_CAVERN.id]: ROOM_CRYSTAL } : {}),
  ...(AMBER_OPEN ? { [AMBER_ROOT.id]: ROOM_AMBER } : {}),
  ...(CAMP_OPEN ? { [CARAVAN_CAMP.id]: ROOM_CAMP } : {}),
  ...(WEST_OPEN ? { [FOREST_STAIRS.id]: ROOM_STAIRS, [WATCHTOWER.id]: ROOM_WATCHTOWER } : {}),
  ...(HOLLOWWOOD_OPEN ? { [HOLLOWWOOD_01.id]: ROOM_HOLLOWWOOD } : {}),
};

export function roomForMap(mapId: string): string | undefined {
  return Object.hasOwn(MAP_ROOMS, mapId) ? MAP_ROOMS[mapId] : undefined;
}

/** ตั๋วย้ายแมพใช้ได้ภายในเวลานี้หลังออก และใช้ได้ครั้งเดียว */
export const TRANSFER_TICKET_MS = 30_000;

/** ขนาดเมืองเริ่มต้น = ขนาดเมืองจริง TOWN_01 (v69: 7680×4320 พิกเซลโลก) */
export const TOWN_FALLBACK_SIZE = { width: TOWN_01.width, height: TOWN_01.height } as const;

/**
 * เมืองแบบไม่มีของกีดขวาง ขนาดตั้งได้ (ทดสอบ หรือใช้เมื่อ MAP_LAYOUTS ไม่มี "town-01")
 * จุดเกิดและจุดเชื่อมย่อขยายตามสัดส่วนจาก TOWN_01 ไม่มีตัวเลขซ้ำในไฟล์นี้
 */
export function townFallbackLayout(size: { width: number; height: number } = TOWN_FALLBACK_SIZE): MapLayout {
  const sx = size.width / TOWN_01.width;
  const sy = size.height / TOWN_01.height;
  const at = (p: { x: number; y: number }) => ({ x: Math.round(p.x * sx), y: Math.round(p.y * sy) });
  return {
    id: TOWN_MAP_ID,
    width: size.width,
    height: size.height,
    spawn: { ...at(TOWN_01.spawn), clearRadius: TOWN_01.spawn.clearRadius },
    paintedInGround: true,
    props: [],
    links: (TOWN_01.links ?? []).map((l) => ({ ...l, ...at(l), arrive: at(l.arrive) })),
  };
}

/** ผังของแมพ: ผังจริงใน MAP_LAYOUTS ก่อน ถ้าเป็นเมืองที่ยังไม่มีผังใช้เมืองไม่มีของกีดขวาง */
export function layoutForMap(mapId: string): MapLayout | undefined {
  if (Object.hasOwn(MAP_LAYOUTS, mapId)) return MAP_LAYOUTS[mapId];
  return mapId === TOWN_MAP_ID ? townFallbackLayout() : undefined;
}

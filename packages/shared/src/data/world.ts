// แมพไหนอยู่ห้องไหน และตั๋วย้ายแมพ · เจ้าของไฟล์: ลูกทีม ข (เพิ่ม 12 ธันวาคม 2026 งานหมู่บ้าน v68)
// 1 แมพ = 1 ห้อง Colyseus ผู้เล่นเดินเข้าวงจุดเชื่อม (MapLink ใน maps.ts) แล้วเซิร์ฟเวอร์ออกตั๋วให้ย้ายห้อง
// ผังเมืองจริงหัวหน้าจะใส่ใน MAP_LAYOUTS["town-01"] ทีหลัง ระหว่างนี้ใช้ผังสำรองข้างล่าง (โลกว่าง ไม่มีของกีดขวาง)

import { FIRST_MAP, ROOM_FIELD } from "../constants.ts";
import { MAP_LAYOUTS, type MapLayout } from "./maps.ts";

/** เมืองแรก: ลานกิลด์ ฉากทดสอบ 1 จอ */
export const TOWN_MAP_ID = "town-01";
/** ชื่อห้องของเมือง (ใช้กับ client.joinOrCreate) */
export const ROOM_TOWN = "town";

/** แมพ → ชื่อห้อง แมพที่ไม่อยู่ในตารางนี้ย้ายไปไม่ได้ (จุดเชื่อมจะถูกข้าม) */
export const MAP_ROOMS: Readonly<Record<string, string>> = {
  [FIRST_MAP.id]: ROOM_FIELD,
  [TOWN_MAP_ID]: ROOM_TOWN,
};

export function roomForMap(mapId: string): string | undefined {
  return Object.hasOwn(MAP_ROOMS, mapId) ? MAP_ROOMS[mapId] : undefined;
}

/** ตั๋วย้ายแมพใช้ได้ภายในเวลานี้หลังออก และใช้ได้ครั้งเดียว */
export const TRANSFER_TICKET_MS = 30_000;

/**
 * ขนาดโลกของเมืองสำรอง · ค่าทดลอง: จอ 1920×1080 คูณสเกลตัว Warrior 1.152
 * (ตำแหน่งในภาพอ้างอิง v68 จึงแปลงเป็นพิกัดโลกได้ด้วยการคูณ 1.152)
 */
export const TOWN_FALLBACK_SIZE = { width: 2212, height: 1244 } as const;

/**
 * ผังเมืองสำรอง ใช้เมื่อ MAP_LAYOUTS ยังไม่มี "town-01" · ทุกตำแหน่งเป็นค่าชั่วคราว
 * จุดเชื่อม "town-gate" (ประตูบนกลางจอ ระหว่างยามสองคน) พากลับทุ่ง เพื่อให้เมืองไม่เป็นทางตัน
 * ขนาดอื่นได้ ตำแหน่งย่อขยายตามสัดส่วน
 */
export function townFallbackLayout(size: { width: number; height: number } = TOWN_FALLBACK_SIZE): MapLayout {
  const sx = size.width / TOWN_FALLBACK_SIZE.width;
  const sy = size.height / TOWN_FALLBACK_SIZE.height;
  const at = (x: number, y: number) => ({ x: Math.round(x * sx), y: Math.round(y * sy) });
  return {
    id: TOWN_MAP_ID,
    width: size.width,
    height: size.height,
    // ตำแหน่งตัวผู้เล่นในภาพอ้างอิง v68 (950, 579) × 1.152
    spawn: { ...at(1094, 667), clearRadius: 0 },
    paintedInGround: true,
    props: [],
    links: [
      {
        id: "town-gate",
        label: "ประตูเมือง → ทุ่งใบอ่อน",
        ...at(1106, 330),
        radius: 56,
        arrive: at(1106, 470),
        to: FIRST_MAP.id,
      },
    ],
  };
}

/** ผังของแมพ: ผังจริงใน MAP_LAYOUTS ก่อน ถ้าเป็นเมืองที่ยังไม่มีผังใช้ผังสำรอง */
export function layoutForMap(mapId: string): MapLayout | undefined {
  if (Object.hasOwn(MAP_LAYOUTS, mapId)) return MAP_LAYOUTS[mapId];
  return mapId === TOWN_MAP_ID ? townFallbackLayout() : undefined;
}

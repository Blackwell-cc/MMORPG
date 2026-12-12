// NPC ในเมือง · เจ้าของไฟล์: ลูกทีม ข (เพิ่ม 12 ธันวาคม 2026 งานหมู่บ้าน v68)
// role: "talk" = คุยได้ (ป้ายฟองคำพูดสีเขียว) · "board" = เปิดกระดาน (ป้ายเพชรสีทอง)
//       "ambient" = ตัวประกอบ ไม่มีป้าย คลิกไม่ได้ เซิร์ฟเวอร์ตอบ "not-interactive"
// ตำแหน่ง (x, y) คือจุดเท้าในพิกัดโลก · ค่าชั่วคราว: ตำแหน่งในภาพอ้างอิง v68 × 1.152
// หัวหน้าจะแทนด้วยพิกัดจริงเมื่อได้ผังเมือง

import { TOWN_MAP_ID } from "./world.ts";

export type NpcRole = "talk" | "board" | "ambient";

export interface NpcDef {
  id: string;
  name: string;
  mapId: string;
  x: number;
  y: number;
  role: NpcRole;
  /** ข้อความที่แสดงเมื่อคุยหรือเปิดกระดาน (ambient ไม่มี) */
  lines: readonly string[];
}

/** ระยะคุยสูงสุดจากตัวผู้เล่นถึงจุดเท้า NPC (พิกเซลโลก) · ค่าทดลอง */
export const TALK_RANGE = 140;

export const NPCS: readonly NpcDef[] = [
  {
    id: "guild-clerk",
    name: "เจ้าหน้าที่กิลด์",
    mapId: TOWN_MAP_ID,
    x: 1354,
    y: 605,
    role: "talk",
    lines: ["ยินดีต้อนรับสู่กิลด์นักผจญภัย", "ลงชื่อเรียบร้อยแล้ว ไปดูงานที่กระดานภารกิจได้เลย"],
  },
  {
    id: "quest-board",
    name: "กระดานภารกิจ",
    mapId: TOWN_MAP_ID,
    x: 566,
    y: 330,
    role: "board",
    lines: ["กระดานภารกิจ"],
  },
  { id: "gate-guard-west", name: "ยามประตู", mapId: TOWN_MAP_ID, x: 894, y: 386, role: "ambient", lines: [] },
  { id: "gate-guard-east", name: "ยามประตู", mapId: TOWN_MAP_ID, x: 1317, y: 386, role: "ambient", lines: [] },
];

export const NPC_BY_ID: ReadonlyMap<string, NpcDef> = new Map(NPCS.map((n) => [n.id, n]));

export function npcsOnMap(mapId: string): NpcDef[] {
  return NPCS.filter((n) => n.mapId === mapId);
}

// NPC ในเมือง · เจ้าของไฟล์: ลูกทีม ข (เพิ่ม 12 ธันวาคม 2026 งานหมู่บ้าน v68)
// role: "talk" = คุยได้ (ป้ายฟองคำพูดสีเขียว) · "board" = เปิดกระดาน (ป้ายเพชรสีทอง)
//       "ambient" = ตัวประกอบ ไม่มีป้าย คลิกไม่ได้ เซิร์ฟเวอร์ตอบ "not-interactive"
// ตำแหน่ง (x, y) คือจุดเท้าในพิกัดโลก อ่านจาก TOWN_01_SPOTS ในผังเมืองของหัวหน้า (ไม่พิมพ์ตัวเลขซ้ำ)
// กระดานใช้โคนกระดาน (ระยะคุยวัดจากตรงนี้) ป้ายชื่อที่ลอยสูงกว่าเป็นงานฝั่งภาพ
// เมืองเต็ม v69 (13 ธ.ค.): ยามหน้ากิลด์ 2 คน + ยามประตูเมือง 2 คน เป็นตัวประกอบ · คนในเมืองอีก ~40 ตัวเป็นภาพอย่างเดียว ไม่เป็น NPC ของเซิร์ฟเวอร์
// รหัส gate-guard-west/east เดิม (ยืนหน้ากิลด์ตั้งแต่ v68) คงไว้ ฝั่งผู้เล่นและ e2e อ้างอยู่ · ยามประตูเมืองใช้รหัสใหม่ town-gate-guard-*

import { TOWN_01_SPOTS } from "./maps.ts";
import { TOWN_MAP_ID } from "./world.ts";

const spot = (p: { x: number; y: number }) => ({ x: p.x, y: p.y });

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
    ...spot(TOWN_01_SPOTS.clerk),
    role: "talk",
    lines: ["ยินดีต้อนรับสู่กิลด์นักผจญภัย", "ลงชื่อเรียบร้อยแล้ว ไปดูงานที่กระดานภารกิจได้เลย"],
  },
  {
    id: "quest-board",
    name: "กระดานภารกิจ",
    mapId: TOWN_MAP_ID,
    ...spot(TOWN_01_SPOTS.board),
    role: "board",
    lines: ["กระดานภารกิจ"],
  },
  { id: "gate-guard-west", name: "ยามหน้ากิลด์", mapId: TOWN_MAP_ID, ...spot(TOWN_01_SPOTS.guardWest), role: "ambient", lines: [] },
  { id: "gate-guard-east", name: "ยามหน้ากิลด์", mapId: TOWN_MAP_ID, ...spot(TOWN_01_SPOTS.guardEast), role: "ambient", lines: [] },
  { id: "town-gate-guard-west", name: "ยามประตูเมือง", mapId: TOWN_MAP_ID, ...spot(TOWN_01_SPOTS.gateGuardWest), role: "ambient", lines: [] },
  { id: "town-gate-guard-east", name: "ยามประตูเมือง", mapId: TOWN_MAP_ID, ...spot(TOWN_01_SPOTS.gateGuardEast), role: "ambient", lines: [] },
];

export const NPC_BY_ID: ReadonlyMap<string, NpcDef> = new Map(NPCS.map((n) => [n.id, n]));

export function npcsOnMap(mapId: string): NpcDef[] {
  return NPCS.filter((n) => n.mapId === mapId);
}

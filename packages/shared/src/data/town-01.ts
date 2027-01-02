// หมู่บ้านนักผจญภัย (town-01) · ผังเต็มพื้นที่ v69 · เจ้าของไฟล์: หัวหน้า (13 ธันวาคม 2026)
//
// ผัง ขอบชน และตำแหน่งคนประกอบฉากคัดตรงตัวจาก Codex art/final/village-v69/ ด้วย tools/sync-village-v69.mjs
// (ไฟล์ town-v69.generated.ts · รหัสภาพ village-01 แปลงเป็นรหัสระบบ town-01 ตอนนำเข้า)
// โลก 7680 × 4320 (4 × 4 จอ Full HD) กล้องและสเกลตัวละครเท่าทุ่งใบอ่อน v64 · ภาพของประกอบแยกชิ้น (paintedInGround: false)
// ชื่อของประกอบบางชื่อซ้ำกับทุ่ง (oak, tent, well ...) แต่ขนาดและขอบชนต่างกัน จึงใช้ defs ของเมืองเอง (MapLayout.defs)
//
// แทนผังลานกิลด์ทดสอบ 1 จอ (1920 × 1080 ภาพ square.png จาก v68 @ bf304f1) ทั้งหมด รวมทางออกใต้เดิม (955,1062)
// ทางไปทุ่งใช้ประตูตะวันออกเฉียงเหนือ meadow-gate ตาม coord/claude-start-v69.md (c07fa34)

import { WORLD_MARKET_ANCHOR, WORLD_MARKET_CENTER, WORLD_MARKET_FOOTPRINT, WORLD_MARKET_HEIGHT, WORLD_MARKET_PROP } from "./world-market-site.ts";
import { withVillageGates } from "./town-gates.ts";
import type { MapLayout, PropDef } from "./maps.ts";
import {
  TOWN_V69_DEFS,
  TOWN_V69_LANDMARKS,
  TOWN_V69_MAP,
  TOWN_V69_PLACEMENTS,
  TOWN_V69_SOURCE,
} from "./town-v69.generated.ts";

export const TOWN_01_SOURCE = {
  branch: "codex/village-full-v69",
  commit: TOWN_V69_SOURCE,
  art: "art/final/village-v69/",
} as const;

/**
 * จุดเท้าของ NPC ในพิกัดโลก (ตรงกับ actors ใน manifest v69)
 * ป้ายลอยวาดเหนือจุดนี้ ส่วนการตรวจระยะคุยใช้จุดนี้ (ไม่ใช่ตำแหน่งป้าย)
 */
export const TOWN_01_SPOTS = {
  /** เจ้าหน้าที่กิลด์ หน้าอาคารกิลด์ฝั่งตะวันออก */
  clerk: { x: 4055, y: 1206 },
  /** โคนกระดานภารกิจ หน้ากิลด์ฝั่งตะวันตก */
  board: { x: 3345, y: 1070 },
  /** ยามหน้ากิลด์ */
  guardWest: { x: 3610, y: 1021 },
  guardEast: { x: 4070, y: 1021 },
  /** ยามประตูเมืองตะวันออกเฉียงเหนือ (ทางไปทุ่งใบอ่อน) */
  gateGuardWest: { x: 5915, y: 714 },
  gateGuardEast: { x: 6205, y: 714 },
} as const;

/** ขอบชนของเมือง (แยกจากทุ่ง ห้ามรวมเป็นตารางเดียวโดยไม่เติมคำนำหน้า) */
const BASE_DEFS: Readonly<Record<string, PropDef>> = {
  ...TOWN_V69_DEFS,
  [WORLD_MARKET_PROP]: {id:WORLD_MARKET_PROP,label:"ศาลาตลาดโลก",height:WORLD_MARKET_HEIGHT,colliders:[{shape:"rect",dx:0,dy:WORLD_MARKET_CENTER.y-WORLD_MARKET_ANCHOR.y,...WORLD_MARKET_FOOTPRINT}]},
};

export const TOWN_01: MapLayout = withVillageGates({
  ...TOWN_V69_MAP,
  // หน้ากิลด์ (3840,1260) เว้นรัศมี 180 ตามชุด v69
  spawn: { ...TOWN_V69_MAP.spawn },
  paintedInGround: false,
  props: [...TOWN_V69_PLACEMENTS,{id:WORLD_MARKET_PROP,...WORLD_MARKET_ANCHOR}],
  defs: BASE_DEFS,
  landmarks: TOWN_V69_LANDMARKS.map(l=>l.id==="square"?{...l,name:"ตลาดโลก · ลานรวมพล"}:l),
  links: [
    // ช่องประตูตะวันออกเฉียงเหนือ (ภาพ gate.png ระหว่างเสาสองฝั่ง) · มาจากทุ่งแล้วยืนที่ (6060,785) ใต้ประตู
    { id: "meadow-gate", label: "ทางไปทุ่งใบอ่อน", x: 6060, y: 550, radius: 56, arrive: { x: 6060, y: 785 }, to: "meadow-01" },
  ],
});

export const TOWN_01_DEFS = TOWN_01.defs!;

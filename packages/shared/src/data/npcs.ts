// NPC ในเมือง · เจ้าของไฟล์: ลูกทีม ข (เพิ่ม 12 ธันวาคม 2026 งานหมู่บ้าน v68)
// role: "talk" = คุยได้ (ป้ายฟองคำพูดสีเขียว) · "board" = เปิดกระดาน (ป้ายเพชรสีทอง)
//       "ambient" = ตัวประกอบ ไม่มีป้าย คลิกไม่ได้ เซิร์ฟเวอร์ตอบ "not-interactive"
// ตำแหน่ง (x, y) คือจุดเท้าในพิกัดโลก อ่านจาก TOWN_01_SPOTS ในผังเมืองของหัวหน้า (ไม่พิมพ์ตัวเลขซ้ำ)
// กระดานใช้โคนกระดาน (ระยะคุยวัดจากตรงนี้) ป้ายชื่อที่ลอยสูงกว่าเป็นงานฝั่งภาพ
// เมืองเต็ม v69 (13 ธ.ค.): ยามหน้ากิลด์ 2 คน + ยามประตูเมือง 2 คน เป็นตัวประกอบ · คนในเมืองอีก ~40 ตัวเป็นภาพอย่างเดียว ไม่เป็น NPC ของเซิร์ฟเวอร์
// รหัส gate-guard-west/east เดิม (ยืนหน้ากิลด์ตั้งแต่ v68) คงไว้ ฝั่งผู้เล่นและ e2e อ้างอยู่ · ยามประตูเมืองใช้รหัสใหม่ town-gate-guard-*
// รอบ 8 (13 ธ.ค.): shop: true = ร้านรับซื้อ คุยแล้วเซิร์ฟเวอร์ตอบ kind "shop" (ราคาใน data/shop.ts) · role ยังเป็น "talk"
//   (ฝั่งผู้เล่นตอนนี้รู้จักแค่ talk/board/ambient จึงกด E และคลิกร้านได้ทันทีโดยไม่ต้องแก้) · ร้านยืนทับพ่อค้าในฉาก v69 ที่ใกล้ตลาดกลางที่สุด
//   (หาจากข้อมูลฉาก ไม่พิมพ์พิกัด ภาพหน้าคนพูดของฝั่งผู้เล่นหาตัวละครจากตำแหน่งนี้)

import { TOWN_01_SPOTS } from "./maps.ts";
import { TOWN_V69_ACTORS, TOWN_V69_LANDMARKS, TOWN_V69_MARKERS } from "./town-v69.generated.ts";
import { npcLabel } from "./npc-names.ts";
import { STORAGE_NPC_ID } from "./storage.ts";
import { TOWN_MAP_ID } from "./world.ts";

const spot = (p: { x: number; y: number }) => ({ x: p.x, y: p.y });

/** พ่อค้า (ภาพ merchant) ในฉากเมือง v69 ที่ใกล้จุดสังเกต landmarkId ที่สุด · ไม่มีในข้อมูลฉาก = error ตอนโหลด (ไม่ปล่อยให้ร้านลอยผิดที่) */
function merchantNear(landmarkId: string): { x: number; y: number } {
  const mark = TOWN_V69_LANDMARKS.find((l) => l.id === landmarkId);
  if (!mark) throw new Error(`ไม่พบจุดสังเกต ${landmarkId} ในฉากเมือง v69`);
  let best: { x: number; y: number } | undefined;
  let bestD = Infinity;
  for (const a of TOWN_V69_ACTORS) {
    if (a.sprite !== "merchant") continue;
    const d = Math.hypot(a.x - mark.x, a.y - mark.y);
    if (d < bestD) {
      best = { x: a.x, y: a.y };
      bestD = d;
    }
  }
  if (!best) throw new Error("ไม่พบพ่อค้าในฉากเมือง v69");
  return best;
}

/** (ร้านยารอบ 2) จุดเท้าของคนที่มีป้ายคุยรหัส markerId ในฉากเมือง v69 · ไม่มี = error ตอนโหลด */
function talkMarker(markerId: string): { x: number; y: number } {
  const m = TOWN_V69_MARKERS.find((k) => k.kind === "talk" && k.id === markerId);
  if (!m) throw new Error(`ไม่พบป้ายคุย ${markerId} ในฉากเมือง v69`);
  return { x: m.x, y: m.y };
}

/**
 * (คลัง N10) จุดเท้าของคนที่มีป้ายคุยชื่อ label ในฉากเมือง v69 · รหัสป้ายในฉากซ้ำกันได้ (merchant/healer มีสองคน) จึงหาด้วยชื่อป้าย
 * ไม่มี หรือมีมากกว่า 1 ป้าย = error ตอนโหลด
 */
function talkMarkerLabelled(label: string): { x: number; y: number } {
  const found = TOWN_V69_MARKERS.filter((k) => k.kind === "talk" && k.label === label);
  if (found.length !== 1) throw new Error(`ป้ายคุย "${label}" ในฉากเมือง v69 ต้องมี 1 ป้าย (พบ ${found.length})`);
  return { x: found[0]!.x, y: found[0]!.y };
}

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
  /** (รอบ 8) ร้านรับซื้อ: คุยแล้วได้ InteractionEvent kind "shop" พร้อมราคา และรับ C2S.sell · ต้องเป็น role "talk" */
  shop?: true;
  /** (คลัง N10) เจ้าหน้าที่คลัง: คุยแล้วได้ InteractionEvent.storage และรับ C2S.storageDeposit / storageWithdraw · ต้องเป็น role "talk" */
  storage?: true;
}

/** ระยะคุยสูงสุดจากตัวผู้เล่นถึงจุดเท้า NPC (พิกเซลโลก) · ค่าทดลอง */
export const TALK_RANGE = 140;

export const NPCS: readonly NpcDef[] = [
  {id:"class-trainer",name:"นาเดีย · ครูฝึกอาชีพ",mapId:TOWN_MAP_ID,x:3597,y:1459,role:"talk",lines:["มาลองเลือกทางที่อยากฝึกต่อกันนะ"]},
  {
    id: "guild-clerk",
    name: npcLabel("guild-clerk"),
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
  // (G8.21) ชื่อจาก npc-names.ts ตาม G8.24 · ไม่มีบทพูด (บทตัวอย่างรอเจ้าของอนุมัติ) คุยแล้วเปิดหน้าร้านเลย · ระยะคุยเท่าเจ้าหน้าที่ (TALK_RANGE)
  { id: "town-buyer", name: npcLabel("town-buyer"), mapId: TOWN_MAP_ID, ...merchantNear("market"), role: "talk", lines: [], shop: true },
  // (ร้านยารอบ 2 · เจ้าของเลือก 14 ธ.ค.) แม่ค้าน้ำยาที่มีป้ายในฉาก v69 เป็นร้านขายยา HP · ไม่มีบทพูด คุยแล้วเปิดร้านเลย
  { id: "potion-seller", name: npcLabel("potion-seller"), mapId: TOWN_MAP_ID, ...talkMarker("potion-seller"), role: "talk", lines: [], shop: true },
  // (อุปกรณ์ ขั้น B · 14 ธ.ค.) ช่างตีเหล็กที่มีป้ายในฉาก v69 เป็นร้านขายอุปกรณ์ · ไม่มีบทพูด คุยแล้วเปิดร้านเลย
  { id: "smith", name: npcLabel("smith"), mapId: TOWN_MAP_ID, ...talkMarker("smith"), role: "talk", lines: [], shop: true },
  // (คลัง N10 · เจ้าของเลือก 14 ธ.ค.) เจ้าหน้าที่คลังที่มีป้ายในฉาก v69 (ภาพ merchant ที่ 4420, 2990) · ไม่มีบทพูด คุยแล้วได้ของในคลัง
  { id: STORAGE_NPC_ID, name: npcLabel("storage-clerk"), mapId: TOWN_MAP_ID, ...talkMarkerLabelled("เจ้าหน้าที่คลัง"), role: "talk", lines: [], storage: true },
];

export const NPC_BY_ID: ReadonlyMap<string, NpcDef> = new Map(NPCS.map((n) => [n.id, n]));

export function npcsOnMap(mapId: string): NpcDef[] {
  return NPCS.filter((n) => n.mapId === mapId);
}

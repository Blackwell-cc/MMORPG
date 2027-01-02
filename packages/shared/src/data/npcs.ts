import { WORLD_MARKET_COUNTER, WORLD_MARKET_NPC } from "./world-market-site.ts";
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
import { npcLabel, storyNpcLabel } from "./npc-names.ts";
import { CLASS_TRAINER_ID, TRAINER_LINES } from "./class-path-quest.ts";
import { STORAGE_NPC_ID } from "./storage.ts";
import { TOWN_MAP_ID } from "./world.ts";
import { REGIONAL_QUEST_NPCS, type RegionalNpcArt } from "./regional-quest-npcs.ts";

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

/**
 * (G10.64) ตัวประกอบภาพ sprite ในฉากเมือง v69 ที่ยืนใกล้จุด near ที่สุด (ตัวประกอบเท่านั้น ไม่ทับคนที่มีป้ายในฉากอยู่แล้ว)
 * ใช้วางคนในเนื้อเรื่องบนตัวที่วาดอยู่จริง · ไม่มี = error ตอนโหลด
 */
function sceneActorNear(sprite: string, near: { x: number; y: number }): { x: number; y: number } {
  let best: { x: number; y: number } | undefined;
  let bestD = Infinity;
  for (const a of TOWN_V69_ACTORS) {
    if (a.sprite !== sprite || a.role !== "ambient") continue;
    const d = Math.hypot(a.x - near.x, a.y - near.y);
    if (d < bestD) (best = { x: a.x, y: a.y }), (bestD = d);
  }
  if (!best) throw new Error(`ไม่พบตัวประกอบภาพ ${sprite} ในฉากเมือง v69`);
  return best;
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
  market?: true;
  /** (G10.64) ภาพเมืองไม่มีป้ายให้คนนี้ (ตัวประกอบที่กลายเป็นคนในเนื้อเรื่อง): ฝั่งผู้เล่นวาดป้ายชื่อเหนือหัวเอง ความสูงเท่าป้ายคนอื่น */
  ownPlate?: true;
  /** Static expedition-contact sprite, distinct from town manifest actors. */
  fieldArt?: RegionalNpcArt;
}

/** ระยะคุยสูงสุดจากตัวผู้เล่นถึงจุดเท้า NPC (พิกเซลโลก) · ค่าทดลอง */
export const TALK_RANGE = 140;

export const NPCS: readonly NpcDef[] = [
  {id:WORLD_MARKET_NPC,name:"ตลาดโลก",mapId:TOWN_MAP_ID,...WORLD_MARKET_COUNTER,role:"talk",lines:[],market:true},
  {
    id: "guild-clerk",
    name: npcLabel("guild-clerk"),
    mapId: TOWN_MAP_ID,
    ...spot(TOWN_01_SPOTS.clerk),
    role: "talk",
    // (G8.21 แชมป์ 23 ธ.ค.) บทเมื่อไม่มีขั้นบทสอนหรือเควสหลักให้คุย = คิว R11 ใน data/Town/dialogue.md ของ Codex คำต่อคำ
    lines: ["วันนี้ไปเจออะไรมาอีกบ้างคะ ฉันเหลาดินสอรอแล้วนะ"],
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
  // (G10.64 แชมป์ 25 ธ.ค.) คนที่เควสหลักให้ไปคุย ยืนบนตัวประกอบที่วาดอยู่จริงข้างกิลด์ (เดิมเป็นจุดว่างข้างมีนา ±90 มีแค่ป้ายลอย)
  // ไค = ภาพ traveler (ผมทอง ผ้าพันคอน้ำเงิน ภาพหน้าคนพูดเดิมของไคใน quest-dialogue.ts) ตัวที่ใกล้มีนาที่สุด
  // ลูน่า = ภาพ healer (หญิงสาวชุดคลุมถือคทา ใกล้นักเวทสาวที่สุดในภาพเมือง ภาพหน้าคนพูดเดิมของลูน่า) ตัวที่ใกล้มีนาที่สุด
  // บทเมื่อไม่มีเควสให้คุย = คิวแนะนำตัวของ Codex คำต่อคำ (ไค E2-12 · ลูน่า E3-10 ใน MAIN_QUEST_CUES) · ไม่แต่งบทใหม่
  { id: "kai", name: storyNpcLabel("kai"), mapId: TOWN_MAP_ID, ...sceneActorNear("traveler", TOWN_01_SPOTS.clerk), role: "talk", ownPlate: true, lines: ["ฉันชื่อไค เพิ่งรับเควสเหมือนกัน ไว้เจอกันในทุ่งนะ"] },
  // (G10.65 แชมป์) ครูนาเดียยืนที่ป้าย "ครูฝึก" ในภาพเมือง (ภาพ hunter ที่ลานฝึก) ป้ายชื่อขึ้นจากป้ายในภาพ
  // บทเปลี่ยนตามตัวเรา (class-path-quest.ts TRAINER_LINES) · เซิร์ฟเวอร์เลือกบทและนับเควส · lines นี้ = บทตอนยังไม่ถึง Lv 10
  { id: CLASS_TRAINER_ID, name: storyNpcLabel("trainer"), mapId: TOWN_MAP_ID, ...talkMarkerLabelled("ครูฝึก"), role: "talk", lines: [TRAINER_LINES.early] },
  { id: "luna", name: storyNpcLabel("luna"), mapId: TOWN_MAP_ID, ...sceneActorNear("healer", TOWN_01_SPOTS.clerk), role: "talk", ownPlate: true, lines: ["ฉันลูน่านะ กำลังช่วยมีนาอ่านบันทึกเก่าอยู่"] },
  ...REGIONAL_QUEST_NPCS.map(n => ({ ...n, role: "talk" as const, ownPlate: true as const, fieldArt: n.art, lines: ["มีภารกิจของพื้นที่นี้ให้ช่วยอยู่ ลองเปิดสมุดภารกิจดูนะ"] })),
];

export const NPC_BY_ID: ReadonlyMap<string, NpcDef> = new Map(NPCS.map((n) => [n.id, n]));

/** (G4.41) อยู่ในระยะคุยกับครูนาเดีย = รีเซ็ตแต้มสกิลได้ · เซิร์ฟเวอร์ตัดสิน เครื่องผู้เล่นใช้บอกล่วงหน้า */
export function atClassTrainer(mapId: string, at: { x: number; y: number }): boolean {
  const n = NPC_BY_ID.get(CLASS_TRAINER_ID)!;
  return n.mapId === mapId && Math.hypot(n.x - at.x, n.y - at.y) <= TALK_RANGE;
}

export function npcsOnMap(mapId: string): NpcDef[] {
  return NPCS.filter((n) => n.mapId === mapId);
}

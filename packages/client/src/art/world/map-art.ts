import { marketPlazaActors, WORLD_MARKET_CELL, WORLD_MARKET_HEIGHT, WORLD_MARKET_MARKER, WORLD_MARKET_PROP, WORLD_MARKET_WIDTH } from "@upclass/shared/data/world-market-site.ts";
import { regionalQuestNpc, type RegionalNpcArt } from "@upclass/shared/data/regional-quest-npcs.ts";
import { paintFrost, saltWind } from "./paint-frost.ts";
import { paintEmber } from "./paint-ember.ts";
import { paintShadow, shadowMist } from "./paint-shadow.ts";
import { paintDawnsteam } from "./paint-dawnsteam.ts";
import { cloudwingWeather } from "./paint-cloudwing.ts";
import { glacierGlint } from "./paint-whitecrown.ts";
import { winterSnow, winterLightning } from "./paint-winterstorm.ts";
import { drift, paintSpirit } from "./paint-spirit.ts";
import { cartOffset, paintSparks, railAngle } from "./paint-iron.ts";
import { floatShard, paintCharge } from "./paint-thunder.ts";
import { WIND_GATE_SPRITES } from "@upclass/shared/data/wind-gates.ts";
import { GROVE_SPRITES } from "@upclass/shared/data/plum-gates.ts";
import { FIELD_SPRITES } from "@upclass/shared/data/meadow-gates.ts";
// ภาพแมพแบบแยกชิ้นตาม manifest.json ของ Codex (ทุ่งใบอ่อน v64) · เจ้าของไฟล์: หัวหน้า (12 ธ.ค. 2026)
//
// - พื้น: ชิ้น 960 × 720 หน่วยโลก 48 ชิ้น (8 × 6) โหลดเฉพาะชิ้นที่อยู่ในกล้องและรอบ ๆ
//   ชิ้นที่ห่างกล้องเกินระยะปล่อยจะถูกคืนหน่วยความจำ (ImageBitmap.close) ชิ้นที่ยังโหลดไม่เสร็จวาดจาก minimap.png แทน
// - ของประกอบ: ลำดับวาด พื้น → น้ำ (water) → เงา → สะพาน (deck) → ของที่เรียงลึกกับตัวละคร (depth) ตามตำแหน่งเท้า
// - ต้นไม้และของสูงโปร่งลงเมื่อบังตัวเรา (กติกาเดียวกับ previews/youngleaf-v64/explore.mjs ของ Codex)
// - ภาพทุกชิ้นถูกย่อตอนถอดรหัสให้เท่าขนาดที่แสดงจริง × ความละเอียดจอ (ไม่เกิน 2) เพื่อประหยัดหน่วยความจำ
//
// - คนประกอบฉาก (เมือง v69 · manifest.cast + actors): วาดเป็นฉากเรียงลึกกับตัวละครตามเท้า มีเงาใต้เท้า ไม่ชน ไม่คลิก
//   (ลูกทีม ค 13 ธ.ค. ตามที่หัวหน้าอนุญาตรอบ v69)
// - ลำดับโหลด (13 ธ.ค.): ชิ้นพื้นที่อยู่ในกล้องก่อน → มินิแมป (ภาพรองของพื้น) → ของในกล้อง → พื้นและของรอบกล้อง
//   โหลดพร้อมกันไม่เกิน MAX_INFLIGHT ภาพ ไม่ให้ภาพอาคารหลายสิบภาพแย่งพื้นตอนเข้าแมพครั้งแรก
//
// - v71 (13 ธ.ค.): คนประกอบฉากเล่นท่าพักจากแผ่น 6 × 4 ของ public/art/v71/npc (เฉพาะเมือง) เฟสเริ่มต่างกันตามจุด
//   ใช้เท็กซ์เจอร์ร่วมตามแบบ (8 แผ่น) ย่อแต่ละแผ่นครั้งเดียวตอนถอดรหัสเหลือ 2 เท่าของขนาดแสดง (?npcsheet=full = ไม่ย่อ ไว้วัดเทียบ)
//   ลดการเคลื่อนไหว (prefers-reduced-motion) ใช้เฟรม 0 · ภาพผู้พูดตัดจากเฟรม 0 ความละเอียดเต็มเมื่อขอ
// - ภาพรองของพื้นตอนโหลด = ภาพแผนที่ WebP v71 ของแมพ (ภาพเดียวกับมินิแมปและแผนที่ใหญ่) แทน minimap.png
// - V81 (ลูกทีม ข รอบ 9 · 13 ธ.ค.): มีชุดท่าพักย่อ + ภาพคุยแยก (art/world/npc-lite.ts) ใช้ชุดนั้นแทนแผ่น PNG v71 ทั้งหมด
//   ตัดช่องตาม cell/anchor ใหม่ · ภาพคุยโหลดทั้งภาพจากไฟล์ของมัน ไม่ตัดด้วย stillRect · ไม่มี/ไม่ผ่านตรวจ = v71 แบบเดิมทุกอย่าง
// - ลูกทีม ก รอบ 10 (13 ธ.ค.): โหลด + ถอดรหัส + ย่อ/ขยายภาพทำในเธรดถอดรหัส (bitmap-decode.ts) ไม่ใช่เธรดหลัก
//   (Chrome ย่อ/ขยายของ createImageBitmap ในเธรดที่เรียก: เข้าเมืองเคยเสียเธรดหลัก ~600 ms เฟรมค้าง 60–260 ms) ภาพที่ได้เหมือนเดิม
//
// ตำแหน่งและจุดยึดทั้งหมดอ่านจาก manifest.json ตรงตัว ไม่แก้ภาพหรือย้ายของเอง
import type { MapLayout, PropPlacement } from "@upclass/shared/data/maps.ts";
import { surveySpots, type SurveySpot } from "../../logic/survey-spots.ts";
import type { MarkerSpec } from "../../logic/town-markers.ts";
import { idleFrameAt, idleFrameRect, npcPhase, SPEAKER_MATCH, stillRect, type IdleSheet } from "../../logic/npc-idle.ts";
import { mapPicture, NPC_ART } from "../ui/v71-art.ts";
import { litePortraitBitmap, loadNpcLite, type NpcLite } from "./npc-lite.ts";
import { absoluteUrl, sharedBitmapDecoder, type OnBytes } from "./bitmap-decode.ts";
import { versionedArt } from "./art-version.ts";
import { sharedBytes } from "./shared-bytes.ts";
import { ViewPlanGate } from "./view-plan-gate.ts";

/** โฟลเดอร์ภาพของแต่ละแมพ แมพที่ไม่อยู่ในนี้ใช้พื้นแบบเดิม */
const MAP_ART_DIRS: Readonly<Record<string, string>> = {
  "meadow-01": "art/v64/",
  "hollowwood-01": "art/hollowwood/",
  "forest-stairs-01": "art/forest-stairs-01/",
  "windmill-bluff-01": "art/windmill-bluff-01/",
  "frostglass-basin-01": "art/frostglass-basin-01/",
  "embercliff-flats-01": "art/embercliff-flats-01/",
  "shadowveil-pavilion-01": "art/shadowveil-pavilion-01/",
  "winterstorm-pass-01": "art/winterstorm-pass-01/",
  "dawnsteam-gorge-01": "art/dawnsteam-gorge-01/",
  "cloudwing-ridge-01": "art/cloudwing-ridge-01/",
  "jadecrag-valley-01": "art/jadecrag-valley-01/",
  "whitecrown-glacier-01": "art/whitecrown-glacier-01/",
  "spirit-wreck-01": "art/spirit-wreck-01/",
  "ironwhorl-quarry-01": "art/ironwhorl-quarry-01/",
  "thunder-plateau-01": "art/thunder-plateau-01/",
  "moon-mirror-01": "art/moon-mirror-01/",
  "wind-rise-01": "art/wind-rise-01/",
  "pollen-bells-01": "art/pollen-bells-01/",
  "wildwood-01": "art/wildwood-01/",
  "sun-ruins-01": "art/sun-ruins-01/",
  "plum-ridge-01": "art/plum-ridge-01/",
  "bell-pines-01": "art/bell-pines-01/",
  "crystal-cavern-01": "art/crystal-cavern-01/",
  "amber-root-01": "art/amber-root-01/",
  "caravan-camp-01": "art/caravan-camp-01/",
  "watchtower-01": "art/watchtower-01/",
  // หมู่บ้านนักผจญภัย v69 (Codex art/final/village-v69 @ 11142cb · tools/sync-village-v69.mjs)
  "town-01": "art/v69/",
};

/** แผ่นท่าพัก v71 ของแต่ละแมพ (มีเฉพาะเมือง) */
const IDLE_MANIFESTS: Readonly<Record<string, string>> = {
  "town-01": `${NPC_ART}manifest.json`,
};

/** ?npcsheet=full: ใช้แผ่นท่าพักความละเอียดเต็ม (ไว้วัดหน่วยความจำเทียบ) ค่าปกติย่อเหลือ 2 เท่าของขนาดแสดง */
const NPC_SHEET_FULL = typeof location !== "undefined" && new URLSearchParams(location.search).get("npcsheet") === "full";
/** ย่อแผ่นท่าพักเหลือกี่เท่าของขนาดที่แสดงจริงบนจอ */
const NPC_SHEET_MULT = 2;
const CALM = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/** ภาพผู้พูด: ภาพนิ่ง (เฟรม 0 หักขอบใส) ความละเอียดเต็ม + ทิศของคนที่ยืนในฉาก */
export interface SpeakerArt {
  sprite: string;
  flip: boolean;
  image: ImageBitmap;
}

export function hasMapArt(mapId: string): boolean {
  return mapId in MAP_ART_DIRS;
}

type Layer = "water" | "deck" | "depth";

interface TileSpec {
  file: string;
  x: number;
  y: number;
  worldWidth: number;
  worldHeight: number;
}

interface SpriteSpec {
  canopyAlpha?: number; // Optional opacity for wide canopies while the player is behind them.
  spin?: boolean; // detached mill sails, centered on their bearing
  id: string;
  file: string;
  cell: [number, number];
  anchor: [number, number];
  worldWidth: number;
  worldHeight: number;
  layer: Layer;
  shadow?: [number, number] | null;
}

/** ภาพคน 1 แบบ (จุดยึดกลางขอบล่าง = เท้า) */
interface CastSpec {
  file: string;
  cell: [number, number];
  anchor: [number, number];
  worldWidth: number;
  worldHeight: number;
}

/** คนประกอบฉาก 1 ตำแหน่ง */
interface ActorSpec {
  sprite: string;
  x: number;
  y: number;
  flip: boolean;
  role: string;
}

interface Manifest {
  groundPreview?: string; // Terrain-only fallback while nearby tiles stream in.
  width: number;
  height: number;
  tiles: TileSpec[];
  covers?: { feet: number; outline: [number, number][] }[];
  canopies?: [number, number, number, number][];
  sprites: Record<string, SpriteSpec>;
  shadow: { file: string };
  minimap: { file: string };
  cast?: Record<string, CastSpec>;
  actors?: ActorSpec[];
  markers?: MarkerSpec[];
}

/** ของ 1 ชิ้นบนแมพที่คำนวณกรอบไว้ล่วงหน้า (พิกเซลโลก) */
interface PlacedProp {
  index: number;
  p: PropPlacement;
  spec: SpriteSpec;
  /** คนประกอบฉากที่มีท่าพัก v71: แผ่น + เฟสเริ่มของจุดนี้ */
  anim?: { sheet: IdleSheet; phase: number };
  /** ระยะจากจุดยึดถึงขอบซ้ายและบนของภาพ (หลังย่อขนาดแล้ว) */
  ax: number;
  ay: number;
  left: number;
  top: number;
  right: number;
  bottom: number;
}

interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface Entry {
  bitmap?: ImageBitmap;
  failed?: boolean;
  bytes: number;
  /** สเกลที่ใช้ถอดรหัส (ภาพที่ย่อตามขนาดโลกเท่านั้น) · ซูมเข้าเกินค่านี้ = ถอดใหม่ให้คม (ลูกทีม ก รอบ 9) */
  k?: number;
}

/** ตัวเลขไว้ตรวจการโหลดพื้นระหว่างเดิน (?fps=1 และ e2e) */
export interface MapArtStats {
  ready: boolean;
  tilesShown: number;
  tilesLoaded: number;
  tilesPending: number;
  tilesFallback: number;
  imagesLoaded: number;
  decodedMB: number;
  loads: number;
  /** ภาพที่ถอดรหัสใหม่ให้คมขึ้นหลังซูมเข้า (ลูกทีม ก รอบ 9) */
  redecodes: number;
  /** ภาพที่ถอดรหัสในเธรดถอดรหัส / ในเธรดหลัก (ทั้งหน้าเกม · ลูกทีม ก รอบ 10) */
  decodes: { worker: number; main: number };
  releases: number;
  failures: number;
  propsDrawn: number;
  /** (G18.87) ของประกอบในจอเฟรมนี้ที่ยังไม่มีภาพ (ไม่ได้วาด: จะโผล่ทีหลัง) */
  propsWaiting: number;
  /** (G18.87) ครั้งที่วางแผนไฟล์ในจอ (requestView) ตั้งแต่เข้าแมพนี้ */
  plans: number;
  /** ของที่กำลังจาง (บังตัวเรา) */
  propsFaded: number;
  /** คนประกอบฉากในแมพนี้ */
  actors: number;
  /** คนประกอบฉากที่เล่นท่าพัก v71 */
  actorsAnimated: number;
  /** แผ่นท่าพักที่ถอดรหัสอยู่ และหน่วยความจำ (MB) · ภาพผู้พูดที่ตัดไว้ */
  npcSheets: number;
  /** ชุดภาพคนที่ใช้: v81 (อนุมัติแล้ว) · v81-proposal (ทางลัดตอนพัฒนา) · v71 · null = แมพนี้ไม่มีท่าพัก */
  npcSet: "v81" | "v81-proposal" | "v71" | null;
  npcSheetMB: number;
  npcSheetMode: "2x" | "full";
  portraits: number;
  /** เฟรมท่าพักที่วาดในเฟรมล่าสุด (ไม่นับลดการเคลื่อนไหว) */
  npcFrames: number[];
  calm: boolean;
  /** (G9.88) ไฟล์ที่เหลือของแมพ (ดาวน์โหลดเป็นไบต์ ไม่ถอดรหัส): เสร็จ / ทั้งหมด / กำลังโหลด · ยังไม่เริ่ม = ไม่มี */
  rest?: { done: number; total: number; inflight: number };
}

/** ระยะโหลดล่วงหน้ารอบกล้อง และระยะที่ปล่อยภาพคืน (ต้องห่างกว่าระยะโหลด จะได้ไม่โหลดซ้ำไปมาที่ขอบ) */
const PRELOAD_PAD = 720;
const RELEASE_PAD = 1680;
/** ความทึบของของที่บังตัวเรา (ทุ่ง v64: ค่าเดียวกับเดโมของ Codex v64) */
const FADE_ALPHA = 0.58;
/**
 * กติกาจางของเมือง v69 ตามเดโม previews/village-v69/explore.mjs ของ Codex (13 ธ.ค.):
 * บังเมื่อตัวเราอยู่เหนือโคนไม่เกินความสูงภาพ (จุดยึด) และห่างกลางไม่เกิน 0.47 ของความกว้าง
 * ชิ้นกว้างกว่า 370 จางเหลือ 0.36 นอกนั้น 0.56 · ประตูไม่จางตอนเดินผ่านช่องประตู
 */
const V69_WIDE = 370;
const V69_FADE_WIDE = 0.36;
const V69_FADE_SMALL = 0.56;
/** เงาใต้เท้าคนประกอบฉาก: ครึ่งกว้าง × ครึ่งสูง (explore.mjs ของ Codex วาด 96 × 24) */
const ACTOR_SHADOW: [number, number] = [48, 12];
/** โหลดภาพพร้อมกันได้ไม่เกินเท่านี้ (= จำนวนการเชื่อมต่อต่อเครื่องของเบราว์เซอร์ HTTP/1.1 ที่เหลือรอคิวตามลำดับความสำคัญของเรา ไม่ใช่ตามลำดับที่ขอ) */
const MAX_INFLIGHT = 6;
/** (G9.116) ภาพที่โหลดพลาด (เช่นสายหลุดชั่วครู่) ขอใหม่เองหลังเวลานี้ ครั้งที่ 1 2 3 · ครบแล้วเลิก ไม่วนขอไฟล์ที่เสียจริง */
const FAIL_RETRY_MS = [1000, 3000, 8000] as const;
/** (G9.116) ขอใหม่พร้อมกันไม่เกินนี้ */
const FAIL_RETRY_SLOTS = 2;
/** (G9.116) ชื่อแทน manifest ในรายการขอใหม่ */
const MANIFEST_KEY = "<manifest>";
/**
 * (G9.78 1.1) ไฟล์รอบจอ (ชิ้นพื้น/ของประกอบที่ยังไม่อยู่ในจอ) โหลดพร้อมกันไม่เกินเท่านี้ ช่องที่เหลือว่างไว้ให้ไฟล์ที่เข้าจอ
 * และไม่เริ่มไฟล์รอบจอใหม่ระหว่างที่ไฟล์ในจอยังโหลดอยู่ (เน็ตทั้งเส้นไปที่ของในจอ) · ไฟล์ที่เริ่มแล้วไม่ยกเลิก (เซิร์ฟเวอร์ไม่รับขอต่อกลางไฟล์)
 * วัดที่ 1.6 Mbps (5af82f9b): จอเปิดแล้วเดินซ้าย 6 ช่องเป็นชิ้นรอบจอด้านบน/ขวาทั้งหมด ชิ้นซ้ายรอช่อง 5–6 วินาที
 * พื้นเบลอ 6.7 วินาที ของประกอบหาย 10 วินาที
 */
const RING_SLOTS = 3;
/** (G9.78 1.1) จอเปิดแล้วรอเท่านี้ก่อนเริ่มไฟล์รอบจอ (รู้ก่อนว่าผู้เล่นเดินไปทางไหน) ms */
const RING_OPEN_WAIT_MS = 300;
/**
 * (G9.78 1.1) ไฟล์ในจอโหลดนานเกินเท่านี้ ไม่กันไฟล์รอบจออีก ms · การโหลดไฟล์ภาพไม่มีเวลาหมด (ไม่จบไม่พลาด = ค้างใน pending ตลอด)
 * ไม่มีกติกานี้ ไฟล์ในจอที่ค้างไฟล์เดียวทำให้รอบจอไม่เริ่มอีกเลยจนเดินไกลพอ (หัวหน้าตรวจ 23 ธ.ค.)
 */
const RING_INVIEW_HOLD_MS = 15000;
/**
 * (G9.78 1.2) จอโหลดรอไฟล์รอบจอที่ห่างกล้องไม่เกินเท่านี้ด้วย (พิกเซลโลก) โหลดหลังของในจอ ใกล้ก่อน 3 ไฟล์พร้อมกัน
 * วัดที่ 1.6 Mbps (ceddf5f9): จอเปิดแล้วเดินซ้าย ของประกอบหาย 9 วินาที จาก bridge.png 0.57 MB ห่างขอบซ้าย 162
 * (ตอไม้ 25 หิน 57) · 150 ไม่ถึงสะพาน · 200 = 862 kB จอโหลดนานขึ้นราว 4 วินาที
 */
const COVER_BAND_PX = 200;
/**
 * (G9.78 1.2) จอโหลดรอแถบรอบจอนานสุดเท่านี้ นับจากไฟล์แรกของแถบเริ่มโหลด (ไฟล์แถบเริ่มได้เมื่อของในจอไม่มีอะไรรอแล้ว)
 * = ราว 1 MB ที่ 1.6 Mbps ใกล้ก่อน · ไฟล์ที่ยังไม่มาเลิกนับ โหลดต่อหลังจอเปิด
 * ตรวจ 23 ธ.ค. (ทุกจุดมาถึงของ 22 แมพ ที่จอ 1366 × 768 และ 1920 × 1080): แถบ 200 พิกเซลเกิน 1 MB 61 จาก 194 จุด
 * สูงสุด 5.8 MB (ทุ่ง จุดเกิด 1920 × 1080) · ขนาดไฟล์ไม่มีใน manifest รู้ได้หลังเริ่มโหลดเท่านั้น จึงจำกัดเป็นเวลาแทนไบต์
 */
const COVER_BAND_WAIT_MS = 5000;
/**
 * (G9.80 ต่อ 5 · แชมป์ ทีม G 23 ธ.ค. 2026 · หัวหน้าสั่ง) หลังจอเปิด ระหว่างเดิน: ไฟล์ที่กำลังโหลดแต่ไม่อยู่ในจอ
 * และไม่อยู่ทางที่เดินไป ยกเลิกแล้วคืนเข้าคิว ถ้ายังมาไม่ถึงเท่านี้ (สัดส่วนไบต์) · ไฟล์เดียวยกเลิกได้ครั้งเดียว
 * วัดที่ 1.6 Mbps (HTTP/2): เมืองเปิดแล้วเดินไปประตูทันที ช่องโหลดยังเป็นแถบรอบจุดเกิด (เริ่มหลังเปิดตั้งแต่ G9.80 ต่อ 3)
 * ของบนทาง 6 ไฟล์ (cottage stump fir wagon wall ชิ้นพื้น 5-0) ไม่เสร็จใน 7–11 วินาที · พื้นเบลอ 11.2 วินาที ของประกอบขาด 11.0 วินาที
 * HTTP/2 แบ่งเน็ตเท่ากันทุกไฟล์ที่กำลังโหลด: ไฟล์ด้านหลังที่ยังวิ่งอยู่กินเน็ตของไฟล์บนทาง
 */
const CUT_MAX_PART = 0.5;
/**
 * (G9.80 ต่อ · แชมป์ ทีม G) หลังจอโหลดเปิด ภาพแผนที่ทั้งแมพ (ภาพรองของพื้นแมพแยกชิ้น = ไฟล์เดียวกับภาพมินิแมป v71)
 * รอจนไฟล์ในจอและรอบจอไม่มีอะไรรอหรือกำลังโหลด หรือครบเท่านี้นับจากจอเปิด อะไรมาก่อนก็เริ่มตอนนั้น ms
 * วัดที่ 1.6 Mbps (23 ธ.ค.): meadow-01.webp 878 kB เริ่มพร้อมจอเปิด ชิ้นพื้น 7-4 7-5 มาช้าลง 0.5 วินาที (เดินขวาพื้นเบลอ 2.4 วินาที)
 * town-01.webp 1.16 MB แบบเดียวกันตอนเข้าเกม · HUD (มินิแมป แผนที่ใหญ่) ใช้ picturesFree เดียวกัน (FieldScene)
 */
export const MAP_PICTURE_WAIT_MS = 10_000;
/**
 * (G9.88 · เจ้าของสั่ง 24 ธ.ค. 2026) "โหลดทุกอย่างของแมพนั้นให้เสร็จก่อน แล้วค่อยให้เข้า · จัดการโหลดให้แมพลื่นที่สุด"
 * ไฟล์ที่เหลือของแมพ (ชิ้นพื้นและภาพของประกอบ/คนทุกชิ้นที่จอโหลดยังไม่นับ) ดาวน์โหลดเป็นไบต์เข้าแคชของเบราว์เซอร์
 * ไม่ถอดรหัส (หน่วยความจำไม่โต) · ถอดรหัสยังทำใกล้กล้องตามเดิม: เดินไปถึงแล้วไฟล์มาจากแคช ไม่รอเน็ต
 * - จอโหลด (เข้าเกม/เปลี่ยนแมพ): เริ่มเมื่อ World.mapRestItems() ถูกเรียกครั้งแรก (ของในจอครบแล้ว) พร้อมกันไม่เกินเท่านี้
 *   ลบไฟล์ของตัวโหลดภาพที่ยังรับไบต์อยู่ ใกล้กล้องก่อน · จอโหลดรอไม่เกิน 20 วินาที (logic/entry-rest.ts) ที่เหลือโหลดต่อหลังจอเปิด
 * - ไม่นับภาพพื้นรวม/มินิแมป (กติกาเดิมของ HUD: picturesFree) และเงา (โหลดระหว่างจออยู่แล้ว)
 * (G9.88 ต่อ 4 · แชมป์ ทีม G 25 ธ.ค. 2026 · หัวหน้าสั่ง) เดิมลบทุกไฟล์ที่ตัวโหลดภาพถืออยู่ รวมไฟล์ที่ไบต์ครบแล้วและเหลือแต่ถอดรหัส
 * (ไม่ใช้เน็ต): เข้าเมืองจอ 1280 × 720 ตัวโหลดภาพถือไฟล์รอบจอ 3 ไฟล์ (RING_SLOTS) ตลอดที่ไล่ 22 ไฟล์ 5.2 MB ในระยะ PRELOAD_PAD
 * ถอดทีละไฟล์ในเธรดถอดรหัสเดียว = ไฟล์ที่เหลืออีก 54 ไฟล์ 19.5 MB ได้ช่องเดียวช่วงนั้น เน็ตว่างระหว่างถอด
 * ตอนนี้ไฟล์ที่ไบต์ครบแล้วไม่นับ (bytesIn) = ไฟล์ที่รับไบต์พร้อมกันยังไม่เกิน 4 เท่าเดิม
 */
const REST_SLOTS = 4;
/**
 * (G9.88) หลังจอเปิด: ไฟล์ที่เหลือโหลดต่อพร้อมกันไม่เกินเท่านี้ เฉพาะตอนไม่มีภาพที่ต้องใช้ตอนนี้รอหรือกำลังโหลด (ดู picturesWanted)
 * ใกล้กล้องก่อน ด้านหลังทิศที่เดินทีหลัง · เดินอยู่แล้วภาพที่ต้องใช้กลับมารอ = ไฟล์ที่เหลือที่ยังมาไม่ถึงครึ่ง (CUT_MAX_PART) ยกเลิกแล้วคืนเข้ากอง
 */
const REST_OPEN_SLOTS = 2;
/** (G9.88) ไฟล์ด้านหลังทิศที่เดิน: นับว่าห่างกล้องเพิ่มเท่านี้ (พิกเซลโลก) ตอนเลือกไฟล์ที่เหลือไฟล์ถัดไป */
const REST_BEHIND_PX = 2000;

/** (G9.88) ไฟล์ที่เหลือของแมพหนึ่งแมพ (ดู REST_SLOTS) */
interface RestState {
  total: number;
  /** ยังไม่เริ่ม (หรือยกเลิกแล้วคืนเข้ากอง) */
  left: Set<string>;
  /** ทุกที่ที่ไฟล์นี้วางในแมพ (เลือกไฟล์ใกล้กล้องที่สุดก่อน) */
  places: Map<string, Rect[]>;
  /** มาแล้ว หรือพลาด (พลาดนับว่าเสร็จ: จอไม่รอไฟล์เสีย ถอดรหัสตอนเดินถึงลองโหลดเองอีกครั้ง) */
  done: Set<string>;
  /** ไบต์ที่มาแล้วบางส่วน 0–0.95 */
  part: Map<string, number>;
  inflight: Map<string, AbortController>;
  /** done ที่เคยรายงานสูงสุด (ไม่ถอยหลัง) */
  best: number;
}

/** ระยะห่างระหว่างกรอบ (0 = ซ้อนกัน) */
const rectGap = (a: Rect, b: Rect): number =>
  Math.hypot(Math.max(0, a.x - (b.x + b.width), b.x - (a.x + a.width)), Math.max(0, a.y - (b.y + b.height), b.y - (a.y + a.height)));

/** (G9.88) ดาวน์โหลดไฟล์ทั้งไฟล์เข้าแคชของเบราว์เซอร์ ไม่เก็บไบต์ไว้เอง · ไม่ ok = พลาด */
export async function downloadBytes(url: string, signal: AbortSignal, onBytes: OnBytes): Promise<void> {
  const res = await fetch(url, { signal, priority: "low" } as RequestInit);
  if (!res.ok) throw new Error(`${url} ${res.status}`);
  const total = Number(res.headers.get("content-length")) || 0;
  if (!res.body) {
    await res.arrayBuffer();
    return;
  }
  const reader = res.body.getReader();
  let loaded = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return;
    loaded += value.byteLength;
    onBytes(loaded, total);
  }
}
/**
 * ลำดับความสำคัญของคิวโหลด (เลขน้อยโหลดก่อน)
 * (G9.78) stale = อยู่ในคิวแต่เฟรมนี้ไม่ได้ขอแล้ว (ห่างกล้องเกินระยะโหลดล่วงหน้า)
 * (G9.78 1.1) ไฟล์ stale ออกจากคิวท้าย update() (เดิมโหลดทีหลังสุด) · กล้องกลับมาใกล้ก็ขอใหม่
 */
const PRI = { tileInView: 0, minimap: 1, shadow: 1, spriteInView: 2, tileNear: 3, spriteNear: 4, stale: 9 } as const;

const intersects = (a: Rect, x0: number, y0: number, x1: number, y1: number, pad = 0): boolean =>
  x1 > a.x - pad && x0 < a.x + a.width + pad && y1 > a.y - pad && y0 < a.y + a.height + pad;

export class MapArt {
  private manifest: Manifest | undefined;
  private readonly base: string;
  private readonly decodeSize = new Map<string, SpriteSpec>();
  private readonly cache = new Map<string, Entry>();
  /** ภาพที่กำลังโหลด → เลขคำขอ (คำขอเก่าที่ถูกยกเลิกแล้วโหลดเสร็จทีหลังจะถูกทิ้ง ไม่ค้างในหน่วยความจำ) */
  private readonly pending = new Map<string, number>();
  private ticket = 0;
  private water: PlacedProp[] = [];
  private deck: PlacedProp[] = [];
  private depth: PlacedProp[] = [];
  /** คนประกอบฉาก (ไม่จางเมื่อบังตัวเรา) */
  private actors: PlacedProp[] = [];
  private markerList: readonly MarkerSpec[] = [];
  private surveys: readonly SurveySpot[] = [];
  /** ภาพที่รอคิวโหลด → ขนาดที่จะย่อ และลำดับความสำคัญ */
  private readonly queue = new Map<string, { w?: number; h?: number; pri: number; px?: [number, number]; rank?: number }>();
  /** (G9.78 1.1) ลำดับความสำคัญและเวลาตอนเริ่มโหลดของไฟล์ (นับไฟล์รอบจอ/ในจอที่กำลังโหลด) */
  private readonly startedPri = new Map<string, { pri: number; at: number }>();
  /** (G9.78 1.1) ทิศที่กล้องกำลังเลื่อนตามตัวเรา · undefined = ยืนนิ่ง */
  private heading: { x: number; y: number } | undefined;
  private lastCentre: { x: number; y: number } | undefined;
  private stillFrames = 0;
  /** (G9.78 1.1) เวลา (performance.now) ที่ไฟล์รอบจอเริ่มได้หลังจอโหลดเปิด */
  private ringFrom = 0;
  /** แผ่นท่าพัก v71 ตามแบบ (null = แมพนี้ไม่มี/โหลดไม่ได้ ใช้ภาพนิ่งเดิม) */
  private idle: Record<string, IdleSheet> | null = null;
  private readonly sheetFiles = new Set<string>();
  /** ชุดท่าพัก + ภาพคุย V81 (null = ใช้แผ่น v71) และโฟลเดอร์ของแผ่นท่าพักที่ใช้อยู่ */
  private lite: NpcLite | null = null;
  private sheetBase = NPC_ART;
  /** ภาพผู้พูดที่ตัดแล้ว / กำลังตัด ตามแบบ */
  private readonly portraits = new Map<string, ImageBitmap | "loading" | "failed">();
  /** ภาพรองของพื้น (ภาพแผนที่ v71 ถ้ามี ไม่มีใช้ minimap ของ manifest) */
  private groundPicture = "";
  /**
   * (G9.78) จอโหลดบังแมพอยู่ (เข้าเกมหรือเปลี่ยนแมพ): เริ่มโหลดเฉพาะของที่จอแรกต้องวาด
   * ชิ้นพื้นและไฟล์ของประกอบ/ประตู/คนในกล้อง + เงา · ภาพพื้นรวม ของรอบกล้อง รอในคิวจนจอเปิด
   */
  private focus = false;
  /**
   * (G9.80 ต่อ 4 · หัวหน้าสั่ง) ได้ตั๋วย้ายแมพแล้ว ห้องใหม่ยังไม่มา: แมพนี้กำลังจะถูกทิ้ง ไม่เริ่มไฟล์ใหม่และยกเลิกไฟล์ที่ค้าง
   * วัดที่ 1.6 Mbps: เมืองยังเริ่มชิ้นพื้นรอบประตู 4 ชิ้นกับของประกอบหลังได้ตั๋ว (ราว 1.3 MB) แย่งเน็ตกับการเข้าห้องทุ่ง
   * ห้องใหม่เป็นแมพเดิม (ย้ายไม่สำเร็จ ฉากไม่สร้างแมพใหม่) = ปิดโหมดนี้แล้วโหลดต่อ
   */
  private leaving = false;
  /**
   * (G9.80 ต่อ) จอโหลดนี้คือจอแรกตอนเข้าเกม: แถบรอบจอเริ่มเมื่อไฟล์ในจอไม่มีอะไรรอหรือกำลังโหลดแล้วเท่านั้น
   * (ไม่ใช้ทางออก RING_INVIEW_HOLD_MS ของ pick · จอแรกรอของในจอนานสุด 60 วินาที ไฟล์ใหญ่ที่ 1.6 Mbps ใช้เกิน 15 วินาทีได้)
   */
  private entry = false;
  /** (G9.80 ต่อ) เวลาที่จอโหลดปิดล่าสุด (สร้างแมพโดยไม่มีจอโหลด = เวลาสร้าง) */
  private openedAt = performance.now();
  /** (G9.80 ต่อ) ภาพแผนที่ทั้งแมพเริ่มได้แล้วหลังจอเปิดรอบนี้ (ไม่กลับไปรออีกจนจอโหลดขึ้นใหม่) */
  private picturesOpen = false;
  /** (G9.78) กำลังไล่ขอไฟล์ของเฟรมนี้ (update): เก็บเข้าคิวก่อน เริ่มโหลดครั้งเดียวตอนจบตามลำดับความสำคัญ */
  private batching = false;
  private frameStat: number[] = [];
  /** เวลาที่ภาพแต่ละภาพโหลดเสร็จ (ms นับจากสร้าง) ไว้ดูลำดับโหลดใน e2e */
  private readonly loadedAt: Array<{ file: string; ms: number }> = [];
  private readonly bornAt = performance.now();
  /** ใช้กติกาจางของเดโม v69 (เมือง) แทนของ v64 (ทุ่ง) */
  private readonly fadeV69: boolean;
  /** ตัวยกเลิกดาวน์โหลดของภาพที่กำลังโหลด (คืนภาพ/ย้ายแมพ = หยุดโหลดทันที) */
  private readonly aborts = new Map<string, AbortController>();
  /** (G9.77) ไฟล์ที่กำลังรับไบต์: ส่วนที่ได้แล้ว 0–0.95 (ครบแต่ยังถอดรหัสไม่เสร็จ = ยังไม่นับเต็ม) */
  private readonly partial = new Map<string, number>();
  /**
   * (G9.80 ต่อ 5) เฟรมนี้ไฟล์ไหนต้องใช้แค่ไหน (รวมไฟล์ที่กำลังโหลด): 0 = ในจอ · เลขจำกัด = รอบจอด้านที่เดินไป/ใกล้กล้อง
   * · Infinity = ด้านหลัง/ด้านข้างระหว่างเดิน · ไม่มี = ห่างเกินระยะโหลดล่วงหน้า
   */
  private readonly frameNeed = new Map<string, number>();
  /** (G18.87) วางแผนไฟล์ใหม่เมื่อไร (สร้างตอน update แรก) */
  private planGate?: ViewPlanGate;
  /** (G9.80 ต่อ 5) ไฟล์ที่เคยยกเลิกระหว่างเดินแล้ว (ไม่ยกเลิกซ้ำ: เดินกลับไปกลับมาไม่ทำให้เริ่มใหม่ไม่จบ) */
  private readonly cutOnce = new Set<string>();
  /** (G9.77) ผลรวมส่วนที่ได้แล้วของชิ้นพื้นในจอที่ยังวาดจากภาพแผนที่ (เฟรมล่าสุด) */
  private tilesPartial = 0;
  /** เฟรมล่าสุดมีชิ้นพื้นในจอที่ยังเป็นสีเรียบ (drawGround ตั้ง drawFlat อ่าน) */
  private groundBare = true;
  private visibleFiles?: ReadonlySet<string>;
  /** (G9.78 1.2) ไฟล์รอบจอที่จอโหลดรอด้วย (ห่างกล้องไม่เกิน COVER_BAND_PX ไม่อยู่ในจอ) เฟรมล่าสุด */
  private bandFiles?: ReadonlySet<string>;
  /** (G9.78 1.2) จอโหลดรอแถบรอบจอถึงเวลานี้ (ตั้งเมื่อไฟล์แรกของแถบเริ่ม ล้างเมื่อจอโหลดขึ้นใหม่) */
  private bandUntil?: number;

  /** (G9.78 1.2) แถบรอบจอที่จอโหลดยังรออยู่ (เกินเวลา COVER_BAND_WAIT_MS = ไม่รอแล้ว) */
  private coverBand(now: number = performance.now()): ReadonlySet<string> | undefined {
    return this.bandUntil !== undefined && now > this.bandUntil ? undefined : this.bandFiles;
  }
  /** (G9.77) manifest โหลดพลาด (ขอใหม่ได้) · ชิ้นพื้นในจอที่โหลดพลาดในเฟรมล่าสุด */
  private manifestFailed = false;
  private failedTiles = 0;
  /** (G9.116) ไฟล์ที่โหลดพลาด: พลาดมากี่ครั้ง และขอใหม่ได้เมื่อไร (Infinity = เลิกขอเอง) · สร้างเมื่อพลาดครั้งแรก */
  private retries?: Map<string, { tries: number; at: number }>;
  /** (G9.88) กล้องเฟรมล่าสุด (เลือกไฟล์ที่เหลือที่ใกล้ที่สุด) */
  private view?: Rect;
  /** (G9.88) ไฟล์ที่เหลือของแมพ · เริ่มเมื่อ restItems() ถูกเรียกครั้งแรก หรือหลังจอเปิดเมื่อ picturesFree */
  private rest?: RestState;
  /** (G9.88 ต่อ 4) ไฟล์ของตัวโหลดภาพที่ไบต์ครบแล้ว เหลือแต่ถอดรหัส (ไม่ใช้เน็ต ดู REST_SLOTS) · สร้างเมื่อใช้ครั้งแรก */
  private bytesIn?: Set<string>;

  /** Count the current camera only. Offscreen prefetch must not hold up entry. */
  arrivalCoverage(): number {
    const { done, total } = this.arrivalItems();
    return total ? done / total : 0;
  }

  /**
   * (G9.77) ของในกล้องตอนนี้เป็นชิ้น: ชิ้นพื้นที่วาดจากภาพจริง + ไฟล์ของประกอบ/คนในจอที่ถอดรหัสแล้ว
   * manifest ยังไม่มา = 0 จาก 1 · failures = ไฟล์ในจอที่โหลดพลาด (+ manifest พลาด) รอ retryFailed()
   */
  arrivalItems(): { done: number; total: number; failures: number } {
    const { tilesShown, tilesFallback } = this.stat;
    if (!this.ready || !tilesShown) return { done: 0, total: 1, failures: this.manifestFailed ? 1 : 0 };
    // (G9.77) ไฟล์ที่ไบต์มาบางส่วนแล้วนับเป็นเศษ เปอร์เซ็นต์ขยับตามเน็ตระหว่างโหลดภาพใหญ่
    let missing = tilesFallback - this.tilesPartial;
    let failures = 0;
    // (G9.80 ต่อ 3 · หัวหน้าสั่ง) จอแรก: นับเฉพาะของในกล้อง แถบรอบจอรอจอเปิด (วัด 1.6 Mbps: แถบ 1.05–1.16 MB มาก่อนจอเปิด และจอรอแถบเต็ม 5 วินาที)
    const band = this.entry ? undefined : this.coverBand();
    for (const list of [this.visibleFiles, band]) {
      for (const file of list ?? []) {
        const e = this.cache.get(file);
        // The initial screen requires every visible sprite. A failed request must not count as loaded.
        if (!e?.bitmap) missing += 1 - (this.partial.get(file) ?? 0);
        if (e?.failed) failures++;
      }
    }
    // (G9.78 1.2) ไฟล์รอบจอที่ห่างไม่เกิน COVER_BAND_PX นับด้วย: จอโหลดเปิดเมื่อมาครบ
    const total = tilesShown + (this.visibleFiles?.size ?? 0) + (band?.size ?? 0);
    return { done: total - missing, total, failures: failures + this.failedTiles };
  }

  private noteFail(file: string): void {
    const tries = this.retries?.get(file)?.tries ?? 0;
    const wait: number | undefined = FAIL_RETRY_MS[tries];
    (this.retries ??= new Map()).set(file, { tries: tries + 1, at: wait === undefined ? Infinity : performance.now() + wait });
  }

  /** (G9.116) หลังจอโหลดเปิด (จอโหลดขอใหม่ของมันเอง): ไฟล์ที่พลาดถึงเวลาแล้วขอใหม่ทีละไม่กี่ไฟล์ */
  private retryDue(): void {
    if (!this.retries?.size || this.focus || this.disposed || this.leaving) return;
    const now = performance.now();
    if (this.manifestFailed && (this.retries.get(MANIFEST_KEY)?.at ?? Infinity) <= now) {
      this.manifestFailed = false;
      void this.loadManifest();
    }
    let slots = FAIL_RETRY_SLOTS;
    for (const file of this.retries.keys()) if (this.pending.has(file) || this.queue.has(file)) slots--;
    for (const [file, r] of this.retries) {
      if (slots <= 0) return;
      if (r.at > now || !this.cache.get(file)?.failed) continue;
      slots--;
      this.forgetFailed(file);
    }
  }

  /** ลืมว่าเคยพลาด: แผนเฟรมถัดไปขอไฟล์นี้ใหม่ถ้ายังต้องใช้ · ภาพพื้นรวมกับเงาไม่อยู่ในแผน จึงขอตรงนี้ */
  private forgetFailed(file: string): void {
    this.cache.delete(file);
    if (this.manifest && (file === this.groundPicture || file === this.manifest.shadow?.file)) this.requestBase(this.manifest);
  }

  /** (G9.77) ขอไฟล์ที่โหลดพลาดใหม่ (ชิ้นพื้น ของประกอบ manifest) · คืนจำนวนที่ขอใหม่ */
  retryFailed(): number {
    let n = 0;
    for (const [file, e] of [...this.cache]) {
      if (!e.failed) continue;
      this.forgetFailed(file);
      n++;
    }
    if (this.manifestFailed && !this.disposed) {
      this.manifestFailed = false;
      n++;
      void this.loadManifest();
    }
    return n;
  }
  /**
   * (G9.88) ไฟล์ที่เหลือของแมพนี้ที่จอโหลดรอ (ดู REST_SLOTS): ชิ้นพื้นและภาพของประกอบ/คนที่ arrivalItems ไม่นับ
   * เรียกครั้งแรก = เริ่มดาวน์โหลด · พลาด = นับว่าเสร็จ · ไบต์ที่มาบางส่วนนับเป็นเศษ · done ไม่ถอยหลัง
   * ไม่มีอะไรเหลือ (แมพพื้นภาพเดียว ไฟล์ถอดครบแล้ว) = done เท่ากับ total
   */
  restItems(): { done: number; total: number } {
    if (!this.rest) this.beginRest();
    const r = this.rest;
    if (!r) return { done: 0, total: 0 };
    this.pumpRest();
    this.sweepRest(r);
    let done = r.done.size;
    for (const p of r.part.values()) done += p;
    r.best = Math.max(r.best, Math.min(r.total, done));
    return { done: r.best, total: r.total };
  }

  /**
   * (G9.88) รายการไฟล์ที่เหลือ: ทุกไฟล์ของแมพที่ยังไม่ถอดรหัส และจอไม่ได้นับอยู่แล้ว
   * ไฟล์ที่ตัวโหลดภาพกำลังโหลดอยู่อยู่ในรายการด้วย (ถอดเสร็จ = เสร็จ · ถูกยกเลิกกลางทาง = ไฟล์ที่เหลือโหลดต่อเอง)
   */
  private beginRest(): void {
    const m = this.manifest;
    if (!m || this.layout.paintedInGround || this.disposed) return;
    // จอเปลี่ยนแมพนับแถบรอบจอแล้ว (arrivalItems) · จอแรกไม่นับแถบ = แถบอยู่ในไฟล์ที่เหลือ (ใกล้สุด มาก่อน)
    const counted = new Set<string>(this.visibleFiles ?? []);
    if (!this.entry) for (const f of this.coverBand() ?? []) counted.add(f);
    const skip = new Set([this.groundPicture, m.minimap.file, m.shadow.file]);
    const places = new Map<string, Rect[]>();
    const add = (file: string, r: Rect): void => {
      if (counted.has(file) || skip.has(file)) return;
      const list = places.get(file);
      if (list) list.push(r);
      else places.set(file, [r]);
    };
    for (const t of m.tiles) add(t.file, { x: t.x, y: t.y, width: t.worldWidth, height: t.worldHeight });
    for (const list of [this.water, this.deck, this.depth, this.actors]) {
      for (const o of list) add(o.spec.file, { x: o.left, y: o.top, width: o.right - o.left, height: o.bottom - o.top });
    }
    const left = new Set<string>();
    for (const file of places.keys()) if (!this.cache.get(file)?.bitmap) left.add(file);
    this.rest = { total: left.size, left, places, done: new Set(), part: new Map(), inflight: new Map(), best: 0 };
  }

  /** (G9.88) ไฟล์ที่เหลือที่ถอดรหัสไปแล้วระหว่างนี้ (เดินถึงก่อน) หรือถอดพลาด = เสร็จ */
  private sweepRest(r: RestState): void {
    for (const file of r.left) {
      const e = this.cache.get(file);
      if (!e?.bitmap && !e?.failed) continue;
      r.left.delete(file);
      r.done.add(file);
    }
  }

  /** (G9.88) ไฟล์ที่เหลือไฟล์ถัดไป: ใกล้กล้องที่สุด (ด้านหลังทิศที่เดินทีหลัง) · ไฟล์ที่ตัวโหลดภาพกำลังโหลดอยู่ข้ามไป (ไม่ขอซ้ำ) */
  private restNext(r: RestState): string | undefined {
    const v = this.view;
    const h = this.heading;
    let best: string | undefined;
    let bestGap = Infinity;
    for (const file of r.left) {
      if (this.pending.has(file) || this.cache.get(file)?.bitmap || this.cache.get(file)?.failed) continue;
      let gap = Infinity;
      for (const p of r.places.get(file) ?? []) {
        let g = v ? rectGap(v, p) : 0;
        if (v && h && (p.x + p.width / 2 - (v.x + v.width / 2)) * h.x + (p.y + p.height / 2 - (v.y + v.height / 2)) * h.y < 0) g += REST_BEHIND_PX;
        if (g < gap) gap = g;
      }
      if (gap < bestGap) {
        bestGap = gap;
        best = file;
      }
    }
    return best;
  }

  /** (G9.88) หลังจอเปิด มีภาพที่ต้องใช้ตอนนี้รอคิวหรือกำลังถอด (ในจอ ทางที่เดินไป ภาพพื้นรวมที่ปล่อยแล้ว) */
  private picturesWanted(): boolean {
    if (this.pending.size > 0) return true;
    for (const [file, q] of this.queue) {
      if (this.held(file, q.pri)) continue;
      if (q.pri < PRI.tileNear || (q.rank !== undefined && q.rank !== Infinity)) return true;
    }
    return false;
  }

  /** (G9.88 ต่อ 4) ไฟล์ของตัวโหลดภาพที่ยังรับไบต์อยู่ (ไบต์ครบแล้วกำลังถอดรหัส = ไม่นับ) */
  private receiving(): number {
    let n = 0;
    for (const file of this.pending.keys()) if (!this.bytesIn?.has(file)) n++;
    return n;
  }

  /** (G9.88) เริ่มไฟล์ที่เหลือตามช่องที่ว่าง (ดู REST_SLOTS · REST_OPEN_SLOTS) */
  private pumpRest(): void {
    const r = this.rest;
    if (!r || this.disposed || this.leaving) return;
    this.sweepRest(r);
    let slots = REST_SLOTS - this.receiving();
    if (!this.focus) {
      if (this.picturesWanted()) {
        // ภาพที่ต้องใช้ตอนนี้รออยู่: ไม่เริ่มไฟล์ที่เหลือใหม่ · เดินอยู่ (กติกาเดียวกับ cutOffPath) ไฟล์ที่เหลือที่ยังมาไม่ถึงครึ่งหลีกทาง
        // (คืนเข้ากอง เริ่มใหม่เมื่อว่าง ใกล้กล้องก่อน) · ยืนนิ่ง = ไฟล์ที่กำลังโหลดโหลดต่อจนจบ
        if (!this.heading) return;
        for (const [file, ac] of r.inflight) {
          if ((r.part.get(file) ?? 0) >= CUT_MAX_PART) continue;
          r.inflight.delete(file);
          r.part.delete(file);
          r.left.add(file);
          ac.abort();
        }
        return;
      }
      slots = REST_OPEN_SLOTS;
    }
    while (r.inflight.size < slots) {
      const file = this.restNext(r);
      if (file === undefined) return;
      r.left.delete(file);
      this.startRest(r, file);
    }
  }

  /** (G9.88) ดาวน์โหลดไฟล์ที่เหลือหนึ่งไฟล์ (ไบต์เข้าแคช ไม่ถอดรหัส) */
  private startRest(r: RestState, file: string): void {
    const ac = new AbortController();
    r.inflight.set(file, ac);
    void (async () => {
      try {
        await this.fetchBytes(absoluteUrl(this.urlOf(file)), ac.signal, (loaded, total) => {
          if (r.inflight.get(file) === ac && total > 0) r.part.set(file, Math.min(0.95, loaded / total));
        });
      } catch (err) {
        if (ac.signal.aborted) return; // หลีกทางภาพที่ต้องใช้ หรือย้ายแมพ: คืนเข้ากองไปแล้วตอนยกเลิก
        console.warn("[map-art] โหลดไฟล์ที่เหลือไม่ได้", file, err);
      } finally {
        if (r.inflight.get(file) === ac) r.inflight.delete(file);
      }
      r.part.delete(file);
      r.done.add(file);
      this.pumpRest();
    })();
  }

  /** (G9.88) ดาวน์โหลดไบต์ของไฟล์ (แยกไว้ให้ทดสอบแทนที่ได้) */
  private fetchBytes(url: string, signal: AbortSignal, onBytes: OnBytes): Promise<void> {
    return downloadBytes(url, signal, onBytes);
  }

  /** (G9.88) หยุดไฟล์ที่เหลือที่กำลังโหลด (ย้ายแมพ) คืนเข้ากอง */
  private stopRest(): void {
    const r = this.rest;
    if (!r) return;
    for (const [file, ac] of r.inflight) {
      r.part.delete(file);
      r.left.add(file);
      ac.abort();
    }
    r.inflight.clear();
  }

  private readonly fade = new Map<number, number>();
  private lastFadeAt = 0;
  private stat = { loads: 0, releases: 0, failures: 0, tilesShown: 0, tilesFallback: 0, propsDrawn: 0, propsWaiting: 0, plans: 0, redecodes: 0 };
  private disposed = false;

  /** (G9.88 ต่อ 3) manifest โหลดเสร็จ (สำเร็จหรือพลาด) */
  private readonly loaded: Promise<void>;

  /** planOnly (G9.88 ต่อ 3): อ่าน manifest อย่างเดียว ไม่ขอ ไม่โหลด ไม่ถอดรหัสไฟล์ภาพใด ๆ (ดู neighbourFiles) */
  constructor(
    readonly layout: MapLayout,
    private readonly scale: () => number,
    private readonly planOnly = false,
  ) {
    this.base = `${import.meta.env.BASE_URL}${MAP_ART_DIRS[layout.id] ?? ""}`;
    this.fadeV69 = (MAP_ART_DIRS[layout.id] ?? "").endsWith("v69/");
    this.loaded = this.loadManifest();
  }

  /**
   * (G9.88 ต่อ 3) ไฟล์ของแมพ layout เมื่อมาถึงที่ at ด้วยกล้องขนาด size (โหลดแมพข้างเคียงล่วงหน้า neighbour-preload.ts)
   * ที่อยู่เดียวกับที่โหลดจริง · อ่าน manifest ของแมพนั้น (ไฟล์เล็ก ที่อยู่มีรุ่น) ไม่ถอดรหัสอะไร · manifest พลาด = ว่าง
   */
  static async neighbourFiles(layout: MapLayout, at: { x: number; y: number }, size: { width: number; height: number }): Promise<{ arrival: string[]; rest: string[] }> {
    const plan = new MapArt(layout, () => 1, true);
    await plan.loaded;
    plan.dispose();
    return plan.filesAround({ x: at.x - size.width / 2, y: at.y - size.height / 2, width: size.width, height: size.height });
  }

  /**
   * (G18.67 ต่อ · แชมป์ ทีม G 25 ธ.ค. 2026 · หัวหน้าสั่ง) แบบเดียวกับ neighbourFiles แต่แยกของในจอ (view: เงากับไฟล์ที่ทับกล้อง)
   * ออกจากแถบรอบจอ (band) · ใช้ตอน build: รายชื่อไฟล์ของเมืองที่หน้าสร้างตัวละครโหลดล่วงหน้า (entry-files.ts)
   */
  static async entryFiles(layout: MapLayout, at: { x: number; y: number }, size: { width: number; height: number }): Promise<{ view: string[]; band: string[]; rest: string[] }> {
    const plan = new MapArt(layout, () => 1, true);
    await plan.loaded;
    plan.dispose();
    const { view, band, rest } = plan.filesAround({ x: at.x - size.width / 2, y: at.y - size.height / 2, width: size.width, height: size.height });
    return { view, band, rest };
  }

  /**
   * (G9.88 ต่อ 3) ไฟล์ทั้งแมพเรียงตามระยะจากกล้อง view: arrival = ในจอและแถบรอบจอ (COVER_BAND_PX) กับเงา = ที่จอโหลดรอ
   * rest = ที่เหลือ (ภาพแผนที่ทั้งแมพของ HUD ก่อน แล้วใกล้ก่อน) · แมพพื้นภาพเดียว: ภาพพื้นคือของในจอ
   * (G18.67 ต่อ) arrival แยกเป็น view (เงาและไฟล์ที่ทับกล้อง) กับ band (ห่างไม่เกิน COVER_BAND_PX) ให้ entryFiles
   */
  private filesAround(view: Rect): { arrival: string[]; rest: string[]; view: string[]; band: string[] } {
    const m = this.manifest;
    if (!m) return { arrival: [], rest: [], view: [], band: [] };
    const gap = new Map<string, number>();
    const near = (file: string, x0: number, y0: number, x1: number, y1: number): void => {
      const g = Math.hypot(Math.max(0, view.x - x1, x0 - (view.x + view.width)), Math.max(0, view.y - y1, y0 - (view.y + view.height)));
      const had = gap.get(file);
      if (had === undefined || g < had) gap.set(file, g);
    };
    if (this.layout.paintedInGround) gap.set(this.groundPicture, 0);
    else for (const t of m.tiles) near(t.file, t.x, t.y, t.x + t.worldWidth, t.y + t.worldHeight);
    for (const list of [this.water, this.deck, this.depth, this.actors]) for (const o of list) near(o.spec.file, o.left, o.top, o.right, o.bottom);
    const byGap = (a: string, b: string): number => gap.get(a)! - gap.get(b)!;
    const files = [...gap.keys()].sort(byGap);
    const url = (f: string): string => absoluteUrl(this.urlOf(f));
    const inView = [m.shadow.file, ...files.filter((f) => gap.get(f)! === 0)];
    const band = files.filter((f) => gap.get(f)! > 0 && gap.get(f)! <= COVER_BAND_PX);
    const rest = [...(this.layout.paintedInGround ? [] : [this.groundPicture]), ...files.filter((f) => gap.get(f)! > COVER_BAND_PX)];
    const seen = new Set<string>();
    const once = (list: string[]): string[] => list.filter((f) => !seen.has(f) && !!seen.add(f)).map(url);
    const v = once(inView);
    const b = once(band);
    return { arrival: [...v, ...b], rest: once(rest), view: v, band: b };
  }

  /**
   * (G9.88 ต่อ 3) แมพนี้ยังใช้เน็ตอยู่: จอโหลด manifest ภาพที่ต้องใช้ตอนนี้ (ในจอ ทางที่เดินไป ภาพพื้นรวม) หรือไฟล์ที่เหลือของแมพยังไม่ครบ
   * โหลดแมพข้างเคียงรอจนไม่ใช้แล้ว
   */
  get lineWanted(): boolean {
    if (this.focus || !this.ready || this.picturesWanted()) return true;
    if (this.layout.paintedInGround) return false;
    const r = this.rest;
    return !r || r.left.size > 0 || r.inflight.size > 0;
  }

  /** (G9.88 ต่อ 3) กล้องกำลังเลื่อน (ตัวเราเดิน) */
  get walking(): boolean {
    return this.heading !== undefined;
  }

  /**
   * (G9.78) เปิด/ปิดโหมดจอโหลด (ดู focus) · ปิดแล้วเริ่มไฟล์ที่รอไว้ตามลำดับความสำคัญทันที
   * ไฟล์ที่เริ่มโหลดไปแล้วโหลดต่อ (เซิร์ฟเวอร์ไม่รับขอต่อกลางไฟล์ ยกเลิกแล้วต้องโหลดใหม่ทั้งไฟล์)
   */
  setFocus(on: boolean, entry = false): void {
    const wasEntry = this.entry;
    this.entry = on && entry;
    if (this.focus === on) {
      if (wasEntry && !this.entry) this.pump();
      return;
    }
    this.focus = on;
    if (on) {
      this.bandUntil = undefined;
      this.picturesOpen = false;
    }
    if (!on) {
      this.openedAt = performance.now();
      this.ringFrom = this.openedAt + RING_OPEN_WAIT_MS;
      this.pump();
    }
  }

  /** (G9.80 ต่อ 4) ดู leaving · เปิด = ยกเลิกไฟล์ที่กำลังโหลดและล้างคิว (ภาพที่ถอดแล้วยังวาดได้) · ปิด = โหลดต่อตามคิวที่ขอใหม่ */
  setLeaving(on: boolean): void {
    if (this.leaving === on) return;
    this.leaving = on;
    if (!on) {
      this.pump();
      return;
    }
    for (const ac of this.aborts.values()) ac.abort();
    this.aborts.clear();
    this.queue.clear();
    this.stopRest();
  }

  /**
   * (G9.80 ต่อ) ภาพแผนที่ทั้งแมพ (ภาพรองของพื้น และภาพมินิแมป/แผนที่ใหญ่ของ HUD) เริ่มโหลดได้แล้ว:
   * จอโหลดปิดแล้ว และไฟล์ในจอกับรอบจอมาครบ หรือครบ MAP_PICTURE_WAIT_MS นับจากจอเปิด · ได้แล้วไม่กลับไปรอจนจอโหลดขึ้นใหม่
   */
  get picturesFree(): boolean {
    if (this.focus) return false;
    if (!this.picturesOpen && (performance.now() - this.openedAt >= MAP_PICTURE_WAIT_MS || this.aroundLoaded())) this.picturesOpen = true;
    return this.picturesOpen;
  }

  /**
   * (G9.80 ต่อ) ไฟล์ในจอและรอบจอ (ระยะโหลดล่วงหน้า) ไม่มีอะไรรอคิวหรือกำลังโหลด (ไม่นับภาพพื้นรวมเอง)
   * ไฟล์ด้านหลังทิศที่เดิน (rank Infinity เริ่มเมื่อหยุดเดิน) ไม่นับ · ไฟล์ที่โหลดพลาดไม่อยู่ในคิว ไม่กันไว้
   */
  private aroundLoaded(): boolean {
    if (!this.arrivalKnown) return false;
    for (const file of this.pending.keys()) if (file !== this.groundPicture) return false;
    for (const [file, q] of this.queue) if (file !== this.groundPicture && q.rank !== Infinity) return false;
    return true;
  }

  /** (G9.78) ไฟล์นี้ต้องรอจอโหลดเปิดก่อน */
  private held(file: string, pri: number): boolean {
    // ภาพพื้นรวม: แมพที่พื้นเป็นภาพเดียว (paintedInGround) คือพื้นในจอ · แมพแยกชิ้นใช้แค่รองชิ้นที่ยังไม่มา (หลังจอเปิด)
    // (G9.80 ต่อ) แมพแยกชิ้น: หลังจอเปิดยังรอจนไฟล์รอบจอมาครบหรือครบ 10 วินาที (picturesFree) ไม่แย่งเน็ตชิ้นพื้นรอบจอ
    if (file === this.groundPicture) return !this.layout.paintedInGround && !this.picturesFree;
    if (!this.focus) return false;
    // (G9.78 1.2) ไฟล์รอบจอใกล้กล้องไม่เกิน COVER_BAND_PX โหลดระหว่างจอขึ้นด้วย (กติการอบจอของ pick ยังใช้: หลังของในจอ 3 ไฟล์)
    // เกิน COVER_BAND_WAIT_MS: ไฟล์แถบที่ยังไม่เริ่มรอจอเปิดเหมือนไฟล์รอบจออื่น
    // (G9.80 ต่อ 3) จอแรก: ไฟล์แถบรอบจอรอจอเปิดเหมือนไฟล์รอบจออื่น (เริ่มก่อนไฟล์อื่นเพราะใกล้กล้องที่สุด) · จอเปลี่ยนแมพยังโหลดแถบระหว่างจอขึ้น
    if (!this.entry && this.coverBand()?.has(file)) return false;
    return pri !== PRI.tileInView && pri !== PRI.spriteInView && pri !== PRI.shadow;
  }

  /**
   * (G9.78) รู้รายการของในจอครบแล้ว: manifest มา วาดพื้นในกล้องแล้ว และไล่ขอไฟล์ของกล้องนี้แล้ว (แมพแยกชิ้น)
   * ก่อนหน้านั้น arrivalItems ยังไม่ใช่ของทั้งจอ จอโหลดเปลี่ยนแมพจึงยังไม่นับอะไร
   */
  get arrivalKnown(): boolean {
    return this.ready && this.stat.tilesShown > 0 && (!!this.layout.paintedInGround || this.visibleFiles !== undefined);
  }

  get ready(): boolean {
    return this.manifest !== undefined;
  }

  dispose(): void {
    this.disposed = true;
    for (const e of this.cache.values()) e.bitmap?.close();
    this.cache.clear();
    for (const p of this.portraits.values()) if (p instanceof ImageBitmap) p.close();
    this.portraits.clear();
    // ย้ายแมพ: หยุดดาวน์โหลดภาพของแมพเก่าที่ยังค้าง ไม่ให้แย่งเน็ตกับพื้นของแมพใหม่
    for (const ac of this.aborts.values()) ac.abort();
    this.aborts.clear();
    this.queue.clear();
    this.pending.clear();
    this.partial.clear();
    this.bytesIn?.clear();
    this.stopRest();
  }

  private async loadManifest(): Promise<void> {
    try {
      const idleUrl = IDLE_MANIFESTS[this.layout.id];
      const [res, idle] = await Promise.all([fetch(versionedArt(this.base + "manifest.json")), idleUrl ? this.loadSheets(idleUrl) : Promise.resolve(null)]);
      if (!res.ok) throw new Error(`manifest ${res.status}`);
      const m = (await res.json()) as Manifest;
      if (this.disposed) return;
      this.idle = idle;
      if (m.width !== this.layout.width || m.height !== this.layout.height) {
        console.warn(`[map-art] ขนาด manifest (${m.width}×${m.height}) ไม่ตรงผัง ${this.layout.id} (${this.layout.width}×${this.layout.height})`);
      }
      const field = this.layout.id === "meadow-01";
      if (field) Object.assign(m.sprites, FIELD_SPRITES);
      if (this.layout.id === "hollowwood-01") Object.assign(m.sprites, GROVE_SPRITES);
      if(this.layout.defs?.["salt-lamp"]) Object.assign(m.sprites,{
        "salt-track":{id:"salt-track",file:"../v64/gates/path-west.webp",cell:[1204,240],
          anchor:[602,120],worldWidth:1100,worldHeight:120,layer:"water"},
        "salt-lamp":{id:"salt-lamp",file:"../spirit-wreck-01/props/lamp.webp",cell:[329,436],
          anchor:[171,392],worldHeight:203,worldWidth:203*329/436,layer:"depth",shadow:[53,14]},
      });
      if(this.layout.defs?.["whitecrown-waystone"]) Object.assign(m.sprites, {
        "whitecrown-waystone": {id:"whitecrown-waystone",file:"../whitecrown-glacier-01/props/waystone.webp",cell:[273,334],anchor:[137,327],worldWidth:300*273/334,worldHeight:300,layer:"depth",shadow:[45,12]},
      });
      if(this.layout.defs?.["winterstorm-waystone"]) Object.assign(m.sprites, {
        "winterstorm-waystone": { id:"winterstorm-waystone",file:"../winterstorm-pass-01/props/waystone.webp",cell:[273,334],anchor:[137,327],worldWidth:300*273/334,worldHeight:300,layer:"depth",shadow:[45,12] },
      });
      if(this.layout.defs?.["shadow-track"]) Object.assign(m.sprites, {
        "shadow-track": {id:"shadow-track",file:"../shadowveil-pavilion-01/props/frost-track.webp",cell:[220,960],anchor:[110,480],worldWidth:1470*220/960,worldHeight:1470,layer:"water"},
        "shadow-lamp": {id:"shadow-lamp",file:"../frostglass-basin-01/props/stoneLamp.webp",cell:[368,512],anchor:[184,481],worldWidth:291*368/512,worldHeight:291,layer:"depth",shadow:[42,12]},
      });
      if(this.layout.defs?.["ember-track"]) Object.assign(m.sprites, {
        "ember-track": {id:"ember-track",file:"../v64/gates/path-west.webp",cell:[1204,240],anchor:[602,120],worldWidth:900,worldHeight:145,layer:"water"},
      });
      if(this.layout.defs?.["wreck-wheat"]) Object.assign(m.sprites,{
        "wreck-trail":{id:"wreck-trail",file:"../v64/gates/path-south.webp",cell:[220,960],
          anchor:[110,480],worldHeight:510,worldWidth:107,layer:"water"},
        "wreck-wheat":{id:"wreck-wheat",file:"../spirit-wreck-01/props/wheat.webp",cell:[237,474],
          anchor:[159,426],worldHeight:203,worldWidth:101.5,layer:"depth",shadow:[34,11]},
      });
      if(this.layout.defs?.["wreck-lamp"]) Object.assign(m.sprites,{
        "wreck-track":{id:"wreck-track",file:"../v64/gates/path-west.webp",cell:[1204,240],
          anchor:[602,120],worldWidth:1020,worldHeight:125,layer:"water"},
        "wreck-lamp":{id:"wreck-lamp",file:"../spirit-wreck-01/props/lamp.webp",cell:[329,436],
          anchor:[171,392],worldHeight:203,worldWidth:203*329/436,layer:"depth",shadow:[53,14]},
      });
      if (this.layout.defs?.["iron-banner"]) Object.assign(m.sprites, {
        "iron-trail":{id:"iron-trail",file:"../v64/gates/path-south.webp",cell:[220,960],
          anchor:[110,480],worldHeight:1120,worldWidth:115,layer:"water"},
        "iron-banner":{id:"iron-banner",file:"../ironwhorl-quarry-01/props/banner.webp",cell:[366,518],
          anchor:[289,466],worldHeight:214,worldWidth:214*366/518,layer:"depth",shadow:[39,11]},
      });
      if (this.layout.defs?.["thunder-post"]) Object.assign(m.sprites, {
        "thunder-road":{id:"thunder-road",file:"../v64/gates/path-south.webp",cell:[220,960],
          anchor:[110,480],worldHeight:550,worldWidth:98,layer:"water"},
        "thunder-post":{id:"thunder-post",file:"../thunder-plateau-01/props/post.webp",cell:[249,350],
          anchor:[125,315],worldHeight:184,worldWidth:184*249/350,layer:"depth",shadow:[50,13]},
      });
      if (this.layout.defs?.["moon-post"]) Object.assign(m.sprites, {
        "moon-road":{id:"moon-road", file:"../v64/gates/path-west.webp", cell:[1204,240],
          anchor:[602,120], worldHeight:156, worldWidth:1050, layer:"water"},
        "moon-post":{id:"moon-post", file:"../moon-mirror-01/props/post.webp", cell:[384,507],
          anchor:[192,456], worldHeight:202, worldWidth:202*384/507, layer:"depth", shadow:[55,14]},
      });
      if (this.layout.defs?.["wind-post"]) Object.assign(m.sprites, WIND_GATE_SPRITES);
      if (this.layout.id === "forest-stairs-01" && this.layout.defs?.["pollen-paving"]) {
        Object.assign(m.sprites, {
          "pollen-paving": { id:"pollen-paving", file:"../v64/gates/path-west.webp", cell:[1204,240],
            anchor:[602,120], worldHeight:138, worldWidth:808, layer:"water" },
          "pollen-border": { id:"pollen-border", file:"../pollen-bells-01/props/lupine.webp", cell:[592,309],
            anchor:[296,278], worldHeight:104, worldWidth:104*592/309, layer:"deck" },
        });
      }
      // One cache entry per file. Tiny meadow blooms must not set the
      // decode resolution of the same flower used as the main landmark.
      if (this.layout.id === "dawnsteam-gorge-01" || this.layout.id === "cloudwing-ridge-01" || this.layout.id === "jadecrag-valley-01" || this.layout.id === "whitecrown-glacier-01" || this.layout.id === "winterstorm-pass-01" || this.layout.id === "shadowveil-pavilion-01" || this.layout.id === "embercliff-flats-01" || this.layout.id === "frostglass-basin-01" || this.layout.id === "spirit-wreck-01" || this.layout.id === "ironwhorl-quarry-01" || this.layout.id === "thunder-plateau-01" || this.layout.id === "moon-mirror-01" || this.layout.id === "wind-rise-01" || this.layout.id === "pollen-bells-01") {
        for (const spec of Object.values(m.sprites)) {
          const largest = this.decodeSize.get(spec.file);
          if (!largest || largest.worldHeight < spec.worldHeight) this.decodeSize.set(spec.file, spec);
        }
      }
      if(this.layout.id==="town-01"){
        m.sprites[WORLD_MARKET_PROP]={id:WORLD_MARKET_PROP,file:"world-market-pavilion.png",cell:[...WORLD_MARKET_CELL],anchor:[WORLD_MARKET_CELL[0]/2,WORLD_MARKET_CELL[1]-3],worldWidth:WORLD_MARKET_WIDTH,worldHeight:WORLD_MARKET_HEIGHT,layer:"depth",shadow:[208,48],canopyAlpha:.65};
        m.actors=marketPlazaActors(m.actors??[]);
        m.markers=[...(m.markers??[]),WORLD_MARKET_MARKER];
      }
      const placed: PlacedProp[] = [];
      if (!this.layout.paintedInGround) this.layout.props.forEach((p, index) => {
        if (field && p.id.startsWith("edge-south") && Math.abs(p.x - 5500) < 100) return;
        const spec = m.sprites[p.id];
        if (!spec) {
          console.warn(`[map-art] ไม่มีภาพของ ${p.id}`);
          return;
        }
        const k = spec.worldHeight / spec.cell[1];
        const ax = spec.anchor[0] * k;
        const ay = spec.anchor[1] * k;
        // กลับภาพที่โคน: ฝั่งซ้ายของภาพกลายเป็นฝั่งขวา
        const left = p.flip ? p.x - (spec.worldWidth - ax) : p.x - ax;
        let top = p.y - ay;
        let bottom = top + spec.worldHeight;
        let l = left;
        let r = left + spec.worldWidth;
        if (spec.spin) {
          const pad = Math.hypot(spec.worldWidth, spec.worldHeight) / 2;
          l -= pad - spec.worldWidth / 2;
          r += pad - spec.worldWidth / 2;
          top -= pad - spec.worldHeight / 2;
          bottom += pad - spec.worldHeight / 2;
        }
        if (spec.shadow) {
          const [sw, sh] = spec.shadow;
          l = Math.min(l, p.x - sw);
          r = Math.max(r, p.x + sw);
          top = Math.min(top, p.y - sh);
          bottom = Math.max(bottom, p.y + sh);
        }
        placed.push({ index, p, spec, ax, ay, left: l, top, right: r, bottom });
      });
      // Fallback uses the same stone-column art already used in Crystal Cavern.
      m.sprites["quest-survey-fallback"]={id:"quest-survey-fallback",file:import.meta.env.BASE_URL+"art/six-fields/column.webp",cell:[185,362],anchor:[93,326],worldWidth:61,worldHeight:120,layer:"depth"};
      // (G10.87) ของที่จุดสำรวจของเควส: ภาพประจำแมพเดิม ย่อให้สูงราวตัวคน เรียงหน้าหลังกับตัวละครเหมือนของอื่น
      this.surveys = surveySpots(this.layout, m.sprites);
      this.surveys.forEach((spot, i) => {
        const big = spot.sprite === undefined ? undefined : m.sprites[spot.sprite];
        if (!big) return;
        const worldWidth = (spot.height * big.cell[0]) / big.cell[1];
        const half = Math.min(46, worldWidth * 0.36);
        const spec: SpriteSpec = { id: big.id, file: big.file, cell: big.cell, anchor: big.anchor, worldWidth, worldHeight: spot.height, layer: "depth", shadow: [half, half * 0.28] };
        // ไฟล์เดียวกันถอดรหัสครั้งเดียว: คมเท่าชิ้นใหญ่สุดของแมพ ไม่ให้ของชิ้นเล็กนี้ทำชิ้นใหญ่เบลอ
        if (!this.decodeSize.has(big.file)) {
          const used = placed.filter((o) => o.spec.file === big.file).map((o) => o.spec);
          this.decodeSize.set(big.file, used.reduce((a, b) => (b.worldHeight > a.worldHeight ? b : a), spec));
        }
        const k = spot.height / big.cell[1];
        const ax = big.anchor[0] * k;
        const ay = big.anchor[1] * k;
        placed.push({ index: this.layout.props.length + i, p: { id: big.id, x: spot.x, y: spot.y }, spec, ax, ay,
          left: Math.min(spot.x - ax, spot.x - half), top: spot.y - ay, right: Math.max(spot.x - ax + worldWidth, spot.x + half), bottom: Math.max(spot.y - ay + spot.height, spot.y + half) });
      });
      const byY = (a: PlacedProp, b: PlacedProp) => a.p.y - b.p.y || a.index - b.index;
      this.water = placed.filter((o) => o.spec.layer === "water").sort(byY);
      this.deck = placed.filter((o) => o.spec.layer === "deck").sort(byY);
      this.depth = placed.filter((o) => o.spec.layer === "depth").sort(byY);
      // คนประกอบฉาก: จุดยึดที่เท้า เงา 96 × 24 ใต้เท้า (ไม่มีขอบชน ไม่ใช่ผู้เล่น ไม่คลิก)
      const actors: PlacedProp[] = [];
      const contact=regionalQuestNpc(this.layout.id);
      if(contact){
        // Approved placement sprites from the village cast. These contacts are separate scene actors.
        const sizes:Record<RegionalNpcArt,readonly [number,number]>={traveler:[277,481],hunter:[315,484],healer:[308,473],"gate-guard":[303,472],merchant:[285,478]};
        const [w,h]=sizes[contact.art],id=contact.id;
        m.cast={...m.cast,[id]:{file:import.meta.env.BASE_URL+"art/v69/"+contact.art+".png",cell:[w,h],anchor:[w/2,h],worldWidth:125*w/h,worldHeight:125}};
        m.actors=[...(m.actors??[]),{sprite:id,x:contact.x,y:contact.y,flip:false,role:"quest"}];
      }
      (m.actors ?? []).forEach((a, i) => {
        // มีแผ่นท่าพัก v71 ของแบบนี้: ใช้แผ่น (1 ช่อง = 1 เฟรม) ไม่โหลดภาพนิ่ง v69 ซ้ำ
        const sheet = this.idle?.[a.sprite];
        const c: CastSpec | undefined = sheet
          ? { file: this.sheetBase + sheet.file, cell: [sheet.cell[0], sheet.cell[1]], anchor: [sheet.anchor[0], sheet.anchor[1]], worldWidth: sheet.worldWidth, worldHeight: sheet.worldHeight }
          : m.cast?.[a.sprite];
        if (!c) {
          console.warn(`[map-art] ไม่มีภาพคน ${a.sprite}`);
          return;
        }
        if (sheet) this.sheetFiles.add(c.file);
        const spec: SpriteSpec = { id: a.sprite, file: c.file, cell: c.cell, anchor: c.anchor, worldWidth: c.worldWidth, worldHeight: c.worldHeight, layer: "depth", shadow: ACTOR_SHADOW };
        const k = c.worldHeight / c.cell[1];
        const ax = c.anchor[0] * k;
        const ay = c.anchor[1] * k;
        const left = a.flip ? a.x - (c.worldWidth - ax) : a.x - ax;
        actors.push({
          index: -1 - i,
          p: { id: a.sprite, x: a.x, y: a.y, flip: a.flip },
          spec,
          ax,
          ay,
          left: Math.min(left, a.x - ACTOR_SHADOW[0]),
          top: a.y - ay,
          right: Math.max(left + c.worldWidth, a.x + ACTOR_SHADOW[0]),
          bottom: a.y + ACTOR_SHADOW[1],
          ...(sheet ? { anim: { sheet, phase: npcPhase(a.x, a.y) } } : {}),
        });
      });
      this.actors = actors.sort(byY);
      this.markerList = m.markers ?? [];
      this.manifest = m;
      this.groundPicture = m.groundPreview ?? mapPicture(this.layout.id) ?? m.minimap.file;
      this.requestBase(m);
    } catch (err) {
      console.warn("[map-art] โหลด manifest ไม่ได้ ใช้พื้นสีเรียบแทน", err);
      this.stat.failures += 1;
      this.manifestFailed = !this.disposed;
      this.noteFail(MANIFEST_KEY);
    }
  }

  /** ภาพพื้นรวมและเงา: ขอครั้งเดียวตอน manifest มา (และเมื่อโหลดพลาด G9.116) */
  private requestBase(m: Manifest): void {
    if (this.layout.paintedInGround) {
      // The full painting doubles as the map. Decode it once at source resolution.
      this.request(this.groundPicture, undefined, undefined, PRI.minimap);
    } else this.request(this.groundPicture, 1920, 1080, PRI.minimap);
    this.request(m.shadow.file, undefined, undefined, PRI.shadow);
  }

  /** แผ่นท่าพักของแมพนี้: ชุด V81 ก่อน (ถ้ามีและผ่านตรวจ) ไม่งั้นแผ่น v71 จาก url */
  private async loadSheets(url: string): Promise<Record<string, IdleSheet> | null> {
    const lite = await loadNpcLite();
    if (this.disposed) return null;
    if (lite) {
      this.lite = lite;
      this.sheetBase = lite.idleBase;
      return lite.idle;
    }
    return this.loadIdle(url);
  }

  /** แผ่นท่าพัก v71 ของแมพนี้ (โหลดไม่ได้ = null ใช้ภาพนิ่งเดิม) */
  private async loadIdle(url: string): Promise<Record<string, IdleSheet> | null> {
    try {
      const res = await fetch(versionedArt(url));
      if (!res.ok) throw new Error(`idle manifest ${res.status}`);
      const m = (await res.json()) as { cast?: Record<string, IdleSheet> };
      return m.cast ?? null;
    } catch (err) {
      console.warn("[map-art] โหลดท่าพัก v71 ไม่ได้ ใช้ภาพนิ่ง", err);
      return null;
    }
  }

  /** ไฟล์ที่ขึ้นต้นด้วย / เป็นที่อยู่เต็มแล้ว (ภาพชุด v71) นอกนั้นอยู่ในโฟลเดอร์ของแมพ */
  private urlOf(file: string): string {
    // (G9.88 ต่อ 2) ที่อยู่มีรุ่นของโฟลเดอร์ภาพ (art-version.ts): เซิร์ฟเวอร์ให้เก็บแคชถาวร กลับมาแมพเดิมไม่ต้องถามอีก
    return versionedArt(file.startsWith("/") ? file : this.base + file);
  }

  /** ขอภาพ (ถ้ายังไม่มี) เข้าคิวตามลำดับความสำคัญ · ขอซ้ำด้วยเลขที่น้อยกว่า = เลื่อนคิวขึ้น · px = ย่อเป็นขนาดพิกเซลนี้ตรง ๆ */
  private request(file: string, worldW?: number, worldH?: number, pri: number = PRI.spriteNear, px?: [number, number], rank?: number): void {
    if (this.planOnly) return;
    if (this.batching) {
      const need = pri < PRI.tileNear ? 0 : (rank ?? Number.MAX_VALUE);
      const had = this.frameNeed.get(file);
      if (had === undefined || need < had) this.frameNeed.set(file, need);
    }
    if (this.pending.has(file) || this.disposed) return;
    const have = this.cache.get(file);
    if (have && !this.wantsSharper(file, have, worldW, worldH)) return;
    const queued = this.queue.get(file);
    if (queued) {
      if (pri < queued.pri) queued.pri = pri;
      // (G9.78 1.1) ไฟล์เดียววางหลายที่: ใช้ที่ใกล้กล้องที่สุด
      if (rank !== undefined && (queued.rank === undefined || rank < queued.rank)) queued.rank = rank;
    } else this.queue.set(file, { w: worldW, h: worldH, pri, ...(px ? { px } : {}), ...(rank !== undefined ? { rank } : {}) });
    if (!this.batching) this.pump();
  }

  /**
   * ขนาดถอดรหัสของแผ่นท่าพัก: 2 เท่าของขนาดแสดงจริง (ไม่เกินต้นฉบับ) หรือเต็ม (?npcsheet=full)
   * 1 ช่องแสดงสูง worldHeight × ซูม × ความละเอียดจอ
   */
  private sheetPixels(s: IdleSheet): [number, number] | undefined {
    if (NPC_SHEET_FULL) return undefined;
    const rows = Math.ceil(s.frames / s.columns);
    const fullW = s.columns * s.cell[0];
    const fullH = rows * s.cell[1];
    const k = Math.min(1, (s.worldHeight * this.scale() * NPC_SHEET_MULT) / s.cell[1]);
    if (k >= 1) return undefined;
    return [Math.max(1, Math.round(fullW * k)), Math.max(1, Math.round(fullH * k))];
  }

  /**
   * ซูมเข้าแล้วภาพที่ถอดไว้หยาบกว่าสเกลที่ต้องใช้ (scale() = ระดับปลายทางปัดขึ้น 100/125/150%): ถอดใหม่
   * ภาพเดิมยังวาดอยู่จนภาพใหม่เสร็จ (ไม่กระพริบเป็นภาพรอง) · ซูมออกไม่ถอดใหม่ · ภาพรองของพื้นไม่ถอดใหม่ · ลูกทีม ก รอบ 9
   */
  private wantsSharper(file: string, e: Entry, worldW?: number, worldH?: number): boolean {
    return !!(e.bitmap && e.k !== undefined && worldW && worldH && file !== this.groundPicture && e.k < this.scale() - 1e-6);
  }

  /** เริ่มโหลดภาพที่สำคัญที่สุดในคิวจนเต็มจำนวนที่โหลดพร้อมกันได้ */
  private pump(): void {
    while (this.pending.size < MAX_INFLIGHT && this.queue.size > 0 && !this.disposed && !this.leaving) {
      const best = this.pick();
      if (best === undefined) return;
      const q = this.queue.get(best)!;
      this.queue.delete(best);
      const at = performance.now();
      this.startedPri.set(best, { pri: q.pri, at });
      if (this.focus && this.bandUntil === undefined && this.bandFiles?.has(best)) this.bandUntil = at + COVER_BAND_WAIT_MS;
      this.start(best, q.w, q.h, q.pri, q.px);
    }
  }

  /**
   * ไฟล์ที่ควรเริ่มต่อไป: ไฟล์ในจอ ภาพพื้นรวม และเงา ตามลำดับความสำคัญก่อนเสมอ
   * (G9.78 1.1) ไฟล์รอบจอ: rank น้อยก่อน (ใกล้กล้อง · เดินอยู่ = เฉพาะด้านที่เดินไป ด้านอื่นรอจนหยุดเดิน ดู requestView)
   * ไม่เกิน RING_SLOTS ไฟล์ ไม่เริ่มระหว่างไฟล์ในจอยังโหลด (ไม่เกิน RING_INVIEW_HOLD_MS) และไม่เริ่มใน RING_OPEN_WAIT_MS แรกหลังจอโหลดเปิด
   */
  private pick(): string | undefined {
    let best: string | undefined;
    let bestPri = Infinity;
    let ring: string | undefined;
    let ringKey = Infinity;
    let ringPri = Infinity;
    for (const [file, q] of this.queue) {
      if (this.held(file, q.pri)) continue;
      if (q.pri < PRI.tileNear) {
        if (q.pri < bestPri) {
          bestPri = q.pri;
          best = file;
        }
        continue;
      }
      const key = q.rank ?? Number.MAX_VALUE;
      if (key === Infinity) continue;
      if (key < ringKey || (key === ringKey && q.pri < ringPri)) {
        ring = file;
        ringKey = key;
        ringPri = q.pri;
      }
    }
    if (best !== undefined) return best;
    const now = performance.now();
    if (ring === undefined || this.ringFrom > now) return undefined;
    let ringBusy = 0;
    for (const file of this.pending.keys()) {
      const s = this.startedPri.get(file);
      if (!s) continue;
      // (G9.80 ต่อ) จอแรก: แถบรอบจอรอจนของในจอโหลดเสร็จทุกไฟล์ ไม่มีกำหนด 15 วินาที (จอแรกมีเพดานของมันเอง)
      if ((s.pri === PRI.tileInView || s.pri === PRI.spriteInView) && (this.entry || now - s.at < RING_INVIEW_HOLD_MS)) return undefined;
      if (s.pri >= PRI.tileNear) ringBusy++;
    }
    return ringBusy < RING_SLOTS ? ring : undefined;
  }

  /** โหลดจริง ย่อให้เท่าขนาดที่แสดง × ความละเอียดจอ */
  private start(file: string, worldW: number | undefined, worldH: number | undefined, pri: number, px?: [number, number]): void {
    const ticket = ++this.ticket;
    this.pending.set(file, ticket);
    this.bytesIn?.delete(file);
    this.stat.loads += 1;
    const k = this.scale();
    const ac = new AbortController();
    this.aborts.set(file, ac);
    void (async () => {
      try {
        const opts: ImageBitmapOptions = px
          ? { resizeWidth: px[0], resizeHeight: px[1], resizeQuality: "high" }
          : worldW && worldH
            ? { resizeWidth: Math.max(1, Math.round(worldW * k)), resizeHeight: Math.max(1, Math.round(worldH * k)), resizeQuality: "high" }
            : {};
        // ย่อ/ขยายตอนถอดรหัสทำนอกเธรดหลัก (ตัวเลือกเดียวกับเดิม ภาพเหมือนเดิม)
        const onBytes = (loaded: number, total: number): void => {
          if (this.pending.get(file) !== ticket) return;
          this.partial.set(file, Math.min(0.95, loaded / total));
          // (G9.88 ต่อ 4) ไบต์ครบ: เหลือแต่ถอดรหัส ช่องเน็ตของไฟล์นี้ว่างให้ไฟล์ที่เหลือ (REST_SLOTS)
          if (total > 0 && loaded >= total) (this.bytesIn ??= new Set()).add(file);
        };
        const decoder = sharedBitmapDecoder();
        const url = absoluteUrl(this.urlOf(file));
        // (G9.86 · หัวหน้าสั่ง) ภาพรองของพื้นที่เป็นไฟล์เดียวกับมินิแมป (v71 town-01.webp 1.16 MB): ดาวน์โหลดร่วมกับ HUD ครั้งเดียว
        // แล้วส่งไบต์ไปถอดรหัสในเธรดถอดรหัส · ยกเลิกของเราไม่หยุดดาวน์โหลดที่มินิแมปยังรอ
        const bitmap =
          file === this.groundPicture && file === mapPicture(this.layout.id)
            ? await decoder.decodeBlob(
                await sharedBytes(url, ac.signal, (loaded, total) => {
                  decoder.heard();
                  onBytes(loaded, total);
                }, "high"),
                opts,
                ac.signal,
              )
            : await decoder.decode(url, opts, pri <= PRI.minimap ? "high" : "low", ac.signal, onBytes);
        if (this.disposed || this.pending.get(file) !== ticket) {
          bitmap.close();
          return;
        }
        const old = this.cache.get(file);
        this.cache.set(file, { bitmap, bytes: bitmap.width * bitmap.height * 4, ...(!px && worldW && worldH ? { k } : {}) });
        if (old?.bitmap) {
          old.bitmap.close();
          this.stat.redecodes += 1;
        }
        this.retries?.delete(file);
        if (this.loadedAt.length < 200) this.loadedAt.push({ file, ms: Math.round(performance.now() - this.bornAt) });
      } catch (err) {
        if (ac.signal.aborted) return; // ยกเลิกเอง (ห่างกล้องแล้ว หรือย้ายแมพ) ไม่ใช่โหลดพลาด
        console.warn("[map-art] โหลดภาพไม่ได้", file, err);
        this.stat.failures += 1;
        // ถอดใหม่ให้คมไม่สำเร็จ: ใช้ภาพเดิมต่อ ไม่ลองซ้ำที่สเกลนี้
        const old = this.cache.get(file);
        if (old?.bitmap) old.k = k;
        else if (this.pending.get(file) === ticket) {
          this.cache.set(file, { failed: true, bytes: 0 });
          this.noteFail(file);
        }
      } finally {
        if (this.aborts.get(file) === ac) this.aborts.delete(file);
        if (this.pending.get(file) === ticket) {
          this.pending.delete(file);
          this.partial.delete(file);
          this.bytesIn?.delete(file);
        }
        this.pump();
      }
    })();
  }

  private release(file: string): void {
    const e = this.cache.get(file);
    if (e) {
      e.bitmap?.close();
      this.cache.delete(file);
      this.stat.releases += 1;
    }
    this.aborts.get(file)?.abort();
    this.aborts.delete(file);
    this.pending.delete(file);
    this.partial.delete(file);
    this.bytesIn?.delete(file);
    this.queue.delete(file);
  }

  private bitmap(file: string): ImageBitmap | undefined {
    return this.cache.get(file)?.bitmap;
  }

  /** เรียกทุกเฟรมก่อนวาด: ขอภาพที่จะเข้ากล้อง และคืนภาพที่ห่างไปแล้ว */
  update(view: Rect): void {
    this.retryDue();
    const m = this.manifest;
    if (!m) return;
    if (this.layout.paintedInGround) return;
    this.view = view;
    // (G9.78) ไล่ขอทั้งเฟรมก่อนแล้วเริ่มโหลดทีเดียวตามลำดับความสำคัญ
    // เดิมขอทีละไฟล์แล้วเริ่มทันที: 6 ช่องแรกได้ไฟล์ตามลำดับใน manifest (ชิ้นพื้นเรียงจากแถวบน)
    // ชิ้นพื้นแถวเหนือจอ (ยังไม่เห็น) จึงได้ช่องก่อนชิ้นในจอ (ทุ่ง 1.6 Mbps: ชิ้นในจอรอช่อง 2–11 วินาที)
    // ความสำคัญคิดใหม่ทุกเฟรม: ไฟล์ที่เฟรมก่อนอยู่ในจอแต่ตอนนี้ไม่อยู่ ไม่ได้ลำดับในจอค้างไว้
    // (G9.78 1.1) ทิศที่กล้องเลื่อน (ตามตัวเราที่เดิน): เรียงไฟล์รอบจอด้านที่เดินไปก่อน · นิ่ง 30 เฟรม = ยืน
    const cx = view.x + view.width / 2;
    const cy = view.y + view.height / 2;
    if (this.lastCentre) {
      const dx = cx - this.lastCentre.x;
      const dy = cy - this.lastCentre.y;
      const d = Math.hypot(dx, dy);
      if (d > 200) {
        // กล้องกระโดด (ย้ายแมพ วาร์ป centerOn) ไม่ใช่การเดิน
        this.heading = undefined;
        this.stillFrames = 0;
      } else if (d > 0.3) {
        this.heading = { x: dx / d, y: dy / d };
        this.stillFrames = 0;
      } else if (++this.stillFrames > 30) this.heading = undefined;
    }
    this.lastCentre = { x: cx, y: cy };
    // (G18.87) วางแผนใหม่เฉพาะเมื่อผลอาจเปลี่ยน (view-plan-gate.ts): ระหว่างนั้นคิว ลำดับ และ frameNeed ของแผนก่อนใช้ต่อ
    const gate = (this.planGate ??= new ViewPlanGate());
    if (gate.due(view, this.scale(), this.heading, this.filesKey())) {
      this.stat.plans += 1;
      for (const [file, q] of this.queue) {
        if (file === this.groundPicture || file === m.shadow.file) continue;
        q.pri = PRI.stale;
        q.rank = undefined;
      }
      this.frameNeed.clear();
      this.batching = true;
      try {
        this.requestView(m, view);
      } finally {
        this.batching = false;
      }
      for (const [file, q] of this.queue) if (q.pri === PRI.stale) this.queue.delete(file);
    }
    this.cutOffPath();
    this.pump();
    gate.settle(this.filesKey());
    // (G9.88) จอเปิดโดยยังไม่เคยเริ่มไฟล์ที่เหลือ (จอเปิดด้วยเพดานเวลาก่อนของในจอครบ): เริ่มเมื่อภาพรอบจอว่างแล้ว (picturesFree)
    if (!this.rest && !this.focus && this.picturesFree) this.beginRest();
    this.pumpRest();
  }

  /**
   * (G9.80 ต่อ 5 · หัวหน้าสั่ง) เดินอยู่หลังจอเปิด และมีไฟล์ในจอหรือด้านที่เดินไปรอ/กำลังโหลด: ไฟล์ที่กำลังโหลดแต่ไม่อยู่ในจอ
   * และไม่อยู่ทางที่เดินไป (frameNeed Infinity หรือไม่ได้ขอเฟรมนี้) ยกเลิก ไม่ให้กินเน็ตของไฟล์บนทาง
   * เบรก: ไม่ยกเลิกไฟล์ที่มาเกิน CUT_MAX_PART · ไฟล์เดียวยกเลิกได้ครั้งเดียว · ไม่ยกเลิกภาพพื้นรวมและเงา
   * ไฟล์ที่ยกเลิกกลับเข้าคิวเองเมื่อเข้าใกล้กล้องอีก (ด้านหลังระหว่างเดิน = rank Infinity เริ่มเมื่อหยุดเดิน ดู pick)
   */
  private cutOffPath(): void {
    if (!this.heading || this.focus || this.leaving || this.disposed || this.pending.size === 0) return;
    const shadow = this.manifest?.shadow.file;
    const keep = (f: string): boolean => f === this.groundPicture || f === shadow;
    let wanted = false;
    for (const [file, q] of this.queue) {
      if (keep(file) || this.held(file, q.pri)) continue;
      if (q.pri < PRI.tileNear || (q.rank !== undefined && q.rank !== Infinity)) {
        wanted = true;
        break;
      }
    }
    if (!wanted) {
      for (const file of this.pending.keys()) {
        const need = this.frameNeed.get(file);
        if (!keep(file) && need !== undefined && need !== Infinity) {
          wanted = true;
          break;
        }
      }
    }
    if (!wanted) return;
    for (const file of [...this.pending.keys()]) {
      if (keep(file) || this.cutOnce.has(file)) continue;
      const need = this.frameNeed.get(file);
      if (need !== undefined && need !== Infinity) continue;
      if ((this.partial.get(file) ?? 0) >= CUT_MAX_PART) continue;
      this.cutOnce.add(file);
      this.aborts.get(file)?.abort();
      this.aborts.delete(file);
      this.pending.delete(file);
      this.partial.delete(file);
      this.startedPri.delete(file);
    }
  }

  /** (G18.87) ไฟล์ที่มี/กำลังโหลด/รอคิว: เปลี่ยนระหว่างเฟรม (ไฟล์เสร็จ พลาด หรือถูกคืน) = วางแผนใหม่ */
  private filesKey(): number {
    return this.cache.size * 1_000_000 + this.pending.size * 1_000 + this.queue.size;
  }

  /** (G9.80 ต่อ 5) จำนวนไฟล์ที่ยกเลิกระหว่างเดิน (ตัววัด) */
  get cutFiles(): number {
    return this.cutOnce.size;
  }

  /**
   * (G9.80 ต่อ 5) ไฟล์ในจอยังไม่มา (รอคิวหรือกำลังโหลด · ไม่นับภาพพื้นรวม เงา และไฟล์ที่ยังรอจอเปิด):
   * ภาพที่ปล่อยแล้ว (หน้าต่าง หมวก ชุดหน้าตัวละคร ภาพแมพ) รอช่อง ดู board-picture.ts setLineBusy
   */
  get viewLoading(): boolean {
    const shadow = this.manifest?.shadow.file;
    for (const [file, q] of this.queue) if (q.pri < PRI.tileNear && file !== this.groundPicture && file !== shadow && !this.held(file, q.pri)) return true;
    for (const file of this.pending.keys()) if (this.frameNeed.get(file) === 0 && file !== this.groundPicture && file !== shadow) return true;
    return false;
  }

  /** (G9.78) ส่วนขอ/คืนไฟล์ของ update() (ไม่เริ่มโหลดเอง) */
  private requestView(m: Manifest, view: Rect): void {
    // (G9.78 1.1) ลำดับไฟล์รอบจอ: ห่างกล้องน้อยก่อน (ระยะเท่ากัน = ชิ้นพื้นก่อน ดู pick) · เดินอยู่ = เฉพาะไฟล์ที่กล้องจะไปถึงถ้าเดินต่อ
    // (ในกรอบกล้องที่เลื่อนไป PRELOAD_PAD ตามทิศที่เดิน) ไฟล์ด้านหลัง/ด้านข้าง = Infinity (รอจนหยุดเดิน)
    const h = this.heading;
    const ahead = h
      ? { x: Math.min(view.x, view.x + h.x * PRELOAD_PAD), y: Math.min(view.y, view.y + h.y * PRELOAD_PAD), width: view.width + Math.abs(h.x) * PRELOAD_PAD, height: view.height + Math.abs(h.y) * PRELOAD_PAD }
      : undefined;
    const gapOf = (x0: number, y0: number, x1: number, y1: number): number => {
      const gx = Math.max(0, view.x - x1, x0 - (view.x + view.width));
      const gy = Math.max(0, view.y - y1, y0 - (view.y + view.height));
      return Math.hypot(gx, gy);
    };
    const rankOf = (x0: number, y0: number, x1: number, y1: number): number =>
      ahead && !intersects(ahead, x0, y0, x1, y1) ? Infinity : gapOf(x0, y0, x1, y1);
    const band = new Set<string>();
    this.bandFiles = band;
    for (const t of m.tiles) {
      const x1 = t.x + t.worldWidth;
      const y1 = t.y + t.worldHeight;
      if (intersects(view, t.x, t.y, x1, y1)) this.request(t.file, t.worldWidth, t.worldHeight, PRI.tileInView);
      else if (intersects(view, t.x, t.y, x1, y1, PRELOAD_PAD)) {
        if (gapOf(t.x, t.y, x1, y1) <= COVER_BAND_PX) band.add(t.file);
        this.request(t.file, t.worldWidth, t.worldHeight, PRI.tileNear, undefined, rankOf(t.x, t.y, x1, y1));
      }
      else if (!intersects(view, t.x, t.y, x1, y1, RELEASE_PAD) && (this.cache.has(t.file) || this.pending.has(t.file) || this.queue.has(t.file))) this.release(t.file);
    }
    // ภาพของประกอบ: ใช้ไฟล์ร่วมกันหลายชิ้น ขอเมื่อมีชิ้นไหนเข้าใกล้กล้อง คืนเมื่อไม่มีชิ้นไหนอยู่ใกล้เลย
    const seen = new Set<string>();
    this.visibleFiles = seen;
    const near = new Set<string>();
    const keep = new Set<string>();
    for (const list of [this.water, this.deck, this.depth, this.actors]) {
      for (const o of list) {
        if (intersects(view, o.left, o.top, o.right, o.bottom)) seen.add(o.spec.file);
        else if (gapOf(o.left, o.top, o.right, o.bottom) <= COVER_BAND_PX) band.add(o.spec.file);
        if (intersects(view, o.left, o.top, o.right, o.bottom, PRELOAD_PAD)) near.add(o.spec.file);
        if (intersects(view, o.left, o.top, o.right, o.bottom, RELEASE_PAD)) keep.add(o.spec.file);
      }
    }
    // ไฟล์เดียววางหลายที่: มีชิ้นในจอ = นับเป็นของในจอ ไม่นับซ้ำในแถบรอบจอ
    for (const f of seen) band.delete(f);
    for (const list of [this.water, this.deck, this.depth, this.actors]) {
      for (const o of list) {
        if (!near.has(o.spec.file)) continue;
        const pri = seen.has(o.spec.file) ? PRI.spriteInView : PRI.spriteNear;
        // (G9.78 1.1) ชิ้นนี้อยู่ในระยะโหลดล่วงหน้า: ลำดับรอบจอของชิ้นนี้ (ไฟล์เดียวหลายชิ้น ใช้ชิ้นที่ใกล้ที่สุด) · ไกลกว่านั้นไม่นับ
        const rank =
          pri === PRI.spriteNear && intersects(view, o.left, o.top, o.right, o.bottom, PRELOAD_PAD) ? rankOf(o.left, o.top, o.right, o.bottom) : undefined;
        // แผ่นท่าพัก: ถอดทั้งแผ่นครั้งเดียว (ย่อเหลือ 2 เท่าของขนาดแสดง) ใช้ร่วมทุกคนแบบเดียวกัน
        if (o.anim) this.request(o.spec.file, undefined, undefined, pri, this.sheetPixels(o.anim.sheet), rank);
        else {
          const size = this.decodeSize.get(o.spec.file) ?? o.spec;
          // Keep large terrain cutouts at native resolution even at high zoom.
          if ((this.layout.id === "spirit-wreck-01" && size.file==="props/ship.webp") ||
              (this.layout.id === "moon-mirror-01" && size.file === "props/water.webp") ||
              (this.layout.id === "thunder-plateau-01" && size.file === "props/mesa.webp"))
            this.request(o.spec.file, undefined, undefined, pri, undefined, rank);
          else this.request(o.spec.file, size.worldWidth, size.worldHeight, pri, undefined, rank);
        }
      }
    }
    const spriteFiles = new Set([...Object.values(m.sprites), ...Object.values(m.cast ?? {})].map((s) => s.file));
    for (const f of this.sheetFiles) spriteFiles.add(f);
    for (const file of [...this.cache.keys(), ...this.pending.keys(), ...this.queue.keys()]) {
      if (spriteFiles.has(file) && !keep.has(file)) this.release(file);
    }
  }

  /** พื้น (พิกเซลโลก) ชิ้นที่ยังไม่มาวาดจากมินิแมปขยาย 4 เท่าไปก่อน */
  drawGround(ctx: CanvasRenderingContext2D, view: Rect): void {
    const m = this.manifest;
    if (!m) {
      ctx.fillStyle = "#6f8a4a";
      ctx.fillRect(view.x, view.y, view.width, view.height);
      return;
    }
    const under = this.bitmap(this.groundPicture);
    if (this.layout.paintedInGround) {
      this.stat.tilesShown = 1;
      this.stat.tilesFallback = under ? 0 : 1;
      this.tilesPartial = under ? 0 : (this.partial.get(this.groundPicture) ?? 0);
      this.failedTiles = this.cache.get(this.groundPicture)?.failed ? 1 : 0;
      this.groundBare = !under;
      if (under) ctx.drawImage(under, 0, 0, m.width, m.height);
      else {
        ctx.fillStyle = "#325846";
        ctx.fillRect(view.x, view.y, view.width, view.height);
      }
      return;
    }
    const ux = under ? under.width / m.width : 0;
    const uy = under ? under.height / m.height : 0;
    let shown = 0;
    let fallback = 0;
    let part = 0;
    let failed = 0;
    // Overlap by at least one screen pixel, even for a fractional camera or a zoomed-out review.
    const pad = m.groundPreview ? 0.6 / Math.max(0.2, Math.abs(ctx.getTransform().a))
      : this.layout.id === "hollowwood-01" ? 0.8 : 0.25;
    for (const t of m.tiles) {
      if (!intersects(view, t.x, t.y, t.x + t.worldWidth, t.y + t.worldHeight)) continue;
      shown += 1;
      const tex = this.bitmap(t.file);
      if (tex) ctx.drawImage(tex, t.x - pad, t.y - pad, t.worldWidth + 2*pad, t.worldHeight + 2*pad);
      else {
        fallback += 1;
        part += this.partial.get(t.file) ?? 0;
        if (this.cache.get(t.file)?.failed) failed += 1;
        if (under) ctx.drawImage(under, t.x * ux, t.y * uy, t.worldWidth * ux, t.worldHeight * uy, t.x, t.y, t.worldWidth, t.worldHeight);
        else {
          ctx.fillStyle = "#6f8a4a";
          ctx.fillRect(t.x, t.y, t.worldWidth, t.worldHeight);
        }
      }
    }
    this.stat.tilesShown = shown;
    this.stat.tilesFallback = fallback;
    this.tilesPartial = part;
    this.failedTiles = failed;
    // พื้นในจอยังเป็นสีเรียบอยู่บางชิ้น (ไม่มีทั้งชิ้นจริงและมินิแมป): ยังไม่วาดเงา ไม่ให้เห็นเงาลอยบนพื้นเขียว
    this.groundBare = fallback > 0 && !under;
    this.stat.propsDrawn = 0;
    this.stat.propsWaiting = 0;
  }

  /** ชั้นแบนที่อยู่ใต้ตัวละครทั้งหมด: น้ำ → เงาของประกอบ → สะพาน */
  drawFlat(ctx: CanvasRenderingContext2D, view: Rect): void {
    const m = this.manifest;
    if (!m) return;
    for (const o of this.water) this.drawSprite(ctx, o, view, 1);
    const shade = this.bitmap(m.shadow.file);
    if (shade && !this.groundBare) {
      for (const o of [...this.depth, ...this.actors]) {
        const s = o.spec.shadow;
        if (!s || !intersects(view, o.p.x - s[0], o.p.y - s[1], o.p.x + s[0], o.p.y + s[1])) continue;
        ctx.drawImage(shade, o.p.x - s[0], o.p.y - s[1], s[0] * 2, s[1] * 2);
      }
    }
    for (const o of this.deck) this.drawSprite(ctx, o, view, 1);
    if(this.layout.id==="cloudwing-ridge-01") cloudwingWeather(ctx,view,CALM?0:performance.now()/1000,CALM);
    if(this.layout.id==="whitecrown-glacier-01") winterSnow(ctx,view,CALM?0:performance.now()/1000,CALM,1.6);
    if(this.layout.id==="winterstorm-pass-01") {
      const t=CALM?0:performance.now()/1000;
      winterSnow(ctx,view,t,CALM);winterLightning(ctx,view,t);
    }
    if(this.layout.id==="shadowveil-pavilion-01") shadowMist(ctx,view,CALM?0:performance.now()/1000);
    if(this.layout.id==="frostglass-basin-01") saltWind(ctx,view,CALM?0:performance.now()/1000);
    if(this.layout.id==="spirit-wreck-01") drift(ctx,view,CALM?0:performance.now()/1000);
  }

  /**
   * ของที่เรียงลึกกับตัวละคร (พิกเซลโลก) เรียงตาม y ที่โคนแล้ว
   * focus = เท้าตัวเรา ใช้ทำให้ของที่บังตัวเราโปร่งลง (ค่อย ๆ จางเข้าออก)
   */
  depthSortables(view: Rect, focus: { x: number; y: number } | undefined, nowMs: number): Array<{ y: number; draw: (ctx: CanvasRenderingContext2D) => void }> {
    const out: Array<{ y: number; draw: (ctx: CanvasRenderingContext2D) => void }> = [];
    if (!this.manifest) return out;
    if (this.layout.paintedInGround) {
      const m = this.manifest, ground = this.bitmap(this.groundPicture);
      if (!ground) return out;
      // Repaint just the foreground silhouettes, sorted at the object's feet.
      // Keep the local player readable beneath foliage and behind the tower.
      const cover = (x:number, y:number, half:number, height:number, outline?: Path2D) => {
        if (!intersects(view,x-half,y-height,x+half,y,12)) return;
        const mask = outline ?? new Path2D();
        if (!outline) {
          mask.ellipse(x,y-height*.66,half,height*.34,0,0,Math.PI*2);
          mask.rect(x-half*.12,y-height*.4,half*.24,height*.4);
        }
        out.push({ y, draw: ctx => {
          ctx.save();
          ctx.clip(mask);
          if (focus && focus.y < y && focus.y > y-height && Math.abs(focus.x-x)<half+32) ctx.globalAlpha *= .38;
          ctx.drawImage(ground,0,0,m.width,m.height);
          ctx.restore();
        }});
      };
      for (const c of m.canopies ?? []) cover(...c);
      for (const {feet, outline} of m.covers ?? []) {
        const xs = outline.map(([x]) => x);
        const left = Math.min(...xs), right = Math.max(...xs);
        const mask = new Path2D();
        outline.forEach(([x,y], i) => i ? mask.lineTo(x,y) : mask.moveTo(x,y));
        mask.closePath();
        cover((left+right)/2, feet, (right-left)/2, feet-Math.min(...outline.map(([,y]) => y)), mask);
      }
      if (this.layout.id === "watchtower-01") {
        const tower = new Path2D("M872 1500 L916 979 L884 973 L886 823 L1084 578 L1274 824 L1276 983 L1230 986 L1250 1220 L1465 1149 L1560 1233 L1548 1500 Z");
        cover(1210,1500,352,930,tower);
      }
      return out;
    }
    const dt = Math.min(0.1, Math.max(0, (nowMs - this.lastFadeAt) / 1000));
    this.lastFadeAt = nowMs;
    const step = dt * 6;
    const mine = this.layout.id === "ironwhorl-quarry-01";
    for (const placed of this.depth) {
      let o=placed;
      if(mine && placed.spec.file==="props/cart.webp"){
        const {dx,dy}=cartOffset(nowMs,CALM);
        o={...placed,p:{...placed.p,x:placed.p.x+dx,y:placed.p.y+dy},
          left:placed.left+dx-45,right:placed.right+dx+45,top:placed.top+dy-45,bottom:placed.bottom+dy+45};
      }
      if (!intersects(view, o.left, o.top, o.right, o.bottom, 12)) {
        this.fade.delete(o.index);
        continue;
      }
      const canopy = o.spec.canopyAlpha;
      const covers =
        focus !== undefined &&
        o.p.y > focus.y &&
        (canopy !== undefined
          ? focus.y >= o.top && focus.x >= o.left && focus.x <= o.right
          : this.fadeV69
          ? o.p.y - focus.y < o.ay &&
            Math.abs(o.p.x - focus.x) < o.spec.worldWidth * 0.47 &&
            !(o.p.id === "gate" && Math.abs(focus.x - o.p.x) < 100 && focus.y > o.p.y - 50)
          : o.p.y - focus.y < o.spec.worldHeight * 0.87 && Math.abs(o.p.x - focus.x) < o.spec.worldWidth * 0.4);
      const faded = this.fadeV69 ? (o.spec.worldWidth > V69_WIDE ? V69_FADE_WIDE : V69_FADE_SMALL) : FADE_ALPHA;
      const target = covers ? (canopy ?? faded) : 1;
      const prev = this.fade.get(o.index) ?? target;
      const alpha = prev < target ? Math.min(target, prev + step) : Math.max(target, prev - step);
      if (alpha >= 1) this.fade.delete(o.index);
      else this.fade.set(o.index, alpha);
      out.push({ y: o.p.y, draw: (ctx) => this.drawSprite(ctx, o, view, alpha) });
    }
    const t = nowMs / 1000;
    this.frameStat = [];
    for (const o of this.actors) {
      if (!intersects(view, o.left, o.top, o.right, o.bottom, 12)) continue;
      const frame = o.anim && !CALM ? idleFrameAt(t, o.anim.sheet, o.anim.phase) : 0;
      if (o.anim && this.frameStat.length < 60) this.frameStat.push(frame);
      out.push({ y: o.p.y, draw: (ctx) => this.drawSprite(ctx, o, view, 1, frame) });
    }
    return out;
  }

  /**
   * ภาพผู้พูดของคนที่ยืนตรงจุดนี้ (ไม่เกิน 4 พิกเซล) · ยังไม่มีก็เริ่มตัดจากเฟรม 0 ของแผ่นท่าพักความละเอียดเต็ม
   * คืน "loading" ระหว่างเตรียม · ไม่มีคนยืนตรงจุด/ไม่มีแผ่น = undefined
   */
  speakerArt(at: { x: number; y: number }): SpeakerArt | "loading" | undefined {
    let actor: PlacedProp | undefined;
    for (const o of this.actors) if (Math.hypot(o.p.x - at.x, o.p.y - at.y) <= SPEAKER_MATCH) actor = o;
    const sheet = actor?.anim?.sheet;
    if (!this.manifest) return "loading";
    if (!actor || !sheet) return undefined;
    const have = this.portraits.get(sheet.id);
    if (have instanceof ImageBitmap) return { sprite: sheet.id, flip: actor.p.flip === true, image: have };
    if (have === "failed") return undefined;
    if (!have) this.cutPortrait(sheet);
    return "loading";
  }

  /**
   * ตัดภาพนิ่งจากเฟรม 0 ของแผ่น (ไฟล์มาจากแคชของเบราว์เซอร์ที่โหลดไว้ตอนวาดฉาก) ถอดรหัสนอกเธรดหลัก
   * ชุด V81: โหลดไฟล์ภาพคุยของแบบนั้นทั้งภาพแทน (ไม่ตัดจากแผ่นย่อ ไม่แตะแผ่น v71) · ไม่มีไฟล์ = ไม่มีภาพคุย
   */
  private cutPortrait(sheet: IdleSheet): void {
    this.portraits.set(sheet.id, "loading");
    const lite = this.lite;
    void (async () => {
      try {
        let bitmap: ImageBitmap;
        if (lite) {
          const face = await litePortraitBitmap(lite, sheet.id);
          if (!face) throw new Error(`ชุด V81 ไม่มีภาพคุยของ ${sheet.id}`);
          bitmap = face;
        } else {
          // ไฟล์เดียวกับแผ่นท่าพักที่โหลดแล้ว ใช้จากแคชของเบราว์เซอร์
          const r = stillRect(sheet);
          const res = await fetch(versionedArt(NPC_ART + sheet.file), { cache: "force-cache" });
          if (!res.ok) throw new Error(`${sheet.file} ${res.status}`);
          bitmap = await createImageBitmap(await res.blob(), r.sx, r.sy, r.sw, r.sh);
        }
        if (this.disposed) {
          bitmap.close();
          return;
        }
        this.portraits.set(sheet.id, bitmap);
      } catch (err) {
        console.warn("[map-art] ตัดภาพผู้พูดไม่ได้", sheet.id, err);
        if (!this.disposed) this.portraits.set(sheet.id, "failed");
      }
    })();
  }

  /** (G10.87) ของที่จุดสำรวจของเควสจุดนี้ (ภาพแมพยังไม่มา = ยังไม่รู้) */
  surveySpot(pointId: string): SurveySpot | undefined {
    return this.surveys.find((s) => s.pointId === pointId);
  }

  /** ป้ายลอยของแมพนี้ตาม manifest (ยังไม่โหลด = ไม่มี) */
  get markers(): readonly MarkerSpec[] {
    return this.markerList;
  }

  /** จำนวนคนประกอบฉากในแมพนี้ */
  get actorCount(): number {
    return this.actors.length;
  }

  /** ลำดับภาพที่โหลดเสร็จ (ไว้ตรวจว่าพื้นมาก่อน) */
  loadOrder(): ReadonlyArray<{ file: string; ms: number }> {
    return this.loadedAt;
  }

  private drawSprite(ctx: CanvasRenderingContext2D, o: PlacedProp, view: Rect, alpha: number, frame = 0): void {
    const s = o.spec;
    const top = o.p.y - o.ay;
    const left = o.p.flip ? o.p.x - (s.worldWidth - o.ax) : o.p.x - o.ax;
    if (!s.spin && !intersects(view, left, top, left + s.worldWidth, top + s.worldHeight, 12)) return;
    const img = this.bitmap(s.file);
    if (!img) {
      this.stat.propsWaiting += 1;
      return;
    }
    this.stat.propsDrawn += 1;
    ctx.save();
    if (alpha < 1) ctx.globalAlpha = alpha;
    ctx.translate(o.p.x, o.p.y);
    const mine = this.layout.id === "ironwhorl-quarry-01";
    if(mine && s.file==="props/cart.webp"){
      ctx.rotate(railAngle);
      ctx.fillStyle="#28140869";
      ctx.beginPath();ctx.ellipse(0,3,s.worldWidth*.43,21,0,0,2*Math.PI);ctx.fill();
    }
    const plateau = this.layout.id === "thunder-plateau-01" && s.layer==="depth";
    const seconds = plateau ? performance.now()/1000 : 0;
    if (plateau && o.p.id.startsWith("shard-")) floatShard(ctx,o.p.x,seconds);
    if (o.p.flip) ctx.scale(-1, 1);
    if (s.spin && !CALM) {
      const cx = s.worldWidth / 2 - o.ax;
      const cy = s.worldHeight / 2 - o.ay;
      ctx.translate(cx, cy);
      ctx.rotate(performance.now() * Math.PI / 14000);
      ctx.translate(-cx, -cy);
    }
    if (o.anim) {
      // แผ่นอาจถูกย่อตอนถอดรหัส: คิดกรอบเฟรมตามสัดส่วนแผ่นจริง
      const sheet = o.anim.sheet;
      const f = idleFrameRect(sheet, frame);
      const kx = img.width / (sheet.columns * sheet.cell[0]);
      const ky = img.height / (Math.ceil(sheet.frames / sheet.columns) * sheet.cell[1]);
      ctx.drawImage(img, f.sx * kx, f.sy * ky, f.sw * kx, f.sh * ky, -o.ax, -o.ay, s.worldWidth, s.worldHeight);
    } else ctx.drawImage(img, -o.ax, -o.ay, s.worldWidth, s.worldHeight);
    if(mine && s.file==="props/anvil.webp" && !CALM)paintSparks(ctx,s.worldHeight,performance.now());
    if(this.layout.id==="dawnsteam-gorge-01")paintDawnsteam(ctx,s.file,s.worldWidth,s.worldHeight,o.ax,o.ay,CALM?0:performance.now()/1000,CALM);
    if(this.layout.id==="whitecrown-glacier-01"&&!CALM)glacierGlint(ctx,s.file,s.worldWidth,s.worldHeight,o.ax,o.ay,performance.now()/1000);
    if(this.layout.id==="shadowveil-pavilion-01")paintShadow(ctx,s.file,s.worldWidth,s.worldHeight,o.ax,o.ay,CALM?0:performance.now()/1000);
    if(this.layout.id==="embercliff-flats-01")paintEmber(ctx,s.file,s.worldWidth,s.worldHeight,o.ax,o.ay,CALM?0:performance.now()/1000);
    if(this.layout.id==="frostglass-basin-01")paintFrost(ctx,s.file,o.p.x,s.worldWidth,s.worldHeight,o.ax,o.ay,CALM?0:performance.now()/1000);
    if(this.layout.id==="spirit-wreck-01" && s.layer==="depth")
      paintSpirit(ctx,s.file,o.p.x,s.worldWidth,s.worldHeight,o.ax,o.ay,CALM?0:performance.now()/1000);
    if (plateau) paintCharge(ctx,o.p.id,o.p.x,s.worldHeight,seconds);
    ctx.restore();
  }


  stats(): MapArtStats {
    const m = this.manifest;
    let tilesLoaded = 0;
    let tilesPending = 0;
    let bytes = 0;
    let images = 0;
    const tileFiles = new Set(this.layout.paintedInGround ? [this.groundPicture] : m?.tiles.map((t) => t.file) ?? []);
    let sheets = 0;
    let sheetBytes = 0;
    for (const [file, e] of this.cache) {
      bytes += e.bytes;
      if (this.sheetFiles.has(file) && e.bitmap) {
        sheets += 1;
        sheetBytes += e.bytes;
      }
      if (e.bitmap) images += 1;
      if (tileFiles.has(file) && e.bitmap) tilesLoaded += 1;
    }
    for (const file of [...this.pending.keys(), ...this.queue.keys()]) if (tileFiles.has(file)) tilesPending += 1;
    return {
      ready: this.ready,
      tilesShown: this.stat.tilesShown,
      tilesLoaded,
      tilesPending,
      tilesFallback: this.stat.tilesFallback,
      imagesLoaded: images,
      decodedMB: Math.round((bytes / 1048576) * 10) / 10,
      loads: this.stat.loads,
      releases: this.stat.releases,
      failures: this.stat.failures,
      redecodes: this.stat.redecodes,
      propsDrawn: this.stat.propsDrawn,
      propsWaiting: this.stat.propsWaiting,
      plans: this.stat.plans,
      propsFaded: this.fade.size,
      actors: this.actors.length,
      actorsAnimated: this.actors.filter((o) => o.anim).length,
      npcSheets: sheets,
      npcSet: this.lite ? (this.lite.status === "approved" ? "v81" : "v81-proposal") : this.idle ? "v71" : null,
      npcSheetMB: Math.round((sheetBytes / 1048576) * 10) / 10,
      npcSheetMode: NPC_SHEET_FULL ? "full" : "2x",
      portraits: [...this.portraits.values()].filter((p) => p instanceof ImageBitmap).length,
      npcFrames: this.frameStat,
      calm: CALM,
      decodes: { ...sharedBitmapDecoder().stat },
      ...(this.rest ? { rest: { done: this.rest.done.size, total: this.rest.total, inflight: this.rest.inflight.size } } : {}),
    };
  }
}

// ชุดภาพ UI v71 ที่เจ้าของอนุมัติแล้ว (13 ธ.ค. 2026) · เจ้าของไฟล์: ลูกทีม ค
// ไฟล์ภาพคัดโดยหัวหน้าด้วย tools/sync-visual-v71.mjs ไว้ที่ public/art/v71/{quest,map,npc}/ (Codex 1c06a2c)
// ตัวเลขในไฟล์นี้คัดจาก manifest.json ของแต่ละชุดตรงตัว (เทสต์ v71-art.test.ts อ่าน manifest จริงมาเทียบ)
// ภาพทุกชิ้นวาดไว้ 2 เท่าของขนาดแสดง: ขอบ 9-slice ในต้นฉบับ 96 = แสดง 48 พิกเซล UI
// สเปก: coord/quest-ui-v71.md, coord/map-ui-v71.md, coord/visual-handoff-v72.md (สาขา codex/visual-team-v71)

// import.meta.env มีเฉพาะตอนรันผ่าน Vite (เทสต์ node ไม่มี) ใช้ "/" แทน
import { versionedArt } from "../world/art-version.ts";
import { AMBER_OPEN, CAMP_OPEN, DAWNSTEAM_OPEN, CLOUDWING_OPEN, JADECRAG_OPEN, WHITE_CROWN_OPEN, WINTERSTORM_OPEN, SHADOW_OPEN, EMBER_OPEN, FROST_OPEN, SPIRIT_OPEN, IRON_OPEN, THUNDER_OPEN, MOON_OPEN, WIND_OPEN, POLLEN_OPEN, WILDWOOD_OPEN, SUN_OPEN, PLUM_OPEN, PINES_OPEN, CRYSTAL_OPEN, HOLLOWWOOD_OPEN, MILL_OPEN, WEST_OPEN } from "@upclass/shared/data/west-access.ts";

const ROOT = `${import.meta.env?.BASE_URL ?? "/"}art/v71/`;
export const QUEST_ART = `${ROOT}quest/`;
export const MAP_UI_ART = `${ROOT}map/`;
export const NPC_ART = `${ROOT}npc/`;

/** ขอบ 9-slice ในพิกเซลต้นฉบับ: ซ้าย บน ขวา ล่าง */
export interface Slice {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export interface UiPiece {
  file: string;
  /** ขนาดต้นฉบับ */
  cell: readonly [number, number];
  /** ขนาดแสดงที่สเกล UI 100% */
  size: readonly [number, number];
  nineSlice?: Slice;
}

/** ชุดบทสนทนาและภารกิจของมะลิ (quest/manifest.json) */
export const QUEST_UI = {
  dialog: { file: "dialog.png", cell: [1280, 340], size: [640, 170], nineSlice: { left: 308, top: 110, right: 96, bottom: 128 } },
  next: { file: "next.png", cell: [240, 80], size: [120, 40], nineSlice: { left: 30, top: 23, right: 30, bottom: 23 } },
  nextHover: { file: "next-hover.png", cell: [240, 80], size: [120, 40], nineSlice: { left: 30, top: 23, right: 30, bottom: 23 } },
  nextPressed: { file: "next-pressed.png", cell: [240, 80], size: [120, 40], nineSlice: { left: 30, top: 23, right: 30, bottom: 23 } },
  board: { file: "quest-board.png", cell: [1120, 640], size: [560, 320], nineSlice: { left: 96, top: 120, right: 96, bottom: 116 } },
  row: { file: "quest-row.png", cell: [1040, 120], size: [520, 60], nineSlice: { left: 42, top: 30, right: 42, bottom: 30 } },
  tracker: { file: "tracker.png", cell: [588, 150], size: [294, 75], nineSlice: { left: 44, top: 42, right: 44, bottom: 42 } },
  stamp: { file: "stamp.png", cell: [64, 64], size: [32, 32] },
  check: { file: "check.png", cell: [56, 56], size: [28, 28] },
  keyE: { file: "key-e.png", cell: [56, 56], size: [28, 28] },
  close: { file: "close.png", cell: [64, 64], size: [32, 32] },
  crest: { file: "guild-crest.png", cell: [96, 96], size: [48, 48] },
  notice: { file: "notice.png", cell: [80, 80], size: [40, 40] },
  ledger: { file: "ledger.png", cell: [88, 88], size: [44, 44] },
  corner: { file: "corner.png", cell: [86, 86], size: [43, 43] },
} as const satisfies Record<string, UiPiece>;

/** ช่องภาพผู้พูดในกรอบบทพูด (portraitWindow พิกเซลต้นฉบับ: ซ้าย บน ขวา ล่าง) ยึดกลางล่าง */
export const DIALOG_PORTRAIT_WINDOW = [24, 25, 253, 290] as const;

/** ชุดแผนที่และการเดินทางของธาร (map/manifest.json) */
export const MAP_UI = {
  frame: { file: "frame.png", cell: [384, 384], size: [192, 192], nineSlice: { left: 96, top: 96, right: 96, bottom: 96 } },
  viewport: { file: "viewport.png", cell: [128, 128], size: [64, 64], nineSlice: { left: 24, top: 24, right: 24, bottom: 24 } },
  compass: { file: "compass.png", cell: [96, 96], size: [48, 48] },
  close: { file: "close.png", cell: [64, 64], size: [32, 32] },
  self: { file: "self.png", cell: [32, 32], size: [16, 16] },
  other: { file: "other.png", cell: [32, 32], size: [16, 16] },
  landmark: { file: "landmark.png", cell: [32, 32], size: [16, 16] },
  exit: { file: "exit.png", cell: [32, 32], size: [16, 16] },
  lock: { file: "lock.png", cell: [32, 32], size: [16, 16] },
  markLabel: { file: "mark-label.png", cell: [112, 58], size: [56, 29], nineSlice: { left: 23, top: 23, right: 23, bottom: 23 } },
  exitLabel: { file: "exit-label.png", cell: [112, 58], size: [56, 29], nineSlice: { left: 23, top: 23, right: 23, bottom: 23 } },
  closedLabel: { file: "closed-label.png", cell: [120, 48], size: [60, 24], nineSlice: { left: 20, top: 20, right: 20, bottom: 20 } },
  transfer: { file: "transfer.png", cell: [720, 200], size: [360, 100] },
  townBadge: { file: "town-01-badge.png", cell: [116, 116], size: [58, 58] },
  meadowBadge: { file: "meadow-01-badge.png", cell: [116, 116], size: [58, 58] },
} as const satisfies Record<string, UiPiece>;

/** ภาพแผนที่ทั้งแมพ WebP 1920 × 1080 (= โลก 7680 × 4320 หาร 4) ใช้ทั้งมินิแมป แผนที่ใหญ่ และภาพรองของพื้นตอนโหลด */
export const MAP_PICTURES: Readonly<Record<string, string>> = {
  "town-01": "town-01.webp",
  "meadow-01": PINES_OPEN ? "meadow-pines.webp" : "meadow-01.webp",
  // (แชมป์ G9.33) ป่าปิดอยู่ไม่มีภาพแผนที่ป่า · (G9.80) ภาพในรายการนี้โหลดเมื่อจอโหลดของแมพนั้นเปิดแล้ว ไม่โหลดล่วงหน้า
  ...(HOLLOWWOOD_OPEN ? { "hollowwood-01": PLUM_OPEN ? "hollowwood-plum.webp" : "hollowwood-01.webp" } : {}),
  // (แชมป์ G9.50) แมพใหม่ทั้งหกโหลดภาพแผนที่เฉพาะเมื่อเปิดสวิตช์ของแมพนั้น (west-access.ts) ภาพละราว 1 MB
  ...(WEST_OPEN ? { "forest-stairs-01": "forest-stairs-01.webp", "watchtower-01": "watchtower-01.webp" } : {}),
  ...(CAMP_OPEN ? { "caravan-camp-01": "caravan-camp-01.webp" } : {}),
  ...(MILL_OPEN ? { "windmill-bluff-01": "windmill-bluff-01.webp" } : {}),
  ...(AMBER_OPEN ? { "amber-root-01": "amber-root-01.webp" } : {}),
  ...(FROST_OPEN ? { "frostglass-basin-01": "frostglass-basin-01.webp" } : {}),
  ...(EMBER_OPEN ? { "embercliff-flats-01": "embercliff-flats-01.webp" } : {}),
  ...(SHADOW_OPEN ? { "shadowveil-pavilion-01": "shadowveil-pavilion-01.webp" } : {}),
  ...(WINTERSTORM_OPEN ? { "winterstorm-pass-01": "winterstorm-pass-01.webp" } : {}),
  ...(DAWNSTEAM_OPEN ? { "dawnsteam-gorge-01": "dawnsteam-gorge-01.webp" } : {}),
  ...(CLOUDWING_OPEN ? { "cloudwing-ridge-01": "cloudwing-ridge-01.webp" } : {}),
  ...(JADECRAG_OPEN ? { "jadecrag-valley-01": "jadecrag-valley-01.webp" } : {}),
  ...(WHITE_CROWN_OPEN ? { "whitecrown-glacier-01": "whitecrown-glacier-01.webp" } : {}),
  ...(SPIRIT_OPEN ? { "spirit-wreck-01": "spirit-wreck-01.webp" } : {}),
  ...(IRON_OPEN ? { "ironwhorl-quarry-01": "ironwhorl-quarry-01.webp" } : {}),
  ...(THUNDER_OPEN ? { "thunder-plateau-01": "thunder-plateau-01.webp" } : {}),
  ...(MOON_OPEN ? { "moon-mirror-01": "moon-mirror-01.webp" } : {}),
  ...(WIND_OPEN ? { "wind-rise-01": "wind-rise-01.webp" } : {}),
  ...(POLLEN_OPEN ? { "pollen-bells-01": "pollen-bells-01.webp" } : {}),
  ...(WILDWOOD_OPEN ? { "wildwood-01": "wildwood-01.webp" } : {}),
  ...(SUN_OPEN ? { "sun-ruins-01": "sun-ruins-01.webp" } : {}),
  ...(PLUM_OPEN ? { "plum-ridge-01": "plum-ridge-01.webp" } : {}),
  ...(PINES_OPEN ? { "bell-pines-01": "bell-pines-01.webp" } : {}),
  ...(CRYSTAL_OPEN ? { "crystal-cavern-01": "crystal-cavern-01.webp" } : {}),
};

/** ป้ายแมพบนการ์ดย้ายพื้นที่ */
export const MAP_BADGES: Readonly<Record<string, string>> = {
  "town-01": MAP_UI.townBadge.file,
  "meadow-01": MAP_UI.meadowBadge.file,
  "hollowwood-01": "../../hollowwood/rings.webp",
  "forest-stairs-01": MAP_UI.meadowBadge.file,
  "windmill-bluff-01": MAP_UI.meadowBadge.file,
  "frostglass-basin-01": MAP_UI.meadowBadge.file,
  "embercliff-flats-01": MAP_UI.meadowBadge.file,
  "shadowveil-pavilion-01": MAP_UI.meadowBadge.file,
  "winterstorm-pass-01": MAP_UI.meadowBadge.file,
  "dawnsteam-gorge-01": MAP_UI.meadowBadge.file,
  "cloudwing-ridge-01": MAP_UI.meadowBadge.file,
  "jadecrag-valley-01": MAP_UI.meadowBadge.file,
  "whitecrown-glacier-01": MAP_UI.meadowBadge.file,
  "spirit-wreck-01": MAP_UI.meadowBadge.file,
  "ironwhorl-quarry-01": MAP_UI.meadowBadge.file,
  "thunder-plateau-01": MAP_UI.meadowBadge.file,
  "moon-mirror-01": MAP_UI.meadowBadge.file,
  "wind-rise-01": MAP_UI.meadowBadge.file,
  "pollen-bells-01": MAP_UI.meadowBadge.file,
  "wildwood-01": MAP_UI.meadowBadge.file,
  "sun-ruins-01": MAP_UI.meadowBadge.file,
  "plum-ridge-01": MAP_UI.meadowBadge.file,
  "bell-pines-01": MAP_UI.meadowBadge.file,
  "crystal-cavern-01": MAP_UI.meadowBadge.file,
  "amber-root-01": MAP_UI.meadowBadge.file,
  "caravan-camp-01": MAP_UI.meadowBadge.file,
  "watchtower-01": MAP_UI.townBadge.file,
};

export function questArt(p: { file: string }): string {
  return QUEST_ART + p.file;
}

export function mapUiArt(p: { file: string }): string {
  return MAP_UI_ART + p.file;
}

/**
 * URL ภาพแผนที่ v71 ของแมพนี้ (ไม่มี = undefined)
 * (G9.88 ต่อ 2) มีรุ่นของโฟลเดอร์ (art-version.ts) · ที่อยู่เดียวกันทั้งพื้นแมพ (MapArt) และมินิแมป/แผนที่ใหญ่ (ดาวน์โหลดร่วมกัน)
 */
export function mapPicture(mapId: string): string | undefined {
  const file = MAP_PICTURES[mapId];
  return file ? versionedArt(MAP_UI_ART + file) : undefined;
}

/**
 * CSS border-image ของชิ้น 9-slice: ขอบแสดงครึ่งหนึ่งของต้นฉบับ ตรงกลางยืด
 * (เท่ากับที่เดโมของ Codex วาดลง canvas 2 เท่าแล้วยืดเฉพาะแถบกลาง)
 */
export function borderImage(url: string, s: Slice): string {
  return `url("${url}") ${s.top} ${s.right} ${s.bottom} ${s.left} fill / ${s.top / 2}px ${s.right / 2}px ${s.bottom / 2}px ${s.left / 2}px stretch`;
}

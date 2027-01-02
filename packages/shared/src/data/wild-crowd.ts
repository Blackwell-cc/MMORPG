import {SUN_SPECIES} from "./sun-monsters.ts";
import {RING_TYPES,RING_SPECIES} from "./moon-storm.ts";
import { jadecragPopulation } from "./jadecrag-population.ts";
import { PLUM_SPECIES, plumPopulation } from "./plum-ridge-monsters.ts";
import {PINE_TYPES,PINE_SPECIES} from "./pine-monsters.ts";
import { WIND_SPECIES, WIND_TYPES } from "./windward-monsters.ts";
import {PB40_SPECIES} from "./pb40-monsters.ts";
// (G6.79 แชมป์ ทีม H 24 ธ.ค. 2026) เจ้าของสั่ง 23 ธ.ค.: มอนครบทุกแมพที่เหลือ เยอะพอฟาร์มหลายสิบคน · หัวหน้าเลือกยืมมอนที่มีอยู่แล้ว
// (เจ้าของยังไม่ตอบข้อเสนอ ใช้เป็นค่าตั้งต้น อยู่บนสาขาจนกว่าเจ้าของรับ) · แมพที่ยังไม่มีมอนเลย (ห้อง EmptyHuntingField)
// ยืมเฉพาะชนิดที่มีภาพ ค่าสู้ และของดรอปในเกมแล้ว: แถว hollow.<ชนิด>.<เลเวล> ของ Codex หรือแถวเลเวลทุ่งใบอ่อน (meadow-levels.ts)
// ไม่วาดใหม่ ไม่ตั้งค่าใหม่ ไม่แก้ HP ดาเมจ EXP ของดรอป · ตัววางจุดเดียวกับ G6.76/G6.78 (field-crowd.ts planCrowd + habitatPick)
// ต่างจากแมพฟาร์มตรงที่ไม่มีจุดเดิมของ Codex: "ถิ่น" ของแต่ละชนิดตั้งเองจากภาพแมพ (น้ำใกล้บ่อ หินใกล้ซากหิน ...) ใช้เลือกชนิด
// และเลเวลเท่านั้น ไม่เกิดเป็นมอน · เลเวลต่ำฝั่งที่มาจากแมพเลเวลต่ำ (low) สูงขึ้นตามระยะ ไม่ออกนอกช่วงป้ายของแมพ
// รายการจุดคำนวณด้วย tools/farm-crowd-plan.mts <แมพ> แล้ววางเป็นค่าตายตัว (ไม่สุ่ม) · เกิดใหม่ 4 วินาที ไม่ทับผู้เล่นหรือของตก
// ห้องของแมพเหล่านี้มีเฉพาะตอนสวิตช์แมพเปิด (app.ts) · มอนประจำแมพของ Codex (G6.80) จะมาแทนทีละแมพ
import type { CollisionWorld } from "../rules/collision.ts";
import type { Point } from "../rules/geometry.ts";
import type { CrowdPlanInput, CrowdRules, CrowdSite } from "./field-crowd.ts";
import { FARM_BASE_RULES, FARM_CROWD_RESPAWN_MS, FARM_PACK_WANDER, FARM_SPOTS_PER_MONSTER, farmSiteDef, habitatPick, looseDef, looseSitesOf, type FarmOldSite } from "./farm-crowd.ts";
import { MEADOW_LEVEL_PROFILES } from "./meadow-levels.ts";
import { crystalPopulation } from "./crystal-monsters.generated.ts";
import { meadowSiteDef } from "./meadow-crowd.ts";
import { withLevelBreak, type MonsterTypeDef } from "./slime.ts";
import { WILD_PACKS } from "./wild-packs-data.ts";

/** ถิ่นของชนิดหนึ่ง (จุดอ้างอิง ไม่ใช่มอน): ชนิด เลเวลที่ถิ่นนี้ และตำแหน่งบนแมพ */
export type WildHabitat = FarmOldSite;

export interface WildCrowdMap {
  /** ป้ายเลเวลของแมพ (paint-meadow.ts) · ทุกจุดอยู่ในช่วงนี้ */
  band: readonly [number, number];
  /** ประตูที่ใช้นับ "เดินถึง" (ทุกประตูต้องเดินถึงจากประตูนี้) */
  entrance: string;
  /** จุดที่เลเวลต่ำสุด: ฝั่งที่มาจากแมพเลเวลต่ำ · ไกลออกไปเลเวลสูงขึ้น */
  low: Point;
  rules: CrowdRules;
  /** ที่วางได้ต่อมอน 1 ตัว (ไม่ใส่ = FARM_SPOTS_PER_MONSTER) · ตั้งให้รวมราว 100 ตัวในแมพพื้นโล่งมาก */
  spotsPerMonster?: number;
  habitats: readonly WildHabitat[];
  sites: readonly CrowdSite[];
  /**
   * (G6.79 ชุด 2) เส้นทางเดินจากภาพแมพ (พิกัดโลก) กับกลุ่มมอนตามทาง: ศูนย์กลางกลุ่มทุก every px ตามเส้นทาง
   * วางมอนเฉพาะในรัศมี radius จากศูนย์กลาง · แมพใหญ่ที่เพดาน 110 ตัวจะได้มอนเป็นกลุ่มเล็กเรียงตามทางเดิน
   * แทนการกระจายบางทั่วแมพ ผู้เล่นที่ล่าตามทางเห็นกลุ่มต่อไปเสมอ
   * (G6.111) ใช้กับจุดเดิม (seeds) เท่านั้น: ฝูงและตัวเดี่ยวกระจายทั่วแมพ
   */
  paths?: readonly (readonly Point[])[];
  patches?: { every: number; radius: number };
  /**
   * (G6.95 รอบ 3) มอนเป็นฝูง (wild-packs-data.ts): sites = ทุกตัวของฝูง · ตัวเดี่ยวและคู่อยู่ใน field-loose-data.ts
   * มอนในฝูงเดินเล่นไม่เกิน FARM_PACK_WANDER · ตัววางจุดแบบเดิม (tools/farm-crowd-plan.mts) ไม่ใช้กับแมพนี้แล้ว
   * seeds = จุดที่วางไว้ตอน G6.79 เก็บไว้อ้างอิง · (G6.111) ตัววางฝูงไม่ใช้แล้ว: วางใหม่จากถิ่น (habitats) ชนิดและช่วงเลเวลต่อโซนเหมือนเดิม
   */
  packed?: boolean;
  seeds?: readonly CrowdSite[];
}

/** (G6.95 รอบ 3) แมพว่างที่จัดฝูง: จุดเดิมเก็บเป็น seeds · ยังไม่มีฝูง (เครื่องมือกำลังคำนวณครั้งแรก) = จุดเดิมตามเดิม */
function packedWild(mapId: string, base: WildCrowdMap): WildCrowdMap {
  const packs = WILD_PACKS[mapId];
  if (!packs) return { ...base, seeds: base.sites };
  return { ...base, seeds: base.sites, sites: packs.flatMap((p) => p.members), packed: true };
}

/** เส้นทางที่ลากจากภาพรวมของแมพ (พิกเซลของภาพขนาด imageW × imageH) เป็นพิกัดโลก */
const traceOf = (width: number, height: number, imageW: number, imageH: number, lines: readonly (readonly (readonly [number, number])[])[]): Point[][] =>
  lines.map((line) => line.map(([px, py]) => ({ x: Math.round((px * width) / imageW), y: Math.round((py * height) / imageH) })));

/** ศูนย์กลางกลุ่มตามเส้นทาง: เดินไปตามแต่ละเส้น วางจุดแรกที่ every/2 แล้วทุก every px */
export function pathPatches(paths: readonly (readonly Point[])[], every: number): Point[] {
  const out: Point[] = [];
  for (const line of paths) {
    let next = every / 2;
    let walked = 0;
    for (let i = 1; i < line.length; i++) {
      const a = line[i - 1]!, b = line[i]!;
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      while (next <= walked + len) {
        const t = (next - walked) / Math.max(1, len);
        out.push({ x: Math.round(a.x + t * (b.x - a.x)), y: Math.round(a.y + t * (b.y - a.y)) });
        next += every;
      }
      walked += len;
    }
  }
  return out;
}

/** ที่วางได้ของแมพนี้: ที่วางได้ตามกติกาทั่วไป และอยู่ในกลุ่มตามทางถ้าแมพกำหนดไว้ */
export function wildOpen(map: Pick<WildCrowdMap, "paths" | "patches">, open: (p: Point) => boolean): (p: Point) => boolean {
  const { paths, patches } = map;
  if (!paths || !patches) return open;
  const centres = pathPatches(paths, patches.every);
  return (p) => open(p) && centres.some((c) => Math.hypot(p.x - c.x, p.y - c.y) <= patches.radius);
}

/** ถิ่นจากสัดส่วนภาพรวมของแมพ (u, v = 0–1 จากซ้ายบน) เป็นพิกัดโลก */
const habitatsOf = (width: number, height: number, rows: readonly (readonly [string, number, number, number])[]): WildHabitat[] =>
  rows.map(([key, level, u, v]) => ({ key, level, x: Math.round(u * width), y: Math.round(v * height) }));

// ถ้ำผลึก Lv 8–10 (5616 × 3159) · เข้าจากทุ่งใบอ่อนฝั่งตะวันตก · ช่วงนี้มีชนิดที่มีแถวเลเวลแค่ 4 ชนิด (ปู Lv 8 ด้วง กอบลิน เกาลัด Lv 10)
// ไม่ยืดชนิดอื่นออกนอกป้าย (แตนเริ่ม Lv 11) · ถ้ำเล็ก (ที่วางได้ 4,201 จุด): ความหนาแน่นทุ่งใบอ่อนได้ 67 ตัว จึงหนากว่าทุ่งราว 1.5 เท่า
const CRYSTAL_HABITATS = habitatsOf(5616, 3159, [
  ["acorn-beetle", 8, 0.18, 0.25], ["acorn-beetle", 9, 0.36, 0.22], // บ่อน้ำแร่ มอสเหนือ
  ["pebble-crab", 8, 0.2, 0.68], ["pebble-crab", 8, 0.3, 0.5], // ซากวิหาร หินตะวันตก
  ["rookie-goblin", 9, 0.65, 0.2], ["rookie-goblin", 10, 0.82, 0.3], // ค่ายนักสำรวจ
  ["thorn-chestnut", 10, 0.8, 0.72], ["thorn-chestnut", 10, 0.62, 0.85], ["thorn-chestnut", 10, 0.9, 0.55], // รากอำพัน ปลายตะวันออก
]);

// ทุ่งกระดิ่งเกสร Lv 8–12 (6208 × 3492) · ทุ่งดอกไม้ บ่อน้ำตะวันตกเฉียงเหนือ · แมพข้างเคียงเลเวลสูงกว่าทุกด้าน:
// ต่ำสุดฝั่งตะวันตก (ไกลทุกประตู) สูงขึ้นไปทางบันไดป่าฝั่งตะวันออก
const POLLEN_HABITATS = habitatsOf(6208, 3492, [
  ["acorn-beetle", 8, 0.1, 0.28], ["acorn-beetle", 9, 0.1, 0.75], // ดอกไม้ตะวันตก
  ["bank-finskip", 12, 0.3, 0.42], ["bank-finskip", 12, 0.2, 0.6], // ริมบ่อกระดิ่ง
  ["thorn-chestnut", 10, 0.4, 0.75], ["thorn-chestnut", 11, 0.55, 0.8], // ทุ่งใต้
  ["longwing-hornet", 11, 0.55, 0.28], ["longwing-hornet", 12, 0.7, 0.4], // ดงเกสรกลาง
  ["rookie-goblin", 12, 0.82, 0.2], ["rookie-goblin", 12, 0.85, 0.72], // ใกล้ทางบันไดป่า
]);

// เนินรวงลม Lv 10–14 (6528 × 3672) · เข้าจากทุ่งกระดิ่งเกสรทางใต้ สูงขึ้นไปทางซากนครทางเหนือ
const WIND_HABITATS = habitatsOf(6528, 3672, [
  ["thorn-chestnut", 10, 0.3, 0.82], ["thorn-chestnut", 11, 0.62, 0.85], // เนินใต้
  ["rookie-goblin", 11, 0.22, 0.66], ["rookie-goblin", 12, 0.12, 0.5], // ลานเข็มทิศ
  ["longwing-hornet", 12, 0.33, 0.33], ["longwing-hornet", 13, 0.42, 0.2], // หินระฆังลม
  ["log-grub", 13, 0.74, 0.55], ["log-grub", 14, 0.86, 0.35], // ต้นไม้ตะวันออก
  ["slate-pangolin", 14, 0.12, 0.15], ["slate-pangolin", 14, 0.55, 0.12], // แนวหินเหนือ
]);

// หุบสนระฆังเก่า Lv 11–15 (7680 × 4320) · เข้าจากหอคู่ของทุ่งใบอ่อน (ตะวันออกเฉียงใต้) สูงขึ้นไปทางตะวันตก
const PINES_HABITATS = habitatsOf(7680, 4320, [
  ["thorn-chestnut", 11, 0.72, 0.8], ["thorn-chestnut", 12, 0.55, 0.85], // หน้าหอคู่
  ["rookie-goblin", 12, 0.78, 0.3], ["rookie-goblin", 12, 0.9, 0.45], // กระท่อมคนตัดไม้
  ["log-grub", 13, 0.5, 0.55], ["log-grub", 14, 0.6, 0.35], // ดงสนกลาง
  ["bank-finskip", 13, 0.2, 0.62], ["bank-finskip", 14, 0.27, 0.72], // บ่อในดงไม้
  ["slate-pangolin", 14, 0.4, 0.15], ["slate-pangolin", 15, 0.25, 0.18], // หินแนวเหนือ
  ["maple-fang", 15, 0.08, 0.3], ["maple-fang", 15, 0.1, 0.8], // ป่าตะวันตก
]);

// แอ่งจันทร์สะท้อน Lv 12–16 (7680 × 4320) · ครึ่งตะวันตกเป็นแอ่งน้ำลึก · เข้าจากทุ่งกระดิ่งเกสรทางเหนือ สูงขึ้นไปทางบ่อผลึก
const MOON_HABITATS = habitatsOf(7680, 4320, [
  ["longwing-hornet", 12, 0.52, 0.15], ["longwing-hornet", 13, 0.65, 0.12], // โคมคู่ทางเหนือ
  ["bank-finskip", 13, 0.42, 0.48], ["bank-finskip", 14, 0.48, 0.8], // ริมแอ่ง
  ["log-grub", 14, 0.58, 0.5], ["log-grub", 14, 0.68, 0.38], // ต้นไม้กลาง
  ["stairs-ringtail-civet", 16, 0.8, 0.2], ["stairs-ringtail-civet", 16, 0.92, 0.35], // ซุ้มหินตะวันออกเฉียงเหนือ
  ["maple-fang", 15, 0.8, 0.5], ["maple-fang", 16, 0.9, 0.6], // ฝั่งตะวันออก
  ["slate-pangolin", 15, 0.75, 0.72], ["slate-pangolin", 16, 0.85, 0.82], // บ่อผลึก
]);

// เนินเหมยชายสน Lv 12–16 (7904 × 4446) · เข้าจากหุบสนระฆังเก่าทางตะวันออก สูงขึ้นไปทางซากนครทางตะวันตก
const PLUM_HABITATS = habitatsOf(7904, 4446, [
  ["thorn-chestnut", 12, 0.85, 0.28], ["thorn-chestnut", 12, 0.86, 0.75], // ทางสนตะวันออก
  ["rookie-goblin", 12, 0.7, 0.2], ["rookie-goblin", 12, 0.6, 0.12], // หมู่บ้าน
  ["longwing-hornet", 13, 0.75, 0.62], ["longwing-hornet", 13, 0.62, 0.72], // ราวตากเหมย
  ["log-grub", 14, 0.5, 0.55], ["log-grub", 14, 0.45, 0.3], // ดงสนกลาง
  ["maple-fang", 15, 0.15, 0.72], ["maple-fang", 16, 0.18, 0.6], // บ่อตะวันตกเฉียงใต้
  ["stairs-hidden-pear", 16, 0.32, 0.48], ["stairs-hidden-pear", 16, 0.25, 0.3], // ต้นเหมยใหญ่
]);

// ซากนครสุริยศิลา Lv 14–18 (7104 × 3996) · เข้าจากเนินเหมยชายสนทางตะวันออก สูงขึ้นไปทางป่าพฤกษาทางตะวันตก
const SUN_HABITATS = habitatsOf(7104, 3996, [
  ["log-grub", 14, 0.84, 0.28], ["log-grub", 15, 0.82, 0.72], // ประตูเหมยตะวันออก
  ["slate-pangolin", 15, 0.72, 0.2], ["slate-pangolin", 16, 0.7, 0.68], // ซุ้มศาลและรูปปั้นกวาง
  ["maple-fang", 16, 0.55, 0.15], ["maple-fang", 17, 0.45, 0.2], // ประตูสุริยะเหนือ
  ["stairs-ringtail-civet", 16, 0.55, 0.62], ["stairs-ringtail-civet", 17, 0.42, 0.75], // ซากใต้
  ["stairs-wavefin-viper", 17, 0.3, 0.62], ["stairs-wavefin-viper", 18, 0.2, 0.72], // บ่อศิลาตะวันตกเฉียงใต้
  ["stairs-gale-hawk", 18, 0.12, 0.25], ["stairs-gale-hawk", 18, 0.25, 0.15], // เศียรศิลา
]);

// ป่าพฤกษาบรรพกาล Lv 16–20 (10080 × 5670) · เข้าจากซากนครทางตะวันออก สูงขึ้นไปทางตะวันตก
const WILDWOOD_HABITATS = habitatsOf(10080, 5670, [
  ["maple-fang", 16, 0.86, 0.3], ["maple-fang", 17, 0.86, 0.75], // ซุ้มศิลาตะวันออก
  ["stairs-hidden-pear", 17, 0.72, 0.62], ["stairs-hidden-pear", 17, 0.62, 0.75], // รูปปั้นกวาง
  ["stairs-gale-hawk", 18, 0.75, 0.2], ["stairs-gale-hawk", 19, 0.6, 0.15], // เสาศิลาเหนือ
  ["stairs-wavefin-viper", 19, 0.2, 0.25], ["stairs-wavefin-viper", 19, 0.3, 0.2], // น้ำตกตะวันตกเฉียงเหนือ
  ["stairs-ember-squirrel", 20, 0.25, 0.7], ["stairs-ember-squirrel", 19, 0.4, 0.8], // ขอนเห็ด
  ["stairs-sunhorn-ram", 20, 0.07, 0.48], ["stairs-sunhorn-ram", 20, 0.1, 0.62], // ป่าตะวันตกสุด
]);

// สร้างด้วย tools/farm-crowd-plan.mts crystal-cavern-01 (2026-12-24 · จุดเดิมของ Codex 0 จุด · ที่วางได้ร่วมทุกชุดสวิตช์)
const CRYSTAL_SITES: readonly CrowdSite[] = [
  { id: "x1", key: "acorn-beetle", level: 8, x: 1300, y: 400 },
  { id: "x2", key: "acorn-beetle", level: 9, x: 1900, y: 440 },
  { id: "x3", key: "acorn-beetle", level: 9, x: 2300, y: 400 },
  { id: "x4", key: "acorn-beetle", level: 9, x: 2580, y: 400 },
  { id: "x5", key: "acorn-beetle", level: 9, x: 2100, y: 680 },
  { id: "x6", key: "acorn-beetle", level: 9, x: 2420, y: 680 },
  { id: "x7", key: "acorn-beetle", level: 8, x: 2900, y: 400 },
  { id: "x8", key: "rookie-goblin", level: 9, x: 3580, y: 400 },
  { id: "x9", key: "rookie-goblin", level: 9, x: 3340, y: 680 },
  { id: "x10", key: "rookie-goblin", level: 10, x: 4420, y: 400 },
  { id: "x11", key: "rookie-goblin", level: 9, x: 3860, y: 680 },
  { id: "x12", key: "rookie-goblin", level: 10, x: 5020, y: 480 },
  { id: "x13", key: "acorn-beetle", level: 8, x: 740, y: 720 },
  { id: "x14", key: "acorn-beetle", level: 8, x: 380, y: 1000 },
  { id: "x15", key: "acorn-beetle", level: 8, x: 940, y: 1200 },
  { id: "x16", key: "acorn-beetle", level: 9, x: 1620, y: 720 },
  { id: "x17", key: "acorn-beetle", level: 8, x: 1340, y: 760 },
  { id: "x18", key: "acorn-beetle", level: 8, x: 1100, y: 800 },
  { id: "x19", key: "acorn-beetle", level: 9, x: 1700, y: 920 },
  { id: "x20", key: "acorn-beetle", level: 8, x: 1420, y: 960 },
  { id: "x21", key: "acorn-beetle", level: 8, x: 1180, y: 1040 },
  { id: "x22", key: "pebble-crab", level: 8, x: 1660, y: 1160 },
  { id: "x23", key: "acorn-beetle", level: 8, x: 1300, y: 1280 },
  { id: "x24", key: "pebble-crab", level: 8, x: 1500, y: 1360 },
  { id: "x25", key: "acorn-beetle", level: 9, x: 1940, y: 840 },
  { id: "x26", key: "acorn-beetle", level: 9, x: 2220, y: 920 },
  { id: "x27", key: "acorn-beetle", level: 9, x: 2500, y: 1000 },
  { id: "x28", key: "acorn-beetle", level: 9, x: 1980, y: 1080 },
  { id: "x29", key: "acorn-beetle", level: 8, x: 2340, y: 1280 },
  { id: "x30", key: "acorn-beetle", level: 8, x: 2060, y: 1360 },
  { id: "x31", key: "rookie-goblin", level: 9, x: 3580, y: 720 },
  { id: "x32", key: "rookie-goblin", level: 9, x: 3500, y: 960 },
  { id: "x33", key: "rookie-goblin", level: 9, x: 3140, y: 1000 },
  { id: "x34", key: "rookie-goblin", level: 9, x: 3780, y: 1120 },
  { id: "x35", key: "rookie-goblin", level: 9, x: 3140, y: 1240 },
  { id: "x36", key: "rookie-goblin", level: 9, x: 3380, y: 1280 },
  { id: "x37", key: "rookie-goblin", level: 10, x: 3660, y: 1400 },
  { id: "x38", key: "rookie-goblin", level: 10, x: 4140, y: 720 },
  { id: "x39", key: "rookie-goblin", level: 10, x: 4540, y: 760 },
  { id: "x40", key: "rookie-goblin", level: 9, x: 3980, y: 920 },
  { id: "x41", key: "rookie-goblin", level: 10, x: 4300, y: 960 },
  { id: "x42", key: "rookie-goblin", level: 10, x: 4500, y: 1080 },
  { id: "x43", key: "rookie-goblin", level: 10, x: 4700, y: 1120 },
  { id: "x44", key: "rookie-goblin", level: 10, x: 4100, y: 1160 },
  { id: "x45", key: "thorn-chestnut", level: 10, x: 4460, y: 1280 },
  { id: "x46", key: "thorn-chestnut", level: 10, x: 3860, y: 1320 },
  { id: "x47", key: "rookie-goblin", level: 10, x: 4820, y: 880 },
  { id: "x48", key: "thorn-chestnut", level: 10, x: 5220, y: 1000 },
  { id: "x49", key: "thorn-chestnut", level: 10, x: 5100, y: 1280 },
  { id: "x50", key: "thorn-chestnut", level: 10, x: 4820, y: 1360 },
  { id: "x51", key: "pebble-crab", level: 8, x: 380, y: 2120 },
  { id: "x52", key: "acorn-beetle", level: 8, x: 1780, y: 1440 },
  { id: "x53", key: "pebble-crab", level: 8, x: 1300, y: 1640 },
  { id: "x54", key: "pebble-crab", level: 8, x: 1900, y: 1680 },
  { id: "x55", key: "pebble-crab", level: 8, x: 1660, y: 1800 },
  { id: "x56", key: "pebble-crab", level: 8, x: 1020, y: 1960 },
  { id: "x57", key: "pebble-crab", level: 8, x: 1820, y: 2040 },
  { id: "x58", key: "pebble-crab", level: 8, x: 2860, y: 1600 },
  { id: "x59", key: "pebble-crab", level: 8, x: 2100, y: 2120 },
  { id: "x60", key: "thorn-chestnut", level: 10, x: 3220, y: 1520 },
  { id: "x61", key: "thorn-chestnut", level: 10, x: 3460, y: 1520 },
  { id: "x62", key: "rookie-goblin", level: 10, x: 3660, y: 1600 },
  { id: "x63", key: "pebble-crab", level: 8, x: 3140, y: 1760 },
  { id: "x64", key: "thorn-chestnut", level: 10, x: 3380, y: 1760 },
  { id: "x65", key: "thorn-chestnut", level: 10, x: 3660, y: 1840 },
  { id: "x66", key: "thorn-chestnut", level: 10, x: 2940, y: 1920 },
  { id: "x67", key: "thorn-chestnut", level: 10, x: 3260, y: 1960 },
  { id: "x68", key: "thorn-chestnut", level: 10, x: 3500, y: 2080 },
  { id: "x69", key: "rookie-goblin", level: 10, x: 4060, y: 1440 },
  { id: "x70", key: "rookie-goblin", level: 10, x: 4700, y: 1600 },
  { id: "x71", key: "rookie-goblin", level: 10, x: 3860, y: 1640 },
  { id: "x72", key: "rookie-goblin", level: 10, x: 4220, y: 1640 },
  { id: "x73", key: "rookie-goblin", level: 10, x: 4460, y: 1640 },
  { id: "x74", key: "thorn-chestnut", level: 10, x: 4060, y: 1840 },
  { id: "x75", key: "thorn-chestnut", level: 10, x: 4300, y: 1880 },
  { id: "x76", key: "rookie-goblin", level: 10, x: 4940, y: 1600 },
  { id: "x77", key: "rookie-goblin", level: 10, x: 5220, y: 1720 },
  { id: "x78", key: "thorn-chestnut", level: 10, x: 4820, y: 1880 },
  { id: "x79", key: "thorn-chestnut", level: 10, x: 5060, y: 1920 },
  { id: "x80", key: "thorn-chestnut", level: 10, x: 4940, y: 2120 },
  { id: "x81", key: "pebble-crab", level: 8, x: 780, y: 2320 },
  { id: "x82", key: "pebble-crab", level: 8, x: 500, y: 2560 },
  { id: "x83", key: "pebble-crab", level: 8, x: 940, y: 2640 },
  { id: "x84", key: "pebble-crab", level: 8, x: 1260, y: 2160 },
  { id: "x85", key: "pebble-crab", level: 8, x: 1540, y: 2200 },
  { id: "x86", key: "pebble-crab", level: 8, x: 1820, y: 2320 },
  { id: "x87", key: "pebble-crab", level: 8, x: 1180, y: 2400 },
  { id: "x88", key: "pebble-crab", level: 8, x: 1620, y: 2480 },
  { id: "x89", key: "pebble-crab", level: 8, x: 1420, y: 2640 },
  { id: "x90", key: "pebble-crab", level: 8, x: 2140, y: 2400 },
  { id: "x91", key: "pebble-crab", level: 8, x: 2420, y: 2440 },
  { id: "x92", key: "pebble-crab", level: 8, x: 1940, y: 2640 },
  { id: "x93", key: "thorn-chestnut", level: 10, x: 3180, y: 2160 },
  { id: "x94", key: "thorn-chestnut", level: 10, x: 3820, y: 2160 },
  { id: "x95", key: "thorn-chestnut", level: 10, x: 3620, y: 2520 },
  { id: "x96", key: "thorn-chestnut", level: 10, x: 3220, y: 2600 },
  { id: "x97", key: "thorn-chestnut", level: 10, x: 4300, y: 2160 },
  { id: "x98", key: "thorn-chestnut", level: 10, x: 4060, y: 2240 },
  { id: "x99", key: "thorn-chestnut", level: 10, x: 3940, y: 2480 },
  { id: "x100", key: "thorn-chestnut", level: 10, x: 4500, y: 2480 },
  { id: "x101", key: "thorn-chestnut", level: 10, x: 4220, y: 2640 },
  { id: "x102", key: "thorn-chestnut", level: 10, x: 5220, y: 2160 },
  { id: "x103", key: "thorn-chestnut", level: 10, x: 4820, y: 2640 },
];
// ต่อช่อง (เดิม+เพิ่ม · ~ = เดินไม่ถึง) รวม 0+103 = 103
// row 0:  ~0+0   0+2   0+4   0+3   0+2   0+1
// row 1:   0+3   0+9   0+6   0+7   0+9   0+4
// row 2:   0+1   0+6   0+2   0+9   0+7   0+5
// row 3:   0+3   0+6   0+3   0+4   0+5   0+2
// row 4:  ~0+0  ~0+0  ~0+0  ~0+0  ~0+0  ~0+0
// เพิ่มตามชนิด: acorn-beetle Lv8×13, acorn-beetle Lv9×11, pebble-crab Lv8×23, rookie-goblin Lv10×18, rookie-goblin Lv9×10, thorn-chestnut Lv10×28

// สร้างด้วย tools/farm-crowd-plan.mts pollen-bells-01 (2026-12-24 · จุดเดิมของ Codex 0 จุด · ที่วางได้ร่วมทุกชุดสวิตช์)
const POLLEN_SITES: readonly CrowdSite[] = [
  { id: "x1", key: "acorn-beetle", level: 8, x: 380, y: 330 },
  { id: "x2", key: "acorn-beetle", level: 8, x: 940, y: 690 },
  { id: "x3", key: "acorn-beetle", level: 8, x: 980, y: 330 },
  { id: "x4", key: "bank-finskip", level: 12, x: 1380, y: 330 },
  { id: "x5", key: "bank-finskip", level: 12, x: 1340, y: 690 },
  { id: "x6", key: "bank-finskip", level: 12, x: 1940, y: 330 },
  { id: "x7", key: "bank-finskip", level: 12, x: 2460, y: 690 },
  { id: "x8", key: "longwing-hornet", level: 11, x: 3380, y: 330 },
  { id: "x9", key: "longwing-hornet", level: 11, x: 3820, y: 690 },
  { id: "x10", key: "longwing-hornet", level: 12, x: 3860, y: 330 },
  { id: "x11", key: "longwing-hornet", level: 12, x: 4260, y: 330 },
  { id: "x12", key: "longwing-hornet", level: 12, x: 4540, y: 690 },
  { id: "x13", key: "longwing-hornet", level: 12, x: 4820, y: 330 },
  { id: "x14", key: "rookie-goblin", level: 12, x: 5220, y: 690 },
  { id: "x15", key: "bank-finskip", level: 12, x: 500, y: 730 },
  { id: "x16", key: "acorn-beetle", level: 8, x: 820, y: 1090 },
  { id: "x17", key: "acorn-beetle", level: 8, x: 380, y: 1130 },
  { id: "x18", key: "bank-finskip", level: 12, x: 1740, y: 850 },
  { id: "x19", key: "bank-finskip", level: 12, x: 1900, y: 1370 },
  { id: "x20", key: "bank-finskip", level: 12, x: 2100, y: 770 },
  { id: "x21", key: "bank-finskip", level: 12, x: 2540, y: 970 },
  { id: "x22", key: "bank-finskip", level: 12, x: 1980, y: 1050 },
  { id: "x23", key: "bank-finskip", level: 12, x: 2300, y: 1130 },
  { id: "x24", key: "thorn-chestnut", level: 10, x: 2700, y: 1210 },
  { id: "x25", key: "longwing-hornet", level: 11, x: 3180, y: 730 },
  { id: "x26", key: "longwing-hornet", level: 11, x: 2900, y: 930 },
  { id: "x27", key: "longwing-hornet", level: 11, x: 3500, y: 930 },
  { id: "x28", key: "longwing-hornet", level: 11, x: 3140, y: 1170 },
  { id: "x29", key: "longwing-hornet", level: 11, x: 3740, y: 1250 },
  { id: "x30", key: "longwing-hornet", level: 11, x: 3860, y: 970 },
  { id: "x31", key: "longwing-hornet", level: 12, x: 4180, y: 970 },
  { id: "x32", key: "rookie-goblin", level: 12, x: 4500, y: 1130 },
  { id: "x33", key: "longwing-hornet", level: 12, x: 4020, y: 1330 },
  { id: "x34", key: "longwing-hornet", level: 12, x: 4300, y: 1410 },
  { id: "x35", key: "rookie-goblin", level: 12, x: 4660, y: 1410 },
  { id: "x36", key: "longwing-hornet", level: 12, x: 4860, y: 770 },
  { id: "x37", key: "rookie-goblin", level: 12, x: 5500, y: 890 },
  { id: "x38", key: "rookie-goblin", level: 12, x: 5180, y: 1010 },
  { id: "x39", key: "longwing-hornet", level: 12, x: 4860, y: 1130 },
  { id: "x40", key: "rookie-goblin", level: 12, x: 5460, y: 1210 },
  { id: "x41", key: "rookie-goblin", level: 12, x: 5780, y: 730 },
  { id: "x42", key: "acorn-beetle", level: 8, x: 620, y: 1450 },
  { id: "x43", key: "acorn-beetle", level: 8, x: 380, y: 1730 },
  { id: "x44", key: "acorn-beetle", level: 8, x: 820, y: 1810 },
  { id: "x45", key: "acorn-beetle", level: 8, x: 460, y: 2050 },
  { id: "x46", key: "bank-finskip", level: 12, x: 1020, y: 1450 },
  { id: "x47", key: "thorn-chestnut", level: 10, x: 2580, y: 1530 },
  { id: "x48", key: "bank-finskip", level: 12, x: 2180, y: 1690 },
  { id: "x49", key: "thorn-chestnut", level: 10, x: 2820, y: 1770 },
  { id: "x50", key: "thorn-chestnut", level: 10, x: 2500, y: 1970 },
  { id: "x51", key: "thorn-chestnut", level: 10, x: 2100, y: 2130 },
  { id: "x52", key: "longwing-hornet", level: 12, x: 3700, y: 1810 },
  { id: "x53", key: "thorn-chestnut", level: 10, x: 2900, y: 2130 },
  { id: "x54", key: "longwing-hornet", level: 12, x: 3860, y: 1570 },
  { id: "x55", key: "longwing-hornet", level: 12, x: 4100, y: 1570 },
  { id: "x56", key: "rookie-goblin", level: 12, x: 4140, y: 1810 },
  { id: "x57", key: "rookie-goblin", level: 12, x: 4500, y: 1810 },
  { id: "x58", key: "longwing-hornet", level: 12, x: 4300, y: 2010 },
  { id: "x59", key: "rookie-goblin", level: 12, x: 4780, y: 2010 },
  { id: "x60", key: "rookie-goblin", level: 12, x: 4820, y: 1690 },
  { id: "x61", key: "rookie-goblin", level: 12, x: 5500, y: 2010 },
  { id: "x62", key: "acorn-beetle", level: 9, x: 780, y: 2210 },
  { id: "x63", key: "acorn-beetle", level: 9, x: 380, y: 2410 },
  { id: "x64", key: "bank-finskip", level: 12, x: 780, y: 2690 },
  { id: "x65", key: "acorn-beetle", level: 8, x: 1100, y: 2170 },
  { id: "x66", key: "bank-finskip", level: 12, x: 1460, y: 2210 },
  { id: "x67", key: "bank-finskip", level: 12, x: 1780, y: 2330 },
  { id: "x68", key: "acorn-beetle", level: 9, x: 1140, y: 2490 },
  { id: "x69", key: "bank-finskip", level: 12, x: 1500, y: 2570 },
  { id: "x70", key: "bank-finskip", level: 12, x: 1860, y: 2850 },
  { id: "x71", key: "thorn-chestnut", level: 10, x: 2380, y: 2330 },
  { id: "x72", key: "thorn-chestnut", level: 10, x: 2860, y: 2530 },
  { id: "x73", key: "thorn-chestnut", level: 10, x: 1980, y: 2610 },
  { id: "x74", key: "thorn-chestnut", level: 10, x: 2500, y: 2650 },
  { id: "x75", key: "thorn-chestnut", level: 10, x: 2220, y: 2850 },
  { id: "x76", key: "thorn-chestnut", level: 11, x: 3180, y: 2170 },
  { id: "x77", key: "thorn-chestnut", level: 11, x: 3380, y: 2330 },
  { id: "x78", key: "thorn-chestnut", level: 11, x: 3180, y: 2570 },
  { id: "x79", key: "thorn-chestnut", level: 11, x: 3540, y: 2610 },
  { id: "x80", key: "thorn-chestnut", level: 11, x: 3020, y: 2850 },
  { id: "x81", key: "thorn-chestnut", level: 11, x: 3700, y: 2850 },
  { id: "x82", key: "longwing-hornet", level: 12, x: 3860, y: 2170 },
  { id: "x83", key: "rookie-goblin", level: 12, x: 4540, y: 2170 },
  { id: "x84", key: "rookie-goblin", level: 12, x: 4180, y: 2250 },
  { id: "x85", key: "longwing-hornet", level: 12, x: 3860, y: 2490 },
  { id: "x86", key: "rookie-goblin", level: 12, x: 4460, y: 2530 },
  { id: "x87", key: "rookie-goblin", level: 12, x: 4700, y: 2770 },
  { id: "x88", key: "rookie-goblin", level: 12, x: 5740, y: 2330 },
  { id: "x89", key: "rookie-goblin", level: 12, x: 4820, y: 2370 },
  { id: "x90", key: "rookie-goblin", level: 12, x: 5300, y: 2450 },
  { id: "x91", key: "rookie-goblin", level: 12, x: 5500, y: 2690 },
  { id: "x92", key: "rookie-goblin", level: 12, x: 5020, y: 2730 },
  { id: "x93", key: "rookie-goblin", level: 12, x: 5820, y: 2730 },
  { id: "x94", key: "acorn-beetle", level: 9, x: 380, y: 2890 },
  { id: "x95", key: "acorn-beetle", level: 8, x: 1180, y: 2890 },
  { id: "x96", key: "acorn-beetle", level: 8, x: 1580, y: 2930 },
  { id: "x97", key: "thorn-chestnut", level: 10, x: 1940, y: 3130 },
  { id: "x98", key: "thorn-chestnut", level: 11, x: 3380, y: 2890 },
  { id: "x99", key: "thorn-chestnut", level: 11, x: 3820, y: 3130 },
  { id: "x100", key: "thorn-chestnut", level: 11, x: 3980, y: 2890 },
  { id: "x101", key: "longwing-hornet", level: 12, x: 4300, y: 2890 },
  { id: "x102", key: "rookie-goblin", level: 12, x: 5340, y: 2970 },
  { id: "x103", key: "thorn-chestnut", level: 11, x: 4820, y: 3090 },
];
// ต่อช่อง (เดิม+เพิ่ม · ~ = เดินไม่ถึง) รวม 0+103 = 103
// row 0:   0+2   0+3   0+2   0+2   0+3   0+2  ~0+0
// row 1:   0+3   0+2   0+5   0+5   0+6   0+5   0+1
// row 2:   0+4   0+1   0+5   0+2   0+6   0+2  ~0+0
// row 3:   0+3   0+6   0+5   0+6   0+6   0+5   0+1
// row 4:   0+1   0+2   0+1   0+2   0+2   0+2  ~0+0
// เพิ่มตามชนิด: acorn-beetle Lv8×12, acorn-beetle Lv9×4, bank-finskip Lv12×18, longwing-hornet Lv11×8, longwing-hornet Lv12×16, rookie-goblin Lv12×23, thorn-chestnut Lv10×12, thorn-chestnut Lv11×10

// สร้างด้วย tools/farm-crowd-plan.mts wind-rise-01 (2026-12-24 · จุดเดิมของ Codex 0 จุด · ที่วางได้ร่วมทุกชุดสวิตช์)
const WIND_SITES: readonly CrowdSite[] = [
  { id: "x1", key: "rookie-goblin", level: 12, x: 380, y: 490 },
  { id: "x2", key: "slate-pangolin", level: 14, x: 1460, y: 330 },
  { id: "x3", key: "slate-pangolin", level: 14, x: 1180, y: 690 },
  { id: "x4", key: "slate-pangolin", level: 14, x: 1660, y: 690 },
  { id: "x5", key: "slate-pangolin", level: 14, x: 1940, y: 330 },
  { id: "x6", key: "slate-pangolin", level: 14, x: 2500, y: 330 },
  { id: "x7", key: "longwing-hornet", level: 13, x: 3460, y: 330 },
  { id: "x8", key: "slate-pangolin", level: 14, x: 2900, y: 690 },
  { id: "x9", key: "longwing-hornet", level: 13, x: 4220, y: 450 },
  { id: "x10", key: "log-grub", level: 14, x: 4780, y: 690 },
  { id: "x11", key: "log-grub", level: 14, x: 4820, y: 330 },
  { id: "x12", key: "log-grub", level: 14, x: 5220, y: 330 },
  { id: "x13", key: "log-grub", level: 14, x: 5500, y: 690 },
  { id: "x14", key: "log-grub", level: 14, x: 5780, y: 330 },
  { id: "x15", key: "longwing-hornet", level: 13, x: 700, y: 730 },
  { id: "x16", key: "slate-pangolin", level: 14, x: 860, y: 1090 },
  { id: "x17", key: "rookie-goblin", level: 12, x: 380, y: 1210 },
  { id: "x18", key: "slate-pangolin", level: 14, x: 1660, y: 1050 },
  { id: "x19", key: "slate-pangolin", level: 14, x: 1300, y: 1130 },
  { id: "x20", key: "rookie-goblin", level: 12, x: 1060, y: 1330 },
  { id: "x21", key: "longwing-hornet", level: 12, x: 1620, y: 1410 },
  { id: "x22", key: "longwing-hornet", level: 13, x: 2460, y: 890 },
  { id: "x23", key: "longwing-hornet", level: 13, x: 2860, y: 1170 },
  { id: "x24", key: "longwing-hornet", level: 12, x: 2460, y: 1410 },
  { id: "x25", key: "slate-pangolin", level: 14, x: 3460, y: 930 },
  { id: "x26", key: "longwing-hornet", level: 13, x: 3140, y: 970 },
  { id: "x27", key: "slate-pangolin", level: 14, x: 3820, y: 970 },
  { id: "x28", key: "slate-pangolin", level: 14, x: 3620, y: 1250 },
  { id: "x29", key: "longwing-hornet", level: 12, x: 3300, y: 1370 },
  { id: "x30", key: "log-grub", level: 14, x: 4340, y: 850 },
  { id: "x31", key: "log-grub", level: 14, x: 4540, y: 1210 },
  { id: "x32", key: "longwing-hornet", level: 12, x: 3940, y: 1290 },
  { id: "x33", key: "log-grub", level: 13, x: 4260, y: 1410 },
  { id: "x34", key: "log-grub", level: 14, x: 5140, y: 770 },
  { id: "x35", key: "log-grub", level: 14, x: 4860, y: 970 },
  { id: "x36", key: "log-grub", level: 14, x: 5740, y: 1010 },
  { id: "x37", key: "log-grub", level: 14, x: 5380, y: 1130 },
  { id: "x38", key: "log-grub", level: 14, x: 6140, y: 850 },
  { id: "x39", key: "log-grub", level: 14, x: 5780, y: 1410 },
  { id: "x40", key: "rookie-goblin", level: 12, x: 940, y: 1610 },
  { id: "x41", key: "rookie-goblin", level: 12, x: 380, y: 2130 },
  { id: "x42", key: "rookie-goblin", level: 12, x: 1300, y: 1530 },
  { id: "x43", key: "rookie-goblin", level: 11, x: 1380, y: 1850 },
  { id: "x44", key: "rookie-goblin", level: 11, x: 1700, y: 1850 },
  { id: "x45", key: "rookie-goblin", level: 12, x: 1060, y: 1970 },
  { id: "x46", key: "rookie-goblin", level: 11, x: 1540, y: 2050 },
  { id: "x47", key: "longwing-hornet", level: 12, x: 2860, y: 1650 },
  { id: "x48", key: "slate-pangolin", level: 14, x: 1980, y: 1690 },
  { id: "x49", key: "longwing-hornet", level: 12, x: 2540, y: 1730 },
  { id: "x50", key: "longwing-hornet", level: 12, x: 2340, y: 1970 },
  { id: "x51", key: "thorn-chestnut", level: 10, x: 2900, y: 2130 },
  { id: "x52", key: "log-grub", level: 13, x: 4660, y: 1610 },
  { id: "x53", key: "longwing-hornet", level: 12, x: 3900, y: 1730 },
  { id: "x54", key: "log-grub", level: 13, x: 4340, y: 1890 },
  { id: "x55", key: "thorn-chestnut", level: 10, x: 4180, y: 2130 },
  { id: "x56", key: "log-grub", level: 13, x: 4500, y: 2130 },
  { id: "x57", key: "log-grub", level: 14, x: 5060, y: 1450 },
  { id: "x58", key: "log-grub", level: 13, x: 4820, y: 2090 },
  { id: "x59", key: "log-grub", level: 14, x: 5460, y: 2130 },
  { id: "x60", key: "rookie-goblin", level: 12, x: 940, y: 2290 },
  { id: "x61", key: "rookie-goblin", level: 12, x: 580, y: 2450 },
  { id: "x62", key: "rookie-goblin", level: 12, x: 380, y: 2770 },
  { id: "x63", key: "rookie-goblin", level: 11, x: 1780, y: 2170 },
  { id: "x64", key: "rookie-goblin", level: 11, x: 1300, y: 2530 },
  { id: "x65", key: "rookie-goblin", level: 11, x: 1780, y: 2570 },
  { id: "x66", key: "longwing-hornet", level: 12, x: 2580, y: 2210 },
  { id: "x67", key: "longwing-hornet", level: 12, x: 2140, y: 2290 },
  { id: "x68", key: "thorn-chestnut", level: 10, x: 2420, y: 2530 },
  { id: "x69", key: "thorn-chestnut", level: 10, x: 2740, y: 2570 },
  { id: "x70", key: "thorn-chestnut", level: 10, x: 2340, y: 2850 },
  { id: "x71", key: "thorn-chestnut", level: 10, x: 3380, y: 2250 },
  { id: "x72", key: "thorn-chestnut", level: 10, x: 3020, y: 2490 },
  { id: "x73", key: "thorn-chestnut", level: 10, x: 3340, y: 2730 },
  { id: "x74", key: "thorn-chestnut", level: 11, x: 3660, y: 2850 },
  { id: "x75", key: "thorn-chestnut", level: 10, x: 3860, y: 2170 },
  { id: "x76", key: "thorn-chestnut", level: 10, x: 4300, y: 2410 },
  { id: "x77", key: "thorn-chestnut", level: 11, x: 3860, y: 2610 },
  { id: "x78", key: "log-grub", level: 13, x: 5140, y: 2170 },
  { id: "x79", key: "log-grub", level: 14, x: 5740, y: 2370 },
  { id: "x80", key: "log-grub", level: 13, x: 5100, y: 2450 },
  { id: "x81", key: "log-grub", level: 14, x: 5460, y: 2570 },
  { id: "x82", key: "log-grub", level: 13, x: 4940, y: 2770 },
  { id: "x83", key: "log-grub", level: 14, x: 6060, y: 2290 },
  { id: "x84", key: "log-grub", level: 14, x: 5780, y: 2770 },
  { id: "x85", key: "rookie-goblin", level: 11, x: 940, y: 2890 },
  { id: "x86", key: "rookie-goblin", level: 12, x: 380, y: 3330 },
  { id: "x87", key: "rookie-goblin", level: 11, x: 1540, y: 2890 },
  { id: "x88", key: "rookie-goblin", level: 11, x: 980, y: 3330 },
  { id: "x89", key: "rookie-goblin", level: 11, x: 1460, y: 3330 },
  { id: "x90", key: "rookie-goblin", level: 11, x: 2020, y: 2890 },
  { id: "x91", key: "thorn-chestnut", level: 10, x: 2820, y: 2890 },
  { id: "x92", key: "thorn-chestnut", level: 10, x: 2260, y: 3330 },
  { id: "x93", key: "thorn-chestnut", level: 11, x: 3820, y: 3330 },
  { id: "x94", key: "thorn-chestnut", level: 11, x: 4220, y: 2890 },
  { id: "x95", key: "thorn-chestnut", level: 10, x: 4780, y: 3090 },
  { id: "x96", key: "thorn-chestnut", level: 11, x: 4380, y: 3330 },
  { id: "x97", key: "log-grub", level: 13, x: 5260, y: 2890 },
  { id: "x98", key: "thorn-chestnut", level: 10, x: 5100, y: 3330 },
  { id: "x99", key: "log-grub", level: 14, x: 5500, y: 3330 },
  { id: "x100", key: "log-grub", level: 14, x: 6140, y: 3210 },
];
// ต่อช่อง (เดิม+เพิ่ม · ~ = เดินไม่ถึง) รวม 0+100 = 100
// row 0:   0+1   0+3   0+2   0+2   0+2   0+3   0+1
// row 1:   0+3   0+4   0+3   0+5   0+4   0+4   0+2
// row 2:   0+2   0+5   0+4   0+1   0+5   0+3  ~0+0
// row 3:   0+3   0+3   0+5   0+4   0+3   0+5   0+2
// row 4:   0+2   0+3   0+3   0+1   0+3   0+3   0+1
// row 5:  ~0+0  ~0+0  ~0+0  ~0+0  ~0+0  ~0+0  ~0+0
// เพิ่มตามชนิด: log-grub Lv13×9, log-grub Lv14×21, longwing-hornet Lv12×10, longwing-hornet Lv13×6, rookie-goblin Lv11×11, rookie-goblin Lv12×11, slate-pangolin Lv14×13, thorn-chestnut Lv10×14, thorn-chestnut Lv11×5

// สร้างด้วย tools/farm-crowd-plan.mts bell-pines-01 (2026-12-24 · จุดเดิมของ Codex 0 จุด · ที่วางได้ร่วมทุกชุดสวิตช์)
const PINES_SITES: readonly CrowdSite[] = [
  { id: "x1", key: "slate-pangolin", level: 15, x: 940, y: 500 },
  { id: "x2", key: "slate-pangolin", level: 15, x: 1380, y: 500 },
  { id: "x3", key: "slate-pangolin", level: 15, x: 1780, y: 700 },
  { id: "x4", key: "slate-pangolin", level: 14, x: 2620, y: 500 },
  { id: "x5", key: "slate-pangolin", level: 14, x: 3460, y: 500 },
  { id: "x6", key: "log-grub", level: 14, x: 4260, y: 700 },
  { id: "x7", key: "log-grub", level: 14, x: 5380, y: 500 },
  { id: "x8", key: "log-grub", level: 14, x: 4820, y: 580 },
  { id: "x9", key: "rookie-goblin", level: 12, x: 6540, y: 500 },
  { id: "x10", key: "rookie-goblin", level: 12, x: 7220, y: 700 },
  { id: "x11", key: "maple-fang", level: 15, x: 460, y: 940 },
  { id: "x12", key: "maple-fang", level: 15, x: 940, y: 1260 },
  { id: "x13", key: "maple-fang", level: 15, x: 1140, y: 740 },
  { id: "x14", key: "maple-fang", level: 15, x: 1340, y: 980 },
  { id: "x15", key: "slate-pangolin", level: 15, x: 1860, y: 1100 },
  { id: "x16", key: "slate-pangolin", level: 15, x: 1580, y: 1180 },
  { id: "x17", key: "slate-pangolin", level: 15, x: 2260, y: 900 },
  { id: "x18", key: "slate-pangolin", level: 15, x: 2580, y: 1340 },
  { id: "x19", key: "slate-pangolin", level: 15, x: 2140, y: 1420 },
  { id: "x20", key: "slate-pangolin", level: 14, x: 3020, y: 1100 },
  { id: "x21", key: "log-grub", level: 14, x: 3660, y: 1420 },
  { id: "x22", key: "log-grub", level: 14, x: 4020, y: 1020 },
  { id: "x23", key: "log-grub", level: 14, x: 4620, y: 1020 },
  { id: "x24", key: "log-grub", level: 14, x: 4260, y: 1340 },
  { id: "x25", key: "log-grub", level: 13, x: 5340, y: 1060 },
  { id: "x26", key: "log-grub", level: 14, x: 4900, y: 1420 },
  { id: "x27", key: "rookie-goblin", level: 12, x: 6180, y: 980 },
  { id: "x28", key: "rookie-goblin", level: 12, x: 5780, y: 1420 },
  { id: "x29", key: "rookie-goblin", level: 12, x: 6780, y: 980 },
  { id: "x30", key: "rookie-goblin", level: 12, x: 7220, y: 1380 },
  { id: "x31", key: "maple-fang", level: 15, x: 460, y: 1620 },
  { id: "x32", key: "maple-fang", level: 15, x: 1500, y: 1460 },
  { id: "x33", key: "maple-fang", level: 15, x: 1820, y: 1540 },
  { id: "x34", key: "maple-fang", level: 15, x: 980, y: 1780 },
  { id: "x35", key: "maple-fang", level: 15, x: 1500, y: 1860 },
  { id: "x36", key: "slate-pangolin", level: 15, x: 2780, y: 1820 },
  { id: "x37", key: "maple-fang", level: 15, x: 1940, y: 1860 },
  { id: "x38", key: "slate-pangolin", level: 15, x: 2380, y: 1980 },
  { id: "x39", key: "slate-pangolin", level: 15, x: 3140, y: 1660 },
  { id: "x40", key: "log-grub", level: 13, x: 3580, y: 1900 },
  { id: "x41", key: "log-grub", level: 13, x: 3300, y: 2140 },
  { id: "x42", key: "log-grub", level: 13, x: 4020, y: 1740 },
  { id: "x43", key: "log-grub", level: 14, x: 4580, y: 1860 },
  { id: "x44", key: "log-grub", level: 13, x: 4260, y: 1940 },
  { id: "x45", key: "rookie-goblin", level: 12, x: 5340, y: 1700 },
  { id: "x46", key: "log-grub", level: 14, x: 4980, y: 1820 },
  { id: "x47", key: "rookie-goblin", level: 12, x: 5740, y: 1820 },
  { id: "x48", key: "rookie-goblin", level: 12, x: 5460, y: 2020 },
  { id: "x49", key: "rookie-goblin", level: 12, x: 6660, y: 1460 },
  { id: "x50", key: "rookie-goblin", level: 12, x: 6300, y: 1500 },
  { id: "x51", key: "rookie-goblin", level: 12, x: 6340, y: 1900 },
  { id: "x52", key: "rookie-goblin", level: 12, x: 6660, y: 2140 },
  { id: "x53", key: "rookie-goblin", level: 12, x: 6740, y: 1820 },
  { id: "x54", key: "maple-fang", level: 15, x: 900, y: 2660 },
  { id: "x55", key: "maple-fang", level: 15, x: 1260, y: 2180 },
  { id: "x56", key: "bank-finskip", level: 13, x: 1900, y: 2340 },
  { id: "x57", key: "bank-finskip", level: 14, x: 2220, y: 2260 },
  { id: "x58", key: "bank-finskip", level: 14, x: 2540, y: 2460 },
  { id: "x59", key: "bank-finskip", level: 14, x: 2820, y: 2620 },
  { id: "x60", key: "bank-finskip", level: 14, x: 1980, y: 2700 },
  { id: "x61", key: "bank-finskip", level: 14, x: 2940, y: 2180 },
  { id: "x62", key: "log-grub", level: 13, x: 3820, y: 2780 },
  { id: "x63", key: "log-grub", level: 13, x: 4140, y: 2220 },
  { id: "x64", key: "log-grub", level: 13, x: 4740, y: 2380 },
  { id: "x65", key: "thorn-chestnut", level: 11, x: 4420, y: 2860 },
  { id: "x66", key: "log-grub", level: 13, x: 5140, y: 2180 },
  { id: "x67", key: "thorn-chestnut", level: 11, x: 5580, y: 2340 },
  { id: "x68", key: "thorn-chestnut", level: 11, x: 5180, y: 2860 },
  { id: "x69", key: "rookie-goblin", level: 12, x: 5980, y: 2180 },
  { id: "x70", key: "rookie-goblin", level: 12, x: 6380, y: 2300 },
  { id: "x71", key: "rookie-goblin", level: 12, x: 5980, y: 2580 },
  { id: "x72", key: "rookie-goblin", level: 12, x: 7180, y: 2460 },
  { id: "x73", key: "rookie-goblin", level: 12, x: 6740, y: 2780 },
  { id: "x74", key: "maple-fang", level: 15, x: 460, y: 3220 },
  { id: "x75", key: "bank-finskip", level: 14, x: 940, y: 3260 },
  { id: "x76", key: "bank-finskip", level: 13, x: 1580, y: 2980 },
  { id: "x77", key: "bank-finskip", level: 14, x: 1900, y: 3220 },
  { id: "x78", key: "bank-finskip", level: 14, x: 1420, y: 3460 },
  { id: "x79", key: "bank-finskip", level: 14, x: 2300, y: 2900 },
  { id: "x80", key: "bank-finskip", level: 14, x: 2780, y: 2980 },
  { id: "x81", key: "bank-finskip", level: 14, x: 2340, y: 3380 },
  { id: "x82", key: "thorn-chestnut", level: 11, x: 3660, y: 3060 },
  { id: "x83", key: "thorn-chestnut", level: 11, x: 3340, y: 3100 },
  { id: "x84", key: "thorn-chestnut", level: 12, x: 3820, y: 3340 },
  { id: "x85", key: "bank-finskip", level: 13, x: 2940, y: 3420 },
  { id: "x86", key: "thorn-chestnut", level: 12, x: 4100, y: 3060 },
  { id: "x87", key: "thorn-chestnut", level: 11, x: 4780, y: 3100 },
  { id: "x88", key: "thorn-chestnut", level: 12, x: 4420, y: 3380 },
  { id: "x89", key: "thorn-chestnut", level: 11, x: 4700, y: 3380 },
  { id: "x90", key: "thorn-chestnut", level: 11, x: 5540, y: 2900 },
  { id: "x91", key: "thorn-chestnut", level: 11, x: 5180, y: 3260 },
  { id: "x92", key: "thorn-chestnut", level: 11, x: 5740, y: 3500 },
  { id: "x93", key: "thorn-chestnut", level: 11, x: 5420, y: 3580 },
  { id: "x94", key: "thorn-chestnut", level: 11, x: 6260, y: 2940 },
  { id: "x95", key: "thorn-chestnut", level: 11, x: 5780, y: 3140 },
  { id: "x96", key: "thorn-chestnut", level: 11, x: 6340, y: 3340 },
  { id: "x97", key: "rookie-goblin", level: 12, x: 7220, y: 3060 },
  { id: "x98", key: "thorn-chestnut", level: 11, x: 6780, y: 3300 },
  { id: "x99", key: "bank-finskip", level: 14, x: 940, y: 3780 },
  { id: "x100", key: "bank-finskip", level: 14, x: 1900, y: 3620 },
  { id: "x101", key: "bank-finskip", level: 14, x: 2620, y: 3780 },
  { id: "x102", key: "log-grub", level: 13, x: 3380, y: 3660 },
  { id: "x103", key: "thorn-chestnut", level: 12, x: 4140, y: 3780 },
  { id: "x104", key: "thorn-chestnut", level: 11, x: 4860, y: 3620 },
  { id: "x105", key: "thorn-chestnut", level: 11, x: 6700, y: 3780 },
  { id: "x106", key: "thorn-chestnut", level: 11, x: 7220, y: 3620 },
];
// ต่อช่อง (เดิม+เพิ่ม · ~ = เดินไม่ถึง) รวม 0+106 = 106
// row 0:   0+1   0+2   0+1   0+1   0+1   0+2   0+1   0+1
// row 1:   0+2   0+4   0+3   0+2   0+3   0+2   0+2   0+2
// row 2:   0+1   0+4   0+3   0+3   0+3   0+4   0+4   0+1
// row 3:   0+1   0+2   0+4   0+2   0+3   0+3   0+3   0+2
// row 4:   0+2   0+3   0+3   0+4   0+4   0+4   0+3   0+2
// row 5:   0+1   0+1   0+1   0+1   0+1   0+1   0+1   0+1
// เพิ่มตามชนิด: bank-finskip Lv13×3, bank-finskip Lv14×14, log-grub Lv13×10, log-grub Lv14×10, maple-fang Lv15×13, rookie-goblin Lv12×20, slate-pangolin Lv14×3, slate-pangolin Lv15×11, thorn-chestnut Lv11×18, thorn-chestnut Lv12×4

// สร้างด้วย tools/farm-crowd-plan.mts moon-mirror-01 (2026-12-24 · จุดเดิมของ Codex 0 จุด · ที่วางได้ร่วมทุกชุดสวิตช์)
const MOON_SITES: readonly CrowdSite[] = [
  { id: "x1", key: "bank-finskip", level: 13, x: 940, y: 400 },
  { id: "x2", key: "longwing-hornet", level: 12, x: 1500, y: 400 },
  { id: "x3", key: "longwing-hornet", level: 12, x: 2020, y: 400 },
  { id: "x4", key: "longwing-hornet", level: 12, x: 2900, y: 680 },
  { id: "x5", key: "longwing-hornet", level: 13, x: 4780, y: 400 },
  { id: "x6", key: "stairs-ringtail-civet", level: 16, x: 5660, y: 440 },
  { id: "x7", key: "stairs-ringtail-civet", level: 16, x: 6260, y: 400 },
  { id: "x8", key: "stairs-ringtail-civet", level: 16, x: 6700, y: 400 },
  { id: "x9", key: "stairs-ringtail-civet", level: 16, x: 7300, y: 680 },
  { id: "x10", key: "bank-finskip", level: 14, x: 620, y: 720 },
  { id: "x11", key: "bank-finskip", level: 13, x: 2340, y: 800 },
  { id: "x12", key: "log-grub", level: 14, x: 3820, y: 1120 },
  { id: "x13", key: "log-grub", level: 14, x: 3220, y: 1200 },
  { id: "x14", key: "longwing-hornet", level: 12, x: 3900, y: 720 },
  { id: "x15", key: "longwing-hornet", level: 12, x: 4380, y: 840 },
  { id: "x16", key: "longwing-hornet", level: 12, x: 4780, y: 1040 },
  { id: "x17", key: "longwing-hornet", level: 12, x: 4140, y: 1360 },
  { id: "x18", key: "longwing-hornet", level: 13, x: 5220, y: 720 },
  { id: "x19", key: "stairs-ringtail-civet", level: 16, x: 5700, y: 1000 },
  { id: "x20", key: "longwing-hornet", level: 13, x: 5140, y: 1080 },
  { id: "x21", key: "maple-fang", level: 15, x: 5660, y: 1360 },
  { id: "x22", key: "stairs-ringtail-civet", level: 16, x: 5900, y: 720 },
  { id: "x23", key: "stairs-ringtail-civet", level: 16, x: 6460, y: 720 },
  { id: "x24", key: "stairs-ringtail-civet", level: 16, x: 6220, y: 920 },
  { id: "x25", key: "stairs-ringtail-civet", level: 16, x: 6540, y: 1080 },
  { id: "x26", key: "stairs-ringtail-civet", level: 16, x: 5980, y: 1120 },
  { id: "x27", key: "stairs-ringtail-civet", level: 16, x: 6740, y: 800 },
  { id: "x28", key: "stairs-ringtail-civet", level: 16, x: 6740, y: 1400 },
  { id: "x29", key: "bank-finskip", level: 13, x: 1580, y: 1880 },
  { id: "x30", key: "bank-finskip", level: 13, x: 2860, y: 2120 },
  { id: "x31", key: "longwing-hornet", level: 12, x: 3820, y: 1600 },
  { id: "x32", key: "bank-finskip", level: 13, x: 3380, y: 1800 },
  { id: "x33", key: "bank-finskip", level: 13, x: 3500, y: 2120 },
  { id: "x34", key: "longwing-hornet", level: 12, x: 4540, y: 1440 },
  { id: "x35", key: "log-grub", level: 14, x: 4780, y: 1760 },
  { id: "x36", key: "log-grub", level: 14, x: 4260, y: 1840 },
  { id: "x37", key: "log-grub", level: 14, x: 5300, y: 1440 },
  { id: "x38", key: "maple-fang", level: 15, x: 5580, y: 1920 },
  { id: "x39", key: "log-grub", level: 14, x: 5060, y: 2120 },
  { id: "x40", key: "stairs-ringtail-civet", level: 16, x: 6060, y: 1440 },
  { id: "x41", key: "stairs-ringtail-civet", level: 16, x: 6420, y: 1560 },
  { id: "x42", key: "stairs-ringtail-civet", level: 16, x: 5940, y: 1800 },
  { id: "x43", key: "stairs-ringtail-civet", level: 16, x: 6420, y: 1960 },
  { id: "x44", key: "maple-fang", level: 16, x: 7300, y: 1840 },
  { id: "x45", key: "maple-fang", level: 16, x: 6820, y: 1880 },
  { id: "x46", key: "bank-finskip", level: 14, x: 380, y: 2400 },
  { id: "x47", key: "bank-finskip", level: 14, x: 1260, y: 2440 },
  { id: "x48", key: "bank-finskip", level: 14, x: 1900, y: 2600 },
  { id: "x49", key: "bank-finskip", level: 13, x: 2260, y: 2160 },
  { id: "x50", key: "bank-finskip", level: 13, x: 1940, y: 2240 },
  { id: "x51", key: "bank-finskip", level: 13, x: 2780, y: 2520 },
  { id: "x52", key: "bank-finskip", level: 14, x: 2420, y: 2720 },
  { id: "x53", key: "bank-finskip", level: 13, x: 3180, y: 2280 },
  { id: "x54", key: "bank-finskip", level: 13, x: 3780, y: 2560 },
  { id: "x55", key: "bank-finskip", level: 13, x: 3060, y: 2600 },
  { id: "x56", key: "bank-finskip", level: 13, x: 3380, y: 2600 },
  { id: "x57", key: "bank-finskip", level: 14, x: 3220, y: 2840 },
  { id: "x58", key: "log-grub", level: 14, x: 3860, y: 2160 },
  { id: "x59", key: "log-grub", level: 14, x: 4380, y: 2560 },
  { id: "x60", key: "log-grub", level: 14, x: 5380, y: 2200 },
  { id: "x61", key: "log-grub", level: 14, x: 4900, y: 2520 },
  { id: "x62", key: "slate-pangolin", level: 15, x: 5340, y: 2520 },
  { id: "x63", key: "slate-pangolin", level: 15, x: 5420, y: 2840 },
  { id: "x64", key: "maple-fang", level: 15, x: 6060, y: 2160 },
  { id: "x65", key: "log-grub", level: 14, x: 5780, y: 2480 },
  { id: "x66", key: "maple-fang", level: 15, x: 6380, y: 2520 },
  { id: "x67", key: "maple-fang", level: 16, x: 7300, y: 2840 },
  { id: "x68", key: "bank-finskip", level: 14, x: 500, y: 2880 },
  { id: "x69", key: "bank-finskip", level: 14, x: 380, y: 3360 },
  { id: "x70", key: "bank-finskip", level: 14, x: 1060, y: 3200 },
  { id: "x71", key: "bank-finskip", level: 14, x: 1820, y: 3360 },
  { id: "x72", key: "bank-finskip", level: 14, x: 2860, y: 3560 },
  { id: "x73", key: "bank-finskip", level: 14, x: 2940, y: 2880 },
  { id: "x74", key: "bank-finskip", level: 14, x: 3620, y: 3040 },
  { id: "x75", key: "bank-finskip", level: 14, x: 3340, y: 3440 },
  { id: "x76", key: "bank-finskip", level: 14, x: 3820, y: 3440 },
  { id: "x77", key: "bank-finskip", level: 14, x: 3980, y: 2880 },
  { id: "x78", key: "log-grub", level: 14, x: 4620, y: 2880 },
  { id: "x79", key: "bank-finskip", level: 14, x: 4260, y: 3120 },
  { id: "x80", key: "bank-finskip", level: 14, x: 4140, y: 3480 },
  { id: "x81", key: "slate-pangolin", level: 16, x: 4460, y: 3560 },
  { id: "x82", key: "log-grub", level: 14, x: 5060, y: 2880 },
  { id: "x83", key: "log-grub", level: 14, x: 4820, y: 3240 },
  { id: "x84", key: "slate-pangolin", level: 15, x: 5500, y: 3240 },
  { id: "x85", key: "maple-fang", level: 16, x: 5780, y: 2880 },
  { id: "x86", key: "maple-fang", level: 16, x: 6460, y: 3000 },
  { id: "x87", key: "maple-fang", level: 16, x: 6900, y: 2960 },
  { id: "x88", key: "slate-pangolin", level: 16, x: 6740, y: 3440 },
  { id: "x89", key: "slate-pangolin", level: 16, x: 7260, y: 3440 },
  { id: "x90", key: "bank-finskip", level: 14, x: 940, y: 3920 },
  { id: "x91", key: "bank-finskip", level: 14, x: 1300, y: 3600 },
  { id: "x92", key: "bank-finskip", level: 14, x: 1660, y: 3920 },
  { id: "x93", key: "bank-finskip", level: 14, x: 2300, y: 3880 },
  { id: "x94", key: "bank-finskip", level: 14, x: 2700, y: 3920 },
  { id: "x95", key: "bank-finskip", level: 14, x: 3260, y: 3920 },
  { id: "x96", key: "bank-finskip", level: 14, x: 3780, y: 3920 },
  { id: "x97", key: "slate-pangolin", level: 16, x: 4780, y: 3920 },
  { id: "x98", key: "slate-pangolin", level: 16, x: 5060, y: 3600 },
  { id: "x99", key: "slate-pangolin", level: 16, x: 5340, y: 3920 },
  { id: "x100", key: "slate-pangolin", level: 16, x: 5820, y: 3600 },
  { id: "x101", key: "slate-pangolin", level: 16, x: 6300, y: 3920 },
  { id: "x102", key: "slate-pangolin", level: 16, x: 6900, y: 3920 },
];
// ต่อช่อง (เดิม+เพิ่ม · ~ = เดินไม่ถึง) รวม 0+102 = 102
// row 0:   0+1   0+1   0+1   0+1   0+1   0+1   0+2   0+1
// row 1:   0+1  ~0+0   0+1   0+2   0+4   0+4   0+5   0+2
// row 2:  ~0+0   0+1   0+1   0+3   0+3   0+3   0+4   0+2
// row 3:   0+1   0+2   0+4   0+5   0+2   0+4   0+3   0+1
// row 4:   0+2   0+2   0+1   0+4   0+5   0+3   0+2   0+3
// row 5:   0+1   0+2   0+2   0+2   0+1   0+2   0+2   0+1
// เพิ่มตามชนิด: bank-finskip Lv13×13, bank-finskip Lv14×25, log-grub Lv14×14, longwing-hornet Lv12×9, longwing-hornet Lv13×3, maple-fang Lv15×4, maple-fang Lv16×6, slate-pangolin Lv15×3, slate-pangolin Lv16×9, stairs-ringtail-civet Lv16×16

// สร้างด้วย tools/farm-crowd-plan.mts plum-ridge-01 (2026-12-24 · จุดเดิมของ Codex 0 จุด · ที่วางได้ร่วมทุกชุดสวิตช์)
const PLUM_SITES: readonly CrowdSite[] = [
  { id: "x1", key: "stairs-hidden-pear", level: 16, x: 940, y: 480 },
  { id: "x2", key: "stairs-hidden-pear", level: 16, x: 1900, y: 680 },
  { id: "x3", key: "stairs-hidden-pear", level: 16, x: 2380, y: 480 },
  { id: "x4", key: "log-grub", level: 14, x: 2900, y: 680 },
  { id: "x5", key: "rookie-goblin", level: 12, x: 4420, y: 480 },
  { id: "x6", key: "rookie-goblin", level: 12, x: 5340, y: 680 },
  { id: "x7", key: "rookie-goblin", level: 12, x: 6300, y: 480 },
  { id: "x8", key: "thorn-chestnut", level: 12, x: 7420, y: 560 },
  { id: "x9", key: "stairs-hidden-pear", level: 16, x: 460, y: 920 },
  { id: "x10", key: "stairs-hidden-pear", level: 16, x: 940, y: 1080 },
  { id: "x11", key: "stairs-hidden-pear", level: 16, x: 1380, y: 720 },
  { id: "x12", key: "stairs-hidden-pear", level: 16, x: 1540, y: 1200 },
  { id: "x13", key: "stairs-hidden-pear", level: 16, x: 1180, y: 1400 },
  { id: "x14", key: "stairs-hidden-pear", level: 16, x: 2300, y: 960 },
  { id: "x15", key: "stairs-hidden-pear", level: 16, x: 2700, y: 1280 },
  { id: "x16", key: "rookie-goblin", level: 12, x: 3620, y: 720 },
  { id: "x17", key: "log-grub", level: 14, x: 3260, y: 840 },
  { id: "x18", key: "stairs-hidden-pear", level: 16, x: 3300, y: 1240 },
  { id: "x19", key: "rookie-goblin", level: 12, x: 4780, y: 1080 },
  { id: "x20", key: "log-grub", level: 14, x: 3860, y: 1400 },
  { id: "x21", key: "rookie-goblin", level: 12, x: 5220, y: 1360 },
  { id: "x22", key: "rookie-goblin", level: 12, x: 5740, y: 1400 },
  { id: "x23", key: "rookie-goblin", level: 12, x: 5860, y: 840 },
  { id: "x24", key: "thorn-chestnut", level: 12, x: 6620, y: 1320 },
  { id: "x25", key: "thorn-chestnut", level: 12, x: 6860, y: 760 },
  { id: "x26", key: "thorn-chestnut", level: 12, x: 7300, y: 1160 },
  { id: "x27", key: "maple-fang", level: 16, x: 460, y: 1600 },
  { id: "x28", key: "stairs-hidden-pear", level: 16, x: 1660, y: 1800 },
  { id: "x29", key: "stairs-hidden-pear", level: 16, x: 980, y: 1840 },
  { id: "x30", key: "stairs-hidden-pear", level: 16, x: 1900, y: 2120 },
  { id: "x31", key: "stairs-hidden-pear", level: 16, x: 2100, y: 1440 },
  { id: "x32", key: "stairs-hidden-pear", level: 16, x: 2340, y: 2120 },
  { id: "x33", key: "log-grub", level: 14, x: 3220, y: 1960 },
  { id: "x34", key: "log-grub", level: 14, x: 3780, y: 2000 },
  { id: "x35", key: "log-grub", level: 14, x: 4460, y: 1600 },
  { id: "x36", key: "rookie-goblin", level: 12, x: 4780, y: 1760 },
  { id: "x37", key: "log-grub", level: 14, x: 4180, y: 1920 },
  { id: "x38", key: "log-grub", level: 14, x: 5140, y: 1800 },
  { id: "x39", key: "longwing-hornet", level: 13, x: 5500, y: 2040 },
  { id: "x40", key: "longwing-hornet", level: 13, x: 4820, y: 2120 },
  { id: "x41", key: "thorn-chestnut", level: 12, x: 6220, y: 1600 },
  { id: "x42", key: "thorn-chestnut", level: 12, x: 6660, y: 1800 },
  { id: "x43", key: "thorn-chestnut", level: 12, x: 6300, y: 2080 },
  { id: "x44", key: "thorn-chestnut", level: 12, x: 7420, y: 1720 },
  { id: "x45", key: "maple-fang", level: 16, x: 460, y: 2840 },
  { id: "x46", key: "maple-fang", level: 16, x: 1420, y: 2320 },
  { id: "x47", key: "maple-fang", level: 16, x: 1900, y: 2840 },
  { id: "x48", key: "stairs-hidden-pear", level: 16, x: 2860, y: 2440 },
  { id: "x49", key: "maple-fang", level: 16, x: 2020, y: 2480 },
  { id: "x50", key: "maple-fang", level: 16, x: 2380, y: 2640 },
  { id: "x51", key: "log-grub", level: 14, x: 3500, y: 2160 },
  { id: "x52", key: "log-grub", level: 14, x: 3380, y: 2440 },
  { id: "x53", key: "log-grub", level: 14, x: 3540, y: 2680 },
  { id: "x54", key: "stairs-hidden-pear", level: 16, x: 2940, y: 2800 },
  { id: "x55", key: "log-grub", level: 14, x: 3860, y: 2560 },
  { id: "x56", key: "longwing-hornet", level: 13, x: 5020, y: 2440 },
  { id: "x57", key: "longwing-hornet", level: 13, x: 5420, y: 2520 },
  { id: "x58", key: "longwing-hornet", level: 13, x: 5020, y: 2840 },
  { id: "x59", key: "thorn-chestnut", level: 12, x: 5860, y: 2320 },
  { id: "x60", key: "thorn-chestnut", level: 12, x: 6620, y: 2360 },
  { id: "x61", key: "thorn-chestnut", level: 12, x: 5820, y: 2600 },
  { id: "x62", key: "thorn-chestnut", level: 12, x: 6220, y: 2600 },
  { id: "x63", key: "thorn-chestnut", level: 12, x: 6740, y: 2760 },
  { id: "x64", key: "maple-fang", level: 15, x: 900, y: 3120 },
  { id: "x65", key: "maple-fang", level: 16, x: 460, y: 3440 },
  { id: "x66", key: "maple-fang", level: 15, x: 1420, y: 3080 },
  { id: "x67", key: "maple-fang", level: 16, x: 1780, y: 3240 },
  { id: "x68", key: "maple-fang", level: 15, x: 980, y: 3520 },
  { id: "x69", key: "log-grub", level: 14, x: 2660, y: 3040 },
  { id: "x70", key: "log-grub", level: 14, x: 2860, y: 3400 },
  { id: "x71", key: "maple-fang", level: 16, x: 2420, y: 3480 },
  { id: "x72", key: "log-grub", level: 14, x: 3300, y: 2920 },
  { id: "x73", key: "log-grub", level: 14, x: 3740, y: 2920 },
  { id: "x74", key: "log-grub", level: 14, x: 3660, y: 3280 },
  { id: "x75", key: "log-grub", level: 14, x: 4380, y: 2880 },
  { id: "x76", key: "longwing-hornet", level: 13, x: 4540, y: 3200 },
  { id: "x77", key: "log-grub", level: 14, x: 4220, y: 3360 },
  { id: "x78", key: "longwing-hornet", level: 13, x: 5380, y: 2920 },
  { id: "x79", key: "longwing-hornet", level: 13, x: 4900, y: 3240 },
  { id: "x80", key: "longwing-hornet", level: 13, x: 5380, y: 3320 },
  { id: "x81", key: "longwing-hornet", level: 13, x: 5780, y: 2880 },
  { id: "x82", key: "longwing-hornet", level: 13, x: 6420, y: 3200 },
  { id: "x83", key: "longwing-hornet", level: 13, x: 6020, y: 3240 },
  { id: "x84", key: "thorn-chestnut", level: 12, x: 7100, y: 2880 },
  { id: "x85", key: "thorn-chestnut", level: 12, x: 7420, y: 3080 },
  { id: "x86", key: "thorn-chestnut", level: 12, x: 6900, y: 3360 },
  { id: "x87", key: "maple-fang", level: 16, x: 820, y: 3920 },
  { id: "x88", key: "maple-fang", level: 15, x: 1340, y: 3600 },
  { id: "x89", key: "maple-fang", level: 16, x: 1620, y: 3920 },
  { id: "x90", key: "maple-fang", level: 16, x: 1940, y: 3600 },
  { id: "x91", key: "maple-fang", level: 16, x: 2660, y: 3920 },
  { id: "x92", key: "log-grub", level: 14, x: 3220, y: 3600 },
  { id: "x93", key: "longwing-hornet", level: 13, x: 3820, y: 3760 },
  { id: "x94", key: "longwing-hornet", level: 13, x: 4660, y: 3600 },
  { id: "x95", key: "longwing-hornet", level: 13, x: 4300, y: 3920 },
  { id: "x96", key: "longwing-hornet", level: 13, x: 5460, y: 3920 },
  { id: "x97", key: "longwing-hornet", level: 13, x: 5900, y: 3600 },
  { id: "x98", key: "longwing-hornet", level: 13, x: 6420, y: 3720 },
  { id: "x99", key: "thorn-chestnut", level: 12, x: 7420, y: 3840 },
];
// ต่อช่อง (เดิม+เพิ่ม · ~ = เดินไม่ถึง) รวม 0+99 = 99
// row 0:   0+1   0+1   0+1   0+1   0+1   0+1   0+1   0+1  ~0+0
// row 1:   0+2   0+3   0+2   0+3   0+2   0+2   0+2   0+2  ~0+0
// row 2:   0+1   0+3   0+2   0+2   0+3   0+3   0+3   0+1  ~0+0
// row 3:   0+1   0+2   0+3   0+4   0+1   0+3   0+4   0+1  ~0+0
// row 4:   0+2   0+3   0+3   0+3   0+3   0+3   0+3   0+3  ~0+0
// row 5:   0+1   0+2   0+2   0+2   0+2   0+1   0+2   0+1  ~0+0
// row 6:  ~0+0  ~0+0  ~0+0  ~0+0  ~0+0  ~0+0  ~0+0  ~0+0  ~0+0
// เพิ่มตามชนิด: log-grub Lv14×20, longwing-hornet Lv13×18, maple-fang Lv15×4, maple-fang Lv16×13, rookie-goblin Lv12×9, stairs-hidden-pear Lv16×18, thorn-chestnut Lv12×17

// สร้างด้วย tools/farm-crowd-plan.mts sun-ruins-01 (2026-12-24 · จุดเดิมของ Codex 0 จุด · ที่วางได้ร่วมทุกชุดสวิตช์)
const SUN_SITES: readonly CrowdSite[] = [
  { id: "x1", key: "stairs-gale-hawk", level: 18, x: 420, y: 520 },
  { id: "x2", key: "stairs-gale-hawk", level: 18, x: 1420, y: 440 },
  { id: "x3", key: "maple-fang", level: 17, x: 2860, y: 680 },
  { id: "x4", key: "maple-fang", level: 16, x: 3820, y: 440 },
  { id: "x5", key: "maple-fang", level: 17, x: 3380, y: 680 },
  { id: "x6", key: "slate-pangolin", level: 15, x: 4740, y: 440 },
  { id: "x7", key: "slate-pangolin", level: 15, x: 4460, y: 680 },
  { id: "x8", key: "slate-pangolin", level: 15, x: 5140, y: 440 },
  { id: "x9", key: "slate-pangolin", level: 15, x: 5900, y: 480 },
  { id: "x10", key: "log-grub", level: 14, x: 6660, y: 520 },
  { id: "x11", key: "stairs-gale-hawk", level: 18, x: 820, y: 720 },
  { id: "x12", key: "stairs-gale-hawk", level: 18, x: 620, y: 1040 },
  { id: "x13", key: "stairs-gale-hawk", level: 18, x: 780, y: 1400 },
  { id: "x14", key: "stairs-gale-hawk", level: 18, x: 1140, y: 1280 },
  { id: "x15", key: "stairs-wavefin-viper", level: 18, x: 1900, y: 1400 },
  { id: "x16", key: "stairs-gale-hawk", level: 18, x: 2060, y: 720 },
  { id: "x17", key: "maple-fang", level: 17, x: 2420, y: 1000 },
  { id: "x18", key: "maple-fang", level: 17, x: 2260, y: 1360 },
  { id: "x19", key: "stairs-ringtail-civet", level: 17, x: 2660, y: 1400 },
  { id: "x20", key: "maple-fang", level: 16, x: 3620, y: 760 },
  { id: "x21", key: "maple-fang", level: 17, x: 3100, y: 840 },
  { id: "x22", key: "maple-fang", level: 17, x: 3500, y: 1080 },
  { id: "x23", key: "maple-fang", level: 16, x: 3700, y: 1360 },
  { id: "x24", key: "maple-fang", level: 16, x: 3860, y: 880 },
  { id: "x25", key: "maple-fang", level: 16, x: 4420, y: 1080 },
  { id: "x26", key: "maple-fang", level: 16, x: 4060, y: 1280 },
  { id: "x27", key: "slate-pangolin", level: 15, x: 4780, y: 1400 },
  { id: "x28", key: "slate-pangolin", level: 15, x: 4860, y: 840 },
  { id: "x29", key: "slate-pangolin", level: 15, x: 5620, y: 840 },
  { id: "x30", key: "slate-pangolin", level: 15, x: 5220, y: 1080 },
  { id: "x31", key: "log-grub", level: 14, x: 5740, y: 1320 },
  { id: "x32", key: "log-grub", level: 14, x: 6260, y: 880 },
  { id: "x33", key: "log-grub", level: 14, x: 6660, y: 960 },
  { id: "x34", key: "log-grub", level: 14, x: 6140, y: 1240 },
  { id: "x35", key: "log-grub", level: 14, x: 6580, y: 1320 },
  { id: "x36", key: "stairs-gale-hawk", level: 18, x: 420, y: 1560 },
  { id: "x37", key: "stairs-gale-hawk", level: 18, x: 1020, y: 1640 },
  { id: "x38", key: "stairs-gale-hawk", level: 18, x: 1380, y: 1720 },
  { id: "x39", key: "stairs-gale-hawk", level: 18, x: 1780, y: 1760 },
  { id: "x40", key: "stairs-gale-hawk", level: 18, x: 2220, y: 1760 },
  { id: "x41", key: "stairs-ringtail-civet", level: 17, x: 2660, y: 1800 },
  { id: "x42", key: "stairs-wavefin-viper", level: 17, x: 2020, y: 2120 },
  { id: "x43", key: "stairs-ringtail-civet", level: 17, x: 2460, y: 2120 },
  { id: "x44", key: "maple-fang", level: 17, x: 3380, y: 1480 },
  { id: "x45", key: "stairs-ringtail-civet", level: 16, x: 3820, y: 2120 },
  { id: "x46", key: "slate-pangolin", level: 15, x: 4500, y: 1440 },
  { id: "x47", key: "slate-pangolin", level: 15, x: 4340, y: 1680 },
  { id: "x48", key: "maple-fang", level: 16, x: 3900, y: 1720 },
  { id: "x49", key: "slate-pangolin", level: 15, x: 4580, y: 1880 },
  { id: "x50", key: "slate-pangolin", level: 15, x: 4140, y: 1960 },
  { id: "x51", key: "slate-pangolin", level: 15, x: 5100, y: 1440 },
  { id: "x52", key: "slate-pangolin", level: 15, x: 5340, y: 1680 },
  { id: "x53", key: "slate-pangolin", level: 15, x: 4860, y: 1800 },
  { id: "x54", key: "log-grub", level: 14, x: 5660, y: 1800 },
  { id: "x55", key: "log-grub", level: 14, x: 6660, y: 2120 },
  { id: "x56", key: "stairs-wavefin-viper", level: 18, x: 540, y: 2200 },
  { id: "x57", key: "stairs-wavefin-viper", level: 18, x: 660, y: 2840 },
  { id: "x58", key: "stairs-wavefin-viper", level: 18, x: 1580, y: 2160 },
  { id: "x59", key: "stairs-wavefin-viper", level: 18, x: 1180, y: 2440 },
  { id: "x60", key: "stairs-wavefin-viper", level: 17, x: 1820, y: 2600 },
  { id: "x61", key: "stairs-wavefin-viper", level: 17, x: 2780, y: 2440 },
  { id: "x62", key: "stairs-wavefin-viper", level: 17, x: 2180, y: 2480 },
  { id: "x63", key: "stairs-ringtail-civet", level: 17, x: 2700, y: 2720 },
  { id: "x64", key: "stairs-wavefin-viper", level: 17, x: 2380, y: 2760 },
  { id: "x65", key: "stairs-wavefin-viper", level: 17, x: 2060, y: 2800 },
  { id: "x66", key: "stairs-ringtail-civet", level: 16, x: 3340, y: 2400 },
  { id: "x67", key: "stairs-ringtail-civet", level: 16, x: 3740, y: 2560 },
  { id: "x68", key: "stairs-ringtail-civet", level: 17, x: 2980, y: 2840 },
  { id: "x69", key: "stairs-ringtail-civet", level: 17, x: 3420, y: 2840 },
  { id: "x70", key: "slate-pangolin", level: 15, x: 4420, y: 2160 },
  { id: "x71", key: "slate-pangolin", level: 16, x: 4740, y: 2200 },
  { id: "x72", key: "stairs-ringtail-civet", level: 16, x: 4020, y: 2480 },
  { id: "x73", key: "slate-pangolin", level: 16, x: 4500, y: 2480 },
  { id: "x74", key: "slate-pangolin", level: 15, x: 4220, y: 2640 },
  { id: "x75", key: "slate-pangolin", level: 16, x: 5060, y: 2160 },
  { id: "x76", key: "log-grub", level: 14, x: 5580, y: 2160 },
  { id: "x77", key: "slate-pangolin", level: 16, x: 4860, y: 2520 },
  { id: "x78", key: "log-grub", level: 14, x: 6260, y: 2480 },
  { id: "x79", key: "log-grub", level: 15, x: 5780, y: 2600 },
  { id: "x80", key: "log-grub", level: 14, x: 6620, y: 2840 },
  { id: "x81", key: "stairs-wavefin-viper", level: 18, x: 780, y: 3160 },
  { id: "x82", key: "stairs-wavefin-viper", level: 18, x: 420, y: 3320 },
  { id: "x83", key: "stairs-wavefin-viper", level: 18, x: 940, y: 3480 },
  { id: "x84", key: "stairs-wavefin-viper", level: 18, x: 1860, y: 3040 },
  { id: "x85", key: "stairs-wavefin-viper", level: 18, x: 1420, y: 3240 },
  { id: "x86", key: "stairs-wavefin-viper", level: 18, x: 1900, y: 3480 },
  { id: "x87", key: "stairs-ringtail-civet", level: 17, x: 2540, y: 3080 },
  { id: "x88", key: "stairs-wavefin-viper", level: 18, x: 2180, y: 3160 },
  { id: "x89", key: "stairs-wavefin-viper", level: 18, x: 2140, y: 3400 },
  { id: "x90", key: "stairs-wavefin-viper", level: 18, x: 2420, y: 3440 },
  { id: "x91", key: "stairs-ringtail-civet", level: 17, x: 2740, y: 3480 },
  { id: "x92", key: "stairs-ringtail-civet", level: 17, x: 2900, y: 3200 },
  { id: "x93", key: "stairs-ringtail-civet", level: 17, x: 3340, y: 3200 },
  { id: "x94", key: "stairs-ringtail-civet", level: 17, x: 3100, y: 3480 },
  { id: "x95", key: "stairs-ringtail-civet", level: 16, x: 3660, y: 3480 },
  { id: "x96", key: "stairs-ringtail-civet", level: 16, x: 4660, y: 2880 },
  { id: "x97", key: "stairs-ringtail-civet", level: 16, x: 3860, y: 2960 },
  { id: "x98", key: "stairs-ringtail-civet", level: 16, x: 4540, y: 3440 },
  { id: "x99", key: "log-grub", level: 14, x: 5140, y: 3080 },
  { id: "x100", key: "slate-pangolin", level: 15, x: 5740, y: 3080 },
  { id: "x101", key: "stairs-ringtail-civet", level: 16, x: 4980, y: 3480 },
  { id: "x102", key: "log-grub", level: 14, x: 5500, y: 3480 },
  { id: "x103", key: "log-grub", level: 15, x: 6180, y: 2960 },
  { id: "x104", key: "log-grub", level: 14, x: 6380, y: 3160 },
  { id: "x105", key: "log-grub", level: 14, x: 6660, y: 3240 },
  { id: "x106", key: "log-grub", level: 15, x: 5940, y: 3440 },
  { id: "x107", key: "log-grub", level: 14, x: 6340, y: 3480 },
];
// ต่อช่อง (เดิม+เพิ่ม · ~ = เดินไม่ถึง) รวม 0+107 = 107
// row 0:   0+1   0+1   0+1   0+2   0+2   0+1   0+2  ~0+0
// row 1:   0+3   0+2   0+4   0+4   0+4   0+4   0+4  ~0+0
// row 2:   0+1   0+3   0+4   0+2   0+5   0+4   0+1  ~0+0
// row 3:   0+2   0+3   0+5   0+4   0+5   0+3   0+3  ~0+0
// row 4:   0+3   0+3   0+5   0+4   0+3   0+4   0+5  ~0+0
// row 5:  ~0+0  ~0+0  ~0+0  ~0+0  ~0+0  ~0+0  ~0+0  ~0+0
// เพิ่มตามชนิด: log-grub Lv14×16, log-grub Lv15×3, maple-fang Lv16×7, maple-fang Lv17×7, slate-pangolin Lv15×18, slate-pangolin Lv16×4, stairs-gale-hawk Lv18×12, stairs-ringtail-civet Lv16×9, stairs-ringtail-civet Lv17×11, stairs-wavefin-viper Lv17×6, stairs-wavefin-viper Lv18×14

// สร้างด้วย tools/farm-crowd-plan.mts wildwood-01 (2026-12-24 · จุดเดิมของ Codex 0 จุด · ที่วางได้ร่วมทุกชุดสวิตช์)
const WILDWOOD_SITES: readonly CrowdSite[] = [
  { id: "x1", key: "stairs-wavefin-viper", level: 19, x: 980, y: 540 },
  { id: "x2", key: "stairs-wavefin-viper", level: 19, x: 2500, y: 540 },
  { id: "x3", key: "stairs-wavefin-viper", level: 19, x: 3020, y: 580 },
  { id: "x4", key: "stairs-gale-hawk", level: 19, x: 4660, y: 540 },
  { id: "x5", key: "stairs-gale-hawk", level: 18, x: 7140, y: 580 },
  { id: "x6", key: "stairs-gale-hawk", level: 18, x: 8340, y: 540 },
  { id: "x7", key: "maple-fang", level: 16, x: 9580, y: 700 },
  { id: "x8", key: "stairs-wavefin-viper", level: 19, x: 540, y: 900 },
  { id: "x9", key: "stairs-sunhorn-ram", level: 20, x: 780, y: 1180 },
  { id: "x10", key: "stairs-wavefin-viper", level: 19, x: 1260, y: 740 },
  { id: "x11", key: "stairs-wavefin-viper", level: 19, x: 3460, y: 860 },
  { id: "x12", key: "stairs-wavefin-viper", level: 19, x: 4220, y: 940 },
  { id: "x13", key: "stairs-gale-hawk", level: 19, x: 5460, y: 740 },
  { id: "x14", key: "stairs-gale-hawk", level: 18, x: 5140, y: 1180 },
  { id: "x15", key: "stairs-gale-hawk", level: 19, x: 5540, y: 1260 },
  { id: "x16", key: "stairs-gale-hawk", level: 19, x: 6140, y: 740 },
  { id: "x17", key: "stairs-gale-hawk", level: 19, x: 6540, y: 940 },
  { id: "x18", key: "stairs-gale-hawk", level: 19, x: 5940, y: 1180 },
  { id: "x19", key: "stairs-gale-hawk", level: 18, x: 7540, y: 780 },
  { id: "x20", key: "maple-fang", level: 16, x: 9100, y: 940 },
  { id: "x21", key: "maple-fang", level: 16, x: 8860, y: 1420 },
  { id: "x22", key: "maple-fang", level: 16, x: 9220, y: 1420 },
  { id: "x23", key: "stairs-sunhorn-ram", level: 20, x: 500, y: 1460 },
  { id: "x24", key: "stairs-wavefin-viper", level: 19, x: 1180, y: 1620 },
  { id: "x25", key: "stairs-wavefin-viper", level: 19, x: 1540, y: 1780 },
  { id: "x26", key: "stairs-wavefin-viper", level: 19, x: 980, y: 1860 },
  { id: "x27", key: "stairs-gale-hawk", level: 18, x: 6260, y: 1580 },
  { id: "x28", key: "stairs-gale-hawk", level: 18, x: 5780, y: 1740 },
  { id: "x29", key: "stairs-gale-hawk", level: 18, x: 6260, y: 2060 },
  { id: "x30", key: "stairs-gale-hawk", level: 18, x: 7660, y: 1700 },
  { id: "x31", key: "stairs-gale-hawk", level: 18, x: 8020, y: 1540 },
  { id: "x32", key: "maple-fang", level: 16, x: 8260, y: 1860 },
  { id: "x33", key: "stairs-gale-hawk", level: 18, x: 7860, y: 2140 },
  { id: "x34", key: "maple-fang", level: 16, x: 9020, y: 1660 },
  { id: "x35", key: "maple-fang", level: 16, x: 8700, y: 1740 },
  { id: "x36", key: "maple-fang", level: 16, x: 9300, y: 1740 },
  { id: "x37", key: "maple-fang", level: 16, x: 9020, y: 1940 },
  { id: "x38", key: "stairs-sunhorn-ram", level: 20, x: 1100, y: 2180 },
  { id: "x39", key: "stairs-wavefin-viper", level: 19, x: 1460, y: 2180 },
  { id: "x40", key: "stairs-sunhorn-ram", level: 20, x: 1580, y: 2700 },
  { id: "x41", key: "stairs-wavefin-viper", level: 19, x: 1940, y: 2420 },
  { id: "x42", key: "stairs-sunhorn-ram", level: 20, x: 2380, y: 2860 },
  { id: "x43", key: "stairs-hidden-pear", level: 17, x: 6700, y: 2460 },
  { id: "x44", key: "stairs-gale-hawk", level: 18, x: 6140, y: 2500 },
  { id: "x45", key: "stairs-gale-hawk", level: 18, x: 6420, y: 2580 },
  { id: "x46", key: "stairs-hidden-pear", level: 17, x: 6020, y: 2780 },
  { id: "x47", key: "stairs-gale-hawk", level: 18, x: 6900, y: 2180 },
  { id: "x48", key: "stairs-gale-hawk", level: 18, x: 7260, y: 2220 },
  { id: "x49", key: "stairs-gale-hawk", level: 18, x: 7060, y: 2460 },
  { id: "x50", key: "stairs-hidden-pear", level: 17, x: 6860, y: 2700 },
  { id: "x51", key: "maple-fang", level: 16, x: 7220, y: 2740 },
  { id: "x52", key: "maple-fang", level: 16, x: 8220, y: 2580 },
  { id: "x53", key: "maple-fang", level: 16, x: 7780, y: 2780 },
  { id: "x54", key: "stairs-sunhorn-ram", level: 20, x: 500, y: 3420 },
  { id: "x55", key: "stairs-sunhorn-ram", level: 20, x: 940, y: 3540 },
  { id: "x56", key: "stairs-sunhorn-ram", level: 20, x: 1220, y: 2980 },
  { id: "x57", key: "stairs-sunhorn-ram", level: 20, x: 1700, y: 3260 },
  { id: "x58", key: "stairs-sunhorn-ram", level: 20, x: 1940, y: 2900 },
  { id: "x59", key: "stairs-wavefin-viper", level: 19, x: 2620, y: 3020 },
  { id: "x60", key: "stairs-ember-squirrel", level: 20, x: 2340, y: 3180 },
  { id: "x61", key: "stairs-ember-squirrel", level: 20, x: 2620, y: 3340 },
  { id: "x62", key: "stairs-ember-squirrel", level: 20, x: 2900, y: 2900 },
  { id: "x63", key: "stairs-ember-squirrel", level: 20, x: 3700, y: 3420 },
  { id: "x64", key: "stairs-hidden-pear", level: 17, x: 4780, y: 3060 },
  { id: "x65", key: "stairs-hidden-pear", level: 17, x: 5740, y: 2900 },
  { id: "x66", key: "stairs-hidden-pear", level: 17, x: 5140, y: 3180 },
  { id: "x67", key: "stairs-hidden-pear", level: 17, x: 4940, y: 3500 },
  { id: "x68", key: "stairs-hidden-pear", level: 17, x: 6340, y: 2900 },
  { id: "x69", key: "stairs-hidden-pear", level: 17, x: 6140, y: 3260 },
  { id: "x70", key: "stairs-hidden-pear", level: 17, x: 5780, y: 3340 },
  { id: "x71", key: "stairs-hidden-pear", level: 17, x: 6740, y: 2980 },
  { id: "x72", key: "maple-fang", level: 16, x: 8620, y: 3460 },
  { id: "x73", key: "maple-fang", level: 16, x: 9340, y: 3060 },
  { id: "x74", key: "maple-fang", level: 16, x: 8900, y: 3260 },
  { id: "x75", key: "maple-fang", level: 16, x: 9100, y: 3540 },
  { id: "x76", key: "stairs-sunhorn-ram", level: 20, x: 900, y: 3860 },
  { id: "x77", key: "stairs-sunhorn-ram", level: 20, x: 580, y: 3940 },
  { id: "x78", key: "stairs-ember-squirrel", level: 19, x: 4140, y: 4300 },
  { id: "x79", key: "maple-fang", level: 16, x: 9300, y: 4300 },
  { id: "x80", key: "stairs-sunhorn-ram", level: 20, x: 940, y: 4380 },
  { id: "x81", key: "stairs-sunhorn-ram", level: 20, x: 660, y: 4860 },
  { id: "x82", key: "stairs-sunhorn-ram", level: 20, x: 1140, y: 4700 },
  { id: "x83", key: "stairs-ember-squirrel", level: 20, x: 1620, y: 4780 },
  { id: "x84", key: "stairs-ember-squirrel", level: 20, x: 1860, y: 4980 },
  { id: "x85", key: "stairs-ember-squirrel", level: 20, x: 1940, y: 4700 },
  { id: "x86", key: "stairs-ember-squirrel", level: 20, x: 2700, y: 4740 },
  { id: "x87", key: "stairs-ember-squirrel", level: 19, x: 3660, y: 4340 },
  { id: "x88", key: "stairs-ember-squirrel", level: 19, x: 3780, y: 4820 },
  { id: "x89", key: "stairs-ember-squirrel", level: 19, x: 3900, y: 4540 },
  { id: "x90", key: "stairs-ember-squirrel", level: 19, x: 4180, y: 4700 },
  { id: "x91", key: "stairs-hidden-pear", level: 17, x: 5740, y: 4900 },
  { id: "x92", key: "stairs-hidden-pear", level: 17, x: 5820, y: 4540 },
  { id: "x93", key: "stairs-hidden-pear", level: 17, x: 6700, y: 4620 },
  { id: "x94", key: "stairs-hidden-pear", level: 17, x: 6180, y: 4660 },
  { id: "x95", key: "stairs-hidden-pear", level: 17, x: 7100, y: 4420 },
  { id: "x96", key: "stairs-hidden-pear", level: 17, x: 6980, y: 4740 },
  { id: "x97", key: "stairs-hidden-pear", level: 17, x: 7300, y: 4860 },
  { id: "x98", key: "stairs-hidden-pear", level: 17, x: 6860, y: 5020 },
  { id: "x99", key: "maple-fang", level: 16, x: 8020, y: 4380 },
  { id: "x100", key: "stairs-hidden-pear", level: 17, x: 8060, y: 4660 },
  { id: "x101", key: "maple-fang", level: 17, x: 8380, y: 4660 },
  { id: "x102", key: "stairs-hidden-pear", level: 17, x: 7780, y: 4740 },
  { id: "x103", key: "stairs-hidden-pear", level: 17, x: 8140, y: 5020 },
  { id: "x104", key: "maple-fang", level: 17, x: 8740, y: 4420 },
  { id: "x105", key: "maple-fang", level: 17, x: 9060, y: 4620 },
  { id: "x106", key: "stairs-sunhorn-ram", level: 20, x: 1540, y: 5060 },
  { id: "x107", key: "stairs-ember-squirrel", level: 20, x: 2140, y: 5100 },
  { id: "x108", key: "stairs-ember-squirrel", level: 20, x: 3220, y: 5100 },
];
// ต่อช่อง (เดิม+เพิ่ม · ~ = เดินไม่ถึง) รวม 0+108 = 108
// row 0:  ~0+0   0+1   0+1   0+1   0+1  ~0+0  ~0+0   0+1   0+1   0+1  ~0+0
// row 1:   0+2   0+1  ~0+0   0+1   0+1   0+3   0+3   0+1  ~0+0   0+3  ~0+0
// row 2:   0+1   0+3  ~0+0  ~0+0  ~0+0  ~0+0   0+3   0+1   0+3   0+4  ~0+0
// row 3:  ~0+0   0+3   0+2  ~0+0  ~0+0  ~0+0   0+4   0+5   0+2  ~0+0  ~0+0
// row 4:   0+2   0+2   0+4   0+2   0+1   0+3   0+3   0+1   0+1   0+3  ~0+0
// row 5:   0+2  ~0+0  ~0+0  ~0+0   0+1  ~0+0  ~0+0  ~0+0  ~0+0   0+1  ~0+0
// row 6:   0+2   0+3   0+2   0+2   0+2   0+1   0+3   0+4   0+5   0+2  ~0+0
// row 7:  ~0+0   0+1   0+1   0+1  ~0+0  ~0+0  ~0+0  ~0+0  ~0+0  ~0+0  ~0+0
// เพิ่มตามชนิด: maple-fang Lv16×18, maple-fang Lv17×3, stairs-ember-squirrel Lv19×5, stairs-ember-squirrel Lv20×10, stairs-gale-hawk Lv18×15, stairs-gale-hawk Lv19×6, stairs-hidden-pear Lv17×22, stairs-sunhorn-ram Lv20×16, stairs-wavefin-viper Lv19×13

// ทางเดินของป่าพฤกษา (ลากจาก previews/wildwood/overview.jpg 1600 × 900 · 1 พิกเซล = 6.3 px โลก) · หัวหน้าสั่ง 24 ธ.ค.:
// คงเพดาน 110 แต่รวมมอนเป็นกลุ่มตามทางเดินแทนการกระจายทั่วป่า · ใช้เฉพาะวงทางหลัก ทางลัดสั้น (ข้างตาน้ำ
// ทางในลงเสาเถาวัลย์ ทางกลางใต้) และทางลงจากช่องเขาเหนือ (ประตูยังปิด) เว้นไว้ไม่วางมอน มอนจะได้ถี่ขึ้นบนวงหลัก
const WILDWOOD_PATHS = traceOf(10080, 5670, 1600, 900, [
  [[607, 85], [480, 98], [380, 88], [250, 76], [140, 76], [92, 115], [76, 195], [95, 245], [165, 292], [255, 330], [280, 348]], // วงตะวันตกเฉียงเหนือ
  [[280, 348], [272, 390], [300, 440], [332, 466]], // ลงทางกลาง
  [[607, 85], [700, 105], [800, 130], [880, 170], [912, 205], [925, 255], [975, 305], [1022, 345], [1030, 400], [1008, 432]], // รอบต้นพฤกษาฝั่งตะวันออก
  [[332, 466], [450, 490], [600, 505], [750, 510], [900, 495], [950, 478], [1008, 432], [1150, 424], [1250, 440], [1350, 462], [1440, 466], [1600, 452]], // ทางกลางถึงซุ้มศิลา
  [[912, 205], [1000, 162], [1100, 112], [1250, 76], [1350, 66], [1450, 86], [1495, 132], [1490, 205], [1430, 262], [1300, 287], [1200, 302], [1150, 342], [1120, 400], [1110, 426]], // วงเสาสุริยัน
  [[332, 466], [240, 477], [180, 502], [120, 562], [90, 640], [110, 720], [200, 780], [300, 795], [450, 790], [580, 762], [625, 715]], // วงขอนเห็ด
  [[1350, 462], [1420, 530], [1452, 620], [1432, 700], [1382, 742], [1250, 747], [1100, 752], [950, 766], [882, 790], [842, 812]], // วงกวางผู้พิทักษ์
]);

// ---------- ชุดที่ 2 (Lv 27–44) · ชนิด tower/camp/mill/grove ของ Codex · ทุกชนิดไม่ไล่ผู้เล่นก่อน (aggroRadius 0) ----------

// ที่ราบอัสนีบาต Lv 27–32 (7136 × 4014) · เข้าจากหอคอยทางเหนือ ไกลออกไปเลเวลสูงขึ้น (ตะวันออกไปเหมือง ตะวันตกไปลานผา)
const THUNDER_HABITATS = habitatsOf(7136, 4014, [
  ["camp-provision-rat", 27, 0.38, 0.12], ["camp-provision-rat", 28, 0.62, 0.14], // ทางลงจากหอเฝ้า
  ["camp-gale-wheel", 29, 0.12, 0.2], ["camp-gale-wheel", 30, 0.26, 0.4], // เสาล่อฟ้า ลูกแก้วพายุ
  ["camp-pollen-maw", 28, 0.12, 0.78], ["camp-pollen-maw", 29, 0.35, 0.82], // หญ้าทองตะวันตกเฉียงใต้
  ["camp-red-bluff-bison", 30, 0.5, 0.55], ["camp-red-bluff-bison", 31, 0.62, 0.7], // ผาวงพระจันทร์ แนวผาใต้
  ["camp-coal-pot", 30, 0.85, 0.68], ["camp-coal-pot", 30, 0.75, 0.85], // ต้นไม้ฟ้าผ่า
  ["mill-shale-gecko", 31, 0.8, 0.2], ["mill-shale-gecko", 32, 0.9, 0.45], // ซุ้มประตูเก่า ทางไปเหมือง
]);

// ลานผาอัคนี Lv 30–35 (7680 × 4320) · เข้าจากที่ราบอัสนีบาตทางตะวันออก สูงขึ้นไปทางบ่อลาวาตะวันตก
const EMBER_HABITATS = habitatsOf(7680, 4320, [
  ["camp-red-bluff-bison", 30, 0.82, 0.3], ["camp-red-bluff-bison", 31, 0.8, 0.72], // ทุ่งหญ้าตะวันออก
  ["camp-coal-pot", 30, 0.72, 0.5], ["camp-coal-pot", 30, 0.62, 0.78], // ผาใหญ่ฝั่งตะวันออก ปืนใหญ่
  ["mill-shale-gecko", 32, 0.55, 0.4], ["mill-shale-gecko", 33, 0.45, 0.6], // ผาใหญ่กลางแมพ
  ["mill-samara-scorpion", 33, 0.32, 0.85], ["mill-samara-scorpion", 34, 0.25, 0.5], // หญ้าแห้งใต้และตะวันตก
  ["mill-wind-kite", 34, 0.45, 0.2], ["mill-wind-kite", 35, 0.1, 0.22], // ซุ้มวิหาร บ่อลาวาเหนือ
  ["mill-dew-lynx", 35, 0.12, 0.62], ["mill-dew-lynx", 35, 0.2, 0.75], // บ่อน้ำร้อน
]);

// เหมืองเกลียวเหล็ก Lv 32–37 (7584 × 4266) · เข้าจากที่ราบอัสนีบาต (ตะวันตก) และค่ายกระโจม (เหนือ) สูงขึ้นไปทางสุสานเรือตะวันออก
const IRON_HABITATS = habitatsOf(7584, 4266, [
  ["mill-flour-mimic", 32, 0.58, 0.12], ["mill-flour-mimic", 33, 0.3, 0.15], // เกวียนเสบียงทางค่าย
  ["mill-shale-gecko", 32, 0.12, 0.35], ["mill-shale-gecko", 33, 0.2, 0.55], // หินแหลมตะวันตก
  ["mill-samara-scorpion", 34, 0.12, 0.8], ["mill-samara-scorpion", 34, 0.3, 0.75], // ดาบปัก เฟืองยักษ์
  ["mill-mill-fist", 35, 0.45, 0.4], ["mill-mill-fist", 36, 0.8, 0.18], // ปั้นจั่น โรงตีเหล็ก
  ["grove-timber-sawyer", 37, 0.8, 0.42], ["grove-timber-sawyer", 37, 0.78, 0.85], // ซากฟอสซิลตะวันออก
  ["grove-amber-cleft", 37, 0.72, 0.68], ["grove-amber-cleft", 37, 0.88, 0.6], // สายแร่ตะวันออกเฉียงใต้
]);

// สุสานเรือวิญญาณ Lv 34–39 (7568 × 4257) · เข้าจากเหมือง (ตะวันตก) และผากังหัน (เหนือ) สูงขึ้นไปทางแอ่งเกลือตะวันออก
const SPIRIT_HABITATS = habitatsOf(7568, 4257, [
  ["mill-wind-kite", 34, 0.2, 0.12], ["mill-wind-kite", 35, 0.12, 0.38], // ซุ้มระฆัง ตะเกียงตะวันตก
  ["mill-dew-lynx", 35, 0.3, 0.3], ["mill-dew-lynx", 36, 0.3, 0.55], // เรือเล็ก วงใน
  ["grove-goldfish-bell", 37, 0.6, 0.35], ["grove-goldfish-bell", 37, 0.72, 0.22], // เรือโคมไฟ
  ["grove-birch-whistler", 38, 0.12, 0.72], ["grove-birch-whistler", 38, 0.28, 0.82], // ผ้าแพรวิญญาณ
  ["grove-timber-sawyer", 38, 0.53, 0.78], ["grove-timber-sawyer", 39, 0.88, 0.62], // เรือเล็ก ตาข่าย
  ["grove-amber-cleft", 38, 0.85, 0.2], ["grove-amber-cleft", 39, 0.78, 0.5], // หินตะวันออก สมอ
]);

// แอ่งเกลือเหมันต์ Lv 36–41 (7840 × 4410) · เข้าจากสุสานเรือทางตะวันตก สูงขึ้นไปทางศาลาม่านเงาทางเหนือและโดมตะวันออก
const FROST_HABITATS = habitatsOf(7840, 4410, [
  ["mill-dew-lynx", 36, 0.15, 0.4], ["mill-dew-lynx", 36, 0.12, 0.7], // ตะเกียงตะวันตก
  ["grove-goldfish-bell", 37, 0.33, 0.75], ["grove-goldfish-bell", 38, 0.75, 0.7], // ลานเกลือ ลานน้ำแข็ง
  ["grove-amber-cleft", 37, 0.3, 0.3], ["grove-amber-cleft", 38, 0.45, 0.35], // หินวงสมอ
  ["grove-timber-sawyer", 38, 0.4, 0.62], ["grove-timber-sawyer", 39, 0.55, 0.8], // เกวียนเกลือ
  ["grove-birch-whistler", 39, 0.68, 0.35], ["grove-birch-whistler", 40, 0.55, 0.15], // ซุ้มระฆัง ทางเหนือ
  ["grove-heartroot-wraith", 41, 0.83, 0.15], ["grove-heartroot-wraith", 41, 0.92, 0.45], // โดมน้ำแข็ง ผลึกตะวันออก
]);

// ศาลาม่านเงา Lv 39–44 (8960 × 5040 · ธาตุมืด แต่ไม่มีชนิดธาตุมืดในช่วงนี้) · เข้าจากแอ่งเกลือทางใต้ · ชนิดที่มีในเกมสูงสุด Lv 42 (ภูตรากหัวใจ):
// ช่วง 43–44 ไม่มีชนิดให้ยืม จึงได้ Lv 39–42 (ไม่ยืดชนิดออกนอกแถวที่มี)
const SHADOW_HABITATS = habitatsOf(8960, 5040, [
  ["grove-timber-sawyer", 39, 0.3, 0.8], ["grove-timber-sawyer", 39, 0.7, 0.8], // ป่าสนใต้
  ["grove-amber-cleft", 39, 0.65, 0.42], ["grove-amber-cleft", 39, 0.92, 0.62], // หินผลึกตะวันออก น้ำตกเล็ก
  ["grove-birch-whistler", 40, 0.15, 0.25], ["grove-birch-whistler", 40, 0.78, 0.45], // น้ำตก กระจกเงา
  ["grove-cinder-stag", 40, 0.2, 0.62], ["grove-cinder-stag", 41, 0.85, 0.3], // ซากศาลตะวันตก ดงซากุระตะวันออก
  ["grove-heartroot-wraith", 41, 0.47, 0.55], ["grove-heartroot-wraith", 42, 0.4, 0.2], // ต้นซากุระใหญ่ ศาลา
]);

// สร้างด้วย tools/farm-crowd-plan.mts thunder-plateau-01 (2026-12-24 · จุดเดิมของ Codex 0 จุด · ที่วางได้ร่วมทุกชุดสวิตช์)
const THUNDER_SITES: readonly CrowdSite[] = [
  { id: "x1", key: "camp-gale-wheel", level: 30, x: 330, y: 380 },
  { id: "x2", key: "camp-gale-wheel", level: 29, x: 1450, y: 300 },
  { id: "x3", key: "camp-provision-rat", level: 27, x: 2410, y: 300 },
  { id: "x4", key: "camp-gale-wheel", level: 29, x: 2170, y: 700 },
  { id: "x5", key: "camp-provision-rat", level: 27, x: 2890, y: 300 },
  { id: "x6", key: "camp-provision-rat", level: 28, x: 4490, y: 300 },
  { id: "x7", key: "camp-provision-rat", level: 28, x: 4010, y: 700 },
  { id: "x8", key: "camp-provision-rat", level: 27, x: 5170, y: 300 },
  { id: "x9", key: "mill-shale-gecko", level: 31, x: 5330, y: 700 },
  { id: "x10", key: "mill-shale-gecko", level: 31, x: 5770, y: 660 },
  { id: "x11", key: "mill-shale-gecko", level: 32, x: 6370, y: 700 },
  { id: "x12", key: "mill-shale-gecko", level: 32, x: 6770, y: 300 },
  { id: "x13", key: "camp-gale-wheel", level: 29, x: 330, y: 980 },
  { id: "x14", key: "camp-gale-wheel", level: 29, x: 690, y: 1060 },
  { id: "x15", key: "camp-gale-wheel", level: 30, x: 330, y: 1340 },
  { id: "x16", key: "camp-gale-wheel", level: 29, x: 970, y: 820 },
  { id: "x17", key: "camp-gale-wheel", level: 30, x: 1570, y: 1420 },
  { id: "x18", key: "camp-provision-rat", level: 27, x: 2490, y: 740 },
  { id: "x19", key: "camp-provision-rat", level: 27, x: 2650, y: 980 },
  { id: "x20", key: "camp-provision-rat", level: 27, x: 2330, y: 1060 },
  { id: "x21", key: "camp-gale-wheel", level: 30, x: 2010, y: 1140 },
  { id: "x22", key: "camp-provision-rat", level: 27, x: 3130, y: 740 },
  { id: "x23", key: "camp-provision-rat", level: 28, x: 4650, y: 980 },
  { id: "x24", key: "camp-provision-rat", level: 28, x: 4250, y: 1060 },
  { id: "x25", key: "camp-red-bluff-bison", level: 30, x: 4050, y: 1420 },
  { id: "x26", key: "mill-shale-gecko", level: 31, x: 5050, y: 1060 },
  { id: "x27", key: "mill-shale-gecko", level: 31, x: 5610, y: 1060 },
  { id: "x28", key: "mill-shale-gecko", level: 31, x: 5330, y: 1380 },
  { id: "x29", key: "mill-shale-gecko", level: 31, x: 6050, y: 1020 },
  { id: "x30", key: "mill-shale-gecko", level: 32, x: 6610, y: 1020 },
  { id: "x31", key: "mill-shale-gecko", level: 32, x: 6370, y: 1340 },
  { id: "x32", key: "mill-shale-gecko", level: 32, x: 6730, y: 1420 },
  { id: "x33", key: "camp-gale-wheel", level: 30, x: 650, y: 1460 },
  { id: "x34", key: "camp-gale-wheel", level: 30, x: 970, y: 1460 },
  { id: "x35", key: "camp-gale-wheel", level: 30, x: 1130, y: 1700 },
  { id: "x36", key: "camp-gale-wheel", level: 30, x: 1570, y: 1820 },
  { id: "x37", key: "camp-gale-wheel", level: 30, x: 1210, y: 1980 },
  { id: "x38", key: "camp-gale-wheel", level: 30, x: 2370, y: 1460 },
  { id: "x39", key: "camp-gale-wheel", level: 30, x: 1970, y: 1860 },
  { id: "x40", key: "camp-red-bluff-bison", level: 30, x: 2370, y: 1980 },
  { id: "x41", key: "camp-red-bluff-bison", level: 30, x: 2890, y: 2060 },
  { id: "x42", key: "camp-red-bluff-bison", level: 30, x: 4770, y: 1700 },
  { id: "x43", key: "camp-red-bluff-bison", level: 30, x: 5010, y: 1460 },
  { id: "x44", key: "camp-coal-pot", level: 30, x: 5170, y: 1740 },
  { id: "x45", key: "mill-shale-gecko", level: 32, x: 5570, y: 1780 },
  { id: "x46", key: "camp-coal-pot", level: 30, x: 5210, y: 2140 },
  { id: "x47", key: "mill-shale-gecko", level: 32, x: 6010, y: 1460 },
  { id: "x48", key: "mill-shale-gecko", level: 32, x: 5850, y: 2140 },
  { id: "x49", key: "camp-gale-wheel", level: 30, x: 930, y: 2180 },
  { id: "x50", key: "camp-gale-wheel", level: 30, x: 330, y: 2340 },
  { id: "x51", key: "camp-pollen-maw", level: 29, x: 1450, y: 2180 },
  { id: "x52", key: "camp-pollen-maw", level: 28, x: 970, y: 2580 },
  { id: "x53", key: "camp-pollen-maw", level: 28, x: 1330, y: 2780 },
  { id: "x54", key: "camp-pollen-maw", level: 29, x: 1730, y: 2820 },
  { id: "x55", key: "camp-pollen-maw", level: 29, x: 1930, y: 2260 },
  { id: "x56", key: "camp-pollen-maw", level: 29, x: 2290, y: 2860 },
  { id: "x57", key: "camp-red-bluff-bison", level: 30, x: 3330, y: 2300 },
  { id: "x58", key: "camp-red-bluff-bison", level: 30, x: 2930, y: 2460 },
  { id: "x59", key: "camp-red-bluff-bison", level: 30, x: 3690, y: 2580 },
  { id: "x60", key: "camp-red-bluff-bison", level: 30, x: 3370, y: 2820 },
  { id: "x61", key: "camp-red-bluff-bison", level: 30, x: 3850, y: 2180 },
  { id: "x62", key: "camp-red-bluff-bison", level: 31, x: 4490, y: 2340 },
  { id: "x63", key: "camp-red-bluff-bison", level: 31, x: 4090, y: 2500 },
  { id: "x64", key: "camp-coal-pot", level: 30, x: 4770, y: 2580 },
  { id: "x65", key: "mill-shale-gecko", level: 32, x: 5490, y: 2180 },
  { id: "x66", key: "camp-red-bluff-bison", level: 31, x: 4930, y: 2260 },
  { id: "x67", key: "camp-coal-pot", level: 30, x: 5530, y: 2460 },
  { id: "x68", key: "camp-red-bluff-bison", level: 31, x: 5130, y: 2500 },
  { id: "x69", key: "camp-red-bluff-bison", level: 31, x: 5050, y: 2780 },
  { id: "x70", key: "camp-coal-pot", level: 30, x: 6530, y: 2220 },
  { id: "x71", key: "camp-coal-pot", level: 30, x: 6370, y: 2660 },
  { id: "x72", key: "camp-coal-pot", level: 30, x: 5770, y: 2860 },
  { id: "x73", key: "camp-coal-pot", level: 30, x: 6770, y: 2860 },
  { id: "x74", key: "camp-pollen-maw", level: 28, x: 610, y: 2900 },
  { id: "x75", key: "camp-pollen-maw", level: 28, x: 730, y: 3380 },
  { id: "x76", key: "camp-pollen-maw", level: 28, x: 1010, y: 3060 },
  { id: "x77", key: "camp-pollen-maw", level: 29, x: 1450, y: 3260 },
  { id: "x78", key: "camp-pollen-maw", level: 28, x: 1090, y: 3340 },
  { id: "x79", key: "camp-pollen-maw", level: 29, x: 1650, y: 3580 },
  { id: "x80", key: "camp-pollen-maw", level: 29, x: 1930, y: 3140 },
  { id: "x81", key: "camp-pollen-maw", level: 29, x: 2370, y: 3300 },
  { id: "x82", key: "camp-pollen-maw", level: 29, x: 2850, y: 3300 },
  { id: "x83", key: "camp-pollen-maw", level: 29, x: 3010, y: 2980 },
  { id: "x84", key: "camp-red-bluff-bison", level: 31, x: 3770, y: 3220 },
  { id: "x85", key: "camp-red-bluff-bison", level: 31, x: 3370, y: 3380 },
  { id: "x86", key: "camp-pollen-maw", level: 29, x: 3050, y: 3580 },
  { id: "x87", key: "camp-red-bluff-bison", level: 31, x: 4050, y: 2900 },
  { id: "x88", key: "camp-red-bluff-bison", level: 31, x: 4770, y: 2940 },
  { id: "x89", key: "camp-red-bluff-bison", level: 31, x: 4290, y: 3380 },
  { id: "x90", key: "camp-coal-pot", level: 30, x: 5330, y: 2900 },
  { id: "x91", key: "camp-coal-pot", level: 30, x: 4890, y: 3300 },
  { id: "x92", key: "camp-coal-pot", level: 30, x: 5250, y: 3300 },
  { id: "x93", key: "camp-coal-pot", level: 30, x: 5090, y: 3580 },
  { id: "x94", key: "camp-coal-pot", level: 30, x: 5410, y: 3580 },
  { id: "x95", key: "camp-coal-pot", level: 30, x: 6450, y: 2940 },
  { id: "x96", key: "camp-coal-pot", level: 30, x: 6210, y: 3140 },
  { id: "x97", key: "camp-coal-pot", level: 30, x: 6610, y: 3220 },
  { id: "x98", key: "camp-coal-pot", level: 30, x: 5810, y: 3260 },
  { id: "x99", key: "camp-coal-pot", level: 30, x: 6730, y: 3580 },
  { id: "x100", key: "camp-pollen-maw", level: 29, x: 330, y: 3660 },
  { id: "x101", key: "camp-pollen-maw", level: 29, x: 1170, y: 3620 },
  { id: "x102", key: "camp-pollen-maw", level: 29, x: 2050, y: 3620 },
  { id: "x103", key: "camp-red-bluff-bison", level: 31, x: 3810, y: 3660 },
  { id: "x104", key: "camp-coal-pot", level: 30, x: 4770, y: 3620 },
  { id: "x105", key: "camp-coal-pot", level: 30, x: 5730, y: 3660 },
  { id: "x106", key: "camp-coal-pot", level: 30, x: 6250, y: 3660 },
];
// ต่อช่อง (เดิม+เพิ่ม · ~ = เดินไม่ถึง) รวม 0+106 = 106
// row 0:   0+1   0+1   0+2   0+1   0+2   0+2   0+2   0+1
// row 1:   0+3   0+2   0+4   0+1   0+3   0+3   0+3   0+1
// row 2:   0+1   0+4   0+3   0+1   0+1   0+4   0+2  ~0+0
// row 3:   0+2   0+4   0+2   0+4   0+4   0+5   0+3   0+1
// row 4:   0+2   0+4   0+3   0+4   0+3   0+5   0+4   0+1
// row 5:   0+1   0+1   0+1   0+1   0+1   0+1   0+1  ~0+0
// เพิ่มตามชนิด: camp-coal-pot Lv30×21, camp-gale-wheel Lv29×5, camp-gale-wheel Lv30×13, camp-pollen-maw Lv28×6, camp-pollen-maw Lv29×14, camp-provision-rat Lv27×7, camp-provision-rat Lv28×4, camp-red-bluff-bison Lv30×10, camp-red-bluff-bison Lv31×11, mill-shale-gecko Lv31×6, mill-shale-gecko Lv32×9

// สร้างด้วย tools/farm-crowd-plan.mts embercliff-flats-01 (2026-12-24 · จุดเดิมของ Codex 0 จุด · ที่วางได้ร่วมทุกชุดสวิตช์)
const EMBER_SITES: readonly CrowdSite[] = [
  { id: "x1", key: "mill-wind-kite", level: 35, x: 380, y: 690 },
  { id: "x2", key: "mill-wind-kite", level: 35, x: 1100, y: 330 },
  { id: "x3", key: "mill-wind-kite", level: 35, x: 2260, y: 690 },
  { id: "x4", key: "mill-shale-gecko", level: 33, x: 3260, y: 650 },
  { id: "x5", key: "mill-shale-gecko", level: 32, x: 3940, y: 330 },
  { id: "x6", key: "mill-shale-gecko", level: 32, x: 4540, y: 690 },
  { id: "x7", key: "mill-shale-gecko", level: 32, x: 5100, y: 330 },
  { id: "x8", key: "camp-coal-pot", level: 30, x: 5420, y: 690 },
  { id: "x9", key: "camp-red-bluff-bison", level: 30, x: 5780, y: 330 },
  { id: "x10", key: "camp-red-bluff-bison", level: 30, x: 7300, y: 330 },
  { id: "x11", key: "mill-wind-kite", level: 35, x: 940, y: 1330 },
  { id: "x12", key: "mill-wind-kite", level: 35, x: 1580, y: 770 },
  { id: "x13", key: "mill-wind-kite", level: 35, x: 1820, y: 1410 },
  { id: "x14", key: "mill-wind-kite", level: 35, x: 2540, y: 930 },
  { id: "x15", key: "mill-wind-kite", level: 35, x: 1980, y: 1010 },
  { id: "x16", key: "mill-wind-kite", level: 35, x: 2620, y: 1210 },
  { id: "x17", key: "mill-wind-kite", level: 35, x: 2340, y: 1250 },
  { id: "x18", key: "mill-wind-kite", level: 34, x: 2900, y: 770 },
  { id: "x19", key: "mill-wind-kite", level: 34, x: 3380, y: 1130 },
  { id: "x20", key: "mill-wind-kite", level: 34, x: 2900, y: 1250 },
  { id: "x21", key: "mill-shale-gecko", level: 32, x: 4420, y: 1210 },
  { id: "x22", key: "mill-shale-gecko", level: 32, x: 3900, y: 1250 },
  { id: "x23", key: "camp-red-bluff-bison", level: 30, x: 5020, y: 1050 },
  { id: "x24", key: "camp-red-bluff-bison", level: 30, x: 5380, y: 1050 },
  { id: "x25", key: "camp-red-bluff-bison", level: 30, x: 5740, y: 1090 },
  { id: "x26", key: "camp-red-bluff-bison", level: 30, x: 5860, y: 730 },
  { id: "x27", key: "camp-red-bluff-bison", level: 30, x: 6220, y: 850 },
  { id: "x28", key: "camp-red-bluff-bison", level: 30, x: 6340, y: 1410 },
  { id: "x29", key: "camp-red-bluff-bison", level: 30, x: 6740, y: 890 },
  { id: "x30", key: "camp-red-bluff-bison", level: 30, x: 7300, y: 890 },
  { id: "x31", key: "mill-dew-lynx", level: 35, x: 380, y: 1690 },
  { id: "x32", key: "mill-dew-lynx", level: 35, x: 1340, y: 1650 },
  { id: "x33", key: "mill-dew-lynx", level: 35, x: 980, y: 1770 },
  { id: "x34", key: "mill-dew-lynx", level: 35, x: 1900, y: 1810 },
  { id: "x35", key: "mill-dew-lynx", level: 35, x: 1300, y: 2050 },
  { id: "x36", key: "mill-samara-scorpion", level: 34, x: 2780, y: 1930 },
  { id: "x37", key: "mill-shale-gecko", level: 32, x: 3540, y: 1650 },
  { id: "x38", key: "mill-shale-gecko", level: 33, x: 3180, y: 1850 },
  { id: "x39", key: "mill-shale-gecko", level: 32, x: 3820, y: 1850 },
  { id: "x40", key: "camp-coal-pot", level: 30, x: 5340, y: 1450 },
  { id: "x41", key: "camp-red-bluff-bison", level: 30, x: 5500, y: 2130 },
  { id: "x42", key: "camp-red-bluff-bison", level: 30, x: 6700, y: 1450 },
  { id: "x43", key: "camp-red-bluff-bison", level: 30, x: 5860, y: 1690 },
  { id: "x44", key: "camp-red-bluff-bison", level: 30, x: 6580, y: 1770 },
  { id: "x45", key: "camp-red-bluff-bison", level: 30, x: 6220, y: 1810 },
  { id: "x46", key: "camp-red-bluff-bison", level: 30, x: 7300, y: 1450 },
  { id: "x47", key: "mill-dew-lynx", level: 35, x: 940, y: 2170 },
  { id: "x48", key: "mill-samara-scorpion", level: 34, x: 1700, y: 2170 },
  { id: "x49", key: "mill-dew-lynx", level: 35, x: 1300, y: 2490 },
  { id: "x50", key: "mill-samara-scorpion", level: 34, x: 1900, y: 2490 },
  { id: "x51", key: "mill-samara-scorpion", level: 34, x: 2140, y: 2210 },
  { id: "x52", key: "mill-samara-scorpion", level: 34, x: 2860, y: 2330 },
  { id: "x53", key: "mill-samara-scorpion", level: 34, x: 2460, y: 2410 },
  { id: "x54", key: "mill-samara-scorpion", level: 34, x: 2380, y: 2850 },
  { id: "x55", key: "mill-shale-gecko", level: 33, x: 3460, y: 2170 },
  { id: "x56", key: "mill-shale-gecko", level: 33, x: 2940, y: 2770 },
  { id: "x57", key: "mill-shale-gecko", level: 33, x: 3860, y: 2770 },
  { id: "x58", key: "camp-coal-pot", level: 30, x: 4940, y: 2450 },
  { id: "x59", key: "camp-coal-pot", level: 30, x: 5380, y: 2570 },
  { id: "x60", key: "camp-coal-pot", level: 30, x: 5740, y: 2730 },
  { id: "x61", key: "camp-coal-pot", level: 30, x: 4980, y: 2810 },
  { id: "x62", key: "camp-red-bluff-bison", level: 30, x: 6300, y: 2170 },
  { id: "x63", key: "camp-red-bluff-bison", level: 30, x: 5860, y: 2370 },
  { id: "x64", key: "camp-coal-pot", level: 30, x: 6100, y: 2770 },
  { id: "x65", key: "camp-red-bluff-bison", level: 30, x: 6740, y: 2850 },
  { id: "x66", key: "mill-dew-lynx", level: 35, x: 380, y: 3170 },
  { id: "x67", key: "mill-dew-lynx", level: 35, x: 1900, y: 2890 },
  { id: "x68", key: "mill-dew-lynx", level: 35, x: 1100, y: 3410 },
  { id: "x69", key: "mill-samara-scorpion", level: 34, x: 2700, y: 2970 },
  { id: "x70", key: "mill-samara-scorpion", level: 34, x: 2180, y: 3090 },
  { id: "x71", key: "mill-samara-scorpion", level: 33, x: 2500, y: 3250 },
  { id: "x72", key: "mill-samara-scorpion", level: 33, x: 2100, y: 3370 },
  { id: "x73", key: "mill-samara-scorpion", level: 33, x: 2820, y: 3530 },
  { id: "x74", key: "mill-samara-scorpion", level: 34, x: 3340, y: 3130 },
  { id: "x75", key: "mill-samara-scorpion", level: 33, x: 2900, y: 3210 },
  { id: "x76", key: "mill-samara-scorpion", level: 34, x: 3540, y: 3530 },
  { id: "x77", key: "camp-coal-pot", level: 30, x: 4460, y: 2890 },
  { id: "x78", key: "mill-shale-gecko", level: 33, x: 3860, y: 3250 },
  { id: "x79", key: "camp-coal-pot", level: 30, x: 4300, y: 3250 },
  { id: "x80", key: "camp-coal-pot", level: 30, x: 5500, y: 3010 },
  { id: "x81", key: "camp-coal-pot", level: 30, x: 5020, y: 3170 },
  { id: "x82", key: "camp-coal-pot", level: 30, x: 5620, y: 3570 },
  { id: "x83", key: "camp-red-bluff-bison", level: 31, x: 6380, y: 3010 },
  { id: "x84", key: "camp-coal-pot", level: 30, x: 5820, y: 3210 },
  { id: "x85", key: "camp-coal-pot", level: 30, x: 6180, y: 3330 },
  { id: "x86", key: "camp-coal-pot", level: 30, x: 6420, y: 3570 },
  { id: "x87", key: "camp-red-bluff-bison", level: 30, x: 7300, y: 3250 },
  { id: "x88", key: "camp-coal-pot", level: 30, x: 6740, y: 3450 },
  { id: "x89", key: "mill-dew-lynx", level: 35, x: 900, y: 3930 },
  { id: "x90", key: "mill-samara-scorpion", level: 34, x: 1660, y: 3610 },
  { id: "x91", key: "mill-samara-scorpion", level: 33, x: 2500, y: 3650 },
  { id: "x92", key: "mill-samara-scorpion", level: 33, x: 3140, y: 3610 },
  { id: "x93", key: "mill-samara-scorpion", level: 34, x: 3660, y: 3930 },
  { id: "x94", key: "camp-coal-pot", level: 30, x: 4180, y: 3610 },
  { id: "x95", key: "camp-coal-pot", level: 30, x: 4500, y: 3930 },
  { id: "x96", key: "camp-coal-pot", level: 30, x: 4820, y: 3610 },
  { id: "x97", key: "camp-coal-pot", level: 30, x: 6060, y: 3890 },
  { id: "x98", key: "camp-coal-pot", level: 30, x: 7300, y: 3930 },
];
// ต่อช่อง (เดิม+เพิ่ม · ~ = เดินไม่ถึง) รวม 0+98 = 98
// row 0:   0+1   0+1   0+1   0+1   0+2   0+2   0+1   0+1
// row 1:   0+1   0+2   0+4   0+3   0+2   0+3   0+3   0+2
// row 2:   0+1   0+4   0+1   0+3  ~0+0   0+2   0+4   0+1
// row 3:   0+1   0+3   0+4   0+2   0+1   0+4   0+3   0+1
// row 4:   0+1   0+2   0+5   0+3   0+3   0+3   0+4   0+2
// row 5:   0+1   0+1   0+1   0+2   0+2   0+1   0+1   0+1
// เพิ่มตามชนิด: camp-coal-pot Lv30×21, camp-red-bluff-bison Lv30×20, camp-red-bluff-bison Lv31×1, mill-dew-lynx Lv35×11, mill-samara-scorpion Lv33×6, mill-samara-scorpion Lv34×13, mill-shale-gecko Lv32×7, mill-shale-gecko Lv33×6, mill-wind-kite Lv34×3, mill-wind-kite Lv35×10

// สร้างด้วย tools/farm-crowd-plan.mts ironwhorl-quarry-01 (2026-12-24 · จุดเดิมของ Codex 0 จุด · ที่วางได้ร่วมทุกชุดสวิตช์)
const IRON_SITES: readonly CrowdSite[] = [
  { id: "x1", key: "mill-shale-gecko", level: 32, x: 940, y: 330 },
  { id: "x2", key: "mill-flour-mimic", level: 33, x: 1900, y: 450 },
  { id: "x3", key: "mill-flour-mimic", level: 33, x: 2620, y: 410 },
  { id: "x4", key: "mill-flour-mimic", level: 33, x: 2380, y: 690 },
  { id: "x5", key: "mill-flour-mimic", level: 32, x: 2900, y: 570 },
  { id: "x6", key: "mill-flour-mimic", level: 32, x: 4180, y: 330 },
  { id: "x7", key: "mill-mill-fist", level: 36, x: 4820, y: 570 },
  { id: "x8", key: "mill-mill-fist", level: 36, x: 5780, y: 330 },
  { id: "x9", key: "grove-amber-cleft", level: 37, x: 7180, y: 690 },
  { id: "x10", key: "mill-shale-gecko", level: 32, x: 420, y: 1010 },
  { id: "x11", key: "mill-shale-gecko", level: 32, x: 940, y: 1090 },
  { id: "x12", key: "mill-shale-gecko", level: 32, x: 980, y: 730 },
  { id: "x13", key: "mill-shale-gecko", level: 32, x: 1380, y: 730 },
  { id: "x14", key: "mill-shale-gecko", level: 32, x: 1260, y: 1050 },
  { id: "x15", key: "mill-shale-gecko", level: 32, x: 1620, y: 1050 },
  { id: "x16", key: "mill-shale-gecko", level: 32, x: 1140, y: 1410 },
  { id: "x17", key: "mill-shale-gecko", level: 32, x: 1940, y: 810 },
  { id: "x18", key: "mill-flour-mimic", level: 33, x: 2180, y: 1090 },
  { id: "x19", key: "mill-flour-mimic", level: 32, x: 2620, y: 1130 },
  { id: "x20", key: "mill-mill-fist", level: 35, x: 3820, y: 1210 },
  { id: "x21", key: "mill-flour-mimic", level: 32, x: 3020, y: 1410 },
  { id: "x22", key: "mill-mill-fist", level: 35, x: 4340, y: 850 },
  { id: "x23", key: "mill-mill-fist", level: 35, x: 4620, y: 1330 },
  { id: "x24", key: "mill-mill-fist", level: 35, x: 4180, y: 1410 },
  { id: "x25", key: "mill-mill-fist", level: 36, x: 5380, y: 810 },
  { id: "x26", key: "mill-mill-fist", level: 36, x: 4940, y: 1010 },
  { id: "x27", key: "grove-timber-sawyer", level: 37, x: 5700, y: 1330 },
  { id: "x28", key: "mill-mill-fist", level: 36, x: 5140, y: 1410 },
  { id: "x29", key: "mill-mill-fist", level: 36, x: 5820, y: 770 },
  { id: "x30", key: "grove-timber-sawyer", level: 37, x: 6260, y: 930 },
  { id: "x31", key: "grove-amber-cleft", level: 37, x: 6700, y: 970 },
  { id: "x32", key: "grove-amber-cleft", level: 37, x: 6180, y: 1410 },
  { id: "x33", key: "grove-timber-sawyer", level: 37, x: 7180, y: 1210 },
  { id: "x34", key: "grove-amber-cleft", level: 37, x: 6740, y: 1410 },
  { id: "x35", key: "mill-shale-gecko", level: 32, x: 380, y: 1530 },
  { id: "x36", key: "mill-shale-gecko", level: 32, x: 1500, y: 1450 },
  { id: "x37", key: "mill-shale-gecko", level: 32, x: 1220, y: 1810 },
  { id: "x38", key: "mill-shale-gecko", level: 33, x: 1740, y: 2130 },
  { id: "x39", key: "mill-shale-gecko", level: 32, x: 1940, y: 1450 },
  { id: "x40", key: "mill-flour-mimic", level: 32, x: 3820, y: 2130 },
  { id: "x41", key: "mill-mill-fist", level: 35, x: 4420, y: 1530 },
  { id: "x42", key: "mill-flour-mimic", level: 32, x: 3860, y: 1690 },
  { id: "x43", key: "mill-mill-fist", level: 36, x: 4780, y: 1810 },
  { id: "x44", key: "mill-mill-fist", level: 35, x: 4260, y: 1890 },
  { id: "x45", key: "grove-timber-sawyer", level: 37, x: 5460, y: 1650 },
  { id: "x46", key: "grove-timber-sawyer", level: 37, x: 5300, y: 2010 },
  { id: "x47", key: "grove-timber-sawyer", level: 37, x: 5620, y: 2050 },
  { id: "x48", key: "grove-amber-cleft", level: 37, x: 4980, y: 2090 },
  { id: "x49", key: "grove-amber-cleft", level: 37, x: 6460, y: 1530 },
  { id: "x50", key: "grove-timber-sawyer", level: 37, x: 6260, y: 1770 },
  { id: "x51", key: "grove-timber-sawyer", level: 37, x: 5860, y: 1810 },
  { id: "x52", key: "grove-amber-cleft", level: 37, x: 6620, y: 1850 },
  { id: "x53", key: "mill-shale-gecko", level: 32, x: 940, y: 2530 },
  { id: "x54", key: "mill-shale-gecko", level: 33, x: 1340, y: 2330 },
  { id: "x55", key: "mill-shale-gecko", level: 33, x: 1700, y: 2530 },
  { id: "x56", key: "mill-samara-scorpion", level: 34, x: 1020, y: 2850 },
  { id: "x57", key: "mill-samara-scorpion", level: 34, x: 1380, y: 2850 },
  { id: "x58", key: "mill-samara-scorpion", level: 34, x: 2620, y: 2570 },
  { id: "x59", key: "mill-samara-scorpion", level: 34, x: 1940, y: 2850 },
  { id: "x60", key: "mill-flour-mimic", level: 32, x: 3180, y: 2250 },
  { id: "x61", key: "mill-flour-mimic", level: 32, x: 3420, y: 2530 },
  { id: "x62", key: "mill-flour-mimic", level: 32, x: 3780, y: 2570 },
  { id: "x63", key: "mill-shale-gecko", level: 32, x: 3060, y: 2690 },
  { id: "x64", key: "mill-mill-fist", level: 36, x: 4660, y: 2170 },
  { id: "x65", key: "mill-mill-fist", level: 35, x: 4220, y: 2370 },
  { id: "x66", key: "mill-mill-fist", level: 36, x: 4140, y: 2850 },
  { id: "x67", key: "grove-amber-cleft", level: 37, x: 4860, y: 2530 },
  { id: "x68", key: "grove-timber-sawyer", level: 37, x: 5260, y: 2530 },
  { id: "x69", key: "grove-amber-cleft", level: 37, x: 5580, y: 2570 },
  { id: "x70", key: "grove-timber-sawyer", level: 37, x: 5420, y: 2850 },
  { id: "x71", key: "grove-amber-cleft", level: 37, x: 6300, y: 2170 },
  { id: "x72", key: "grove-timber-sawyer", level: 37, x: 5780, y: 2330 },
  { id: "x73", key: "grove-amber-cleft", level: 37, x: 6220, y: 2650 },
  { id: "x74", key: "mill-samara-scorpion", level: 34, x: 380, y: 3570 },
  { id: "x75", key: "mill-samara-scorpion", level: 34, x: 1020, y: 3210 },
  { id: "x76", key: "mill-samara-scorpion", level: 34, x: 1700, y: 3210 },
  { id: "x77", key: "mill-samara-scorpion", level: 34, x: 1300, y: 3410 },
  { id: "x78", key: "mill-samara-scorpion", level: 34, x: 1020, y: 3530 },
  { id: "x79", key: "mill-samara-scorpion", level: 34, x: 2380, y: 3010 },
  { id: "x80", key: "mill-samara-scorpion", level: 34, x: 2860, y: 3170 },
  { id: "x81", key: "mill-samara-scorpion", level: 34, x: 2420, y: 3490 },
  { id: "x82", key: "mill-flour-mimic", level: 32, x: 3460, y: 2890 },
  { id: "x83", key: "grove-amber-cleft", level: 37, x: 3820, y: 3170 },
  { id: "x84", key: "mill-samara-scorpion", level: 34, x: 3220, y: 3210 },
  { id: "x85", key: "mill-samara-scorpion", level: 34, x: 3300, y: 3570 },
  { id: "x86", key: "mill-mill-fist", level: 35, x: 3860, y: 2890 },
  { id: "x87", key: "mill-mill-fist", level: 36, x: 4620, y: 2890 },
  { id: "x88", key: "mill-mill-fist", level: 36, x: 4500, y: 3170 },
  { id: "x89", key: "grove-timber-sawyer", level: 37, x: 4180, y: 3410 },
  { id: "x90", key: "grove-amber-cleft", level: 37, x: 4780, y: 3410 },
  { id: "x91", key: "grove-timber-sawyer", level: 37, x: 4940, y: 2930 },
  { id: "x92", key: "grove-amber-cleft", level: 37, x: 5660, y: 3570 },
  { id: "x93", key: "grove-timber-sawyer", level: 37, x: 5780, y: 2890 },
  { id: "x94", key: "grove-amber-cleft", level: 37, x: 6500, y: 3050 },
  { id: "x95", key: "grove-amber-cleft", level: 37, x: 7140, y: 2890 },
  { id: "x96", key: "mill-samara-scorpion", level: 34, x: 940, y: 3850 },
  { id: "x97", key: "mill-samara-scorpion", level: 34, x: 1900, y: 3650 },
  { id: "x98", key: "mill-samara-scorpion", level: 34, x: 2860, y: 3850 },
  { id: "x99", key: "grove-timber-sawyer", level: 37, x: 3820, y: 3610 },
  { id: "x100", key: "grove-timber-sawyer", level: 37, x: 4500, y: 3690 },
  { id: "x101", key: "mill-samara-scorpion", level: 34, x: 4140, y: 3850 },
  { id: "x102", key: "grove-timber-sawyer", level: 37, x: 5180, y: 3770 },
  { id: "x103", key: "grove-timber-sawyer", level: 37, x: 6180, y: 3610 },
  { id: "x104", key: "grove-amber-cleft", level: 37, x: 6660, y: 3850 },
  { id: "x105", key: "grove-amber-cleft", level: 37, x: 7180, y: 3810 },
];
// ต่อช่อง (เดิม+เพิ่ม · ~ = เดินไม่ถึง) รวม 0+105 = 105
// row 0:   0+1   0+1   0+2   0+1   0+1   0+1   0+1   0+1
// row 1:   0+2   0+5   0+3   0+2   0+3   0+4   0+4   0+2
// row 2:   0+1   0+3   0+1   0+1   0+4   0+4   0+4  ~0+0
// row 3:   0+1   0+4   0+2   0+4   0+3   0+4   0+3  ~0+0
// row 4:   0+1   0+4   0+3   0+4   0+5   0+2   0+2   0+1
// row 5:   0+1   0+1   0+1   0+1   0+2   0+1   0+2   0+1
// เพิ่มตามชนิด: grove-amber-cleft Lv37×18, grove-timber-sawyer Lv37×18, mill-flour-mimic Lv32×10, mill-flour-mimic Lv33×4, mill-mill-fist Lv35×8, mill-mill-fist Lv36×11, mill-samara-scorpion Lv34×18, mill-shale-gecko Lv32×15, mill-shale-gecko Lv33×3

// สร้างด้วย tools/farm-crowd-plan.mts spirit-wreck-01 (2026-12-24 · จุดเดิมของ Codex 0 จุด · ที่วางได้ร่วมทุกชุดสวิตช์)
const SPIRIT_SITES: readonly CrowdSite[] = [
  { id: "x1", key: "mill-wind-kite", level: 34, x: 740, y: 380 },
  { id: "x2", key: "mill-wind-kite", level: 34, x: 1900, y: 380 },
  { id: "x3", key: "mill-dew-lynx", level: 35, x: 2620, y: 380 },
  { id: "x4", key: "mill-dew-lynx", level: 35, x: 2420, y: 700 },
  { id: "x5", key: "mill-dew-lynx", level: 35, x: 2980, y: 540 },
  { id: "x6", key: "grove-goldfish-bell", level: 37, x: 4820, y: 460 },
  { id: "x7", key: "grove-amber-cleft", level: 39, x: 5780, y: 380 },
  { id: "x8", key: "grove-amber-cleft", level: 39, x: 7140, y: 420 },
  { id: "x9", key: "mill-wind-kite", level: 34, x: 420, y: 860 },
  { id: "x10", key: "mill-wind-kite", level: 34, x: 940, y: 1060 },
  { id: "x11", key: "mill-wind-kite", level: 35, x: 820, y: 1420 },
  { id: "x12", key: "mill-wind-kite", level: 34, x: 1140, y: 740 },
  { id: "x13", key: "mill-wind-kite", level: 34, x: 1420, y: 780 },
  { id: "x14", key: "mill-wind-kite", level: 34, x: 1580, y: 1220 },
  { id: "x15", key: "mill-wind-kite", level: 35, x: 1220, y: 1300 },
  { id: "x16", key: "mill-dew-lynx", level: 35, x: 2780, y: 900 },
  { id: "x17", key: "mill-wind-kite", level: 34, x: 1940, y: 940 },
  { id: "x18", key: "mill-dew-lynx", level: 35, x: 2420, y: 1380 },
  { id: "x19", key: "grove-goldfish-bell", level: 37, x: 3380, y: 940 },
  { id: "x20", key: "mill-dew-lynx", level: 35, x: 2900, y: 1300 },
  { id: "x21", key: "grove-goldfish-bell", level: 37, x: 3420, y: 1420 },
  { id: "x22", key: "grove-goldfish-bell", level: 37, x: 3860, y: 1220 },
  { id: "x23", key: "grove-goldfish-bell", level: 37, x: 5380, y: 860 },
  { id: "x24", key: "grove-amber-cleft", level: 39, x: 5740, y: 1140 },
  { id: "x25", key: "grove-amber-cleft", level: 38, x: 5820, y: 740 },
  { id: "x26", key: "grove-amber-cleft", level: 38, x: 6180, y: 820 },
  { id: "x27", key: "grove-amber-cleft", level: 38, x: 6420, y: 1100 },
  { id: "x28", key: "grove-amber-cleft", level: 38, x: 6100, y: 1180 },
  { id: "x29", key: "grove-amber-cleft", level: 39, x: 5900, y: 1420 },
  { id: "x30", key: "grove-amber-cleft", level: 38, x: 6740, y: 900 },
  { id: "x31", key: "mill-wind-kite", level: 35, x: 420, y: 1460 },
  { id: "x32", key: "mill-wind-kite", level: 35, x: 1380, y: 1620 },
  { id: "x33", key: "mill-wind-kite", level: 34, x: 1700, y: 1700 },
  { id: "x34", key: "mill-wind-kite", level: 35, x: 1180, y: 1900 },
  { id: "x35", key: "mill-dew-lynx", level: 35, x: 1940, y: 1500 },
  { id: "x36", key: "mill-dew-lynx", level: 36, x: 2700, y: 2060 },
  { id: "x37", key: "mill-dew-lynx", level: 36, x: 2020, y: 2140 },
  { id: "x38", key: "grove-goldfish-bell", level: 37, x: 3820, y: 1540 },
  { id: "x39", key: "mill-dew-lynx", level: 35, x: 3100, y: 1780 },
  { id: "x40", key: "grove-goldfish-bell", level: 37, x: 3620, y: 1780 },
  { id: "x41", key: "mill-dew-lynx", level: 35, x: 3060, y: 2140 },
  { id: "x42", key: "grove-goldfish-bell", level: 37, x: 4060, y: 1820 },
  { id: "x43", key: "grove-goldfish-bell", level: 37, x: 5380, y: 1460 },
  { id: "x44", key: "grove-amber-cleft", level: 39, x: 6300, y: 1460 },
  { id: "x45", key: "grove-amber-cleft", level: 39, x: 5940, y: 1740 },
  { id: "x46", key: "grove-amber-cleft", level: 39, x: 5780, y: 2100 },
  { id: "x47", key: "grove-amber-cleft", level: 39, x: 6740, y: 1540 },
  { id: "x48", key: "grove-birch-whistler", level: 38, x: 580, y: 2860 },
  { id: "x49", key: "mill-wind-kite", level: 34, x: 1540, y: 2180 },
  { id: "x50", key: "mill-wind-kite", level: 34, x: 1100, y: 2220 },
  { id: "x51", key: "grove-birch-whistler", level: 38, x: 1100, y: 2740 },
  { id: "x52", key: "mill-dew-lynx", level: 36, x: 2380, y: 2180 },
  { id: "x53", key: "mill-dew-lynx", level: 36, x: 2540, y: 2500 },
  { id: "x54", key: "grove-birch-whistler", level: 38, x: 1940, y: 2660 },
  { id: "x55", key: "mill-dew-lynx", level: 35, x: 3420, y: 2180 },
  { id: "x56", key: "grove-goldfish-bell", level: 37, x: 3700, y: 2820 },
  { id: "x57", key: "mill-dew-lynx", level: 35, x: 2900, y: 2860 },
  { id: "x58", key: "grove-goldfish-bell", level: 37, x: 4500, y: 2220 },
  { id: "x59", key: "grove-goldfish-bell", level: 37, x: 3860, y: 2260 },
  { id: "x60", key: "grove-goldfish-bell", level: 37, x: 4140, y: 2420 },
  { id: "x61", key: "grove-timber-sawyer", level: 38, x: 4060, y: 2780 },
  { id: "x62", key: "grove-goldfish-bell", level: 37, x: 4900, y: 2180 },
  { id: "x63", key: "grove-timber-sawyer", level: 39, x: 5340, y: 2340 },
  { id: "x64", key: "grove-timber-sawyer", level: 39, x: 4820, y: 2620 },
  { id: "x65", key: "grove-timber-sawyer", level: 39, x: 5260, y: 2820 },
  { id: "x66", key: "grove-amber-cleft", level: 39, x: 6420, y: 2180 },
  { id: "x67", key: "grove-amber-cleft", level: 39, x: 5780, y: 2500 },
  { id: "x68", key: "grove-timber-sawyer", level: 39, x: 6260, y: 2860 },
  { id: "x69", key: "grove-amber-cleft", level: 39, x: 6860, y: 2740 },
  { id: "x70", key: "grove-birch-whistler", level: 38, x: 420, y: 3460 },
  { id: "x71", key: "grove-birch-whistler", level: 38, x: 1580, y: 2900 },
  { id: "x72", key: "grove-birch-whistler", level: 38, x: 1900, y: 3300 },
  { id: "x73", key: "grove-birch-whistler", level: 38, x: 1380, y: 3500 },
  { id: "x74", key: "grove-birch-whistler", level: 38, x: 2300, y: 2900 },
  { id: "x75", key: "grove-birch-whistler", level: 38, x: 2740, y: 3260 },
  { id: "x76", key: "grove-birch-whistler", level: 38, x: 2380, y: 3460 },
  { id: "x77", key: "grove-birch-whistler", level: 38, x: 3380, y: 2900 },
  { id: "x78", key: "mill-dew-lynx", level: 36, x: 3660, y: 3140 },
  { id: "x79", key: "grove-birch-whistler", level: 38, x: 3300, y: 3220 },
  { id: "x80", key: "grove-birch-whistler", level: 38, x: 3620, y: 3460 },
  { id: "x81", key: "grove-timber-sawyer", level: 38, x: 4460, y: 2900 },
  { id: "x82", key: "grove-timber-sawyer", level: 38, x: 4100, y: 3180 },
  { id: "x83", key: "grove-timber-sawyer", level: 39, x: 4780, y: 3220 },
  { id: "x84", key: "grove-timber-sawyer", level: 39, x: 5660, y: 2900 },
  { id: "x85", key: "grove-timber-sawyer", level: 39, x: 4940, y: 2940 },
  { id: "x86", key: "grove-timber-sawyer", level: 39, x: 5180, y: 3180 },
  { id: "x87", key: "grove-timber-sawyer", level: 39, x: 4940, y: 3500 },
  { id: "x88", key: "grove-timber-sawyer", level: 39, x: 5300, y: 3540 },
  { id: "x89", key: "grove-timber-sawyer", level: 39, x: 5780, y: 3260 },
  { id: "x90", key: "grove-timber-sawyer", level: 39, x: 6180, y: 3300 },
  { id: "x91", key: "grove-timber-sawyer", level: 39, x: 6540, y: 3500 },
  { id: "x92", key: "grove-timber-sawyer", level: 39, x: 7100, y: 3260 },
  { id: "x93", key: "grove-birch-whistler", level: 38, x: 860, y: 3820 },
  { id: "x94", key: "grove-birch-whistler", level: 38, x: 1900, y: 3820 },
  { id: "x95", key: "grove-birch-whistler", level: 38, x: 2860, y: 3660 },
  { id: "x96", key: "mill-dew-lynx", level: 36, x: 3340, y: 3740 },
  { id: "x97", key: "grove-timber-sawyer", level: 38, x: 3820, y: 3820 },
  { id: "x98", key: "grove-timber-sawyer", level: 38, x: 4300, y: 3620 },
  { id: "x99", key: "grove-timber-sawyer", level: 38, x: 4620, y: 3620 },
  { id: "x100", key: "grove-timber-sawyer", level: 39, x: 4820, y: 3820 },
  { id: "x101", key: "grove-timber-sawyer", level: 39, x: 6020, y: 3820 },
  { id: "x102", key: "grove-timber-sawyer", level: 39, x: 7140, y: 3820 },
];
// ต่อช่อง (เดิม+เพิ่ม · ~ = เดินไม่ถึง) รวม 0+102 = 102
// row 0:   0+1   0+1   0+2   0+1  ~0+0   0+1   0+1   0+1
// row 1:   0+3   0+4   0+3   0+3   0+1   0+2   0+5   0+1
// row 2:   0+1   0+3   0+3   0+4   0+1   0+1   0+3   0+1
// row 3:   0+1   0+3   0+3   0+3   0+4   0+4   0+3   0+1
// row 4:   0+1   0+3   0+3   0+4   0+3   0+5   0+3   0+1
// row 5:   0+1   0+1   0+1   0+2   0+2   0+1   0+1   0+1
// เพิ่มตามชนิด: grove-amber-cleft Lv38×5, grove-amber-cleft Lv39×11, grove-birch-whistler Lv38×16, grove-goldfish-bell Lv37×14, grove-timber-sawyer Lv38×6, grove-timber-sawyer Lv39×17, mill-dew-lynx Lv35×11, mill-dew-lynx Lv36×6, mill-wind-kite Lv34×11, mill-wind-kite Lv35×5

// สร้างด้วย tools/farm-crowd-plan.mts frostglass-basin-01 (2026-12-24 · จุดเดิมของ Codex 0 จุด · ที่วางได้ร่วมทุกชุดสวิตช์)
const FROST_SITES: readonly CrowdSite[] = [
  { id: "x1", key: "mill-dew-lynx", level: 36, x: 380, y: 370 },
  { id: "x2", key: "grove-amber-cleft", level: 37, x: 1500, y: 690 },
  { id: "x3", key: "grove-amber-cleft", level: 37, x: 2620, y: 490 },
  { id: "x4", key: "grove-amber-cleft", level: 37, x: 3540, y: 690 },
  { id: "x5", key: "grove-birch-whistler", level: 40, x: 4860, y: 610 },
  { id: "x6", key: "grove-birch-whistler", level: 40, x: 5820, y: 690 },
  { id: "x7", key: "grove-heartroot-wraith", level: 41, x: 7020, y: 330 },
  { id: "x8", key: "mill-dew-lynx", level: 36, x: 660, y: 1410 },
  { id: "x9", key: "mill-dew-lynx", level: 36, x: 980, y: 890 },
  { id: "x10", key: "grove-amber-cleft", level: 37, x: 1300, y: 970 },
  { id: "x11", key: "grove-amber-cleft", level: 37, x: 1740, y: 1090 },
  { id: "x12", key: "grove-amber-cleft", level: 37, x: 1380, y: 1290 },
  { id: "x13", key: "grove-amber-cleft", level: 37, x: 1940, y: 730 },
  { id: "x14", key: "grove-amber-cleft", level: 37, x: 2660, y: 1010 },
  { id: "x15", key: "grove-amber-cleft", level: 37, x: 2140, y: 1130 },
  { id: "x16", key: "grove-amber-cleft", level: 38, x: 3540, y: 1330 },
  { id: "x17", key: "grove-amber-cleft", level: 37, x: 2900, y: 1410 },
  { id: "x18", key: "grove-birch-whistler", level: 40, x: 3860, y: 1010 },
  { id: "x19", key: "grove-birch-whistler", level: 40, x: 4300, y: 1130 },
  { id: "x20", key: "grove-birch-whistler", level: 40, x: 4780, y: 1210 },
  { id: "x21", key: "grove-birch-whistler", level: 40, x: 5220, y: 730 },
  { id: "x22", key: "grove-birch-whistler", level: 39, x: 5380, y: 1090 },
  { id: "x23", key: "grove-birch-whistler", level: 39, x: 5140, y: 1410 },
  { id: "x24", key: "grove-heartroot-wraith", level: 41, x: 6340, y: 890 },
  { id: "x25", key: "grove-heartroot-wraith", level: 41, x: 6700, y: 890 },
  { id: "x26", key: "grove-heartroot-wraith", level: 41, x: 5980, y: 1090 },
  { id: "x27", key: "grove-heartroot-wraith", level: 41, x: 6300, y: 1290 },
  { id: "x28", key: "grove-heartroot-wraith", level: 41, x: 6740, y: 1250 },
  { id: "x29", key: "mill-dew-lynx", level: 36, x: 380, y: 1650 },
  { id: "x30", key: "mill-dew-lynx", level: 36, x: 940, y: 1930 },
  { id: "x31", key: "mill-dew-lynx", level: 36, x: 380, y: 2050 },
  { id: "x32", key: "grove-amber-cleft", level: 37, x: 1620, y: 1490 },
  { id: "x33", key: "mill-dew-lynx", level: 36, x: 1060, y: 1530 },
  { id: "x34", key: "mill-dew-lynx", level: 36, x: 1180, y: 1770 },
  { id: "x35", key: "mill-dew-lynx", level: 36, x: 1460, y: 1770 },
  { id: "x36", key: "mill-dew-lynx", level: 36, x: 1620, y: 2010 },
  { id: "x37", key: "grove-amber-cleft", level: 37, x: 1940, y: 1570 },
  { id: "x38", key: "grove-amber-cleft", level: 37, x: 2580, y: 1890 },
  { id: "x39", key: "mill-dew-lynx", level: 36, x: 2020, y: 2050 },
  { id: "x40", key: "grove-amber-cleft", level: 38, x: 3260, y: 1690 },
  { id: "x41", key: "grove-timber-sawyer", level: 38, x: 3140, y: 2130 },
  { id: "x42", key: "grove-timber-sawyer", level: 38, x: 3540, y: 2130 },
  { id: "x43", key: "grove-amber-cleft", level: 38, x: 3860, y: 1890 },
  { id: "x44", key: "grove-timber-sawyer", level: 39, x: 4380, y: 2130 },
  { id: "x45", key: "grove-birch-whistler", level: 39, x: 4820, y: 1730 },
  { id: "x46", key: "grove-goldfish-bell", level: 38, x: 5260, y: 2090 },
  { id: "x47", key: "grove-birch-whistler", level: 39, x: 5900, y: 1490 },
  { id: "x48", key: "grove-heartroot-wraith", level: 41, x: 6420, y: 1650 },
  { id: "x49", key: "grove-birch-whistler", level: 40, x: 5940, y: 1970 },
  { id: "x50", key: "grove-heartroot-wraith", level: 41, x: 7260, y: 2130 },
  { id: "x51", key: "mill-dew-lynx", level: 36, x: 1140, y: 2170 },
  { id: "x52", key: "mill-dew-lynx", level: 36, x: 1780, y: 2250 },
  { id: "x53", key: "mill-dew-lynx", level: 36, x: 1460, y: 2290 },
  { id: "x54", key: "mill-dew-lynx", level: 36, x: 1900, y: 2570 },
  { id: "x55", key: "mill-dew-lynx", level: 36, x: 1220, y: 2610 },
  { id: "x56", key: "grove-amber-cleft", level: 37, x: 2660, y: 2170 },
  { id: "x57", key: "grove-amber-cleft", level: 37, x: 2100, y: 2330 },
  { id: "x58", key: "grove-timber-sawyer", level: 38, x: 2420, y: 2370 },
  { id: "x59", key: "grove-timber-sawyer", level: 38, x: 2620, y: 2650 },
  { id: "x60", key: "mill-dew-lynx", level: 36, x: 2060, y: 2850 },
  { id: "x61", key: "grove-goldfish-bell", level: 37, x: 3340, y: 2370 },
  { id: "x62", key: "grove-timber-sawyer", level: 38, x: 2900, y: 2490 },
  { id: "x63", key: "grove-goldfish-bell", level: 37, x: 3620, y: 2490 },
  { id: "x64", key: "grove-timber-sawyer", level: 38, x: 3340, y: 2770 },
  { id: "x65", key: "grove-goldfish-bell", level: 37, x: 3940, y: 2370 },
  { id: "x66", key: "grove-goldfish-bell", level: 37, x: 4340, y: 2610 },
  { id: "x67", key: "grove-timber-sawyer", level: 38, x: 3940, y: 2850 },
  { id: "x68", key: "grove-birch-whistler", level: 40, x: 4900, y: 2250 },
  { id: "x69", key: "grove-goldfish-bell", level: 38, x: 4820, y: 2650 },
  { id: "x70", key: "grove-goldfish-bell", level: 38, x: 5260, y: 2770 },
  { id: "x71", key: "grove-heartroot-wraith", level: 41, x: 6300, y: 2170 },
  { id: "x72", key: "grove-birch-whistler", level: 40, x: 5780, y: 2330 },
  { id: "x73", key: "grove-heartroot-wraith", level: 41, x: 6740, y: 2850 },
  { id: "x74", key: "mill-dew-lynx", level: 36, x: 940, y: 2890 },
  { id: "x75", key: "mill-dew-lynx", level: 36, x: 380, y: 3210 },
  { id: "x76", key: "mill-dew-lynx", level: 36, x: 1500, y: 2890 },
  { id: "x77", key: "mill-dew-lynx", level: 36, x: 1220, y: 3170 },
  { id: "x78", key: "mill-dew-lynx", level: 36, x: 1580, y: 3490 },
  { id: "x79", key: "mill-dew-lynx", level: 36, x: 1100, y: 3570 },
  { id: "x80", key: "grove-timber-sawyer", level: 38, x: 2380, y: 2890 },
  { id: "x81", key: "grove-timber-sawyer", level: 38, x: 2860, y: 3090 },
  { id: "x82", key: "mill-dew-lynx", level: 36, x: 1940, y: 3170 },
  { id: "x83", key: "grove-timber-sawyer", level: 38, x: 3620, y: 3050 },
  { id: "x84", key: "grove-timber-sawyer", level: 38, x: 3260, y: 3170 },
  { id: "x85", key: "grove-timber-sawyer", level: 38, x: 3580, y: 3410 },
  { id: "x86", key: "grove-goldfish-bell", level: 37, x: 3260, y: 3570 },
  { id: "x87", key: "grove-goldfish-bell", level: 38, x: 4540, y: 3010 },
  { id: "x88", key: "grove-goldfish-bell", level: 37, x: 4220, y: 3050 },
  { id: "x89", key: "grove-goldfish-bell", level: 37, x: 3980, y: 3290 },
  { id: "x90", key: "grove-goldfish-bell", level: 38, x: 4780, y: 3370 },
  { id: "x91", key: "grove-goldfish-bell", level: 38, x: 4380, y: 3450 },
  { id: "x92", key: "grove-goldfish-bell", level: 38, x: 5700, y: 2890 },
  { id: "x93", key: "grove-heartroot-wraith", level: 41, x: 6220, y: 3130 },
  { id: "x94", key: "grove-heartroot-wraith", level: 41, x: 6540, y: 3130 },
  { id: "x95", key: "grove-goldfish-bell", level: 38, x: 5780, y: 3410 },
  { id: "x96", key: "grove-heartroot-wraith", level: 41, x: 6580, y: 3450 },
  { id: "x97", key: "grove-heartroot-wraith", level: 41, x: 7260, y: 3530 },
  { id: "x98", key: "mill-dew-lynx", level: 36, x: 380, y: 3890 },
  { id: "x99", key: "mill-dew-lynx", level: 36, x: 1660, y: 4010 },
  { id: "x100", key: "grove-timber-sawyer", level: 38, x: 2220, y: 3610 },
  { id: "x101", key: "grove-timber-sawyer", level: 38, x: 2900, y: 3610 },
  { id: "x102", key: "grove-timber-sawyer", level: 39, x: 3860, y: 4010 },
  { id: "x103", key: "grove-goldfish-bell", level: 38, x: 5140, y: 3610 },
  { id: "x104", key: "grove-goldfish-bell", level: 38, x: 6180, y: 3690 },
];
// ต่อช่อง (เดิม+เพิ่ม · ~ = เดินไม่ถึง) รวม 0+104 = 104
// row 0:   0+1   0+1   0+1   0+1  ~0+0   0+1   0+1   0+1  ~0+0
// row 1:   0+1   0+4   0+3   0+2   0+3   0+3   0+4   0+1  ~0+0
// row 2:   0+3   0+5   0+3   0+3   0+2   0+2   0+3   0+1  ~0+0
// row 3:  ~0+0   0+5   0+5   0+4   0+3   0+3   0+2   0+1  ~0+0
// row 4:   0+2   0+4   0+3   0+4   0+5   0+1   0+4   0+1  ~0+0
// row 5:   0+1   0+1   0+1   0+1   0+1   0+1   0+1  ~0+0  ~0+0
// row 6:  ~0+0  ~0+0  ~0+0  ~0+0  ~0+0  ~0+0  ~0+0  ~0+0  ~0+0
// เพิ่มตามชนิด: grove-amber-cleft Lv37×15, grove-amber-cleft Lv38×3, grove-birch-whistler Lv39×4, grove-birch-whistler Lv40×9, grove-goldfish-bell Lv37×7, grove-goldfish-bell Lv38×10, grove-heartroot-wraith Lv41×14, grove-timber-sawyer Lv38×14, grove-timber-sawyer Lv39×2, mill-dew-lynx Lv36×26

// สร้างด้วย tools/farm-crowd-plan.mts shadowveil-pavilion-01 (2026-12-24 · จุดเดิมของ Codex 0 จุด · ที่วางได้ร่วมทุกชุดสวิตช์)
const SHADOW_SITES: readonly CrowdSite[] = [
  { id: "x1", key: "grove-heartroot-wraith", level: 42, x: 2380, y: 600 },
  { id: "x2", key: "grove-birch-whistler", level: 40, x: 3820, y: 400 },
  { id: "x3", key: "grove-birch-whistler", level: 40, x: 4700, y: 400 },
  { id: "x4", key: "grove-cinder-stag", level: 41, x: 6260, y: 400 },
  { id: "x5", key: "grove-amber-cleft", level: 39, x: 7060, y: 520 },
  { id: "x6", key: "grove-amber-cleft", level: 39, x: 7860, y: 640 },
  { id: "x7", key: "grove-heartroot-wraith", level: 42, x: 900, y: 880 },
  { id: "x8", key: "grove-heartroot-wraith", level: 42, x: 1780, y: 1400 },
  { id: "x9", key: "grove-heartroot-wraith", level: 42, x: 1940, y: 880 },
  { id: "x10", key: "grove-birch-whistler", level: 40, x: 2620, y: 1040 },
  { id: "x11", key: "grove-birch-whistler", level: 40, x: 3060, y: 1280 },
  { id: "x12", key: "grove-birch-whistler", level: 40, x: 4260, y: 1400 },
  { id: "x13", key: "grove-cinder-stag", level: 41, x: 5740, y: 840 },
  { id: "x14", key: "grove-cinder-stag", level: 41, x: 5380, y: 1320 },
  { id: "x15", key: "grove-amber-cleft", level: 39, x: 6500, y: 1400 },
  { id: "x16", key: "grove-amber-cleft", level: 39, x: 6780, y: 960 },
  { id: "x17", key: "grove-amber-cleft", level: 39, x: 7420, y: 1000 },
  { id: "x18", key: "grove-amber-cleft", level: 39, x: 6900, y: 1360 },
  { id: "x19", key: "grove-amber-cleft", level: 39, x: 8260, y: 800 },
  { id: "x20", key: "grove-heartroot-wraith", level: 42, x: 540, y: 1440 },
  { id: "x21", key: "grove-heartroot-wraith", level: 42, x: 1660, y: 1880 },
  { id: "x22", key: "grove-birch-whistler", level: 40, x: 1180, y: 2040 },
  { id: "x23", key: "grove-birch-whistler", level: 40, x: 2780, y: 1680 },
  { id: "x24", key: "grove-heartroot-wraith", level: 42, x: 2260, y: 1760 },
  { id: "x25", key: "grove-birch-whistler", level: 40, x: 3620, y: 2120 },
  { id: "x26", key: "grove-cinder-stag", level: 40, x: 4780, y: 1720 },
  { id: "x27", key: "grove-birch-whistler", level: 40, x: 4060, y: 1840 },
  { id: "x28", key: "grove-cinder-stag", level: 40, x: 4780, y: 2120 },
  { id: "x29", key: "grove-birch-whistler", level: 40, x: 5180, y: 1640 },
  { id: "x30", key: "grove-birch-whistler", level: 40, x: 5060, y: 1960 },
  { id: "x31", key: "grove-cinder-stag", level: 40, x: 5380, y: 1960 },
  { id: "x32", key: "grove-cinder-stag", level: 40, x: 6020, y: 1680 },
  { id: "x33", key: "grove-amber-cleft", level: 39, x: 6380, y: 2120 },
  { id: "x34", key: "grove-amber-cleft", level: 39, x: 7260, y: 1520 },
  { id: "x35", key: "grove-amber-cleft", level: 39, x: 8540, y: 1440 },
  { id: "x36", key: "grove-birch-whistler", level: 40, x: 820, y: 2840 },
  { id: "x37", key: "grove-heartroot-wraith", level: 42, x: 1580, y: 2360 },
  { id: "x38", key: "grove-birch-whistler", level: 40, x: 1140, y: 2520 },
  { id: "x39", key: "grove-heartroot-wraith", level: 41, x: 2660, y: 2200 },
  { id: "x40", key: "grove-heartroot-wraith", level: 41, x: 3180, y: 2440 },
  { id: "x41", key: "grove-heartroot-wraith", level: 41, x: 3580, y: 2480 },
  { id: "x42", key: "grove-heartroot-wraith", level: 41, x: 3540, y: 2840 },
  { id: "x43", key: "grove-cinder-stag", level: 40, x: 4420, y: 2200 },
  { id: "x44", key: "grove-cinder-stag", level: 40, x: 4020, y: 2320 },
  { id: "x45", key: "grove-cinder-stag", level: 40, x: 4380, y: 2680 },
  { id: "x46", key: "grove-cinder-stag", level: 40, x: 5700, y: 2400 },
  { id: "x47", key: "grove-cinder-stag", level: 40, x: 5220, y: 2480 },
  { id: "x48", key: "grove-cinder-stag", level: 40, x: 4940, y: 2600 },
  { id: "x49", key: "grove-cinder-stag", level: 40, x: 5180, y: 2840 },
  { id: "x50", key: "grove-amber-cleft", level: 39, x: 6100, y: 2640 },
  { id: "x51", key: "grove-amber-cleft", level: 39, x: 6700, y: 2680 },
  { id: "x52", key: "grove-amber-cleft", level: 39, x: 7500, y: 2480 },
  { id: "x53", key: "grove-amber-cleft", level: 39, x: 7100, y: 2520 },
  { id: "x54", key: "grove-amber-cleft", level: 39, x: 7420, y: 2840 },
  { id: "x55", key: "grove-amber-cleft", level: 39, x: 7700, y: 2160 },
  { id: "x56", key: "grove-heartroot-wraith", level: 42, x: 500, y: 3200 },
  { id: "x57", key: "grove-birch-whistler", level: 40, x: 1460, y: 2920 },
  { id: "x58", key: "grove-timber-sawyer", level: 39, x: 1580, y: 3560 },
  { id: "x59", key: "grove-heartroot-wraith", level: 41, x: 2860, y: 2880 },
  { id: "x60", key: "grove-cinder-stag", level: 40, x: 2420, y: 3280 },
  { id: "x61", key: "grove-birch-whistler", level: 40, x: 3220, y: 2880 },
  { id: "x62", key: "grove-heartroot-wraith", level: 41, x: 3300, y: 3200 },
  { id: "x63", key: "grove-timber-sawyer", level: 39, x: 3820, y: 3360 },
  { id: "x64", key: "grove-birch-whistler", level: 40, x: 2940, y: 3400 },
  { id: "x65", key: "grove-cinder-stag", level: 40, x: 4700, y: 3360 },
  { id: "x66", key: "grove-timber-sawyer", level: 39, x: 4220, y: 3400 },
  { id: "x67", key: "grove-cinder-stag", level: 40, x: 4820, y: 2880 },
  { id: "x68", key: "grove-cinder-stag", level: 40, x: 5580, y: 2880 },
  { id: "x69", key: "grove-amber-cleft", level: 39, x: 6300, y: 3160 },
  { id: "x70", key: "grove-amber-cleft", level: 39, x: 6980, y: 3080 },
  { id: "x71", key: "grove-amber-cleft", level: 39, x: 7660, y: 3280 },
  { id: "x72", key: "grove-amber-cleft", level: 39, x: 6740, y: 3320 },
  { id: "x73", key: "grove-amber-cleft", level: 39, x: 7260, y: 3400 },
  { id: "x74", key: "grove-amber-cleft", level: 39, x: 8420, y: 3040 },
  { id: "x75", key: "grove-birch-whistler", level: 40, x: 780, y: 3760 },
  { id: "x76", key: "grove-timber-sawyer", level: 39, x: 1900, y: 3600 },
  { id: "x77", key: "grove-timber-sawyer", level: 39, x: 1900, y: 3960 },
  { id: "x78", key: "grove-timber-sawyer", level: 39, x: 1340, y: 4160 },
  { id: "x79", key: "grove-heartroot-wraith", level: 41, x: 2300, y: 3680 },
  { id: "x80", key: "grove-timber-sawyer", level: 39, x: 2580, y: 3960 },
  { id: "x81", key: "grove-timber-sawyer", level: 39, x: 2220, y: 4160 },
  { id: "x82", key: "grove-timber-sawyer", level: 39, x: 3460, y: 3600 },
  { id: "x83", key: "grove-timber-sawyer", level: 39, x: 4500, y: 3640 },
  { id: "x84", key: "grove-timber-sawyer", level: 39, x: 3940, y: 3840 },
  { id: "x85", key: "grove-timber-sawyer", level: 39, x: 4420, y: 4000 },
  { id: "x86", key: "grove-timber-sawyer", level: 39, x: 4860, y: 3840 },
  { id: "x87", key: "grove-timber-sawyer", level: 39, x: 5340, y: 3920 },
  { id: "x88", key: "grove-cinder-stag", level: 40, x: 5780, y: 3720 },
  { id: "x89", key: "grove-amber-cleft", level: 39, x: 6900, y: 3600 },
  { id: "x90", key: "grove-amber-cleft", level: 39, x: 7620, y: 3760 },
  { id: "x91", key: "grove-amber-cleft", level: 39, x: 7220, y: 3880 },
  { id: "x92", key: "grove-amber-cleft", level: 39, x: 8100, y: 3600 },
  { id: "x93", key: "grove-amber-cleft", level: 39, x: 8540, y: 3880 },
  { id: "x94", key: "grove-amber-cleft", level: 39, x: 7980, y: 4080 },
  { id: "x95", key: "grove-heartroot-wraith", level: 42, x: 420, y: 4320 },
  { id: "x96", key: "grove-timber-sawyer", level: 39, x: 1900, y: 4480 },
  { id: "x97", key: "grove-timber-sawyer", level: 39, x: 3020, y: 4480 },
  { id: "x98", key: "grove-timber-sawyer", level: 39, x: 4100, y: 4360 },
  { id: "x99", key: "grove-timber-sawyer", level: 39, x: 5900, y: 4480 },
  { id: "x100", key: "grove-amber-cleft", level: 39, x: 7100, y: 4320 },
  { id: "x101", key: "grove-amber-cleft", level: 39, x: 7700, y: 4480 },
];
// ต่อช่อง (เดิม+เพิ่ม · ~ = เดินไม่ถึง) รวม 0+101 = 101
// row 0:  ~0+0  ~0+0   0+1   0+1   0+1  ~0+0   0+1   0+1   0+1  ~0+0
// row 1:   0+1   0+1   0+2   0+1   0+1   0+2   0+1   0+3   0+1  ~0+0
// row 2:   0+1   0+2   0+2   0+1   0+3   0+3   0+2   0+1   0+1  ~0+0
// row 3:   0+1   0+2   0+1   0+3   0+3   0+4   0+2   0+3   0+1  ~0+0
// row 4:   0+1   0+2   0+2   0+4   0+2   0+2   0+1   0+4   0+1  ~0+0
// row 5:   0+1   0+3   0+3   0+1   0+3   0+2   0+1   0+3   0+3  ~0+0
// row 6:   0+1   0+1  ~0+0   0+1   0+1  ~0+0   0+1   0+1   0+1  ~0+0
// เพิ่มตามชนิด: grove-amber-cleft Lv39×30, grove-birch-whistler Lv40×17, grove-cinder-stag Lv40×16, grove-cinder-stag Lv41×3, grove-heartroot-wraith Lv41×7, grove-heartroot-wraith Lv42×10, grove-timber-sawyer Lv39×18

/** ชุดที่ 1: แมพที่ผู้เล่น Lv 1–20 ใช้ได้ (เพดานเลเวล 20) · ชุดที่ 2: Lv 27–44 (เปิดออนไลน์อยู่แล้ว เหนือเพดานเลเวล) */
export const WILD_CROWD: Readonly<Record<string, WildCrowdMap>> = {
  // (G6.95 รอบ 3) จัดฝูงแล้ว: จุดเดิม 103 จุดเป็น seeds
  "crystal-cavern-01": packedWild("crystal-cavern-01", {
    band: [10, 17], entrance: "meadow-pass", low: { x: 914, y: 1581 },
    rules: { ...FARM_BASE_RULES, edge: { top: 400, bottom: 480, side: 380 } },
    spotsPerMonster: 42,
    habitats: CRYSTAL_HABITATS, sites: CRYSTAL_SITES,
  }),
  "pollen-bells-01": packedWild("pollen-bells-01", {
    band: [35, 44], entrance: "stair-return", low: { x: 500, y: 1746 },
    rules: { ...FARM_BASE_RULES, edge: { top: 330, bottom: 330, side: 380 } },
    spotsPerMonster: 74,
    habitats: POLLEN_HABITATS, sites: POLLEN_SITES,
  }),
  "wind-rise-01": packedWild("wind-rise-01", {
    band: [36, 42], entrance: "bells-path", low: { x: 3143, y: 3403 },
    rules: { ...FARM_BASE_RULES, edge: { top: 330, bottom: 330, side: 380 } },
    spotsPerMonster: 79,
    habitats: WIND_HABITATS, sites: WIND_SITES,
  }),
  "bell-pines-01": packedWild("bell-pines-01", {
    band: [36, 43], entrance: "meadow-towers", low: { x: 6114, y: 3953 },
    rules: { ...FARM_BASE_RULES, edge: { top: 500, bottom: 520, side: 460 } },
    spotsPerMonster: 92,
    habitats: PINES_HABITATS, sites: PINES_SITES,
  }),
  "moon-mirror-01": packedWild("moon-mirror-01", {
    band: [38, 46], entrance: "pollen-lanterns", low: { x: 3473, y: 303 },
    rules: { ...FARM_BASE_RULES, edge: { top: 400, bottom: 400, side: 380 } },
    spotsPerMonster: 88,
    habitats: MOON_HABITATS, sites: MOON_SITES,
  }),
  "plum-ridge-01": packedWild("plum-ridge-01", {
    band: [40, 49], entrance: "pine-trail", low: { x: 7228, y: 2098 },
    rules: { ...FARM_BASE_RULES, edge: { top: 480, bottom: 520, side: 460 } },
    spotsPerMonster: 97,
    habitats: PLUM_HABITATS, sites: PLUM_SITES,
  }),
  "sun-ruins-01": packedWild("sun-ruins-01", {
    band: [42, 52], entrance: "plum-arch", low: { x: 6275, y: 1970 },
    rules: { ...FARM_BASE_RULES, edge: { top: 440, bottom: 480, side: 420 } },
    spotsPerMonster: 68,
    habitats: SUN_HABITATS, sites: SUN_SITES,
  }),
  "wildwood-01": packedWild("wildwood-01", {
    band: [16, 20], entrance: "sun-arch", low: { x: 8772, y: 2892 },
    rules: { ...FARM_BASE_RULES, edge: { top: 540, bottom: 560, side: 500 } },
    spotsPerMonster: 48,
    habitats: WILDWOOD_HABITATS, sites: WILDWOOD_SITES,
    paths: WILDWOOD_PATHS, patches: { every: 1100, radius: 330 },
  }),
  // (G6.95 รอบ 3) จัดฝูงแล้ว: จุดเดิม 106 จุดเป็น seeds
  "thunder-plateau-01": packedWild("thunder-plateau-01", {
    band: [39, 48], entrance: "tower-pass", low: { x: 3568, y: 584 },
    rules: { ...FARM_BASE_RULES, edge: { top: 300, bottom: 330, side: 330 } },
    spotsPerMonster: 86,
    habitats: THUNDER_HABITATS, sites: THUNDER_SITES,
  }),
  // (G6.95 รอบ 3) จัดฝูงแล้ว: จุดเดิม 105 จุดเป็น seeds
  "ironwhorl-quarry-01": packedWild("ironwhorl-quarry-01", {
    band: [36, 44], entrance: "storm-road", low: { x: 1900, y: 1100 },
    rules: { ...FARM_BASE_RULES, edge: { top: 330, bottom: 380, side: 380 } },
    spotsPerMonster: 85,
    habitats: IRON_HABITATS, sites: IRON_SITES,
  }),
  // (G6.95 รอบ 3) จัดฝูงแล้ว: จุดเดิม 102 จุดเป็น seeds
  "spirit-wreck-01": packedWild("spirit-wreck-01", {
    band: [39, 47], entrance: "ore-road", low: { x: 1500, y: 1000 },
    rules: { ...FARM_BASE_RULES, edge: { top: 380, bottom: 420, side: 420 } },
    spotsPerMonster: 86,
    habitats: SPIRIT_HABITATS, sites: SPIRIT_SITES,
  }),
  // (G6.95 รอบ 4) จัดฝูงแล้ว: จุดเดิม 104 จุดเป็น seeds · ทางครึ่งตะวันออกเติมมือ (tools/roads/frostglass-basin-01.json)
  "frostglass-basin-01": packedWild("frostglass-basin-01", {
    band: [42, 51], entrance: "seabed-lamps", low: { x: 792, y: 2432 },
    rules: { ...FARM_BASE_RULES, edge: { top: 330, bottom: 380, side: 380 } },
    spotsPerMonster: 72,
    habitats: FROST_HABITATS, sites: FROST_SITES,
  }),
  // (G6.95 รอบ 3) จัดฝูงแล้ว: จุดเดิม 101 จุดเป็น seeds
  "shadowveil-pavilion-01": packedWild("shadowveil-pavilion-01", {
    band: [45, 57], entrance: "frost-south", low: { x: 4630, y: 4403 },
    rules: { ...FARM_BASE_RULES, edge: { top: 400, bottom: 560, side: 420 } },
    spotsPerMonster: 85,
    habitats: SHADOW_HABITATS, sites: SHADOW_SITES,
  }),
};

/** ข้อมูลเข้าตัววาง: ไม่มีจุดเดิม · จำนวนตามที่วางได้ต่อช่อง · ชนิดและเลเวลจากถิ่นที่ตั้งเอง (habitatPick เดียวกับแมพฟาร์ม) */
export function wildCrowdInput(world: Pick<CollisionWorld, "width" | "height">, map: Pick<WildCrowdMap, "rules" | "habitats" | "low" | "spotsPerMonster" | "paths" | "patches">, open: (p: Point) => boolean): CrowdPlanInput {
  const per = map.spotsPerMonster ?? FARM_SPOTS_PER_MONSTER;
  return { world, rules: map.rules, open: wildOpen(map, open), old: [], want: (_c, _r, spots) => Math.max(1, Math.round(spots / per)), pick: habitatPick(map.habitats, map.low) };
}

/** ชนิดของทุ่งใบอ่อน (ปู ด้วง กอบลิน ...) ใช้แถวเลเวลของ meadow-levels.ts · ชนิดอื่นใช้แถว hollow.<ชนิด>.<เลเวล> */
export const isMeadowKey = (key: string): boolean => Object.hasOwn(MEADOW_LEVEL_PROFILES, key);

/** ค่ามอนของจุดหนึ่ง: แถวที่มีอยู่ ไม่แก้ค่า · respawnMs ส่งมาได้ */
export function wildSiteDef(site: CrowdSite, respawnMs?: number): MonsterTypeDef {
  return isMeadowKey(site.key) ? meadowSiteDef(site, respawnMs) : farmSiteDef(site, respawnMs);
}

/** จุดของแมพนี้เป็นมอนในห้อง (รหัส <typeId>-x<เลขจุด> · เลขจุดไม่ซ้ำในแมพ) เกิดใหม่ FARM_CROWD_RESPAWN_MS · แมพที่ไม่อยู่ในรายการ = [] */
// Keep the collision-tested pack and loose positions. Match the most isolated sites
// first, so the two southern flocks don't claim each other's nearest neighbours.
function fieldPopulation(sites: readonly CrowdSite[], pines:boolean, region?:string) {
  const flocks = region==="sr-"||region==="pb40-" ? (region==="sr-" ? SUN_SPECIES : PB40_SPECIES).map(m=>({x:m.xy[0],y:m.xy[1],types:RING_TYPES.filter(t=>t.codexKey===m.key)})) : region ? RING_SPECIES.filter(m=>m.key.startsWith(region)).map(m=>({x:m.xy[0],y:m.xy[1],types:RING_TYPES.filter(t=>t.codexKey===m.key)})) : pines ? PINE_SPECIES.map(m=>({x:m.xy[0],y:m.xy[1],types:PINE_TYPES.filter(t=>t.codexKey===m.key)}))
    : WIND_SPECIES.map(m=>({x:65.28*m.xy[0],y:36.72*m.xy[1],types:WIND_TYPES.filter(t=>t.codexKey===m.key)}));
  const size = Math.ceil(sites.length/flocks.length);
  const remaining = new Set(sites);
  const roster = new Map<CrowdSite,MonsterTypeDef>();
  // E-03: 3 hunt targets meet the guild minimum of 60, the rest share the inner grounds.
  const limits = flocks.map((_,i)=>(region==="sv-"||region==="sr-"||region==="pb40-") && sites.length>=183
    ? i<3 ? 60 : Math.ceil((sites.length-180)/(flocks.length-3)) : size);
  const capacity = [...limits];
  while(remaining.size){
    let chosen: CrowdSite|undefined, priority=-1, flock=0;
    for(const site of remaining){
      const options=flocks.map(({x,y},i)=>({i,d:Math.hypot(site.x-x,site.y-y)}))
        .filter(o=>capacity[o.i]).sort((a,b)=>a.d-b.d);
      const first=options[0];
      if(!first) throw Error("Wind Rise population exceeds profiles");
      const gap=(options[1]?.d??10000)-first.d;
      if(gap>priority){chosen=site;priority=gap;flock=first.i;}
    }
    if(!chosen) throw Error("Invalid wind site");
    remaining.delete(chosen);
    const ordinal=limits[flock]!-capacity[flock]!;
    capacity[flock]=capacity[flock]!-1;
    const types=flocks[flock]!.types;
    roster.set(chosen,types[ordinal%types.length]!);
  }
  return roster;
}

/**
 * (G18.99 แชมป์ 31 ธ.ค. 2026) จุดไหนเป็นมอนชนิดไหน คิดครั้งเดียวต่อแมพ: จุดเป็นค่าคงที่ ผลจึงเหมือนเดิมทุกครั้ง
 * เดิมคิดใหม่ทุกครั้งที่เปิดห้อง = เซิร์ฟเวอร์หยุดทุกห้อง 15–25 ms (เนินเหมยชายสน หุบสนระฆัง เนินรวงลม)
 */
const rosters = new WeakMap<WildCrowdMap, ReturnType<typeof rosterOf>>();

/** จำนวนที่ตารางชนิดของเนินเหมยชายสนรับ (PLUM_SPECIES ของ Codex) */
const PLUM_BASE = PLUM_SPECIES.reduce((n, s) => n + s.population, 0);
/**
 * (G6.167) แมพมีจุดเกิดมากกว่าที่ตารางชนิดรับ: จุดแรก ๆ (ฝูงทั้งหมด แล้วตัวเดี่ยวตามลำดับที่วาง ซึ่งวางจุดที่ไกลกันที่สุดก่อน)
 * ใช้ตารางเดิม ที่เหลือเป็นชนิดและเลเวลเดียวกับจุดที่ใกล้ที่สุด · แต่ละชนิดเพิ่มได้ตามสัดส่วนเดิมของมัน ชนิดเดียวจึงไม่กินทั้งแมพ
 */
function withExtras(sites: readonly CrowdSite[], base: number, plan: (sites: readonly CrowdSite[]) => Map<CrowdSite, MonsterTypeDef>): Map<CrowdSite, MonsterTypeDef> {
  const first = sites.slice(0, base);
  const roster = plan(first);
  const kind = (s: CrowdSite) => roster.get(s)!.codexKey ?? roster.get(s)!.typeId;
  const room = new Map<string, number>();
  for (const s of first) room.set(kind(s), (room.get(kind(s)) ?? 0) + 1);
  for (const [k, n] of room) room.set(k, Math.ceil((n * sites.length) / base) - n);
  for (const s of sites.slice(base)) {
    const from = [...first].sort((a, b) => Math.hypot(a.x - s.x, a.y - s.y) - Math.hypot(b.x - s.x, b.y - s.y)).find((p) => room.get(kind(p))! > 0) ?? first[0]!;
    room.set(kind(from), room.get(kind(from))! - 1);
    roster.set(s, roster.get(from)!);
  }
  return roster;
}

function rosterOf(mapId: string, map: WildCrowdMap, loose: readonly CrowdSite[]): Map<CrowdSite, MonsterTypeDef> | undefined {
  if(mapId==="pollen-bells-01")return fieldPopulation([...map.sites,...loose],false,"pb40-");
  if(mapId==="sun-ruins-01")return fieldPopulation([...map.sites,...loose],false,"sr-");
  if(mapId==="shadowveil-pavilion-01")return fieldPopulation([...map.sites,...loose],false,"sv-");
  if(mapId==="frostglass-basin-01")return fieldPopulation([...map.sites,...loose],false,"fg-");
  if(mapId==="spirit-wreck-01")return fieldPopulation([...map.sites,...loose],false,"sw-");
  if(mapId==="ironwhorl-quarry-01")return fieldPopulation([...map.sites,...loose],false,"iq-");
  if(mapId==="moon-mirror-01"||mapId==="thunder-plateau-01")return fieldPopulation([...map.sites,...loose],false,mapId==="moon-mirror-01"?"mm-":"tp-");
  return mapId==="plum-ridge-01" ? withExtras([...map.sites,...loose], PLUM_BASE, plumPopulation) : mapId==="wind-rise-01" || mapId==="bell-pines-01" ? fieldPopulation([...map.sites,...loose],mapId==="bell-pines-01") : mapId === "crystal-cavern-01" ? crystalPopulation([...map.sites,...loose],map.low) : undefined;
}

/**
 * (G6.223) แมพที่ไฟล์มอนของแมพวางจุดเกิดมาครบแล้ว ไม่ผ่านตัววางจุดของไฟล์นี้
 * packed = วางเป็นฝูงแล้ว: ทั้งฝูงกลับมาพร้อมกัน ตัวเดี่ยวและคู่ (def.loose) กลับมาเอง (pack-return.ts)
 * band = ป้ายเลเวลของแมพ · entrance = ประตูที่ใช้นับ "เดินถึง" เหมือน WildCrowdMap
 */
import {whitecrownPopulation} from "./whitecrown-population.ts";
import {embercliffPopulation} from "./embercliff-population.ts";
export const NATIVE_CROWD: Readonly<Record<string, { band: readonly [number, number]; entrance: string; packed?: boolean; plans: () => { id: string; def: MonsterTypeDef; home: Point }[] }>> = {
  "whitecrown-glacier-01": {band:[60,75], entrance:"winterstorm-south", packed:true, plans:whitecrownPopulation},
  "embercliff-flats-01": {band:[47,58], entrance:"thunder-east", packed:true, plans:embercliffPopulation},
  "jadecrag-valley-01": { band: [43, 53], entrance: "bell-pines-west", packed: true, plans: jadecragPopulation },
};

export function wildCrowdPlans(mapId: string): { id: string; def: MonsterTypeDef; home: Point }[] {
  const native = NATIVE_CROWD[mapId];
  if (native) return native.plans().map((p) => ({ ...p, def: { ...p.def, respawnMs: FARM_CROWD_RESPAWN_MS } }));
  const map = WILD_CROWD[mapId];
  if (!map) return [];
  // (G6.100) แมพที่จัดฝูงแล้ว: ต่อด้วยตัวเดี่ยวและคู่ของ field-loose-data.ts (รหัส <typeId>-l1 … · looseDef)
  const loose = map.packed ? looseSitesOf(mapId) : [];
  if (!rosters.has(map)) rosters.set(map, rosterOf(mapId, map, loose));
  const cavern = rosters.get(map);
  // (G6.156) ทุกชนิดเกิดใหม่เท่ากันทุกแมพ รวมมอนชุดใหม่ที่ตารางตัวเองตั้งเวลาไว้
  const localDef = (site: CrowdSite): MonsterTypeDef => ({ ...withLevelBreak(typeAt(site)), respawnMs: FARM_CROWD_RESPAWN_MS });
  const typeAt = (site: CrowdSite) => cavern?.get(site) ?? wildSiteDef(site, FARM_CROWD_RESPAWN_MS);
  return [
    ...map.sites.map((site) => {
      const base = localDef(site);
      // (G6.95 รอบ 3) แมพที่จัดฝูงแล้วเดินเล่นไม่เกิน FARM_PACK_WANDER (ฝูงไม่แตก) · ค่าอื่นเท่าเดิม
      const def = map.packed ? { ...base, wanderRadius: Math.min(base.wanderRadius, FARM_PACK_WANDER) } : base;
      return { id: `${def.typeId}-${site.id}`, def, home: { x: site.x, y: site.y } };
    }),
    ...loose.map((site) => {
      const def = looseDef(localDef(site));
      return { id: `${def.typeId}-${site.id}`, def, home: { x: site.x, y: site.y } };
    }),
  ];
}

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
import { FARM_BASE_RULES, FARM_CROWD_RESPAWN_MS, FARM_SPOTS_PER_MONSTER, farmSiteDef, habitatPick, type FarmOldSite } from "./farm-crowd.ts";
import { MEADOW_LEVEL_PROFILES } from "./meadow-levels.ts";
import { meadowSiteDef } from "./meadow-crowd.ts";
import type { MonsterTypeDef } from "./slime.ts";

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
  { id: "x1", key: "stairs-wavefin-viper", level: 19, x: 500, y: 540 },
  { id: "x2", key: "stairs-wavefin-viper", level: 19, x: 1260, y: 700 },
  { id: "x3", key: "stairs-wavefin-viper", level: 19, x: 2100, y: 700 },
  { id: "x4", key: "stairs-wavefin-viper", level: 19, x: 2900, y: 540 },
  { id: "x5", key: "stairs-wavefin-viper", level: 19, x: 4220, y: 620 },
  { id: "x6", key: "stairs-gale-hawk", level: 18, x: 5180, y: 540 },
  { id: "x7", key: "stairs-gale-hawk", level: 19, x: 5780, y: 700 },
  { id: "x8", key: "stairs-gale-hawk", level: 18, x: 7140, y: 540 },
  { id: "x9", key: "stairs-gale-hawk", level: 18, x: 8340, y: 700 },
  { id: "x10", key: "stairs-gale-hawk", level: 18, x: 9580, y: 700 },
  { id: "x11", key: "stairs-sunhorn-ram", level: 20, x: 500, y: 1100 },
  { id: "x12", key: "stairs-sunhorn-ram", level: 20, x: 980, y: 1420 },
  { id: "x13", key: "stairs-wavefin-viper", level: 19, x: 2740, y: 1420 },
  { id: "x14", key: "stairs-wavefin-viper", level: 19, x: 3540, y: 980 },
  { id: "x15", key: "stairs-gale-hawk", level: 18, x: 4780, y: 980 },
  { id: "x16", key: "stairs-gale-hawk", level: 19, x: 5380, y: 940 },
  { id: "x17", key: "stairs-gale-hawk", level: 18, x: 5300, y: 1380 },
  { id: "x18", key: "stairs-gale-hawk", level: 19, x: 6460, y: 780 },
  { id: "x19", key: "stairs-gale-hawk", level: 19, x: 5980, y: 1420 },
  { id: "x20", key: "stairs-gale-hawk", level: 18, x: 6740, y: 1420 },
  { id: "x21", key: "stairs-gale-hawk", level: 18, x: 7700, y: 1260 },
  { id: "x22", key: "maple-fang", level: 16, x: 8980, y: 1020 },
  { id: "x23", key: "maple-fang", level: 16, x: 9380, y: 1420 },
  { id: "x24", key: "stairs-sunhorn-ram", level: 20, x: 500, y: 2060 },
  { id: "x25", key: "stairs-wavefin-viper", level: 19, x: 1860, y: 2140 },
  { id: "x26", key: "stairs-wavefin-viper", level: 19, x: 2180, y: 1660 },
  { id: "x27", key: "stairs-wavefin-viper", level: 19, x: 2620, y: 2140 },
  { id: "x28", key: "stairs-wavefin-viper", level: 19, x: 3380, y: 1980 },
  { id: "x29", key: "stairs-gale-hawk", level: 18, x: 5060, y: 2020 },
  { id: "x30", key: "stairs-gale-hawk", level: 18, x: 5740, y: 2140 },
  { id: "x31", key: "stairs-gale-hawk", level: 18, x: 6340, y: 1780 },
  { id: "x32", key: "stairs-gale-hawk", level: 18, x: 6140, y: 2140 },
  { id: "x33", key: "stairs-gale-hawk", level: 18, x: 6740, y: 2060 },
  { id: "x34", key: "maple-fang", level: 16, x: 7340, y: 2100 },
  { id: "x35", key: "maple-fang", level: 16, x: 8620, y: 1460 },
  { id: "x36", key: "maple-fang", level: 16, x: 8020, y: 1860 },
  { id: "x37", key: "maple-fang", level: 16, x: 9020, y: 1820 },
  { id: "x38", key: "maple-fang", level: 16, x: 9460, y: 2140 },
  { id: "x39", key: "stairs-sunhorn-ram", level: 20, x: 500, y: 2860 },
  { id: "x40", key: "stairs-sunhorn-ram", level: 20, x: 1180, y: 2380 },
  { id: "x41", key: "stairs-sunhorn-ram", level: 20, x: 1620, y: 2620 },
  { id: "x42", key: "stairs-wavefin-viper", level: 19, x: 2140, y: 2540 },
  { id: "x43", key: "stairs-wavefin-viper", level: 19, x: 2540, y: 2860 },
  { id: "x44", key: "stairs-ember-squirrel", level: 20, x: 3260, y: 2860 },
  { id: "x45", key: "stairs-wavefin-viper", level: 19, x: 4860, y: 2420 },
  { id: "x46", key: "stairs-gale-hawk", level: 18, x: 5300, y: 2540 },
  { id: "x47", key: "stairs-hidden-pear", level: 17, x: 6700, y: 2460 },
  { id: "x48", key: "stairs-hidden-pear", level: 17, x: 6300, y: 2620 },
  { id: "x49", key: "maple-fang", level: 16, x: 7660, y: 2460 },
  { id: "x50", key: "stairs-hidden-pear", level: 17, x: 7220, y: 2660 },
  { id: "x51", key: "maple-fang", level: 16, x: 8620, y: 2180 },
  { id: "x52", key: "maple-fang", level: 16, x: 9540, y: 2860 },
  { id: "x53", key: "stairs-sunhorn-ram", level: 20, x: 940, y: 3100 },
  { id: "x54", key: "stairs-sunhorn-ram", level: 20, x: 1860, y: 3060 },
  { id: "x55", key: "stairs-sunhorn-ram", level: 20, x: 2300, y: 3300 },
  { id: "x56", key: "stairs-sunhorn-ram", level: 20, x: 1940, y: 3580 },
  { id: "x57", key: "stairs-ember-squirrel", level: 20, x: 3740, y: 3460 },
  { id: "x58", key: "stairs-ember-squirrel", level: 20, x: 3020, y: 3540 },
  { id: "x59", key: "stairs-hidden-pear", level: 17, x: 4780, y: 3060 },
  { id: "x60", key: "stairs-hidden-pear", level: 17, x: 5300, y: 3140 },
  { id: "x61", key: "stairs-ember-squirrel", level: 19, x: 4820, y: 3500 },
  { id: "x62", key: "stairs-hidden-pear", level: 17, x: 5780, y: 2900 },
  { id: "x63", key: "stairs-hidden-pear", level: 17, x: 6260, y: 3140 },
  { id: "x64", key: "stairs-hidden-pear", level: 17, x: 6740, y: 2900 },
  { id: "x65", key: "maple-fang", level: 16, x: 7740, y: 2900 },
  { id: "x66", key: "maple-fang", level: 16, x: 9180, y: 3580 },
  { id: "x67", key: "stairs-sunhorn-ram", level: 20, x: 820, y: 3620 },
  { id: "x68", key: "stairs-sunhorn-ram", level: 20, x: 1420, y: 4300 },
  { id: "x69", key: "stairs-ember-squirrel", level: 20, x: 2340, y: 3820 },
  { id: "x70", key: "stairs-ember-squirrel", level: 19, x: 3700, y: 3980 },
  { id: "x71", key: "stairs-ember-squirrel", level: 20, x: 2900, y: 4020 },
  { id: "x72", key: "stairs-ember-squirrel", level: 19, x: 4380, y: 4060 },
  { id: "x73", key: "stairs-hidden-pear", level: 17, x: 5220, y: 3700 },
  { id: "x74", key: "stairs-hidden-pear", level: 17, x: 5660, y: 3940 },
  { id: "x75", key: "stairs-hidden-pear", level: 17, x: 6020, y: 3620 },
  { id: "x76", key: "stairs-hidden-pear", level: 17, x: 6500, y: 4260 },
  { id: "x77", key: "stairs-hidden-pear", level: 17, x: 6980, y: 3620 },
  { id: "x78", key: "maple-fang", level: 16, x: 8380, y: 3700 },
  { id: "x79", key: "maple-fang", level: 16, x: 9580, y: 4180 },
  { id: "x80", key: "maple-fang", level: 17, x: 8900, y: 4300 },
  { id: "x81", key: "stairs-sunhorn-ram", level: 20, x: 500, y: 4340 },
  { id: "x82", key: "stairs-sunhorn-ram", level: 20, x: 980, y: 4580 },
  { id: "x83", key: "stairs-ember-squirrel", level: 20, x: 1420, y: 4860 },
  { id: "x84", key: "stairs-sunhorn-ram", level: 20, x: 1940, y: 4460 },
  { id: "x85", key: "stairs-ember-squirrel", level: 20, x: 2420, y: 4540 },
  { id: "x86", key: "stairs-ember-squirrel", level: 20, x: 3300, y: 4340 },
  { id: "x87", key: "stairs-ember-squirrel", level: 19, x: 3900, y: 4460 },
  { id: "x88", key: "stairs-ember-squirrel", level: 19, x: 4780, y: 4500 },
  { id: "x89", key: "stairs-hidden-pear", level: 17, x: 5540, y: 4420 },
  { id: "x90", key: "stairs-hidden-pear", level: 17, x: 6020, y: 4420 },
  { id: "x91", key: "stairs-hidden-pear", level: 17, x: 5900, y: 4900 },
  { id: "x92", key: "stairs-hidden-pear", level: 17, x: 7260, y: 4380 },
  { id: "x93", key: "stairs-hidden-pear", level: 17, x: 6980, y: 4860 },
  { id: "x94", key: "maple-fang", level: 16, x: 7980, y: 4420 },
  { id: "x95", key: "maple-fang", level: 16, x: 8100, y: 4940 },
  { id: "x96", key: "stairs-hidden-pear", level: 17, x: 8660, y: 4660 },
  { id: "x97", key: "maple-fang", level: 16, x: 9100, y: 4820 },
  { id: "x98", key: "stairs-sunhorn-ram", level: 20, x: 940, y: 5100 },
  { id: "x99", key: "stairs-ember-squirrel", level: 20, x: 1900, y: 5060 },
  { id: "x100", key: "stairs-ember-squirrel", level: 20, x: 2860, y: 5100 },
  { id: "x101", key: "stairs-ember-squirrel", level: 19, x: 3780, y: 5060 },
  { id: "x102", key: "stairs-ember-squirrel", level: 19, x: 4700, y: 5100 },
  { id: "x103", key: "stairs-hidden-pear", level: 17, x: 6460, y: 5060 },
  { id: "x104", key: "stairs-hidden-pear", level: 17, x: 7540, y: 5060 },
  { id: "x105", key: "maple-fang", level: 16, x: 8620, y: 5100 },
  { id: "x106", key: "maple-fang", level: 16, x: 9580, y: 5060 },
];
// ต่อช่อง (เดิม+เพิ่ม · ~ = เดินไม่ถึง) รวม 0+106 = 106
// row 0:   0+1   0+1   0+1   0+1   0+1   0+1   0+1   0+1   0+1   0+1  ~0+0
// row 1:   0+1   0+1   0+1   0+1   0+1   0+2   0+2   0+1   0+1   0+2  ~0+0
// row 2:   0+1   0+1   0+2   0+1  ~0+0   0+2   0+2   0+2   0+2   0+2  ~0+0
// row 3:   0+1   0+2   0+2   0+1  ~0+0   0+2   0+2   0+2   0+1   0+1  ~0+0
// row 4:   0+1   0+1   0+2   0+2   0+1   0+2   0+2   0+1   0+1   0+1  ~0+0
// row 5:   0+1   0+1   0+1   0+2   0+1   0+2   0+2   0+1   0+1   0+2  ~0+0
// row 6:   0+1   0+2   0+2   0+1   0+2   0+1   0+2   0+2   0+2   0+2  ~0+0
// row 7:   0+1   0+1   0+1   0+1   0+1  ~0+0   0+1   0+1   0+1   0+1  ~0+0
// เพิ่มตามชนิด: maple-fang Lv16×19, maple-fang Lv17×1, stairs-ember-squirrel Lv19×7, stairs-ember-squirrel Lv20×10, stairs-gale-hawk Lv18×14, stairs-gale-hawk Lv19×4, stairs-hidden-pear Lv17×21, stairs-sunhorn-ram Lv20×16, stairs-wavefin-viper Lv19×14

/** ชุดที่ 1: แมพที่ผู้เล่น Lv 1–20 ใช้ได้ (เพดานเลเวล 20) · ชุดที่ 2 (Lv 27–44) ตามหลังหัวหน้าตรวจ */
export const WILD_CROWD: Readonly<Record<string, WildCrowdMap>> = {
  "crystal-cavern-01": {
    band: [8, 10], entrance: "meadow-pass", low: { x: 914, y: 1581 },
    rules: { ...FARM_BASE_RULES, edge: { top: 400, bottom: 480, side: 380 } },
    spotsPerMonster: 42,
    habitats: CRYSTAL_HABITATS, sites: CRYSTAL_SITES,
  },
  "pollen-bells-01": {
    band: [8, 12], entrance: "stair-return", low: { x: 500, y: 1746 },
    rules: { ...FARM_BASE_RULES, edge: { top: 330, bottom: 330, side: 380 } },
    spotsPerMonster: 74,
    habitats: POLLEN_HABITATS, sites: POLLEN_SITES,
  },
  "wind-rise-01": {
    band: [10, 14], entrance: "bells-path", low: { x: 3143, y: 3403 },
    rules: { ...FARM_BASE_RULES, edge: { top: 330, bottom: 330, side: 380 } },
    spotsPerMonster: 79,
    habitats: WIND_HABITATS, sites: WIND_SITES,
  },
  "bell-pines-01": {
    band: [11, 15], entrance: "meadow-towers", low: { x: 6114, y: 3953 },
    rules: { ...FARM_BASE_RULES, edge: { top: 500, bottom: 520, side: 460 } },
    spotsPerMonster: 92,
    habitats: PINES_HABITATS, sites: PINES_SITES,
  },
  "moon-mirror-01": {
    band: [12, 16], entrance: "pollen-lanterns", low: { x: 3473, y: 303 },
    rules: { ...FARM_BASE_RULES, edge: { top: 400, bottom: 400, side: 380 } },
    spotsPerMonster: 88,
    habitats: MOON_HABITATS, sites: MOON_SITES,
  },
  "plum-ridge-01": {
    band: [12, 16], entrance: "pine-trail", low: { x: 7228, y: 2098 },
    rules: { ...FARM_BASE_RULES, edge: { top: 480, bottom: 520, side: 460 } },
    spotsPerMonster: 97,
    habitats: PLUM_HABITATS, sites: PLUM_SITES,
  },
  "sun-ruins-01": {
    band: [14, 18], entrance: "plum-arch", low: { x: 6275, y: 1970 },
    rules: { ...FARM_BASE_RULES, edge: { top: 440, bottom: 480, side: 420 } },
    spotsPerMonster: 68,
    habitats: SUN_HABITATS, sites: SUN_SITES,
  },
  "wildwood-01": {
    band: [16, 20], entrance: "sun-arch", low: { x: 8772, y: 2892 },
    rules: { ...FARM_BASE_RULES, edge: { top: 540, bottom: 560, side: 500 } },
    spotsPerMonster: 205,
    habitats: WILDWOOD_HABITATS, sites: WILDWOOD_SITES,
  },
};

/** ข้อมูลเข้าตัววาง: ไม่มีจุดเดิม · จำนวนตามที่วางได้ต่อช่อง · ชนิดและเลเวลจากถิ่นที่ตั้งเอง (habitatPick เดียวกับแมพฟาร์ม) */
export function wildCrowdInput(world: Pick<CollisionWorld, "width" | "height">, map: Pick<WildCrowdMap, "rules" | "habitats" | "low" | "spotsPerMonster">, open: (p: Point) => boolean): CrowdPlanInput {
  const per = map.spotsPerMonster ?? FARM_SPOTS_PER_MONSTER;
  return { world, rules: map.rules, open, old: [], want: (_c, _r, spots) => Math.max(1, Math.round(spots / per)), pick: habitatPick(map.habitats, map.low) };
}

/** ชนิดของทุ่งใบอ่อน (ปู ด้วง กอบลิน ...) ใช้แถวเลเวลของ meadow-levels.ts · ชนิดอื่นใช้แถว hollow.<ชนิด>.<เลเวล> */
export const isMeadowKey = (key: string): boolean => Object.hasOwn(MEADOW_LEVEL_PROFILES, key);

/** ค่ามอนของจุดหนึ่ง: แถวที่มีอยู่ ไม่แก้ค่า · respawnMs ส่งมาได้ */
export function wildSiteDef(site: CrowdSite, respawnMs?: number): MonsterTypeDef {
  return isMeadowKey(site.key) ? meadowSiteDef(site, respawnMs) : farmSiteDef(site, respawnMs);
}

/** จุดของแมพนี้เป็นมอนในห้อง (รหัส <typeId>-x<เลขจุด> · เลขจุดไม่ซ้ำในแมพ) เกิดใหม่ FARM_CROWD_RESPAWN_MS · แมพที่ไม่อยู่ในรายการ = [] */
export function wildCrowdPlans(mapId: string): { id: string; def: MonsterTypeDef; home: Point }[] {
  const map = WILD_CROWD[mapId];
  if (!map) return [];
  return map.sites.map((site) => {
    const def = wildSiteDef(site, FARM_CROWD_RESPAWN_MS);
    return { id: `${def.typeId}-${site.id}`, def, home: { x: site.x, y: site.y } };
  });
}

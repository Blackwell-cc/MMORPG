// (G6.95 แชมป์ ทีม G 25 ธ.ค. 2026) มอนเป็นฝูงในแมพอื่นที่เปิดอยู่ ต่อจากทุ่งใบอ่อน (G6.92 meadow-crowd.ts)
// หัวหน้าสั่ง 25 ธ.ค.: นอกทุ่งมอนเข้าตีก่อน 180 px และช่วยกันสูงสุด 3 ตัว (G6.93 monster-pack.ts) จึงใช้ฝูงละ 3–5 ตัว
// ตีฝูงหนึ่งแล้วไม่ลากฝูงข้างๆ · เว้นถนนให้เดินผ่านได้โดยไม่โดนรุม · จุดมอนเดิมของ Codex คงรหัส ชนิด เลเวล (ย้ายเข้าฝูงที่ใกล้)
// ใช้ตอนคำนวณ (tools/map-packs-plan.mts) และในการทดสอบ · ห้องอ่านผลที่วางแล้วจาก farm-packs-data.ts ผ่าน farm-crowd.ts
import type { Point } from "../rules/geometry.ts";
import type { CrowdSite } from "./field-crowd.ts";
import { roadGapOf, type PackPlanInput, type PackRules, type RoadLine } from "./field-packs.ts";
import { FARM_PACK_WANDER, habitatPick, type FarmOldSite } from "./farm-crowd.ts";
import { PACK_DEFAULT } from "./monster-pack.ts";

/**
 * กติกาฝูงนอกทุ่ง (ทุกแมพใช้ชุดเดียวกัน)
 * - apart: ตัวที่โดนตีเรียกเพื่อนในวง helpRadius 260 ของตัวมันเอง · ทุกตัวเดินเล่นได้ 40 → ตัวของฝูงอื่นห่างอย่างน้อย 260 + 2 × 40
 * - roadClear: เข้าตีก่อนเมื่อผู้เล่นอยู่ใน 180 px · ผู้เล่นเดินชิดขอบถนนได้ → บ้านห่างขอบถนนอย่างน้อย 180 + 40
 * - ฝูง 3–5 ตัว ห่างกัน 95–130 แบบทุ่งใบอ่อน · ชนิดเลเวลต่ำในแมพฝูงใหญ่ ชนิดเลเวลสูงฝูงเล็ก (farmPackSize)
 */
export const FARM_PACK_RULES: PackRules = {
  roadClear: PACK_DEFAULT.aggroRadius + FARM_PACK_WANDER,
  packGap: 380,
  memberMin: 95,
  memberMax: 130,
  packRadius: 200,
  room: 0.5,
  roomRadius: 120,
  grid: 20,
  wander: FARM_PACK_WANDER,
  limit: 150,
  apart: PACK_DEFAULT.helpRadius + 2 * FARM_PACK_WANDER,
  minSize: 3,
  maxSize: 5,
  anchorReach: 400,
};

/** ขนาดฝูงตามเลเวลเฉลี่ยของชนิดในแมพนี้ (จุดเดิมของ Codex): สามส่วนล่าง 5 ตัว กลาง 4 บน 3 */
export function farmPackSize(old: readonly FarmOldSite[]): (key: string) => number {
  const keys = [...new Set(old.map((o) => o.key))];
  const mean = (k: string) => {
    const own = old.filter((o) => o.key === k);
    return own.reduce((t, o) => t + o.level, 0) / own.length;
  };
  const rank = [...keys].sort((a, b) => mean(a) - mean(b) || a.localeCompare(b));
  return (key) => {
    const t = rank.indexOf(key) / Math.max(1, rank.length);
    return t < 1 / 3 ? 5 : t < 2 / 3 ? 4 : 3;
  };
}

/**
 * ข้อมูลเข้าตัววางฝูง (planPacks) ของแมพฟาร์มหนึ่ง · open = ที่วางได้ร่วมทุกชุดสวิตช์ (ตาราง 20 px)
 * ชนิดและเลเวลของฝูงใหม่จากถิ่นของจุดเดิม (habitatPick แบบจุดเพิ่ม G6.78) · ตัวใหม่เลเวลเดียวกับฝูง
 */
export function farmPackInput(world: { width: number; height: number }, edge: PackPlanInput["edge"], open: (p: Point) => boolean, old: readonly (FarmOldSite & { id: string })[], entrance: Point, roads: readonly RoadLine[], rules: PackRules = FARM_PACK_RULES): PackPlanInput {
  const gap = roadGapOf(roads);
  const pick = habitatPick(old, entrance);
  const size = farmPackSize(old);
  return {
    world,
    edge,
    rules,
    open: (p) => gap(p) >= rules.roadClear && open(p),
    seeds: old.map((o): CrowdSite => ({ id: o.id, key: o.key, level: o.level, x: o.x, y: o.y })),
    kind: (c) => {
      const k = pick(c);
      return { ...k, size: size(k.key) };
    },
    levelAt: (_key, level) => level,
    anchorSize: size,
  };
}

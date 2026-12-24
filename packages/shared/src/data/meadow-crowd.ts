// (G6.76 แชมป์ ทีม H 23 ธ.ค. 2026) เจ้าของขอมอนทุกส่วนของทุ่งใบอ่อน จำนวนพอเหมาะ เกิดใหม่ในไม่กี่วินาที
// 32 จุดของเควสหลัก (MAIN_QUEST_SITES = data/Monster/meadow-levels/sites.json ของ Codex) คงเดิม · จุดเพิ่มอยู่ในรายการนี้แยกต่างหาก
// จุดเพิ่มคำนวณด้วย tools/meadow-crowd-plan.mts จากแผนที่จริง แล้ววางเป็นค่าตายตัว (ไม่สุ่ม) · เลเวลและชนิดใช้แถวที่มีอยู่ของ
// MEADOW_LEVEL_PROFILES เท่านั้น (HP ดาเมจ EXP ของรางวัลเท่าเดิม) · เกิดใหม่ 4 วินาทีเฉพาะชุดนี้ของทุ่งใบอ่อน แมพอื่นเท่าเดิม
import type { CollisionWorld } from "../rules/collision.ts";
import type { Point } from "../rules/geometry.ts";
import { canopyOf, crowdCell, openGround, reachFrom, type CrowdRules, type CrowdSite } from "./field-crowd.ts";
import { packMembers, roadGapOf, type Pack, type PackPlanInput, type PackRules } from "./field-packs.ts";
import { MAIN_QUEST_DATA, MAIN_QUEST_GOALS, MAIN_QUEST_POINTS, MAIN_QUEST_SITES } from "./main-quests.ts";
import { MEADOW_ROADS } from "./meadow-roads.ts";
import { MEADOW_01 } from "./maps.ts";
import { MEADOW_LEVEL_PROFILES } from "./meadow-levels.ts";
import { MONSTER_TYPES, type MonsterTypeDef } from "./slime.ts";

/** (G6.78) รูปแบบเดียวกับ CrowdSite ของตัววางทุกแมพ (field-crowd.ts) */
export type MeadowSite = CrowdSite;

/** เกิดใหม่ของมอนทุ่งใบอ่อนชุดเควสหลัก (เดิม 8 วินาทีทุกชนิด) */
export const MEADOW_CROWD_RESPAWN_MS = 4000;

/** กติกาวางจุด (เครื่องมือคำนวณและการทดสอบใช้ชุดเดียวกัน) */
export const MEADOW_CROWD_RULES = {
  cellW: 960,
  cellH: 720,
  /** ห่างขอบแมพ: แถบป่ารอบทุ่ง (ต้นไม้ 147 ต้นอยู่ในระยะ 300 px จากขอบ · แผนที่ย่อเห็นป่าถึงราว 440 บนล่าง 360 ซ้ายขวา)
   *  บนห่างกว่าเพราะภาพมอนสูงขึ้นจากเท้า */
  edge: { top: 520, bottom: 440, side: 400 },
  /** ใต้พุ่มของสูง (ต้นไม้ หน้าผา สิ่งก่อสร้าง สูงตั้งแต่ minHeight): ชนแค่โคนต้น แต่ภาพบังมอนที่ยืนหลังต้น
   *  กว้าง halfWidth × ความสูงภาพ (+ ตัวมอน 22) จากโคนขึ้นไป up × ความสูง และลงมา down px */
  canopy: { minHeight: 200, halfWidth: 0.33, up: 0.9, down: 30 },
  /** ที่ว่างรอบจุดเกิด: ตัวมอน 22 + ที่ขยับ 30 ไม่ชิดต้นไม้ หิน น้ำ */
  clearance: 52,
  /** ห่างจุดเกิดผู้เล่น (วงปลอดภัย 402 ของ YOUNGLEAF_SPAWN_MIN_DISTANCE + ตัวมอน) */
  spawnSafe: 430,
  /** ห่างประตูและจุดโผล่ของทุกประตู */
  gateSafe: 380,
  /** ห่างมอนตัวอื่นอย่างน้อย */
  minSpacing: 160,
  /** ช่องที่มีที่วางได้ (ตาราง 40 px) น้อยกว่านี้ถือว่าเดินไม่ถึง */
  walkableSpots: 12,
  /** เลเวลตามระยะจากจุดโผล่ประตูหมู่บ้าน: ในระยะนี้ Lv 1 แล้วขึ้น 1 ทุก levelPerPx */
  levelFlatPx: 300,
  levelPerPx: 420,
  /** ใกล้จุดเดิมกว่า blendFromPx ใช้เลเวลเฉลี่ยของจุดเดิม · ค่อยๆ เปลี่ยนเป็นตามระยะภายใน blendOverPx */
  blendFromPx: 500,
  blendOverPx: 700,
  /** ใกล้ประตูหมู่บ้านในระยะนี้และสไลม์มีเลเวลนั้น = สไลม์ใบไม้ (เควสแรก) */
  slimeNearPx: 1300,
  /** จำนวนที่อยากได้ต่อช่อง (นับรวมจุดเดิม): 2 · ช่องที่กลางช่องห่างจุดโผล่ประตูหมู่บ้านไม่เกิน busyNearPx = 3 (ผู้เล่นใหม่ล่าแถวนี้มากสุด) */
  perCell: 2,
  busyPerCell: 3,
  busyNearPx: 1800,
} as const satisfies CrowdRules & Record<string, unknown>;

export function meadowCell(p: Point): { col: number; row: number } {
  return crowdCell(MEADOW_CROWD_RULES, p);
}

/** จุดโผล่ประตูหมู่บ้าน (ผู้เล่นใหม่เข้าทุ่งตรงนี้) */
export function meadowStart(): { x: number; y: number } {
  return MEADOW_01.links!.find((l) => l.id === "town-gate")!.arrive;
}

/** จำนวนมอนที่ช่องหนึ่งควรมีอย่างน้อย (นับรวมจุดเดิม) เมื่อช่องนั้นเดินถึงได้ */
export function meadowCellWant(col: number, row: number): number {
  const R = MEADOW_CROWD_RULES;
  const s = meadowStart();
  const near = Math.hypot((col + 0.5) * R.cellW - s.x, (row + 0.5) * R.cellH - s.y) <= R.busyNearPx;
  return near ? R.busyPerCell : R.perCell;
}

/** จุด p อยู่ใต้ภาพของสูง (ต้นไม้ หน้าผา สิ่งก่อสร้าง) ของทุ่งใบอ่อน */
let meadowCanopy: ((p: Point) => boolean) | undefined;
export function meadowUnderCanopy(p: Point): boolean {
  meadowCanopy ??= canopyOf(MEADOW_01, MEADOW_CROWD_RULES);
  return meadowCanopy(p);
}

/**
 * ที่วางมอนเพิ่มได้ในทุ่งใบอ่อน (เครื่องมือคำนวณและการทดสอบใช้ตัวเดียวกัน): เดินถึงจากประตูหมู่บ้าน ไม่ชิดของกีดขวาง
 * ไม่อยู่ในแถบป่ารอบแมพ ไม่อยู่ใต้ต้นไม้ ห่างจุดเกิดผู้เล่น ประตู และจุดโผล่ของทุกประตู
 */
export function meadowOpenGround(world: CollisionWorld): (p: Point) => boolean {
  return openGround(MEADOW_01, world, MEADOW_CROWD_RULES, meadowStart());
}

/**
 * จุดที่ผู้เล่นเดินไปถึงได้จากจุดโผล่ประตูหมู่บ้าน (ตาราง 20 px ตัวกว้างเท่ามอน 22) · ใช้ตอนคำนวณและตรวจเท่านั้น
 * คืนฟังก์ชันถามว่าจุด x,y อยู่ในช่องตารางที่เดินถึงหรือไม่
 */
export function meadowReach(world: CollisionWorld, step = 20, r = 22): (x: number, y: number) => boolean {
  return reachFrom(world, meadowStart(), step, r);
}

/**
 * ชนิดและเลเวลตามตำแหน่งในทุ่ง (G6.76 · ใช้ต่อใน G6.92): เลเวลตามระยะและทิศแบบจุดเดิม · ใกล้จุดเดิมใช้ค่าเฉลี่ยถ่วงระยะของจุดเดิม
 * ไกลออกไปค่อย ๆ เป็นตามระยะจากประตูหมู่บ้าน · ชนิด = ชนิดของจุดเดิมที่ใกล้ที่สุดที่มีแถวเลเวลนั้น (คงถิ่นของชนิด)
 */
function meadowPicker() {
  const R = MEADOW_CROWD_RULES;
  const old: readonly MeadowSite[] = MAIN_QUEST_SITES;
  const profiles = MEADOW_LEVEL_PROFILES as Record<string, readonly { level: number }[]>;
  const keys = Object.keys(MEADOW_LEVEL_PROFILES);
  const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
  const start = meadowStart();
  const levelAt = (p: Point): number => {
    const byDistance = 1 + Math.max(0, dist(p, start) - R.levelFlatPx) / R.levelPerPx;
    let wsum = 0;
    let lsum = 0;
    let nearest = Infinity;
    for (const s of old) {
      const d = Math.max(1, dist(p, s));
      nearest = Math.min(nearest, d);
      const w = 1 / (d * d);
      wsum += w;
      lsum += w * s.level;
    }
    const t = Math.min(1, Math.max(0, (nearest - R.blendFromPx) / R.blendOverPx));
    return Math.min(12, Math.max(1, Math.round((1 - t) * (lsum / wsum) + t * byDistance)));
  };
  const keyAt = (p: Point, level: number): string => {
    let best = "";
    let bestD = Infinity;
    for (const key of keys) {
      if (!profiles[key]!.some((r) => r.level === level)) continue;
      for (const s of old) if (s.key === key && dist(p, s) < bestD) [best, bestD] = [key, dist(p, s)];
    }
    return best;
  };
  const levelsOf = (key: string): number[] => profiles[key]!.map((r) => r.level);
  return { levelAt, keyAt, levelsOf, start, dist };
}

/**
 * (G6.92 แชมป์ ทีม G 25 ธ.ค. 2026) เจ้าของ: มอนเกาะกลุ่มและมีมากขึ้น แต่เว้นเส้นทางเดิน · กติกาวางกลุ่มของทุ่งใบอ่อน (field-packs.ts)
 * ที่วางได้ = meadowOpenGround (แถบป่า ใต้พุ่มไม้ ประตู จุดเกิด) + ห่างขอบถนนในภาพ roadClear + ห่างจุดคุยของเควสหลักในทุ่ง questSafe
 * จำนวนตัวต่อกลุ่ม: ตัวเล็กเลเวลต่ำกลุ่มใหญ่ ตัวแรงกลุ่มเล็ก (sizes)
 */
export const MEADOW_PACK_RULES = {
  roadClear: 120,
  packGap: 480,
  memberMin: 95,
  memberMax: 130,
  packRadius: 200,
  room: 0.5,
  roomRadius: 120,
  grid: 20,
  wander: 40,
  limit: 170,
  /** ห่างจุดคุยของเควสหลักในทุ่ง (ป้ายเก่า ทางอ้อม) ให้ยืนอ่านได้โดยไม่อยู่กลางกลุ่ม */
  questSafe: 300,
  sizes: { "leaf-slime": 6, puffcap: 6, "sprout-bun": 6, "pebble-crab": 5, "acorn-beetle": 5, "rookie-goblin": 5 } as Readonly<Record<string, number>>,
  /** จำนวนมอนในช่วงเลเวลของเควสล่าหลักก่อน G6.92 (32 จุดเดิม + จุดเพิ่ม G6.76) · หลังวางกลุ่มต้องไม่น้อยกว่านี้และไม่น้อยกว่าจำนวนที่เควสสั่ง */
  questBandBefore: { puffcap: 5, "sprout-bun": 5, "pebble-crab": 15, "acorn-beetle": 3, "rookie-goblin": 5 } as Readonly<Record<string, number>>,
} as const satisfies PackRules & Record<string, unknown>;

/** เควสล่าของเควสหลักในทุ่งใบอ่อน: ชนิด ช่วงเลเวล และจำนวนขั้นต่ำในแมพ (ไม่น้อยกว่าก่อน G6.92 และไม่น้อยกว่าที่เควสสั่ง) */
export function meadowQuestNeeds(): { key: string; min: number; max: number; count: number }[] {
  const out = new Map<string, { key: string; min: number; max: number; count: number }>();
  type Kill = { kind: string; goalParameter?: string; target?: { mapId?: string; monsterDataKey?: string; minLevel?: number; maxLevel?: number; quantity?: number } };
  for (const quest of MAIN_QUEST_DATA as readonly { objectives: readonly Kill[] }[]) {
    for (const o of quest.objectives) {
      const t = o.kind === "kill" && typeof o.target === "object" ? o.target : undefined;
      if (!t || t.mapId !== MEADOW_01.id || !t.monsterDataKey || t.minLevel === undefined || t.maxLevel === undefined) continue;
      const k = `${t.monsterDataKey}|${t.minLevel}|${t.maxLevel}`;
      const goal = Math.max(t.quantity ?? 0, o.goalParameter ? (MAIN_QUEST_GOALS[o.goalParameter] ?? 0) : 0);
      const count = Math.max(goal, MEADOW_PACK_RULES.questBandBefore[t.monsterDataKey] ?? 0, out.get(k)?.count ?? 0);
      out.set(k, { key: t.monsterDataKey, min: t.minLevel, max: t.maxLevel, count });
    }
  }
  return [...out.values()];
}

/** จุดคุยของเควสหลักที่อยู่ในทุ่งใบอ่อน */
export const MEADOW_QUEST_TALK_POINTS: readonly Point[] = Object.values(MAIN_QUEST_POINTS).filter((q) => q.mapId === MEADOW_01.id).map((q) => ({ x: q.x, y: q.y }));

/** ระยะถึงขอบถนนในภาพของทุ่งใบอ่อน (ลบ = บนถนน) */
let meadowRoad: ((p: Point) => number) | undefined;
export function meadowRoadGap(p: Point): number {
  meadowRoad ??= roadGapOf(MEADOW_ROADS);
  return meadowRoad(p);
}

/** ที่วางกลุ่มได้ในทุ่งใบอ่อน (เครื่องมือคำนวณและการทดสอบใช้ตัวเดียวกัน) */
export function meadowPackOpen(world: CollisionWorld): (p: Point) => boolean {
  const open = meadowOpenGround(world);
  const P = MEADOW_PACK_RULES;
  return (p) => meadowRoadGap(p) >= P.roadClear && !MEADOW_QUEST_TALK_POINTS.some((q) => Math.hypot(p.x - q.x, p.y - q.y) < P.questSafe) && open(p);
}

/**
 * ข้อมูลเข้าตัววางกลุ่มของทุ่งใบอ่อน · tools/meadow-crowd-plan.mts และการทดสอบใช้ตัวนี้
 * จุดเดิม 32 จุดของเควสหลักอยู่ครบ (ชนิด เลเวล รหัสเดิม) ย้ายเข้ากลุ่มที่ใกล้ · ชนิดกลุ่มใหม่: ใกล้ประตูหมู่บ้านสลับสไลม์ใบไม้
 * (บทสอนล่าแรก) กับเห็ด Lv ไม่เกิน 3 (เควสหลักแรก) · ที่อื่นตามถิ่นของจุดเดิม · ตัวใหม่ในกลุ่มเลเวลเดียวกับกลุ่ม
 */
export function meadowPackInput(world: CollisionWorld): PackPlanInput {
  const R = MEADOW_CROWD_RULES;
  const P = MEADOW_PACK_RULES;
  const { levelAt, keyAt, start, dist } = meadowPicker();
  let nearCount = 0;
  const kind = (c: Point) => {
    const level = levelAt(c);
    if (level <= 1) return { key: "leaf-slime", level, size: P.sizes["leaf-slime"]! };
    if (dist(c, start) < R.slimeNearPx && level <= 4) {
      const k = nearCount++ % 2 === 0 ? { key: "leaf-slime", level } : { key: "puffcap", level: Math.max(2, Math.min(level, 3)) };
      return { ...k, size: P.sizes[k.key]! };
    }
    const key = keyAt(c, level);
    return { key, level, size: P.sizes[key]! };
  };
  // ตัวใหม่เลเวลเดียวกับกลุ่ม (เควสล่านับช่วงเลเวล: กลุ่มเห็ด Lv 2–3 ใกล้ประตูต้องไม่มี Lv 4 ปน)
  const memberLevel = (_key: string, packLevel: number): number => packLevel;
  return {
    world: { width: world.width, height: world.height },
    edge: R.edge,
    rules: P,
    open: meadowPackOpen(world),
    seeds: MAIN_QUEST_SITES,
    kind,
    levelAt: memberLevel,
    needs: meadowQuestNeeds(),
  };
}

// สร้างด้วย tools/meadow-crowd-plan.mts (2026-12-25 · แผนที่ MEADOW_01 v64 · ถนน MEADOW_ROADS · 32 จุดเควสหลักอยู่ในกลุ่ม)
export const MEADOW_PACKS: readonly Pack[] = [
  { id: "p1", key: "pebble-crab", level: 8, x: 6104, y: 676, members: [
    { id: "x1", key: "pebble-crab", level: 8, x: 6000, y: 680 },
    { id: "x2", key: "pebble-crab", level: 8, x: 6060, y: 600 },
    { id: "x3", key: "pebble-crab", level: 8, x: 6100, y: 700 },
    { id: "x4", key: "pebble-crab", level: 8, x: 6180, y: 640 },
    { id: "x5", key: "pebble-crab", level: 8, x: 6180, y: 760 },
  ] },
  { id: "p2", key: "rookie-goblin", level: 10, x: 920, y: 1384, members: [
    { id: "x6", key: "rookie-goblin", level: 10, x: 880, y: 1360 },
    { id: "x7", key: "rookie-goblin", level: 10, x: 880, y: 1260 },
    { id: "x8", key: "rookie-goblin", level: 10, x: 980, y: 1320 },
    { id: "x9", key: "rookie-goblin", level: 10, x: 940, y: 1440 },
    { id: "x10", key: "rookie-goblin", level: 10, x: 920, y: 1540 },
  ] },
  { id: "p3", key: "rookie-goblin", level: 11, x: 1548, y: 992, members: [
    { id: "x11", key: "rookie-goblin", level: 11, x: 1480, y: 1000 },
    { id: "x12", key: "rookie-goblin", level: 11, x: 1420, y: 920 },
    { id: "x13", key: "rookie-goblin", level: 11, x: 1580, y: 1000 },
    { id: "x14", key: "rookie-goblin", level: 11, x: 1600, y: 1100 },
    { id: "x15", key: "rookie-goblin", level: 11, x: 1660, y: 940 },
  ] },
  { id: "p4", key: "acorn-beetle", level: 10, x: 2890, y: 890, members: [
    { id: "x16", key: "acorn-beetle", level: 10, x: 2840, y: 880 },
    { id: "x17", key: "acorn-beetle", level: 10, x: 2900, y: 800 },
    { id: "x18", key: "acorn-beetle", level: 10, x: 2940, y: 900 },
    { id: "x19", key: "acorn-beetle", level: 10, x: 2880, y: 980 },
  ] },
  { id: "p5", key: "acorn-beetle", level: 8, x: 2985, y: 1415, members: [
    { id: "x20", key: "acorn-beetle", level: 8, x: 3000, y: 1400 },
    { id: "x21", key: "acorn-beetle", level: 8, x: 3000, y: 1300 },
    { id: "x22", key: "acorn-beetle", level: 8, x: 2920, y: 1460 },
    { id: "x23", key: "acorn-beetle", level: 8, x: 3020, y: 1500 },
  ] },
  { id: "p6", key: "acorn-beetle", level: 9, x: 3390, y: 1035, members: [
    { id: "x24", key: "acorn-beetle", level: 9, x: 3360, y: 960 },
    { id: "x25", key: "acorn-beetle", level: 9, x: 3460, y: 960 },
    { id: "x26", key: "acorn-beetle", level: 9, x: 3380, y: 1060 },
    { id: "x27", key: "acorn-beetle", level: 9, x: 3360, y: 1160 },
  ] },
  { id: "p7", key: "acorn-beetle", level: 9, x: 7080, y: 752, members: [
    { id: "x28", key: "acorn-beetle", level: 9, x: 7120, y: 720 },
    { id: "x29", key: "acorn-beetle", level: 9, x: 7020, y: 720 },
    { id: "x30", key: "acorn-beetle", level: 9, x: 7100, y: 820 },
    { id: "x31", key: "acorn-beetle", level: 9, x: 7140, y: 620 },
    { id: "x32", key: "acorn-beetle", level: 9, x: 7020, y: 880 },
  ] },
  { id: "p8", key: "rookie-goblin", level: 10, x: 1332, y: 1928, members: [
    { id: "x33", key: "rookie-goblin", level: 10, x: 1280, y: 1960 },
    { id: "x34", key: "rookie-goblin", level: 10, x: 1280, y: 1860 },
    { id: "x35", key: "rookie-goblin", level: 10, x: 1380, y: 1940 },
    { id: "m26", key: "rookie-goblin", level: 11, x: 1340, y: 2040 },
    { id: "x36", key: "rookie-goblin", level: 10, x: 1380, y: 1840 },
  ] },
  { id: "p9", key: "rookie-goblin", level: 10, x: 1336, y: 1508, members: [
    { id: "x37", key: "rookie-goblin", level: 10, x: 1360, y: 1480 },
    { id: "x38", key: "rookie-goblin", level: 10, x: 1280, y: 1420 },
    { id: "x39", key: "rookie-goblin", level: 10, x: 1260, y: 1520 },
    { id: "x40", key: "rookie-goblin", level: 10, x: 1340, y: 1580 },
    { id: "x41", key: "rookie-goblin", level: 10, x: 1440, y: 1540 },
  ] },
  { id: "p10", key: "acorn-beetle", level: 9, x: 2116, y: 1952, members: [
    { id: "m22", key: "acorn-beetle", level: 9, x: 2080, y: 1880 },
    { id: "x42", key: "acorn-beetle", level: 9, x: 2180, y: 1880 },
    { id: "x43", key: "acorn-beetle", level: 9, x: 2100, y: 1980 },
    { id: "x44", key: "acorn-beetle", level: 9, x: 2200, y: 1980 },
    { id: "m23", key: "acorn-beetle", level: 10, x: 2020, y: 2040 },
  ] },
  { id: "p11", key: "pebble-crab", level: 7, x: 3760, y: 1592, members: [
    { id: "m17", key: "pebble-crab", level: 6, x: 3800, y: 1680 },
    { id: "m18", key: "pebble-crab", level: 7, x: 3800, y: 1580 },
    { id: "x45", key: "pebble-crab", level: 7, x: 3700, y: 1660 },
    { id: "x46", key: "pebble-crab", level: 7, x: 3700, y: 1560 },
    { id: "m19", key: "pebble-crab", level: 8, x: 3800, y: 1480 },
  ] },
  { id: "p12", key: "pebble-crab", level: 6, x: 5090, y: 1640, members: [
    { id: "x47", key: "pebble-crab", level: 6, x: 5120, y: 1560 },
    { id: "m16", key: "pebble-crab", level: 5, x: 5040, y: 1620 },
    { id: "x48", key: "pebble-crab", level: 6, x: 5140, y: 1660 },
    { id: "m4", key: "pebble-crab", level: 4, x: 5060, y: 1720 },
  ] },
  { id: "p13", key: "pebble-crab", level: 6, x: 5780, y: 1596, members: [
    { id: "x49", key: "pebble-crab", level: 6, x: 5800, y: 1600 },
    { id: "x50", key: "pebble-crab", level: 6, x: 5740, y: 1520 },
    { id: "x51", key: "pebble-crab", level: 6, x: 5700, y: 1620 },
    { id: "x52", key: "pebble-crab", level: 6, x: 5780, y: 1700 },
    { id: "x53", key: "pebble-crab", level: 6, x: 5880, y: 1540 },
  ] },
  { id: "p14", key: "pebble-crab", level: 6, x: 6604, y: 1612, members: [
    { id: "x54", key: "pebble-crab", level: 6, x: 6560, y: 1640 },
    { id: "x55", key: "pebble-crab", level: 6, x: 6560, y: 1540 },
    { id: "x56", key: "pebble-crab", level: 6, x: 6660, y: 1620 },
    { id: "x57", key: "pebble-crab", level: 6, x: 6660, y: 1520 },
    { id: "x58", key: "pebble-crab", level: 6, x: 6580, y: 1740 },
  ] },
  { id: "p15", key: "rookie-goblin", level: 11, x: 512, y: 2768, members: [
    { id: "x59", key: "rookie-goblin", level: 11, x: 440, y: 2720 },
    { id: "m27", key: "rookie-goblin", level: 12, x: 520, y: 2660 },
    { id: "x60", key: "rookie-goblin", level: 11, x: 540, y: 2760 },
    { id: "x61", key: "rookie-goblin", level: 11, x: 480, y: 2840 },
    { id: "x62", key: "rookie-goblin", level: 11, x: 580, y: 2860 },
  ] },
  { id: "p16", key: "acorn-beetle", level: 8, x: 2152, y: 2304, members: [
    { id: "m21", key: "acorn-beetle", level: 8, x: 2240, y: 2360 },
    { id: "x63", key: "acorn-beetle", level: 8, x: 2180, y: 2280 },
    { id: "x64", key: "acorn-beetle", level: 8, x: 2140, y: 2380 },
    { id: "x65", key: "acorn-beetle", level: 8, x: 2080, y: 2300 },
    { id: "x66", key: "acorn-beetle", level: 8, x: 2120, y: 2200 },
  ] },
  { id: "p17", key: "puffcap", level: 4, x: 5823, y: 2470, members: [
    { id: "x67", key: "puffcap", level: 4, x: 5840, y: 2400 },
    { id: "x68", key: "puffcap", level: 4, x: 5740, y: 2400 },
    { id: "x69", key: "puffcap", level: 4, x: 5820, y: 2500 },
    { id: "x70", key: "puffcap", level: 4, x: 5920, y: 2460 },
    { id: "m12", key: "puffcap", level: 5, x: 5720, y: 2500 },
    { id: "x71", key: "puffcap", level: 4, x: 5900, y: 2560 },
  ] },
  { id: "p18", key: "rookie-goblin", level: 10, x: 880, y: 2896, members: [
    { id: "x72", key: "rookie-goblin", level: 10, x: 880, y: 2920 },
    { id: "x73", key: "rookie-goblin", level: 10, x: 940, y: 2840 },
    { id: "x74", key: "rookie-goblin", level: 10, x: 980, y: 2940 },
    { id: "x75", key: "rookie-goblin", level: 10, x: 820, y: 2840 },
    { id: "x76", key: "rookie-goblin", level: 10, x: 780, y: 2940 },
  ] },
  { id: "p19", key: "rookie-goblin", level: 9, x: 1556, y: 2932, members: [
    { id: "x77", key: "rookie-goblin", level: 9, x: 1480, y: 2920 },
    { id: "m25", key: "rookie-goblin", level: 10, x: 1560, y: 2860 },
    { id: "x78", key: "rookie-goblin", level: 9, x: 1580, y: 2960 },
    { id: "x79", key: "rookie-goblin", level: 9, x: 1500, y: 3020 },
    { id: "x80", key: "rookie-goblin", level: 9, x: 1660, y: 2900 },
  ] },
  { id: "p20", key: "rookie-goblin", level: 9, x: 1948, y: 3128, members: [
    { id: "x81", key: "rookie-goblin", level: 9, x: 2000, y: 3160 },
    { id: "m6", key: "rookie-goblin", level: 8, x: 2000, y: 3060 },
    { id: "x82", key: "rookie-goblin", level: 9, x: 1900, y: 3140 },
    { id: "x83", key: "rookie-goblin", level: 9, x: 1940, y: 3240 },
    { id: "m24", key: "rookie-goblin", level: 9, x: 1900, y: 3040 },
  ] },
  { id: "p21", key: "acorn-beetle", level: 7, x: 2628, y: 2972, members: [
    { id: "x84", key: "acorn-beetle", level: 7, x: 2600, y: 3040 },
    { id: "m32", key: "acorn-beetle", level: 7, x: 2660, y: 2960 },
    { id: "x85", key: "acorn-beetle", level: 7, x: 2540, y: 3120 },
    { id: "m20", key: "acorn-beetle", level: 7, x: 2620, y: 2860 },
    { id: "m5", key: "acorn-beetle", level: 6, x: 2720, y: 2880 },
  ] },
  { id: "p22", key: "sprout-bun", level: 6, x: 3380, y: 3143, members: [
    { id: "x86", key: "sprout-bun", level: 6, x: 3400, y: 3120 },
    { id: "x87", key: "sprout-bun", level: 6, x: 3300, y: 3120 },
    { id: "m14", key: "sprout-bun", level: 5, x: 3380, y: 3220 },
    { id: "x88", key: "sprout-bun", level: 6, x: 3280, y: 3220 },
    { id: "m13", key: "sprout-bun", level: 4, x: 3500, y: 3160 },
    { id: "m15", key: "sprout-bun", level: 6, x: 3420, y: 3020 },
  ] },
  { id: "p23", key: "puffcap", level: 3, x: 4704, y: 2952, members: [
    { id: "x89", key: "puffcap", level: 3, x: 4680, y: 2920 },
    { id: "x90", key: "puffcap", level: 3, x: 4580, y: 2920 },
    { id: "x91", key: "puffcap", level: 3, x: 4660, y: 3020 },
    { id: "x92", key: "puffcap", level: 3, x: 4760, y: 2980 },
    { id: "m11", key: "puffcap", level: 4, x: 4840, y: 2920 },
  ] },
  { id: "p24", key: "puffcap", level: 3, x: 5087, y: 2913, members: [
    { id: "m2", key: "puffcap", level: 2, x: 5160, y: 2920 },
    { id: "m31", key: "puffcap", level: 3, x: 5120, y: 2820 },
    { id: "x93", key: "puffcap", level: 3, x: 5060, y: 2900 },
    { id: "m10", key: "puffcap", level: 3, x: 5100, y: 3000 },
    { id: "x94", key: "puffcap", level: 3, x: 5040, y: 2760 },
    { id: "m3", key: "sprout-bun", level: 3, x: 5040, y: 3080 },
  ] },
  { id: "p25", key: "leaf-slime", level: 3, x: 5660, y: 3140, members: [
    { id: "m8", key: "leaf-slime", level: 3, x: 5640, y: 3200 },
    { id: "m9", key: "leaf-slime", level: 4, x: 5640, y: 3100 },
    { id: "m7", key: "leaf-slime", level: 2, x: 5540, y: 3180 },
    { id: "m30", key: "leaf-slime", level: 2, x: 5740, y: 3160 },
    { id: "x95", key: "leaf-slime", level: 3, x: 5740, y: 3060 },
  ] },
  { id: "p26", key: "leaf-slime", level: 4, x: 6633, y: 2920, members: [
    { id: "x96", key: "leaf-slime", level: 4, x: 6680, y: 2880 },
    { id: "x97", key: "leaf-slime", level: 4, x: 6620, y: 2800 },
    { id: "x98", key: "leaf-slime", level: 4, x: 6580, y: 2900 },
    { id: "x99", key: "leaf-slime", level: 4, x: 6640, y: 2980 },
    { id: "x100", key: "leaf-slime", level: 4, x: 6740, y: 2960 },
    { id: "x101", key: "leaf-slime", level: 4, x: 6540, y: 3000 },
  ] },
  { id: "p27", key: "rookie-goblin", level: 11, x: 884, y: 3824, members: [
    { id: "x102", key: "rookie-goblin", level: 11, x: 880, y: 3840 },
    { id: "x103", key: "rookie-goblin", level: 11, x: 820, y: 3760 },
    { id: "x104", key: "rookie-goblin", level: 11, x: 780, y: 3860 },
    { id: "x105", key: "rookie-goblin", level: 11, x: 960, y: 3780 },
    { id: "x106", key: "rookie-goblin", level: 11, x: 980, y: 3880 },
  ] },
  { id: "p28", key: "rookie-goblin", level: 8, x: 1970, y: 3780, members: [
    { id: "x107", key: "rookie-goblin", level: 8, x: 1920, y: 3760 },
    { id: "x108", key: "rookie-goblin", level: 8, x: 2000, y: 3700 },
    { id: "x109", key: "rookie-goblin", level: 8, x: 2020, y: 3800 },
    { id: "x110", key: "rookie-goblin", level: 8, x: 1940, y: 3860 },
  ] },
  { id: "p29", key: "acorn-beetle", level: 7, x: 2440, y: 3800, members: [
    { id: "x111", key: "acorn-beetle", level: 7, x: 2440, y: 3800 },
    { id: "x112", key: "acorn-beetle", level: 7, x: 2500, y: 3720 },
    { id: "x113", key: "acorn-beetle", level: 7, x: 2540, y: 3820 },
    { id: "x114", key: "acorn-beetle", level: 7, x: 2380, y: 3880 },
    { id: "x115", key: "acorn-beetle", level: 7, x: 2340, y: 3780 },
  ] },
  { id: "p30", key: "sprout-bun", level: 5, x: 2910, y: 3780, members: [
    { id: "x116", key: "sprout-bun", level: 5, x: 2960, y: 3840 },
    { id: "x117", key: "sprout-bun", level: 5, x: 2960, y: 3740 },
    { id: "x118", key: "sprout-bun", level: 5, x: 2860, y: 3820 },
    { id: "x119", key: "sprout-bun", level: 5, x: 2860, y: 3720 },
  ] },
  { id: "p31", key: "leaf-slime", level: 2, x: 6333, y: 3793, members: [
    { id: "x120", key: "leaf-slime", level: 2, x: 6360, y: 3760 },
    { id: "m28", key: "leaf-slime", level: 1, x: 6280, y: 3700 },
    { id: "m29", key: "leaf-slime", level: 1, x: 6300, y: 3840 },
    { id: "x121", key: "leaf-slime", level: 2, x: 6400, y: 3860 },
    { id: "x122", key: "leaf-slime", level: 2, x: 6460, y: 3780 },
    { id: "m1", key: "leaf-slime", level: 1, x: 6200, y: 3820 },
  ] },
  { id: "p32", key: "leaf-slime", level: 4, x: 7167, y: 3840, members: [
    { id: "x123", key: "leaf-slime", level: 4, x: 7200, y: 3880 },
    { id: "x124", key: "leaf-slime", level: 4, x: 7200, y: 3780 },
    { id: "x125", key: "leaf-slime", level: 4, x: 7100, y: 3860 },
  ] },
];
// กลุ่ม 32 · มอน 157 (จุดเดิม 32 + ใหม่ 125) · ขนาดกลุ่ม 3 ตัว×1 4 ตัว×6 5 ตัว×20 6 ตัว×5 · เพดาน 170
// ศูนย์กลางถึงกลุ่มที่ใกล้สุด p10 385 p50 521 p90 835 สูงสุด 979 · ในกลุ่มถึงตัวที่ใกล้สุด ต่ำสุด 100 p50 100 สูงสุด 108
// ห่างขอบถนนต่ำสุด 121 · ใกล้ประตูหมู่บ้านที่สุด 624
// ตามชนิด: acorn-beetle Lv10×5, acorn-beetle Lv6×1, acorn-beetle Lv7×9, acorn-beetle Lv8×9, acorn-beetle Lv9×13, leaf-slime Lv1×3, leaf-slime Lv2×5, leaf-slime Lv3×2, leaf-slime Lv4×10, pebble-crab Lv4×1, pebble-crab Lv5×1, pebble-crab Lv6×13, pebble-crab Lv7×3, pebble-crab Lv8×6, puffcap Lv2×1, puffcap Lv3×8, puffcap Lv4×6, puffcap Lv5×1, rookie-goblin Lv10×20, rookie-goblin Lv11×15, rookie-goblin Lv12×1, rookie-goblin Lv8×5, rookie-goblin Lv9×8, sprout-bun Lv3×1, sprout-bun Lv4×1, sprout-bun Lv5×5, sprout-bun Lv6×4

const TYPE_OF: Readonly<Record<string, string>> = {
  "leaf-slime": "slime.leaf", puffcap: "puffcap.sleepy", "sprout-bun": "bun.sprout",
  "pebble-crab": "crab.pebble", "acorn-beetle": "beetle.acorn", "rookie-goblin": "goblin.rookie",
};

/**
 * ชนิดมอนของจุดหนึ่ง: แบบเดียวกับ meadowVariants() ของ Codex (HP โล่ EXP ดาเมจท่าหลักจากแถวเลเวล) · respawnMs ส่งมาได้
 * meadow-crowd.test.ts ตรวจว่า 32 จุดเดิมได้ค่าเท่ากับ meadowVariants() ทุกช่องนอกจาก respawnMs
 */
export function meadowSiteDef(site: MeadowSite, respawnMs?: number): MonsterTypeDef {
  const base = MONSTER_TYPES[TYPE_OF[site.key]!];
  if (!base) throw new Error(`ไม่มีชนิดมอน ${site.key}`);
  const row = (MEADOW_LEVEL_PROFILES as Record<string, readonly { level: number; maxHp: number; maxShield: number; basicDamage: number; exp: number }[]>)[site.key]!
    .find((r) => r.level === site.level);
  if (!row) throw new Error(`${site.key} ไม่มีแถว Lv ${site.level}`);
  const mainMove = base.attackCycle[0]!.move.moveId;
  return {
    ...base, level: row.level, maxHp: row.maxHp, exp: row.exp,
    shield: base.shield ? { ...base.shield, max: row.maxShield } : undefined,
    attackCycle: base.attackCycle.map((a) => ({ ...a, move: a.move.moveId === mainMove ? { ...a.move, beats: a.move.beats.map((b) => ({ ...b, damage: row.basicDamage })) } : a.move })),
    ...(respawnMs !== undefined ? { respawnMs } : {}),
  };
}

/** ทุกตัวของทุกกลุ่ม (จุดเดิม m… ที่ย้ายเข้ากลุ่ม + ตัวใหม่ x…) */
export const MEADOW_PACK_SITES: readonly MeadowSite[] = packMembers(MEADOW_PACKS);
/** ตัวใหม่ (ไม่ใช่ 32 จุดเดิมของเควสหลัก) · เครื่องมือประเมินรายได้ใช้ */
export const MEADOW_CROWD_SITES: readonly MeadowSite[] = MEADOW_PACK_SITES.filter((s) => !MAIN_QUEST_SITES.some((m) => m.id === s.id));

/**
 * ชุดมอนทุ่งใบอ่อนเมื่อเปิดเควสหลัก: กลุ่มตาม MEADOW_PACKS (32 จุดเดิม band-m… อยู่ในกลุ่ม + ตัวใหม่ band-x…) · เกิดใหม่ MEADOW_CROWD_RESPAWN_MS
 * (G6.92) เดินเล่นไม่เกิน MEADOW_PACK_RULES.wander จากบ้าน ไม่ให้กลุ่มแตก (สไลม์ใบไม้เดิมเดินเล่น 160)
 */
export function meadowCrowdPlans(): { id: string; def: MonsterTypeDef; home: { x: number; y: number } }[] {
  return MEADOW_PACK_SITES.map((site) => {
    const def = meadowSiteDef(site, MEADOW_CROWD_RESPAWN_MS);
    return { id: `band-${site.id}`, def: { ...def, wanderRadius: Math.min(def.wanderRadius, MEADOW_PACK_RULES.wander) }, home: { x: site.x, y: site.y } };
  });
}

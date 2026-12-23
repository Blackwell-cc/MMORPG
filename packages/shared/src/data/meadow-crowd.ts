// (G6.76 แชมป์ ทีม H 23 ธ.ค. 2026) เจ้าของขอมอนทุกส่วนของทุ่งใบอ่อน จำนวนพอเหมาะ เกิดใหม่ในไม่กี่วินาที
// 32 จุดของเควสหลัก (MAIN_QUEST_SITES = data/Monster/meadow-levels/sites.json ของ Codex) คงเดิม · จุดเพิ่มอยู่ในรายการนี้แยกต่างหาก
// จุดเพิ่มคำนวณด้วย tools/meadow-crowd-plan.mts จากแผนที่จริง แล้ววางเป็นค่าตายตัว (ไม่สุ่ม) · เลเวลและชนิดใช้แถวที่มีอยู่ของ
// MEADOW_LEVEL_PROFILES เท่านั้น (HP ดาเมจ EXP ของรางวัลเท่าเดิม) · เกิดใหม่ 4 วินาทีเฉพาะชุดนี้ของทุ่งใบอ่อน แมพอื่นเท่าเดิม
import type { CollisionWorld } from "../rules/collision.ts";
import type { Point } from "../rules/geometry.ts";
import { canopyOf, crowdCell, openGround, reachFrom, type CrowdPlanInput, type CrowdRules, type CrowdSite } from "./field-crowd.ts";
import { MAIN_QUEST_SITES } from "./main-quests.ts";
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

// สร้างด้วย tools/meadow-crowd-plan.mts (23 ธ.ค. 2026 · แผนที่ MEADOW_01 v64 · 32 จุดเควสหลัก)
export const MEADOW_CROWD_SITES: readonly MeadowSite[] = [
  { id: "x1", key: "rookie-goblin", level: 12, x: 1680, y: 520 },
  { id: "x2", key: "rookie-goblin", level: 12, x: 1360, y: 680 },
  { id: "x3", key: "rookie-goblin", level: 11, x: 2600, y: 520 },
  { id: "x4", key: "rookie-goblin", level: 11, x: 2280, y: 600 },
  { id: "x5", key: "acorn-beetle", level: 10, x: 2880, y: 680 },
  { id: "x6", key: "acorn-beetle", level: 9, x: 3400, y: 680 },
  { id: "x7", key: "acorn-beetle", level: 9, x: 3880, y: 520 },
  { id: "x8", key: "pebble-crab", level: 7, x: 4040, y: 680 },
  { id: "x9", key: "pebble-crab", level: 8, x: 5400, y: 520 },
  { id: "x10", key: "pebble-crab", level: 7, x: 5080, y: 640 },
  { id: "x11", key: "pebble-crab", level: 8, x: 5760, y: 520 },
  { id: "x12", key: "pebble-crab", level: 8, x: 6200, y: 680 },
  { id: "x13", key: "rookie-goblin", level: 12, x: 400, y: 960 },
  { id: "x14", key: "rookie-goblin", level: 10, x: 880, y: 1240 },
  { id: "x15", key: "rookie-goblin", level: 11, x: 1680, y: 1000 },
  { id: "x16", key: "rookie-goblin", level: 10, x: 1480, y: 1400 },
  { id: "x17", key: "acorn-beetle", level: 8, x: 2680, y: 1200 },
  { id: "x18", key: "acorn-beetle", level: 9, x: 2080, y: 1240 },
  { id: "x19", key: "pebble-crab", level: 8, x: 3200, y: 1160 },
  { id: "x20", key: "pebble-crab", level: 7, x: 3480, y: 1400 },
  { id: "x21", key: "pebble-crab", level: 7, x: 3880, y: 960 },
  { id: "x22", key: "pebble-crab", level: 7, x: 3840, y: 1280 },
  { id: "x23", key: "pebble-crab", level: 7, x: 5360, y: 960 },
  { id: "x24", key: "pebble-crab", level: 6, x: 5200, y: 1360 },
  { id: "x25", key: "pebble-crab", level: 7, x: 5760, y: 1000 },
  { id: "x26", key: "pebble-crab", level: 6, x: 6000, y: 1400 },
  { id: "x27", key: "pebble-crab", level: 8, x: 7000, y: 720 },
  { id: "x28", key: "pebble-crab", level: 7, x: 6880, y: 1200 },
  { id: "x29", key: "rookie-goblin", level: 10, x: 400, y: 1480 },
  { id: "x30", key: "acorn-beetle", level: 9, x: 1840, y: 1600 },
  { id: "x31", key: "acorn-beetle", level: 10, x: 1440, y: 1920 },
  { id: "x32", key: "acorn-beetle", level: 8, x: 2640, y: 1680 },
  { id: "x33", key: "acorn-beetle", level: 7, x: 3240, y: 1680 },
  { id: "x34", key: "acorn-beetle", level: 6, x: 3400, y: 2120 },
  { id: "x35", key: "pebble-crab", level: 5, x: 5560, y: 1680 },
  { id: "x36", key: "pebble-crab", level: 5, x: 5040, y: 1760 },
  { id: "x37", key: "pebble-crab", level: 6, x: 6560, y: 1600 },
  { id: "x38", key: "puffcap", level: 5, x: 6160, y: 1960 },
  { id: "x39", key: "pebble-crab", level: 7, x: 7240, y: 1480 },
  { id: "x40", key: "puffcap", level: 5, x: 6760, y: 2080 },
  { id: "x41", key: "rookie-goblin", level: 11, x: 400, y: 2800 },
  { id: "x42", key: "rookie-goblin", level: 9, x: 920, y: 2840 },
  { id: "x43", key: "pebble-crab", level: 6, x: 3840, y: 2640 },
  { id: "x44", key: "puffcap", level: 4, x: 5080, y: 2160 },
  { id: "x45", key: "puffcap", level: 4, x: 5600, y: 2160 },
  { id: "x46", key: "puffcap", level: 4, x: 6360, y: 2400 },
  { id: "x47", key: "leaf-slime", level: 3, x: 5800, y: 2600 },
  { id: "x48", key: "leaf-slime", level: 4, x: 6560, y: 2760 },
  { id: "x49", key: "puffcap", level: 5, x: 6880, y: 2560 },
  { id: "x50", key: "puffcap", level: 5, x: 7280, y: 2840 },
  { id: "x51", key: "rookie-goblin", level: 11, x: 600, y: 3320 },
  { id: "x52", key: "rookie-goblin", level: 10, x: 920, y: 3400 },
  { id: "x53", key: "rookie-goblin", level: 9, x: 1320, y: 3120 },
  { id: "x54", key: "rookie-goblin", level: 8, x: 1920, y: 3320 },
  { id: "x55", key: "rookie-goblin", level: 8, x: 2320, y: 3360 },
  { id: "x56", key: "acorn-beetle", level: 7, x: 2880, y: 3120 },
  { id: "x57", key: "puffcap", level: 3, x: 6200, y: 2880 },
  { id: "x58", key: "leaf-slime", level: 4, x: 6800, y: 3080 },
  { id: "x59", key: "leaf-slime", level: 4, x: 6960, y: 3360 },
  { id: "x60", key: "puffcap", level: 5, x: 7280, y: 3360 },
  { id: "x61", key: "rookie-goblin", level: 11, x: 920, y: 3800 },
  { id: "x62", key: "rookie-goblin", level: 12, x: 400, y: 3880 },
  { id: "x63", key: "rookie-goblin", level: 9, x: 1400, y: 3600 },
  { id: "x64", key: "rookie-goblin", level: 9, x: 1600, y: 3880 },
  { id: "x65", key: "rookie-goblin", level: 8, x: 1920, y: 3680 },
  { id: "x66", key: "acorn-beetle", level: 7, x: 2560, y: 3880 },
  { id: "x67", key: "sprout-bun", level: 6, x: 2920, y: 3600 },
  { id: "x68", key: "sprout-bun", level: 5, x: 3280, y: 3880 },
  { id: "x69", key: "sprout-bun", level: 5, x: 3840, y: 3600 },
  { id: "x70", key: "sprout-bun", level: 5, x: 4040, y: 3600 },
  { id: "x71", key: "leaf-slime", level: 2, x: 6240, y: 3600 },
  { id: "x72", key: "puffcap", level: 2, x: 6320, y: 3880 },
  { id: "x73", key: "leaf-slime", level: 3, x: 6720, y: 3600 },
  { id: "x74", key: "leaf-slime", level: 4, x: 6920, y: 3880 },
  { id: "x75", key: "puffcap", level: 5, x: 7280, y: 3880 },
];
// ต่อช่อง (เดิม+เพิ่ม · ~ = เดินไม่ถึง) รวม 32+75 = 107
// row 0:  ~0+0   0+2   0+2   0+2   0+2   0+2   0+2  ~0+0
// row 1:   0+2   0+2   0+2   0+2   0+2   0+2   0+2   0+2
// row 2:   1+1   0+2   1+1   0+2   2+0   0+2   0+2   0+2
// row 3:   0+2   3+0   2+0   3+0   2+1   1+2   0+3   0+2
// row 4:   0+2   1+1   0+2   1+1   4+0   6+0   2+1   0+3
// row 5:   0+2   0+2   0+2   0+2   1+2  ~1+0   1+2   0+3
// เพิ่มตามชนิด: acorn-beetle Lv10×2, acorn-beetle Lv6×1, acorn-beetle Lv7×3, acorn-beetle Lv8×2, acorn-beetle Lv9×4, leaf-slime Lv2×1, leaf-slime Lv3×2, leaf-slime Lv4×4, pebble-crab Lv5×2, pebble-crab Lv6×4, pebble-crab Lv7×9, pebble-crab Lv8×5, puffcap Lv2×1, puffcap Lv3×1, puffcap Lv4×3, puffcap Lv5×6, rookie-goblin Lv10×4, rookie-goblin Lv11×6, rookie-goblin Lv12×4, rookie-goblin Lv8×3, rookie-goblin Lv9×4, sprout-bun Lv5×3, sprout-bun Lv6×1

/**
 * (G6.78) ข้อมูลเข้าตัววางทุกแมพ (planCrowd ใน field-crowd.ts) ของทุ่งใบอ่อน · tools/meadow-crowd-plan.mts และการทดสอบใช้ตัวนี้
 * เลเวลตามระยะและทิศแบบจุดเดิม: ใกล้จุดเดิมใช้ค่าเฉลี่ยถ่วงระยะของจุดเดิม · ไกลออกไปตามระยะจากจุดโผล่ประตูหมู่บ้าน
 * ชนิด: ใกล้ประตูหมู่บ้านสลับสไลม์ใบไม้ (บทสอนล่าแรก) กับเห็ด Lv ไม่เกิน 3 (เควสหลักแรก) · ที่อื่นใช้ชนิดที่มีจุดเดิมใกล้สุดและมีแถวเลเวลนั้น
 * pick นับสลับสไลม์กับเห็ดตามลำดับที่วาง: สร้างใหม่ทุกครั้งที่วาง
 */
export function meadowCrowdInput(world: CollisionWorld): CrowdPlanInput {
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
  let nearCount = 0;
  const pick = (p: Point): { key: string; level: number } => {
    const level = levelAt(p);
    if (level <= 1) return { key: "leaf-slime", level };
    if (dist(p, start) < R.slimeNearPx && level <= 4) {
      return nearCount++ % 2 === 0 ? { key: "leaf-slime", level } : { key: "puffcap", level: Math.min(level, 3) };
    }
    return { key: keyAt(p, level), level };
  };
  return { world, rules: R, open: meadowOpenGround(world), old, want: (c, r) => meadowCellWant(c, r), pick };
}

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

/** ชุดมอนทุ่งใบอ่อนเมื่อเปิดเควสหลัก: 32 จุดเดิม (band-m1…) + จุดเพิ่ม (band-x1…) · เกิดใหม่ MEADOW_CROWD_RESPAWN_MS */
export function meadowCrowdPlans(): { id: string; def: MonsterTypeDef; home: { x: number; y: number } }[] {
  return [...MAIN_QUEST_SITES, ...MEADOW_CROWD_SITES].map((site) => ({
    id: `band-${site.id}`,
    def: meadowSiteDef(site, MEADOW_CROWD_RESPAWN_MS),
    home: { x: site.x, y: site.y },
  }));
}

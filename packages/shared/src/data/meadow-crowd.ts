// (G6.76 แชมป์ ทีม H 23 ธ.ค. 2026) เจ้าของขอมอนทุกส่วนของทุ่งใบอ่อน จำนวนพอเหมาะ เกิดใหม่ในไม่กี่วินาที
// 32 จุดของเควสหลัก (MAIN_QUEST_SITES = data/Monster/meadow-levels/sites.json ของ Codex) คงเดิม · จุดเพิ่มอยู่ในรายการนี้แยกต่างหาก
// จุดเพิ่มคำนวณด้วย tools/meadow-crowd-plan.mts จากแผนที่จริง แล้ววางเป็นค่าตายตัว (ไม่สุ่ม) · เลเวลและชนิดใช้แถวที่มีอยู่ของ
// MEADOW_LEVEL_PROFILES เท่านั้น (HP ดาเมจ EXP ของรางวัลเท่าเดิม) · เกิดใหม่ 4 วินาทีเฉพาะชุดนี้ของทุ่งใบอ่อน แมพอื่นเท่าเดิม
import type { CollisionWorld } from "../rules/collision.ts";
import type { Point } from "../rules/geometry.ts";
import { canopyOf, crowdCell, openGround, reachFrom, type CrowdRules, type CrowdSite } from "./field-crowd.ts";
import { FILL_CELL, packMembers, planPacks, roadGapOf, type LoosePlanInput, type LooseRules, type Pack, type PackPlanInput, type PackRules } from "./field-packs.ts";
import { MEADOW_PACKS } from "./meadow-packs.ts";
import { FIELD_LOOSE } from "./field-loose-data.ts";
import { MAIN_QUEST_DATA, MAIN_QUEST_GOALS, MAIN_QUEST_POINTS, MAIN_QUEST_SITES } from "./main-quests.ts";
import { MEADOW_ROADS } from "./meadow-roads.ts";
import { MEADOW_01 } from "./maps.ts";
import { MEADOW_LEVEL_PROFILES } from "./meadow-levels.ts";
import { MONSTER_TYPES, type MonsterTypeDef } from "./slime.ts";

/** (G6.78) รูปแบบเดียวกับ CrowdSite ของตัววางทุกแมพ (field-crowd.ts) */
export type MeadowSite = CrowdSite;

/** เกิดใหม่ของมอนทุ่งใบอ่อนชุดเควสหลัก (เดิม 8 วินาทีทุกชนิด) */
// (G6.106 เจ้าของสั่ง 26 ธ.ค. จากผู้เล่นเบต้า) 4 → 7 วินาที และทั้งฝูงรอกลับมาพร้อมกัน (server rooms/pack-return.ts)
// (G6.156 เจ้าของสั่ง 31 ธ.ค. จากผู้เล่น) 7 → 20 วินาที (เหตุผลและผลวัด: FARM_CROWD_RESPAWN_MS)
export const MEADOW_CROWD_RESPAWN_MS = 20_000;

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
 * (G6.111 แชมป์ ทีม G 27 ธ.ค. 2026) เจ้าของ: "ตอนนี้มีปัญหากลุ่มอย่างเดียวมากเกินไป" · กลุ่มเล็กลงจาก 5–6 เป็น 3–5 ตัว (ส่วนใหญ่ 4)
 * ตัวในกลุ่มไม่เกินราว 45% ของทุ่ง (limit) ที่เหลือเป็นตัวเดี่ยวและคู่ · จำนวนรวมทั้งทุ่งเท่าเดิม 284 (MEADOW_LOOSE_RULES.limit)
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
  limit: 128,
  /** ห่างจุดคุยของเควสหลักในทุ่ง (ป้ายเก่า ทางอ้อม) ให้ยืนอ่านได้โดยไม่อยู่กลางกลุ่ม */
  questSafe: 300,
  sizes: { "leaf-slime": 5, puffcap: 4, "sprout-bun": 4, "pebble-crab": 4, "acorn-beetle": 4, "rookie-goblin": 3 } as Readonly<Record<string, number>>,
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

/**
 * (G6.97 แชมป์ ทีม H 25 ธ.ค. 2026) ฝูงแรกจากประตูหมู่บ้าน (p25 สไลม์ Lv 2–4 มีจุดเควส m7 m8 m9 m30) สูงกว่าผู้เล่นใหม่ที่มาถึงตอน Lv 1
 * สลับที่กับสไลม์ Lv 1–2 (p31 มีจุดเควส m1 m28 m29): สองกลุ่มแลกจุดยืนกัน (จุดที่ตัววางเลือกแล้ว ผ่านกติกาที่วาง ถนน และระยะห่างทุกข้อ)
 * รหัส ชนิด เลเวลทุกตัวเดิม · ที่ใกล้ประตูมีที่ยืนแค่ 5 จุด (วง 300 px ไม่มีที่ว่างเพิ่ม) p31 มี 6 ตัว: stay ยืนที่เดิมแล้วอยู่กลุ่ม a แทน
 * (ตัวที่อยู่ต่อต้องเป็นจุดเดิม m… ที่เลเวลห่างกลุ่มไม่เกิน 2 · ตัวใหม่ x… ต้องเลเวลเท่ากลุ่ม)
 */
export interface PackSwap {
  a: string;
  b: string;
  /** ตัวของกลุ่ม b ที่ยืนที่เดิมและย้ายไปอยู่กลุ่ม a (ให้จำนวนตัวเท่าจุดยืน) */
  stay?: readonly string[];
}
// (G6.111) กลุ่มเล็กลง: สองกลุ่มมี 5 ตัวเท่ากัน ไม่ต้องมีตัวที่ยืนที่เดิม (เดิม p31 มี 6 ตัว m1 ยืนที่เดิม)
export const MEADOW_PACK_SWAPS: readonly PackSwap[] = [{ a: "p25", b: "p31" }];

/**
 * (G6.97) แลกจุดยืนของกลุ่มตาม swaps · ลำดับกลุ่ม รหัสกลุ่ม ชนิดและเลเวลกลุ่มเดิม · กลางกลุ่มคิดใหม่แบบตัววาง (ค่าเฉลี่ยปัดเศษ)
 * ใส่ near = ตัวเลเวลต่ำยืนจุดที่ใกล้ near ก่อน (เลเวลเท่ากันตามลำดับเดิม) · ไม่ใส่ = ตามลำดับในรายการ
 */
export function swapPackPlaces(packs: readonly Pack[], swaps: readonly PackSwap[], near?: Point): Pack[] {
  const fill = <T extends { level: number }>(who: readonly T[], spots: readonly Point[]) => {
    const order = near ? [...spots].sort((p, q) => Math.hypot(p.x - near.x, p.y - near.y) - Math.hypot(q.x - near.x, q.y - near.y)) : spots;
    const ranked = near ? who.map((m, i) => ({ m, i })).sort((p, q) => p.m.level - q.m.level || p.i - q.i).map((r) => r.m) : who;
    const at = new Map(ranked.map((m, i) => [m, order[i]!]));
    return who.map((m) => ({ ...m, x: at.get(m)!.x, y: at.get(m)!.y }));
  };
  const centre = (members: readonly Point[]) => ({
    x: Math.round(members.reduce((t, m) => t + m.x, 0) / members.length),
    y: Math.round(members.reduce((t, m) => t + m.y, 0) / members.length),
  });
  let out: Pack[] = packs.map((p) => ({ ...p, members: p.members.map((m) => ({ ...m })) }));
  for (const s of swaps) {
    const A = out.find((p) => p.id === s.a);
    const B = out.find((p) => p.id === s.b);
    if (!A || !B) throw new Error(`ไม่มีกลุ่ม ${s.a} หรือ ${s.b}`);
    const stay = B.members.filter((m) => s.stay?.includes(m.id));
    if (stay.length !== (s.stay?.length ?? 0)) throw new Error(`กลุ่ม ${s.b} ไม่มี ${s.stay?.join(" ")}`);
    const goes = B.members.filter((m) => !stay.includes(m));
    if (goes.length !== A.members.length) throw new Error(`${s.a} ${A.members.length} ตัว แต่ที่ยืนของ ${s.b} มี ${goes.length} จุด`);
    const atB = [...fill(A.members, goes), ...stay];
    const atA = fill(goes, A.members);
    const nextA: Pack = { ...A, ...centre(atB), members: atB };
    const nextB: Pack = { ...B, ...centre(atA), members: atA };
    out = out.map((p) => (p === A ? nextA : p === B ? nextB : p));
  }
  return out;
}

/** กลุ่มทุ่งใบอ่อนทั้งหมด: ตัววางกลุ่ม (field-packs.ts) แล้วแลกที่ตาม MEADOW_PACK_SWAPS · tools/meadow-crowd-plan.mts และการทดสอบใช้ตัวนี้ */
export function planMeadowPacks(world: CollisionWorld): Pack[] {
  return swapPackPlaces(planPacks(meadowPackInput(world)), MEADOW_PACK_SWAPS, meadowStart());
}

/**
 * (G6.100 แชมป์ ทีม G 25 ธ.ค. 2026) ตัวเดี่ยวและคู่ระหว่างฝูงของทุ่งใบอ่อน (planLoose ใน field-packs.ts) · วางตอนมอนทุ่งใบอ่อนยังไม่ตีก่อน (ตั้งแต่ G6.102 เข้าตีก่อนแล้ว จุดเท่าเดิม)
 * จึงวางชิดถนนได้กว่าฝูง (roadClear) และห่างฝูงแค่ให้ดูเป็นคนละกลุ่ม (packClear) · เดินเล่นกว้างกว่าฝูง (wander) ให้ดูมีชีวิต
 */
export const MEADOW_LOOSE_RULES = {
  roadClear: 40,
  packClear: 220,
  gap: 190,
  jitter: 0.15,
  cell: FILL_CELL,
  pairMin: 90,
  pairMax: 140,
  pairEvery: 4,
  wander: 150,
  grid: 20,
  /** (G6.111) จำนวนรวมทั้งทุ่ง (กลุ่ม + ตัวเดี่ยวและคู่) เท่าก่อนกระจาย */
  limit: 284,
  /** ห่างจุดโผล่ประตูหมู่บ้านไม่เกินนี้ = สไลม์ใบไม้ Lv 1–2 (ผู้เล่นใหม่เพิ่งออกมา) */
  gateNearPx: 1000,
} as const satisfies LooseRules & Record<string, unknown>;

/** ที่วางตัวเดี่ยวได้ในทุ่งใบอ่อน: แบบฝูง (meadowPackOpen) แต่ห่างขอบถนนแค่ MEADOW_LOOSE_RULES.roadClear */
export function meadowLooseOpen(world: CollisionWorld): (p: Point) => boolean {
  const open = meadowOpenGround(world);
  const L = MEADOW_LOOSE_RULES;
  const P = MEADOW_PACK_RULES;
  return (p) => meadowRoadGap(p) >= L.roadClear && !MEADOW_QUEST_TALK_POINTS.some((q) => Math.hypot(p.x - q.x, p.y - q.y) < P.questSafe) && open(p);
}

/**
 * ข้อมูลเข้าตัววางตัวเดี่ยวของทุ่งใบอ่อน · ชนิดและเลเวลแบบฝูงใหม่ (meadowPicker): ใกล้ประตูหมู่บ้าน (gateNearPx) สไลม์ใบไม้ Lv 1–2
 * ถัดออกไปถึง slimeNearPx สลับสไลม์ใบไม้กับเห็ด Lv ไม่เกิน 3 แบบฝูง · ที่อื่นตามถิ่นของจุดเดิม
 */
export function meadowLooseInput(world: CollisionWorld, packs: readonly Pack[] = MEADOW_PACKS): LoosePlanInput {
  const R = MEADOW_CROWD_RULES;
  const L = MEADOW_LOOSE_RULES;
  const { levelAt, keyAt, start, dist } = meadowPicker();
  let nearCount = 0;
  const kind = (p: Point) => {
    const level = levelAt(p);
    if (dist(p, start) < L.gateNearPx) return { key: "leaf-slime", level: Math.min(2, level) };
    if (level <= 1) return { key: "leaf-slime", level };
    if (dist(p, start) < R.slimeNearPx && level <= 4) return nearCount++ % 2 === 0 ? { key: "leaf-slime", level } : { key: "puffcap", level: Math.max(2, Math.min(level, 3)) };
    return { key: keyAt(p, level), level };
  };
  return { world: { width: world.width, height: world.height }, edge: R.edge, rules: L, open: meadowLooseOpen(world), packs, kind };
}

// (G6.92) รายการกลุ่มอยู่ใน meadow-packs.ts (ข้อมูลล้วน ไคลเอนต์ใช้ได้โดยไม่ต้องโหลดถนนและตัววาง)
export { MEADOW_PACKS } from "./meadow-packs.ts";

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
/** (G6.100) ตัวเดี่ยวและคู่ระหว่างฝูง (field-loose-data.ts ที่ tools/map-packs-plan.mts คำนวณ) */
export const MEADOW_LOOSE: readonly Pack[] = FIELD_LOOSE["meadow-01"] ?? [];
export const MEADOW_LOOSE_SITES: readonly MeadowSite[] = packMembers(MEADOW_LOOSE);

/**
 * ชุดมอนทุ่งใบอ่อนเมื่อเปิดเควสหลัก: กลุ่มตาม MEADOW_PACKS (32 จุดเดิม band-m… อยู่ในกลุ่ม + ตัวใหม่ band-x…) · เกิดใหม่ MEADOW_CROWD_RESPAWN_MS
 * (G6.92) เดินเล่นไม่เกิน MEADOW_PACK_RULES.wander จากบ้าน ไม่ให้กลุ่มแตก (สไลม์ใบไม้เดิมเดินเล่น 160)
 */
export function meadowCrowdPlans(): { id: string; def: MonsterTypeDef; home: { x: number; y: number } }[] {
  return [
    ...MEADOW_PACK_SITES.map((site) => {
      const def = meadowSiteDef(site, MEADOW_CROWD_RESPAWN_MS);
      return { id: `band-${site.id}`, def: { ...def, wanderRadius: Math.min(def.wanderRadius, MEADOW_PACK_RULES.wander) }, home: { x: site.x, y: site.y } };
    }),
    // (G6.100) ตัวเดี่ยวและคู่ (band-l…) เดินเล่น MEADOW_LOOSE_RULES.wander · ทุ่งใบอ่อนไม่มีกติกาฝูง loose จึงต่างแค่ระยะเดินเล่น
    ...MEADOW_LOOSE_SITES.map((site) => ({
      id: `band-${site.id}`,
      def: { ...meadowSiteDef(site, MEADOW_CROWD_RESPAWN_MS), wanderRadius: MEADOW_LOOSE_RULES.wander, loose: true as const },
      home: { x: site.x, y: site.y },
    })),
  ];
}

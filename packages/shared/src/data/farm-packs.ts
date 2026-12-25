// (G6.95 แชมป์ ทีม G 25 ธ.ค. 2026) มอนเป็นฝูงในแมพอื่นที่เปิดอยู่ ต่อจากทุ่งใบอ่อน (G6.92 meadow-crowd.ts)
// หัวหน้าสั่ง 25 ธ.ค.: นอกทุ่งมอนเข้าตีก่อน 180 px และช่วยกันสูงสุด 3 ตัว (G6.93 monster-pack.ts) จึงใช้ฝูงละ 3–5 ตัว
// ตีฝูงหนึ่งแล้วไม่ลากฝูงข้างๆ · เว้นถนนให้เดินผ่านได้โดยไม่โดนรุม · จุดมอนเดิมของ Codex คงรหัส ชนิด เลเวล (ย้ายเข้าฝูงที่ใกล้)
// ใช้ตอนคำนวณ (tools/map-packs-plan.mts) และในการทดสอบ · ห้องอ่านผลที่วางแล้วจาก farm-packs-data.ts ผ่าน farm-crowd.ts
import type { Point } from "../rules/geometry.ts";
import type { CrowdSite } from "./field-crowd.ts";
import { PackSeedError, packMembers, planPacks, roadGapOf, type LoosePlanInput, type LooseRules, type Pack, type PackPlanInput, type PackRules, type RoadLine } from "./field-packs.ts";
import { FARM_PACK_WANDER, FARM_PICK, LOOSE_WANDER, habitatPick, type FarmOldSite } from "./farm-crowd.ts";
import { PACK_DEFAULT, PACK_PLAN_SIGHT } from "./monster-pack.ts";

/**
 * กติกาฝูงนอกทุ่ง (ทุกแมพใช้ชุดเดียวกัน)
 * - apart: ตัวที่โดนตีเรียกเพื่อนในวง helpRadius 260 ของตัวมันเอง · ทุกตัวเดินเล่นได้ 40 → ตัวของฝูงอื่นห่างอย่างน้อย 260 + 2 × 40
 * - roadClear: เข้าตีก่อนเมื่อผู้เล่นอยู่ใน 180 px · ผู้เล่นเดินชิดขอบถนนได้ → บ้านห่างขอบถนนอย่างน้อย 180 + 40
 * - ฝูง 3–5 ตัว ห่างกัน 95–130 แบบทุ่งใบอ่อน · ชนิดเลเวลต่ำในแมพฝูงใหญ่ ชนิดเลเวลสูงฝูงเล็ก (farmPackSize)
 */
export const FARM_PACK_RULES: PackRules = {
  roadClear: PACK_PLAN_SIGHT + FARM_PACK_WANDER,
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

/**
 * (G6.95 รอบ 4 · หัวหน้าเลือก 25 ธ.ค.) ระยะที่ตัวในฝูงของแมพว่างเกินถิ่นได้ (เกิน FARM_PICK.habitatSlackPx) ต่อชนิด
 * ปกติ = ระยะฝูง (packRadius) · ยกเว้นชนิดที่ถิ่นอยู่ใต้กรอบห้ามฝูงจนไม่มีที่ว่างใกล้ถิ่น ค่าตายตัวเหนือที่แผนใช้เล็กน้อย
 * ซากเรือวิญญาณ: ปลาทองระฆังอาศัยบนเรือโคมไฟ (ถิ่นทั้งสองจุดอยู่บนตัวเรือ) กรอบตัวเรือดันฝูงไปรอบลำเรือ แผนเกินถึง 782 px
 * ไม่ผ่อนทั่วไป: ชนิดอื่นทุกแมพใช้ packRadius ตามเดิม (ตรวจใน wild-crowd.test และ farm-packs.test)
 */
export const WILD_HOME_REACH: Readonly<Record<string, Readonly<Record<string, number>>>> = {
  "spirit-wreck-01": { "grove-goldfish-bell": 800 },
};

/** ระยะเกินถิ่นที่ยอมให้ตัวในฝูงชนิดนี้ของแมพนี้ (WILD_HOME_REACH หรือ packRadius) */
export function wildHomeReach(mapId: string, key: string, rules: PackRules = FARM_PACK_RULES): number {
  return WILD_HOME_REACH[mapId]?.[key] ?? rules.packRadius;
}

/**
 * (G6.100 แชมป์ ทีม G 25 ธ.ค. 2026) ตัวเดี่ยวและคู่ระหว่างฝูงของแมพนอกทุ่ง (planLoose ใน field-packs.ts)
 * ตัวเดี่ยวไม่เรียกเพื่อน และไม่ไปช่วยใคร (G6.102 เข้าตีก่อนแล้ว จุดที่วางไว้เท่าเดิม) (MonsterTypeDef.loose · ห้อง monsters.ts) เดินตามถนนจึงไม่โดนรุมจากตัวเดี่ยว
 * - packClear: ตีตัวเดี่ยวที่เดินเล่นไปสุดทางฝั่งฝูง ยืนห่างมันราว 80 ก็ยังไม่เข้าวงตีก่อน 180 ของตัวในฝูงที่เดินเล่นมาได้ 40
 *   = 180 + 40 + 120 + 80 · ตีตัวเดี่ยวจึงไม่ลากฝูงข้าง ๆ (ตัวที่ไล่เราอยู่ก็นับเข้าเพดาน maxAggro ด้วย)
 * - roadClear: ตัวเดี่ยววางชิดถนนได้ (ฝูง 220) · gap: ระยะระหว่างตัวเดี่ยวที่ให้จำนวนรวมราว 1.6–2 เท่าของฝูงเดิม
 */
export const FARM_LOOSE_RULES: LooseRules = {
  roadClear: 40,
  packClear: PACK_PLAN_SIGHT + FARM_PACK_WANDER + LOOSE_WANDER + 80,
  gap: 260,
  pairMin: 90,
  pairMax: 140,
  pairEvery: 3,
  wander: LOOSE_WANDER,
  grid: 20,
  limit: 300,
};

/** เพดานตัวรวมของแมพหนึ่ง (ฝูง + ตัวเดี่ยว): ไม่เกิน 2 เท่าของฝูง และไม่เกิน rules.limit */
export function looseLimit(packCount: number, rules: LooseRules = FARM_LOOSE_RULES): number {
  return Math.min(rules.limit, 2 * packCount);
}

/**
 * ข้อมูลเข้าตัววางตัวเดี่ยวของแมพนอกทุ่ง · open = ที่วางได้ร่วมทุกชุดสวิตช์ (ตาราง 20 px) ที่ยังไม่กันกรอบห้ามฝูงและถนน
 * กรอบห้ามฝูงขยายด้วยระยะเดินเล่นของตัวเดี่ยว · ชนิดและเลเวลจากถิ่น (habitatPick ตัวใหม่ แบบฝูงใหม่) · รหัส l1, l2, ...
 */
export function farmLooseInput(world: { width: number; height: number }, edge: PackPlanInput["edge"], open: (p: Point) => boolean, packs: readonly Pack[], habitats: readonly FarmOldSite[], low: Point, roads: readonly RoadLine[], noPack: readonly NoPackBox[] = [], rules: LooseRules = FARM_LOOSE_RULES): LoosePlanInput {
  const gap = roadGapOf(roads);
  const clear = outsideNoPack(noPack, rules.wander);
  const pick = habitatPick(habitats, low);
  const count = packMembers(packs).length;
  return {
    world,
    edge,
    rules: { ...rules, limit: looseLimit(count, rules) },
    open: (p) => gap(p) >= rules.roadClear && clear(p) && open(p),
    packs,
    kind: pick,
  };
}

/** กรอบห้ามฝูง พิกัดโลก [x0, y0, x1, y1] (FIELD_NO_PACK ใน field-roads.ts) */
export type NoPackBox = readonly [number, number, number, number];

/**
 * (G6.95 รอบ 4) จุดนี้อยู่นอกกรอบห้ามฝูงทุกกรอบ · ขยายกรอบด้วยระยะเดินเล่นของตัวในฝูง (FARM_PACK_WANDER)
 * ตัวที่เดินเล่นรอบจุดของตัวเองจึงไม่ขึ้นไปบนสิ่งของใหญ่ (ท่อส่งน้ำ ตัวเรือ ศาลา) ที่ collision ยังเดินผ่านได้
 */
export function outsideNoPack(boxes: readonly NoPackBox[] = [], pad: number = FARM_PACK_WANDER): (p: Point) => boolean {
  return (p) => boxes.every(([x0, y0, x1, y1]) => p.x < x0 - pad || p.x > x1 + pad || p.y < y0 - pad || p.y > y1 + pad);
}

/** (G6.95 รอบ 3) ความหนาแน่นที่วัดเฟรมแล้วไม่หนัก (G-G6.95-frames 25 ธ.ค.): ป่าโพรงไม้ 123 ตัวบน 7680 × 4320 · หัวหน้าสั่งให้แมพว่างไม่หนากว่านี้ */
export const WILD_PACK_DENSITY = 123 / (7680 * 4320);

/** เพดานตัวของแมพว่างที่จัดฝูง: ตามความหนาแน่นป่าโพรงไม้ ไม่เกิน limit (150) และไม่น้อยกว่าจุดเดิม (ถ้ำผลึกหนากว่าอยู่แล้ว = ไม่เพิ่ม) */
export function wildPackLimit(world: { width: number; height: number }, seeds: number, rules: PackRules = FARM_PACK_RULES): number {
  return Math.max(seeds, Math.min(rules.limit, Math.round(WILD_PACK_DENSITY * world.width * world.height)));
}

/**
 * (G6.95 รอบ 3) ข้อมูลเข้าตัววางฝูงของแมพว่าง (wild-crowd.ts) · ไม่มีจุดของ Codex: จุดเดิม = จุดที่วางไว้ตอน G6.79 (seeds)
 * ทุกตัวอยู่ครบ รหัส ชนิด เลเวลเดิม ย้ายเข้าฝูงชนิดเดียวกัน · ฝูงใหม่ถามชนิดและเลเวลจากถิ่นที่ตั้งเอง (habitatPick ถิ่น + จุดต่ำสุด low
 * แบบ wildCrowdInput) · ขนาดฝูงตามเลเวลเฉลี่ยของชนิดในจุดเดิม · ตัวใหม่รหัสต่อจากจุดเดิมตัวสุดท้าย
 */
export function wildPackInput(world: { width: number; height: number }, edge: PackPlanInput["edge"], open: (p: Point) => boolean, seeds: readonly CrowdSite[], habitats: readonly FarmOldSite[], low: Point, roads: readonly RoadLine[], rules: PackRules = FARM_PACK_RULES, grow: ReadonlyMap<string, number> = new Map()): PackPlanInput {
  const gap = roadGapOf(roads);
  const pick = habitatPick(habitats, low);
  const outside = habitatGap(habitats);
  // แมพที่จุดเดิมหนากว่าป่าโพรงไม้อยู่แล้ว (ถ้ำผลึก): ไม่เพิ่มตัว และทุกชนิดฝูงละ maxSize ให้จุดเดิมทุกตัวลงช่องได้ (ขนาดตามเลเวลได้ช่องไม่พอ)
  const dense = seeds.length > Math.round(WILD_PACK_DENSITY * world.width * world.height);
  const base = farmPackSize(seeds);
  const size = (key: string) => (dense ? rules.maxSize ?? 5 : Math.min(rules.maxSize ?? 5, base(key) + (grow.get(key) ?? 0)));
  const top = Math.max(0, ...seeds.map((s) => Number(/^x(\d+)$/.exec(s.id)?.[1] ?? 0)));
  const R: PackRules = { ...rules, limit: wildPackLimit(world, seeds.length, rules) };
  return {
    world,
    edge,
    rules: R,
    open: (p) => gap(p) >= R.roadClear && open(p),
    seeds: [...seeds],
    kind: (c) => {
      const k = pick(c);
      return { ...k, size: size(k.key) };
    },
    levelAt: (_key, level) => level,
    anchorSize: size,
    seedGroups: wildSeedGroups(seeds, size),
    anchorCost: (key, got) => {
      const worst = Math.max(...got.map((p) => outside(key, p)));
      return worst > 0 ? 1e11 + 1e3 * worst * worst : 0;
    },
    newId: (n) => `x${top + n}`,
  };
}

/**
 * (G6.95 รอบ 3) แบ่งจุดเดิมของแมพว่างเป็นกลุ่มชนิดเดียวกัน: ชนิดละ ceil(จำนวน / ขนาดฝูง) กลุ่ม กลุ่มละเต็มขนาด เหลือเศษไว้กลุ่มสุดท้าย
 * (เศษต่ำกว่า minSize = ยืมจากกลุ่มก่อนหน้ากลุ่มละ 1 ให้ครบ minSize · กลุ่มเล็กลงช่องเล็กได้ ช่องฝูงเต็มขนาดมีจำกัด)
 * กลุ่มแรกเริ่มที่จุดเดิมที่ไกลจุดกลางของจุดที่เหลือที่สุด แล้วรวมจุดเดิมชนิดเดียวกันที่ใกล้ที่สุดจนครบขนาด (ขอบก่อน) · ไม่สุ่ม
 */
export function wildSeedGroups(seeds: readonly CrowdSite[], size: (key: string) => number, minSize = FARM_PACK_RULES.minSize ?? 3): CrowdSite[][] {
  const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
  const out: CrowdSite[][] = [];
  for (const key of [...new Set(seeds.map((s) => s.key))]) {
    const left = seeds.filter((s) => s.key === key);
    const count = Math.ceil(left.length / size(key));
    const sizes = Array.from({ length: count }, (_, g) => (g < count - 1 ? size(key) : left.length - (count - 1) * size(key)));
    for (let g = 0; count > 1 && sizes[count - 1]! < minSize && g < count - 1; g++) {
      sizes[g]!--;
      sizes[count - 1]!++;
    }
    for (let g = 0; g < count; g++) {
      const n = sizes[g]!;
      const mid = { x: left.reduce((t, s) => t + s.x, 0) / left.length, y: left.reduce((t, s) => t + s.y, 0) / left.length };
      const first = left.reduce((a, s) => (dist(s, mid) > dist(a, mid) ? s : a));
      const group = [...left].sort((a, b) => dist(a, first) - dist(b, first) || a.id.localeCompare(b.id)).slice(0, n);
      for (const s of group) left.splice(left.indexOf(s), 1);
      out.push(group);
    }
  }
  return out;
}

/**
 * (G6.95 รอบ 3) ระยะที่จุด p ของชนิด key เกินถิ่นของชนิดนั้น (แบบ G6.79: ใกล้ศูนย์กลางถิ่นของชนิดไม่เกินถิ่นที่ใกล้ที่สุด + FARM_PICK.habitatSlackPx)
 * ≤ 0 = อยู่ในถิ่น · ศูนย์กลางถิ่น = ค่าเฉลี่ยจุดอ้างอิงของชนิด
 */
export function habitatGap(habitats: readonly FarmOldSite[]): (key: string, p: Point) => number {
  const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
  const keys = [...new Set(habitats.map((h) => h.key))];
  const home = new Map(keys.map((k) => {
    const own = habitats.filter((h) => h.key === k);
    return [k, { x: own.reduce((t, h) => t + h.x, 0) / own.length, y: own.reduce((t, h) => t + h.y, 0) / own.length }];
  }));
  return (key, p) => dist(p, home.get(key)!) - Math.min(...[...home.values()].map((c) => dist(p, c))) - FARM_PICK.habitatSlackPx;
}

/**
 * (G6.95 รอบ 3) ฝูงของแมพว่าง: วางตาม wildPackInput · ชนิดที่มีตัวเกินถิ่น (habitatGap > 0 เพราะช่องในถิ่นไม่พอกับจำนวนกลุ่ม) ฝูงใหญ่ขึ้นทีละ 1
 * (ไม่เกิน maxSize) แล้ววางใหม่ จนไม่มีตัวเกินถิ่นหรือขยายไม่ได้แล้ว · ไม่สุ่ม
 */
export function planWildPacks(world: { width: number; height: number }, edge: PackPlanInput["edge"], open: (p: Point) => boolean, seeds: readonly CrowdSite[], habitats: readonly FarmOldSite[], low: Point, roads: readonly RoadLine[], rules: PackRules = FARM_PACK_RULES): Pack[] {
  const outside = habitatGap(habitats);
  const grow = new Map<string, number>();
  for (;;) {
    const input = wildPackInput(world, edge, open, seeds, habitats, low, roads, rules, grow);
    let packs: Pack[];
    try {
      packs = planPacks(input);
    } catch (e) {
      // (รอบ 4) จุดเดิมของชนิดนี้ไม่มีกลุ่มรับ (กรอบห้ามฝูงกินที่ในถิ่น) → ฝูงของชนิดนี้ใหญ่ขึ้น 1 (กลุ่มน้อยลง) แล้ววางใหม่ · ถึง 5 แล้วยังไม่พอ = ส่งต่อ
      if (!(e instanceof PackSeedError) || input.anchorSize!(e.seed.key) >= (rules.maxSize ?? 5)) throw e;
      grow.set(e.seed.key, (grow.get(e.seed.key) ?? 0) + 1);
      continue;
    }
    const far = [...new Set(packMembers(packs).filter((m) => outside(m.key, m) > 0).map((m) => m.key))].filter((k) => input.anchorSize!(k) < (rules.maxSize ?? 5));
    if (!far.length) return packs;
    for (const k of far) grow.set(k, (grow.get(k) ?? 0) + 1);
  }
}

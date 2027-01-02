// (G6.95 แชมป์ ทีม G 25 ธ.ค. 2026) มอนเป็นฝูงในแมพอื่นที่เปิดอยู่ ต่อจากทุ่งใบอ่อน (G6.92 meadow-crowd.ts)
// หัวหน้าสั่ง 25 ธ.ค.: นอกทุ่งมอนเข้าตีก่อน 180 px และช่วยกันสูงสุด 3 ตัว (G6.93 monster-pack.ts) จึงใช้ฝูงละ 3–5 ตัว
// ตีฝูงหนึ่งแล้วไม่ลากฝูงข้างๆ · เว้นถนนให้เดินผ่านได้โดยไม่โดนรุม · จุดมอนเดิมของ Codex คงรหัส ชนิด เลเวล (ย้ายเข้าฝูงที่ใกล้)
// ใช้ตอนคำนวณ (tools/map-packs-plan.mts) และในการทดสอบ · ห้องอ่านผลที่วางแล้วจาก farm-packs-data.ts ผ่าน farm-crowd.ts
import type { Point } from "../rules/geometry.ts";
import type { CrowdSite } from "./field-crowd.ts";
import { FILL_CELL, roadGapOf, type LoosePlanInput, type LooseRules, type Pack, type PackPlanInput, type PackRules, type RoadLine } from "./field-packs.ts";
import { FARM_PACK_WANDER, LOOSE_WANDER, habitatPick, type FarmOldSite } from "./farm-crowd.ts";
import { PACK_PLAN_HELP, PACK_PLAN_SIGHT } from "./monster-pack.ts";

/**
 * กติกาฝูงนอกทุ่ง (ทุกแมพใช้ชุดเดียวกัน)
 * - apart: ตัวที่โดนตีเรียกเพื่อนในวง PACK_PLAN_HELP 260 ของตัวมันเอง · ทุกตัวเดินเล่นได้ 40 → ตัวของฝูงอื่นห่างอย่างน้อย 260 + 2 × 40
 * - roadClear: เข้าตีก่อนเมื่อผู้เล่นอยู่ใน 180 px · ผู้เล่นเดินชิดขอบถนนได้ → บ้านห่างขอบถนนอย่างน้อย 180 + 40
 * - ฝูง 3–5 ตัว ห่างกัน 95–130 แบบทุ่งใบอ่อน · ชนิดเลเวลต่ำในแมพฝูงใหญ่ ชนิดเลเวลสูงฝูงเล็ก (farmPackSize)
 * - (G6.111) limit ของแต่ละแมพมาจาก FIELD_TOTAL × PACK_SHARE (fieldPackRules) · ค่าในนี้เป็นเพดานกลางเท่านั้น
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
  apart: PACK_PLAN_HELP + 2 * FARM_PACK_WANDER,
  minSize: 3,
  maxSize: 5,
  anchorReach: 400,
};

/**
 * (G6.111 แชมป์ ทีม G 27 ธ.ค. 2026) เจ้าของ: "ในแมปต่างๆอยากให้กระจาย ทั้งมีอยู่ประปรายบ้างแล้วก็เป็นกลุ่มบ้าง ค่อนข้างเต็มพื้นที่ มีทุกส่วน
 * ตอนนี้มีปัญหากลุ่มอย่างเดียวมากเกินไป" · จำนวนมอนรวมต่อแมพ (ฝูง + ตัวเดี่ยวและคู่)
 * แมพที่จัดฝูงแล้วก่อนหน้านี้ใกล้จำนวนเดิม (±5%): ดึงตัวออกจากฝูงใหญ่มากระจาย ไม่ใช่เติมเพิ่ม
 * 7 แมพที่เปิด 27 ธ.ค. (เดิมราว 100 ตัว) เพิ่มตามพื้นที่วางได้ ราว 2.2 ตัวต่อหนึ่งในสี่จอแบบแมพอื่น · ป่าพฤกษาบรรพกาลมีที่วางได้ 1.6 เท่าของแมพอื่น จึง 265
 * (G6.167 เจ้าของสั่ง 1 ม.ค. 2027) เกิดใหม่ 20 วินาทีแล้วเคลียร์เร็วต้องเดินไกล ขณะที่ทุ่งใบอ่อนกำลังดี: ทุกแมพใช้จำนวนต่อที่วางได้เท่าทุ่งใบอ่อน
 * (3.16 ตัวต่อหนึ่งในสี่จอที่วางมอนได้ วัดด้วย tools/monster-spread-measure.mts) · เดิม 1.80–2.76
 * ถ้ำคริสตัลคงเดิม: กลางจอมี 10 ตัวเท่าทุ่งใบอ่อนอยู่แล้ว และตารางชนิดกับเลเวลที่เจ้าของรับ (G6.103) ผูกกับ 126 ตัวพอดี
 */
export const FIELD_TOTAL: Readonly<Record<string, number>> = {
  "hollowwood-01": 302, "forest-stairs-01": 180, "watchtower-01": 101, "caravan-camp-01": 325, "windmill-bluff-01": 117, "amber-root-01": 334,
  "crystal-cavern-01": 126, "thunder-plateau-01": 300, "embercliff-flats-01": 252, "whitecrown-glacier-01": 336, "cloudwing-ridge-01": 336, "ironwhorl-quarry-01": 290, "spirit-wreck-01": 252,
  "frostglass-basin-01": 300, "shadowveil-pavilion-01": 278,
  "pollen-bells-01": 243, "wind-rise-01": 218, "bell-pines-01": 287, "moon-mirror-01": 252, "plum-ridge-01": 316, "sun-ruins-01": 246, "wildwood-01": 464,
};

/** (G6.111) สัดส่วนตัวในฝูงของแมพไม่เกินราวนี้ ที่เหลือเป็นตัวเดี่ยวและคู่ */
export const PACK_SHARE = 0.45;

/**
 * กติกาฝูงของแมพนี้: เพดานตัวในฝูง = จำนวนรวมของแมพ × PACK_SHARE
 * ยกเว้นหอคอย: จุดเดิมของ Codex 38 จุดต้องอยู่ในฝูงครบ (ห้องใช้ farmPackDef กับจุดเดิม) และฝูงละอย่างน้อย 3 ตัว จึงต่ำกว่า PACK_FLOOR ไม่ได้
 */
export const PACK_FLOOR: Readonly<Record<string, number>> = { "watchtower-01": 40 };
export function fieldPackRules(mapId: string): PackRules {
  return { ...FARM_PACK_RULES, limit: Math.max(PACK_FLOOR[mapId] ?? 0, Math.round(FIELD_TOTAL[mapId]! * PACK_SHARE)) };
}

/** (G6.167) แมพที่ตัวเดี่ยวอยู่ที่เดิมทุกตัว (ระยะห่างฝูงค่าเดิม) */
const KEPT_PACK_CLEAR: Readonly<Record<string, number>> = { "crystal-cavern-01": 340 };

/** กติกาตัวเดี่ยวของแมพนี้: วางจนครบจำนวนรวมของแมพ */
export function fieldLooseRules(mapId: string): LooseRules {
  return { ...FARM_LOOSE_RULES, packClear: KEPT_PACK_CLEAR[mapId] ?? FARM_LOOSE_RULES.packClear, limit: FIELD_TOTAL[mapId]! };
}

/**
 * ขนาดฝูงตามเลเวลเฉลี่ยของชนิดในแมพนี้ (จุดเดิมของ Codex หรือถิ่นของแมพว่าง) · (G6.111) ฝูงส่วนใหญ่ 3–4 ตัว: สองส่วนล่าง 4 ตัว บน 3
 * (เดิม 5 4 3) · ฝูงใหม่ของชนิดเลเวลต่ำสุดหนึ่งในสามเป็น 5 ตัวทุกฝูงที่ BIG_EVERY (kindOf)
 */
export function farmPackSize(old: readonly FarmOldSite[]): (key: string) => number {
  const rank = packRank(old);
  return (key) => (rank(key) < 2 / 3 ? 4 : 3);
}

/** ลำดับเลเวลของชนิดในแมพนี้ 0 (ต่ำสุด) ถึงเกือบ 1 */
function packRank(old: readonly FarmOldSite[]): (key: string) => number {
  const keys = [...new Set(old.map((o) => o.key))];
  const mean = (k: string) => {
    const own = old.filter((o) => o.key === k);
    return own.reduce((t, o) => t + o.level, 0) / own.length;
  };
  const rank = [...keys].sort((a, b) => mean(a) - mean(b) || a.localeCompare(b));
  return (key) => rank.indexOf(key) / Math.max(1, rank.length);
}

/** ฝูงใหม่ของชนิดเลเวลต่ำ ฝูงที่ BIG_EVERY, 2 × BIG_EVERY, ... มี 5 ตัว (มีฝูงใหญ่ให้เห็นบ้าง) */
export const BIG_EVERY = 3;

/** ชนิด เลเวล และขนาดของฝูงใหม่ตามตำแหน่ง (เรียกตามลำดับที่วาง) */
function kindOf(old: readonly FarmOldSite[], low: Point): PackPlanInput["kind"] {
  const pick = habitatPick(old, low);
  const size = farmPackSize(old);
  const rank = packRank(old);
  let small = 0;
  return (c) => {
    const k = pick(c);
    return { ...k, size: rank(k.key) < 1 / 3 && ++small % BIG_EVERY === 0 ? 5 : size(k.key) };
  };
}

/**
 * ข้อมูลเข้าตัววางฝูง (planPacks) ของแมพฟาร์มหนึ่ง · open = ที่วางได้ร่วมทุกชุดสวิตช์ (ตาราง 20 px)
 * ชนิดและเลเวลของฝูงใหม่จากถิ่นของจุดเดิม (habitatPick แบบจุดเพิ่ม G6.78) · ตัวใหม่เลเวลเดียวกับฝูง
 */
export function farmPackInput(world: { width: number; height: number }, edge: PackPlanInput["edge"], open: (p: Point) => boolean, old: readonly (FarmOldSite & { id: string })[], entrance: Point, roads: readonly RoadLine[], rules: PackRules = FARM_PACK_RULES): PackPlanInput {
  const gap = roadGapOf(roads);
  return {
    world,
    edge,
    rules,
    open: (p) => gap(p) >= rules.roadClear && open(p),
    seeds: old.map((o): CrowdSite => ({ id: o.id, key: o.key, level: o.level, x: o.x, y: o.y })),
    kind: kindOf(old, entrance),
    levelAt: (_key, level) => level,
    anchorSize: farmPackSize(old),
  };
}

/**
 * (G6.100 แชมป์ ทีม G 25 ธ.ค. 2026) ตัวเดี่ยวและคู่ระหว่างฝูงของแมพนอกทุ่ง (planLoose ใน field-packs.ts)
 * ตัวเดี่ยวไม่เรียกเพื่อน และไม่ไปช่วยใคร (G6.102 เข้าตีก่อนแล้ว จุดที่วางไว้เท่าเดิม) (MonsterTypeDef.loose · ห้อง monsters.ts) เดินตามถนนจึงไม่โดนรุมจากตัวเดี่ยว
 * - packClear: ตัวเดี่ยวที่เดินเล่นไปสุดทางฝั่งฝูง ยังห่างตัวในฝูงที่เดินเล่นมาหา 180 = 180 + 40 + 120 (เท่าระยะห่างฝูง apart)
 *   (G6.111) เดิมเผื่ออีก 80 ให้คนตียืน (420) ที่ว่างรอบฝูงจึงกว้างเกือบครึ่งจอและไม่มีมอน · ตั้งแต่ G6.102 มอนเห็นไกล 320 และเข้าตีก่อนอยู่แล้ว
 *   ระยะเผื่อนั้นจึงกันฝูงข้าง ๆ ไม่ได้อีก · เพดาน maxAggro ต่อแมพยังคุมจำนวนที่รุม
 *   (G6.167) 340 → 220 เท่าทุ่งใบอ่อน: ตัวเดี่ยวไม่ช่วยฝูงและฝูงไม่เรียกตัวเดี่ยว ที่กันการรุมคือ maxAggro · 340 ทำให้ 12 แมพวางไม่ครบ
 * - roadClear: ตัวเดี่ยววางชิดถนนได้ (ฝูง 220) · gap: ตัวเดี่ยวชิดกันได้ไม่ต่ำกว่านี้ จำนวนรวมของแมพ (FIELD_TOTAL) เป็นตัวหยุด
 * - (G6.111) jitter กับ cell: ระยะไม่เท่ากันทุกตัว และเลือกหนึ่งในสี่จอที่ยังไม่มีมอนก่อน · คู่ทุก 4 กลุ่ม
 */
export const FARM_LOOSE_RULES: LooseRules = {
  roadClear: 40,
  packClear: 220,
  gap: 190,
  jitter: 0.15,
  cell: FILL_CELL,
  pairMin: 90,
  pairMax: 140,
  pairEvery: 4,
  wander: LOOSE_WANDER,
  grid: 20,
  limit: 300,
};

/**
 * ข้อมูลเข้าตัววางตัวเดี่ยวของแมพนอกทุ่ง · open = ที่วางได้ร่วมทุกชุดสวิตช์ (ตาราง 20 px) ที่ยังไม่กันกรอบห้ามฝูงและถนน
 * กรอบห้ามฝูงขยายด้วยระยะเดินเล่นของตัวเดี่ยว · ชนิดและเลเวลจากถิ่น (habitatPick ตัวใหม่ แบบฝูงใหม่) · รหัส l1, l2, ...
 */
export function farmLooseInput(world: { width: number; height: number }, edge: PackPlanInput["edge"], open: (p: Point) => boolean, packs: readonly Pack[], habitats: readonly FarmOldSite[], low: Point, roads: readonly RoadLine[], noPack: readonly NoPackBox[] = [], rules: LooseRules = FARM_LOOSE_RULES): LoosePlanInput {
  const gap = roadGapOf(roads);
  const clear = outsideNoPack(noPack, rules.wander);
  const pick = habitatPick(habitats, low);
  return {
    world,
    edge,
    rules,
    open: (p) => gap(p) >= rules.roadClear && clear(p) && open(p),
    packs,
    kind: pick,
  };
}

/**
 * (G10.95) ตัวเดี่ยวและคู่ที่บ้านอยู่ใกล้จุดสำรวจของเควส (spots) กว่า radius บวกระยะเดินเล่น ขยับทั้งกลุ่มไปที่ว่างใกล้สุด
 * ที่ใหม่ผ่านกติกาเดิมทุกข้อ (ถนน กรอบห้ามฝูง ห่างฝูง packClear ห่างมอนอื่น gap) · ชนิด เลเวล รหัส และจำนวนเท่าเดิม
 * ตัวอื่นทั้งแมพอยู่ที่เดิม · ไม่มีที่ว่าง = หยุดให้ไปเลือกจุดสำรวจใหม่
 */
export function stepAside(input: LoosePlanInput, loose: readonly Pack[], spots: readonly Point[], radius: number): Pack[] {
  const { world, edge, rules: R, open } = input;
  const far = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
  const calm = (p: Point) => spots.every((s) => far(s, p) >= radius + R.wander);
  const inside = (p: Point) => p.x >= edge.side && p.x <= world.width - edge.side && p.y >= edge.top && p.y <= world.height - edge.bottom;
  const packed = input.packs.flatMap((p) => p.members);
  const out = loose.map((g) => ({ ...g, members: g.members.map((m) => ({ ...m })) }));
  for (const g of out) {
    if (g.members.every(calm)) continue;
    const others = out.filter((o) => o !== g).flatMap((o) => o.members);
    const fits = (dx: number, dy: number, gap: number) => g.members.every((m) => {
      const p = { x: m.x + dx, y: m.y + dy };
      return inside(p) && calm(p) && open(p) && packed.every((o) => far(o, p) >= R.packClear) && others.every((o) => far(o, p) >= gap);
    });
    let best: { dx: number; dy: number; d: number; gap: number } | undefined;
    const reach = Math.ceil(ASIDE_MAX / R.grid) * R.grid;
    // แมพแน่นไม่มีที่ที่ห่างมอนอื่นเท่า gap: ยืนใกล้กันได้เท่าตัวที่เป็นคู่
    for (const gap of [R.gap, R.pairMax]) for (let dy = -reach; dy <= reach; dy += R.grid) for (let dx = -reach; dx <= reach; dx += R.grid) {
      const d = Math.hypot(dx, dy);
      if (d <= ASIDE_MAX && (!best || (gap === best.gap && d < best.d)) && fits(dx, dy, gap)) best = { dx, dy, d, gap };
    }
    if (!best) throw new Error(`${g.id}: ไม่มีที่ว่างให้ขยับออกจากจุดสำรวจ เลือกจุดสำรวจใหม่ใน survey-places.ts`);
    for (const p of [g, ...g.members]) Object.assign(p, { x: p.x + best.dx, y: p.y + best.dy });
  }
  return out;
}
/** ขยับได้ไกลสุดเท่านี้ ชนิดมอนจึงยังอยู่ในถิ่นของมัน */
const ASIDE_MAX = 1600;

/** กรอบห้ามฝูง พิกัดโลก [x0, y0, x1, y1] (FIELD_NO_PACK ใน field-roads.ts) */
export type NoPackBox = readonly [number, number, number, number];

/**
 * (G6.95 รอบ 4) จุดนี้อยู่นอกกรอบห้ามฝูงทุกกรอบ · ขยายกรอบด้วยระยะเดินเล่นของตัวในฝูง (FARM_PACK_WANDER)
 * ตัวที่เดินเล่นรอบจุดของตัวเองจึงไม่ขึ้นไปบนสิ่งของใหญ่ (ท่อส่งน้ำ ตัวเรือ ศาลา) ที่ collision ยังเดินผ่านได้
 */
export function outsideNoPack(boxes: readonly NoPackBox[] = [], pad: number = FARM_PACK_WANDER): (p: Point) => boolean {
  return (p) => boxes.every(([x0, y0, x1, y1]) => p.x < x0 - pad || p.x > x1 + pad || p.y < y0 - pad || p.y > y1 + pad);
}

/**
 * (G6.111) ฝูงของแมพว่าง (wild-crowd.ts): ชนิด เลเวลจากถิ่นที่ตั้งเอง (habitatPick ถิ่น + จุดต่ำสุด low แบบ wildCrowdInput ของ G6.79)
 * เดิม (G6.95) จุดที่วางไว้ตอน G6.79 ราว 100 จุดต่อแมพต้องอยู่ในฝูงครบทุกจุด ฝูงจึงเกินครึ่งของแมพเสมอ
 * ตอนนี้ฝูงวางใหม่ทั้งหมดภายใน PACK_SHARE ที่เหลือเป็นตัวเดี่ยวและคู่ (planLoose) จากถิ่นชุดเดียวกัน ชนิดและช่วงเลเวลต่อโซนจึงเหมือนเดิม
 */
export function wildPackInput(world: { width: number; height: number }, edge: PackPlanInput["edge"], open: (p: Point) => boolean, habitats: readonly FarmOldSite[], low: Point, roads: readonly RoadLine[], rules: PackRules = FARM_PACK_RULES): PackPlanInput {
  const gap = roadGapOf(roads);
  return {
    world,
    edge,
    rules,
    open: (p) => gap(p) >= rules.roadClear && open(p),
    seeds: [],
    kind: kindOf(habitats, low),
    levelAt: (_key, level) => level,
  };
}

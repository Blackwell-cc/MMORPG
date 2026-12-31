// (G6.78 แชมป์ ทีม H 23 ธ.ค. 2026) เจ้าของสั่ง: หลังเฟส 1 ทุกแมพมีมอนพอให้ฟาร์มหลายสิบคน · 6 แมพที่มีมอนของ Codex แล้ว
// จุดเดิมของ Codex (forest-monsters.ts) คงเดิมทุกจุด · จุดเพิ่มอยู่ในรายการนี้แยกต่างหาก คำนวณด้วย tools/farm-crowd-plan.mts
// (ตัววางเดียวกับทุ่งใบอ่อน field-crowd.ts) แล้ววางเป็นค่าตายตัว (ไม่สุ่ม) · ชนิดและเลเวลใช้แถวที่ Codex ทำไว้แล้วเท่านั้น
// (HP ดาเมจ EXP ของดรอปเท่าเดิม) · เกิดใหม่ FARM_CROWD_RESPAWN_MS ทั้งจุดเดิมและจุดเพิ่มของแมพในรายการ
// รอบ 1: ป่าโพรงไม้ บันไดป่า · รอบ 2: หอคอย ค่ายกระโจม กังหันกลางผา ป่ารากอำพัน · แมพเล็ก (หอคอย กังหัน) พื้นโล่งน้อย
// ได้ต่ำกว่า 100 ตัวตามความหนาแน่นเดิม · แมพพื้นโล่งมาก (ค่ายกระโจม รากอำพัน) จำกัดรวมไม่เกิน FARM_MAX_PER_MAP
import type { CollisionWorld } from "../rules/collision.ts";
import type { Point } from "../rules/geometry.ts";
import type { CrowdPlanInput, CrowdRules, CrowdSite } from "./field-crowd.ts";
import { MONSTER_TYPES, type MonsterTypeDef } from "./slime.ts";
import { FARM_PACKS } from "./farm-packs-data.ts";
import { FIELD_LOOSE } from "./field-loose-data.ts";

/** เกิดใหม่ของมอนแมพในรายการ (เดิม 8 วินาทีทุกชนิด) */
// (G6.106 เจ้าของสั่ง 26 ธ.ค. จากผู้เล่นเบต้า) 4 → 7 วินาที และทั้งฝูงรอกลับมาพร้อมกัน (server rooms/pack-return.ts)
// (G6.156 เจ้าของสั่ง 31 ธ.ค. จากผู้เล่น) 7 → 20 วินาที: ตีกองแรกยังไม่หมดก็เกิดใหม่แล้ว
// วัด 6 แบบ (Lv 17–42 · AUTO 2 นาที): มอนเกิดใกล้ตัวระหว่างสู้ 7 วิ 15.5 ตัวต่อนาที · 20 วิ 2.1 · 30 วิ 1.1 · ฆ่าต่อนาทีลดราว 11% และ 17%
export const FARM_CROWD_RESPAWN_MS = 20_000;

/** ความหนาแน่นเป้าหมาย: ทุ่งใบอ่อน G6.76 มีที่วางได้ 6,996 จุด (ตาราง 40 px) ต่อมอน 107 ตัว = ราว 65 จุดต่อตัว */
export const FARM_SPOTS_PER_MONSTER = 65;

/**
 * จำนวนรวมสูงสุดราวนี้ต่อแมพ (เดิม + เพิ่ม) · ทุ่งใบอ่อน 107 ตัวคือจำนวนที่วัดโหลดกับบอท 30 ตัวแล้ว (G6.76)
 * แมพที่พื้นโล่งมาก (ค่ายกระโจม ป่ารากอำพัน) ถ้าใช้ความหนาแน่นทุ่งใบอ่อนจะได้ 176 และ 199 ตัว จึงตั้ง spotsPerMonster
 * ของแมพนั้นให้รวมไม่เกินค่านี้ (มอนห่างกันขึ้นแทน) · แมพเล็กที่ได้น้อยกว่า ใช้ความหนาแน่นเดิม ยอมจำนวนน้อยลง
 */
export const FARM_MAX_PER_MAP = 110;

/** กติกาเดียวกับทุ่งใบอ่อน ต่างกันแค่ขอบแมพ (แต่ละแมพมีแถบป่าหรือหน้าผาไม่เท่ากัน) */
export const FARM_BASE_RULES: Omit<CrowdRules, "edge"> = {
  cellW: 960,
  cellH: 720,
  canopy: { minHeight: 200, halfWidth: 0.33, up: 0.9, down: 30 },
  clearance: 52,
  spawnSafe: 430,
  gateSafe: 380,
  minSpacing: 160,
  walkableSpots: 12,
};

export interface FarmCrowdMap {
  /** ประตูจากแมพเลเวลต่ำกว่า: เดินถึงนับจากจุดโผล่ของประตูนี้ */
  entrance: string;
  rules: CrowdRules;
  /** ที่วางได้ต่อมอน 1 ตัว (ไม่ใส่ = FARM_SPOTS_PER_MONSTER) · ตั้งเฉพาะแมพที่ต้องจำกัดรวมไม่เกิน FARM_MAX_PER_MAP */
  spotsPerMonster?: number;
  sites: readonly CrowdSite[];
  /**
   * (G6.83 แชมป์ ทีม H 23 ธ.ค.) จุดเดิมของ Codex ที่วางแล้วทับมอนตัวอื่น ย้ายไปจุดว่างที่ใกล้ที่สุดตามกติกาจุดเพิ่ม
   * (ตาราง 40 px · openGround · ห่างมอนทุกตัวอย่างน้อย minSpacing) · รหัสในห้อง → บ้านใหม่ · ใช้เมื่อเปิดแมพฟาร์มเท่านั้น
   * ตัววางจุดเพิ่ม (tools/farm-crowd-plan.mts) ยังใช้ตำแหน่งที่ planYoungleaf วาง จุดเพิ่มจึงไม่เปลี่ยน
   */
  moved?: Readonly<Record<string, Point>>;
  /**
   * (G6.95) มอนเป็นฝูง (farm-packs-data.ts): sites = ตัวใหม่ของฝูง · moved = จุดเดิมของ Codex ทุกตัวย้ายเข้าฝูง (รหัส ชนิด เลเวลเดิม)
   * มอนทุกตัวของแมพเดินเล่นไม่เกิน FARM_PACK_WANDER (ฝูงไม่แตก) · จุดเพิ่มแบบเดิม (tools/farm-crowd-plan.mts) ไม่ใช้กับแมพนี้แล้ว
   */
  packed?: boolean;
}

/** (G6.95) มอนในฝูงเดินเล่นห่างบ้านไม่เกินนี้ (เดิม 90–100) · ระยะห่างฝูงและห่างถนนใน farm-packs.ts คิดจากค่านี้ */
export const FARM_PACK_WANDER = 40;

/** (G6.100) ตัวเดี่ยวและคู่นอกทุ่งเดินเล่นห่างบ้านไม่เกินนี้ (กว้างกว่าฝูง ให้ดูมีชีวิต) · ระยะห่างฝูงของตัวเดี่ยวใน farm-packs.ts คิดจากค่านี้ */
export const LOOSE_WANDER = 120;

/** (G6.100) ตัวเดี่ยวและคู่ของแมพนี้ (field-loose-data.ts ที่ tools/map-packs-plan.mts คำนวณ) เรียงตามกลุ่ม · แมพที่ไม่มี = [] */
export function looseSitesOf(mapId: string): CrowdSite[] {
  return (FIELD_LOOSE[mapId] ?? []).flatMap((g) => g.members);
}

/** (G6.100) ค่ามอนในห้องของตัวเดี่ยวและคู่: เดินเล่น wander (ไม่ขึ้นกับค่าของชนิด) · loose = ไม่เรียกเพื่อน ไม่ไปช่วย */
export function looseDef(def: MonsterTypeDef, wander: number = LOOSE_WANDER): MonsterTypeDef {
  return { ...def, wanderRadius: wander, loose: true };
}

/** (G6.95) แมพที่จัดฝูงแล้ว: ตัวใหม่ของฝูง = sites · จุดเดิมของ Codex ย้ายเข้าฝูง = moved (แทนจุดเพิ่มและการย้ายแบบ G6.78 G6.83) */
function packed(mapId: string, base: Omit<FarmCrowdMap, "sites">): FarmCrowdMap {
  // ยังไม่มีฝูง (เครื่องมือกำลังคำนวณครั้งแรก) = ไม่มีตัวใหม่ · farm-packs.test.ts ตรวจว่าทุกแมพที่จัดฝูงมีฝูงครบ
  const members = (FARM_PACKS[mapId] ?? []).flatMap((p) => p.members);
  const isNew = (id: string) => /^x\d+$/.test(id);
  return {
    ...base,
    sites: members.filter((m) => isNew(m.id)),
    moved: Object.fromEntries(members.filter((m) => !isNew(m.id)).map((m) => [m.id, { x: m.x, y: m.y }])),
    packed: true,
  };
}

/** จุดเดิมของ Codex หลังวางในห้อง (planYoungleaf) พร้อมชนิดและเลเวล · ใช้เลือกชนิดและเลเวลของจุดเพิ่ม */
export interface FarmOldSite extends Point {
  key: string;
  level: number;
}

/** เลือกชนิดและเลเวลของจุดเพิ่ม (ค่าตั้งต้นที่หัวหน้าให้ 23 ธ.ค.: มอนอยู่ใกล้ถิ่นของตัวเอง · เลเวลไล่ขึ้นตามระยะจากประตูเลเวลต่ำ) */
export const FARM_PICK = {
  /** ชนิด: ถิ่น (ค่าเฉลี่ยตำแหน่งจุดเดิมของชนิดนั้น) ที่ห่างจากถิ่นที่ใกล้สุดไม่เกินเท่านี้ เลือกชนิดที่มีจุดเพิ่มน้อยสุด */
  habitatSlackPx: 450,
  /** เลเวล: ใกล้จุดเดิมชนิดเดียวกันกว่า blendFromPx ใช้ค่าเฉลี่ยถ่วงระยะของจุดเดิม · ค่อยๆ เปลี่ยนเป็นตามระยะจากประตูภายใน blendOverPx */
  blendFromPx: 300,
  blendOverPx: 600,
} as const;

/**
 * ข้อมูลเข้าตัววาง (planCrowd) ของแมพในรายการ · tools/farm-crowd-plan.mts และการทดสอบใช้ตัวนี้
 * จำนวน: ช่องละ ที่วางได้ ÷ spotsPerMonster (ค่าตั้งต้น FARM_SPOTS_PER_MONSTER · ปัด อย่างน้อย 1 ตัวต่อช่องที่เดินถึง) นับรวมจุดเดิม
 * ชนิด: ถิ่นที่ใกล้ (FARM_PICK.habitatSlackPx) ชนิดที่ได้จุดเพิ่มน้อยสุดก่อน (เท่ากันเลือกถิ่นที่ใกล้กว่า)
 * เลเวล: ตามระยะจากจุดโผล่ประตูเลเวลต่ำ (entrance) เทียบช่วงระยะของจุดเดิมทั้งแมพ แปลงเป็นช่วงเลเวลของชนิดนั้น
 * ใกล้จุดเดิมชนิดเดียวกันใช้ค่าเฉลี่ยถ่วงระยะ (1/d²) ของจุดเดิมแทน จึงต่อกับเลเวลที่ Codex วางไว้ · อยู่ในช่วงเลเวลของชนิดเสมอ
 * pick นับจำนวนต่อชนิดตามลำดับที่วาง: สร้างใหม่ทุกครั้งที่วาง
 */
export function farmCrowdInput(world: Pick<CollisionWorld, "width" | "height">, rules: CrowdRules, open: (p: Point) => boolean, old: readonly FarmOldSite[], entrance: Point, spotsPerMonster: number = FARM_SPOTS_PER_MONSTER): CrowdPlanInput {
  return { world, rules, open, old, want: (_c, _r, spots) => Math.max(1, Math.round(spots / spotsPerMonster)), pick: habitatPick(old, entrance) };
}

/**
 * (G6.79) ตัวเลือกชนิดและเลเวลของ farmCrowdInput แยกออกมาให้แมพว่าง (wild-crowd.ts) ใช้ถิ่นที่ตั้งเองแทนจุดเดิมของ Codex
 * ผลเท่าเดิมทุกจุด (farm-crowd.test.ts รันตัววางใหม่เทียบรายการทุกแมพ) · สร้างใหม่ทุกครั้งที่วาง (นับจำนวนต่อชนิด)
 */
export function habitatPick(old: readonly FarmOldSite[], entrance: Point): (p: Point) => { key: string; level: number } {
  const P = FARM_PICK;
  const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
  const keys = [...new Set(old.map((o) => o.key))];
  const habitat = new Map(keys.map((key) => {
    const own = old.filter((o) => o.key === key);
    const levels = own.map((o) => o.level);
    return [key, { own, lo: Math.min(...levels), hi: Math.max(...levels), x: own.reduce((t, o) => t + o.x, 0) / own.length, y: own.reduce((t, o) => t + o.y, 0) / own.length }];
  }));
  const reach = old.map((o) => dist(o, entrance));
  const [d0, d1] = [Math.min(...reach), Math.max(...reach)];
  const placed = new Map<string, number>(keys.map((k) => [k, 0]));
  const pick = (p: Point): { key: string; level: number } => {
    const near = Math.min(...keys.map((k) => dist(p, habitat.get(k)!)));
    const key = keys
      .filter((k) => dist(p, habitat.get(k)!) <= near + P.habitatSlackPx)
      .sort((a, b) => placed.get(a)! - placed.get(b)! || dist(p, habitat.get(a)!) - dist(p, habitat.get(b)!))[0]!;
    placed.set(key, placed.get(key)! + 1);
    const h = habitat.get(key)!;
    const t = Math.min(1, Math.max(0, (dist(p, entrance) - d0) / Math.max(1, d1 - d0)));
    const byEntrance = h.lo + t * (h.hi - h.lo);
    let wsum = 0;
    let lsum = 0;
    let nearest = Infinity;
    for (const o of h.own) {
      const d = Math.max(1, dist(p, o));
      nearest = Math.min(nearest, d);
      wsum += 1 / (d * d);
      lsum += o.level / (d * d);
    }
    const blend = Math.min(1, Math.max(0, (nearest - P.blendFromPx) / P.blendOverPx));
    return { key, level: Math.min(h.hi, Math.max(h.lo, Math.round((1 - blend) * (lsum / wsum) + blend * byEntrance))) };
  };
  return pick;
}

/** ชนิดมอนของจุดเพิ่ม: แถวเดียวกับจุดเดิมของ Codex (hollow.<ชนิด>.<เลเวล>) · respawnMs ส่งมาได้ */
export function farmSiteDef(site: Pick<CrowdSite, "key" | "level">, respawnMs?: number): MonsterTypeDef {
  const def = MONSTER_TYPES[`hollow.${site.key}.${site.level}`];
  if (!def) throw new Error(`ไม่มีชนิดมอน hollow.${site.key}.${site.level}`);
  return respawnMs === undefined ? def : { ...def, respawnMs };
}

/** แมพที่มีจุดเพิ่มแล้ว (รหัสแมพ → ประตูเข้า กติกา จุดเพิ่ม) */
export const FARM_CROWD: Readonly<Record<string, FarmCrowdMap>> = {
  // (G6.95) รอบ 1 จัดฝูงแล้ว: ป่าโพรงไม้ บันไดป่า หอคอย (จุดเพิ่มแบบ G6.78 เดิม 67 60 20 จุด แทนด้วยตัวใหม่ของฝูง)
  "hollowwood-01": packed("hollowwood-01", { entrance: "meadow-hollow", rules: { ...FARM_BASE_RULES, edge: { top: 520, bottom: 440, side: 400 } } }),
  "forest-stairs-01": packed("forest-stairs-01", { entrance: "moss-pass", rules: { ...FARM_BASE_RULES, edge: { top: 400, bottom: 440, side: 440 } } }),
  "watchtower-01": packed("watchtower-01", {
    entrance: "north-bridge",
    // ใต้พุ่มต้นสนแคระมุมบนขวา (ภาพกว้างกว่ากติกาใต้ของสูง)
    rules: { ...FARM_BASE_RULES, edge: { top: 330, bottom: 300, side: 330 }, avoid: [{ x0: 3670, y0: 150, x1: 4250, y1: 580 }] },
  }),
  // (G6.95) รอบ 2: ค่ายกระโจม กังหันลม ป่ารากอำพัน (จุดเพิ่มแบบ G6.78 เดิม 72 24 72 จุด แทนด้วยตัวใหม่ของฝูง)
  "caravan-camp-01": packed("caravan-camp-01", {
    entrance: "tower-road",
    // มุมล่างซ้ายและมุมบนขวาเป็นป่าทึบลึกกว่าแถบขอบ
    rules: {
      ...FARM_BASE_RULES,
      edge: { top: 560, bottom: 600, side: 560 },
      avoid: [
        { x0: 0, y0: 3420, x1: 1000, y1: 4617 },
        { x0: 7520, y0: 0, x1: 8208, y1: 860 },
      ],
    },
  }),
  "windmill-bluff-01": packed("windmill-bluff-01", {
    entrance: "camp-pass",
    // ป่าทึบมุมบนซ้ายและบนขวา · ใบกังหัน · หน้าผาแดงแนวเฉียงมุมล่างขวา (เดินได้ แต่ภาพเป็นหิน) · ขอบล่างเป็นแถวหน้าผา
    rules: {
      ...FARM_BASE_RULES,
      edge: { top: 350, bottom: 430, side: 350 },
      avoid: [
        { x0: 0, y0: 0, x1: 700, y1: 560 },
        { x0: 4400, y0: 0, x1: 5136, y1: 800 },
        { x0: 2730, y0: 750, x1: 3370, y1: 1530 },
        { x0: 4650, y0: 1600, x1: 5136, y1: 2889 },
        { x0: 4520, y0: 1870, x1: 5136, y1: 2889 },
        { x0: 4170, y0: 2350, x1: 5136, y1: 2889 },
      ],
    },
  }),
  // (G6.83 เดิม) ภูตรากหัวใจ Lv 41 ตัวที่ 2 ย้ายห่างจุดเกิด · จัดฝูงแล้วทุกตัวของ Codex ย้ายเข้าฝูง (ห่างจุดเกิดผู้เล่น spawnSafe 430 ของกติกา)
  "amber-root-01": packed("amber-root-01", { entrance: "mill-bridge", rules: { ...FARM_BASE_RULES, edge: { top: 570, bottom: 720, side: 660 } } }),
};

/**
 * จุดเพิ่มของแมพนี้เป็นมอนในห้อง (รหัส <typeId>-x1 …) เกิดใหม่ FARM_CROWD_RESPAWN_MS · แมพที่ไม่อยู่ในรายการ = []
 * (G6.100) แมพที่จัดฝูงแล้ว: ต่อด้วยตัวเดี่ยวและคู่ของ field-loose-data.ts (รหัส <typeId>-l1 … · looseDef)
 */
export function farmCrowdPlans(mapId: string): { id: string; def: MonsterTypeDef; home: Point }[] {
  const map = FARM_CROWD[mapId];
  if (!map) return [];
  const loose = map.packed ? looseSitesOf(mapId) : [];
  return [
    ...map.sites.map((site) => {
      const def = farmPackDef(mapId, farmSiteDef(site, FARM_CROWD_RESPAWN_MS));
      return { id: `${def.typeId}-${site.id}`, def, home: { x: site.x, y: site.y } };
    }),
    ...loose.map((site) => {
      const def = looseDef(farmSiteDef(site, FARM_CROWD_RESPAWN_MS));
      return { id: `${def.typeId}-${site.id}`, def, home: { x: site.x, y: site.y } };
    }),
  ];
}

/**
 * ค่ามอนในห้องของแมพฟาร์ม: เกิดใหม่ FARM_CROWD_RESPAWN_MS · (G6.95) แมพที่จัดฝูงแล้วเดินเล่นไม่เกิน FARM_PACK_WANDER
 * ห้องใช้กับจุดเดิมของ Codex (farmCrowdPlans ใช้กับตัวใหม่) · ค่าอื่น (HP ดาเมจ EXP ของดรอป) เท่าเดิม
 */
export function farmPackDef(mapId: string, def: MonsterTypeDef): MonsterTypeDef {
  const out = { ...def, respawnMs: FARM_CROWD_RESPAWN_MS };
  return FARM_CROWD[mapId]?.packed ? { ...out, wanderRadius: Math.min(def.wanderRadius, FARM_PACK_WANDER) } : out;
}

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

/** เกิดใหม่ของมอนแมพในรายการ (เดิม 8 วินาทีทุกชนิด) */
export const FARM_CROWD_RESPAWN_MS = 4000;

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

// สร้างด้วย tools/farm-crowd-plan.mts caravan-camp-01 (2026-12-23 · จุดเดิมของ Codex 38 จุด · ที่วางได้ร่วมทุกชุดสวิตช์)
const CAMP_EXTRA_SITES: readonly CrowdSite[] = [
  { id: "x1", key: "camp-undertow", level: 27, x: 680, y: 560 },
  { id: "x2", key: "camp-undertow", level: 27, x: 1760, y: 560 },
  { id: "x3", key: "camp-coal-pot", level: 29, x: 2840, y: 600 },
  { id: "x4", key: "camp-coal-pot", level: 29, x: 3720, y: 680 },
  { id: "x5", key: "camp-coal-pot", level: 29, x: 4640, y: 560 },
  { id: "x6", key: "camp-gale-wheel", level: 31, x: 5680, y: 560 },
  { id: "x7", key: "camp-gale-wheel", level: 31, x: 6640, y: 560 },
  { id: "x8", key: "camp-gale-wheel", level: 31, x: 7480, y: 560 },
  { id: "x9", key: "camp-undertow", level: 27, x: 920, y: 1040 },
  { id: "x10", key: "camp-undertow", level: 27, x: 2240, y: 720 },
  { id: "x11", key: "camp-undertow", level: 27, x: 2560, y: 1120 },
  { id: "x12", key: "camp-undertow", level: 27, x: 3280, y: 840 },
  { id: "x13", key: "camp-coal-pot", level: 29, x: 3600, y: 1240 },
  { id: "x14", key: "camp-undertow", level: 27, x: 3120, y: 1320 },
  { id: "x15", key: "camp-coal-pot", level: 29, x: 4280, y: 1400 },
  { id: "x16", key: "camp-gale-wheel", level: 30, x: 5160, y: 720 },
  { id: "x17", key: "camp-gale-wheel", level: 30, x: 5160, y: 1240 },
  { id: "x18", key: "camp-gale-wheel", level: 30, x: 5720, y: 1400 },
  { id: "x19", key: "camp-gale-wheel", level: 31, x: 7040, y: 840 },
  { id: "x20", key: "camp-gale-wheel", level: 31, x: 7640, y: 920 },
  { id: "x21", key: "camp-gale-wheel", level: 31, x: 7360, y: 1200 },
  { id: "x22", key: "camp-provision-rat", level: 26, x: 560, y: 1440 },
  { id: "x23", key: "camp-undertow", level: 27, x: 2720, y: 1680 },
  { id: "x24", key: "camp-provision-rat", level: 26, x: 2400, y: 2120 },
  { id: "x25", key: "camp-coal-pot", level: 29, x: 3840, y: 1680 },
  { id: "x26", key: "camp-coal-pot", level: 29, x: 4760, y: 2000 },
  { id: "x27", key: "camp-coal-pot", level: 29, x: 4800, y: 1520 },
  { id: "x28", key: "camp-gale-wheel", level: 30, x: 5640, y: 1760 },
  { id: "x29", key: "camp-gale-wheel", level: 30, x: 5280, y: 1800 },
  { id: "x30", key: "camp-gale-wheel", level: 30, x: 5760, y: 2120 },
  { id: "x31", key: "camp-gale-wheel", level: 31, x: 7640, y: 1800 },
  { id: "x32", key: "camp-provision-rat", level: 26, x: 560, y: 2840 },
  { id: "x33", key: "camp-provision-rat", level: 27, x: 1920, y: 2160 },
  { id: "x34", key: "camp-coal-pot", level: 29, x: 2800, y: 2240 },
  { id: "x35", key: "camp-provision-rat", level: 27, x: 1960, y: 2600 },
  { id: "x36", key: "camp-pollen-maw", level: 28, x: 2680, y: 2640 },
  { id: "x37", key: "camp-coal-pot", level: 29, x: 4760, y: 2760 },
  { id: "x38", key: "camp-coal-pot", level: 29, x: 4080, y: 2840 },
  { id: "x39", key: "camp-coal-pot", level: 29, x: 4840, y: 2360 },
  { id: "x40", key: "camp-coal-pot", level: 29, x: 5240, y: 2400 },
  { id: "x41", key: "camp-gale-wheel", level: 30, x: 5680, y: 2600 },
  { id: "x42", key: "camp-coal-pot", level: 29, x: 5120, y: 2720 },
  { id: "x43", key: "camp-gale-wheel", level: 30, x: 6240, y: 2240 },
  { id: "x44", key: "camp-red-bluff-bison", level: 31, x: 6640, y: 2800 },
  { id: "x45", key: "camp-red-bluff-bison", level: 32, x: 6080, y: 2840 },
  { id: "x46", key: "camp-red-bluff-bison", level: 32, x: 6720, y: 2360 },
  { id: "x47", key: "camp-red-bluff-bison", level: 32, x: 7640, y: 2680 },
  { id: "x48", key: "camp-pollen-maw", level: 27, x: 640, y: 3400 },
  { id: "x49", key: "camp-provision-rat", level: 26, x: 1400, y: 3120 },
  { id: "x50", key: "camp-provision-rat", level: 26, x: 1120, y: 3560 },
  { id: "x51", key: "camp-pollen-maw", level: 28, x: 3160, y: 2960 },
  { id: "x52", key: "camp-pollen-maw", level: 28, x: 3640, y: 3280 },
  { id: "x53", key: "camp-coal-pot", level: 29, x: 4440, y: 3000 },
  { id: "x54", key: "camp-coal-pot", level: 29, x: 4560, y: 3360 },
  { id: "x55", key: "camp-red-bluff-bison", level: 31, x: 5400, y: 2960 },
  { id: "x56", key: "camp-coal-pot", level: 29, x: 4960, y: 3160 },
  { id: "x57", key: "camp-red-bluff-bison", level: 31, x: 5720, y: 3200 },
  { id: "x58", key: "camp-red-bluff-bison", level: 31, x: 6680, y: 3080 },
  { id: "x59", key: "camp-red-bluff-bison", level: 31, x: 6400, y: 3160 },
  { id: "x60", key: "camp-red-bluff-bison", level: 32, x: 6080, y: 3320 },
  { id: "x61", key: "camp-red-bluff-bison", level: 31, x: 6680, y: 3480 },
  { id: "x62", key: "camp-pollen-maw", level: 27, x: 1440, y: 4000 },
  { id: "x63", key: "camp-pollen-maw", level: 28, x: 2000, y: 3920 },
  { id: "x64", key: "camp-pollen-maw", level: 28, x: 2840, y: 4000 },
  { id: "x65", key: "camp-pollen-maw", level: 28, x: 3200, y: 3600 },
  { id: "x66", key: "camp-pollen-maw", level: 28, x: 3720, y: 3720 },
  { id: "x67", key: "camp-red-bluff-bison", level: 31, x: 4760, y: 4000 },
  { id: "x68", key: "camp-red-bluff-bison", level: 31, x: 5160, y: 3600 },
  { id: "x69", key: "camp-red-bluff-bison", level: 32, x: 5720, y: 3600 },
  { id: "x70", key: "camp-red-bluff-bison", level: 32, x: 6320, y: 3600 },
  { id: "x71", key: "camp-red-bluff-bison", level: 32, x: 6000, y: 4000 },
  { id: "x72", key: "camp-red-bluff-bison", level: 32, x: 6720, y: 4000 },
];
// ต่อช่อง (เดิม+เพิ่ม · ~ = เดินไม่ถึง) รวม 38+72 = 110
// row 0:   0+1   0+1   0+1   0+1   0+1   0+1   0+1   0+1  ~0+0
// row 1:   0+1   3+0   1+2   0+3   0+1   0+3   3+0   0+3  ~0+0
// row 2:   0+1   6+0   1+2   3+0   0+2   0+3   2+1   1+1  ~0+0
// row 3:   0+1   3+0   0+4   3+0   0+2   0+4   0+3   0+2  ~0+0
// row 4:   0+1   0+2   6+0   0+2   0+2   0+3   0+4   6+0  ~0+0
// row 5:  ~0+0   0+1   0+2   0+2   0+1   0+2   0+2   0+1  ~0+0
// row 6:  ~0+0  ~0+0  ~0+0  ~0+0  ~0+0  ~0+0  ~0+0  ~0+0  ~0+0
// เพิ่มตามชนิด: camp-coal-pot Lv29×17, camp-gale-wheel Lv30×8, camp-gale-wheel Lv31×7, camp-pollen-maw Lv27×2, camp-pollen-maw Lv28×7, camp-provision-rat Lv26×5, camp-provision-rat Lv27×2, camp-red-bluff-bison Lv31×8, camp-red-bluff-bison Lv32×8, camp-undertow Lv27×8
// สร้างด้วย tools/farm-crowd-plan.mts windmill-bluff-01 (2026-12-23 · จุดเดิมของ Codex 38 จุด · ที่วางได้ร่วมทุกชุดสวิตช์)
const MILL_EXTRA_SITES: readonly CrowdSite[] = [
  { id: "x1", key: "mill-samara-scorpion", level: 32, x: 350, y: 590 },
  { id: "x2", key: "mill-samara-scorpion", level: 33, x: 2150, y: 550 },
  { id: "x3", key: "mill-dew-lynx", level: 35, x: 3870, y: 350 },
  { id: "x4", key: "mill-flour-mimic", level: 31, x: 350, y: 1070 },
  { id: "x5", key: "mill-flour-mimic", level: 32, x: 2070, y: 1190 },
  { id: "x6", key: "mill-flour-mimic", level: 31, x: 350, y: 2150 },
  { id: "x7", key: "mill-samara-scorpion", level: 33, x: 1830, y: 1470 },
  { id: "x8", key: "mill-flour-mimic", level: 32, x: 1350, y: 1830 },
  { id: "x9", key: "mill-samara-scorpion", level: 32, x: 1750, y: 1830 },
  { id: "x10", key: "mill-flour-mimic", level: 32, x: 990, y: 1870 },
  { id: "x11", key: "mill-flour-mimic", level: 32, x: 1550, y: 2070 },
  { id: "x12", key: "mill-samara-scorpion", level: 33, x: 1870, y: 2150 },
  { id: "x13", key: "mill-mill-fist", level: 36, x: 2790, y: 1790 },
  { id: "x14", key: "mill-mill-fist", level: 36, x: 2230, y: 2150 },
  { id: "x15", key: "mill-wind-kite", level: 34, x: 4230, y: 1510 },
  { id: "x16", key: "mill-wind-kite", level: 35, x: 4630, y: 1710 },
  { id: "x17", key: "mill-shale-gecko", level: 34, x: 4310, y: 1870 },
  { id: "x18", key: "mill-mill-fist", level: 36, x: 4030, y: 1950 },
  { id: "x19", key: "mill-shale-gecko", level: 34, x: 4510, y: 2150 },
  { id: "x20", key: "mill-flour-mimic", level: 31, x: 590, y: 2430 },
  { id: "x21", key: "mill-flour-mimic", level: 31, x: 950, y: 2430 },
  { id: "x22", key: "mill-flour-mimic", level: 31, x: 1270, y: 2190 },
  { id: "x23", key: "mill-flour-mimic", level: 32, x: 1630, y: 2430 },
  { id: "x24", key: "mill-shale-gecko", level: 33, x: 4190, y: 2190 },
];
// ต่อช่อง (เดิม+เพิ่ม · ~ = เดินไม่ถึง) รวม 38+24 = 62
// row 0:   0+1   3+0   0+1   3+0   0+1  ~0+0
// row 1:   1+1   8+0   0+1   3+0   6+0  ~0+0
// row 2:   0+1   0+6   0+2   6+0   0+5  ~0+0
// row 3:   0+2   0+2  ~0+0   8+0   0+1  ~0+0
// row 4:  ~0+0  ~0+0  ~0+0  ~0+0  ~0+0  ~0+0
// เพิ่มตามชนิด: mill-dew-lynx Lv35×1, mill-flour-mimic Lv31×5, mill-flour-mimic Lv32×5, mill-mill-fist Lv36×3, mill-samara-scorpion Lv32×2, mill-samara-scorpion Lv33×3, mill-shale-gecko Lv33×1, mill-shale-gecko Lv34×2, mill-wind-kite Lv34×1, mill-wind-kite Lv35×1
// สร้างด้วย tools/farm-crowd-plan.mts amber-root-01 (2026-12-23 · จุดเดิมของ Codex 38 จุด · ที่วางได้ร่วมทุกชุดสวิตช์)
const AMBER_EXTRA_SITES: readonly CrowdSite[] = [
  { id: "x1", key: "grove-cinder-stag", level: 41, x: 660, y: 610 },
  { id: "x2", key: "grove-cinder-stag", level: 41, x: 1340, y: 570 },
  { id: "x3", key: "grove-cinder-stag", level: 41, x: 2180, y: 570 },
  { id: "x4", key: "grove-cinder-stag", level: 41, x: 2900, y: 690 },
  { id: "x5", key: "grove-heartroot-wraith", level: 42, x: 3860, y: 570 },
  { id: "x6", key: "grove-heartroot-wraith", level: 42, x: 4900, y: 690 },
  { id: "x7", key: "grove-birch-whistler", level: 40, x: 5980, y: 570 },
  { id: "x8", key: "grove-birch-whistler", level: 40, x: 6860, y: 570 },
  { id: "x9", key: "grove-cinder-stag", level: 40, x: 820, y: 1210 },
  { id: "x10", key: "grove-cinder-stag", level: 41, x: 2540, y: 770 },
  { id: "x11", key: "grove-cinder-stag", level: 40, x: 1980, y: 890 },
  { id: "x12", key: "grove-cinder-stag", level: 40, x: 2340, y: 1090 },
  { id: "x13", key: "grove-heartroot-wraith", level: 41, x: 3420, y: 930 },
  { id: "x14", key: "grove-cinder-stag", level: 40, x: 2940, y: 1090 },
  { id: "x15", key: "grove-heartroot-wraith", level: 41, x: 4020, y: 1090 },
  { id: "x16", key: "grove-heartroot-wraith", level: 41, x: 4620, y: 1410 },
  { id: "x17", key: "grove-birch-whistler", level: 39, x: 5460, y: 890 },
  { id: "x18", key: "grove-birch-whistler", level: 39, x: 5180, y: 1410 },
  { id: "x19", key: "grove-birch-whistler", level: 39, x: 5780, y: 1410 },
  { id: "x20", key: "grove-birch-whistler", level: 40, x: 7740, y: 730 },
  { id: "x21", key: "grove-cinder-stag", level: 41, x: 700, y: 1850 },
  { id: "x22", key: "grove-cinder-stag", level: 40, x: 1220, y: 1810 },
  { id: "x23", key: "grove-cinder-stag", level: 40, x: 1900, y: 1890 },
  { id: "x24", key: "grove-cinder-stag", level: 40, x: 2500, y: 1610 },
  { id: "x25", key: "grove-cinder-stag", level: 40, x: 2860, y: 1730 },
  { id: "x26", key: "grove-cinder-stag", level: 40, x: 2460, y: 2090 },
  { id: "x27", key: "grove-cinder-stag", level: 40, x: 3140, y: 1450 },
  { id: "x28", key: "grove-heartroot-wraith", level: 41, x: 2940, y: 2130 },
  { id: "x29", key: "grove-heartroot-wraith", level: 41, x: 3860, y: 1570 },
  { id: "x30", key: "grove-birch-whistler", level: 39, x: 5500, y: 1730 },
  { id: "x31", key: "grove-heartroot-wraith", level: 41, x: 4900, y: 1930 },
  { id: "x32", key: "grove-heartroot-wraith", level: 41, x: 5460, y: 2130 },
  { id: "x33", key: "grove-birch-whistler", level: 39, x: 6180, y: 1730 },
  { id: "x34", key: "grove-timber-sawyer", level: 38, x: 6700, y: 2010 },
  { id: "x35", key: "grove-timber-sawyer", level: 39, x: 7740, y: 1770 },
  { id: "x36", key: "grove-goldfish-bell", level: 38, x: 660, y: 2730 },
  { id: "x37", key: "grove-cinder-stag", level: 40, x: 1580, y: 2170 },
  { id: "x38", key: "grove-goldfish-bell", level: 37, x: 2060, y: 2450 },
  { id: "x39", key: "grove-goldfish-bell", level: 37, x: 2700, y: 2490 },
  { id: "x40", key: "grove-goldfish-bell", level: 37, x: 2180, y: 2850 },
  { id: "x41", key: "grove-heartroot-wraith", level: 40, x: 3660, y: 2290 },
  { id: "x42", key: "grove-heartroot-wraith", level: 40, x: 3260, y: 2490 },
  { id: "x43", key: "grove-heartroot-wraith", level: 40, x: 3620, y: 2690 },
  { id: "x44", key: "grove-heartroot-wraith", level: 41, x: 5100, y: 2290 },
  { id: "x45", key: "grove-heartroot-wraith", level: 41, x: 5340, y: 2650 },
  { id: "x46", key: "grove-timber-sawyer", level: 38, x: 6300, y: 2250 },
  { id: "x47", key: "grove-timber-sawyer", level: 38, x: 5860, y: 2410 },
  { id: "x48", key: "grove-timber-sawyer", level: 38, x: 6260, y: 2770 },
  { id: "x49", key: "grove-timber-sawyer", level: 38, x: 7740, y: 2170 },
  { id: "x50", key: "grove-goldfish-bell", level: 37, x: 940, y: 3370 },
  { id: "x51", key: "grove-goldfish-bell", level: 37, x: 1780, y: 2890 },
  { id: "x52", key: "grove-goldfish-bell", level: 37, x: 2580, y: 2890 },
  { id: "x53", key: "grove-goldfish-bell", level: 37, x: 2300, y: 3410 },
  { id: "x54", key: "grove-goldfish-bell", level: 36, x: 3220, y: 2930 },
  { id: "x55", key: "grove-goldfish-bell", level: 36, x: 2900, y: 3170 },
  { id: "x56", key: "grove-heartroot-wraith", level: 40, x: 3540, y: 3410 },
  { id: "x57", key: "grove-heartroot-wraith", level: 40, x: 3860, y: 3010 },
  { id: "x58", key: "grove-heartroot-wraith", level: 40, x: 4740, y: 3570 },
  { id: "x59", key: "grove-heartroot-wraith", level: 41, x: 4820, y: 3170 },
  { id: "x60", key: "grove-heartroot-wraith", level: 40, x: 5260, y: 3210 },
  { id: "x61", key: "grove-heartroot-wraith", level: 40, x: 5140, y: 3570 },
  { id: "x62", key: "grove-amber-cleft", level: 37, x: 5780, y: 2890 },
  { id: "x63", key: "grove-amber-cleft", level: 37, x: 5860, y: 3490 },
  { id: "x64", key: "grove-amber-cleft", level: 38, x: 6740, y: 2930 },
  { id: "x65", key: "grove-timber-sawyer", level: 38, x: 7300, y: 3250 },
  { id: "x66", key: "grove-amber-cleft", level: 39, x: 7740, y: 3530 },
  { id: "x67", key: "grove-goldfish-bell", level: 38, x: 660, y: 4010 },
  { id: "x68", key: "grove-goldfish-bell", level: 37, x: 2500, y: 4010 },
  { id: "x69", key: "grove-goldfish-bell", level: 36, x: 2900, y: 3610 },
  { id: "x70", key: "grove-heartroot-wraith", level: 40, x: 3860, y: 3890 },
  { id: "x71", key: "grove-amber-cleft", level: 36, x: 5020, y: 4010 },
  { id: "x72", key: "grove-amber-cleft", level: 36, x: 5540, y: 4010 },
];
// ต่อช่อง (เดิม+เพิ่ม · ~ = เดินไม่ถึง) รวม 38+72 = 110
// row 0:   0+1   0+1   0+1   0+1   0+1   0+1   0+1   0+1  ~0+0
// row 1:   0+1   6+0   0+3   0+2   0+2   0+2   1+1   2+0   0+1
// row 2:   0+1   0+2   0+3   0+2   0+1   0+3   1+2   2+0   0+1
// row 3:   0+1   0+1   0+3   0+3   5+0   1+2   0+3   6+0   0+1
// row 4:   0+1   0+1   0+2   0+3   0+2   0+3   0+2   0+2   0+1
// row 5:   0+1   5+0   1+1   0+1   0+1   0+2   4+0   4+0  ~0+0
// row 6:  ~0+0  ~0+0  ~0+0  ~0+0  ~0+0  ~0+0  ~0+0  ~0+0  ~0+0
// เพิ่มตามชนิด: grove-amber-cleft Lv36×2, grove-amber-cleft Lv37×2, grove-amber-cleft Lv38×1, grove-amber-cleft Lv39×1, grove-birch-whistler Lv39×5, grove-birch-whistler Lv40×3, grove-cinder-stag Lv40×11, grove-cinder-stag Lv41×6, grove-goldfish-bell Lv36×3, grove-goldfish-bell Lv37×8, grove-goldfish-bell Lv38×2, grove-heartroot-wraith Lv40×9, grove-heartroot-wraith Lv41×10, grove-heartroot-wraith Lv42×2, grove-timber-sawyer Lv38×6, grove-timber-sawyer Lv39×1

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
  "caravan-camp-01": {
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
    spotsPerMonster: 115,
    sites: CAMP_EXTRA_SITES,
  },
  "windmill-bluff-01": {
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
    sites: MILL_EXTRA_SITES,
  },
  "amber-root-01": {
    entrance: "mill-bridge",
    rules: { ...FARM_BASE_RULES, edge: { top: 570, bottom: 720, side: 660 } },
    spotsPerMonster: 153,
    sites: AMBER_EXTRA_SITES,
    // (G6.83) ภูตรากหัวใจ Lv 40 ตัวที่ 2 ใกล้จุดเกิดผู้เล่นเกิน 402 planYoungleaf จึงดันออกไปห่าง 32 px จาก Lv 41 ตัวที่ 2 (ตัวทับกัน)
    // ย้าย Lv 41 ตัวที่ 2 จาก (4658, 2725) ไป 132 px · ห่างจุดเกิด 464 · ห่างมอนที่ใกล้สุด 163
    moved: { "hollow.grove-heartroot-wraith.41-2": { x: 4700, y: 2850 } },
  },
};

/** จุดเพิ่มของแมพนี้เป็นมอนในห้อง (รหัส <typeId>-x1 …) เกิดใหม่ FARM_CROWD_RESPAWN_MS · แมพที่ไม่อยู่ในรายการ = [] */
export function farmCrowdPlans(mapId: string): { id: string; def: MonsterTypeDef; home: Point }[] {
  const map = FARM_CROWD[mapId];
  if (!map) return [];
  return map.sites.map((site) => {
    const def = farmPackDef(mapId, farmSiteDef(site, FARM_CROWD_RESPAWN_MS));
    return { id: `${def.typeId}-${site.id}`, def, home: { x: site.x, y: site.y } };
  });
}

/**
 * ค่ามอนในห้องของแมพฟาร์ม: เกิดใหม่ FARM_CROWD_RESPAWN_MS · (G6.95) แมพที่จัดฝูงแล้วเดินเล่นไม่เกิน FARM_PACK_WANDER
 * ห้องใช้กับจุดเดิมของ Codex (farmCrowdPlans ใช้กับตัวใหม่) · ค่าอื่น (HP ดาเมจ EXP ของดรอป) เท่าเดิม
 */
export function farmPackDef(mapId: string, def: MonsterTypeDef): MonsterTypeDef {
  const out = { ...def, respawnMs: FARM_CROWD_RESPAWN_MS };
  return FARM_CROWD[mapId]?.packed ? { ...out, wanderRadius: Math.min(def.wanderRadius, FARM_PACK_WANDER) } : out;
}

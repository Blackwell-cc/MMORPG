// (G6.78 แชมป์ ทีม H 23 ธ.ค. 2026) เจ้าของสั่ง: หลังเฟส 1 ทุกแมพมีมอนพอให้ฟาร์มหลายสิบคน · 6 แมพที่มีมอนของ Codex แล้ว
// จุดเดิมของ Codex (forest-monsters.ts) คงเดิมทุกจุด · จุดเพิ่มอยู่ในรายการนี้แยกต่างหาก คำนวณด้วย tools/farm-crowd-plan.mts
// (ตัววางเดียวกับทุ่งใบอ่อน field-crowd.ts) แล้ววางเป็นค่าตายตัว (ไม่สุ่ม) · ชนิดและเลเวลใช้แถวที่ Codex ทำไว้แล้วเท่านั้น
// (HP ดาเมจ EXP ของดรอปเท่าเดิม) · เกิดใหม่ FARM_CROWD_RESPAWN_MS ทั้งจุดเดิมและจุดเพิ่มของแมพในรายการ
// รอบแรก: ป่าโพรงไม้ บันไดป่า (เพดานเลเวลผู้เล่น 20) · หอคอย ค่ายกระโจม กังหันกลางผา ป่ารากอำพัน รอบถัดไป
import type { CollisionWorld } from "../rules/collision.ts";
import type { Point } from "../rules/geometry.ts";
import type { CrowdPlanInput, CrowdRules, CrowdSite } from "./field-crowd.ts";
import { MONSTER_TYPES, type MonsterTypeDef } from "./slime.ts";

/** เกิดใหม่ของมอนแมพในรายการ (เดิม 8 วินาทีทุกชนิด) */
export const FARM_CROWD_RESPAWN_MS = 4000;

/** ความหนาแน่นเป้าหมาย: ทุ่งใบอ่อน G6.76 มีที่วางได้ 6,996 จุด (ตาราง 40 px) ต่อมอน 107 ตัว = ราว 65 จุดต่อตัว */
export const FARM_SPOTS_PER_MONSTER = 65;

/** กติกาเดียวกับทุ่งใบอ่อน ต่างกันแค่ขอบแมพ (แต่ละแมพมีแถบป่าหรือหน้าผาไม่เท่ากัน) */
const BASE_RULES: Omit<CrowdRules, "edge"> = {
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
  sites: readonly CrowdSite[];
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
 * จำนวน: ช่องละ ที่วางได้ ÷ FARM_SPOTS_PER_MONSTER (ปัด อย่างน้อย 1 ตัวต่อช่องที่เดินถึง) นับรวมจุดเดิม
 * ชนิด: ถิ่นที่ใกล้ (FARM_PICK.habitatSlackPx) ชนิดที่ได้จุดเพิ่มน้อยสุดก่อน (เท่ากันเลือกถิ่นที่ใกล้กว่า)
 * เลเวล: ตามระยะจากจุดโผล่ประตูเลเวลต่ำ (entrance) เทียบช่วงระยะของจุดเดิมทั้งแมพ แปลงเป็นช่วงเลเวลของชนิดนั้น
 * ใกล้จุดเดิมชนิดเดียวกันใช้ค่าเฉลี่ยถ่วงระยะ (1/d²) ของจุดเดิมแทน จึงต่อกับเลเวลที่ Codex วางไว้ · อยู่ในช่วงเลเวลของชนิดเสมอ
 * pick นับจำนวนต่อชนิดตามลำดับที่วาง: สร้างใหม่ทุกครั้งที่วาง
 */
export function farmCrowdInput(world: Pick<CollisionWorld, "width" | "height">, rules: CrowdRules, open: (p: Point) => boolean, old: readonly FarmOldSite[], entrance: Point): CrowdPlanInput {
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
  return { world, rules, open, old, want: (_c, _r, spots) => Math.max(1, Math.round(spots / FARM_SPOTS_PER_MONSTER)), pick };
}

/** ชนิดมอนของจุดเพิ่ม: แถวเดียวกับจุดเดิมของ Codex (hollow.<ชนิด>.<เลเวล>) · respawnMs ส่งมาได้ */
export function farmSiteDef(site: Pick<CrowdSite, "key" | "level">, respawnMs?: number): MonsterTypeDef {
  const def = MONSTER_TYPES[`hollow.${site.key}.${site.level}`];
  if (!def) throw new Error(`ไม่มีชนิดมอน hollow.${site.key}.${site.level}`);
  return respawnMs === undefined ? def : { ...def, respawnMs };
}

// สร้างด้วย tools/farm-crowd-plan.mts hollowwood-01 (2026-12-23 · จุดเดิมของ Codex 36 จุด · ที่วางได้ร่วมทุกชุดสวิตช์)
const HOLLOWWOOD_SITES: readonly CrowdSite[] = [
  { id: "x1", key: "bank-finskip", level: 14, x: 440, y: 520 },
  { id: "x2", key: "bank-finskip", level: 14, x: 960, y: 520 },
  { id: "x3", key: "bank-finskip", level: 13, x: 2640, y: 520 },
  { id: "x4", key: "longwing-hornet", level: 12, x: 4360, y: 600 },
  { id: "x5", key: "longwing-hornet", level: 12, x: 4800, y: 520 },
  { id: "x6", key: "longwing-hornet", level: 12, x: 6320, y: 560 },
  { id: "x7", key: "longwing-hornet", level: 11, x: 7200, y: 520 },
  { id: "x8", key: "bank-finskip", level: 14, x: 800, y: 1040 },
  { id: "x9", key: "bank-finskip", level: 14, x: 840, y: 1400 },
  { id: "x10", key: "log-grub", level: 14, x: 3760, y: 1400 },
  { id: "x11", key: "log-grub", level: 14, x: 4040, y: 1040 },
  { id: "x12", key: "longwing-hornet", level: 12, x: 4520, y: 1040 },
  { id: "x13", key: "longwing-hornet", level: 12, x: 4760, y: 1320 },
  { id: "x14", key: "thorn-chestnut", level: 11, x: 6680, y: 1120 },
  { id: "x15", key: "longwing-hornet", level: 11, x: 6240, y: 1280 },
  { id: "x16", key: "longwing-hornet", level: 11, x: 6760, y: 720 },
  { id: "x17", key: "thorn-chestnut", level: 10, x: 7120, y: 960 },
  { id: "x18", key: "thorn-chestnut", level: 10, x: 7200, y: 1400 },
  { id: "x19", key: "bank-finskip", level: 14, x: 480, y: 1480 },
  { id: "x20", key: "bank-finskip", level: 14, x: 1240, y: 2120 },
  { id: "x21", key: "log-grub", level: 14, x: 2000, y: 1600 },
  { id: "x22", key: "log-grub", level: 14, x: 3240, y: 1440 },
  { id: "x23", key: "log-grub", level: 14, x: 3480, y: 1920 },
  { id: "x24", key: "longwing-hornet", level: 12, x: 4440, y: 1480 },
  { id: "x25", key: "log-grub", level: 14, x: 4120, y: 1800 },
  { id: "x26", key: "longwing-hornet", level: 12, x: 4760, y: 1800 },
  { id: "x27", key: "longwing-hornet", level: 13, x: 4880, y: 1560 },
  { id: "x28", key: "thorn-chestnut", level: 11, x: 5720, y: 1640 },
  { id: "x29", key: "longwing-hornet", level: 12, x: 5160, y: 1800 },
  { id: "x30", key: "thorn-chestnut", level: 11, x: 5440, y: 1960 },
  { id: "x31", key: "thorn-chestnut", level: 11, x: 5760, y: 1920 },
  { id: "x32", key: "maple-fang", level: 17, x: 480, y: 2760 },
  { id: "x33", key: "log-grub", level: 15, x: 1840, y: 2280 },
  { id: "x34", key: "maple-fang", level: 17, x: 960, y: 2560 },
  { id: "x35", key: "maple-fang", level: 16, x: 1440, y: 2720 },
  { id: "x36", key: "log-grub", level: 14, x: 3680, y: 2560 },
  { id: "x37", key: "slate-pangolin", level: 15, x: 3280, y: 2840 },
  { id: "x38", key: "slate-pangolin", level: 15, x: 4440, y: 2160 },
  { id: "x39", key: "longwing-hornet", level: 12, x: 4760, y: 2480 },
  { id: "x40", key: "slate-pangolin", level: 15, x: 4240, y: 2720 },
  { id: "x41", key: "longwing-hornet", level: 12, x: 4880, y: 2160 },
  { id: "x42", key: "thorn-chestnut", level: 11, x: 5240, y: 2200 },
  { id: "x43", key: "slate-pangolin", level: 15, x: 5360, y: 2600 },
  { id: "x44", key: "thorn-chestnut", level: 10, x: 5600, y: 2840 },
  { id: "x45", key: "longwing-hornet", level: 11, x: 5760, y: 2440 },
  { id: "x46", key: "thorn-chestnut", level: 11, x: 6520, y: 2760 },
  { id: "x47", key: "thorn-chestnut", level: 10, x: 6880, y: 2800 },
  { id: "x48", key: "maple-fang", level: 17, x: 920, y: 3000 },
  { id: "x49", key: "maple-fang", level: 17, x: 640, y: 3320 },
  { id: "x50", key: "maple-fang", level: 17, x: 920, y: 3560 },
  { id: "x51", key: "maple-fang", level: 16, x: 2120, y: 2920 },
  { id: "x52", key: "log-grub", level: 14, x: 2520, y: 3080 },
  { id: "x53", key: "maple-fang", level: 16, x: 2120, y: 3320 },
  { id: "x54", key: "slate-pangolin", level: 16, x: 2680, y: 3560 },
  { id: "x55", key: "log-grub", level: 14, x: 2880, y: 2880 },
  { id: "x56", key: "slate-pangolin", level: 15, x: 3800, y: 2960 },
  { id: "x57", key: "slate-pangolin", level: 15, x: 2880, y: 3280 },
  { id: "x58", key: "slate-pangolin", level: 15, x: 4880, y: 2920 },
  { id: "x59", key: "slate-pangolin", level: 15, x: 5560, y: 3200 },
  { id: "x60", key: "thorn-chestnut", level: 10, x: 6200, y: 2920 },
  { id: "x61", key: "thorn-chestnut", level: 10, x: 6560, y: 3440 },
  { id: "x62", key: "thorn-chestnut", level: 10, x: 7200, y: 3400 },
  { id: "x63", key: "maple-fang", level: 17, x: 520, y: 3880 },
  { id: "x64", key: "maple-fang", level: 16, x: 2360, y: 3600 },
  { id: "x65", key: "maple-fang", level: 17, x: 2760, y: 3880 },
  { id: "x66", key: "slate-pangolin", level: 15, x: 5120, y: 3880 },
  { id: "x67", key: "thorn-chestnut", level: 11, x: 6000, y: 3840 },
];
// ต่อช่อง (เดิม+เพิ่ม · ~ = เดินไม่ถึง) รวม 36+67 = 103
// row 0:   0+1   0+1   0+1  ~0+0   0+1   0+1   0+1   0+1
// row 1:   0+2   5+0   1+0   0+1   0+3   5+0   0+2   0+3
// row 2:   0+1   0+1   2+1   1+2   0+3   1+4   3+1   2+0
// row 3:   0+1   0+3   2+0   1+2   0+3   0+4   1+2   0+1
// row 4:   0+3   3+0   0+4   1+3   2+0   0+2   0+2   0+1
// row 5:   0+1   3+0   0+2  ~1+0   2+0   0+1   0+1  ~0+0
// เพิ่มตามชนิด: bank-finskip Lv13×1, bank-finskip Lv14×6, log-grub Lv14×9, log-grub Lv15×1, longwing-hornet Lv11×4, longwing-hornet Lv12×10, longwing-hornet Lv13×1, maple-fang Lv16×4, maple-fang Lv17×7, slate-pangolin Lv15×9, slate-pangolin Lv16×1, thorn-chestnut Lv10×7, thorn-chestnut Lv11×7
// สร้างด้วย tools/farm-crowd-plan.mts forest-stairs-01 (2026-12-23 · จุดเดิมของ Codex 36 จุด · ที่วางได้ร่วมทุกชุดสวิตช์)
const STAIRS_SITES: readonly CrowdSite[] = [
  { id: "x1", key: "stairs-wavefin-viper", level: 17, x: 1800, y: 400 },
  { id: "x2", key: "stairs-hidden-pear", level: 16, x: 2800, y: 440 },
  { id: "x3", key: "stairs-hidden-pear", level: 16, x: 3120, y: 400 },
  { id: "x4", key: "stairs-hidden-pear", level: 16, x: 3320, y: 680 },
  { id: "x5", key: "stairs-hidden-pear", level: 16, x: 3840, y: 400 },
  { id: "x6", key: "stairs-ringtail-civet", level: 17, x: 5440, y: 400 },
  { id: "x7", key: "stairs-wavefin-viper", level: 17, x: 1720, y: 720 },
  { id: "x8", key: "stairs-wavefin-viper", level: 18, x: 1440, y: 920 },
  { id: "x9", key: "stairs-wavefin-viper", level: 18, x: 1400, y: 1280 },
  { id: "x10", key: "stairs-wavefin-viper", level: 17, x: 2240, y: 840 },
  { id: "x11", key: "stairs-wavefin-viper", level: 17, x: 2640, y: 840 },
  { id: "x12", key: "stairs-wavefin-viper", level: 17, x: 1920, y: 1040 },
  { id: "x13", key: "stairs-wavefin-viper", level: 17, x: 2440, y: 1120 },
  { id: "x14", key: "stairs-hidden-pear", level: 17, x: 3680, y: 760 },
  { id: "x15", key: "stairs-hidden-pear", level: 16, x: 3320, y: 1080 },
  { id: "x16", key: "stairs-hidden-pear", level: 16, x: 2920, y: 1160 },
  { id: "x17", key: "stairs-hidden-pear", level: 17, x: 3800, y: 1320 },
  { id: "x18", key: "stairs-ringtail-civet", level: 18, x: 5760, y: 720 },
  { id: "x19", key: "stairs-wavefin-viper", level: 18, x: 440, y: 2000 },
  { id: "x20", key: "stairs-wavefin-viper", level: 17, x: 1720, y: 1440 },
  { id: "x21", key: "stairs-wavefin-viper", level: 18, x: 1320, y: 1680 },
  { id: "x22", key: "stairs-ember-squirrel", level: 20, x: 1560, y: 1960 },
  { id: "x23", key: "stairs-ember-squirrel", level: 20, x: 1840, y: 2120 },
  { id: "x24", key: "stairs-ember-squirrel", level: 19, x: 2360, y: 1440 },
  { id: "x25", key: "stairs-ember-squirrel", level: 20, x: 1920, y: 1840 },
  { id: "x26", key: "stairs-ember-squirrel", level: 19, x: 2560, y: 2120 },
  { id: "x27", key: "stairs-hidden-pear", level: 16, x: 3520, y: 1440 },
  { id: "x28", key: "stairs-hidden-pear", level: 17, x: 3800, y: 1640 },
  { id: "x29", key: "stairs-hidden-pear", level: 16, x: 3280, y: 1960 },
  { id: "x30", key: "stairs-ringtail-civet", level: 17, x: 4720, y: 1440 },
  { id: "x31", key: "stairs-hidden-pear", level: 17, x: 4120, y: 1520 },
  { id: "x32", key: "stairs-ringtail-civet", level: 17, x: 4440, y: 1680 },
  { id: "x33", key: "stairs-ringtail-civet", level: 17, x: 4200, y: 1880 },
  { id: "x34", key: "stairs-ringtail-civet", level: 17, x: 4520, y: 1960 },
  { id: "x35", key: "stairs-hidden-pear", level: 17, x: 3920, y: 2000 },
  { id: "x36", key: "stairs-ringtail-civet", level: 17, x: 4960, y: 1720 },
  { id: "x37", key: "stairs-gale-hawk", level: 19, x: 5320, y: 2000 },
  { id: "x38", key: "stairs-gale-hawk", level: 19, x: 4800, y: 2080 },
  { id: "x39", key: "stairs-sunhorn-ram", level: 21, x: 800, y: 2320 },
  { id: "x40", key: "stairs-ember-squirrel", level: 20, x: 2280, y: 2240 },
  { id: "x41", key: "stairs-ember-squirrel", level: 19, x: 2720, y: 2360 },
  { id: "x42", key: "stairs-ember-squirrel", level: 20, x: 1960, y: 2400 },
  { id: "x43", key: "stairs-ember-squirrel", level: 20, x: 2240, y: 2560 },
  { id: "x44", key: "stairs-ember-squirrel", level: 20, x: 2560, y: 2680 },
  { id: "x45", key: "stairs-sunhorn-ram", level: 21, x: 1960, y: 2840 },
  { id: "x46", key: "stairs-ember-squirrel", level: 19, x: 2960, y: 2200 },
  { id: "x47", key: "stairs-gale-hawk", level: 19, x: 3800, y: 2400 },
  { id: "x48", key: "stairs-ember-squirrel", level: 20, x: 3320, y: 2440 },
  { id: "x49", key: "stairs-ember-squirrel", level: 20, x: 2880, y: 2600 },
  { id: "x50", key: "stairs-gale-hawk", level: 19, x: 4280, y: 2160 },
  { id: "x51", key: "stairs-gale-hawk", level: 19, x: 4200, y: 2600 },
  { id: "x52", key: "stairs-gale-hawk", level: 19, x: 4480, y: 2720 },
  { id: "x53", key: "stairs-gale-hawk", level: 19, x: 3880, y: 2800 },
  { id: "x54", key: "stairs-gale-hawk", level: 19, x: 5480, y: 2480 },
  { id: "x55", key: "stairs-gale-hawk", level: 20, x: 5760, y: 2160 },
  { id: "x56", key: "stairs-ember-squirrel", level: 20, x: 2480, y: 3040 },
  { id: "x57", key: "stairs-gale-hawk", level: 19, x: 3600, y: 3040 },
  { id: "x58", key: "stairs-gale-hawk", level: 19, x: 4600, y: 3000 },
  { id: "x59", key: "stairs-gale-hawk", level: 19, x: 4240, y: 3040 },
  { id: "x60", key: "stairs-gale-hawk", level: 19, x: 5520, y: 2920 },
];
// ต่อช่อง (เดิม+เพิ่ม · ~ = เดินไม่ถึง) รวม 36+60 = 96
// row 0:  ~0+0   0+1   0+1   0+2   0+1   0+1  ~0+0
// row 1:   5+0   1+3   0+4   0+4   9+0   3+0   0+1
// row 2:   0+1   0+4   0+3   0+3   0+6   0+3  ~0+0
// row 3:   2+1   7+0   0+6   0+4   2+4   4+1   0+1
// row 4:  ~1+0   2+0   0+1   0+1   0+2   0+1  ~0+0
// เพิ่มตามชนิด: stairs-ember-squirrel Lv19×4, stairs-ember-squirrel Lv20×10, stairs-gale-hawk Lv19×12, stairs-gale-hawk Lv20×1, stairs-hidden-pear Lv16×8, stairs-hidden-pear Lv17×5, stairs-ringtail-civet Lv17×6, stairs-ringtail-civet Lv18×1, stairs-sunhorn-ram Lv21×2, stairs-wavefin-viper Lv17×7, stairs-wavefin-viper Lv18×4

/** แมพที่มีจุดเพิ่มแล้ว (รหัสแมพ → ประตูเข้า กติกา จุดเพิ่ม) */
export const FARM_CROWD: Readonly<Record<string, FarmCrowdMap>> = {
  "hollowwood-01": { entrance: "meadow-hollow", rules: { ...BASE_RULES, edge: { top: 520, bottom: 440, side: 400 } }, sites: HOLLOWWOOD_SITES },
  "forest-stairs-01": { entrance: "moss-pass", rules: { ...BASE_RULES, edge: { top: 400, bottom: 440, side: 440 } }, sites: STAIRS_SITES },
};

/** จุดเพิ่มของแมพนี้เป็นมอนในห้อง (รหัส <typeId>-x1 …) เกิดใหม่ FARM_CROWD_RESPAWN_MS · แมพที่ไม่อยู่ในรายการ = [] */
export function farmCrowdPlans(mapId: string): { id: string; def: MonsterTypeDef; home: Point }[] {
  const map = FARM_CROWD[mapId];
  if (!map) return [];
  return map.sites.map((site) => {
    const def = farmSiteDef(site, FARM_CROWD_RESPAWN_MS);
    return { id: `${def.typeId}-${site.id}`, def, home: { x: site.x, y: site.y } };
  });
}

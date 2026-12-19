// (G4.20 · แชมป์ ทีม H 19 ธ.ค. 2026) สูตรค่าพลังต่อสู้ของสาย Warrior · ฟังก์ชันล้วน ใช้ทั้งเซิร์ฟเวอร์ หน้าต่างสเตตัส และตารางข้อเสนอ
// ตัวเลขอยู่ใน data/combat-stats.ts (ข้อเสนอ รอเจ้าของ) · เหตุผลและตาราง coord/warrior-stats-proposal.md
//
// ATK  = ค่าอาชีพตามเลเวล + STR × 1 + อาวุธ          → ดาเมจ = ดาเมจท่า × ATK ÷ ATK ตัวอ้างอิง
// DEF  = ค่าอาชีพตามเลเวล + VIT × 0.5 + ชุดเกราะ     → ดาเมจที่รับ = ดาเมจมอน × (K + DEF ตัวอ้างอิง) ÷ (K + DEF)
// MATK = ค่าอาชีพตามเลเวล + INT × 2 + อุปกรณ์        → ยังไม่มีท่าที่ใช้ (เผื่อสายพาลาดินและ Mage)
// MDEF = ค่าอาชีพตามเลเวล + INT + VIT × 0.5          → ยังไม่มีมอนที่ตีเวท
// HP   = (ค่าอาชีพตามเลเวล + VIT × 2 + อุปกรณ์) × (1 + หัวใจเหล็ก%)
// ตัวอ้างอิง = ฮันเตอร์ฝึกหัด Lv 1 สเตตัสเริ่มต้น ไม่มีอุปกรณ์ (ATK 50 DEF 10 MATK 10 MDEF 10 HP 100)
//
// live = false (สวิตช์ปิด ค่าเริ่มต้น): คืนค่าที่เกมใช้จริงวันนี้ในหน่วยเดียวกัน
//   ATK = ATK ตัวอ้างอิง × ตัวคูณดาเมจตามเลเวล (ตรงกับดาเมจจริงทุกครั้ง) · DEF = ตัวอ้างอิง (ยังไม่ลดดาเมจ) · HP = HP ตามเลเวลเดิม
//   แต้มสเตตัส อาชีพ และอุปกรณ์ยังไม่มีผล

import { COMBAT_STATS, JOB_LEVEL_BANDS, TRAINEE_JOB_ID, WARRIOR_LINE_BY_ID, type CombatStatBlock, type JobStatGrowth } from "../data/combat-stats.ts";
import { GROWTH } from "../data/growth.ts";
import { playerAttackMultiplier, playerMaxHp } from "../data/progression.ts";
import { traitValue, WARRIOR_COMBAT } from "../data/warrior.ts";
import type { CombatStatsView } from "../protocol.ts";
import type { StatBlock } from "../services.ts";

export type { CombatStatsView } from "../protocol.ts";

/** ค่าที่ได้จากอุปกรณ์ที่สวม (G7.13 ยังไม่มีค่า ผู้เรียกไม่ต้องใส่) */
export type GearStats = Partial<CombatStatBlock> & {mp?:number; bonus?:import("./gear-stats.ts").GearTotals["bonus"]};

export interface DerivedStatsInput {
  /** เลเวลตัวละคร */
  level: number;
  /** อาชีพปัจจุบัน (GrowthSnapshot.jobId) · ไม่รู้จัก = ฮันเตอร์ฝึกหัด */
  jobId: string;
  /** สเตตัสรวม (ค่าเริ่มต้น + ที่ลง) */
  stats: Pick<StatBlock, "str" | "vit" | "int">;
  /** ระดับสกิลจริง (รวมระดับเริ่มต้น) ใช้แค่ "warrior.heart" (หัวใจเหล็ก: HP สูงสุด +%) */
  skillRanks?: Readonly<Record<string, number>>;
  /** ผลรวมค่าจากอุปกรณ์ที่สวม · ไม่ใส่ = ไม่มี */
  gear?: GearStats;
}

const num = (n: unknown): number => (typeof n === "number" && Number.isFinite(n) ? n : 0);
const lvl = (level: number): number => (Number.isFinite(level) ? Math.max(1, Math.floor(level)) : 1);

/** อาชีพตั้งแต่อาชีพเริ่มต้นจนถึง jobId (ไม่รู้จัก = แค่อาชีพเริ่มต้น) */
export function jobChain(jobId: string): JobStatGrowth[] {
  const chain: JobStatGrowth[] = [];
  let job = WARRIOR_LINE_BY_ID.get(jobId) ?? WARRIOR_LINE_BY_ID.get(TRAINEE_JOB_ID)!;
  for (let guard = 0; job && guard < 8; guard++) {
    chain.unshift(job);
    if (job.from === null) break;
    job = WARRIOR_LINE_BY_ID.get(job.from)!;
  }
  return chain;
}

/**
 * ค่าของอาชีพตามเลเวล (ก่อนบวกสเตตัสและอุปกรณ์)
 * เลเวลในช่วงของขั้นไหน ใช้อัตราของอาชีพขั้นนั้นในสาย · ยังไม่ถึงขั้นนั้นใช้อัตราของอาชีพสูงสุดที่มี · บวกโบนัสเปลี่ยนอาชีพทุกขั้นที่ผ่านมา
 */
export function jobBaseStats(level: number, jobId: string): CombatStatBlock {
  const L = lvl(level);
  const chain = jobChain(jobId);
  const out: CombatStatBlock = { ...COMBAT_STATS.base };
  const add = (b: CombatStatBlock, times: number) => {
    out.atk += b.atk * times;
    out.def += b.def * times;
    out.matk += b.matk * times;
    out.mdef += b.mdef * times;
    out.hp += b.hp * times;
  };
  let from = 1;
  for (const band of JOB_LEVEL_BANDS) {
    const to = Math.min(L, band.upTo);
    if (to > from) add(chain[Math.min(band.tier, chain.length - 1)]!.perLevel, to - from);
    from = Math.max(from, to);
    if (L <= band.upTo) break;
  }
  for (const job of chain) add(job.onChange, 1);
  return out;
}

/** สูตรเต็ม (ยังไม่ปัด และยังไม่คูณหัวใจเหล็ก) */
function formula(input: DerivedStatsInput): CombatStatBlock {
  const job = jobBaseStats(input.level, input.jobId);
  const s = COMBAT_STATS.perStat;
  const str = Math.max(0, num(input.stats.str));
  const vit = Math.max(0, num(input.stats.vit));
  const int = Math.max(0, num(input.stats.int));
  const g = input.gear ?? {};
  return {
    atk: job.atk + str * s.strAtk + num(g.atk),
    def: job.def + vit * s.vitDef + num(g.def),
    matk: job.matk + int * s.intMatk + num(g.matk),
    mdef: job.mdef + int * s.intMdef + vit * s.vitMdef + num(g.mdef),
    hp: job.hp + vit * s.vitHp + num(g.hp),
  };
}

/** ตัวอ้างอิง: ฮันเตอร์ฝึกหัด Lv 1 สเตตัสเริ่มต้น ไม่มีอุปกรณ์ (ปัดแล้ว) · ตัวเลขในตารางท่าและมอน = ผลกับตัวนี้ */
export function referenceCombatStats(): CombatStatBlock {
  const r = formula({ level: 1, jobId: TRAINEE_JOB_ID, stats: GROWTH.stats.base });
  return { atk: Math.round(r.atk), def: Math.round(r.def), matk: Math.round(r.matk), mdef: Math.round(r.mdef), hp: Math.round(r.hp) };
}

/** ตัวคูณ HP ของหัวใจเหล็ก (สูตรเดียวกับ HP สูงสุดในห้องทุ่ง) */
function heartFactor(skillRanks: Readonly<Record<string, number>> | undefined): number {
  return 1 + traitValue("heart", num(skillRanks?.["warrior.heart"])) / 100;
}

/**
 * ค่าพลังต่อสู้ที่เซิร์ฟเวอร์ใช้ (และส่งให้หน้าต่างสเตตัส)
 * live = true: สูตรเต็ม (สเตตัส อาชีพ อุปกรณ์) · live = false: ค่าที่เกมวันนี้ใช้จริงในหน่วยเดียวกัน (ดูหัวไฟล์)
 */
export function warriorCombatStats(input: DerivedStatsInput, live: boolean): CombatStatsView {
  const ref = referenceCombatStats();
  const heart = heartFactor(input.skillRanks);
  const critPct = Math.round(WARRIOR_COMBAT.criticalChance * 1000) / 10;
  if (!live) {
    const levelOnly = formula({ level: input.level, jobId: TRAINEE_JOB_ID, stats: GROWTH.stats.base });
    return {
      atk: Math.round(ref.atk * playerAttackMultiplier(lvl(input.level))),
      def: ref.def,
      matk: Math.round(levelOnly.matk),
      mdef: Math.round(levelOnly.mdef),
      maxHp: Math.round(playerMaxHp(lvl(input.level)) * heart),
      critPct,
      live: false,
    };
  }
  const f = formula(input);
  return {
    atk: Math.max(1, Math.round(f.atk)),
    def: Math.max(0, Math.round(f.def)),
    matk: Math.max(0, Math.round(f.matk)),
    mdef: Math.max(0, Math.round(f.mdef)),
    maxHp: Math.max(1, Math.round(f.hp * heart)),
    critPct,
    live: true,
  };
}

/** ตัวคูณดาเมจจาก ATK: ATK ตัวอ้างอิง = 1 (ใช้แทน playerAttackMultiplier เมื่อสวิตช์เปิด) */
export function attackFactor(atk: number): number {
  return Math.max(1, num(atk)) / referenceCombatStats().atk;
}

/** ตัวคูณดาเมจที่รับจาก DEF: DEF ตัวอ้างอิง = 1 · DEF สูงขึ้นรับน้อยลงแบบหาร (ไม่ติดลบ ไม่เหลือ 0) */
export function defenseFactor(def: number): number {
  const k = COMBAT_STATS.defenseK;
  return (k + referenceCombatStats().def) / (k + Math.max(0, num(def)));
}

/** ดาเมจที่รับหลัง DEF (ปัดเป็นจำนวนเต็ม อย่างน้อย 1 ถ้าดาเมจเดิมมากกว่า 0) */
export function defendedDamage(damage: number, def: number): number {
  if (!(damage > 0)) return 0;
  return Math.max(1, Math.round(damage * defenseFactor(def)));
}


// G7.86 • Use the same rounded deltas on the server and on the allocation screen.
// stats includes worn attributes exactly once. Combat gear contains only direct bonuses.
export function progressionCombat(input: DerivedStatsInput & {stats:StatBlock}, mode: "level"|"full"): CombatStatsView {
  const full = mode === "full";
  const base = GROWTH.stats.base;
  const stats = input.stats;
  const out = warriorCombatStats(input, full);
  const g = input.gear;
  if (!full) {
    const f = formula(input);
    const ref = formula({...input, stats:base, gear:{}});
    out.atk += Math.round(f.atk - ref.atk);
    out.matk += Math.round(f.matk - ref.matk);
    out.def += Math.round(f.def - ref.def);
    out.mdef += Math.round(f.mdef - ref.mdef);
    out.maxHp += Math.round((f.hp - ref.hp) * heartFactor(input.skillRanks));
  }
  out.atk += stats.dex - base.dex;
  out.def += Math.round((stats.agi - base.agi) / 2);
  out.critPct = Math.min(100, (Math.round(out.critPct * 100) + (g?.bonus?.crit ?? 0) + (stats.luk - base.luk) * 10) / 100);
  out.progression = mode;
  out.live = true;
  return out;
}

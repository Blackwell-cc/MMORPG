// สูตรสเตตัส → ดาเมจและ HP (ข้อเสนอให้เจ้าของเลือก · **ยังไม่ใช้ในเกม**) · เจ้าของไฟล์: ลูกทีม ก (14 ธ.ค. 2026)
// เปิดด้วย GROWTH.statFormula.mode ใน data/growth.ts (ค่าเริ่มต้น "off" = ไม่มีผลอะไร ดาเมจและ HP เท่าเดิมทุกตัว)
// เทียบตัวเลขทุกแบบ: coord/stat-formulas-proposal.md · ตารางคิดจากโค้ดจริงด้วย tools/stat-formulas-table.mts
//
// ทุกแบบใช้แค่ STR (ดาเมจ) กับ VIT (HP) · สเตตัสอื่น (AGI INT DEX LUK) ยังไม่มีผล
// ดาเมจต่อครั้ง = round((ดาเมจท่า + flatDamage) × ตัวคูณเลเวล × damageFactor) · คริติคอลคูณต่อจากนี้เหมือนเดิม
// HP สูงสุด = round((HP ตามเลเวล + แต้ม VIT × hpPerVit) × (1 + แต้ม VIT × hpPctPerVit))

import { GROWTH } from "../data/growth.ts";
import { playerMaxHp } from "../data/progression.ts";
import type { StatBlock } from "../services.ts";

export type StatFormulaMode = "off" | "codexTotal" | "codex" | "relative" | "hybrid";

export interface StatFormulaDef {
  /** ชื่อสั้นในตารางเทียบ */
  label: string;
  /** นับสเตตัสทั้งหมด (รวมค่าเริ่มต้น 18/14) · false = นับเฉพาะแต้มที่ผู้เล่นลงเอง */
  countBase: boolean;
  /** ดาเมจบวกเพิ่มทุกครั้งที่โดน ต่อ STR 1 แต้ม (ก่อนคูณเลเวล) */
  dmgPerStr: number;
  /** ดาเมจเพิ่มเป็นสัดส่วน ต่อ STR 1 แต้ม (0.02 = +2%) */
  dmgPctPerStr: number;
  /** HP บวกเพิ่ม ต่อ VIT 1 แต้ม */
  hpPerVit: number;
  /** HP เพิ่มเป็นสัดส่วนของ HP ตามเลเวล ต่อ VIT 1 แต้ม */
  hpPctPerVit: number;
}

/**
 * แบบที่เสนอ · ตัวเลขทุกตัวเป็นค่าทดลอง รอเจ้าของ
 * - codexTotal: เดโม Codex ตรงตัว (previews/inventory/app.mjs:14 STR ×2 · VIT ×10) นับสเตตัสทั้งหมด → ทุกคนแรงขึ้นทันทีแม้ไม่ลงแต้ม
 * - codex: สัดส่วนเดโม Codex แต่นับเฉพาะแต้มที่ลงเอง
 * - relative: ทีม ก แนะนำ · STR +2% ดาเมจทุกท่าเท่ากัน · VIT +2% HP · ไม่ลงแต้ม = เท่าวันนี้พอดี
 * - hybrid: แบบ Codex ลดครึ่ง (STR +1 ต่อครั้ง · VIT +5 HP) นับเฉพาะแต้มที่ลงเอง
 */
export const STAT_FORMULAS: Readonly<Record<StatFormulaMode, StatFormulaDef>> = {
  off: { label: "ปิด (วันนี้)", countBase: false, dmgPerStr: 0, dmgPctPerStr: 0, hpPerVit: 0, hpPctPerVit: 0 },
  codexTotal: { label: "ก0 Codex ตรงตัว", countBase: true, dmgPerStr: 2, dmgPctPerStr: 0, hpPerVit: 10, hpPctPerVit: 0 },
  codex: { label: "ก Codex แต้มที่ลง", countBase: false, dmgPerStr: 2, dmgPctPerStr: 0, hpPerVit: 10, hpPctPerVit: 0 },
  relative: { label: "ข เป็น % (แนะนำ)", countBase: false, dmgPerStr: 0, dmgPctPerStr: 0.02, hpPerVit: 0, hpPctPerVit: 0.02 },
  hybrid: { label: "ค ผสม (Codex ลดครึ่ง)", countBase: false, dmgPerStr: 1, dmgPctPerStr: 0, hpPerVit: 5, hpPctPerVit: 0 },
};

export interface StatCombat {
  /** HP สูงสุด (รวมผลเลเวลแล้ว) */
  maxHp: number;
  /** ดาเมจบวกต่อครั้ง ก่อนคูณเลเวล */
  flatDamage: number;
  /** ตัวคูณดาเมจจากสเตตัส (คูณต่อจากตัวคูณเลเวล) */
  damageFactor: number;
}

const pts = (n: number) => (Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0);

/**
 * ผลของสเตตัสตามแบบที่เลือก · stats = สเตตัสรวม (ค่าเริ่มต้น + ที่ลง) · added = เฉพาะแต้มที่ลง (record.statsAdded)
 * แบบ "off" คืน HP ตามเลเวลและไม่เพิ่มดาเมจ (เท่ากับเกมวันนี้)
 */
export function statCombatNumbers(
  mode: StatFormulaMode,
  level: number,
  stats: Pick<StatBlock, "str" | "vit">,
  added: Pick<StatBlock, "str" | "vit">,
): StatCombat {
  const f = STAT_FORMULAS[mode] ?? STAT_FORMULAS.off;
  const str = pts(f.countBase ? stats.str : added.str);
  const vit = pts(f.countBase ? stats.vit : added.vit);
  const addedStr = pts(added.str);
  const addedVit = pts(added.vit);
  return {
    maxHp: Math.round((playerMaxHp(level) + vit * f.hpPerVit) * (1 + addedVit * f.hpPctPerVit)),
    flatDamage: str * f.dmgPerStr,
    damageFactor: 1 + addedStr * f.dmgPctPerStr,
  };
}

/** ผลของสเตตัสตามสวิตช์ใน data/growth.ts (ค่าเริ่มต้น off = ไม่มีผล) · จุดที่เซิร์ฟเวอร์จะเรียกเมื่อเจ้าของเลือกแบบแล้ว */
export function activeStatCombat(level: number, stats: Pick<StatBlock, "str" | "vit">, added: Pick<StatBlock, "str" | "vit">): StatCombat {
  return statCombatNumbers(GROWTH.statFormula.mode, level, stats, added);
}

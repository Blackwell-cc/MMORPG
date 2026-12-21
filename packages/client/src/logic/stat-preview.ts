// (G4.22 · แชมป์ ทีม G 19 ธ.ค. 2026) ก่อนกด + ในหน้าตัวละคร: แต้มนั้นเปลี่ยนค่าพลังอะไร (เช่น Warrior STR +1 → พลังโจมตี +1)
// คิดด้วย warriorCombatStats ตัวเดียวกับเซิร์ฟเวอร์ ก่อนและหลัง แล้วเทียบเลขที่ปัดแล้ว (หน้าต่างแสดงจำนวนเต็ม)
//   DEF ขึ้น 0.5 ต่อ VIT: แสดง +1 เฉพาะแต้มที่ทำให้เลขบนจอเปลี่ยนจริง แต้มที่ปัดแล้วไม่เปลี่ยนไม่แสดงอะไร
// แสดงเฉพาะเมื่อเซิร์ฟเวอร์ใช้สูตรนี้อยู่ (combat.live: สวิตช์ UPCLASS_COMBAT_STATS เปิด และไม่ใช่ Mage/Archer ทดลอง)
// และเมื่อค่าปัจจุบันที่คิดในเครื่องตรงกับที่เซิร์ฟเวอร์ส่งมา ไม่ตรง = ไม่แสดง (กันตัวเลขคลาดจากของจริง)

import { progressionCombat, warriorCombatStats, type CombatStatsView, type GearStats } from "@upclass/shared/rules/derived-stats.ts";
import { STAT_IDS } from "@upclass/shared/data/growth.ts";
import type { StatBlock, StatId } from "@upclass/shared";
import { COMBAT_ROW_LABELS, type CombatRowId } from "./combat-stats-view.ts";
import { noviceClassOf, noviceCombat } from "@upclass/shared/rules/novice.ts";
import { CLASS_PROFILES } from "@upclass/shared/data/novice.ts";

export type PreviewKey = "atk" | "def" | "matk" | "mdef" | "maxHp" | "critPct" | "maxMp";
const KEYS: readonly PreviewKey[] = ["atk", "def", "matk", "mdef", "maxHp", "critPct", "maxMp"];


/** แถวในหน้าต่าง (MDEF ยังไม่มีแถว แสดงในคำแนะนำของปุ่ม + เท่านั้น) */
export const PREVIEW_ROW: Readonly<Record<PreviewKey, CombatRowId | undefined>> = {
  critPct: "stat-crit",
  atk: "stat-atk",
  def: "stat-def",
  matk: "stat-matk",
  mdef: undefined,
  maxHp: "stat-maxhp",
  maxMp: undefined,
};

const LABEL: Record<PreviewKey, string> = {
  critPct: "โอกาสคริติคอล",
  atk: COMBAT_ROW_LABELS["stat-atk"],
  def: COMBAT_ROW_LABELS["stat-def"],
  matk: COMBAT_ROW_LABELS["stat-matk"],
  mdef: "พลังป้องกันเวท",
  maxHp: COMBAT_ROW_LABELS["stat-maxhp"],
  maxMp: "MP สูงสุด",
};

export interface PreviewSource {
  /** เลเวลตัวละคร (แถบตัวละคร) */
  level: number;
  /** S2C.growth */
  jobId: string;
  stats: StatBlock;
  skillRanks: Readonly<Record<string, number>>;
  /** ค่าที่เซิร์ฟเวอร์คิด (S2C.growth.combat) */
  combat: CombatStatsView;
  /** ส่วนจากอุปกรณ์ (gearCombat ของ rules/gear-stats.ts · วันนี้ 0) */
  gear?: GearStats;
}

export interface PreviewLine {
  key: PreviewKey;
  label: string;
  delta: number;
}

function calc(src: PreviewSource, stats: StatBlock): CombatStatsView {
  if (src.combat.profile === "novice") {
    const job = noviceClassOf(src.jobId), added = { ...stats };
    for (const id of STAT_IDS) added[id] -= 5 + (CLASS_PROFILES[job].bonus[id] ?? 0);
    return noviceCombat(src.level, job, added, src.gear);
  }

  if (src.combat.progression) return progressionCombat({ ...src, stats }, src.combat.progression);

  return warriorCombatStats({ level: src.level, jobId: src.jobId, stats, skillRanks: src.skillRanks, gear: src.gear }, true);
}

/** ค่าปัจจุบันที่คิดในเครื่องตรงกับเซิร์ฟเวอร์ (atk def matk mdef maxHp) */
export function previewInSync(src: PreviewSource): boolean {
  const now = calc(src, src.stats);
  return KEYS.every((k) => now[k] === src.combat[k]);
}

type StatAdd = Partial<Record<StatId, number>>;

function plus(stats: StatBlock, add: StatAdd): StatBlock {
  const out = { ...stats };
  for (const id of STAT_IDS) out[id] += Math.max(0, Math.floor(add[id] ?? 0));
  return out;
}

/**
 * ค่าพลังที่เปลี่ยนถ้าลงแต้ม add · เทียบกับค่าปัจจุบันบวกแต้มที่จัดไว้แล้ว (planned ไม่ใส่ = เทียบกับค่าปัจจุบัน)
 * เฉพาะแถวที่เปลี่ยน · ไม่มีอะไรเปลี่ยน = []
 * ไม่แสดง ([]) เมื่อ: ไม่มีข้อมูล สวิตช์ปิด (combat.live = false) หรือค่าในเครื่องไม่ตรงกับเซิร์ฟเวอร์
 */
export function statPreview(src: PreviewSource | undefined, add: StatAdd, planned: StatAdd = {}): PreviewLine[] {
  if (!src?.combat?.live || !STAT_IDS.some((id) => (add[id] ?? 0) >= 1) || !previewInSync(src)) return [];
  const from = plus(src.stats, planned);
  const before = calc(src, from);
  const after = calc(src, plus(from, add));
  return KEYS.flatMap((key) => {
    const a=after[key], b=before[key];
    return typeof a === "number" && typeof b === "number" && a !== b ? [{ key, label: LABEL[key], delta: Math.round((a-b)*100)/100 }] : [];
  });

}

/** ข้อความคำแนะนำของปุ่ม + เช่น "STR +1 → พลังโจมตี +1" · ไม่มีอะไรเปลี่ยน = "" */
export function previewText(stat: StatId, lines: readonly PreviewLine[]): string {
  if (lines.length === 0) return "";
  return `${stat.toUpperCase()} +1 → ${lines.map((l) => `${l.label} ${signed(l.delta)}`).join(" · ")}`;
}

/** (G7.77) คำแนะนำส่วนจากอุปกรณ์ เช่น "จากอุปกรณ์ +5" */
export function fromGearText(part: string): string {
  return `จากอุปกรณ์ ${part}`;
}

export function signed(n: number): string {
  return n > 0 ? `+${n}` : `${n}`;
}

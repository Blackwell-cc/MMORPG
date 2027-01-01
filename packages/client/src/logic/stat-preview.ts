// (G4.22 · แชมป์ ทีม G 19 ธ.ค. 2026) ก่อนกด + ในหน้าตัวละคร: แต้มนั้นเปลี่ยนค่าพลังอะไร (เช่น Warrior STR +1 → พลังโจมตี +1)
// คิดด้วย warriorCombatStats ตัวเดียวกับเซิร์ฟเวอร์ ก่อนและหลัง แล้วเทียบเลขที่ปัดแล้ว (หน้าต่างแสดงจำนวนเต็ม)
//   DEF ขึ้น 0.5 ต่อ VIT: แสดง +1 เฉพาะแต้มที่ทำให้เลขบนจอเปลี่ยนจริง แต้มที่ปัดแล้วไม่เปลี่ยนไม่แสดงอะไร
// แสดงเฉพาะเมื่อเซิร์ฟเวอร์ใช้สูตรนี้อยู่ (combat.live: สวิตช์ UPCLASS_COMBAT_STATS เปิด และไม่ใช่ Mage/Archer ทดลอง)
// และเมื่อค่าปัจจุบันที่คิดในเครื่องตรงกับที่เซิร์ฟเวอร์ส่งมา ไม่ตรง = ไม่แสดง (กันตัวเลขคลาดจากของจริง)

import { withMageSpecialty } from "@upclass/shared/data/mage-ii.ts";
import { progressionCombat, warriorCombatStats, type CombatStatsView, type GearStats } from "@upclass/shared/rules/derived-stats.ts";
import { gearCombat, type GearTotals } from "@upclass/shared/rules/gear-stats.ts";
import { STAT_IDS } from "@upclass/shared/data/growth.ts";
import type { StatBlock, StatId } from "@upclass/shared";
import { COMBAT_ROW_LABELS, type CombatRowId } from "./combat-stats-view.ts";
import { noviceClassOf, noviceCombat } from "@upclass/shared/rules/novice.ts";
import { NOVICE_BODY } from "@upclass/shared/rules/novice-skills.ts";
import { noviceSkillEffect } from "@upclass/shared/data/novice-skills.ts";
import { currentCapacity as bagCapacity } from "../logic/bag-room.ts";
import { CLASS_PROFILES } from "@upclass/shared/data/novice.ts";
import { noviceLive } from "./novice-live.ts";
import { wardCapPct } from "@upclass/shared/rules/cleric-stats.ts";

/** (G4.29) ต่อท้ายค่าที่เซิร์ฟเวอร์ยังไม่ใช้ เช่น "ตีไว +0.6% (ยังไม่มีผล)" */
export const TH_PENDING = "(ยังไม่มีผล)";

type CombatKey = "atk" | "def" | "matk" | "mdef" | "maxHp" | "critPct" | "maxMp"
  | "attackSpeedPct" | "dodgePct" | "critDamagePct" | "penetrationPct" | "magicPenetrationPct" | "castSpeedPct" | "hpRegen";
/** (G4.32) carry = น้ำหนักที่แบกได้ (rules/bag-weight.ts) ไม่อยู่ในค่าพลังต่อสู้ คิดจาก STR รวมอุปกรณ์ */
/** (G5.129) wardCap = เพดานโล่ที่ Cleric สร้าง (rules/cleric-stats.ts) คิดจาก VIT รวมอุปกรณ์ เฉพาะ Cleric */
export type PreviewKey = CombatKey | "carry" | "wardCap";
// (G4.29 · แชมป์ ทีม G 23 ธ.ค.) ค่าใหม่ของ G4.28 (ทาง Novice เท่านั้น ตัวละครแบบเดิมไม่มีค่าเหล่านี้ จึงไม่มีบรรทัดเพิ่ม)
const KEYS: readonly CombatKey[] = ["atk", "def", "matk", "mdef", "maxHp", "hpRegen", "critPct", "maxMp", "attackSpeedPct", "dodgePct", "critDamagePct", "penetrationPct", "magicPenetrationPct", "castSpeedPct"];
/** ค่าที่เป็นร้อยละ: ทาง Novice แสดง % ต่อท้าย (ตัวละครแบบเดิมคงข้อความเดิม) */
const PCT = new Set<PreviewKey>(["critPct", "attackSpeedPct", "dodgePct", "critDamagePct", "penetrationPct", "magicPenetrationPct", "castSpeedPct"]);


/** แถวในหน้าต่าง (MDEF ยังไม่มีแถว แสดงในคำแนะนำของปุ่ม + เท่านั้น) */
export const PREVIEW_ROW: Readonly<Record<PreviewKey, CombatRowId | undefined>> = {
  critPct: "stat-crit",
  atk: "stat-atk",
  def: "stat-def",
  matk: "stat-matk",
  mdef: undefined,
  maxHp: "stat-maxhp",
  maxMp: undefined,
  attackSpeedPct: "stat-aspd",
  dodgePct: undefined,
  critDamagePct: undefined,
  penetrationPct: "stat-hit",
  // (G4.53) ช่องเดียวกัน: แสดงค่าที่อาชีพนี้ใช้ อีกค่าเป็น unused
  magicPenetrationPct: "stat-hit",
  castSpeedPct: undefined,
  hpRegen: undefined,
  carry: undefined,
  wardCap: undefined,
};

const LABEL: Record<PreviewKey, string> = {
  critPct: "โอกาสคริติคอล",
  atk: COMBAT_ROW_LABELS["stat-atk"],
  def: COMBAT_ROW_LABELS["stat-def"],
  matk: COMBAT_ROW_LABELS["stat-matk"],
  mdef: "พลังป้องกันเวท",
  maxHp: COMBAT_ROW_LABELS["stat-maxhp"],
  maxMp: "MP สูงสุด",
  attackSpeedPct: "ตีไว",
  dodgePct: "โอกาสหลบ",
  critDamagePct: "ความแรงคริติคอล",
  penetrationPct: "เจาะเกราะ",
  magicPenetrationPct: "เจาะเกราะเวท",
  castSpeedPct: "ร่ายเวทไว",
  hpRegen: "ฟื้นเลือด",
  carry: "น้ำหนักที่แบกได้",
  wardCap: "เพดานโล่",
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
  /** (G4.29) "%" สำหรับค่าร้อยละของทาง Novice · "/วิ" ฟื้นเลือด (G4.36) · ไม่มี = ไม่มีหน่วย (แบบเดิม) */
  unit?: string;
  /** (G4.29) ค่านี้เซิร์ฟเวอร์ยังไม่ใช้ (logic/novice-live.ts) · คำแนะนำต่อท้ายว่า "ยังไม่มีผล" */
  pending?: true;
  /** (G4.32) อาชีพนี้ไม่ได้ตีด้วยพลังนี้ (Mage กับพลังโจมตี · อาชีพอื่นกับพลังโจมตีเวท): เลขขึ้นจริงแต่ไม่บอกเป็นผลของแต้ม */
  unused?: true;
}

function calc(src: PreviewSource, stats: StatBlock): CombatStatsView {
  return withMageSpecialty(baseCombat(src, stats), src.combat.mageSpecialty);
}

function baseCombat(src: PreviewSource, stats: StatBlock): CombatStatsView {
  if (src.combat.profile === "novice") {
    const job = noviceClassOf(src.jobId), added = { ...stats };
    for (const id of STAT_IDS) added[id] -= 5 + (CLASS_PROFILES[job].bonus[id] ?? 0);
    const out = noviceCombat(src.level, job, added, src.gear);
    // (G4.32) ร่างกายแข็งแรง (ติดตัว Novice) เพิ่ม HP สูงสุดเป็น % เหมือน seatCombatStats ของเซิร์ฟเวอร์ · เดิมไม่คิด เลขจึงไม่ตรงและไม่แสดงผลก่อนกดเลยสักแต้ม
    const body = job === "novice" ? noviceSkillEffect(NOVICE_BODY, src.skillRanks[NOVICE_BODY] ?? 0) : 0;
    if (body) out.maxHp = Math.round(out.maxHp * (100 + body) / 100);
    return out;
  }

  if (src.combat.progression) return progressionCombat({ ...src, stats }, src.combat.progression);

  return warriorCombatStats({ level: src.level, jobId: src.jobId, stats, skillRanks: src.skillRanks, gear: src.gear }, true);
}

/**
 * (G7.129) ค่าพลังเมื่อของที่สวมเปลี่ยนเป็นชุดที่รวมได้ gear · stats = สเตตัสที่แสดง (รวมสเตตัสจากของชุดใหม่แล้ว)
 * สูตรเดียวกับการดูผลก่อนกด + จึงไม่มีสูตรที่สองให้คลาดกัน
 */
export function combatWithGear(src: Omit<PreviewSource, "gear">, stats: StatBlock, gear: GearTotals): CombatStatsView {
  return calc({ ...src, gear: gearCombat(gear) }, stats);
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
  const novice = src.combat.profile === "novice";
  // (G4.53) อาชีพเวทไม่ใช้พลังโจมตีกับเจาะเกราะ อาชีพอื่นไม่ใช้พลังโจมตีเวทกับเจาะเกราะเวท
  const other: readonly PreviewKey[] = noviceClassOf(src.jobId) === "mage" || src.jobId === "cleric" ? ["atk", "penetrationPct"] : ["matk", "magicPenetrationPct"];
  const lines = KEYS.flatMap((key) => {
    const a=after[key], b=before[key];
    if (typeof a !== "number" || typeof b !== "number" || a === b) return [];
    const line: PreviewLine = { key, label: LABEL[key], delta: Math.round((a-b)*100)/100 };
    if (novice && PCT.has(key)) line.unit = "%";
    if (key === "hpRegen") line.unit = "/วิ";
    if (novice && !noviceLive(key)) line.pending = true;
    if (novice && other.includes(key)) line.unused = true;
    return [line];
  });
  const carry = novice ? bagCapacity(from.str + Math.max(0, Math.floor(add.str ?? 0))) - bagCapacity(from.str) : 0;
  if (carry > 0) lines.push({ key: "carry", label: LABEL.carry, delta: carry, unit: " WT" });
  if (novice && src.jobId === "cleric") {
    const ward = wardCapPct(from.vit + Math.max(0, Math.floor(add.vit ?? 0))) - wardCapPct(from.vit);
    if (ward > 0) lines.push({ key: "wardCap", label: LABEL.wardCap, delta: ward, unit: "%" });
  }
  return lines;
}

/** (G4.29) ชื่อสั้นสำหรับบรรทัดคำแนะนำใต้แถวค่าเมื่อข้อความเต็มยาวเกินบรรทัด (ข้อความเต็มยังอยู่ในคำแนะนำของปุ่ม) */
const SHORT: Record<PreviewKey, string> = {
  atk: "โจมตี", def: "ป้องกัน", matk: "โจมตีเวท", mdef: "ป้องกันเวท", maxHp: "HP", maxMp: "MP", critPct: "คริ",
  critDamagePct: "แรงคริ", attackSpeedPct: "ตีไว", dodgePct: "หลบ", penetrationPct: "เจาะเกราะ", magicPenetrationPct: "เจาะเวท", castSpeedPct: "ร่ายไว", hpRegen: "ฟื้น", carry: "แบก", wardCap: "โล่",
};
/** แบบสั้น เช่น "โจมตี +1 · HP +4" · ค่าที่ยังไม่มีผลไม่ใส่ (บอกในข้อความเต็ม) · (G4.36) ฟื้นเลือดขึ้นทีละ 0.04 บอกในข้อความเต็มและหน้ารายละเอียด */
export function previewShort(lines: readonly PreviewLine[]): string {
  return lines.filter((l) => !l.pending && !l.unused && l.key !== "hpRegen").map((l) => `${SHORT[l.key]} ${signed(l.delta)}${l.unit ?? ""}`).join(" · ");
}

/** ข้อความคำแนะนำของปุ่ม + เช่น "STR +1 → พลังโจมตี +1" · ไม่มีอะไรเปลี่ยน = "" */
export function previewText(stat: StatId, all: readonly PreviewLine[]): string {
  // (G4.32) ผลจริงก่อน ค่าที่ยังไม่มีผลต่อท้าย · พลังที่อาชีพนี้ไม่ใช้ตีไม่บอก
  const lines = [...all.filter((l) => !l.unused && !l.pending), ...all.filter((l) => !l.unused && l.pending)];
  if (lines.length === 0) return "";
  return `${stat.toUpperCase()} +1 → ${lines.map((l) => `${l.label} ${signed(l.delta)}${l.unit ?? ""}${l.pending ? ` ${TH_PENDING}` : ""}`).join(" · ")}`;
}

/**
 * (G4.29) ค่าพลังต่อสู้หลังลงแต้มตามแผน add (สูตรเดียวกับ statPreview) ให้กล่องรายละเอียดแสดง "→ ค่าใหม่"
 * ไม่ตรงกับเซิร์ฟเวอร์หรือสวิตช์ปิด = ค่าเดิมของเซิร์ฟเวอร์ (ไม่เดาตัวเลข)
 */
export function combatAfter(src: PreviewSource, add: StatAdd): CombatStatsView {
  if (!src.combat.live || !previewInSync(src)) return src.combat;
  return { ...src.combat, ...calc(src, plus(src.stats, add)) };
}

/** (G7.77) คำแนะนำส่วนจากอุปกรณ์ เช่น "จากอุปกรณ์ +5" */
export function fromGearText(part: string): string {
  return `จากอุปกรณ์ ${part}`;
}

export function signed(n: number): string {
  return n > 0 ? `+${n}` : `${n}`;
}

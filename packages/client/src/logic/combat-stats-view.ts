// ค่าพลังต่อสู้ในหน้าต่างสเตตัส (G4.20 แชมป์ 19 ธ.ค. 2026)
// แหล่งเดียว: S2C.growth.combat ที่เซิร์ฟเวอร์คิด (ไคลเอนต์ไม่คิดสูตรเอง)
// หน้าต่างสเตตัส V88 ใช้ combatRows · กรอบรูปตัวละคร (G15.26 ทีม G) ใช้ฟังก์ชันเดียวกันได้ทันที
// live = false: สวิตช์ค่าพลังบนเซิร์ฟเวอร์ปิด (ค่าเริ่มต้น) ตัวเลขคือค่าที่เกมใช้ตอนนี้ แต้ม STR VIT INT ยังไม่มีผล

import type { CombatStatsView } from "@upclass/shared";
import { NOVICE } from "@upclass/shared/data/novice.ts";
import { formatCount } from "../art/hud/hud-math.ts";
import { noviceLive } from "./novice-live.ts";

/** ลำดับแถวเดียวกับไอคอน V109 (combatIcons) */
export const COMBAT_ROW_IDS = ["stat-atk", "stat-def", "stat-matk", "stat-hit", "stat-crit", "stat-aspd", "stat-maxhp"] as const;
export type CombatRowId = (typeof COMBAT_ROW_IDS)[number];

export const COMBAT_ROW_LABELS: Record<CombatRowId, string> = {
  "stat-atk": "พลังโจมตี",
  "stat-def": "พลังป้องกัน",
  "stat-matk": "พลังโจมตีเวท",
  "stat-hit": "ความแม่นยำ",
  "stat-crit": "โอกาสคริติคอล",
  "stat-aspd": "ความเร็วโจมตี",
  "stat-maxhp": "HP สูงสุด",
};

/** (G4.32) ทาง Novice: ช่องที่เคยว่าง ("ความแม่นยำ —") แสดงเจาะเกราะ ค่าที่ DEX เพิ่มจริง */
const PENETRATION_LABEL = "เจาะเกราะ";
/** (G4.53) Mage และ Cleric ตีด้วยเวท: ช่องเดียวกันแสดงเจาะเกราะเวท */
const MAGIC_PENETRATION_LABEL = "เจาะเกราะเวท";
/** (G4.53) แต้มไหนเพิ่มเจาะเกราะเวท */
export const MAGIC_PENETRATION_BY = `DEX +1 → +${NOVICE.penetrationPerDex}% · INT +1 → +${NOVICE.magicPenetrationPerInt}% (สูงสุด ${NOVICE.penetrationCap}%)`;
/** (G4.32) พลังโจมตีของ Archer มีครึ่งแต้มได้ (STR 1 แต้ม = 0.5) · เต็มจำนวนไม่มีทศนิยม */
const power = (n: number): string => Number.isInteger(n) ? formatCount(n) : `${formatCount(n)}.${Math.round((n - Math.floor(n)) * 10)}`;

/** (G4.36) เลือดที่ฟื้นต่อวินาที เช่น "0.98/วิ (ตอนพัก 2.94/วิ)" */
export function hpRegenText(perSecond: number): string {
  return `${perSecond.toFixed(2)}/วิ (ตอนพัก ${(perSecond * NOVICE.hpRegenRest).toFixed(2)}/วิ)`;
}

/** คำอธิบายตอนชี้ (title) · สวิตช์เปิด = บอกว่าแต้มไหนเพิ่มค่านี้ */
const LIVE_HINT: Record<CombatRowId, string> = {
  "stat-atk": "ขึ้นตามเลเวลและอาชีพ · STR 1 แต้ม = +1",
  "stat-def": "ลดดาเมจที่โดน · ขึ้นตามเลเวลและอาชีพ · VIT 1 แต้ม = +0.5",
  "stat-matk": "ขึ้นตามเลเวลและอาชีพ · INT 1 แต้ม = +2",
  "stat-hit": "ยังไม่มีระบบนี้",
  "stat-crit": "ตีแรง ×1.5",
  "stat-aspd": "ยังไม่มีระบบนี้",
  "stat-maxhp": "ขึ้นตามเลเวลและอาชีพ · VIT 1 แต้ม = +2",
};
export const COMBAT_OFF_HINT = "ค่าที่เกมใช้ตอนนี้ ขึ้นตามเลเวลอย่างเดียว · แต้มสเตตัสยังไม่เพิ่มค่านี้ (สูตรใหม่รอเจ้าของอนุมัติ)";

export interface CombatRow {
  id: CombatRowId;
  label: string;
  /** "—" = ยังไม่มีข้อมูลหรือยังไม่มีระบบนี้ */
  value: string;
  hint: string;
}

/** (G4.32 · G4.40) แต้มไหนเพิ่มพลังโจมตีของอาชีพนี้เท่าไร · อาชีพละหนึ่งค่าหลัก: Warrior STR · Archer DEX · Assassin AGI (Mage = INT เข้าพลังโจมตีเวท) */
export function atkHint(jobId?: string): string {
  if (jobId === "archer") return `DEX +1 → +1 · STR +1 → +${NOVICE.archerAtkPerStr}`;
  if (jobId === "assassin") return `AGI +1 → +1 · STR +1 → +${NOVICE.assassinAtkPerStr} · ฝีมือมีดเพิ่มตามเลเวล`;
  return "STR +1 → +1";
}

/**
 * แถวพลังต่อสู้ 7 แถว · maxHp ส่งค่าจากแถบตัวละคร (PlayerState) ถ้ามี เพราะเป็นค่าที่ใช้จริงขณะนั้น
 * (G4.32) jobId บอกว่าอาชีพนี้ตีด้วยพลังไหน (Mage = พลังโจมตีเวท · อาชีพอื่น = พลังโจมตี)
 * ไม่มี combat (ยังไม่ได้ S2C.growth หรือเซิร์ฟเวอร์รุ่นเก่า) = "—" ยกเว้น HP สูงสุด
 */
export function combatRows(combat: CombatStatsView | undefined, maxHp?: number, jobId?: string): CombatRow[] {
  const novice = combat?.profile === "novice", mage = jobId === "mage" || jobId === "cleric";
  const hp = maxHp ?? combat?.maxHp;
  const pen = mage ? combat?.magicPenetrationPct : combat?.penetrationPct;
  const values: Record<CombatRowId, string> = {
    "stat-atk": combat ? power(combat.atk) : "—",
    "stat-def": combat ? formatCount(combat.def) : "—",
    "stat-matk": combat ? formatCount(combat.matk) : "—",
    "stat-hit": novice && pen !== undefined ? `${pen}%` : "—",
    "stat-crit": combat ? `${combat.critPct}%` : "—",
    // (G4.29) ทาง Novice: ความเร็วโจมตีจากเซิร์ฟเวอร์ (100% = ปกติ · AGI เพิ่ม) · แบบเดิมยังไม่มีระบบนี้
    "stat-aspd": combat?.profile === "novice" && combat.attackSpeedPct !== undefined ? `${combat.attackSpeedPct}%` : "—",
    "stat-maxhp": hp === undefined ? "—" : formatCount(hp),
  };
  const notYet = (key: string) => noviceLive(key) ? "" : " · ยังไม่มีผลในเกม";
  return COMBAT_ROW_IDS.map((id) => ({
    id,
    label: novice && id === "stat-hit" ? mage ? MAGIC_PENETRATION_LABEL : PENETRATION_LABEL : COMBAT_ROW_LABELS[id],
    value: values[id],
    hint: !combat ? "" : novice ? ({
      // (G4.59) โจมตีปกติของ Mage และ Cleric ใช้พลังโจมตี · สกิลใช้พลังโจมตีเวท
      "stat-atk":mage ? "ใช้กับโจมตีปกติเท่านั้น · STR +1 → ATK +1 · สกิลใช้ MATK" : atkHint(jobId),
      "stat-def":"คะแนนลดดาเมจตามสัดส่วน · VIT +1 → DEF +1",
      "stat-matk":jobId === "cleric" ? "INT +1 → MATK +1 และ MP สูงสุด +2 · เพิ่มทั้งดาเมจแสง ฮีล และโล่" : mage || !jobId ? "INT +1 → MATK +1 และ MP สูงสุด +2" : "อาชีพนี้ตีด้วยพลังโจมตี ค่านี้จึงไม่มีผล · INT เพิ่ม MP สูงสุด +2",
      "stat-hit":mage ? `${MAGIC_PENETRATION_BY} · ไม่นับเกราะเวทมอนส่วนนี้ ตีแรงขึ้น` : `DEX +1 → +${NOVICE.penetrationPerDex}% (สูงสุด ${NOVICE.penetrationCap}%) · ไม่นับเกราะมอนส่วนนี้ ตีแรงขึ้น`,
      // (G4.29) ค่าใหม่ของ G4.28: บอกแต้มที่เพิ่ม และค่าที่เซิร์ฟเวอร์ยังไม่ใช้ (logic/novice-live.ts)
      "stat-crit":`LUK +1 → +${NOVICE.critPerLuk}% (สูงสุด ${NOVICE.critCap}%)${notYet("critPct")} · ตีแรง ${noviceLive("critDamagePct") ? `${combat.critDamagePct ?? 150}% (LUK +1 → +${NOVICE.critDamagePerLuk}%)` : "×1.5"}`,
      "stat-aspd":`AGI +1 → +${NOVICE.attackSpeedPerAgi}% (สูงสุด +${NOVICE.attackSpeedCap}%) · ${noviceLive("attackSpeedPct") ? "ตีธรรมดาและสกิลที่ไม่มีคูลดาวน์เร็วขึ้น" : "ยังไม่มีผลในเกม"}`,
      "stat-maxhp":`VIT +1 → HP สูงสุด +${NOVICE.hpPerVit} · เลเวลขึ้น HP +${NOVICE.hpPerLevel}${jobId === "cleric" ? " · เพดานโล่สูงขึ้น" : ""}${combat.hpRegen === undefined ? "" : ` · ฟื้นเลือด ${hpRegenText(combat.hpRegen)}`}`,
    })[id] : combat.progression && id === "stat-atk" ? "STR หรือ DEX 1 แต้ม เพิ่มพลังโจมตี 1" : combat.progression && id === "stat-def" ? "VIT และ AGI เพิ่มพลังป้องกัน คำนวณหลังปัดเศษ" : combat.progression && id === "stat-crit" ? "LUK 1 แต้ม เพิ่มโอกาสคริติคอล 0.1 จุดเปอร์เซ็นต์" : combat.live || id === "stat-hit" || id === "stat-aspd" || id === "stat-crit" ? LIVE_HINT[id] : COMBAT_OFF_HINT,

  }));
}

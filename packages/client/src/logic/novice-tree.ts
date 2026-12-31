// (G5.82 แชมป์ 25 ธ.ค. 2026 เจ้าของสั่ง) ผังสกิล Novice ในหน้าต่างสกิล (K)
// Novice เห็นผังของตัวเอง: ท่ากดใช้ 3 ท่าแถวบน สกิลติดตัว 3 กรอบแถวล่าง แผงขวาแบบเดิม
// ผัง Warrior เป็นของตัวเองหลังเปลี่ยนอาชีพเท่านั้น (เซิร์ฟเวอร์ส่ง growth.skillTree)
// ข้อมูลสกิลอ่านจาก data/novice-skills.ts ของทีม H · ไม่มีเงื่อนไขก่อนเรียน จึงไม่มีเส้นเชื่อม
// ตำแหน่งเป็นหน่วยผังเทียบมุมซ้ายบนของกระดาน (แบบเดียวกับ SKILL_NODES) · กระดานกว้าง 745 คำอธิบายใต้ผังที่ y 546

import { NOVICE_SKILL_BOOK, noviceSkillDamage, noviceSkillEffect, type NoviceSkill } from "@upclass/shared/data/novice-skills.ts";
import { getMove } from "@upclass/shared/data/moves.ts";
import type { SkillRanks } from "@upclass/shared/data/class-books.ts";
import { skillMpCost } from "@upclass/shared/rules/mana.ts";
import { noviceSkillForMove } from "@upclass/shared/rules/novice-skills.ts";

export type NoviceLineId = "novice-active" | "novice-passive";

/** หัวแถว: ท่ากดใช้ (บน) สกิลติดตัว (ล่าง) · y = กึ่งกลางหัวแถว */
export const NOVICE_LINES: ReadonlyArray<{ id: NoviceLineId; y: number }> = [
  { id: "novice-active", y: 32 },
  { id: "novice-passive", y: 280 },
];

/** ช่องสกิล Novice: สามช่องต่อแถว ห่างเท่ากันกลางกระดาน */
export const NOVICE_NODES: Readonly<Record<string, { line: NoviceLineId; x: number; y: number }>> = {
  "novice.slash": { line: "novice-active", x: 170, y: 130 },
  "novice.push": { line: "novice-active", x: 372, y: 130 },
  "novice.breath": { line: "novice-active", x: 574, y: 130 },
  "novice.vigor": { line: "novice-passive", x: 170, y: 378 },
  "novice.body": { line: "novice-passive", x: 372, y: 378 },
  "novice.calm": { line: "novice-passive", x: 574, y: 378 },
};

export function noviceSkill(id: string): NoviceSkill | undefined {
  return NOVICE_SKILL_BOOK.get(id);
}

export function isNoviceSkill(id: string | undefined): boolean {
  return typeof id === "string" && NOVICE_SKILL_BOOK.has(id);
}

/** ท่าเดิมที่สกิล Novice ใช้ท่า ภาพ และเวลาออกท่า (ฟันฉับ = ดาบกวาด โล่ผลัก = กระแทกโล่) · ไม่มี = undefined */
export function noviceMoveId(id: string): string | undefined {
  return NOVICE_SKILL_BOOK.get(id)?.move;
}

/**
 * (G2.12 แชมป์ 25 ธ.ค.) รหัสที่ส่งให้เซิร์ฟเวอร์และเล่นท่าบนจอเมื่อกดสกิลบนแถบลัด
 * ฟันฉับ = ดาบกวาด โล่ผลัก = กระแทกโล่ (เซิร์ฟเวอร์ของทีม H นับท่าเดิมของตัวผัง Novice เป็นสกิล Novice: ระดับ มานา ดาเมจ จากตาราง Novice)
 * พักหายใจลึกไม่มีท่า = รหัสเดิม (ฉากส่งเองทางแยก) · สกิลอาชีพอื่น = รหัสเดิม
 */
export function skillMoveOf(id: string): string {
  return NOVICE_SKILL_BOOK.get(id)?.move ?? id;
}

/**
 * (G2.12) มานาที่สกิลนี้ใช้ · สกิล Novice = ตาราง Novice (ฟันฉับ 6 ไม่ใช่ 8 ของดาบกวาด)
 * ผัง Novice กดรหัสท่าเดิม (ดาบกวาด กระแทกโล่) = มานาของสกิล Novice ที่ใช้ท่านั้น แบบเดียวกับเซิร์ฟเวอร์ · อื่น ๆ = skillMpCost เดิม
 * (G4.50) ranks = ระดับสกิลที่เซิร์ฟเวอร์บอก: มานาขึ้นตามระดับ · ไม่รู้ระดับ = ราคาของระดับ 1
 */
export function skillMpOf(id: string, ranks: SkillRanks | undefined, noviceTree = false): number {
  const novice = NOVICE_SKILL_BOOK.get(id) ?? (noviceTree ? noviceSkillForMove(id) : undefined);
  const own = novice?.id ?? id;
  return skillMpCost(own, ranks?.[own] ?? 1);
}

/** คำอธิบายผลของระดับนี้ ({v} ในตาราง = ผลของระดับ) · ยังไม่เรียน = บอกผลของระดับ 1 · ฟันฉับ โล่ผลัก ไม่มี {v} (ตัวเลขดาเมจอยู่ในแผงขวา) */
export function noviceEffectText(id: string, rank: number): string {
  const s = NOVICE_SKILL_BOOK.get(id);
  if (!s) return "";
  return s.detail.replace("{v}", String(noviceSkillEffect(id, Math.max(1, rank))));
}

/**
 * แผงขวา: เปรียบเทียบผลตามระดับ (แบบเดียวกับ skillDetails ของ Warrior · รายการทุกระดับเติมใน skill-details.ts)
 * ฟันฉับ โล่ผลัก: ดาเมจพื้นฐานจาก noviceSkillDamage ของทีม H (ตัวเลขเดียวกับที่เซิร์ฟเวอร์ใช้ตี · 60 / 69 / 78) · สกิลอื่น: เปอร์เซ็นต์ของระดับ
 */
export function noviceDetails(id: string, actual: number, planned: number) {
  const s = NOVICE_SKILL_BOOK.get(id);
  if (!s) return undefined;
  const hits = noviceSkillDamage(id, 1) !== undefined;
  const amount = (level: number) => (hits ? noviceSkillDamage(id, level) ?? 0 : noviceSkillEffect(id, level));
  const unit = hits ? "" : "%";
  const value = (level: number) => (level === 0 ? "ยังไม่เรียน" : `${amount(level)}${unit}`);
  const next = planned < s.maxRank ? planned + 1 : undefined;
  const columns = [{ kind: "actual", title: "ปัจจุบัน", rank: actual, value: value(actual) }];
  if (planned > actual) columns.push({ kind: "plan", title: "ในแผน", rank: planned, value: value(planned) });
  if (next !== undefined) columns.push({ kind: "next", title: "ถัดไป", rank: next, value: value(next) });
  const delta = next === undefined ? "ระดับสูงสุด"
    : !planned ? "เมื่อเรียนครั้งแรก"
    : `+${amount(next) - amount(planned)}${hits ? " หน่วย" : "%"}`;
  const label = s.kind === "passive" ? "ผลติดตัว" : s.id === "novice.breath" ? "ฟื้นเลือด (% ของ HP สูงสุด)" : "ดาเมจกายภาพพื้นฐาน";
  return { label, columns, delta };
}

/** คูลดาวน์และเวลาออกท่าในแผงขวา: คูลดาวน์จากตาราง Novice เวลาออกท่าจากท่าเดิม */
export function noviceTiming(id: string): { cooldownMs?: number; castMs?: number } {
  const s = NOVICE_SKILL_BOOK.get(id);
  if (!s || s.kind === "passive") return {};
  const move = s.move ? getMove(s.move) : undefined;
  return { cooldownMs: s.cooldownMs, castMs: move?.beats[0]?.swingAtMs };
}

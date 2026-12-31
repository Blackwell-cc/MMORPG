// (G5.81 + G4.8 แชมป์ ทีม H 25 ธ.ค. 2026 เจ้าของสั่ง) ผังสกิล Novice และการรีเซ็ตแต้มสกิล
// เจ้าของลองรุ่นออนไลน์: Novice เริ่มมาเป็นสกิล Warrior ซึ่งผิด · ต้องเป็นสกิลของ Novice กดใช้ 3 ติดตัว 3
// เริ่มมามีท่ากดใช้ 1 ท่า (ฟันฉับ ระดับ 1) · สกิล Warrior Archer Mage ใช้ได้หลังเปลี่ยนอาชีพเท่านั้น
// รีเซ็ตแต้มสกิลทั้งหมด: ฟรีถึงเลเวล 30 หลังจากนั้นใช้ตั๋วคืนวิชา 1 ใบ
//
// ท่าและภาพใช้ของเดิมที่ Novice เล่นได้แล้ว (move): ฟันฉับ = ท่าดาบกวาด · โล่ผลัก = ท่ากระแทกโล่ · พักหายใจลึก = แสงฟื้นเลือดเดิม
// ตัวเลข (effect ต่อระดับ) เป็นค่าทดลองของทีม H วัดให้ Lv 10 ยังอยู่ใน 15–20 นาที · รอเจ้าของ
// เซิร์ฟเวอร์ตัดสินทุกอย่าง (growth/novice-skills.ts) หน้าจออ่านตารางนี้อย่างเดียว

import type { SkillDef } from "./growth.ts";
import { SKILL_RESET_CARDS } from "./items.ts";
import type { MoveDef } from "./moves.ts";
import { WARRIOR_SKILL1, WARRIOR_SKILLS, warriorSkillDamage } from "./warrior.ts";

export interface NoviceSkill extends SkillDef {
  /** ท่าเดิมที่สกิลนี้ใช้ท่าและภาพ (moveId ในตารางท่า) · ไม่มี = ติดตัว หรือแสงฟื้นเลือด */
  move?: string;
  /**
   * ผลต่อระดับ (ช่อง 0 = ระดับ 1):
   * ฟันฉับ โล่ผลัก = ดาเมจเป็นเปอร์เซ็นต์ของท่าเดิมตอนนี้ (ดาบกวาด 60 · กระแทกโล่ 50) · พักหายใจลึก = ฟื้นเปอร์เซ็นต์ของ HP สูงสุด
   * มือใหม่ไฟแรง = ตีธรรมดาแรงขึ้นเปอร์เซ็นต์ · ร่างกายแข็งแรง = HP สูงสุดเพิ่มเปอร์เซ็นต์ · ใจนิ่ง = มานาฟื้นไวขึ้นเปอร์เซ็นต์
   */
  effect: readonly number[];
  /** คูลดาวน์ของท่ากดใช้ (มิลลิวินาที) · ติดตัว = 0 */
  cooldownMs: number;
  /**
   * คำอธิบายสั้นสำหรับหน้าต่างสกิล ({v} = ผลของระดับนั้น) · ไม่อ้างชื่อท่าอื่น (ผู้เล่นใหม่ไม่รู้จัก)
   * ฟันฉับ โล่ผลัก ไม่มี {v}: หน้าจอโชว์ดาเมจเป็นตัวเลขจาก noviceSkillDamage (60 ถึง 78)
   */
  detail: string;
}

const skill = (s: Omit<NoviceSkill, "codexId" | "inGame" | "needs"> & { needs?: SkillDef["needs"] }): NoviceSkill =>
  ({ ...s, codexId: s.id, needs: s.needs ?? null, inGame: true });

/** ผัง Novice 6 สกิล · ระดับสูงสุดท่าละ 5 (G5.111 28 ธ.ค. เดิม 3 · ระดับ 5 แรงเท่าระดับ 3 เดิม) · ท่ากดใช้ใช้มานาอย่างน้อย 6 (เจ้าของกำหนด 23 ธ.ค.) */
export const NOVICE_SKILLS: readonly NoviceSkill[] = [
  skill({ id: "novice.slash", name: "ฟันฉับ", kind: "active", startRank: 1, maxRank: 5, mpCost: 6, cooldownMs: 1280,
    move: "warrior.skill1", effect: [100, 107, 115, 122, 130], detail: "ฟันกวาดเป็นพัดด้านหน้า" }),
  skill({ id: "novice.push", name: "โล่ผลัก", kind: "active", startRank: 0, maxRank: 5, mpCost: 8, cooldownMs: 6000,
    move: "warrior.bash", effect: [100, 110, 120, 130, 140], detail: "ใช้โล่ดันศัตรูด้านหน้า ผลักถอยและทำให้ชะงัก" }),
  skill({ id: "novice.breath", name: "พักหายใจลึก", kind: "active", startRank: 0, maxRank: 5, mpCost: 10, cooldownMs: 15000,
    effect: [15, 18, 20, 23, 25], detail: "หายใจลึกฟื้นเลือด {v}% ของ HP สูงสุด" }),
  skill({ id: "novice.vigor", name: "มือใหม่ไฟแรง", kind: "passive", startRank: 0, maxRank: 5, mpCost: 0, cooldownMs: 0,
    effect: [5, 8, 10, 13, 15], detail: "ตีธรรมดาแรงขึ้น {v}%" }),
  skill({ id: "novice.body", name: "ร่างกายแข็งแรง", kind: "passive", startRank: 0, maxRank: 5, mpCost: 0, cooldownMs: 0,
    effect: [6, 9, 12, 15, 18], detail: "HP สูงสุดเพิ่ม {v}%" }),
  skill({ id: "novice.calm", name: "ใจนิ่ง", kind: "passive", startRank: 0, maxRank: 5, mpCost: 0, cooldownMs: 0,
    effect: [25, 38, 50, 63, 75], detail: "มานาฟื้นไวขึ้น {v}%" }),
];

export const NOVICE_SKILL_BOOK: ReadonlyMap<string, NoviceSkill> = new Map(NOVICE_SKILLS.map((s) => [s.id, s]));

/**
 * (G5.110 เจ้าของสั่ง 28 ธ.ค. 2026) ฟันฉับสั้นและแคบกว่าดาบกวาดของ Warrior (320 หน่วย 164 องศา) ให้ดูเป็นสกิลเริ่มต้น
 * ยาวกว่าตีปกติ (165–194) นิดเดียว · ท่าทาง เวลา และคูลดาวน์เดิม · เซิร์ฟเวอร์ใช้ตัดสิน หน้าจอใช้วาดและเลือกเป้า
 */
export const NOVICE_SLASH_AREA = { reach: 210, degrees: 110, push: 48 } as const;
export const NOVICE_SLASH_MOVE: MoveDef = {
  ...WARRIOR_SKILL1,
  name: "ฟันฉับ",
  spread: (NOVICE_SLASH_AREA.degrees * Math.PI) / 180,
  beats: WARRIOR_SKILL1.beats.map((b) => ({ ...b, reach: NOVICE_SLASH_AREA.reach, push: NOVICE_SLASH_AREA.push })),
};

/** ท่าที่ตัวนี้เล่นจริง: Novice ฟันดาบกวาด = ฟันฉับ (พัดเล็ก) · ท่าอื่นและอาชีพอื่นได้ท่าเดิม */
export function moveForClass<T extends MoveDef | undefined>(move: T, novice: boolean | undefined): T {
  return novice && move?.moveId === NOVICE_SLASH_MOVE.moveId ? (NOVICE_SLASH_MOVE as T) : move;
}

/** ผลของสกิล Novice ที่ระดับ rank · ยังไม่เรียน (0) หรือไม่ใช่สกิล Novice = 0 · เกินระดับสูงสุดใช้ค่าระดับสูงสุด */
export function noviceSkillEffect(id: string, rank: number): number {
  const s = NOVICE_SKILL_BOOK.get(id);
  if (!s || !(rank >= 1)) return 0;
  return s.effect[Math.min(s.effect.length, Math.floor(rank)) - 1] ?? 0;
}

/**
 * (G5.81) ดาเมจพื้นฐานของสกิล Novice ที่ระดับ rank (ก่อนคูณเลเวลและค่าพลัง เหมือนตัวเลขดาเมจในหน้าต่างสกิล Warrior)
 * ฟันฉับ 60 64 69 73 78 · โล่ผลัก 50 55 60 65 70 · ระดับ 0 = 0 · สกิลที่ไม่ได้ตีมอน (ฟื้นเลือด ติดตัว) = undefined
 * เซิร์ฟเวอร์ใช้ฟังก์ชันนี้ตัดสินดาเมจจริง: ตัวเลขบนหน้าจอกับที่โดนจริงจึงตรงกันเสมอ
 */
export function noviceSkillDamage(id: string, rank: number): number | undefined {
  const s = NOVICE_SKILL_BOOK.get(id);
  const move = s?.move ? WARRIOR_SKILLS[s.move] : undefined;
  if (!s || !move) return undefined;
  if (!(rank >= 1)) return 0;
  return Math.round(warriorSkillDamage(move.moveId, 1, move.beats[0]?.damage ?? 0) * noviceSkillEffect(id, rank) / 100);
}

/**
 * (G4.8 เจ้าของสั่ง 25 ธ.ค.) รีเซ็ตแต้มสกิลทั้งหมดของผังปัจจุบัน (C2S.resetSkills)
 * เลเวลตัวละครไม่เกิน freeUntilLevel = ฟรี · สูงกว่า = หักตั๋วคืนวิชา 1 ใบในรายการเดียวกับการคืนแต้ม
 */
export const SKILL_RESET = { freeUntilLevel: 30, tickets: SKILL_RESET_CARDS } as const;

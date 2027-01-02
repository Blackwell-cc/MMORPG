import { SOUL_SKILLS } from "@upclass/shared/data/soul-skills.ts";
// (G5.128 แชมป์ 30 ธ.ค. 2026) สกิลไหนใช้ช่องไหนของแผ่นไอคอนรวม (Mage Assassin Cleric) · ไฟล์ภาพอยู่ที่ art/hud/skill-sprite.ts
// แถบลัด ภาพที่ลาก มือถือ และหน้าต่าง AUTO อ่านจากที่นี่ที่เดียว · Warrior Novice = skillArt (v109-art.ts) · Archer = archer-skill-board.ts
// อาชีพใหม่ที่มีแผ่นไอคอน = เพิ่มที่นี่ (class-skills-guard.test.ts ไม่ผ่านถ้าสกิลไม่มีภาพ)
import { ASSASSIN_SKILL_BOOK } from "@upclass/shared/data/assassin.ts";
import { book as CLERIC_SKILL_BOOK, byId as CLERIC_SKILLS, keyOf } from "@upclass/shared/data/cleric-plan.ts";
import { MAGE_SKILL_BOOK } from "@upclass/shared/data/mage-skills.ts";

export type SkillSheet = "soul-binder" | "mage" | "assassin" | "cleric";
export interface SheetIcon {
  sheet: SkillSheet;
  columns: number;
  rows: number;
  cell: number;
  /** ส่วนของช่องที่ตัดทิ้งรอบขอบ (กันรอยต่อของแผ่น) */
  inset?: number;
}

export function sheetIconOf(id: string): SheetIcon | undefined {
  if(SOUL_SKILLS.has(id))return {sheet:"soul-binder",columns:4,rows:4,cell:Array.from(SOUL_SKILLS.keys()).indexOf(id)};
  const knife = ASSASSIN_SKILL_BOOK.get(id);
  if (knife) return { sheet: "assassin", columns: 5, rows: 3, cell: knife.cell };
  // แผ่นของ Cleric 404 px ช่องละ 101 px ตัดขอบครึ่งพิกเซล (ตามกระดานสกิลของ Codex)
  if (CLERIC_SKILL_BOOK.has(id)) return { sheet: "cleric", columns: 4, rows: 4, cell: CLERIC_SKILLS[keyOf(id)].index, inset: 0.5 / 101 };
  const spell = MAGE_SKILL_BOOK.get(id);
  return spell && { sheet: "mage", columns: 4, rows: 5, cell: spell.cell };
}

/** กรอบที่ตัดจากแผ่น เป็นสัดส่วนของทั้งแผ่น (0–1) */
export function iconCut({ columns, rows, cell, inset = 0 }: SheetIcon): { x: number; y: number; w: number; h: number } {
  return {
    x: ((cell % columns) + inset) / columns, y: (Math.floor(cell / columns) + inset) / rows,
    w: (1 - 2 * inset) / columns, h: (1 - 2 * inset) / rows,
  };
}

// (G12.13 แชมป์) ภาพสกิล Mage และ Archer ในช่องแถบลัดของหน้าต่าง AUTO: ใช้ภาพชุดเดียวกับแถบลัดและหน้าต่างสกิล (ไม่มีภาพใหม่)
// Mage = แผ่นไอคอนเวท 541 (mageSkillSprite) · Archer = ภาพกระดานสกิล board.png ตามกรอบ ART และ tempest.svg
import { ARCHER_SKILL_BOOK } from "@upclass/shared/data/archer.ts";
import { mageSkillSprite } from "../scenes/mage-541-picker.ts";
import { setArcherIcon } from "./archer-skill-board.ts";
import { el } from "./town-panels.ts";

const ARCHER_BOARD = `${import.meta.env?.BASE_URL ?? "/"}art/archer-skills/board.png`;

/** ใส่ภาพสกิล Mage/Archer ลงช่อง · คืน false ถ้าสกิลนี้ไม่มีภาพในชุดเดิม (ให้ผู้เรียกใช้ชื่อสั้นแทน) */
export function autoSkillFace(id: string, face: HTMLElement): boolean {
  const mage = mageSkillSprite(id);
  if (mage) {
    const art = el("i", "au-skill-art", face);
    art.style.backgroundImage = `url(${mage.src})`;
    art.style.backgroundSize = `300% ${mage.rows * 100}%`;
    art.style.backgroundPosition = `${(mage.cell % 3) * 50}% ${(Math.floor(mage.cell / 3) * 100) / (mage.rows - 1)}%`;
    return true;
  }
  const archer = ARCHER_SKILL_BOOK.get(id);
  if (archer) {
    const art = el("i", "au-skill-art", face);
    setArcherIcon(art, archer.codexId as Parameters<typeof setArcherIcon>[1]);
    if (!art.style.backgroundImage) art.style.backgroundImage = `url(${ARCHER_BOARD})`;
    return true;
  }
  return false;
}

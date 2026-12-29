// (G12.13 แชมป์) ภาพสกิล Mage และ Archer ในช่องแถบลัดของหน้าต่าง AUTO: ใช้ภาพชุดเดียวกับแถบลัดและหน้าต่างสกิล (ไม่มีภาพใหม่)
// Mage = แผ่นไอคอนเวท 541 (mageSkillSprite) · Archer = ภาพกระดานสกิล board.png ตามกรอบ ART และ tempest.svg
import { ARCHER_SKILL_BOOK } from "@upclass/shared/data/archer.ts";
import { ASSASSIN_SKILL_BOOK } from "@upclass/shared/data/assassin.ts";
import assassinIcons from "../../../../previews/assassin-skill-board/icons-v2.png?url";
import { applyMageSprite, mageSkillSprite } from "../scenes/mage-541-picker.ts";
import { setArcherIcon } from "./archer-skill-board.ts";
import { el } from "./town-panels.ts";

const ARCHER_BOARD = `${import.meta.env?.BASE_URL ?? "/"}art/archer-skills/board.png`;

/** ใส่ภาพสกิล Mage/Archer ลงช่อง · คืน false ถ้าสกิลนี้ไม่มีภาพในชุดเดิม (ให้ผู้เรียกใช้ชื่อสั้นแทน) */
export function autoSkillFace(id: string, face: HTMLElement): boolean {
  const knife = ASSASSIN_SKILL_BOOK.get(id);
  const mage = knife ? { src: assassinIcons, columns: 5, rows: 3, cell: knife.cell } : mageSkillSprite(id);
  if (mage) {
    const art = el("i", "au-skill-art", face);
    applyMageSprite(art,mage);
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

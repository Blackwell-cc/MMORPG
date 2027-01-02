// (G12.13 แชมป์) ภาพสกิล Mage และ Archer ในช่องแถบลัดของหน้าต่าง AUTO: ใช้ภาพชุดเดียวกับแถบลัดและหน้าต่างสกิล (ไม่มีภาพใหม่)
// Mage = แผ่นไอคอนเวท 541 (mageSkillSprite) · Archer = ภาพกระดานสกิล board.png ตามกรอบ ART และ tempest.svg
import { ARCHER_SKILL_BOOK } from "@upclass/shared/data/archer.ts";
import { applySkillSprite, classSkillSprite } from "../art/hud/skill-sprite.ts";
import { setArcherIcon } from "./archer-skill-board.ts";
import { el } from "./town-panels.ts";

import { SOUL_SKILLS } from "@upclass/shared/data/soul-skills.ts";
const soulIndices = new Map([...SOUL_SKILLS.keys()].map((id,index)=>[id,index]));
const soulAtlas = new URL("../art/soul/atlas.png",import.meta.url).href;
const ARCHER_BOARD = `${import.meta.env?.BASE_URL ?? "/"}art/archer-skills/board.png`;

/** ใส่ภาพสกิล Mage/Archer ลงช่อง · คืน false ถ้าสกิลนี้ไม่มีภาพในชุดเดิม (ให้ผู้เรียกใช้ชื่อสั้นแทน) */
export function autoSkillFace(id: string, face: HTMLElement): boolean {
  // (G5.128) Mage Assassin Cleric: แผ่นไอคอนรวมชุดเดียวกับแถบลัด (skill-sprite.ts)
  if (id.startsWith("soul.")) {
    const index = soulIndices.get(id);
    if (typeof index !== "number") return false;
    el("i", "au-skill-art", face).style.background =
      'url("' + soulAtlas + '") ' + (0.16 + 33.22 * (index % 4)) + "% " + (0.16 + 33.22 * Math.floor(index / 4)) + "% /404% 404%";
    return true;
  }
  const sprite = classSkillSprite(id);
  if (sprite) {
    applySkillSprite(el("i", "au-skill-art", face), sprite);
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

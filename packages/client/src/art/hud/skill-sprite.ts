// (G5.128 แชมป์ 30 ธ.ค. 2026) ไฟล์แผ่นไอคอนสกิลของ Mage Assassin Cleric · ช่องไหนเป็นสกิลไหนอยู่ที่ logic/skill-icon.ts
import { WINGS,dawnEnabled,dawnFull,dawnCell,apostateFull,apostateCell,clericCell } from "@upclass/shared/data/cleric-ii.ts";
import assassinIcons from "../../../../../previews/assassin-skill-board/icons-v2.png?url";
import clericIcons from "../../../../../previews/cleric-skill-board/icons.png?url";
import mageIcons from "../world/mage-class1.webp?url";
import { iconCut, sheetIconOf, type SheetIcon, type SkillSheet } from "../../logic/skill-icon.ts";

const SHEETS: Readonly<Record<SkillSheet, string>> = { mage: mageIcons, assassin: assassinIcons, cleric: clericIcons };

export type SkillSprite = SheetIcon & { src: string };

export function classSkillSprite(id: string): SkillSprite | undefined {
  if (import.meta.env?.DEV && ((apostateFull && apostateCell(id)>=0) || (dawnEnabled && (id===WINGS.id || (dawnFull && dawnCell(id)>=0)))))
    return {sheet:"cleric",columns:4,rows:4,cell:clericCell(id),inset:.012,src:"/dawn-skills.png"};
  const icon = sheetIconOf(id);
  return icon && { ...icon, src: SHEETS[icon.sheet] };
}

/** ใส่ภาพเป็นพื้นหลังเต็มกรอบของ element */
export function applySkillSprite(art: HTMLElement, sprite: SkillSprite): void {
  const { x, y, w, h } = iconCut(sprite);
  art.style.backgroundImage = `url("${sprite.src}")`;
  art.style.backgroundSize = `${100 / w}% ${100 / h}%`;
  art.style.backgroundPosition = `${(x * 100) / (1 - w)}% ${(y * 100) / (1 - h)}%`;
}

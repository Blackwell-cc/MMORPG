import { MEADOW_GRADES, meadowLevel, optionText, type Quality } from "@upclass/shared/data/meadow-quality.ts";

export function paintQuality(slot: HTMLElement, item?: {itemTypeId?: string; quality?: Quality}) {
  const quality = item?.quality;
  slot.style.boxShadow = "";
  slot.removeAttribute("title");
  if (!quality || !item?.itemTypeId) return;
  const grade = MEADOW_GRADES[quality.grade];
  slot.style.boxShadow = "inset 0 0 0 2px " + grade.color + ", inset 0 0 18px " + grade.color + "55";
  const badge = document.createElement("span");
  badge.className = "gear-level";
  slot.appendChild(badge);
  badge.textContent = "Lv." + meadowLevel(item.itemTypeId);
  badge.style.cssText = "position:absolute;z-index:2;left:3px;bottom:3px;background:#11201fee;border-radius:4px;font:bold 11px/14px sans-serif;padding:0 3px;pointer-events:none;color:" + grade.color;
  slot.title = [grade.name, badge.textContent, ...quality.options.map(optionText)].join(" · ");
}

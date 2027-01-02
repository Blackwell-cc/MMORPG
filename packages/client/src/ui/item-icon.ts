import {icon as soulIcon} from "../art/soul/body.ts";
// ไอคอนไอเทมใน UI (ร้าน D2 · กระเป๋า V88) · ลูกทีม ค รอบ 12
// เลือกด้วยรหัสไอเทมจริง (pickItemIcon): ภาพ V93 · เหรียญใช้ภาพเหรียญของ HUD · รหัสที่ไม่รู้จักได้วงกลมเส้นประ "?" (รูปทรง UI ธรรมดา ไม่ใช่ภาพไอเทมใหม่)
// (V97) ไอเทมที่มีข้อมูลจริงแต่ยังไม่มีภาพ = ป้าย unknown-48/64 ของ Codex · รหัสที่ไม่มีข้อมูลเลยยังเป็นวงกลมเส้นประ

import { HUD_ASSETS, iconBackground } from "../art/hud/assets.ts";
import { windowPicture } from "../art/ui/board-picture.ts";
import { ICON } from "../art/hud/paint.ts";
import { pickItemIcon } from "../art/ui/item-art.ts";
import { el, img } from "./town-panels.ts";

const STYLE_ID = "upclass-item-icon";

function ensureStyle(): void {
  if (typeof document === "undefined" || document.getElementById(STYLE_ID)) return;
  const s = document.createElement("style");
  s.id = STYLE_ID;
  s.textContent = `
.ui-item{display:block;flex:none;object-fit:contain;pointer-events:none;user-select:none;-webkit-user-drag:none}
.ui-item-coin{background:url("${HUD_ASSETS.icons.url}") 0 0/500% 500% no-repeat}
.ui-item-fallback{box-sizing:border-box;border-radius:50%;border:2px dashed #8b7a5c;background:#efe3c4;color:#6d5d42;
  display:flex;align-items:center;justify-content:center;font:700 1em/1 Prompt,"Noto Sans Thai",system-ui,sans-serif}
`;
  document.head.appendChild(s);
}

/**
 * วางไอคอนของรหัสไอเทมนี้ขนาด size (px ในผังของหน้าต่าง)
 * prefer: 64 = ช่องกระเป๋า (ภาพ jelly-64) · 48 = การ์ดร้าน ตะกร้า (ภาพ jelly-48) · ไม่ระบุ = เลือกตามขนาด
 */
export function itemIcon(itemTypeId: string | undefined, parent: HTMLElement, size: number, className = "", prefer?: 48 | 64, held = false): HTMLElement {
  ensureStyle();
  if(itemTypeId?.startsWith("sb-gear-")){
    const icon=document.createElement("img");
    icon.width=icon.height=size;icon.className="ui-item "+className;icon.draggable=false;
    icon.dataset.icon="art";parent.appendChild(icon);soulIcon(icon,itemTypeId);return icon;
  }
  const pick = pickItemIcon(itemTypeId, size, prefer);
  let node: HTMLElement;
  if (pick.kind === "art" || pick.kind === "unknown") {
    // (G9.80 ต่อ 2) held = ไอคอนในหน้าต่างที่ยังปิด: รอภาพในจอแรกครบ · เปิดหน้าต่าง = เริ่มทันที (board-picture.ts)
    node = held ? windowPicture(pick.url, img("", `ui-item ${className}`, parent, true)) : img(pick.url, `ui-item ${className}`, parent);
    node.setAttribute("draggable", "false");
  } else if (pick.kind === "coin") {
    node = el("i", `ui-item ui-item-coin ${className}`, parent);
    node.style.backgroundPosition = iconBackground(ICON.coin);
  } else {
    node = el("i", `ui-item ui-item-fallback ${className}`, parent);
    node.textContent = "?";
    node.style.fontSize = `${Math.round(size * 0.45)}px`;
  }
  node.dataset.icon = pick.kind;
  node.style.width = node.style.height = `${size}px`;
  node.setAttribute("aria-hidden", "true");
  return node;
}

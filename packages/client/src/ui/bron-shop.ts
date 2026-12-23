import { forgeStat } from "@upclass/shared/data/forge.ts";
import { bonusLines, trainingOf } from "@upclass/shared/data/training.ts";
import { equipmentOf } from "@upclass/shared/data/equipment.ts";
import { ITEM_TYPES } from "@upclass/shared/data/items.ts";
import { EXTRA_ITEM_ICONS } from "../art/ui/item-art.ts";
import { itemSources } from "../logic/bag-v88.ts";
import "./bron-shop.css";
import { windowPicture } from "../art/ui/board-picture.ts";

function label(parent: HTMLElement, tag: string, value: string, cls = "") {
  const node = document.createElement(tag);
  node.textContent = value;
  node.className = cls;
  parent.append(node);
  return node;
}

export function bronHeader(panel: HTMLElement, switchTab: (forge: boolean) => void) {
  const nav = label(panel, "div", "", "bron-nav");
  for (const [title, icon] of [["ร้านอุปกรณ์", "shop"], ["ตีบวก", "upgrade"], ["สร้างอุปกรณ์", "make"], ["หลอมคืน", "melt"]] as const) {
    const tab = label(nav, "span", title);
    // (G9.80 ต่อ 2) แท็บสร้างพร้อมร้าน (หน้าต่างยังปิด): ไอคอนรอภาพในจอแรกครบ · เปิดร้าน = เริ่มทันที · ระหว่างรอเห็นชื่อแท็บ
    const image = windowPicture("/art/bron/" + icon + ".svg", document.createElement("img"));
    image.alt = "";
    tab.prepend(image);
    if (icon === "upgrade" || icon === "shop") {
      tab.dataset.tab = icon;
      tab.setAttribute("role", "button");
      tab.tabIndex = 0;
      tab.onclick = () => switchTab(icon === "upgrade");
      tab.onkeydown = e => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); tab.click(); }
      };
    } else {
      tab.title = "ยังไม่เปิดให้บริการ";
      tab.setAttribute("aria-disabled", "true");
    }
  }
}

export function bronGroup(grid: HTMLElement, weapon: boolean) {
  const title = label(grid, "div", "", "bron-group");
  const img = document.createElement("img");
  img.src = "/art/v97/shop-" + (weapon ? "weapon" : "gear") + ".png";
  img.alt = "";
  title.append(img);
  label(title, "b", weapon ? "อาวุธฝึกหัด" : "ชุดฝึกหัด");
  label(title, "small", weapon ? "· Lv. 10 ขึ้นไป" : "· Lv. 5 ขึ้นไป");
}

// Place against the stage, outside the scrolling grid. Measure after fonts and HUD scale.
// (G7.113) คืน true = ผูกกล่องของบรอนแล้ว · false = ไม่ใช่อุปกรณ์ (ร้านใช้กล่องลอยกลางแทน)
export function bronInfo(stage: HTMLElement, card: HTMLButtonElement, id: string, price: number | undefined, buying: boolean, level = 0): boolean {
  const item = trainingOf(id);
  const def = equipmentOf(id);
  if (!def) return false;
  const hide = () => stage.querySelector(".bron-tip")?.remove();
  const show = () => {
    hide();
    const tip = label(stage, "div", "", "bron-tip");
    tip.setAttribute("role", "tooltip");
    const head = label(tip, "div", "", "bron-top");
    const icon = document.createElement("img");
    icon.src = EXTRA_ITEM_ICONS[id]!;
    icon.alt = "";
    head.append(icon);
    const caption = label(head, "div", "");
    label(caption, "b", ITEM_TYPES[id]!.name + (level ? " +" + level : ""));
    label(caption, "small", "ระดับธรรมดา");
    const row = (title: string, value: string, cls = "") => {
      const line = label(tip, "div", title, "bron-row " + cls);
      label(line, "b", value);
    };
    const role = def.hand === "staff" ? "Mage" : def.hand === "bow" ? "Archer" : def.hand ? "Warrior" : "ทุกอาชีพ";
    row("อาชีพที่สวมได้", item?.role ?? role);
    row("เลเวลขั้นต่ำ", "Lv. " + def.minLevel);
    if (item) {
      for (const [stat, n] of bonusLines(item)) row(stat, "+" + n, "bron-stat");
      label(tip, "p", item.lore);
    } else {
      const source = itemSources(id).map(m => m.monsterName).join(" · ");
      if (source) label(tip, "p", "ดรอปจาก " + source);
    }
    const upgrade = forgeStat(id);
    if (level && upgrade) row("ตีบวกเพิ่ม" + upgrade.label, "+" + level, "bron-stat");
    if (price !== undefined) row(buying ? "ราคาซื้อ" : "ราคาขาย", price.toLocaleString("en-US") + " เหรียญ", "bron-price");
    card.setAttribute("aria-description", tip.innerText);
    const box = stage.getBoundingClientRect(), at = card.getBoundingClientRect();
    const scale = box.width / stage.offsetWidth;
    const x = (at.left - box.left) / scale - tip.offsetWidth - 10;
    tip.style.left = (x >= 0 ? x : (at.right - box.left) / scale + 10) + "px";
    tip.style.top = Math.max(4, Math.min((at.top - box.top) / scale - 60, stage.offsetHeight - tip.offsetHeight - 4)) + "px";
  };
  card.addEventListener("pointerenter", show);
  card.addEventListener("pointerleave", hide);
  card.addEventListener("focus", show);
  card.addEventListener("blur", hide);
  return true;
}

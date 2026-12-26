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

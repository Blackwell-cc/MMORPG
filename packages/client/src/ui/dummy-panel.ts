// (G3.12 แชมป์ ทีม E 26 ธ.ค. 2026) กรอบผลหุ่นวัดดาเมจ: รวม ต่อวินาที แรงสุด · เห็นเฉพาะคนตี
// ที่เดียว ขนาดเดียว และสีเดียวกับกรอบมอน (ui/monster-panel.ts) ซึ่งไม่ขึ้นในเมือง จึงไม่ซ้อนกัน
// ดันข้อความแจ้งกลางจอลงด้วยตัวแปร --mp-push ตัวเดียวกัน (กฎ CSS อยู่ใน monster-panel.ts)
import type { DummyMeterView } from "../logic/dummy-meter.ts";
import { MONSTER_PANEL_SIZE, monsterPanelPlace } from "../logic/monster-panel.ts";
import { TOWN_DUMMY } from "@upclass/shared/data/town-dummy.ts";

const STYLE_ID = "dpanel-style";
const S = MONSTER_PANEL_SIZE;
const CELLS = [["total", "ดาเมจรวม"], ["dps", "ต่อวินาที"], ["best", "แรงสุด"]] as const;

export class DummyPanel {
  readonly root: HTMLElement;
  private readonly note: HTMLElement;
  private readonly cells = {} as Record<(typeof CELLS)[number][0], HTMLElement>;
  private placeKey = "";
  private key = "";
  private push = 0;

  constructor(private readonly host: HTMLElement) {
    ensureStyle();
    this.root = document.createElement("section");
    this.root.className = "dpanel";
    this.root.hidden = true;
    this.root.setAttribute("aria-label", "ผลหุ่นวัดดาเมจ");
    host.insertBefore(this.root, host.querySelector(".ahud"));
    const add = (tag: string, cls: string, parent: HTMLElement, text = ""): HTMLElement => {
      const n = document.createElement(tag);
      n.className = cls;
      n.textContent = text;
      parent.appendChild(n);
      return n;
    };
    const head = add("div", "dp-head", this.root);
    add("b", "", head, TOWN_DUMMY.name);
    this.note = add("span", "dp-note", head);
    const row = add("div", "dp-row", this.root);
    for (const [id, label] of CELLS) {
      const cell = add("div", "dp-cell", row);
      this.cells[id] = add("b", "", cell);
      add("span", "", cell, label);
    }
  }

  place(width: number, height: number, percent: number): void {
    const key = `${width}x${height}@${percent}`;
    if (key === this.placeKey) return;
    this.placeKey = key;
    const p = monsterPanelPlace(width, height, percent);
    this.root.style.transform = `translate(${p.x}px,${p.y}px) scale(${p.scale})`;
    this.push = p.noticePush;
    if (!this.root.hidden) this.host.style.setProperty("--mp-push", `${this.push}px`);
  }

  update(v: DummyMeterView | undefined): void {
    if (!v) {
      if (this.root.hidden) return;
      this.root.hidden = true;
      this.key = "";
      this.host.style.setProperty("--mp-push", "0px");
      return;
    }
    const key = `${v.total}|${v.dps}|${v.best}|${v.note}`;
    if (key !== this.key) {
      this.key = key;
      for (const [id] of CELLS) this.cells[id].textContent = v[id];
      this.note.textContent = v.note;
      this.root.classList.toggle("dp-over", v.over);
    }
    if (!this.root.hidden) return;
    this.root.hidden = false;
    this.host.style.setProperty("--mp-push", `${this.push}px`);
  }

  read() {
    return {
      shown: !this.root.hidden,
      total: this.cells.total.textContent ?? "",
      dps: this.cells.dps.textContent ?? "",
      best: this.cells.best.textContent ?? "",
      note: this.note.textContent ?? "",
    };
  }

  destroy(): void {
    this.update(undefined);
    this.root.remove();
  }
}

function ensureStyle(): void {
  if (document.getElementById(STYLE_ID)) return;
  const st = document.createElement("style");
  st.id = STYLE_ID;
  st.textContent = `
.dpanel{position:absolute;left:0;top:0;z-index:1;width:${S.w}px;height:${S.h}px;box-sizing:border-box;transform-origin:0 0;pointer-events:none;user-select:none;-webkit-user-select:none;
  padding:4px 10px 6px;display:grid;grid-template-rows:20px 1fr;row-gap:3px;background:#102b2df0;border:2px solid #efc777;border-radius:11px;box-shadow:0 4px 12px #0006;
  font:500 12px/1.3 Prompt,Tahoma,sans-serif;color:#fff1ce}
.dpanel[hidden]{display:none}
.dp-head{display:flex;align-items:baseline;justify-content:space-between;gap:8px;white-space:nowrap}
.dp-head>b{font-weight:600;font-size:14px;line-height:20px;color:#fffaf0}
.dp-row{display:grid;grid-template-columns:repeat(3,1fr)}
.dp-cell{display:flex;flex-direction:column;align-items:center;justify-content:center;min-width:0}
.dp-cell+.dp-cell{border-left:1px solid #efc77755}
.dp-cell>b{font-size:18px;line-height:22px;font-weight:700;color:#ffe59a;font-variant-numeric:tabular-nums}
.dp-over .dp-note{color:#9be37f}
`;
  document.head.appendChild(st);
}

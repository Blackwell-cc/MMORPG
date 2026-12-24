// (G15.35 แชมป์ 25 ธ.ค.) กรอบข้อมูลมอนบนกลางจอ · หน้าตาใช้กรอบ สี ฟอนต์เดิมของ HUD (ข้อความแจ้ง .ahud-notice) และตราธาตุเดิมของ Codex
// ไม่กินคลิก · วางไว้ใต้ชั้น HUD ในหน้า (หน้าต่างใหญ่ทับได้) · สลับเป้า = เปลี่ยนข้อความ ไม่ซ่อนแล้วโชว์ใหม่
// ข้อความแจ้งกลางจอของ HUD (.ahud-notices) เลื่อนลงใต้กรอบเมื่อกรอบเปิด ด้วยตัวแปร --mp-push บนกล่องเกม
// ใช้คุณสมบัติ translate ซึ่งแยกจาก transform ที่ HUD ตั้งเอง จึงไม่ต้องแก้ art-hud.ts · เลื่อนแบบนุ่ม ข้อความที่โชว์อยู่ไม่กระโดด
import { elementArt } from "../art/world/monster-mark.ts";
import { MONSTER_PANEL_SIZE, monsterPanelPlace, type MonsterPanelView } from "../logic/monster-panel.ts";

const STYLE_ID = "mpanel-style";
const S = MONSTER_PANEL_SIZE;

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, parent: HTMLElement): HTMLElementTagNameMap[K] {
  const n = document.createElement(tag);
  n.className = cls;
  parent.appendChild(n);
  return n;
}

export class MonsterPanel {
  readonly root: HTMLElement;
  private readonly badge: HTMLImageElement;
  private readonly name: HTMLElement;
  private readonly lv: HTMLElement;
  private readonly hpFill: HTMLElement;
  private readonly hpNum: HTMLElement;
  private readonly shieldBar: HTMLElement;
  private readonly shieldFill: HTMLElement;
  private readonly line: HTMLElement;
  private placeKey = "";
  private push = 0;
  private pushed = "";
  private shown = "";
  private texts = new Map<HTMLElement, string>();

  constructor(host: HTMLElement) {
    ensureStyle();
    this.root = document.createElement("section");
    this.root.className = "mpanel";
    this.root.hidden = true;
    this.root.setAttribute("aria-label", "มอนที่กำลังสู้");
    // อยู่ก่อนชั้น HUD: ชั้น z เท่ากัน ตัวที่มาทีหลังวาดทับ ข้อความแจ้งของ HUD จึงอยู่บนกรอบนี้
    host.insertBefore(this.root, host.querySelector(".ahud"));
    const head = el("div", "mp-head", this.root);
    this.badge = el("img", "mp-el", head);
    this.badge.alt = "";
    this.name = el("b", "mp-name", head);
    this.lv = el("span", "mp-lv", head);
    const hp = el("div", "mp-bar mp-hp", this.root);
    this.hpFill = el("i", "", hp);
    this.hpNum = el("span", "mp-num", hp);
    this.shieldBar = el("div", "mp-bar mp-sh", this.root);
    this.shieldFill = el("i", "", this.shieldBar);
    this.line = el("div", "mp-line", this.root);
  }

  private text(n: HTMLElement, t: string): void {
    if (this.texts.get(n) === t) return;
    this.texts.set(n, t);
    n.textContent = t;
  }

  place(width: number, height: number, percent: number): void {
    const key = `${width}x${height}@${percent}`;
    if (key === this.placeKey) return;
    this.placeKey = key;
    const p = monsterPanelPlace(width, height, percent);
    this.root.style.transform = `translate(${p.x}px,${p.y}px) scale(${p.scale})`;
    this.push = p.noticePush;
    this.syncPush();
  }

  /** เลื่อนแถวข้อความแจ้งลงเมื่อกรอบเปิด กลับที่เดิมเมื่อกรอบหาย */
  private syncPush(): void {
    const v = this.root.hidden ? "0px" : `${this.push}px`;
    if (v === this.pushed) return;
    this.pushed = v;
    this.root.parentElement?.style.setProperty("--mp-push", v);
  }

  update(v: MonsterPanelView | undefined): void {
    if (!v) {
      if (!this.root.hidden) this.root.hidden = true;
      this.shown = "";
      this.syncPush();
      return;
    }
    if (this.shown !== v.id) {
      this.shown = v.id;
      const src = elementArt[v.element];
      if (this.badge.getAttribute("src") !== src) this.badge.src = src;
    }
    this.text(this.name, v.name);
    this.text(this.lv, `Lv ${v.level}`);
    this.hpFill.style.width = `${(v.hpPct * 100).toFixed(1)}%`;
    this.text(this.hpNum, `${v.hp.toLocaleString("th-TH")} / ${v.maxHp.toLocaleString("th-TH")}`);
    this.shieldBar.hidden = !v.shield;
    if (v.shield) this.shieldFill.style.width = `${(v.shield.pct * 100).toFixed(1)}%`;
    this.text(this.line, v.line);
    this.root.dataset.edge = v.edge;
    if (this.root.hidden) this.root.hidden = false;
    this.syncPush();
  }

  read() {
    const r = this.root.getBoundingClientRect();
    return {
      shown: !this.root.hidden,
      box: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) },
      name: this.name.textContent ?? "",
      level: this.lv.textContent ?? "",
      hp: this.hpNum.textContent ?? "",
      shield: !this.shieldBar.hidden,
      line: this.line.textContent ?? "",
      edge: this.root.dataset.edge ?? "",
      badge: this.badge.getAttribute("src") ?? "",
      noticePush: this.pushed,
    };
  }

  destroy(): void {
    this.root.parentElement?.style.removeProperty("--mp-push");
    this.root.remove();
  }
}

function ensureStyle(): void {
  if (document.getElementById(STYLE_ID)) return;
  const st = document.createElement("style");
  st.id = STYLE_ID;
  st.textContent = `
.mpanel{position:absolute;left:0;top:0;z-index:1;width:${S.w}px;height:${S.h}px;box-sizing:border-box;transform-origin:0 0;pointer-events:none;user-select:none;-webkit-user-select:none;
  padding:6px 14px 6px;display:grid;grid-template-rows:24px 18px auto 1fr;row-gap:4px;background:#102b2df0;border:2px solid #efc777;border-radius:13px;box-shadow:0 5px 16px #0006;
  font:500 14px/1.3 Prompt,Tahoma,sans-serif;color:#fff1ce}
.mpanel[hidden]{display:none}
.ahud-notices{translate:0 var(--mp-push,0px);transition:translate .2s ease-out}
.mp-head{display:flex;align-items:center;gap:7px;min-width:0}
.mp-el{width:22px;height:22px;flex:none}
.mp-name{font-weight:600;font-size:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mp-lv{flex:none;color:#efc777;font-weight:600}
.mp-bar{position:relative;border-radius:9px;background:#071718;border:1px solid #efc77799;overflow:hidden}
.mp-bar>i{position:absolute;inset:0 auto 0 0;display:block}
.mp-hp>i{background:linear-gradient(#f06a55,#b8322a)}
.mp-num{position:absolute;inset:0;text-align:center;font-size:12px;line-height:16px;font-weight:600;text-shadow:0 1px 2px #000}
.mp-sh{height:5px;border-radius:3px}
.mp-sh[hidden]{display:none}
.mp-sh>i{background:linear-gradient(#cfe9ff,#6fa6d6)}
.mp-line{font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;align-self:center}
.mpanel[data-edge=strong] .mp-line{color:#9be37f}
.mpanel[data-edge=weak] .mp-line{color:#ffb28a}
`;
  document.head.appendChild(st);
}

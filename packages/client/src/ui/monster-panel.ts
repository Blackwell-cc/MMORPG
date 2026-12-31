// (G15.35 แชมป์ 25 ธ.ค.) กรอบข้อมูลมอนบนกลางจอ · หน้าตาใช้กรอบ สี ฟอนต์เดิมของ HUD (ข้อความแจ้ง .ahud-notice) และตราธาตุเดิมของ Codex
// ไม่กินคลิก · วางไว้ใต้ชั้น HUD ในหน้า (หน้าต่างใหญ่ทับได้) · สลับเป้า = เปลี่ยนข้อความ ไม่ซ่อนแล้วโชว์ใหม่
// ข้อความแจ้งกลางจอของ HUD (.ahud-notices) เลื่อนลงใต้กรอบเมื่อกรอบเปิด ด้วยตัวแปร --mp-push บนกล่องเกม
// ใช้คุณสมบัติ translate ซึ่งแยกจาก transform ที่ HUD ตั้งเอง จึงไม่ต้องแก้ art-hud.ts · เลื่อนแบบนุ่ม ข้อความที่โชว์อยู่ไม่กระโดด
import { elementArt } from "../art/world/monster-mark.ts";
import { MONSTER_PANEL_SIZE, NOTICE_ROWS_MAX, monsterPanelPlace, timesText, type ElementRow, type MonsterPanelView } from "../logic/monster-panel.ts";
import { TH } from "../logic/text-th.ts";
import type { Element } from "@upclass/shared/rules/elements.ts";
import { ELEMENT_NAME } from "@upclass/shared/rules/elements.ts";

const STYLE_ID = "mpanel-style";
const S = MONSTER_PANEL_SIZE;

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, parent: HTMLElement): HTMLElementTagNameMap[K] {
  const n = document.createElement(tag);
  n.className = cls;
  parent.appendChild(n);
  return n;
}

/** (G15.37) ไอคอนธาตุเดิมบนป้ายชื่อมอน (elementArt) · alt = ชื่อธาตุ */
function icon(e: Element, parent: HTMLElement): HTMLImageElement {
  const img = el("img", "mp-ic", parent);
  img.src = elementArt[e];
  img.alt = ELEMENT_NAME[e];
  img.draggable = false;
  return img;
}

/** (G12.35) ชื่อยาวแบบบอส: มือถือย่อคำว่าแพ้และต้านเป็นลูกศร ชื่อจึงไม่ถูกตัด (mobile.css) · ไม่นับสระและวรรณยุกต์ที่ไม่กินที่ */
export const longName = (name: string): boolean => name.replace(/[\u0e31\u0e34-\u0e3a\u0e47-\u0e4e]/g, "").length > 12;

export class MonsterPanel {
  readonly root: HTMLElement;
  private readonly name: HTMLElement;
  private readonly lv: HTMLElement;
  private readonly hpFill: HTMLElement;
  private readonly hpNum: HTMLElement;
  /** (G4.45) EXP และของเมื่อเลเวลห่าง ท้ายแถบ HP */
  private readonly gap: HTMLElement;
  private readonly gapExp: HTMLElement;
  private readonly gapDrop: HTMLElement;
  private readonly shieldBar: HTMLElement;
  private readonly shieldFill: HTMLElement;
  /** (G15.37) แถวสัญลักษณ์ธาตุ · ชี้เมาส์ = คำอธิบาย (title) */
  private readonly row: HTMLElement;
  private rowKey = "";
  private colorKey = "";
  private placeKey = "";
  private push = 0;
  private pushed = "";
  private rows: number = NOTICE_ROWS_MAX;
  private rowsSet = "";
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
    this.name = el("b", "mp-name", head);
    this.lv = el("span", "mp-lv", head);
    const hp = el("div", "mp-bar mp-hp", this.root);
    this.hpFill = el("i", "", hp);
    this.hpNum = el("span", "mp-num", hp);
    this.gap = el("span", "mp-gap", hp);
    this.gapExp = el("b", "", this.gap);
    this.gapDrop = el("em", "", this.gap);
    this.gap.hidden = true;
    this.shieldBar = el("div", "mp-bar mp-sh", this.root);
    this.shieldFill = el("i", "", this.shieldBar);
    this.row = el("div", "mp-row", this.root);
    // แถวธาตุรับเมาส์ (ชี้ดูคำอธิบาย) แต่การกดไม่ไปถึงเกม: ไม่ตี ไม่เดิน (แบบ keepClickFromGame ของ HUD)
    this.row.addEventListener("mousedown", (e) => {
      e.preventDefault();
      e.stopPropagation();
    });
    this.row.addEventListener("pointerdown", (e) => e.stopPropagation());
  }

  /** (G15.37) [ธาตุมอน] แพ้ [..] ×1.5 · ต้าน [..] ×0.75 · สร้างใหม่เฉพาะเมื่อธาตุเปลี่ยน */
  private buildRow(r: ElementRow): void {
    const key = `${r.monster}|${r.weak.join()}|${r.resist.join()}|${r.strongX}|${r.weakX}`;
    if (key === this.rowKey) return;
    this.rowKey = key;
    this.row.replaceChildren();
    icon(r.monster, this.row).classList.add("mp-me");
    const group = (word: string, list: readonly Element[], times: number, cls: string) => {
      const g = el("span", `mp-g ${cls}`, this.row);
      el("span", "mp-w", g).textContent = word;
      for (const e of list) icon(e, g);
      el("span", "mp-x", g).textContent = timesText(times);
    };
    if (r.weak.length) group("แพ้", r.weak, r.strongX, "mp-weak");
    if (r.weak.length && r.resist.length) el("span", "mp-sep", this.row).textContent = "·";
    if (r.resist.length) group("ต้าน", r.resist, r.weakX, "mp-resist");
    if (!r.weak.length && !r.resist.length) el("span", "mp-w", this.row).textContent = "ไม่แพ้ ไม่ต้านธาตุใด";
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
    this.rows = p.noticeRows;
    this.syncPush();
  }

  /** เลื่อนแถวข้อความแจ้งลงเมื่อกรอบเปิด กลับที่เดิมเมื่อกรอบหาย */
  private syncPush(): void {
    const v = this.root.hidden ? "0px" : `${this.push}px`;
    // (ตรวจจอ 1366×768) ขณะกรอบดันข้อความลง แสดงเฉพาะแถวใหม่สุดที่ไม่ทับตัวเรา (CSS ซ่อนแถวเก่ากว่า) · กรอบหาย = แสดงครบ
    const rows = this.root.hidden || this.rows >= NOTICE_ROWS_MAX ? "" : String(this.rows);
    if (v === this.pushed && rows === this.rowsSet) return;
    this.pushed = v;
    this.rowsSet = rows;
    const parent = this.root.parentElement;
    parent?.style.setProperty("--mp-push", v);
    if (rows) parent?.setAttribute("data-mp-rows", rows);
    else parent?.removeAttribute("data-mp-rows");
  }

  update(v: MonsterPanelView | undefined): void {
    if (!v) {
      if (!this.root.hidden) this.root.hidden = true;
      this.shown = "";
      this.syncPush();
      return;
    }
    this.shown = v.id;
    this.buildRow(v.row);
    if (this.row.title !== v.tip) {
      this.row.title = v.tip;
      this.row.setAttribute("aria-label", v.tip);
    }
    if (this.colorKey !== v.nameColor) {
      this.colorKey = v.nameColor;
      this.root.style.setProperty("--mp-name", v.nameColor);
    }
    if (this.texts.get(this.name) !== v.name) this.root.toggleAttribute("data-long", longName(v.name));
    this.text(this.name, v.name);
    this.text(this.lv, `Lv ${v.level}`);
    this.hpFill.style.width = `${(v.hpPct * 100).toFixed(1)}%`;
    this.text(this.hpNum, `${v.hp.toLocaleString("th-TH")} / ${v.maxHp.toLocaleString("th-TH")}`);
    this.gap.hidden = !v.gap;
    this.root.toggleAttribute("data-gap", !!v.gap);
    if (v.gap) {
      this.text(this.gapExp, TH.r8.gapExp(v.gap.exp));
      this.text(this.gapDrop, v.gap.drop < 100 ? TH.r8.gapDrop(v.gap.drop) : "");
    }
    this.shieldBar.hidden = !v.shield;
    if (v.shield) this.shieldFill.style.width = `${(v.shield.pct * 100).toFixed(1)}%`;
    this.root.dataset.edge = v.edge;
    if (this.root.hidden) this.root.hidden = false;
    this.syncPush();
  }

  /** (G15.66) กรอบขึ้นอยู่ไหม (ถามทุกเฟรม ไม่อ่านขนาด) */
  get visible(): boolean {
    return !this.root.hidden;
  }

  read() {
    const r = this.root.getBoundingClientRect();
    return {
      shown: !this.root.hidden,
      box: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) },
      name: this.name.textContent ?? "",
      level: this.lv.textContent ?? "",
      hp: this.hpNum.textContent ?? "",
      gap: this.gap.hidden ? "" : this.gap.textContent ?? "",
      shield: !this.shieldBar.hidden,
      line: this.row.textContent ?? "",
      tip: this.row.title,
      icons: [...this.row.querySelectorAll<HTMLImageElement>("img")].map((i) => i.alt),
      nameColor: this.colorKey,
      edge: this.root.dataset.edge ?? "",
      badge: this.row.querySelector<HTMLImageElement>(".mp-me")?.getAttribute("src") ?? "",
      noticePush: this.pushed,
      noticeRows: this.rowsSet,
    };
  }

  destroy(): void {
    this.root.parentElement?.style.removeProperty("--mp-push");
    this.root.parentElement?.removeAttribute("data-mp-rows");
    this.root.remove();
  }
}

function ensureStyle(): void {
  if (document.getElementById(STYLE_ID)) return;
  const st = document.createElement("style");
  st.id = STYLE_ID;
  st.textContent = `
.mpanel{position:absolute;left:0;top:0;z-index:1;width:${S.w}px;height:${S.h}px;box-sizing:border-box;transform-origin:0 0;pointer-events:none;user-select:none;-webkit-user-select:none;
  padding:4px 10px 5px;display:grid;grid-template-rows:20px 14px auto 20px;row-gap:3px;background:#102b2df0;border:2px solid #efc777;border-radius:11px;box-shadow:0 4px 12px #0006;
  font:500 12px/1.3 Prompt,Tahoma,sans-serif;color:#fff1ce}
.mpanel[hidden]{display:none}
.ahud-notices{translate:0 var(--mp-push,0px);transition:translate .2s ease-out}
${Array.from({ length: NOTICE_ROWS_MAX - 1 }, (_, i) => `[data-mp-rows="${i + 1}"] .ahud-notice:nth-last-child(n+${i + 2}){display:none}`).join("\n")}
.mp-head{display:flex;align-items:baseline;gap:6px;min-width:0;color:var(--mp-name,#fffaf0)}
.mp-name{font-weight:600;font-size:14px;line-height:20px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mp-lv{flex:none;font-weight:600;font-size:12px}
.mp-bar{position:relative;border-radius:7px;background:#071718;border:1px solid #efc77799;overflow:hidden}
.mp-bar>i{position:absolute;inset:0 auto 0 0;display:block}
.mp-hp>i{background:linear-gradient(#f06a55,#b8322a)}
.mp-num{position:absolute;inset:0;text-align:center;font-size:11px;line-height:12px;font-weight:600;text-shadow:0 1px 2px #000}
.mpanel[data-gap] .mp-num{text-align:left;padding-left:6px}
.mp-gap{position:absolute;right:5px;top:0;font-size:10px;line-height:12px;color:#ffe08a;text-shadow:0 1px 2px #000,0 0 2px #000}
.mp-gap[hidden]{display:none}
.mp-gap b{font-weight:600}
.mp-gap em{font-style:normal;font-weight:600}
.mp-sh{height:4px;border-radius:2px}
.mp-sh[hidden]{display:none}
.mp-sh>i{background:linear-gradient(#cfe9ff,#6fa6d6)}
.mp-row{display:flex;align-items:center;gap:4px;justify-self:start;max-width:100%;white-space:nowrap;overflow:hidden;pointer-events:auto;cursor:help}
.mp-g{display:inline-flex;align-items:center;gap:2px}
.mp-ic{width:16px;height:16px;flex:none}
.mp-me{width:18px;height:18px;margin-right:2px}
.mp-x{font-weight:600;margin-left:1px}
.mp-weak .mp-x{color:#9be37f}
.mp-resist .mp-x{color:#ffb28a}
.mp-sep{opacity:.6}
.mpanel[data-edge=strong] .mp-row{text-shadow:0 0 4px #4bd36a}
.mpanel[data-edge=weak] .mp-row{text-shadow:0 0 4px #e0663a}
`;
  document.head.appendChild(st);
}

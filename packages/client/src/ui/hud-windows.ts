// หน้าต่างของ HUD: ตั้งค่า · เจ้าของไฟล์: ลูกทีม ค (r8 13 ธ.ค.)
// รอบ 11: กระเป๋าและร้านย้ายไปเป็นหน้าต่างแบบ D2 (ui/shop-d2.ts) ตามภาพที่เจ้าของเลือก
// ไม่มีภาพใหม่: ใช้กรอบกระดานภารกิจ (quest-board.png) แถว (quest-row.png) ปุ่ม (next*.png) และปุ่มปิด (close.png) ของชุด v71
// กับไอคอนจาก icons.png ของ HUD V34 · หน้าตาเดียวกับกระดานภารกิจที่เจ้าของอนุมัติ (คลาส tboard-*)
import { HUD_ASSETS, iconBackground } from "../art/hud/assets.ts";
import { HUD_PERCENT } from "../art/hud/hud-math.ts";
import { ICON } from "../art/hud/paint.ts";
import { borderImage, QUEST_UI, questArt } from "../art/ui/v71-art.ts";
import { TH } from "../logic/text-th.ts";
import { closeButton, el, ensurePanelStyle, keepFromGame } from "./town-panels.ts";

const STYLE_ID = "upclass-hud-windows-style";

/** ไอคอนจาก icons.png ของ HUD (แบบพื้นหลัง CSS เหมือนการ์ดเควสของ Codex) */
function iconNode(index: number, className: string, parent?: HTMLElement): HTMLElement {
  const i = el("i", `hwin-ico ${className}`, parent);
  i.style.backgroundPosition = iconBackground(index);
  i.setAttribute("aria-hidden", "true");
  return i;
}

/** ปุ่มกรอบ next.png 3 สถานะ (ปกติ ชี้ กด) อักษรวางด้วยโค้ด */
function skinButton(parent: HTMLElement, text: string, onClick: () => void): HTMLButtonElement {
  const b = el("button", "hwin-btn v71-skin", parent);
  b.type = "button";
  b.textContent = text;
  b.style.setProperty("--skin", borderImage(questArt(QUEST_UI.next), QUEST_UI.next.nineSlice));
  b.style.setProperty("--skin-hover", borderImage(questArt(QUEST_UI.nextHover), QUEST_UI.nextHover.nineSlice));
  b.style.setProperty("--skin-pressed", borderImage(questArt(QUEST_UI.nextPressed), QUEST_UI.nextPressed.nineSlice));
  b.addEventListener("click", onClick);
  return b;
}

/** กรอบหน้าต่างแบบกระดานภารกิจ: หัว (ไอคอน ชื่อ ปุ่มปิด) เนื้อหา และแถบล่างสองฝั่ง */
abstract class HudWindow {
  protected readonly root: HTMLDivElement;
  protected readonly frame: HTMLElement;
  protected readonly titleEl: HTMLSpanElement;
  protected readonly body: HTMLDivElement;
  protected readonly noteLeft: HTMLSpanElement;
  protected readonly noteRight: HTMLSpanElement;
  /** เรียกครั้งเดียวเมื่อหน้าต่างปิด (Esc ปุ่มปิด คลิกพื้นหลัง หรือสั่งปิด) ให้เจ้าของล้างสถานะของตัวเอง */
  protected onClosed: (() => void) | undefined;
  private readonly onKey = (e: KeyboardEvent) => {
    if (e.key === "Escape" && this.isOpen) this.close();
  };

  constructor(host: HTMLElement, kind: string, icon: number, title: string) {
    ensurePanelStyle();
    ensureStyle();
    this.root = el("div", `tboard hwin hwin-${kind}`, host);
    this.root.hidden = true;
    keepFromGame(this.root);
    this.root.addEventListener("click", (e) => {
      if (e.target === this.root) this.close();
    });
    this.frame = el("section", "tboard-frame hwin-frame v71-skin", this.root);
    this.frame.setAttribute("role", "dialog");
    this.frame.style.setProperty("--skin", borderImage(questArt(QUEST_UI.board), QUEST_UI.board.nineSlice));
    const head = el("div", "tboard-head", this.frame);
    iconNode(icon, "hwin-head-ico", head);
    this.titleEl = el("span", "tboard-title", head);
    this.titleEl.textContent = title;
    this.frame.setAttribute("aria-label", title);
    closeButton(head, TH.town.close, () => this.close());
    this.body = el("div", "tboard-body hwin-body", this.frame);
    const foot = el("div", "tboard-note", this.frame);
    this.noteLeft = el("span", "", foot);
    this.noteRight = el("span", "", foot);
    this.noteRight.textContent = TH.r8.escClose;
  }

  get isOpen(): boolean {
    return !this.root.hidden;
  }

  protected show(): void {
    if (this.isOpen) return;
    this.root.hidden = false;
    document.addEventListener("keydown", this.onKey);
  }

  close(): void {
    if (!this.isOpen) return;
    this.root.hidden = true;
    document.removeEventListener("keydown", this.onKey);
    const done = this.onClosed;
    this.onClosed = undefined;
    done?.();
  }

  destroy(): void {
    document.removeEventListener("keydown", this.onKey);
    this.root.remove();
  }
}

/** ตั้งค่า: ขนาด HUD 75–110% (ค่าเริ่ม 85%) เก็บในเครื่องนี้ ไม่มีอย่างอื่น */
export class SettingsWindow extends HudWindow {
  private readonly range: HTMLInputElement;
  private readonly output: HTMLOutputElement;

  constructor(
    host: HTMLElement,
    private readonly get: () => number,
    private readonly set: (percent: number) => void,
  ) {
    super(host, "settings", ICON.settings, TH.r8.settingsTitle);
    const list = el("div", "tboard-list hwin-list", this.body);
    const row = el("label", "hwin-row hwin-setting v71-skin", list);
    row.style.setProperty("--skin", borderImage(questArt(QUEST_UI.row), QUEST_UI.row.nineSlice));
    el("b", "", row).textContent = TH.r8.hudSize;
    this.range = el("input", "hwin-range", row);
    Object.assign(this.range, { type: "range", min: String(HUD_PERCENT.min), max: String(HUD_PERCENT.max), step: "5" });
    this.range.setAttribute("aria-label", TH.r8.hudSize);
    this.output = el("output", "hwin-out", row);
    skinButton(row, TH.r8.reset, () => this.apply(HUD_PERCENT.default));
    this.range.addEventListener("input", () => this.apply(Number(this.range.value)));
    this.noteLeft.textContent = TH.r8.savedHere;
  }

  open(): void {
    this.sync();
    this.show();
  }

  private apply(p: number): void {
    this.set(p);
    this.sync();
  }

  private sync(): void {
    const p = this.get();
    this.range.value = String(p);
    this.output.textContent = `${p}%`;
  }

  read(): { open: boolean; value: number } {
    return { open: this.isOpen, value: Number(this.range.value) };
  }
}

function ensureStyle(): void {
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = `
.hwin-ico{display:inline-block;flex:none;background:url("${HUD_ASSETS.icons.url}") 0 0/500% 500% no-repeat}
.hwin-head-ico{width:36px;height:36px}
.hwin-body{text-align:left}
.hwin-list{max-height:100%;padding:0 2px 6px}
.hwin-row{min-height:60px;display:flex;align-items:center;gap:12px;padding:7px 14px;filter:drop-shadow(0 2px 1px #3e2a121f)}
.hwin-btn{cursor:pointer;border:0;background:none;padding:0 12px;min-width:84px;height:40px;display:grid;place-items:center;font:600 15px Prompt,Tahoma,sans-serif;color:#39291f;white-space:nowrap;filter:drop-shadow(0 2px 1px #421e162f)}
.hwin-btn:hover:not(:disabled)::before{border-image:var(--skin-hover)}
.hwin-btn:active:not(:disabled)::before{border-image:var(--skin-pressed)}
.hwin-btn:active:not(:disabled){transform:translateY(1px)}
.hwin-btn:disabled{cursor:default;opacity:.45}
.hwin-btn:focus-visible{outline:3px solid #ffda80;outline-offset:3px;border-radius:8px}
.hwin-setting{cursor:default}
.hwin-setting b{font-weight:600;font-size:17px;color:#173c36;white-space:nowrap}
.hwin-range{flex:1;min-width:80px;accent-color:#2f7d61;cursor:pointer}
.hwin-out{min-width:48px;text-align:right;font-weight:600;color:#205738}
@media (max-width:670px){.hwin-btn{min-width:64px;padding:0 8px;font-size:13px}}
`;
  document.head.append(style);
}

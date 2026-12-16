// (G3.6 แชมป์ 16 ธ.ค. 2026) แผงฟื้นอัตโนมัติแบบ C ผู้รักษา ใต้ตัวละครของจอนี้ · ทุ่งใบอ่อนเท่านั้น
// แบบ: previews/field-revive/C.jpg + style.css (.C .panel .portrait .message .bar) ขนาดตามภาพนิ่ง 1920×1080 คูณ --t ของ HUD (ขนาด HUD 75–110%)
// แสดงผลจาก reviveView (สถานะเซิร์ฟเวอร์) อย่างเดียว ไม่รับคลิก ไม่ส่งอะไรไปเซิร์ฟเวอร์ · ไม่มีการจางเข้า (เลี่ยงแผงค้างโปร่งใสเมื่อแท็บถูกหน่วง) · ลดเอฟเฟกต์: แถบไม่เลื่อนนุ่ม
import { REVIVE_TEXT, type ReviveView } from "../logic/field-revive.ts";

const STYLE_ID = "frevive-style";
/** ความสูงแผงที่ --t = 1 (ภาพผู้รักษา 158 + ขอบ) ใช้กันไม่ให้ทับแถบลัดด้านล่าง */
export const REVIVE_CARD_HEIGHT = 164;
/** ระยะจากเท้าตัวละครถึงขอบบนแผงที่ --t = 1 (ภาพนิ่ง: ตัวกลางจอ 540 แผงเริ่ม 612) */
export const REVIVE_CARD_GAP = 64;
/** ขอบล่างแผงไม่เกินสัดส่วนนี้ของความสูงจอ (render.cjs ตรวจ 0.845 = เหนือแถบลัด) */
export const REVIVE_CARD_BOTTOM = 0.845;

/** ตำแหน่งขอบบนกลางของแผง (พิกเซลจอ) จากจุดเท้าตัวละครบนจอ · ไม่ล้นจอ ไม่ทับแถบลัด */
export function reviveCardPlace(anchor: { x: number; y: number } | undefined, width: number, height: number, t: number): { x: number; y: number } {
  const a = anchor ?? { x: width / 2, y: height / 2 };
  const half = 240 * t;
  const x = Math.min(width - half, Math.max(half, a.x));
  const maxTop = height * REVIVE_CARD_BOTTOM - REVIVE_CARD_HEIGHT * t;
  const y = Math.max(8, Math.min(maxTop, a.y + REVIVE_CARD_GAP * t));
  return { x: Math.round(x), y: Math.round(y) };
}

export class ReviveCard {
  private readonly box: HTMLDivElement;
  private readonly title: HTMLElement;
  private readonly bar: HTMLElement;
  private shownText = "";

  constructor(parent: HTMLElement) {
    ensureStyle();
    this.box = document.createElement("div");
    this.box.className = "frevive";
    this.box.hidden = true;
    this.box.setAttribute("role", "status");
    this.box.setAttribute("aria-live", "polite");
    this.box.innerHTML =
      `<div class="frevive-portrait"><img alt="" draggable="false" src="${REVIVE_TEXT.portrait}"></div>` +
      `<div class="frevive-message"><b class="frevive-title"></b><span>${REVIVE_TEXT.keep}</span><div class="frevive-bar"><i></i></div></div>`;
    this.title = this.box.querySelector(".frevive-title")!;
    this.bar = this.box.querySelector(".frevive-bar i")!;
    parent.appendChild(this.box);
  }

  /** ทุกเฟรม: view จาก reviveView · anchor = จุดเท้าตัวเราบนจอ (พิกเซล CSS) · t = สเกล HUD (--t) */
  update(view: ReviveView, anchor: { x: number; y: number } | undefined, width: number, height: number, t: number): void {
    if (!view.show) {
      if (!this.box.hidden) this.box.hidden = true;
      this.shownText = "";
      return;
    }
    const text = view.phase === "counting" ? `c${view.seconds}` : "r";
    if (text !== this.shownText) {
      this.shownText = text;
      if (view.phase === "counting") {
        const c = REVIVE_TEXT.counting(view.seconds);
        this.title.innerHTML = `${c.before} <strong>${c.number}</strong> ${c.after}`;
      } else {
        this.title.textContent = REVIVE_TEXT.reviving;
      }
      this.box.classList.toggle("frevive-wait", view.phase === "reviving");
    }
    this.bar.style.width = `${(view.fraction * 100).toFixed(2)}%`;
    const at = reviveCardPlace(anchor, width, height, t);
    this.box.style.transform = `translate(${at.x}px,${at.y}px) scale(${t}) translateX(-50%)`;
    if (this.box.hidden) this.box.hidden = false;
  }

  /** ข้อความที่แสดงอยู่ (ทดสอบ e2e อ่าน) */
  snapshot(): { shown: boolean; title: string; keep: string; barPct: number } {
    return {
      shown: !this.box.hidden,
      title: this.title.textContent ?? "",
      keep: REVIVE_TEXT.keep,
      barPct: parseFloat(this.bar.style.width) || 0,
    };
  }

  destroy(): void {
    this.box.remove();
  }
}

function ensureStyle(): void {
  if (typeof document === "undefined" || document.getElementById(STYLE_ID)) return;
  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = `
.frevive{position:absolute;left:0;top:0;transform-origin:0 0;display:flex;align-items:stretch;white-space:nowrap;pointer-events:none;
  border-radius:18px;background:linear-gradient(#fff7e0,#f6deb0);color:#372415;font:500 22px/1.4 Prompt,Tahoma,sans-serif;
  box-shadow:0 0 0 4px #143d38,0 5px 0 4px #17150c90,inset 0 0 0 2px #80511b;filter:drop-shadow(0 6px 8px #06191688)}
.frevive[hidden]{display:none}
.frevive-portrait{width:160px;height:158px;flex:none;background:radial-gradient(#588974,#123934);border-radius:15px 0 0 15px;border-right:3px solid #b8894b;position:relative;overflow:hidden}
.frevive-portrait img{position:absolute;width:170px;left:-9px;bottom:0}
.frevive-message{padding:12px 32px;text-align:left;display:flex;flex-direction:column;justify-content:center;min-width:300px}
.frevive-message b{display:block;color:#16463c;font-weight:600}
.frevive-message strong{color:#a55319;font-size:38px;font-weight:600;line-height:1.55}
.frevive-message span{display:block;font-size:21px;margin-top:5px}
.frevive-wait .frevive-message b{line-height:1.55;font-size:30px}
.frevive-bar{background:#392f29;border:3px solid #422b1c;height:18px;border-radius:12px;margin-top:15px;box-shadow:0 2px 0 #fff7cf;overflow:hidden}
.frevive-bar i{display:block;height:100%;border-radius:10px;background:linear-gradient(#a3efc7,#42ad7b 64%,#238262);transition:width .12s linear}
@media (prefers-reduced-motion:reduce){.frevive-bar i{transition:none}}
`;
  document.head.appendChild(style);
}

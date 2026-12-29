// (G3.6 แชมป์ 16 ธ.ค. 2026) แผงฟื้นอัตโนมัติแบบ C ผู้รักษา ใต้ตัวละครของจอนี้ · ทุ่งใบอ่อนเท่านั้น
// แบบ: previews/field-revive/C.jpg + style.css (.C .panel .portrait .message .bar) ขนาดตามภาพนิ่ง 1920×1080 คูณ --t ของ HUD (ขนาด HUD 75–110%)
// (G3.8) ล้มแล้วเลือก: แผงเดิมเพิ่มปุ่ม "ลุกตรงนี้" และ "กลับเมือง" ใต้ข้อความ · กดแล้วแจ้งฉาก (choose) แผงไม่ส่งอะไรเอง
// แสดงผลจาก view (สถานะเซิร์ฟเวอร์) อย่างเดียว · รับคลิกเฉพาะตอนมีปุ่ม · ไม่มีการจางเข้า (เลี่ยงแผงค้างโปร่งใสเมื่อแท็บถูกหน่วง) · ลดเอฟเฟกต์: แถบไม่เลื่อนนุ่ม
import type { ReviveMode } from "@upclass/shared";
import { CHOICE_CARD, choiceScale, REVIVE_TEXT, reviveCardPlace, type CardLane, type ReviveView } from "../logic/field-revive.ts";
import { CHOICE_TEXT } from "../logic/revive-choice.ts";
import { keepInside } from "./shop-d2.ts";

const STYLE_ID = "frevive-style";

export class ReviveCard {
  private readonly box: HTMLDivElement;
  private readonly title: HTMLElement;
  private readonly bar: HTMLElement;
  private readonly message: HTMLElement;
  private readonly note: HTMLElement;
  private readonly buttons: Record<ReviveMode, { el: HTMLButtonElement; name: HTMLElement; sub: HTMLElement }>;
  private shownText = "";
  private choose?: (mode: ReviveMode) => void;

  constructor(parent: HTMLElement) {
    ensureStyle();
    this.box = document.createElement("div");
    this.box.className = "frevive";
    this.box.hidden = true;
    const button = (mode: ReviveMode) => `<button type="button" class="frevive-btn frevive-${mode}"><b></b><small></small></button>`;
    this.box.innerHTML =
      `<div class="frevive-portrait"><img alt="" draggable="false" src="${REVIVE_TEXT.portrait}"></div>` +
      `<div class="frevive-message" role="status" aria-live="polite"><b class="frevive-title"></b><span class="frevive-note">${REVIVE_TEXT.keep}</span><div class="frevive-bar"><i></i></div></div>` +
      `<div class="frevive-buttons" role="group" aria-label="${CHOICE_TEXT.group}" hidden>${button("here")}${button("town")}</div>`;
    this.message = this.box.querySelector(".frevive-message")!;
    this.note = this.box.querySelector(".frevive-note")!;
    const part = (mode: ReviveMode) => {
      const el = this.box.querySelector<HTMLButtonElement>(`.frevive-${mode}`)!;
      el.addEventListener("click", () => this.choose?.(mode));
      // Enter และเว้นวรรคกดปุ่มนี้ ไม่เปิดช่องแชตหรือสั่งเกม
      el.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") e.stopPropagation();
      });
      return { el, name: el.querySelector("b")!, sub: el.querySelector("small")! };
    };
    this.buttons = { here: part("here"), town: part("town") };
    keepInside(this.box);
    this.title = this.box.querySelector(".frevive-title")!;
    this.bar = this.box.querySelector(".frevive-bar i")!;
    parent.appendChild(this.box);
  }

  /** ทุกเฟรม: view จาก reviveView หรือ ReviveChoice · anchor = จุดเท้าตัวเราบนจอ (พิกเซล CSS) · t = สเกล HUD (--t) */
  update(view: ReviveView, anchor: { x: number; y: number } | undefined, width: number, height: number, t: number, lane?: CardLane, choose?: (mode: ReviveMode) => void): void {
    this.choose = choose;
    if (!view.show) {
      if (!this.box.hidden) this.box.hidden = true;
      this.shownText = "";
      return;
    }
    const pick = view.phase === "choose";
    const waiting = view.phase === "reviving" || view.phase === "leaving";
    const text = JSON.stringify({ ...view, fraction: 0 });
    if (text !== this.shownText) {
      this.shownText = text;
      if (view.phase === "counting" || view.phase === "choose") {
        const c = pick ? CHOICE_TEXT.title(view.seconds) : REVIVE_TEXT.counting(view.seconds);
        this.title.innerHTML = `${c.before} <strong>${c.number}</strong> ${c.after}`;
      } else {
        this.title.textContent = view.phase === "leaving" ? CHOICE_TEXT.leaving[view.mode] : REVIVE_TEXT.reviving;
      }
      this.box.classList.toggle("frevive-wait", waiting);
      this.box.classList.toggle("frevive-pick", pick);
      this.note.textContent = pick ? (view.problem ?? view.cost) : view.phase === "leaving" ? "" : REVIVE_TEXT.keep;
      this.note.classList.toggle("frevive-problem", pick && !!view.problem);
      // มีปุ่ม: ไม่อ่านเลขถอยหลังทุกวินาที
      this.message.setAttribute("aria-live", pick ? "off" : "polite");
      (this.buttons.here.el.parentElement as HTMLElement).hidden = !pick;
      if (pick) this.showButtons(view);
    }
    this.bar.style.width = waiting ? "0%" : `${(view.fraction * 100).toFixed(2)}%`;
    const free = pick ? (lane ?? { left: 0, right: width }) : undefined;
    const scale = free ? choiceScale(t, free) : t;
    const at = reviveCardPlace(anchor, width, height, scale, free);
    this.box.style.transform = `translate(${at.x}px,${at.y}px) scale(${scale}) translateX(-50%)`;
    if (this.box.hidden) this.box.hidden = false;
  }

  private showButtons(view: Extract<ReviveView, { phase: "choose" }>): void {
    const { here, town } = this.buttons;
    here.el.disabled = view.owned < 1;
    here.name.textContent = CHOICE_TEXT.here;
    // วลีละก้อน: จอแคบขึ้นบรรทัดใหม่ที่ "·" ไม่ตัดกลางคำ
    const [first, second] = (view.owned < 1 ? CHOICE_TEXT.hereNone : CHOICE_TEXT.hereHave(view.owned)).split(" · ");
    here.sub.textContent = first!;
    if (second) {
      const rest = document.createElement("span");
      rest.className = "frevive-phrase";
      rest.textContent = second;
      here.sub.append(" · ", rest);
    }
    town.name.textContent = CHOICE_TEXT.town(view.seconds);
    town.sub.textContent = CHOICE_TEXT.townNote;
    // รอคำตอบ: จางทั้งสองปุ่มแต่ไม่ปิดจริง โฟกัสของแป้นพิมพ์จึงไม่หลุด (ตัวกันกดซ้ำอยู่ใน ReviveChoice)
    for (const b of [here, town]) b.el.setAttribute("aria-disabled", String(!!view.sending || b.el.disabled));
    if (view.sending) this.buttons[view.sending].sub.textContent = CHOICE_TEXT.sending;
  }

  /** ข้อความที่แสดงอยู่ (ทดสอบ e2e อ่าน) */
  snapshot(): { shown: boolean; title: string; keep: string; barPct: number } {
    return {
      shown: !this.box.hidden,
      title: this.title.textContent ?? "",
      keep: this.note.textContent ?? "",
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
.frevive{position:absolute;left:0;top:0;z-index:30;box-sizing:border-box;user-select:none;-webkit-user-select:none;transform-origin:0 0;display:flex;align-items:stretch;white-space:nowrap;pointer-events:none;
  border-radius:18px;background:linear-gradient(#fff7e0,#f6deb0);color:#372415;font:500 22px/1.4 Prompt,Tahoma,sans-serif;
  box-shadow:0 0 0 4px #143d38,0 5px 0 4px #17150c90,inset 0 0 0 2px #80511b;filter:drop-shadow(0 6px 8px #06191688)}
.frevive *{box-sizing:border-box}
.frevive[hidden],.frevive [hidden]{display:none!important}
.frevive-phrase{display:inline-block;white-space:nowrap}
.frevive-portrait{width:160px;height:158px;flex:none;background:radial-gradient(#588974,#123934);border-radius:15px 0 0 15px;border-right:3px solid #b8894b;position:relative;overflow:hidden}
.frevive-portrait img{position:absolute;width:170px;left:-9px;bottom:0}
.frevive-message{padding:12px 32px;text-align:left;display:flex;flex-direction:column;justify-content:center;min-width:300px}
.frevive-message b{display:block;color:#16463c;font-weight:600}
.frevive-message strong{color:#a55319;font-size:38px;font-weight:600;line-height:1.55}
.frevive-message span{display:block;font-size:21px;margin-top:5px}
.frevive-wait .frevive-message b{line-height:1.55;font-size:30px}
.frevive-bar{background:#392f29;border:3px solid #422b1c;height:18px;border-radius:12px;margin-top:15px;box-shadow:0 2px 0 #fff7cf;overflow:hidden}
.frevive-bar i{display:block;height:100%;border-radius:10px;background:linear-gradient(#a3efc7,#42ad7b 64%,#238262);transition:width .12s linear}
.frevive-pick{width:${CHOICE_CARD.w}px;height:${CHOICE_CARD.h}px;flex-wrap:wrap;align-content:flex-start;pointer-events:auto}
.frevive-pick .frevive-portrait{border-radius:15px 0 0 0;border-bottom:3px solid #b8894b}
.frevive-pick .frevive-message{flex:1;min-width:0;height:158px;padding:8px 24px;border-bottom:3px solid #b8894b}
.frevive-pick .frevive-note{font-size:19px;white-space:normal;line-height:1.3}
.frevive-pick .frevive-bar{margin-top:10px}
.frevive-message .frevive-problem{color:#a02c12;font-weight:600}
.frevive-buttons{width:100%;display:grid;grid-template-columns:1fr 1fr;gap:14px;padding:14px 18px}
/* หน้าปุ่มเดียวกับ .chat-a-btn ของแชต */
.frevive-btn{display:flex;flex-direction:column;align-items:center;justify-content:center;height:72px;padding:2px 8px;border-radius:10px;color:#422a13;font:600 24px/1.25 Prompt,Tahoma,sans-serif;border:2px solid #623714;box-shadow:inset 0 0 0 2px #fff9db,0 2px #492914;background:linear-gradient(#fff9e7,#f5dbad);cursor:pointer;pointer-events:auto}
.frevive-btn b{font-weight:600}
.frevive-btn small{font-size:16px;font-weight:500}
.frevive-here{background:linear-gradient(#ffe995,#eaa439)}
.frevive-btn:hover:not([aria-disabled=true]){filter:brightness(1.05)}
.frevive-btn:active:not([aria-disabled=true]){transform:translateY(2px)}
.frevive-btn:focus-visible{outline:4px solid #16463c;outline-offset:2px}
.frevive-btn[aria-disabled=true]{filter:grayscale(.75);opacity:.72;cursor:default}
@media (prefers-reduced-motion:reduce){.frevive-bar i{transition:none}}
`;
  document.head.appendChild(style);
}

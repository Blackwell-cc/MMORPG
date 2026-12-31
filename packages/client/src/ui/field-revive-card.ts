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
  private readonly encouragement: HTMLElement;
  private readonly heading: HTMLElement;
  private readonly portrait: HTMLImageElement;
  private readonly rescue: HTMLButtonElement;
  private readonly rescueNote: HTMLElement;
  private readonly buttons: Record<ReviveMode, { el: HTMLButtonElement; name: HTMLElement; sub: HTMLElement }>;
  private shownText = "";
  private choose?: (mode: ReviveMode) => void;
  private ask?: () => void;

  constructor(parent: HTMLElement) {
    ensureStyle();
    this.box = document.createElement("div");
    this.box.className = "frevive";
    this.box.hidden = true;
    const button = (mode: ReviveMode) => `<button type="button" class="frevive-btn frevive-${mode}"><img alt="" src="/art/revive/${mode === "here" ? "dawn-drop" : "town"}.webp?v=316"><span><b></b><small></small></span></button>`;
    this.box.innerHTML =
      `<header class="frevive-heading" hidden><span aria-hidden="true">♥</span> คุณล้มลง</header>` +
      `<div class="frevive-portrait"><img alt="" draggable="false" src="${REVIVE_TEXT.portrait}"></div>` +
      `<div class="frevive-message" role="status" aria-live="polite"><span class="frevive-encouragement" hidden></span><b class="frevive-title"></b><span class="frevive-note">${REVIVE_TEXT.keep}</span><div class="frevive-bar"><i></i></div></div>` +
      `<div class="frevive-buttons" role="group" aria-label="${CHOICE_TEXT.group}" hidden>${button("here")}${button("town")}<small class="frevive-free">ⓘ Lv. 1–30 ไม่เสีย EXP</small><button type="button" class="frevive-btn frevive-party" hidden><img alt="" src="/art/revive/party.webp?v=316"><span><b>ขอให้เพื่อนช่วยชุบ</b><small>ส่งคำขอถึงปาร์ตี้</small></span></button></div>`;
    this.message = this.box.querySelector(".frevive-message")!;
    this.note = this.box.querySelector(".frevive-note")!;
    this.encouragement = this.box.querySelector(".frevive-encouragement")!;
    this.heading = this.box.querySelector(".frevive-heading")!;
    this.portrait = this.box.querySelector(".frevive-portrait img")!;
    this.rescue = this.box.querySelector(".frevive-party")!;
    this.rescueNote = this.rescue.querySelector("small")!;
    this.rescue.addEventListener("click", () => this.ask?.());
    this.rescue.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") e.stopPropagation(); });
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
  update(view: ReviveView, anchor: { x: number; y: number } | undefined, width: number, height: number, t: number, lane?: CardLane, choose?: (mode: ReviveMode) => void, ask?: () => void): void {
    this.choose = choose;
    this.ask = ask;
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
      if (view.phase === "choose" && view.helper) {
        // (G3.18) บรรทัดเดิมบอกว่าใครกำลังช่วย · ชื่อผู้เล่นใส่เป็นข้อความเท่านั้น
        const n = document.createElement("strong");
        n.textContent = String(view.seconds);
        this.title.replaceChildren(`${view.helper} กำลังช่วยคุณ `, n, " วิ");
      } else if (view.phase === "counting" || view.phase === "choose") {
        const c = pick ? CHOICE_TEXT.title(view.seconds) : REVIVE_TEXT.counting(view.seconds);
        this.title.innerHTML = `${c.before} <strong>${c.number}</strong> ${c.after}`;
      } else {
        this.title.textContent = view.phase === "leaving" ? CHOICE_TEXT.leaving[view.mode] : REVIVE_TEXT.reviving;
      }
      this.box.classList.toggle("frevive-wait", waiting);
      this.box.classList.toggle("frevive-pick", pick);
      this.heading.hidden = !pick;
      this.encouragement.hidden = !pick;
      this.encouragement.textContent = pick ? (view.encouragement ?? "อย่าเพิ่งหมดหวังนะ นักผจญภัย") : "";
      const portrait = pick ? "/art/revive/healer.webp?v=316" : REVIVE_TEXT.portrait;
      if (this.portrait.getAttribute("src") !== portrait) this.portrait.src = portrait;
      this.note.textContent = pick ? (view.problem ?? "") : view.phase === "leaving" ? "" : REVIVE_TEXT.keep;
      this.note.hidden = pick && !view.problem;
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
    town.sub.textContent = view.townCost ?? CHOICE_TEXT.townNote;
    town.el.classList.toggle("frevive-cost-free",view.townCost === "ไม่เสีย EXP");
    // รอคำตอบ: จางทั้งสองปุ่มแต่ไม่ปิดจริง โฟกัสของแป้นพิมพ์จึงไม่หลุด (ตัวกันกดซ้ำอยู่ใน ReviveChoice)
    for (const b of [here, town]) b.el.setAttribute("aria-disabled", String(!!view.sending || b.el.disabled));
    if (view.sending) this.buttons[view.sending].sub.textContent = CHOICE_TEXT.sending;
    this.rescue.hidden = !view.party;
    this.rescue.disabled = !!view.sending || !!view.rescuePending || !!view.rescueSent;
    this.rescueNote.textContent = view.rescueStatus || "ส่งคำขอถึงปาร์ตี้";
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
.frevive-pick{width:${CHOICE_CARD.w}px;flex-wrap:wrap;align-content:flex-start;pointer-events:auto;border:3px solid #d4a95f;box-shadow:0 0 0 2px #173d38,0 4px 16px #06191688;white-space:normal}
.frevive-heading{width:100%;background:#173d38;color:#fff0ce;text-align:center;font-size:27px;font-weight:700;line-height:44px;border-radius:13px 13px 0 0;border-bottom:2px solid #d4a95f}
.frevive-heading span{color:#edca75;font-size:23px;margin-right:4px}
.frevive-pick .frevive-portrait{width:145px;height:145px;background:transparent;border:0;border-radius:0}
.frevive-pick .frevive-portrait img{width:148px;left:0;bottom:0;object-fit:contain}
.frevive-pick .frevive-message{flex:1;min-width:0;height:145px;padding:7px 14px 8px 0;text-align:center}
.frevive-pick .frevive-encouragement{padding:6px 10px;border:1px solid #c6a368;border-radius:12px;background:#fff3d7;color:#153c33;font-size:17px;font-weight:600;line-height:1.25;white-space:pre-line;margin:0 0 3px}
.frevive-pick .frevive-title{font-size:18px;line-height:1.25}
.frevive-pick .frevive-title strong{font-size:24px;line-height:1.2}
.frevive-pick .frevive-note{font-size:19px;white-space:normal;line-height:1.3}
.frevive-pick .frevive-bar{height:13px;margin-top:6px;border-width:2px}
.frevive-message .frevive-problem{color:#a02c12;font-weight:600}
.frevive-buttons{width:100%;display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:6px 12px 12px}
/* หน้าปุ่มเดียวกับ .chat-a-btn ของแชต */
.frevive-btn{display:flex;align-items:center;justify-content:center;gap:8px;min-width:0;min-height:78px;padding:5px 8px;border-radius:10px;color:#173d38;font:600 18px/1.25 Prompt,Tahoma,sans-serif;border:2px solid #bd9453;box-shadow:inset 0 0 0 2px #fff9db,0 2px #98713b;background:linear-gradient(#fff9e7,#f5dbad);cursor:pointer;pointer-events:auto}
.frevive-btn img{width:48px;height:48px;object-fit:contain;flex:none}
.frevive-btn span{min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:center}
.frevive-btn b{font-weight:600}
.frevive-btn small{font-size:14px;font-weight:500;white-space:normal;text-align:center;color:#67441d}
.frevive-town small{color:#9a4216}
.frevive-town.frevive-cost-free small{color:#236b49}
.frevive-free{grid-column:1/-1;font-size:11px;text-align:right;color:#785b38;line-height:1}
.frevive-party{grid-column:1/-1;min-height:65px;background:linear-gradient(#245845,#173d38);color:#fff0ce;box-shadow:inset 0 0 0 1px #d3b76f,0 2px #79562d}
.frevive-party small{color:#eaddbc}
.frevive-btn:hover:not([aria-disabled=true]){filter:brightness(1.05)}
.frevive-btn:active:not([aria-disabled=true]){transform:translateY(2px)}
.frevive-btn:focus-visible{outline:4px solid #16463c;outline-offset:2px}
.frevive-btn[aria-disabled=true]{filter:grayscale(.75);opacity:.72;cursor:default}
@media (prefers-reduced-motion:reduce){.frevive-bar i{transition:none}}
`;
  document.head.appendChild(style);
}

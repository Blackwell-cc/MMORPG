// (แชมป์ G1.2) หน้าตั้งชื่อตัวละครตอนเข้าเกมครั้งแรก แบบ A ของ Codex (previews/guild-name A.jpg · style.css · coord/visual-handoff-guild-name.md)
// กรอบกิลด์ V71 (quest-board.png) ตราไม้ (guild-crest.png) ฉาก glade V97 และ Warrior idle.png: ทุกภาพมีในเกมแล้ว ไม่เพิ่มภาพใหม่
// ข้อความ ช่องพิมพ์ ตัวนับ และปุ่มเป็น DOM แยกจากภาพ · ป้ายชื่อเหนือหัวตัวอย่างเป็นของหน้านี้เท่านั้น (ป้ายในเกมเปลี่ยนจากสถานะห้องหลังเซิร์ฟเวอร์บันทึก)
// หน้านี้คลุมเกมทั้งหมด: คีย์และคลิกไม่ไปสั่งเกม · ไม่มีปุ่มปิด (ปิดเมื่อเซิร์ฟเวอร์ยืนยันชื่อแล้วเท่านั้น)
import { HUD_ASSETS } from "../art/hud/assets.ts";
import { QUEST_ART, QUEST_UI } from "../art/ui/v71-art.ts";
import { v97Art } from "../art/ui/v97-art.ts";
import { nameErrorText, normalizePlayerName, playerNameLength, playerNameProblem, type NameFlow } from "../logic/player-name.ts";

export interface NameScreenHandlers {
  /** กดเริ่มผจญภัย (หรือ Enter) หลังตรวจในเครื่องแล้ว */
  onSubmit(): void;
  /** กดสุ่มชื่อ */
  onRandom(): void;
}

const T = {
  title: "ลงทะเบียนนักผจญภัย",
  heading: "ตั้งชื่อตัวละคร",
  lead: "เพื่อนร่วมทางจะเห็นชื่อนี้เหนือหัวคุณ",
  label: "ชื่อตัวละคร",
  random: "สุ่มชื่อ",
  submit: "เริ่มผจญภัย",
  sending: "กำลังบันทึก…",
  footer: "หมู่บ้านนักผจญภัย",
} as const;

// ลูกเต๋าของปุ่มสุ่มชื่อ: SVG เดียวกับตัวอย่าง A (previews/guild-name/render.cjs)
const DICE = `<svg viewBox="0 0 42 42" class="nm-dice" aria-hidden="true"><g transform="rotate(-16 21 21)" stroke="#673b1b" stroke-linejoin="round" stroke-width="2.5"><path fill="#d18a39" d="M6 10l23-6 8 7v20l-24 6-7-8Z"/><path fill="#ffde8b" d="m6 10 23-6 8 7-24 6Z"/><path fill="#fffae4" d="m13 17 24-6v20l-24 6Z"/><path d="m6 10 7 7v20" fill="none"/></g><g fill="#633719"><circle cx="18" cy="20" r="2.4"/><circle cx="26" cy="15" r="2.4"/><circle cx="24" cy="31" r="2.4"/><circle cx="32" cy="26" r="2.4"/><ellipse cx="18" cy="10" rx="3" ry="1.7"/><ellipse cx="10" cy="26" rx="1.7" ry="3"/></g></svg>`;

/** ขนาดออกแบบของตัวอย่าง A (1600×900) ย่อขยายทั้งก้อนตามจอ */
const DESIGN_W = 1600;
const DESIGN_H = 900;

export class NameScreen {
  readonly el: HTMLDivElement;
  private readonly stage: HTMLDivElement;

  setPortrait(url: string): void {
    this.el.querySelector<HTMLImageElement>(".nm-warrior")!.src = url;
  }
  private readonly tag: HTMLSpanElement;
  private readonly input: HTMLInputElement;
  private readonly count: HTMLElement;
  private readonly error: HTMLElement;
  private readonly roll: HTMLButtonElement;
  private readonly submit: HTMLButtonElement;
  private composing = false;
  private readonly onResize = (): void => this.fit();

  constructor(
    host: HTMLElement,
    private readonly flow: NameFlow,
    private readonly h: NameScreenHandlers,
    /** ข้อความเริ่มของป้ายเมื่อช่องว่าง */
    private readonly fallbackTag: () => string = () => "",
  ) {
    ensureStyle();
    const root = document.createElement("div");
    root.className = "nm-root";
    root.hidden = true;
    root.setAttribute("role", "dialog");
    root.setAttribute("aria-modal", "true");
    root.setAttribute("aria-labelledby", "nm-heading");
    root.innerHTML = `<div class="nm-stage"><main class="nm-panel">
<header><img class="nm-crest" alt="" src="${QUEST_ART}${QUEST_UI.crest.file}">${T.title}</header>
<div class="nm-hero"><span class="nm-tag"></span><img class="nm-warrior" alt="" src="${HUD_ASSETS.hero.url}"></div>
<div class="nm-text"><h1 id="nm-heading">${T.heading}</h1><p>${T.lead}</p>
<form class="nm-form" novalidate><label for="nm-input">${T.label}</label>
<div class="nm-row"><div class="nm-entry"><input id="nm-input" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go" aria-describedby="nm-count nm-error"><small id="nm-count" aria-live="polite"></small></div>
<button type="button" class="nm-roll">${DICE}${T.random}</button></div>
<p id="nm-error" class="nm-error" role="alert"></p>
<button type="submit" class="nm-submit"><span>${T.submit}</span><i aria-hidden="true"></i></button></form></div>
<footer>${T.footer}</footer></main></div>`;
    host.appendChild(root);
    this.el = root;
    this.stage = root.querySelector(".nm-stage")!;
    (root.querySelector(".nm-hero") as HTMLElement).style.backgroundImage = `url("${v97Art("glade")}")`;
    (root.querySelector(".nm-panel") as HTMLElement).style.borderImageSource = `url("${QUEST_ART}${QUEST_UI.board.file}")`;
    this.tag = root.querySelector(".nm-tag")!;
    this.input = root.querySelector("#nm-input")!;
    this.count = root.querySelector("#nm-count")!;
    this.error = root.querySelector("#nm-error")!;
    this.roll = root.querySelector(".nm-roll")!;
    this.submit = root.querySelector(".nm-submit")!;

    // คีย์ทุกตัวไม่ไปถึงเกม (Phaser ฟังที่ window) · Tab วนอยู่ในหน้านี้
    root.addEventListener("keydown", (e) => {
      e.stopPropagation();
      if (e.key === "Tab") this.trapTab(e);
    });
    root.addEventListener("keyup", (e) => e.stopPropagation());
    for (const t of ["pointerdown", "pointerup", "mousedown", "mouseup", "click", "dblclick", "wheel", "contextmenu", "touchstart"] as const) {
      root.addEventListener(t, (e) => {
        e.stopPropagation();
        // คลิกพื้นที่ว่างไม่ทำให้ช่องพิมพ์หลุดโฟกัส (คีย์จะได้ไม่ไปถึงเกม)
        if ((t === "mousedown" || t === "pointerdown") && !(e.target as HTMLElement).closest("input,button")) e.preventDefault();
        if (t === "contextmenu" && e.target !== this.input) e.preventDefault();
      }, { passive: false });
    }
    this.input.addEventListener("compositionstart", () => {
      this.composing = true;
      this.render();
    });
    this.input.addEventListener("compositionend", () => {
      this.composing = false;
      this.flow.setText(this.input.value);
      this.render();
    });
    this.input.addEventListener("input", () => {
      this.flow.setText(this.input.value);
      this.render();
    });
    this.roll.addEventListener("click", () => {
      this.h.onRandom();
      this.input.focus();
    });
    root.querySelector("form")!.addEventListener("submit", (e) => {
      e.preventDefault();
      // Enter ระหว่าง IME ประกอบคำ = ยืนยันคำ ไม่ใช่ส่งชื่อ · ที่เหลือให้ flow ตรวจ (ไม่ผ่าน = ใส่เหตุ ไม่ส่ง)
      if (this.composing) return;
      this.h.onSubmit();
    });
  }

  get open(): boolean {
    return !this.el.hidden;
  }

  get isComposing(): boolean {
    return this.composing;
  }

  /** วาดตาม flow · เปิด/ปิดตาม phase */
  render(): void {
    const f = this.flow;
    const show = f.phase === "editing" || f.phase === "sending";
    if (show && this.el.hidden) {
      this.el.hidden = false;
      addEventListener("resize", this.onResize);
      this.fit();
      this.input.value = f.text;
      this.input.focus();
      this.input.select();
    } else if (!show && !this.el.hidden) {
      this.el.hidden = true;
      removeEventListener("resize", this.onResize);
      if (document.activeElement instanceof HTMLElement && this.el.contains(document.activeElement)) document.activeElement.blur();
      return;
    }
    if (!show) return;
    if (!this.composing && this.input.value !== f.text) this.input.value = f.text;
    const raw = this.composing ? this.input.value : f.text;
    const shown = normalizePlayerName(raw);
    this.tag.textContent = shown || this.fallbackTag();
    const n = playerNameLength(raw);
    this.count.textContent = `${n} / ${f.maxLength}`;
    this.count.classList.toggle("nm-over", n > f.maxLength);
    // ยาวเกินหรือมีตัวต้องห้าม: บอกเหตุทันทีที่พิมพ์ (ช่องว่างยังไม่เตือนจนกว่าจะกด)
    const live = shown === "" ? undefined : playerNameProblem(raw);
    const shownError = f.error ?? live;
    this.error.textContent = shownError ? nameErrorText(shownError, f.maxLength) : "";
    this.input.setAttribute("aria-invalid", shownError && (shownError === "empty" || shownError === "too-long" || shownError === "bad-chars" || shownError === "taken") ? "true" : "false");
    const sending = f.phase === "sending";
    this.input.readOnly = sending;
    this.roll.disabled = sending;
    this.submit.disabled = !f.canSubmit(this.composing);
    this.submit.classList.toggle("nm-busy", sending);
    this.submit.querySelector("span")!.textContent = sending ? T.sending : T.submit;
    this.el.setAttribute("aria-busy", sending ? "true" : "false");
  }

  destroy(): void {
    removeEventListener("resize", this.onResize);
    this.el.remove();
  }

  /** ค่าที่ e2e อ่าน */
  read(): { open: boolean; value: string; tag: string; count: string; error: string; submitDisabled: boolean; busy: boolean; focus: string } {
    const a = document.activeElement;
    return {
      open: this.open,
      value: this.input.value,
      tag: this.tag.textContent ?? "",
      count: this.count.textContent ?? "",
      error: this.error.textContent ?? "",
      submitDisabled: this.submit.disabled,
      busy: this.submit.classList.contains("nm-busy"),
      focus: a === this.input ? "input" : a === this.roll ? "roll" : a === this.submit ? "submit" : a ? a.tagName.toLowerCase() : "",
    };
  }

  private fit(): void {
    const host = this.el.getBoundingClientRect();
    const s = Math.min(host.width / DESIGN_W, host.height / DESIGN_H);
    this.stage.style.transform = `translate(-50%,-50%) scale(${s > 0 ? s : 1})`;
  }

  private trapTab(e: KeyboardEvent): void {
    const items = [this.input, this.roll, this.submit].filter((x) => !x.disabled);
    if (items.length === 0) return;
    const i = items.indexOf(document.activeElement as HTMLInputElement & HTMLButtonElement);
    const next = e.shiftKey ? (i <= 0 ? items.length - 1 : i - 1) : i < 0 || i >= items.length - 1 ? 0 : i + 1;
    e.preventDefault();
    items[next]!.focus();
  }
}

let styled = false;
function ensureStyle(): void {
  if (styled) return;
  styled = true;
  const s = document.createElement("style");
  s.dataset.upclass = "name-screen";
  // ค่าจาก previews/guild-name/style.css (แบบ A) ที่ขนาด 1600×900 · พื้นหลังเป็นเกมที่มัวลง ไม่ใช่ภาพลาน (ไม่ได้อยู่ในรายการภาพของ handoff)
  s.textContent = `
.nm-root{position:absolute;inset:0;z-index:40;overflow:hidden;background:radial-gradient(ellipse,#13262170,#061c20d6);backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px);font:500 20px/1.55 Prompt,Tahoma,sans-serif;color:#37291e;white-space:nowrap;user-select:none;-webkit-user-select:none}
.nm-root[hidden]{display:none}
.nm-root *{box-sizing:border-box}
.nm-stage{position:absolute;left:50%;top:50%;width:${DESIGN_W}px;height:${DESIGN_H}px;transform-origin:50% 50%;display:grid;place-items:center}
.nm-panel{position:relative;width:928px;border:solid transparent;border-width:78px 60px 74px;border-image-slice:120 96 116 fill;border-image-repeat:stretch;display:flex;align-items:center;filter:drop-shadow(0 6px 0 #130e0b59) drop-shadow(0 15px 27px #0d151990)}
.nm-panel header,.nm-panel footer{position:absolute;left:0;right:0;display:flex;align-items:center;justify-content:center;gap:12px;color:#ffefc6;text-shadow:0 2px #113030;font-weight:600}
.nm-panel header{top:-70px;font-size:28px;height:63px}
.nm-crest{width:49px;height:49px}
.nm-panel footer{bottom:-61px;height:45px;color:#efdfba;font-size:17px}
.nm-panel footer:before,.nm-panel footer:after{content:"";width:78px;height:1px;background:#cc9b55}
.nm-hero{flex:none;width:326px;height:367px;border-radius:13px;border:2px solid #805024;box-shadow:inset 0 0 0 2px #ebc377,0 3px 0 #71492147;background:center/cover #2d5a3f;margin:20px 39px 34px -20px;display:flex;justify-content:center;position:relative}
.nm-warrior{position:absolute;height:258px;bottom:49px;filter:drop-shadow(0 6px 2px #24160952)}
.nm-tag{position:absolute;top:23px;z-index:2;max-width:300px;overflow:hidden;text-overflow:ellipsis;color:#fff6d5;text-shadow:0 3px 2px #372315;font-weight:600;font-size:23px;-webkit-text-stroke:5px #35251d;paint-order:stroke fill}
.nm-text{flex:1;min-width:0;margin:0 -12px 13px 0}
.nm-text h1,.nm-text p{margin:0}
.nm-text h1{color:#173e38;font-size:35px;line-height:1.55;font-weight:600}
.nm-text>p{color:#745337}
.nm-form{margin-top:24px}
.nm-form label{display:block;font-weight:600;font-size:18px;margin-bottom:7px}
.nm-row{display:flex;align-items:center;gap:12px}
.nm-entry{flex:1;min-width:0;height:60px;border-radius:10px;display:flex;align-items:center;gap:10px;background:#fffdf4;border:2px solid #80542b;box-shadow:0 2px #fffbeb,inset 0 3px 4px #8b501620;padding:0 17px}
.nm-entry:focus-within{border-color:#2c745e;box-shadow:0 0 0 3px #2c745e40,inset 0 3px 4px #8b501620}
.nm-entry input{flex:1;min-width:0;border:0;outline:0;background:transparent;font:600 24px Prompt,Tahoma,sans-serif;color:#2f261f;caret-color:#2c745e;padding:0;user-select:text;-webkit-user-select:text}
.nm-entry input[aria-invalid=true]{color:#9b2c1c}
.nm-entry small{flex:none;font-size:16px;color:#7e6145}
.nm-entry small.nm-over{color:#b3261e;font-weight:600}
.nm-roll,.nm-submit{display:flex;align-items:center;justify-content:center;border-radius:10px;border:2px solid #825325;box-shadow:inset 0 0 0 2px #fff4cd,0 3px 0 #805331;background:linear-gradient(#fff8df,#f3d59e);font:600 18px Prompt,Tahoma,sans-serif;color:#37291e;cursor:pointer;padding:0}
.nm-roll{flex:none;width:131px;height:57px;gap:8px}
.nm-dice{width:34px;height:34px}
.nm-error{min-height:31px;margin:6px 2px 0!important;font-size:17px;color:#a3301f!important;white-space:normal}
.nm-submit{width:100%;height:60px;margin-top:2px;background:linear-gradient(#ffeaa1,#e8ab44);color:#442911;font-size:23px;gap:16px}
.nm-submit i{width:11px;height:11px;border:solid #5c3718;border-width:3px 3px 0 0;transform:rotate(45deg)}
.nm-roll:hover:not(:disabled),.nm-submit:hover:not(:disabled){filter:brightness(1.05)}
.nm-roll:active:not(:disabled),.nm-submit:active:not(:disabled){transform:translateY(2px);box-shadow:inset 0 0 0 2px #fff4cd,0 1px 0 #805331}
.nm-roll:focus-visible,.nm-submit:focus-visible{outline:3px solid #2c745e;outline-offset:2px}
.nm-roll:disabled,.nm-submit:disabled{cursor:default;filter:saturate(.35) brightness(.97);opacity:.72}
.nm-submit.nm-busy{opacity:1;filter:none;cursor:progress}
.nm-submit.nm-busy i{display:none}
`;
  document.head.appendChild(s);
}

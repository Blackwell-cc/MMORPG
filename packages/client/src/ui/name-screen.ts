import { Creator, creatorMarkup } from "./creator-panel.ts";
import { NameCheck, nameReasonEnglish, isNameFailReason, type NameCheckPost } from "../logic/name-check.ts";
import { NameCheckLine } from "./name-check-line.ts";
import {
  nameErrorText,
  normalizePlayerName,
  playerNameLength,
  playerNameProblem,
  type NameFlow,
} from "../logic/player-name.ts";

export interface NameScreenHandlers {
  /** กดเริ่มผจญภัย (หรือ Enter) หลังตรวจในเครื่องแล้ว */
  onSubmit(): void;
  /** กดสุ่มชื่อ */
  onRandom(): void;
  /** (G1.47) ถามเซิร์ฟเวอร์ว่าชื่อใช้ได้ไหม · ไม่มี = ไม่แสดงปุ่มตรวจสอบชื่อ */
  checkName?: NameCheckPost;
}

// ลูกเต๋าของปุ่มสุ่มชื่อ: SVG เดียวกับตัวอย่าง A (previews/guild-name/render.cjs)
const DICE = `<svg viewBox="0 0 42 42" class="nm-dice" aria-hidden="true"><g transform="rotate(-16 21 21)" stroke="#673b1b" stroke-linejoin="round" stroke-width="2.5"><path fill="#d18a39" d="M6 10l23-6 8 7v20l-24 6-7-8Z"/><path fill="#ffde8b" d="m6 10 23-6 8 7-24 6Z"/><path fill="#fffae4" d="m13 17 24-6v20l-24 6Z"/><path d="m6 10 7 7v20" fill="none"/></g><g fill="#633719"><circle cx="18" cy="20" r="2.4"/><circle cx="26" cy="15" r="2.4"/><circle cx="24" cy="31" r="2.4"/><circle cx="32" cy="26" r="2.4"/><ellipse cx="18" cy="10" rx="3" ry="1.7"/><ellipse cx="10" cy="26" rx="1.7" ry="3"/></g></svg>`;

export class NameScreen {
  readonly el: HTMLDivElement;
  readonly creator: Creator;

  private readonly tag: HTMLSpanElement;
  private readonly input: HTMLInputElement;
  private readonly count: HTMLElement;
  private readonly error: HTMLElement;
  private readonly roll: HTMLButtonElement;
  private readonly submit: HTMLButtonElement;
  private readonly check = new NameCheck();
  private readonly checkLine: NameCheckLine | undefined;
  private composing = false;

  constructor(
    host: HTMLElement,
    private readonly flow: NameFlow,
    private readonly h: NameScreenHandlers,
    /** ข้อความเริ่มของป้ายเมื่อช่องว่าง */
    private readonly fallbackTag: () => string = () => "",
  ) {
    const root = document.createElement("div");
    root.className = "nm-root";
    root.hidden = true;
    root.setAttribute("role", "dialog");
    root.setAttribute("aria-modal", "true");
    root.setAttribute("aria-labelledby", "nm-heading");
    root.innerHTML = creatorMarkup(DICE);
    host.appendChild(root);
    this.el = root;
    this.creator = new Creator(root, () => this.render());
    this.tag = root.querySelector(".nm-tag")!;
    this.input = root.querySelector("#nm-input")!;
    this.count = root.querySelector("#nm-count")!;
    this.error = root.querySelector("#nm-error")!;
    this.roll = root.querySelector(".nm-roll")!;
    this.submit = root.querySelector(".nm-submit")!;
    const { checkName } = h;
    if (checkName) {
      this.checkLine = new NameCheckLine("nm-check", () => {
        if (this.composing || this.flow.phase !== "editing") return;
        this.flow.error = undefined;
        const done = this.check.run(this.flow.text, checkName);
        this.render();
        void done.then(() => this.render());
      });
      root.classList.add("nm-can-check");
      root.querySelector(".nm-row")!.append(this.checkLine.button);
      this.error.after(this.checkLine.line);
      this.input.setAttribute("aria-describedby", "nm-count nm-error nm-check");
    }

    // คีย์ทุกตัวไม่ไปถึงเกม (Phaser ฟังที่ window) · Tab วนอยู่ในหน้านี้
    root.addEventListener("keydown", (e) => {
      e.stopPropagation();
      if (e.key === "Tab") this.trapTab(e);
    });
    root.addEventListener("keyup", (e) => e.stopPropagation());
    for (const t of [
      "pointerdown",
      "pointerup",
      "mousedown",
      "mouseup",
      "click",
      "dblclick",
      "wheel",
      "contextmenu",
      "touchstart",
    ] as const) {
      root.addEventListener(
        t,
        (e) => {
          e.stopPropagation();
          // คลิกพื้นที่ว่างไม่ทำให้ช่องพิมพ์หลุดโฟกัส (คีย์จะได้ไม่ไปถึงเกม)
          if ((t === "mousedown" || t === "pointerdown") && !(e.target as HTMLElement).closest("input,button,select,label"))
            e.preventDefault();
          if (t === "contextmenu" && e.target !== this.input) e.preventDefault();
        },
        { passive: false },
      );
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
      this.creator.start();
      this.input.value = f.text;
      this.input.focus();
      this.input.select();
    } else if (!show && !this.el.hidden) {
      this.el.hidden = true;
      // (G9.80 ต่อ 2) ภาพของหน้าสร้างตัวละครที่ยังไม่มาและตัวเราไม่ใช้ ไม่แย่งเน็ตกับจอโหลดแรก
      this.creator.stop();
      if (document.activeElement instanceof HTMLElement && this.el.contains(document.activeElement))
        document.activeElement.blur();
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
    this.error.textContent = !shownError
      ? ""
      : this.creator.en
        ? isNameFailReason(shownError) || shownError === "already-named" ? nameReasonEnglish(shownError, f.maxLength) : {
            "save-error": "Could not save. Please retry.",
            "bad-request": "Could not send. Please retry.",
            "name-unavailable": "Names are unavailable on this server",
            offline: "Waiting for connection. Please retry shortly.",
          }[shownError]
        : nameErrorText(shownError, f.maxLength);
    this.check.keep(f.phase === "editing" ? f.text : undefined);
    const checked = shownError ? { state: "idle" as const } : this.check.view;
    this.checkLine?.render(checked, { en: this.creator.en, max: f.maxLength, locked: f.phase === "sending" });
    this.input.setAttribute(
      "aria-invalid",
      checked.state === "bad" || isNameFailReason(shownError)
        ? "true"
        : "false",
    );
    const sending = f.phase === "sending";
    this.input.readOnly = sending;
    this.roll.disabled = sending;
    this.el.querySelectorAll<HTMLElement>(".nm-card, .nm-undo").forEach((el) => { el.inert = sending; });
    this.submit.disabled = !f.canSubmit(this.composing);
    this.submit.classList.toggle("nm-busy", sending);
    this.submit.querySelector("span")!.textContent = this.creator.en
      ? sending
        ? "Saving…"
        : "Create character"
      : sending
        ? "กำลังบันทึก…"
        : "สร้างตัวละคร";
    this.el.setAttribute("aria-busy", sending ? "true" : "false");
  }

  destroy(): void {
    this.el.remove();
  }

  /** ค่าที่ e2e อ่าน */
  read(): {
    open: boolean;
    value: string;
    tag: string;
    count: string;
    error: string;
    submitDisabled: boolean;
    busy: boolean;
    focus: string;
  } {
    const a = document.activeElement;
    return {
      open: this.open,
      value: this.input.value,
      tag: this.tag.textContent ?? "",
      count: this.count.textContent ?? "",
      error: this.error.textContent ?? "",
      submitDisabled: this.submit.disabled,
      busy: this.submit.classList.contains("nm-busy"),
      focus:
        a === this.input
          ? "input"
          : a === this.roll
            ? "roll"
            : a === this.submit
              ? "submit"
              : a
                ? a.tagName.toLowerCase()
                : "",
    };
  }

  private trapTab(e: KeyboardEvent): void {
    const items = Array.from(this.el.querySelectorAll<HTMLElement>("input,button,select")).filter(
      (x) => !x.matches(":disabled") && !x.closest("[hidden]"),
    );
    if (items.length === 0) return;
    const i = items.indexOf(document.activeElement as HTMLInputElement & HTMLButtonElement);
    const next = e.shiftKey ? (i <= 0 ? items.length - 1 : i - 1) : i < 0 || i >= items.length - 1 ? 0 : i + 1;
    e.preventDefault();
    items[next]!.focus();
  }
}

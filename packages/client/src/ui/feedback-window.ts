// (G17.32 แชมป์ ทีม G 22 ธ.ค. 2026) หน้าต่างส่งความเห็น: เลือกชนิด (เจอปัญหา · อยากให้ปรับ · ชอบ) พิมพ์ไม่เกิน 500 ตัว ส่ง แล้วขึ้น "ส่งแล้ว ขอบคุณครับ"
// เปิดจากปุ่ม "ส่งความเห็น" แถบล่างของหน้าตั้งค่า (เหตุการณ์ upclass:feedback-open) · ไม่มีภาพใหม่: กรอบ ปุ่ม และฟอนต์ของหน้าต่าง HUD เดิม (HudWindow + set-btn)
// คีย์ที่พิมพ์ในหน้าต่างไม่ไปถึงเกม (เดิน สกิล แถบลัด) · Esc ปิด · Ctrl+Enter ส่ง · ข้อความผู้เล่นใส่ด้วย textContent/value เท่านั้น ไม่ผ่าน HTML
import { FEEDBACK_KINDS, FEEDBACK_TEXT_MAX, checkFeedbackText, feedbackTextLength, normalizeFeedbackText, type FeedbackKind } from "@upclass/shared";
import { ICON } from "../art/hud/paint.ts";
import { FEEDBACK_OPEN_EVENT, FEEDBACK_TEXT as T, bindFeedbackLink, feedbackFailText, newFeedbackRequestId, sendFeedback, type FeedbackOutcome } from "../logic/feedback-send.ts";
import { tapWords } from "../logic/touch-text.ts";
import type { GameLink } from "../net/link.ts";
import { HudWindow } from "./hud-windows.ts";
import { el } from "./town-panels.ts";

const STYLE_ID = "upclass-feedback-style";
const WINDOW = { w: 660, h: 560, pad: 24 } as const;

export class FeedbackWindow extends HudWindow {
  private kind: FeedbackKind = "bug";
  private readonly kindButtons = new Map<FeedbackKind, HTMLButtonElement>();
  private readonly form: HTMLElement;
  private readonly done: HTMLElement;
  private readonly text: HTMLTextAreaElement;
  private readonly count: HTMLElement;
  private readonly status: HTMLElement;
  private readonly sendBtn: HTMLButtonElement;
  private sending = false;
  /** รหัสคำขอของร่างนี้ (ชนิด + ข้อความเดิม = รหัสเดิม ส่งซ้ำเซิร์ฟเวอร์นับครั้งเดียว) */
  private draft: { id: string; key: string } | undefined;
  private returnFocus: Element | null = null;
  private readonly onResize = () => this.fit();

  constructor(host: HTMLElement, private readonly send: typeof sendFeedback = sendFeedback) {
    super(host, "feedback", ICON.mail, T.title);
    ensureFeedbackStyle();
    this.frame.tabIndex = -1;
    const en = el("small", "fb-title-en");
    en.textContent = T.titleEn;
    this.titleEl.after(en);
    // คีย์ที่กดในหน้าต่าง (ตัวอักษร ตัวเลข ลูกศร Space Tab) ไม่ไปถึงเกมที่ฟังที่ window · Esc ปล่อยให้ปิดหน้าต่าง
    // ไม่กัน keyup: ปุ่มเดินที่กดค้างไว้ก่อนเปิดหน้าต่างต้องปล่อยได้ ไม่ค้าง
    this.root.addEventListener("keydown", (e) => {
      if (e.key === "Tab") this.trapTab(e);
      if (e.key !== "Escape") e.stopPropagation();
    });
    for (const type of ["click", "dblclick", "wheel", "contextmenu"] as const) {
      this.frame.addEventListener(type, (e) => e.stopPropagation(), { passive: true });
    }

    // ---- ฟอร์ม ----
    this.form = el("div", "fb-form", this.body);
    el("p", "fb-intro", this.form).textContent = T.intro;
    const kindHead = el("div", "fb-label", this.form);
    kindHead.id = "fb-kind-label";
    kindHead.textContent = T.kindLabel;
    const kinds = el("div", "fb-kinds", this.form);
    kinds.setAttribute("role", "radiogroup");
    kinds.setAttribute("aria-labelledby", "fb-kind-label");
    for (const k of FEEDBACK_KINDS) {
      const b = el("button", `set-btn fb-kind fb-kind-${k}`, kinds);
      b.type = "button";
      b.dataset.kind = k;
      b.setAttribute("role", "radio");
      el("span", "fb-kind-th", b).textContent = T.kinds[k].th;
      el("small", "fb-kind-en", b).textContent = T.kinds[k].en;
      b.addEventListener("click", () => this.choose(k));
      b.addEventListener("keydown", (e) => this.kindKey(e, k));
      this.kindButtons.set(k, b);
    }
    const textHead = el("label", "fb-label", this.form);
    textHead.htmlFor = "fb-text";
    textHead.textContent = T.textLabel;
    const box = el("div", "fb-box", this.form);
    this.text = el("textarea", "fb-text", box);
    this.text.id = "fb-text";
    this.text.maxLength = FEEDBACK_TEXT_MAX;
    this.text.rows = 6;
    this.text.spellcheck = false;
    this.text.addEventListener("input", () => this.refresh());
    this.text.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        void this.submit();
      }
    });
    this.count = el("span", "fb-count", box);
    this.count.setAttribute("aria-hidden", "true");
    el("p", "fb-privacy", this.form).textContent = T.privacy;
    // (G15.33) ผลการส่งและปุ่มส่งอยู่แถวเดียวกันในพื้นครีม ไม่วางบนแถบเขียวล่างที่เตี้ยกว่าปุ่ม
    const actions = el("div", "fb-actions", this.form);
    this.status = el("p", "fb-status", actions);
    this.status.setAttribute("role", "status");
    this.status.setAttribute("aria-live", "polite");
    this.sendBtn = el("button", "set-btn set-done fb-send", actions);
    this.sendBtn.type = "button";
    this.sendBtn.addEventListener("click", () => void this.submit());

    // ---- ส่งแล้ว ----
    this.done = el("div", "fb-done", this.body);
    this.done.hidden = true;
    el("div", "fb-done-th", this.done).textContent = T.thanks;
    el("div", "fb-done-en", this.done).textContent = T.thanksEn;
    const again = el("div", "fb-done-btns", this.done);
    const another = el("button", "set-btn fb-another", again);
    another.type = "button";
    another.textContent = T.another;
    another.addEventListener("click", () => this.reset(true));
    const close = el("button", "set-btn set-done fb-close", again);
    close.type = "button";
    close.textContent = T.close;
    close.addEventListener("click", () => this.close());

    // ---- แถบล่าง ----
    this.noteLeft.textContent = tapWords("Ctrl+Enter ส่ง · Esc ปิด");
    this.noteRight.textContent = "";
    this.choose("bug", false);
  }

  /** returnTo = ที่ที่ให้โฟกัสกลับเมื่อปิด · เปิดแล้วโฟกัสช่องพิมพ์ (ร่างเดิมยังอยู่ถ้ายังไม่ได้ส่ง) */
  open(returnTo?: Element | null): void {
    if (this.isOpen) return;
    this.returnFocus = returnTo ?? document.activeElement;
    this.show();
    this.fit();
    globalThis.addEventListener("resize", this.onResize);
    this.refresh();
    (this.done.hidden ? this.text : this.done.querySelector<HTMLElement>(".fb-close"))?.focus({ preventScroll: true });
  }

  override close(): void {
    if (!this.isOpen) return;
    super.close();
    globalThis.removeEventListener("resize", this.onResize);
    // ส่งแล้ว: เปิดครั้งหน้าเริ่มร่างใหม่
    if (!this.done.hidden) this.reset(false);
    const to = this.returnFocus;
    this.returnFocus = null;
    if (to instanceof HTMLElement && to.isConnected && to !== document.body && !this.root.contains(to)) to.focus({ preventScroll: true });
    else if (document.activeElement instanceof HTMLElement && this.root.contains(document.activeElement)) document.activeElement.blur();
  }

  override destroy(): void {
    globalThis.removeEventListener("resize", this.onResize);
    super.destroy();
  }

  /** หน้าต่างนี้อยู่ในกล่อง host นี้ไหม (HUD สร้างใหม่ = สร้างหน้าต่างใหม่) */
  inside(host: HTMLElement): boolean {
    return host.contains(this.root);
  }

  /** สำหรับเทสต์/ตรวจในเบราว์เซอร์ */
  debug(): { open: boolean; kind: FeedbackKind; text: string; status: string; sent: boolean; sending: boolean } {
    return { open: this.isOpen, kind: this.kind, text: this.text.value, status: this.status.textContent ?? "", sent: !this.done.hidden, sending: this.sending };
  }

  private choose(k: FeedbackKind, focus = true): void {
    this.kind = k;
    for (const [kk, b] of this.kindButtons) {
      const on = kk === k;
      b.classList.toggle("chosen", on);
      b.setAttribute("aria-checked", String(on));
      b.tabIndex = on ? 0 : -1;
    }
    this.text.placeholder = T.placeholder[k];
    if (focus) this.kindButtons.get(k)?.focus({ preventScroll: true });
    this.refresh();
  }

  private kindKey(e: KeyboardEvent, k: FeedbackKind): void {
    const i = FEEDBACK_KINDS.indexOf(k);
    const n = FEEDBACK_KINDS.length;
    const to = e.key === "ArrowRight" || e.key === "ArrowDown" ? (i + 1) % n : e.key === "ArrowLeft" || e.key === "ArrowUp" ? (i + n - 1) % n : -1;
    if (to < 0) return;
    e.preventDefault();
    this.choose(FEEDBACK_KINDS[to]!);
  }

  private refresh(): void {
    const n = feedbackTextLength(normalizeFeedbackText(this.text.value));
    this.count.textContent = T.count(n);
    this.count.classList.toggle("over", n > FEEDBACK_TEXT_MAX);
    this.sendBtn.textContent = this.sending ? T.sending : T.send;
    this.sendBtn.title = T.sendEn;
    this.sendBtn.disabled = this.sending || n === 0 || n > FEEDBACK_TEXT_MAX;
    this.text.readOnly = this.sending;
    for (const b of this.kindButtons.values()) b.disabled = this.sending;
  }

  private async submit(): Promise<void> {
    if (this.sending || !this.done.hidden) return;
    const check = checkFeedbackText(this.text.value);
    if (!check.ok) {
      this.say(feedbackFailText({ requestId: "", ok: false, reason: check.reason }), true);
      return;
    }
    const key = `${this.kind}\u0000${check.text}`;
    if (this.draft?.key !== key) this.draft = { id: newFeedbackRequestId(), key };
    this.sending = true;
    this.say("", false);
    this.refresh();
    let r: FeedbackOutcome;
    try {
      r = await this.send({ requestId: this.draft.id, kind: this.kind, text: check.text });
    } finally {
      this.sending = false;
    }
    if (r.ok) {
      this.form.hidden = true;
      this.done.hidden = false;
      this.sendBtn.hidden = true;
      this.done.querySelector<HTMLElement>(".fb-close")?.focus({ preventScroll: true });
    } else {
      this.say(feedbackFailText(r), true);
    }
    this.refresh();
  }

  private say(text: string, bad: boolean): void {
    this.status.textContent = text;
    this.status.classList.toggle("bad", bad && !!text);
  }

  /** เริ่มร่างใหม่ (หลังส่งสำเร็จ) · focus = ไปที่ช่องพิมพ์ */
  private reset(focus: boolean): void {
    this.text.value = "";
    this.draft = undefined;
    this.form.hidden = false;
    this.done.hidden = true;
    this.sendBtn.hidden = false;
    this.say("", false);
    this.choose("bug", false);
    if (focus) this.text.focus({ preventScroll: true });
  }

  private trapTab(e: KeyboardEvent): void {
    const items = [...this.frame.querySelectorAll<HTMLElement>("button,textarea")].filter((n) => !(n as HTMLButtonElement).disabled && n.offsetParent !== null && n.tabIndex >= 0);
    if (items.length === 0) return;
    const first = items[0]!;
    const last = items[items.length - 1]!;
    const at = document.activeElement;
    if (e.shiftKey && (at === first || !this.frame.contains(at))) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && (at === last || !this.frame.contains(at))) {
      e.preventDefault();
      first.focus();
    }
  }

  /** ขนาดตามพื้นที่จอ: แบบ 660 × 560 ย่อลงเมื่อจอเล็กกว่า (ไม่ขยายเกินแบบ) */
  private fit(): void {
    const w = this.root.clientWidth || globalThis.innerWidth;
    const h = this.root.clientHeight || globalThis.innerHeight;
    const k = Math.min(1, (w - WINDOW.pad) / WINDOW.w, (h - WINDOW.pad) / WINDOW.h);
    this.frame.style.setProperty("--win", String(Math.max(0.3, Math.round(k * 1000) / 1000)));
  }
}

let installed: { win?: FeedbackWindow; off: () => void } | undefined;

/**
 * game-start.ts เรียกครั้งเดียว: ผูกตัวต่อให้การส่ง และรอเหตุการณ์ upclass:feedback-open จากปุ่มในหน้าตั้งค่า
 * (detail = กล่อง HUD ที่หน้าตั้งค่าอยู่ · สร้างหน้าต่างเมื่อเปิดครั้งแรก)
 */
export function installFeedbackWindow(link: GameLink): void {
  bindFeedbackLink(link);
  if (installed) return;
  const onOpen = (e: Event) => {
    const host = (e as CustomEvent<HTMLElement | undefined>).detail ?? document.body;
    const state = installed!;
    if (!state.win || !state.win.inside(host)) {
      state.win?.destroy();
      state.win = new FeedbackWindow(host);
    }
    state.win.open();
  };
  window.addEventListener(FEEDBACK_OPEN_EVENT, onOpen);
  installed = { off: () => window.removeEventListener(FEEDBACK_OPEN_EVENT, onOpen) };
  if (import.meta.env.DEV) (globalThis as Record<string, unknown>).__upclassFeedback = () => installed?.win?.debug();
}

function ensureFeedbackStyle(): void {
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = `
.hwin-feedback{overflow:hidden}
.hwin-feedback .tboard-frame{flex:none;width:${WINDOW.w}px;height:${WINDOW.h}px;padding:7px 40px 0;outline:none;transform:scale(var(--win,1));transform-origin:center}
.hwin-feedback .tboard-head{font-size:26px;gap:10px;color:#fff1c9;text-shadow:0 2px #12291f}
.hwin-feedback .tboard-head .v71-close{right:38px;top:13px}
.hwin-feedback .fb-title-en{font:500 16px Prompt,Tahoma,sans-serif;color:#e9d9ae;text-shadow:none;margin-left:2px}
.hwin-feedback .tboard-body{height:auto;flex:1;min-height:0;margin:12px 0 58px;padding:4px 6px;overflow:hidden;text-align:left;color:#2e3026;font:500 17px/1.4 Prompt,Tahoma,sans-serif}
.hwin-feedback .tboard-note{left:40px;right:40px;bottom:8px;height:46px;align-items:center;font-size:15px;color:#e4eedb}
.fb-form,.fb-done{display:flex;flex-direction:column;gap:6px;height:100%}
.fb-form[hidden],.fb-done[hidden]{display:none}
.fb-intro{margin:0 0 4px;color:#5a4128;font-size:16px;white-space:normal}
.fb-label{color:#183f39;font-weight:600;font-size:18px;margin-top:4px}
.fb-kinds{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}
.fb-kind{flex-direction:column;gap:0;height:58px;padding:4px 8px;line-height:1.15}
.fb-kind .fb-kind-en{font:500 13px Prompt,Tahoma,sans-serif;color:#80603a}
.fb-kind.chosen{color:#fff3cd;background:linear-gradient(#2a6555,#113d36);box-shadow:inset 0 0 0 2px #edc06a,0 2px #654420;border-color:#573316}
.fb-kind.chosen .fb-kind-en{color:#f4dc9d}
.fb-box{position:relative}
.fb-text{display:block;width:100%;height:168px;resize:none;padding:10px 12px 24px;border:2px solid #b79452;border-radius:10px;background:#fffaf0;color:#2e3026;font:500 17px/1.45 Prompt,Tahoma,sans-serif;outline:none;white-space:pre-wrap}
.fb-text:focus{border-color:#2a6555;box-shadow:0 0 0 3px #edc06a80}
.fb-text::placeholder{color:#a08b6a}
.fb-count{position:absolute;right:12px;bottom:6px;font-size:14px;color:#80603a;pointer-events:none}
.fb-count.over{color:#b3261e;font-weight:600}
.fb-privacy{margin:0;font-size:14px;color:#80603a}
.fb-actions{display:flex;align-items:center;justify-content:space-between;gap:16px;margin-top:auto;padding-bottom:8px}
.fb-status{flex:1;min-width:0;margin:0;min-height:24px;font-size:16px;font-weight:600;color:#1f5b4c;white-space:normal}
.fb-status.bad{color:#b3261e}
.fb-done{align-items:center;justify-content:center;text-align:center;gap:8px}
.fb-done-th{font:600 30px Prompt,Tahoma,sans-serif;color:#183f39}
.fb-done-en{font:500 17px Prompt,Tahoma,sans-serif;color:#80603a}
.fb-done-btns{display:flex;gap:16px;margin-top:22px}
.fb-done-btns .set-btn,.hwin-feedback .fb-send{min-width:132px;height:44px;padding:0 20px}
.fb-kind:focus-visible,.fb-done-btns .set-btn:focus-visible,.fb-send:focus-visible{outline:3px solid #ffda80;outline-offset:3px}
`;
  document.head.append(style);
}

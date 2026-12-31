// (G11.103 G11.104 · แชมป์ · เจ้าของสั่ง 31 ธ.ค. 2026) กรอกโค้ดและชวนเพื่อน ในหน้าตั้งค่า
// ช่องกรอกเดียวใช้ได้ทั้งโค้ดของขวัญจากทีมงานและโค้ดของเพื่อน · เซิร์ฟเวอร์ตัดสินทุกอย่าง (auth/redeem.ts) ของส่งเข้าจดหมาย
// ใช้กรอบเดียวกับหน้ายืนยันของการ์ดบัญชี (.set-leave) · คีย์ที่พิมพ์ไม่ถึงเกมเพราะหน้าตั้งค่ากันไว้แล้ว (hud-windows.ts)
import { ITEM_TYPES } from "@upclass/shared/data/items.ts";
import { REDEEM, type CodeState, type RedeemDone } from "@upclass/shared/data/redeem.ts";
import type { MailItem } from "@upclass/shared/mailbox.ts";
import { NOVICE } from "@upclass/shared/data/novice.ts";
import { accountPost, playingSlot } from "../logic/account.ts";

export function giftText(items: readonly MailItem[], coins = 0): string {
  return [...items.map((i) => `${ITEM_TYPES[i.itemTypeId]?.name ?? "ไอเทม"} ×${i.qty}`), ...(coins ? [`${coins.toLocaleString("en-US")} เหรียญ`] : [])].join(" · ");
}

export const CODES_TEXT = {
  open: "กรอกโค้ดและชวนเพื่อน",
  enter: "ใส่โค้ด",
  label: "โค้ดของขวัญ หรือโค้ดของเพื่อน",
  use: "ใช้โค้ด",
  working: "กำลังตรวจสอบ…",
  mine: "โค้ดชวนเพื่อนของคุณ",
  copy: "คัดลอก",
  copied: "คัดลอกแล้ว",
  copyFailed: "กดค้างที่โค้ดเพื่อคัดลอก",
  how: `ให้เพื่อนใส่โค้ดนี้ก่อนเปลี่ยนอาชีพ พอเพื่อนเปลี่ยนอาชีพที่ Lv ${NOVICE.changeLevel} คุณได้`,
  bound: "ส่งทางจดหมาย การ์ดติดตัวละคร ขายหรือแลกไม่ได้",
  counts: { invited: "ชวนแล้ว", reached: "เปลี่ยนอาชีพ", paid: "ได้รางวัล" },
  full: (limit: number) => `ได้รางวัลครบ ${limit} คนแล้ว คนต่อไปนับให้แต่ไม่มีรางวัล`,
  waiting: "โหลดโค้ดของคุณ…",
  gotGift: (title: string, gifts: string) => `${title}: ${gifts} ส่งเข้าจดหมายแล้ว`,
  gotFriend: "ใส่โค้ดเพื่อนแล้ว เมื่อคุณเปลี่ยนอาชีพ เพื่อนที่ชวนจะได้รางวัล",
  close: "ปิด",
} as const;

export const doneText = (done: RedeemDone): string =>
  done.kind === "friend" ? CODES_TEXT.gotFriend : CODES_TEXT.gotGift(done.title ?? "โค้ด", giftText(done.items, done.coins));

function add<K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, parent: HTMLElement, text?: string): HTMLElementTagNameMap[K] {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  parent.appendChild(n);
  return n;
}

export class CodesPanel {
  private readonly root: HTMLElement;
  private readonly input: HTMLInputElement;
  private readonly go: HTMLButtonElement;
  private readonly said: HTMLElement;
  private readonly code: HTMLInputElement;
  private readonly copy: HTMLButtonElement;
  private readonly counts: Record<keyof typeof CODES_TEXT.counts, HTMLElement>;
  private readonly full: HTMLElement;
  private returnTo: HTMLElement | undefined;
  private busy = false;
  private copyTimer: ReturnType<typeof setTimeout> | undefined;

  constructor(over: HTMLElement) {
    this.root = add("div", "set-leave set-codes", over);
    this.root.hidden = true;
    this.root.setAttribute("role", "dialog");
    this.root.setAttribute("aria-modal", "true");
    this.root.setAttribute("aria-label", CODES_TEXT.open);
    const box = add("div", "set-leave-box", this.root);
    add("h3", "", box, CODES_TEXT.open);
    const parts = add("div", "set-codes-parts", box);

    const form = add("form", "set-codes-part set-secure-form", parts);
    form.noValidate = true;
    add("b", "", form, CODES_TEXT.enter);
    add("label", "", form, CODES_TEXT.label).htmlFor = "set-codes-input";
    const line = add("div", "set-codes-line", form);
    this.input = add("input", "", line);
    this.input.id = "set-codes-input";
    this.input.type = "text";
    this.input.maxLength = 40;
    this.input.autocapitalize = "characters";
    this.input.spellcheck = false;
    this.input.setAttribute("autocomplete", "off");
    this.input.setAttribute("enterkeyhint", "done");
    this.go = add("button", "set-btn set-leave-go", line, CODES_TEXT.use);
    this.go.type = "submit";
    this.said = add("p", "set-codes-said", form);
    this.said.setAttribute("role", "status");
    form.addEventListener("submit", (e) => { e.preventDefault(); void this.send(); });

    const mine = add("div", "set-codes-part set-secure-form", parts);
    add("b", "", mine, CODES_TEXT.mine);
    const own = add("div", "set-codes-line", mine);
    this.code = add("input", "set-codes-own", own);
    this.code.readOnly = true;
    this.code.setAttribute("aria-label", CODES_TEXT.mine);
    this.code.addEventListener("focus", () => this.code.select());
    this.copy = add("button", "set-btn", own, CODES_TEXT.copy);
    this.copy.type = "button";
    this.copy.addEventListener("click", () => void this.copyCode());
    add("p", "set-codes-how", mine, `${CODES_TEXT.how} ${giftText(REDEEM.inviterReward)}`);
    add("p", "set-codes-how", mine, CODES_TEXT.bound);
    const row = add("div", "set-codes-counts", mine);
    const count = (key: keyof typeof CODES_TEXT.counts): HTMLElement => {
      const cell = add("div", "", row);
      const n = add("strong", "", cell, "–");
      add("span", "", cell, CODES_TEXT.counts[key]);
      return n;
    };
    this.counts = { invited: count("invited"), reached: count("reached"), paid: count("paid") };
    this.full = add("p", "set-codes-how set-codes-full", mine, CODES_TEXT.full(REDEEM.paidFriends));

    const actions = add("div", "set-leave-row", box);
    const close = add("button", "set-btn", actions, CODES_TEXT.close);
    close.type = "button";
    close.addEventListener("click", () => this.close());
    this.root.addEventListener("click", (e) => { if (e.target === this.root) this.close(); });
  }

  get isOpen(): boolean {
    return !this.root.hidden;
  }

  open(returnTo: HTMLElement): void {
    this.returnTo = returnTo;
    this.root.hidden = false;
    this.input.value = "";
    this.say("");
    this.show(undefined);
    this.input.focus({ preventScroll: true });
    accountPost<CodeState>("code-state").then((s) => this.show(s), (e: unknown) => this.say(e instanceof Error ? e.message : "กรุณาลองใหม่", "bad"));
  }

  close(): void {
    if (!this.isOpen) return;
    clearTimeout(this.copyTimer);
    this.root.hidden = true;
    this.returnTo?.focus({ preventScroll: true });
  }

  private show(state: CodeState | undefined): void {
    this.code.value = state?.code ?? CODES_TEXT.waiting;
    this.copy.disabled = !state;
    this.copy.textContent = CODES_TEXT.copy;
    this.counts.invited.textContent = state ? String(state.invited) : "–";
    this.counts.reached.textContent = state ? String(state.reached) : "–";
    this.counts.paid.textContent = state ? `${state.paid}/${state.limit}` : "–";
    this.full.hidden = !state || state.paid < state.limit;
  }

  private say(text: string, kind: "good" | "bad" = "good"): void {
    this.said.textContent = text;
    this.said.dataset.kind = kind;
  }

  private async send(): Promise<void> {
    if (this.busy) return;
    if (!this.input.value.trim()) {
      this.input.focus({ preventScroll: true });
      return;
    }
    this.busy = true;
    this.go.disabled = true;
    this.go.textContent = CODES_TEXT.working;
    this.say("");
    try {
      const done = await accountPost<RedeemDone>("code-use", { code: this.input.value, slot: playingSlot(location.search) });
      this.input.value = "";
      this.show(done.state);
      this.say(doneText(done));
    } catch (e) {
      this.say(e instanceof Error ? e.message : "กรุณาลองใหม่", "bad");
    } finally {
      this.busy = false;
      this.go.disabled = false;
      this.go.textContent = CODES_TEXT.use;
    }
  }

  /** เบราว์เซอร์ในแอปแชทอาจไม่ให้คัดลอก: เลือกข้อความไว้ให้ แล้วบอกให้กดค้าง */
  private async copyCode(): Promise<void> {
    let ok = false;
    try {
      await navigator.clipboard.writeText(this.code.value);
      ok = true;
    } catch {
      this.code.focus({ preventScroll: true });
      this.code.setSelectionRange(0, this.code.value.length);
      ok = document.execCommand("copy");
    }
    this.copy.textContent = ok ? CODES_TEXT.copied : CODES_TEXT.copy;
    if (!ok) this.say(CODES_TEXT.copyFailed, "bad");
    clearTimeout(this.copyTimer);
    this.copyTimer = setTimeout(() => (this.copy.textContent = CODES_TEXT.copy), 2000);
  }
}

export const CODES_CSS = `
.set-codes .set-leave-box{width:min(820px,94%);box-sizing:border-box}
.set-codes-parts{display:grid;grid-template-columns:1fr 1fr;gap:22px;text-align:left}
.set-codes-part{min-width:0;font:500 17px/1.45 Prompt,Tahoma,sans-serif;color:#5a4025}
.set-codes-part+.set-codes-part{padding-left:22px;border-left:1px solid #d9bd86}
.touch-ui .set-codes-part+.set-codes-part{padding-left:14px}
.set-codes-part>b{display:block;font:600 19px/1.4 Prompt,Tahoma,sans-serif;color:#183f39}
.set-codes .set-codes-part label{margin:4px 0;font-weight:500;color:#5a4025}
.set-codes-line{display:flex;gap:8px;margin-top:4px}
.set-codes .set-codes-line input{flex:1 1 0;min-width:0;text-transform:uppercase}
.set-codes .set-codes-line input.set-codes-own{font-weight:600;letter-spacing:.04em;color:#183f39;background:#fff3cf}
.set-codes-line .set-btn{flex:none;height:46px;padding:0 14px;font-size:17px}
.set-codes-said{margin:10px 0 0;min-height:1.45em;font-weight:600;color:#1c6245;overflow-wrap:anywhere}
.set-codes-said[data-kind="bad"]{color:#a5321d}
.set-codes-how{margin:8px 0 0}
.set-codes-full{font-weight:600;color:#8a4a12}
.set-codes-full[hidden]{display:none}
.set-codes-counts{display:flex;gap:8px;margin-top:12px}
.set-codes-counts>div{flex:1 1 0;min-width:0;padding:6px 4px;text-align:center;border:1px solid #d9bd86;border-radius:9px;background:#fffdf4}
.set-codes-counts strong{display:block;font:600 21px/1.2 Prompt,Tahoma,sans-serif;color:#183f39}
.set-codes-counts span{font-size:14px}
.set-codes .set-leave-row{margin-top:16px}
.set-codes .set-leave-row .set-btn{flex:0 1 220px;margin:0 auto;height:46px}
html:not(.touch-ui) .set-account:has(.set-codes-open:not([hidden])){gap:6px;padding:10px}
html:not(.touch-ui) .set-account:has(.set-codes-open:not([hidden])) .set-btn{height:38px;font-size:17px;gap:7px;padding:0 6px}
html:not(.touch-ui) .set-account .set-codes-open.set-btn:not([hidden]){font-size:16px}
html:not(.touch-ui) .set-account:has(.set-codes-open:not([hidden])) .set-face{width:50px;height:50px}
.touch-ui .set-account .set-btn>span{line-height:1.15}
.touch-ui.tp-portrait .hwin-settings .set-forest.set-account:not(.set-account-empty):has(.set-codes-open:not([hidden])){flex-wrap:wrap}
.touch-ui.tp-portrait .set-account:has(.set-codes-open:not([hidden])) .set-btn{flex:1 1 calc(50% - 9px)}
.tp-portrait .set-codes-parts{grid-template-columns:minmax(0,1fr);gap:14px}
.touch-ui.tp-portrait .set-codes-part+.set-codes-part{padding:12px 0 0;border-left:0;border-top:1px solid #d9bd86}
.tp-landscape .set-codes .set-codes-part{display:block;font-size:15px}
.tp-landscape .set-codes-part>b{font-size:17px}
.tp-landscape .set-codes-how{margin-top:5px}
.tp-landscape .set-codes-counts{margin-top:6px}
.tp-landscape .set-codes-counts>div{padding:3px 4px}
.tp-landscape .set-codes .set-leave-box{padding:10px 16px}
.tp-landscape .set-codes .set-leave-box h3{margin-bottom:4px}
.tp-landscape .set-codes .set-leave-row{margin-top:8px}
.tp-landscape .set-codes .set-codes-line :is(input,.set-btn),.tp-landscape .set-codes .set-leave-row .set-btn{height:42px}
.touch-ui .set-codes-parts{gap:14px}
`;

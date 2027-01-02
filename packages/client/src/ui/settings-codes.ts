// (G11.103 G11.104 · แชมป์ · เจ้าของสั่ง 31 ธ.ค. 2026) กรอกโค้ดและชวนเพื่อน ในหน้าตั้งค่า
// ช่องกรอกรับโค้ดของขวัญจากทีมงาน · โค้ดเพื่อนใส่ได้ตอนสมัครบัญชีเท่านั้น (G11.119 หน้า account.html) · เซิร์ฟเวอร์ตัดสินทุกอย่าง (auth/redeem.ts) ของส่งเข้าจดหมาย
// (G11.110 เจ้าของสั่ง 31 ธ.ค. 2026) ของรางวัลเป็นช่องไอเทมพร้อมไอคอนจริง อ่านจาก REDEEM และ BOOSTS ไม่พิมพ์รายการหรือตัวเลขซ้ำ · บรรทัดตัดที่ท้ายวลีเท่านั้น
// ใช้กรอบเดียวกับหน้ายืนยันของการ์ดบัญชี (.set-leave) · คีย์ที่พิมพ์ไม่ถึงเกมเพราะหน้าตั้งค่ากันไว้แล้ว (hud-windows.ts)
import { BOOST_DURATION, boostOf, type BoostKind } from "@upclass/shared/boosts.ts";
import { ITEM, ITEM_TYPES } from "@upclass/shared/data/items.ts";
import { REDEEM, type CodeState, type RedeemDone } from "@upclass/shared/data/redeem.ts";
import type { MailItem } from "@upclass/shared/mailbox.ts";
import { NOVICE } from "@upclass/shared/data/novice.ts";
import { accountPost, playingSlot } from "../logic/account.ts";
import { itemInfo } from "../logic/bag-v88.ts";
import { TH } from "../logic/text-th.ts";
import { touchMode } from "../logic/touch-mode.ts";
import { hoverItem, itemTip } from "./item-hover.ts";
import { paintQuality } from "./gear-quality.ts";
import { itemIcon } from "./item-icon.ts";

const nameOf = (item: MailItem): string => ITEM_TYPES[item.itemTypeId]?.name ?? "ไอเทม";

/** การ์ดบัฟให้อะไร แบบสั้นพอใต้ช่อง (คำเต็มอยู่ในกล่องรายละเอียด) */
const GIVES: Record<BoostKind, string> = { base: "EXP ตัวละคร", job: "EXP อาชีพ", drop: "โอกาสดรอป", pack: "น้ำหนักที่แบกได้" };

/** บรรทัดใต้ชื่อของ: การ์ดบัฟ = ให้อะไร แล้วตัวคูณกับเวลา (จากข้อมูลจริง) · ของอื่น = หมวด */
export function rewardLines(itemTypeId: string): string[] {
  const boost = boostOf(itemTypeId);
  if (!boost) return [TH.v88.categories[itemInfo(itemTypeId, "").category] ?? ""].filter(Boolean);
  const much = /[×+]\d+(?:\.\d+)?%?/.exec(boost.effect)?.[0];
  return [GIVES[boost.kind], ...(much ? [`${much} · ${BOOST_DURATION}`] : [BOOST_DURATION])];
}

/** "ชวนเพื่อน 1 คน รับการ์ด 3 ใบ" · มีของที่ไม่ใช่การ์ดปน = นับเป็นชิ้น */
export function inviteTitle(items: readonly MailItem[] = REDEEM.inviterReward): string {
  const n = items.reduce((sum, i) => sum + i.qty, 0).toLocaleString("en-US");
  return `ชวนเพื่อน 1 คน ${items.every((i) => boostOf(i.itemTypeId)) ? `รับการ์ด ${n} ใบ` : `รับของ ${n} ชิ้น`}`;
}

/** ข้อความ → วลีที่ห้ามตัดกลาง: แบ่งที่เว้นวรรค ตัวเลขอยู่กับคำที่มันนับ ("รออีก 5 นาที" ไม่แยกบรรทัด) */
export function phrasesOf(text: string): string[] {
  const out: string[] = [];
  for (const word of text.split(" ").filter(Boolean)) {
    const last = out.at(-1);
    if (last !== undefined && (/^[\d×+·]/.test(word) || /(?:^| )[\d,.]+$/.test(last))) out[out.length - 1] = `${last} ${word}`;
    else out.push(word);
  }
  return out;
}

export const CODES_TEXT = {
  open: "กรอกโค้ดและชวนเพื่อน",
  enter: "ใส่โค้ด",
  label: "โค้ดของขวัญจากทีมงาน",
  use: "ใช้โค้ด",
  working: "กำลังตรวจ…",
  /** โค้ดแบบไหนใส่ที่ไหน · โค้ดเพื่อนใส่ตอนสมัครเท่านั้น (G11.119) · รางวัลให้เฉพาะคนชวน (เจ้าของเลือก 31 ธ.ค. 2026) */
  kinds: [
    { name: "โค้ดของขวัญ", gives: ["ของส่งเข้าจดหมายของคุณ"] },
    { name: "โค้ดของเพื่อน", gives: ["ใส่ได้ตอนสมัคร", "บัญชีใหม่เท่านั้น"] },
  ],
  mine: "โค้ดชวนเพื่อนของคุณ",
  copy: "คัดลอก",
  copied: "คัดลอกแล้ว",
  copyFailed: "กดค้างที่โค้ดเพื่อคัดลอก",
  steps: [["ส่งโค้ดให้เพื่อน"], ["เพื่อนใส่โค้ดนี้", "ตอนสมัครบัญชีใหม่"], [`เพื่อนเปลี่ยนอาชีพที่ Lv ${NOVICE.changeLevel}`, "คุณรับของทางจดหมาย"]],
  bound: "การ์ดติดตัว ขายหรือแลกไม่ได้",
  counts: { invited: "ชวนแล้ว", reached: "เปลี่ยนอาชีพ", paid: "ได้รางวัล" },
  full: (limit: number) => `ได้รางวัลครบ ${limit} คนแล้ว คนต่อไปนับให้แต่ไม่มีรางวัล`,
  waiting: "โหลดโค้ดของคุณ…",
  gotGift: "ส่งเข้าจดหมายแล้ว",
  close: "ปิด",
} as const;

/** ข้อความหลังใช้โค้ดสำเร็จ (ทีละวลี) · ของที่ได้โชว์เป็นช่องไอเทมใต้ข้อความ */
export const doneText = (done: RedeemDone): readonly string[] => [done.title, CODES_TEXT.gotGift];

function add<K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, parent: HTMLElement, text?: string): HTMLElementTagNameMap[K] {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  parent.appendChild(n);
  return n;
}

/** วางข้อความทีละวลี: ขึ้นบรรทัดใหม่ได้ระหว่างวลีเท่านั้น */
function put(parent: HTMLElement, parts: readonly string[]): void {
  parent.replaceChildren();
  for (const [i, part] of parts.entries()) {
    if (i) parent.append(" ");
    add("span", "set-ph", parent, part);
  }
}

/** ช่องของรางวัล: ไอคอนจริงในกรอบช่องกระเป๋า จำนวน ชื่อ และบรรทัดสั้นว่าให้อะไร · ชี้หรือแตะ = กล่องรายละเอียดเดียวกับที่อื่นในเกม */
export function giftTiles(parent: HTMLElement, items: readonly MailItem[], coins = 0): void {
  parent.replaceChildren();
  for (const item of coins ? [...items, { itemTypeId: ITEM.coin, qty: coins }] : items) {
    const name = nameOf(item), money = item.itemTypeId === ITEM.coin, qty = `×${item.qty.toLocaleString("en-US")}`;
    const tile = add("button", "set-gift", parent);
    tile.type = "button";
    tile.dataset.item = item.itemTypeId;
    const slot = add("span", "set-gift-slot", tile);
    paintQuality(slot, item);
    slot.removeAttribute("title");
    itemIcon(item.itemTypeId, slot, 48, "", 64);
    add("b", "set-gift-qty", slot, qty);
    put(add("strong", "", tile), phrasesOf(name));
    if (money) continue;
    for (const line of rewardLines(item.itemTypeId)) add("small", "", tile, line);
    const line = { ...item, name };
    hoverItem(tile, () => line);
    tile.addEventListener("click", () => itemTip().show(tile, line));
    tile.addEventListener("blur", () => itemTip().hide(tile));
  }
}

export class CodesPanel {
  private readonly root: HTMLElement;
  private readonly input: HTMLInputElement;
  private readonly go: HTMLButtonElement;
  private readonly said: HTMLElement;
  /** ของที่ได้จากโค้ดที่เพิ่งใช้ · ระหว่างโชว์ ซ่อนคำอธิบายชนิดโค้ด */
  private readonly got: HTMLElement;
  private readonly kinds: HTMLElement;
  private readonly prize: HTMLElement;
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
    this.root.tabIndex = -1;
    const box = add("div", "set-leave-box", this.root);
    add("h3", "", box, CODES_TEXT.open);
    const parts = add("div", "set-codes-parts", box);

    const form = add("form", "set-codes-part set-secure-form", parts);
    form.noValidate = true;
    add("b", "", form, CODES_TEXT.enter);
    const label = add("label", "", form);
    label.htmlFor = "set-codes-input";
    put(label, phrasesOf(CODES_TEXT.label));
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
    this.got = add("div", "set-gifts set-codes-got", form);
    this.kinds = add("dl", "set-codes-kinds", form);
    for (const kind of CODES_TEXT.kinds) {
      add("dt", "", this.kinds, kind.name);
      put(add("dd", "", this.kinds), kind.gives);
    }
    form.addEventListener("submit", (e) => { e.preventDefault(); void this.send(); });

    const mine = add("div", "set-codes-part set-secure-form set-codes-invite", parts);
    const offer = add("section", "set-codes-offer", mine);
    put(add("b", "set-codes-title", offer), phrasesOf(inviteTitle()));
    this.prize = add("div", "set-gifts", offer);
    const steps = add("ol", "set-codes-steps", mine);
    for (const step of CODES_TEXT.steps) put(add("span", "", add("li", "", steps)), step);
    const share = add("div", "set-codes-share", mine);
    add("b", "", share, CODES_TEXT.mine);
    const own = add("div", "set-codes-line", share);
    this.code = add("input", "set-codes-own", own);
    this.code.readOnly = true;
    this.code.setAttribute("aria-label", CODES_TEXT.mine);
    this.code.addEventListener("focus", () => this.code.select());
    this.copy = add("button", "set-btn set-codes-copy", own, CODES_TEXT.copy);
    this.copy.type = "button";
    this.copy.addEventListener("click", () => void this.copyCode());
    const row = add("div", "set-codes-counts", mine);
    const count = (key: keyof typeof CODES_TEXT.counts): HTMLElement => {
      const cell = add("div", "", row);
      const n = add("strong", "", cell, "–");
      add("span", "", cell, CODES_TEXT.counts[key]);
      return n;
    };
    this.counts = { invited: count("invited"), reached: count("reached"), paid: count("paid") };
    this.full = add("p", "set-codes-full", mine);
    put(this.full, phrasesOf(CODES_TEXT.full(REDEEM.paidFriends)));
    add("small", "set-codes-note", offer, CODES_TEXT.bound);

    const actions = add("div", "set-leave-row", box);
    const close = add("button", "set-btn", actions, CODES_TEXT.close);
    close.type = "button";
    close.addEventListener("click", () => this.close());
    this.root.addEventListener("click", (e) => { if (e.target === this.root) this.close(); });
    // แตะที่อื่นหรือเลื่อนหน้า = ปิดกล่องรายละเอียด (Safari ไม่ย้ายโฟกัสเมื่อแตะปุ่ม จึงรอ blur ไม่ได้)
    this.root.addEventListener("pointerdown", (e) => { if (!(e.target as Element).closest(".set-gift")) itemTip().hide(); }, true);
    box.addEventListener("scroll", () => itemTip().hide(), { passive: true });
    // แป้นพิมพ์มือถือขึ้น: กล่องหดเหลือส่วนที่เห็น (--kb) แล้วเลื่อนช่องใส่โค้ดกลับมาให้เห็น
    window.visualViewport?.addEventListener("resize", () => requestAnimationFrame(() => { if (this.isOpen && document.activeElement === this.input) this.input.scrollIntoView({ block: "nearest" }); }));
  }

  get isOpen(): boolean {
    return !this.root.hidden;
  }

  open(returnTo: HTMLElement): void {
    this.returnTo = returnTo;
    this.root.hidden = false;
    this.input.value = "";
    this.say([]);
    this.show(undefined);
    // วาดตอนเปิดครั้งแรก: ภาพของไม่โหลดแย่งจอแรกของเกม
    if (!this.prize.childElementCount) giftTiles(this.prize, REDEEM.inviterReward);
    // จอสัมผัส: ไม่เรียกแป้นพิมพ์ขึ้นมาบังหน้าจนกว่าจะแตะช่อง
    (touchMode() ? this.root : this.input).focus({ preventScroll: true });
    accountPost<CodeState>("code-state").then((s) => this.show(s), (e: unknown) => this.fail(e));
  }

  close(): void {
    if (!this.isOpen) return;
    clearTimeout(this.copyTimer);
    itemTip().hide();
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

  private say(parts: readonly string[], kind: "good" | "bad" = "good", done?: RedeemDone): void {
    put(this.said, parts);
    this.said.dataset.kind = kind;
    itemTip().hide();
    giftTiles(this.got, done?.items ?? [], done?.coins);
    this.got.hidden = this.kinds.hidden = false;
    if (this.got.childElementCount) this.kinds.hidden = true;
    else this.got.hidden = true;
  }

  private fail(e: unknown): void {
    this.say(phrasesOf(e instanceof Error ? e.message : "กรุณาลองใหม่"), "bad");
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
    this.say([]);
    try {
      const done = await accountPost<RedeemDone>("code-use", { code: this.input.value, slot: playingSlot(location.search) });
      this.input.value = "";
      this.show(done.state);
      this.say(doneText(done), "good", done);
    } catch (e) {
      this.fail(e);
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
    if (!ok) this.say([CODES_TEXT.copyFailed], "bad");
    clearTimeout(this.copyTimer);
    this.copyTimer = setTimeout(() => (this.copy.textContent = CODES_TEXT.copy), 2000);
  }
}

export const CODES_CSS = `
.set-codes{outline:none}
.set-codes .set-leave-box{width:min(920px,94%);max-height:100%;box-sizing:border-box;padding:16px 28px 20px;overflow-y:auto;scrollbar-width:thin;scrollbar-color:#b98750 #f6e6bf}
.set-codes .set-leave-box h3{margin:0 0 10px}
.set-ph{display:inline-block;max-width:100%}
.set-codes-parts{display:grid;grid-template-columns:minmax(0,5fr) minmax(0,8fr);gap:24px;text-align:left}
.set-codes-part{min-width:0;font:500 16px/1.4 Prompt,Tahoma,sans-serif;color:#5a4025}
.set-codes-part+.set-codes-part{padding-left:24px;border-left:1px solid #d9bd86}
.set-codes-part>b,.set-codes-share>b{display:block;font:600 18px/1.4 Prompt,Tahoma,sans-serif;color:#183f39}
.set-codes .set-codes-part label{margin:2px 0 4px;font-weight:500;font-size:16px;color:#5a4025}
.set-codes-line{display:flex;gap:8px;margin-top:4px}
.set-codes .set-codes-line input{flex:1 1 0;min-width:0;text-transform:uppercase}
.set-codes .set-codes-line input.set-codes-own{font-weight:600;font-size:20px;letter-spacing:.06em;color:#183f39;background:#fff3cf}
.set-codes-line .set-btn{flex:none;height:46px;padding:0 14px;font-size:17px;white-space:nowrap}
.set-codes-line .set-codes-copy{min-width:112px}
.set-codes-said{margin:10px 0 0;font-weight:600;color:#1c6245;overflow-wrap:anywhere}
.set-codes-said:empty{display:none}
.set-codes-said[data-kind="bad"]{color:#a5321d}
.set-codes-kinds{margin:14px 0 0;display:grid;gap:2px;font-size:15px}
.set-codes-kinds[hidden]{display:none}
.set-codes-kinds dt{font-weight:600;color:#183f39}
.set-codes-kinds dd{margin:0 0 8px}
.set-codes-offer{border:2px solid #b98750;border-radius:12px;background:#fff3cf;overflow:hidden;text-align:center}
.set-codes-title{display:block;padding:6px 10px;font:600 21px/1.35 Prompt,Tahoma,sans-serif;color:#fff1c6;background:linear-gradient(#2f7a62,#154a3c)}
.set-codes-note{display:block;padding:0 8px 7px;font:500 14px/1.35 Prompt,Tahoma,sans-serif;color:#7a5c36}
.set-gifts{display:flex;flex-wrap:wrap;justify-content:center;gap:6px;padding:8px}
.set-gifts[hidden]{display:none}
.set-codes-got{margin-top:8px;border:1px solid #d9bd86;border-radius:10px;background:#fff3cf}
.set-gift{flex:1 1 84px;min-width:0;max-width:150px;padding:4px 2px;display:flex;flex-direction:column;align-items:center;border:0;border-radius:10px;background:none;color:#5a4025;font:500 14px/1.35 Prompt,Tahoma,sans-serif;text-align:center;cursor:pointer;-webkit-touch-callout:none;user-select:none;-webkit-user-select:none}
.set-gift:hover{background:#ffe9ad}
.set-gift:focus-visible{outline:3px solid #2f7a62;outline-offset:-2px}
.set-gift strong{margin-top:5px;font:600 15px/1.35 Prompt,Tahoma,sans-serif;color:#183f39}
.set-gift small{font-size:14px;white-space:nowrap}
.set-gift-slot{position:relative;display:grid;place-items:center;width:62px;height:62px;box-sizing:border-box;border:2px solid #b98750;border-radius:9px;background:#fffae8 linear-gradient(#fffdf0,#f8e6bb);box-shadow:inset 0 0 0 3px #fffbee,0 2px #87592840}
.set-gift-slot[data-grade]>.set-gift-qty{z-index:2;color:#fff;text-shadow:0 0 3px #08101c,0 0 3px #08101c}
.set-gift-qty{position:absolute;right:5px;bottom:2px;font:600 15px/1.2 Prompt,Tahoma,sans-serif;color:#3b2a17;text-shadow:0 0 3px #fffdf0,0 0 3px #fffdf0,0 0 2px #fffdf0}
.set-codes-steps{margin:10px 0 8px;padding:0;list-style:none;counter-reset:step;display:grid;gap:4px}
.set-codes-steps li{display:grid;grid-template-columns:24px minmax(0,1fr);gap:9px;align-items:start}
.set-codes-steps li::before{counter-increment:step;content:counter(step);width:24px;height:24px;border-radius:50%;text-align:center;font:600 14px/24px Prompt,Tahoma,sans-serif;color:#fff1c6;background:#1a5746}
.set-codes-steps li>span{padding-top:1px}
.set-codes-full{margin:8px 0 0;font-weight:600;color:#8a4a12}
.set-codes-full[hidden]{display:none}
.set-codes-counts{display:flex;gap:8px;margin-top:10px}
.set-codes-counts>div{flex:1 1 0;min-width:0;padding:4px;text-align:center;border:1px solid #d9bd86;border-radius:9px;background:#fffdf4}
.set-codes-counts strong{display:block;font:600 20px/1.25 Prompt,Tahoma,sans-serif;color:#183f39}
.set-codes-counts span{display:block;font-size:14px;white-space:nowrap}
.set-codes .set-leave-row{margin-top:14px}
.set-codes .set-leave-row .set-btn{flex:0 1 220px;margin:0 auto;height:46px}
html:not(.touch-ui) .set-account:has(.set-codes-open:not([hidden])){gap:6px;padding:10px}
html:not(.touch-ui) .set-account:has(.set-codes-open:not([hidden])) .set-btn{height:38px;font-size:17px;gap:7px;padding:0 6px}
html:not(.touch-ui) .set-account .set-codes-open.set-btn:not([hidden]){font-size:16px}
html:not(.touch-ui) .set-account:has(.set-codes-open:not([hidden])) .set-face{width:50px;height:50px}
.touch-ui .set-account .set-btn>span{line-height:1.15}
.touch-ui.tp-portrait .hwin-settings .set-forest.set-account:not(.set-account-empty){flex-wrap:wrap}
.touch-ui.tp-portrait .set-account .set-btn{flex:1 1 calc(50% - 9px)}
.touch-ui .set-codes{bottom:var(--kb,0px);grid-template-rows:minmax(0,1fr)}
.touch-ui .set-codes .set-leave-box{padding:12px 16px}
.touch-ui .set-codes .set-leave-box h3{margin:0 0 6px}
.touch-ui .set-codes-parts{gap:14px}
.touch-ui .set-codes-part{font-size:14px}
.touch-ui .set-codes .set-codes-part label{font-size:14px}
.touch-ui .set-codes-part>b,.touch-ui .set-codes-share>b{font-size:16px}
.touch-ui .set-codes-title{font-size:19px;padding:5px 8px}
.touch-ui .set-codes-note{font-size:12px;padding-bottom:5px}
.touch-ui .set-gifts{gap:2px;padding:6px 4px 4px}
.touch-ui .set-gift{padding:2px 0}
.touch-ui .set-gift strong{font-size:13px;margin-top:3px}
.touch-ui .set-gift small{font-size:12px}
.touch-ui .set-codes-counts span{font-size:12px}
.touch-ui .set-codes-kinds{margin-top:8px;font-size:13px}
.touch-ui .set-codes-kinds dd{margin-bottom:4px}
.touch-ui .set-codes-line .set-codes-copy{min-width:100px}
.touch-ui .set-codes .set-leave-row{margin-top:10px}
.touch-ui .set-codes .set-leave-row .set-btn{height:44px}
.tp-portrait .set-codes-parts{grid-template-columns:minmax(0,1fr);gap:12px}
.touch-ui.tp-portrait .set-codes-part+.set-codes-part{padding:12px 0 0;border-left:0;border-top:1px solid #d9bd86}
.touch-ui.tp-portrait .set-codes-kinds{grid-template-columns:auto minmax(0,1fr);gap:0 10px}
.touch-ui.tp-portrait .set-codes-kinds dd{margin:0}
.tp-landscape .set-codes .set-codes-part{display:block}
.tp-landscape .set-codes-parts{grid-template-columns:minmax(0,4fr) minmax(0,10fr)}
.touch-ui.tp-landscape .set-codes-part+.set-codes-part{padding-left:14px}
.tp-landscape .set-codes .set-codes-invite{display:grid;grid-template-columns:minmax(0,8fr) minmax(0,7fr);gap:0 12px;align-content:start}
.tp-landscape .set-codes-invite>*{grid-column:2}
.tp-landscape .set-codes-invite>.set-codes-offer{grid-column:1;grid-row:1/5;align-self:start}
.tp-landscape .set-codes-invite>.set-codes-share{grid-row:1}
.tp-landscape .set-codes-invite>.set-codes-counts{margin-top:4px}
.touch-ui.tp-landscape .set-codes .set-leave-box{padding:6px 16px 8px}
.touch-ui.tp-landscape .set-codes .set-leave-row{margin-top:6px}
.touch-ui.tp-landscape .set-codes-full{margin-top:4px;line-height:1.3}
.touch-ui.tp-landscape .set-codes-title{font-size:17px}
.touch-ui.tp-landscape .set-codes-line{gap:6px}
.touch-ui.tp-landscape .set-codes .set-codes-line input{padding:0 8px}
.touch-ui.tp-landscape .set-codes .set-codes-line input.set-codes-own{font-size:18px;letter-spacing:.02em}
.touch-ui.tp-landscape .set-codes-line .set-btn{padding:0 8px;font-size:15px}
.touch-ui.tp-landscape .set-codes-line .set-codes-copy{min-width:92px}
.touch-ui.tp-landscape .set-gift{flex-basis:70px}
`;

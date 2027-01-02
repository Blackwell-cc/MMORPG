// (G15.57 แชมป์ 29 ธ.ค. 2026 · เจ้าของลองบนมือถือแล้วหาปุ่มซื้อไม่เจอ) แถบล่างของทุกร้านบนจอสัมผัส เห็นตลอด ไม่ถูกตัด
// ของที่เลือก · − ช่องจำนวน + +10 · ยอดเงิน (แตะ = กางรายละเอียดเหนือแถบ) · ปุ่มเดียวที่ยืนยัน
// ชิ้นในแถบสร้างครั้งเดียวแล้วแก้ค่า: ข้อมูลร้านเปลี่ยนระหว่างนิ้วแตะอยู่ ปุ่มไม่หาย · หน้าตาอยู่ใน ui/mobile.css (.tf-bar)
import { ITEM } from "@upclass/shared/data/items.ts";
import type { Quality } from "@upclass/shared/data/meadow-quality.ts";
import { plusTen } from "../logic/shop-bar.ts";
import { TH } from "../logic/text-th.ts";
import { paintQuality } from "./gear-quality.ts";
import { itemIcon } from "./item-icon.ts";
import { qtyInput, type QtyInputOptions } from "./qty-input.ts";
import { el } from "./town-panels.ts";

export interface BarState {
  /** ของที่เลือก (ไม่มี = ยังไม่ได้เลือก แสดงคำบอกแทน) */
  itemTypeId?: string | undefined;
  /** (G7.202) ระดับของชิ้นที่เลือก (ขาย ซื้อคืน) ใช้วาดกรอบ */
  quality?: Quality | undefined;
  name: string;
  sub?: string;
  qty: number;
  /** 0 = ปรับจำนวนไม่ได้ */
  max: number;
  total: string;
  /** ยอดเป็นคำ (ฟรี) ไม่ต้องมีรูปเหรียญ */
  free?: boolean;
  /** บรรทัดเล็กใต้ยอด */
  note: string;
  warn?: boolean;
  /** มีรายละเอียดให้กางเหนือแถบ */
  sheet: boolean;
  extraOff?: boolean;
}

export interface BarParts {
  className?: string;
  key: string;
  go: HTMLButtonElement;
  set(n: number): void;
}

export class TouchShopBar {
  readonly node: HTMLElement;
  readonly sheet: HTMLElement;
  readonly extra: HTMLButtonElement;
  private readonly scrim: HTMLElement;
  private readonly icon: HTMLElement;
  private readonly name: HTMLElement;
  private readonly sub: HTMLElement;
  private readonly total: HTMLButtonElement;
  private readonly sum: HTMLElement;
  private readonly coin: HTMLElement;
  private readonly note: HTMLElement;
  private readonly less: HTMLButtonElement;
  private readonly more: HTMLButtonElement;
  private readonly ten: HTMLButtonElement;
  private readonly field: HTMLInputElement;
  private readonly qty: QtyInputOptions;
  private item: string | undefined;
  private now = 1;

  constructor(host: HTMLElement, private readonly parts: BarParts) {
    this.node = el("div", `tf-cart ${parts.className ?? ""}`, host);
    this.scrim = el("div", "tf-scrim", this.node);
    this.scrim.addEventListener("click", () => this.close());
    this.sheet = el("div", "tf-sheet", this.node);
    const bar = el("div", "tf-bar", this.node);
    const pick = el("div", "tf-pick", bar);
    this.icon = el("span", "tf-pick-ico", pick);
    const words = el("span", "tf-pick-text", pick);
    this.name = el("b", "", words);
    this.sub = el("small", "", words);
    const button = (cls: string, text: string, parent: HTMLElement, label: string, click: () => void) => {
      const b = el("button", cls, parent);
      b.type = "button";
      b.textContent = text;
      if (label) b.setAttribute("aria-label", label);
      b.addEventListener("click", click);
      return b;
    };
    this.total = button("tf-total", "", bar, "", () => this.toggle());
    const line = el("span", "tf-total-sum", this.total);
    this.coin = itemIcon(ITEM.coin, line, 20);
    this.sum = el("b", "", line);
    this.note = el("small", "", this.total);
    const step = el("div", "tf-step", bar);
    this.less = button("", "−", step, TH.d2.less, () => this.set(this.now - 1));
    this.qty = { key: parts.key, className: "tf-qty", value: 1, max: 1, label: TH.d2.qty, set: (n) => parts.set(n) };
    this.field = qtyInput(step, this.qty);
    // แป้นพิมพ์ iPhone เลื่อนหน้าแล้วค้าง: ออกจากช่อง = หน้ากลับที่เดิม
    this.field.addEventListener("blur", () => window.scrollTo(0, 0));
    this.more = button("", "+", step, TH.d2.more, () => this.set(this.now + 1));
    this.ten = button("tf-ten", "+10", step, `${TH.d2.more} 10`, () => this.set(plusTen(this.now, this.qty.max)));
    this.extra = button("tf-extra", "", bar, "", () => undefined);
    bar.append(parts.go);
    parts.go.classList.add("tf-go");
    parts.go.addEventListener("click", () => this.field.blur());
    this.open(false);
  }

  private set(n: number): void {
    this.field.blur();
    this.parts.set(n);
  }

  get opened(): boolean {
    return !this.sheet.hidden;
  }

  private open(on: boolean): void {
    this.sheet.hidden = this.scrim.hidden = !on;
    this.total.setAttribute("aria-expanded", String(on));
  }

  private toggle(): void {
    this.open(!this.opened);
  }

  /** คำบนปุ่มยืนยัน และกดได้ไหม */
  go(label: string, disabled: boolean): void {
    this.parts.go.textContent = label;
    this.parts.go.disabled = disabled;
  }

  /** ปิดแผ่นรายละเอียด · true = เปิดอยู่แล้วเพิ่งปิด */
  close(): boolean {
    const was = this.opened;
    this.open(false);
    return was;
  }

  show(s: BarState): void {
    const has = s.itemTypeId !== undefined;
    const piece = s.itemTypeId && `${s.itemTypeId}|${s.quality?.instanceId ?? ""}`;
    if (this.item !== piece) {
      this.item = piece;
      this.icon.replaceChildren();
      paintQuality(this.icon, s);
      this.icon.removeAttribute("title");
      if (s.itemTypeId) itemIcon(s.itemTypeId, this.icon, 40, "", 48);
    }
    this.icon.hidden = !has;
    this.name.textContent = s.name;
    this.name.parentElement!.classList.toggle("hint", !has);
    this.sub.textContent = s.sub ?? "";
    this.sub.hidden = !s.sub;
    this.sum.textContent = s.total;
    this.coin.hidden = s.free === true;
    this.note.textContent = s.sheet ? `${s.note} ▴` : s.note;
    this.total.classList.toggle("warn", s.warn === true);
    this.total.disabled = !s.sheet;
    if (!s.sheet) this.close();
    this.now = s.qty;
    this.qty.max = Math.max(1, s.max);
    const off = s.max < 1;
    this.field.disabled = off;
    // กำลังพิมพ์อยู่: ไม่ทับเลขที่พิมพ์ค้าง
    if (document.activeElement !== this.field) this.field.value = String(s.qty);
    this.less.disabled = off || s.qty <= 1;
    this.more.disabled = this.ten.disabled = off || s.qty >= s.max;
    this.extra.disabled = s.extraOff === true;
  }
}

// (G7.162 แชมป์ ทีม G 31 ธ.ค. 2026 เจ้าของสั่ง) กล่องใส่จำนวนตอนฝาก ถอน และแลกของ
// กรอบ ภาพของ และช่องจำนวนชุดเดียวกับกล่องทิ้งของ (QtyBox ใน discard-box.ts) ไม่มีภาพใหม่
// Enter = ยืนยัน · Esc = ปิดกล่องนี้อย่างเดียว · กล่องเปิดอยู่ปุ่มลัดของเกมไม่ทำงาน · เกินที่ย้ายได้ = บีบลงและบอกเหตุผล
import { formatCount } from "../art/hud/hud-math.ts";
import { typedQty, type MoveLimit } from "../logic/storage.ts";
import { TH } from "../logic/text-th.ts";
import { touchMode } from "../logic/touch-mode.ts";
import { QtyBox, type QtyLine } from "./discard-box.ts";

const STYLE_ID = "upclass-move-box-style";
const CSS = `
.mvbox.v88-discard{z-index:60}
.mvbox .v88-discard-card{width:min(390px,calc(100vw - 16px))}
.mvbox .v88-discard-qty{gap:4px}
.mvbox .v88-discard-qty input{flex:0 1 84px;min-width:48px}
@media(max-width:350px){.mvbox .v88-discard-qty{flex-wrap:wrap}}
.mvbox .v88-discard-warn.info{color:inherit}
.mvbox .v88-discard-acts .go{color:#15584b}
`;

/** คลิกที่สองของดับเบิลคลิกบนช่องของตกบนพื้นหลังกล่อง: ไม่ปิดกล่องที่เพิ่งเปิด */
const DISMISS_AFTER_MS = 600;

export interface BoxLimit {
  max: number;
  /** ติดที่อะไร · trade = แลกได้ต่อช่องไม่เกินเท่านี้ */
  why: MoveLimit["why"] | "trade";
}

export interface MoveAsk {
  kind: "deposit" | "withdraw" | "trade";
  line: QtyLine;
  limit: BoxLimit;
  /** ตัวเลขตอนเปิด (ไม่บอก = มากสุด) */
  start?: number;
  go(qty: number): void;
}

export class MoveBox extends QtyBox<QtyLine> {
  private ask: MoveAsk | undefined;
  private shownAt = 0;

  constructor(host: HTMLElement, private readonly onClosed?: () => void) {
    const W = TH.storage.amount;
    super(host, { label: W.ask, qty: W.qty, cancel: W.cancel, go: W.go, half: W.halfOf });
    if (!document.getElementById(STYLE_ID)) {
      const s = document.createElement("style");
      s.id = STYLE_ID;
      s.textContent = CSS;
      document.head.append(s);
    }
    this.root.classList.add("mvbox");
    this.root.tabIndex = -1;
    this.warn.setAttribute("aria-live", "polite");
    this.input.addEventListener("input", () => {
      const { text, over } = typedQty(this.input.value, this.max);
      if (text !== this.input.value) this.input.value = text;
      this.say(over);
    });
    // กดปุ่มปรับจำนวนแล้วกด Enter ยืนยันต่อได้เลย (จอสัมผัสไม่เรียกแป้นพิมพ์)
    this.picker.addEventListener("click", (e) => { if (!touchMode() && e.target !== this.input) this.input.focus({ preventScroll: true }); });
  }

  open(ask: MoveAsk): void {
    this.ask = ask;
    this.shownAt = performance.now();
    this.title.textContent = TH.storage.amount[ask.kind];
    this.show(ask.line, Math.min(ask.start ?? ask.limit.max, ask.limit.max));
    this.say(ask.limit.why !== "have");
    document.addEventListener("keydown", this.onKey, true);
    if (touchMode()) this.root.focus({ preventScroll: true });
    else {
      this.input.focus({ preventScroll: true });
      this.input.select();
    }
  }

  /** ของหรือที่ว่างเปลี่ยนขณะกล่องเปิด: ของหาย ล็อก หรือไม่มีที่แล้ว = ปิด */
  refresh(line: QtyLine | undefined, limit: BoxLimit | undefined): void {
    if (!this.ask) return;
    if (!line || !limit || limit.max < 1 || line.itemTypeId !== this.ask.line.itemTypeId) return this.close();
    const changed = limit.max !== this.ask.limit.max;
    this.ask = { ...this.ask, line, limit };
    this.line = line;
    if (Number(this.input.value) > limit.max) this.setQty(Number(this.input.value));
    else if (changed) this.say(false);
  }

  override close(): void {
    document.removeEventListener("keydown", this.onKey, true);
    if (!this.isOpen) return;
    super.close();
    this.ask = undefined;
    if (this.root.contains(document.activeElement)) (document.activeElement as HTMLElement).blur();
    this.onClosed?.();
  }

  remove(): void {
    this.close();
    this.root.remove();
  }

  protected override get max(): number {
    return this.ask?.limit.max ?? 1;
  }

  protected override canDismiss(): boolean {
    return performance.now() - this.shownAt > DISMISS_AFTER_MS;
  }

  protected override setQty(qty: number): void {
    super.setQty(qty);
    this.say(qty > this.max);
  }

  /** บรรทัดใต้ช่องจำนวน: มีกี่ชิ้น หรือเหตุที่ใส่ได้แค่นี้ */
  private say(warn: boolean): void {
    if (!this.ask) return;
    const { max, why } = this.ask.limit, W = TH.storage.amount, n = formatCount(max);
    this.warn.textContent = why === "have" && !warn ? W.have(n) : W.limit[why](n);
    this.warn.classList.toggle("info", !warn);
  }

  protected press(): void {
    const { ask, qty } = this;
    if (!ask) return;
    this.close();
    ask.go(qty);
  }

  private readonly onKey = (e: KeyboardEvent) => {
    if (!this.root.isConnected) return this.close();
    e.stopPropagation();
    if (e.key === "Escape") {
      e.preventDefault();
      this.close();
    } else if (e.key === "Enter" && (e.target as HTMLElement | null)?.tagName !== "BUTTON") {
      e.preventDefault();
      if (!e.repeat) this.press();
    }
  };
}

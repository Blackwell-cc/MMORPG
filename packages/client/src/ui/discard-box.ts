// (G7.161 แชมป์ 31 ธ.ค. 2026 เจ้าของสั่ง) กล่องยืนยันทิ้งของ: ภาพ ชื่อ จำนวน "ทิ้งแล้วเอาคืนไม่ได้"
// อุปกรณ์ระดับหายากขึ้นไปหรือที่ตีบวกแล้วถามอีกครั้ง (เซิร์ฟเวอร์บังคับด้วย) · ใช้ชิ้นภาพ D2 เดิม ไม่มีภาพใหม่
import { discardDefaultQty, discardNeedsSure } from "@upclass/shared/bag-layout.ts";
import { D2_COLORS as C, D2_TYPE as T, d2BoardImageScaled } from "../art/ui/v86-art.ts";
import { clampQty } from "../logic/bag-cells.ts";
import { TH } from "../logic/text-th.ts";
import type { BagLine } from "../view/renderer.ts";
import { paintQuality } from "./gear-quality.ts";
import { itemIcon } from "./item-icon.ts";
import { boxOf, keepInside, skin, tabButton } from "./shop-d2.ts";
import { el } from "./town-panels.ts";

const STYLE_ID = "upclass-discard-style";
const font = `${T.font},Tahoma,sans-serif`;
const CSS = `
.v88-discard{position:fixed;inset:0;z-index:30;display:grid;place-items:center;background:#0b1a1499;pointer-events:auto}
.v88-discard[hidden]{display:none}
.v88-discard-card{position:relative;isolation:isolate;box-sizing:border-box;width:min(350px,calc(100vw - 16px));max-height:calc(100vh - 12px);overflow-y:auto;padding:30px 30px 44px;text-align:center;font:${T.regular} 16px/1.4 ${font};color:${C.ink}}
.v88-discard-card::before{content:"";position:absolute;inset:0;z-index:-1;pointer-events:none;border:1px solid transparent;border-image:var(--v88-board)}
.v88-discard h2{margin:0 0 10px;font:${T.emphasis} 20px/28px ${font};color:${C.text}}
.v88-discard-item{display:flex;align-items:center;gap:12px;margin:22px 0 12px;text-align:left}
.v88-discard-ico{position:relative;width:60px;height:60px;flex:none;display:grid;place-items:center}
.v88-discard-item b{font:${T.emphasis} 18px/24px ${font};overflow-wrap:anywhere}
.v88-discard-qty{display:flex;align-items:center;justify-content:center;gap:6px;margin:0 0 10px}
.v88-discard-qty[hidden]{display:none}
.v88-discard-qty .d2-btn{position:relative;width:44px;height:44px;flex:none;font-size:20px;touch-action:manipulation}
.v88-discard-qty .all{width:74px;font-size:15px}
.v88-discard-qty input{box-sizing:border-box;width:84px;height:44px;border:1px solid ${C.thin};border-radius:6px;background:${C.card};color:${C.ink};font:${T.emphasis} 18px ${font};text-align:center;user-select:text;-webkit-user-select:text}
.v88-discard-warn{margin:0 0 12px;font-weight:${T.emphasis};color:#9b2f1c}
.v88-discard-acts{display:flex;gap:10px}
.v88-discard-acts .d2-btn{position:relative;flex:1 1 0;width:auto;height:46px;font-size:17px;touch-action:manipulation}
.v88-discard-acts .go{color:#9b2f1c}
`;

export class DiscardBox {
  private readonly root: HTMLDivElement;
  private readonly title: HTMLElement;
  private readonly ico: HTMLElement;
  private readonly name: HTMLElement;
  private readonly picker: HTMLElement;
  private readonly input: HTMLInputElement;
  private readonly warn: HTMLElement;
  private readonly cancelBtn: HTMLButtonElement;
  private readonly goBtn: HTMLButtonElement;
  private line: BagLine | undefined;
  /** ขั้นที่สองของของมีค่า */
  private asking = false;

  constructor(host: HTMLElement, private readonly send: (stackId: string, qty: number, sure: boolean) => boolean) {
    if (!document.getElementById(STYLE_ID)) {
      const s = document.createElement("style");
      s.id = STYLE_ID;
      s.textContent = CSS;
      document.head.append(s);
    }
    this.root = el("div", "v88-discard", host);
    this.root.hidden = true;
    this.root.setAttribute("role", "alertdialog");
    this.root.setAttribute("aria-label", TH.discard.title);
    keepInside(this.root);
    this.root.addEventListener("click", (e) => { if (e.target === this.root) this.close(); });
    const card = el("div", "v88-discard-card", this.root);
    card.style.setProperty("--v88-board", d2BoardImageScaled(0.84));
    this.title = el("h2", "", card);
    const item = el("div", "v88-discard-item", card);
    this.ico = el("div", "v88-discard-ico", item);
    skin(this.ico, "slot-item");
    this.name = el("b", "", item);
    this.picker = el("div", "v88-discard-qty", card);
    const step = (label: string, aria: string, to: () => number, className = "") => {
      const b = tabButton(this.picker, className, label);
      b.setAttribute("aria-label", aria);
      b.addEventListener("click", () => this.setQty(to()));
    };
    step("−", TH.discard.less, () => this.qty - 1);
    this.input = el("input", "", this.picker);
    this.input.type = "text";
    this.input.inputMode = "numeric";
    this.input.setAttribute("aria-label", TH.discard.qty);
    this.input.addEventListener("change", () => this.setQty(this.qty));
    this.input.addEventListener("keydown", (e) => { if (e.key === "Enter") this.setQty(this.qty); });
    step("+", TH.discard.more, () => this.qty + 1);
    step(TH.discard.all, TH.discard.all, () => this.line?.qty ?? 1, "all");
    this.warn = el("p", "v88-discard-warn", card);
    const acts = el("div", "v88-discard-acts", card);
    this.cancelBtn = tabButton(acts, "", TH.discard.cancel);
    this.cancelBtn.addEventListener("click", () => this.close());
    this.goBtn = tabButton(acts, "go", TH.discard.go);
    this.goBtn.addEventListener("click", () => this.press());
  }

  get isOpen(): boolean {
    return !this.root.hidden;
  }

  open(line: BagLine): void {
    this.line = line;
    this.asking = false;
    this.ico.replaceChildren();
    paintQuality(this.ico, line);
    itemIcon(line.itemTypeId, this.ico, 46, "", 64);
    this.name.textContent = line.name;
    this.input.value = String(discardDefaultQty({ itemTypeId: line.itemTypeId ?? "", qty: line.qty }));
    this.root.hidden = false;
    this.render();
    this.cancelBtn.focus({ preventScroll: true });
  }

  close(): void {
    this.root.hidden = true;
    this.line = undefined;
  }

  /** กระเป๋าเปลี่ยนขณะกล่องเปิด: ของหายหรือล็อกแล้ว = ปิด · จำนวนลดลง = ไม่เกินที่มี */
  setBag(lines: readonly BagLine[]): void {
    if (!this.line) return;
    const now = lines.find((l) => l.stackId === this.line!.stackId);
    if (!now || now.locked) return this.close();
    this.line = now;
    if (this.qty > now.qty) this.setQty(now.qty);
  }

  /** จำนวนในช่อง ตัดให้อยู่ใน 1 ถึงที่มี · พิมพ์ไม่ใช่ตัวเลข = 1 */
  private get qty(): number {
    return clampQty(this.input.value, this.line?.qty ?? 1);
  }

  private setQty(qty: number): void {
    this.input.value = String(clampQty(String(qty), this.line?.qty ?? 1));
  }

  private render(): void {
    const { line } = this;
    if (!line) return;
    this.title.textContent = this.asking ? TH.discard.sureTitle : TH.discard.title;
    this.picker.hidden = this.asking || line.qty <= 1;
    this.warn.textContent = this.asking ? TH.discard.sure(line.forgeLevel ?? 0) : TH.discard.noReturn;
    this.goBtn.textContent = this.asking ? TH.discard.sureGo : TH.discard.go;
  }

  private press(): void {
    const { line, qty } = this;
    if (!line) return;
    if (!this.asking && discardNeedsSure({ ...line, itemTypeId: line.itemTypeId ?? "" })) {
      this.asking = true;
      this.render();
      // กดรัวที่ปุ่มเดิมไม่ยืนยันขั้นที่สองเอง
      this.goBtn.disabled = true;
      setTimeout(() => (this.goBtn.disabled = false), 600);
      this.cancelBtn.focus({ preventScroll: true });
      return;
    }
    if (this.send(line.stackId, qty, this.asking)) this.close();
  }

  read() {
    return {
      open: this.isOpen, asking: this.asking, title: this.title.textContent, name: this.name.textContent, qty: this.input.value,
      picker: !this.picker.hidden, warn: this.warn.textContent, box: boxOf(this.root.firstElementChild), cancel: boxOf(this.cancelBtn), go: boxOf(this.goBtn), input: boxOf(this.input),
    };
  }
}

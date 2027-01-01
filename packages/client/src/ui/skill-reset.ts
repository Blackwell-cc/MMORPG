// (G4.8 แชมป์ 25 ธ.ค. 2026 เจ้าของสั่ง) ปุ่ม "รีเซ็ตแต้ม" ที่หัวหน้าต่างสกิล แทนปุ่ม "ดูแผน" · ใช้ร่วม Warrior/Novice Archer Mage
// ชี้ = บอกกติกา (ฟรีถึงเลเวล 30 หลังจากนั้นใช้ตั๋ว) และสถานะตอนนี้ · กด = ถามยืนยันครั้งเดียว บอกแต้มที่ได้คืน แล้วจึงส่ง
// (G4.41 เจ้าของสั่ง 30 ธ.ค. 2026) รีเซ็ตได้ที่ครูนาเดียเท่านั้น: อยู่ไกล = กล่องถามพาไปหาครู · ใกล้แล้ว = ถามยืนยันรีเซ็ต
// ข้อความและเหตุที่กดไม่ได้อยู่ใน logic/skill-reset.ts · หน้าตาอยู่ใน ensureStyle ของ ui/skill-window.ts
import { resetBlock, resetConfirmLines, resetGoLines, resetTipLines, type ResetState } from "../logic/skill-reset.ts";
import { SKILL_WINDOW as W } from "../logic/skill-tree.ts";
import { TH } from "../logic/text-th.ts";
import { place } from "./shop-d2.ts";
import { el } from "./town-panels.ts";

export interface SkillResetDeps {
  state(): ResetState;
  /** ส่งคำขอรีเซ็ต · false = ไม่ได้ส่ง */
  send(): boolean;
  /** (G4.41) อยู่ไกลครู: ปิดหน้าต่างแล้วพาไปหาครูนาเดีย */
  go(): void;
  /** ปุ่มนี้เป็นปุ่มรีเซ็ตตอนนี้ · false = หน้าต่างใช้ปุ่มนี้ทำอย่างอื่น (เช่น แผนทดลองของ Archer) · ไม่มี = เสมอ */
  active?(): boolean;
  /** กดตอน active() เป็น false */
  fallback?(): void;
}

let nextId = 0;

export class SkillResetButton {
  private readonly tip: HTMLElement;
  private readonly shade: HTMLElement;
  private readonly title: HTMLElement;
  private readonly body: HTMLElement;
  private readonly yes: HTMLButtonElement;
  private readonly no: HTMLButtonElement;
  /** กล่องที่เปิดอยู่ถามอะไร · คำตอบ "ตกลง" ทำตามที่ถามไว้เท่านั้น */
  private asks: "reset" | "go" = "reset";
  /** ปุ่มนี้ส่งคำขอรีเซ็ตไปแล้ว · (G15.72) รอผลอัปสกิลอยู่ ปุ่มไม่บอกว่ากำลังรีเซ็ต */
  private sent = false;

  constructor(private readonly button: HTMLButtonElement, frame: HTMLElement, private readonly deps: SkillResetDeps) {
    const [, , fw, fh] = W.frame;
    button.type = "button";
    button.classList.add("skr-btn");
    button.removeAttribute("aria-live");
    button.setAttribute("aria-haspopup", "dialog");
    button.onclick = () => (this.isActive ? this.ask() : this.deps.fallback?.());

    // ป้ายตอนชี้: ใต้ปุ่ม ชิดซ้ายปุ่ม
    const tip = (this.tip = el("div", "skr-tip d2-abs", frame));
    tip.id = `skr-tip-${++nextId}`;
    tip.setAttribute("role", "tooltip");
    tip.hidden = true;
    const left = Number.parseFloat(button.style.left) || 0;
    const top = (Number.parseFloat(button.style.top) || 0) + (Number.parseFloat(button.style.height) || 40) + 6;
    place(tip, left, top, 330);
    button.setAttribute("aria-describedby", tip.id);
    const show = () => { if (this.isActive) this.showTip(); };
    const hide = () => { tip.hidden = true; };
    button.addEventListener("pointerenter", show);
    button.addEventListener("focus", show);
    button.addEventListener("pointerleave", hide);
    button.addEventListener("blur", hide);

    // กล่องยืนยัน: บังทั้งหน้าต่าง กดนอกกล่อง = ยกเลิก
    const shade = (this.shade = el("div", "skr-shade d2-abs", frame));
    place(shade, 0, 0, fw, fh);
    shade.hidden = true;
    const box = el("div", "skr-box d2-abs", shade);
    box.setAttribute("role", "alertdialog");
    box.setAttribute("aria-modal", "true");
    place(box, (fw - 440) / 2, (fh - 232) / 2, 440, 232);
    this.title = el("b", "skr-title", box);
    this.title.id = `skr-title-${nextId}`;
    box.setAttribute("aria-labelledby", this.title.id);
    this.body = el("div", "skr-body", box);
    const row = el("div", "skr-row", box);
    this.no = el("button", "skw-reset", row);
    this.no.type = "button";
    this.yes = el("button", "skw-confirm", row);
    this.yes.type = "button";
    shade.addEventListener("pointerdown", (e) => { if (e.target === shade) this.dismiss(); });
    this.no.onclick = () => this.dismiss();
    this.yes.onclick = () => {
      const s = this.deps.state();
      this.closeDialog(false);
      if (this.asks === "go") {
        this.deps.go();
        return;
      }
      if (resetBlock(s) === undefined) {
        this.sent = true;
        if (!this.deps.send()) this.sent = false;
      }
      this.render();
      this.refocus();
    };
    this.render();
  }

  /** กล่องยืนยันเปิดอยู่ */
  get asking(): boolean {
    return !this.shade.hidden;
  }

  private get isActive(): boolean {
    return this.deps.active?.() ?? true;
  }

  render(): void {
    if (!this.isActive) {
      this.tip.hidden = true;
      this.closeDialog(false);
      this.button.removeAttribute("aria-disabled");
      this.button.classList.remove("skr-off");
      return;
    }
    const s = this.deps.state();
    const block = resetBlock(s);
    if (!s.pending) this.sent = false;
    this.button.textContent = block === "pending" && this.sent ? TH.skills.resetPoints.sending : TH.skills.resetPoints.label;
    const off = block !== undefined && block !== "far";
    this.button.setAttribute("aria-disabled", String(off));
    this.button.classList.toggle("skr-off", off);
    if (!this.tip.hidden) this.tip.textContent = this.tipText(s);
    // ข้อมูลเปลี่ยนจนรีเซ็ตไม่ได้ระหว่างถาม (เช่น ตั๋วหมด) = ปิดกล่อง
    if (this.asking && block !== (this.asks === "go" ? "far" : undefined)) this.closeDialog(true);
  }

  /** Esc หรือกดยกเลิก: ปิดกล่องยืนยัน · true = มีกล่องให้ปิด */
  dismiss(): boolean {
    if (!this.asking) return false;
    this.closeDialog(true);
    return true;
  }

  /** (G4.41) เปิดจากหน้าคุยของครูนาเดีย: ถามเลย หรือบอกเหตุที่รีเซ็ตไม่ได้ */
  askNow(): void {
    if (!this.isActive) return;
    this.button.focus({ preventScroll: true });
    this.ask();
  }

  private tipText(s: ResetState): string {
    return resetTipLines(s, this.sent ? undefined : TH.skills.sending).join("\n");
  }

  private showTip(): void {
    this.tip.textContent = this.tipText(this.deps.state());
    this.tip.hidden = false;
  }

  private ask(): void {
    const s = this.deps.state();
    const block = resetBlock(s);
    if (block !== undefined && block !== "far") {
      this.showTip();
      return;
    }
    this.asks = block === "far" ? "go" : "reset";
    const c = block === "far" ? resetGoLines(s) : resetConfirmLines(s);
    this.title.textContent = c.title;
    this.body.textContent = c.body.join("\n");
    this.yes.textContent = c.yes;
    this.no.textContent = c.no;
    this.tip.hidden = true;
    this.shade.hidden = false;
    this.no.focus();
  }

  private closeDialog(focus: boolean): void {
    this.shade.hidden = true;
    if (focus) this.refocus();
  }

  /** โฟกัสกลับปุ่มหลังตอบกล่อง โดยไม่เปิดป้ายกติกาทับผลที่เพิ่งได้ (ป้ายขึ้นตอนชี้หรือกดเลือกปุ่มเอง) */
  private refocus(): void {
    this.button.focus({ preventScroll: true });
    this.tip.hidden = true;
  }
}

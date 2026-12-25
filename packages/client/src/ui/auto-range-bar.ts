// (G12.21 แชมป์ ทีม G) แถบเล็กปรับระยะล่าของ AUTO: หน้าตั้งค่าพับไป เห็นฉากเต็มจอและวงระยะจริงบนพื้น
// ไม่บังปุ่มเดินหรือการล่า (ไม่ใช่ dialog) · Esc หรือ "กลับ" = เปิดหน้าตั้งค่าหน้าเดิม · "เสร็จ" = ปิด
import { el } from "./town-panels.ts";
import "./auto-range-bar.css";

export interface RangeBarContext {
  metres: number;
  min: number;
  max: number;
  step: number;
  change(metres: number): void;
  back(): void;
  /** หน้าต่างอื่นเปิดทับอยู่: Esc เป็นของหน้าต่างนั้น */
  covered(): boolean;
}

export class AutoRangeBar {
  private readonly bar: HTMLElement;
  private readonly slider: HTMLInputElement;
  private readonly value: HTMLElement;
  private readonly note: HTMLElement;
  private ctx: RangeBarContext | undefined;

  constructor(host: HTMLElement) {
    const b = (this.bar = el("div", "auto-range", host));
    b.hidden = true;
    b.setAttribute("role", "group");
    b.setAttribute("aria-label", "ปรับระยะล่าของ AUTO");
    b.innerHTML = `<button type="button" class="ar-back">‹ กลับ</button><b>ระยะล่า</b>
<button type="button" class="ar-step" data-by="-1" aria-label="ลดระยะ">−</button><input type="range" aria-label="ระยะล่า (เมตร)"><button type="button" class="ar-step" data-by="1" aria-label="เพิ่มระยะ">+</button>
<strong aria-live="polite"></strong><button type="button" class="ar-done">เสร็จ</button><small></small>`;
    this.slider = b.querySelector("input")!;
    this.value = b.querySelector("strong")!;
    this.note = b.querySelector("small")!;
    this.slider.oninput = () => this.set(Number(this.slider.value));
    // ลากเสร็จคืนปุ่มให้เกม (เดิน เปิดเมนู) · ใช้คีย์บอร์ดปรับอยู่ไม่ถูกแย่ง
    this.slider.addEventListener("pointerup", () => this.slider.blur());
    for (const s of b.querySelectorAll<HTMLButtonElement>(".ar-step")) s.onclick = (e) => {
      if (this.ctx) this.set(Number(this.slider.value) + Number(s.dataset.by) * this.ctx.step);
      if (e.detail > 0) s.blur();
    };
    b.querySelector<HTMLButtonElement>(".ar-back")!.onclick = () => this.back();
    b.querySelector<HTMLButtonElement>(".ar-done")!.onclick = () => this.close();
    for (const type of ["pointerdown", "mousedown", "pointerup", "mouseup", "click", "dblclick", "wheel", "touchstart", "contextmenu"]) {
      b.addEventListener(type, (e) => e.stopPropagation());
    }
  }

  get isOpen(): boolean { return !!this.ctx; }

  open(ctx: RangeBarContext): void {
    if (!this.ctx) window.addEventListener("keydown", this.onKey, true);
    this.ctx = ctx;
    this.slider.min = String(ctx.min);
    this.slider.max = String(ctx.max);
    this.slider.step = String(ctx.step);
    this.show(ctx.metres);
    this.setWide(false);
    this.bar.hidden = false;
  }

  /** ทั้งจออยู่ในวง (เส้นอยู่นอกจอ): บอกว่าดูวงเต็มได้ที่ไหน */
  setWide(wide: boolean): void {
    const text = wide ? "ทั้งจอนี้อยู่ในระยะล่า · ดูวงเต็มที่แผนที่มุมขวาบน" : "AUTO ล่าเฉพาะในวงบนพื้น";
    if (this.note.textContent !== text) this.note.textContent = text;
  }

  close(): void {
    if (!this.ctx) return;
    this.ctx = undefined;
    this.bar.hidden = true;
    window.removeEventListener("keydown", this.onKey, true);
  }

  destroy(): void {
    this.close();
    this.bar.remove();
  }

  private back(): void {
    const ctx = this.ctx;
    this.close();
    ctx?.back();
  }

  private set(metres: number): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const next = Math.max(ctx.min, Math.min(ctx.max, metres));
    this.show(next);
    ctx.change(next);
  }

  private show(metres: number): void {
    const s = this.slider;
    s.value = String(metres);
    s.style.setProperty("--ar-pct", ((metres - Number(s.min)) / (Number(s.max) - Number(s.min))) * 100 + "%");
    this.value.textContent = metres + " ม.";
  }

  private readonly onKey = (e: KeyboardEvent): void => {
    if (e.key !== "Escape" || e.isComposing || this.ctx?.covered()) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    this.back();
  };
}

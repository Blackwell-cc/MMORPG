import type { GrowthView } from "../view/renderer.ts";
import { keepInside } from "./shop-d2.ts";
import { el } from "./town-panels.ts";
import { careerStyle } from "./warrior-career-style.ts";

export interface CareerContext {
  player(): { name: string; level: number } | undefined;
  growth(): GrowthView | undefined;
}

export function button(parent: HTMLElement, title: string, click: () => void) {
  const btn = el("button", "", parent);
  btn.type = "button";
  btn.textContent = title;
  btn.onclick = click;
  return btn;
}

export abstract class CareerDialog<Job extends { id: string }> {
  private readonly dialog: HTMLDialogElement;
  private readonly sheet: HTMLElement;
  protected readonly title: HTMLElement;
  private readonly info: HTMLElement;
  protected readonly content: HTMLElement;
  protected readonly note: HTMLElement;
  protected readonly backBtn: HTMLButtonElement;
  protected current?: Job;
  protected abstract map(focus?: Job["id"]): void;

  constructor(host: HTMLElement, private readonly context: CareerContext, label: string) {
    this.dialog = el("dialog", "wc-dialog", host);
    this.dialog.setAttribute("aria-label", label);
    keepInside(this.dialog);
    if (!host.querySelector("style.wc-theme")) el("style", "wc-theme", host).textContent = careerStyle;
    this.sheet = el("div", "wc-sheet", this.dialog);
    const top = el("header", "", this.sheet);
    this.title = el("h2", "", top);
    this.info = el("span", "", top);
    button(top, "×", () => this.close()).setAttribute("aria-label", "กลับสู่ผังสกิล");
    this.content = el("div", "wc-body", this.sheet);
    const bottom = el("footer", "", this.sheet);
    this.note = el("span", "", bottom);
    this.backBtn = button(bottom, "", () => this.back());
    this.dialog.oncancel = e => { e.preventDefault(); this.back(); };
  }

  get isOpen() { return this.dialog.open; }

  layout() {
    if (!this.isOpen) return;
    // Keep the exact 1500 × 876 board proportions on wide screens. Narrow screens reflow in CSS.
    const scale = Math.min(1, (innerWidth - 32) / 1500, (innerHeight - 32) / 876);
    const compact = scale < 0.67;
    this.sheet.classList.toggle("wc-compact", compact);
    this.sheet.style.zoom = String(compact ? 1 : scale);
  }

  open() {
    this.dialog.showModal();
    this.layout();
    this.map();
    this.refresh();
  }

  close() {
    if (this.isOpen) this.dialog.close();
    this.current = undefined;
  }

  back() {
    if (this.current) this.map(this.current.id);
    else this.close();
  }

  refresh() {
    if (!this.isOpen) return;
    const p = this.context.player(), g = this.context.growth();
    this.info.textContent = [p && p.name, p && "ตัวละคร Lv. " + p.level, g && "อาชีพ Lv. " + g.jobLevel].filter(Boolean).join("　·　");
  }
}

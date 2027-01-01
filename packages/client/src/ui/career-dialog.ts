import type { GrowthView } from "../view/renderer.ts";
import { keepInside } from "./shop-d2.ts";
import { el } from "./town-panels.ts";
import { careerStyle } from "./warrior-career-style.ts";
import { careerSize } from "../logic/career-size.ts";
import { NOT_OPEN, classIsOpen, notOpenText } from "../logic/class-path.ts";

/** (G5.90) ที่วาดของการเลือกอาชีพบนแถบล่างของแผนผัง */
export interface ChooseSlot {
  /** ข้อความสถานะ · ว่าง = คำแนะนำเดิมของแผนผัง */
  note(text: string): void;
  preview: HTMLElement;
  actions: HTMLElement;
}
/** (G5.90) แผนผังที่เปิดจากหน้าเลือกอาชีพ: แถบล่างมีปุ่มเลือก · ถอยจากแผนผัง = กลับไปหน้าเลือก 3 อาชีพ */
export interface CareerChoose {
  draw(slot: ChooseSlot): void;
  back(): void;
}

export interface CareerContext {
  player(): { name: string; level: number } | undefined;
  growth(): GrowthView | undefined;
  choosing?: CareerChoose;
  advance?: (id: string, name: string) => void;
}

export function button(parent: HTMLElement, title: string, click: () => void) {
  const btn = el("button", "", parent);
  btn.type = "button";
  btn.textContent = title;
  btn.onclick = click;
  return btn;
}

/**
 * (G5.118) ป้ายคลาสที่ยังไม่เปิดให้เล่น (กุญแจ + ข้อความ) · คลาสที่เปิดแล้วไม่มีป้าย · บอกอย่างเดียว ไม่ปิดปุ่มดู
 * tag = แถบบนภาพหรือหัวคอลัมน์ · line = บรรทัดเต็มในหน้ารายละเอียด
 */
export function lockSign(parent: HTMLElement, tier: number, kind: "tag" | "line" = "tag") {
  if (classIsOpen(tier)) return;
  el("span", "wc-lock wc-lock-" + kind, parent).textContent = kind === "tag" ? NOT_OPEN : notOpenText(tier);
}
/** ชื่อปุ่มสำหรับโปรแกรมอ่านหน้าจอ: ป้ายบนภาพถูกซ่อนจากมันไปพร้อมภาพ */
export const withLock = (label: string, tier: number): string => (classIsOpen(tier) ? label : label + " · " + NOT_OPEN);

export abstract class CareerDialog<Job extends { id: string }> {
  private readonly dialog: HTMLDialogElement;
  private readonly sheet: HTMLElement;
  private readonly slot?: ChooseSlot;
  private hint = "";
  private onMap = false;
  protected readonly title: HTMLElement;
  private readonly info: HTMLElement;
  protected readonly content: HTMLElement;
  private readonly note: HTMLElement;
  private readonly backBtn: HTMLButtonElement;
  protected current?: Job;
  protected abstract map(focus?: Job["id"]): void;

  constructor(protected readonly host: HTMLElement, protected readonly context: CareerContext, label: string) {
    this.dialog = el("dialog", "wc-dialog", host);
    this.dialog.setAttribute("aria-label", label);
    keepInside(this.dialog);
    if (!host.querySelector("style.wc-theme")) el("style", "wc-theme", host).textContent = careerStyle;
    this.sheet = el("div", "wc-sheet", this.dialog);
    const top = el("header", "", this.sheet);
    this.title = el("h2", "", top);
    this.info = el("span", "", top);
    button(top, "×", () => this.close()).setAttribute("aria-label", context.choosing ? "ปิด" : "กลับสู่ผังสกิล");
    this.content = el("div", "wc-body", this.sheet);
    const bottom = el("footer", "", this.sheet);
    this.note = el("span", "", bottom);
    if (context.choosing) {
      const text = el("div", "wc-choose-text", bottom);
      text.append(this.note);
      this.note.setAttribute("role", "status");
      this.slot = {
        note: text => { this.note.textContent = text || this.hint; },
        preview: el("small", "", text),
        actions: el("div", "wc-choose", bottom),
      };
    }
    this.backBtn = button(bottom, "", () => this.back());
    this.dialog.oncancel = e => { e.preventDefault(); this.back(); };
  }

  get isOpen() { return this.dialog.open; }

  /** แถบล่างของหน้าที่แสดงอยู่ · onMap = แผนผังทั้งสาย (ที่เดียวที่มีปุ่มเลือกอาชีพ) */
  protected foot(note: string, back: string, onMap = false) {
    this.hint = note;
    this.note.textContent = note;
    this.backBtn.textContent = onMap && this.context.choosing ? "กลับไปเลือกอาชีพ" : back;
    this.onMap = onMap;
    this.drawChoose();
  }

  /** (G5.90) วาดปุ่มเลือกอาชีพใหม่ตามสถานะล่าสุด (หน้าอื่นนอกจากแผนผัง = ไม่มีปุ่ม) */
  drawChoose() {
    if (!this.slot) return;
    this.slot.preview.textContent = "";
    this.slot.actions.replaceChildren();
    this.sheet.classList.toggle("wc-choosing", this.onMap);
    if (this.onMap) this.context.choosing!.draw(this.slot);
  }

  layout() {
    if (!this.isOpen) return;
    // Keep the exact 1500 × 876 board proportions on wide screens. Narrow screens reflow in CSS.
    // (G15.69) sits in the middle of the screen instead of filling it
    const { compact, zoom } = careerSize(innerWidth, innerHeight);
    this.sheet.classList.toggle("wc-compact", compact);
    this.sheet.style.zoom = String(zoom);
  }

  open(focus?: Job["id"]) {
    this.dialog.showModal();
    this.layout();
    this.map(focus);
    this.refresh();
  }

  close() {
    if (this.isOpen) this.dialog.close();
    this.current = undefined;
  }

  back() {
    if (this.current) this.map(this.current.id);
    else {
      this.close();
      this.context.choosing?.back();
    }
  }

  protected focusBack() { this.backBtn.focus({ preventScroll: true }); }

  refresh() {
    if (!this.isOpen) return;
    const p = this.context.player(), g = this.context.growth();
    this.info.textContent = [p && p.name, p && "ตัวละคร Lv. " + p.level, g && "อาชีพ Lv. " + g.jobLevel].filter(Boolean).join("　·　");
  }
}

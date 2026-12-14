// หน้าต่างคลัง (N10) · will 14 ธันวาคม 2026
// **ชั่วคราว**: ใช้โครงช่องกระเป๋า V88 + กรอบช่อง/ไอคอนไอเทม V93 ที่อนุมัติแล้ว ไม่มีภาพใหม่ · รอภาพจาก Codex และเจ้าของอนุมัติคำ (TH.storage)
// ซ้าย = ของในคลัง (จำนวนช่องมาจากเซิร์ฟเวอร์) ขวา = กระเป๋าของเรา · คลิกของ = ย้ายทั้งกอง · Shift+คลิก = 1 ชิ้น · 
// ไม่มีค่าฝาก จึงไม่แสดงเหรียญ · ผลจริงมาจากเซิร์ฟเวอร์เท่านั้น (StorageControl) หน้าต่างนี้แค่วาดและส่งคำขอ

import { formatCount } from "../art/hud/hud-math.ts";
import { D2_BOARD_IMAGE, D2_CLOSE, D2_CREST, d2BorderImage, d2Fit } from "../art/ui/v86-art.ts";
import { depositCheck, moveQty, storageCells, usedStorageSlots } from "../logic/storage.ts";
import { bulkCount } from "../logic/storage-bulk.ts";
import { itemName, TH } from "../logic/text-th.ts";
import type { StorageView } from "../scenes/storage-control.ts";
import type { BagLine } from "../view/renderer.ts";
import { ensureStyle as ensureV88Style } from "./bag-v88.ts";
import { itemIcon } from "./item-icon.ts";
import { ensureStyle as ensureD2Style, keepInside, place, skin, sprite, tabButton } from "./shop-d2.ts";
import { el, img } from "./town-panels.ts";

const STYLE_ID = "upclass-storage-style";
/** ขนาดและที่วางหน้าต่างบนผัง 1440×810 (ซ้าย = คลัง · ขวา = ตำแหน่งเดียวกับกระเป๋า V88) */
const PANEL = { storage: [200, 28.5, 592.5, 755], bag: [822, 28.5, 592.5, 755] } as const;
const GRID = { x: 99, y: 142, w: 394, h: 2 * 4 + 6 * 68 + 5 * 8 } as const;
/** ช่องว่างขั้นต่ำของกริดกระเป๋าที่วาด (เพื่อหน้าตาเท่านั้น ไม่ใช่ความจุจริง) */
const BAG_MIN_CELLS = 30;

export interface StorageWindowDeps {
  /** ฝากกองนี้จำนวนนี้ (ส่งต่อไป StorageControl) */
  onDeposit(stackId: string, qty: number): void;
  onWithdraw(slot: number, qty: number): void;
  /** ผู้เล่นปิดเอง (Esc ปุ่มปิด) */
  onClose(): void;
  /** (N19) ปุ่มฝากทั้งหมด / เบิกทั้งหมด */
  onDepositAll(): void;
  onWithdrawAll(): void;
  /** (N19) หน้าต่างปิดไม่ว่าด้วยเหตุใด (ผู้เล่น เดินห่าง ย้ายห้อง): หยุดคิวที่ค้าง */
  onClosed?(): void;
}

export class StorageWindow {
  private readonly root: HTMLDivElement;
  private readonly stage: HTMLDivElement;
  private readonly storagePanel: HTMLElement;
  private readonly bagPanel: HTMLElement;
  private readonly storageGrid: HTMLDivElement;
  private readonly bagGrid: HTMLDivElement;
  private readonly slotsText: HTMLElement;
  /** (N19) ปุ่มฝากทั้งหมด (ใต้ฝั่งกระเป๋า) / เบิกทั้งหมด (ใต้ฝั่งคลัง) และข้อความความคืบหน้า */
  private readonly depositAll: HTMLButtonElement;
  private readonly withdrawAll: HTMLButtonElement;
  private readonly progress: HTMLElement;
  private opened = false;
  private busy = false;
  private view: StorageView | undefined;
  private bag: BagLine[] = [];
  private fit = d2Fit(1440, 810);

  constructor(
    host: HTMLElement,
    private readonly deps: StorageWindowDeps,
  ) {
    ensureD2Style();
    ensureV88Style();
    ensureStyle();
    this.root = el("div", "d2 v88 storage-win", host);
    this.root.hidden = true;
    this.stage = el("div", "d2-stage", this.root);
    this.storagePanel = this.panel("storage", TH.storage.title);
    this.bagPanel = this.panel("bag", TH.storage.bagTitle);
    this.slotsText = this.buildSide(this.storagePanel, TH.storage.title, true);
    this.buildSide(this.bagPanel, TH.storage.bagTitle, false);
    this.storageGrid = this.grid(this.storagePanel, TH.storage.title);
    this.bagGrid = this.grid(this.bagPanel, TH.storage.bagTitle);
    const foot = el("div", "storage-foot d2-abs", this.storagePanel);
    place(foot, 25.5, 680, 541, 60);
    el("p", "storage-tip", foot).textContent = TH.storage.tip;
    el("p", "storage-temp", foot).textContent = TH.storage.tempTag;
    // (N19) ปุ่มอยู่ใต้กริดแต่ละฝั่ง ชิดขอบขวากริด: เบิกทั้งหมดใต้คลัง · ฝากทั้งหมดใต้กระเป๋า
    this.withdrawAll = this.bulkButton(this.storagePanel, TH.storage.bulk.withdrawAll, () => this.deps.onWithdrawAll());
    this.depositAll = this.bulkButton(this.bagPanel, TH.storage.bulk.depositAll, () => this.deps.onDepositAll());
    this.progress = el("p", "storage-progress d2-abs", this.bagPanel);
    place(this.progress, GRID.x, 668, GRID.w, 30);
  }

  private bulkButton(panel: HTMLElement, label: string, onClick: () => void): HTMLButtonElement {
    const b = tabButton(panel, "d2-abs storage-bulk", label);
    place(b, GRID.x + GRID.w - 186, 616, 186, 44);
    b.addEventListener("click", onClick);
    return b;
  }

  get isOpen(): boolean {
    return this.opened;
  }

  open(view: StorageView): void {
    this.view = view;
    if (!this.opened) {
      this.opened = true;
      this.root.hidden = false;
      document.addEventListener("keydown", this.onKey);
      window.addEventListener("resize", this.onResize);
      this.layout();
    }
    this.busy = view.busy;
    this.render();
  }

  close(): void {
    if (!this.opened) return;
    this.opened = false;
    this.root.hidden = true;
    this.view = undefined;
    document.removeEventListener("keydown", this.onKey);
    window.removeEventListener("resize", this.onResize);
    this.deps.onClosed?.();
  }

  destroy(): void {
    this.close();
    this.root.remove();
  }

  /** คลังหรือสถานะรอเปลี่ยน (ถ้ายังเปิดอยู่) */
  update(view: StorageView): void {
    if (!this.opened) return;
    this.view = view;
    this.busy = view.busy;
    this.render();
  }

  setBag(lines: readonly BagLine[]): void {
    this.bag = lines.filter((l) => depositCheck({ stackId: l.stackId, itemTypeId: l.itemTypeId ?? "", locked: l.locked }) !== "wallet");
    if (this.opened) this.render();
  }

  // ---------- สร้าง ----------

  private panel(key: keyof typeof PANEL, label: string): HTMLElement {
    const p = el("section", `d2-panel storage-${key}`, this.stage);
    const [x, y, w, h] = PANEL[key];
    place(p, x, y, w, h);
    p.style.setProperty("--d2-board", D2_BOARD_IMAGE());
    p.setAttribute("role", "dialog");
    p.setAttribute("aria-label", label);
    keepInside(p);
    return p;
  }

  /** หัวหน้าต่าง (ตราและชื่อ · ปุ่มปิดเฉพาะฝั่งคลัง) · คืนข้อความจำนวนช่อง */
  private buildSide(p: HTMLElement, title: string, withClose: boolean): HTMLElement {
    const head = el("div", "d2-head", p);
    place(head, 0, 0, PANEL.storage[2], 80);
    const crest = img(D2_CREST, "d2-abs", head);
    place(crest, 26, 22, 46, 46);
    const t = el("span", "d2-title d2-abs", head);
    place(t, 86, 26, 300, 36);
    t.textContent = title;
    if (withClose) {
      const b = el("button", "d2-close d2-abs", head);
      b.type = "button";
      b.setAttribute("aria-label", TH.storage.close);
      img(D2_CLOSE, "", b);
      place(b, 538, 30);
      b.addEventListener("click", () => this.deps.onClose());
    }
    const count = el("span", "v88-capacity d2-abs", p);
    place(count, 300, 101, 266, 30);
    return count;
  }

  private grid(p: HTMLElement, label: string): HTMLDivElement {
    const g = el("div", "v88-slots d2-abs", p);
    place(g, GRID.x, GRID.y, GRID.w, GRID.h);
    g.setAttribute("role", "grid");
    g.setAttribute("aria-label", label);
    return g;
  }

  // ---------- วาด ----------

  private render(): void {
    const view = this.view;
    if (!this.opened || !view) return;
    const cells = storageCells(view.storage);
    this.slotsText.textContent = TH.storage.slots(usedStorageSlots(view.storage), view.storage.maxSlots);
    this.root.classList.toggle("busy", this.busy);
    // (N19) ฝากทั้งหมด: ปิดเมื่อไม่มีอะไรฝากได้ · เบิกทั้งหมด: ปิดเมื่อคลังว่าง · ทั้งคู่ปิดขณะมีงานค้าง (ทีละกองหรือทั้งหมด)
    this.depositAll.disabled = this.busy || bulkCount("deposit", this.bag.map((l) => ({ stackId: l.stackId, itemTypeId: l.itemTypeId ?? "", qty: l.qty, locked: l.locked })), view.storage) === 0;
    this.withdrawAll.disabled = this.busy || view.storage.stacks.length === 0;
    const run = view.bulk;
    this.progress.textContent = run ? TH.storage.bulk.running(run.kind, run.done, run.total) : "";
    this.fill(this.storageGrid, cells.length, (slot, i) => {
      const st = cells[i];
      this.paint(slot, st ? { key: `s${i}`, itemTypeId: st.itemTypeId, qty: st.qty, name: itemName(st.itemTypeId) } : undefined);
      if (st) slot.dataset.slot = String(st.slot);
      else delete slot.dataset.slot;
    }, (slot, e) => {
      const n = slot.dataset.slot;
      // อ่านคลังตอนคลิก (ตัวจัดการนี้สร้างตอนเปิดครั้งแรก ห้ามใช้ view ของรอบวาดนั้น)
      const st = n === undefined ? undefined : this.view?.storage.stacks.find((s) => s.slot === Number(n));
      if (st && !this.busy) this.deps.onWithdraw(st.slot, moveQty(st.qty, undefined, e.shiftKey));
    });
    this.fill(this.bagGrid, Math.max(this.bag.length, BAG_MIN_CELLS), (slot, i) => {
      const l = this.bag[i];
      this.paint(slot, l ? { key: l.stackId, itemTypeId: l.itemTypeId ?? "", qty: l.qty, name: l.name, locked: l.locked === true } : undefined);
      if (l) slot.dataset.stack = l.stackId;
      else delete slot.dataset.stack;
    }, (slot, e) => {
      const id = slot.dataset.stack;
      const l = id === undefined ? undefined : this.bag.find((b) => b.stackId === id);
      if (l && !this.busy) this.deps.onDeposit(l.stackId, moveQty(l.qty, undefined, e.shiftKey));
    });
  }

  private fill(grid: HTMLElement, count: number, paint: (slot: HTMLElement, i: number) => void, click: (slot: HTMLElement, e: MouseEvent) => void): void {
    while (grid.childElementCount < count) {
      const slot = el("div", "v88-slot", grid);
      slot.setAttribute("role", "gridcell");
      slot.addEventListener("click", (e) => click(slot, e));
    }
    while (grid.childElementCount > count) grid.lastElementChild?.remove();
    [...grid.children].forEach((node, i) => paint(node as HTMLElement, i));
  }

  private paint(slot: HTMLElement, item: { key: string; itemTypeId: string; qty: number; name: string; locked?: boolean } | undefined): void {
    const key = item ? `${item.key}|${item.itemTypeId}|${item.qty}|${item.locked ? 1 : 0}` : "";
    if (slot.dataset.key === key) return;
    slot.dataset.key = key;
    slot.replaceChildren();
    if (!item) {
      slot.className = "v88-slot d2-skin empty";
      slot.style.setProperty("--d2-skin", d2BorderImage("slot-empty"));
      slot.removeAttribute("aria-label");
      return;
    }
    slot.className = `v88-slot d2-skin${item.locked ? " locked" : ""}`;
    slot.style.setProperty("--d2-skin", d2BorderImage("slot-item"));
    itemIcon(item.itemTypeId, slot, 52, "v88-ico", 64);
    el("span", "v88-qty", slot).textContent = formatCount(item.qty);
    if (item.locked) sprite("badge-locked", slot, 49, -4, "d2-badge");
    slot.setAttribute("aria-label", `${item.name} ${formatCount(item.qty)}`);
  }

  // ---------- จัดวาง ----------

  private layout(): void {
    const host = this.root.parentElement;
    if (!host) return;
    const r = host.getBoundingClientRect();
    this.fit = d2Fit(r.width || window.innerWidth, r.height || window.innerHeight);
    this.stage.style.transform = `translate(${this.fit.x}px, ${this.fit.y}px) scale(${this.fit.scale})`;
  }

  private readonly onKey = (e: KeyboardEvent) => {
    if (e.key !== "Escape" || !this.opened) return;
    e.stopPropagation();
    this.deps.onClose();
  };

  private readonly onResize = () => this.layout();

  // ---------- สำหรับสคริปต์ทดสอบ ----------

  read() {
    const cells = (g: HTMLElement) => [...g.children].map((n) => (n as HTMLElement).dataset);
    return {
      open: this.opened,
      busy: this.busy,
      depositAllDisabled: this.depositAll.disabled,
      withdrawAllDisabled: this.withdrawAll.disabled,
      progress: this.progress.textContent ?? "",
      slotsText: this.slotsText.textContent ?? "",
      storageCells: this.storageGrid.childElementCount,
      storageFilled: this.storageGrid.querySelectorAll("[data-slot]").length,
      bagFilled: this.bagGrid.querySelectorAll("[data-stack]").length,
      bag: cells(this.bagGrid).filter((d) => d.stack).map((d) => d.key ?? ""),
    };
  }
}

function ensureStyle(): void {
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = `
.storage-win.busy .v88-slot[data-slot],.storage-win.busy .v88-slot[data-stack]{opacity:.6;cursor:progress}
.storage-foot{display:flex;flex-direction:column;gap:8px;font:600 18px/1.3 Prompt,"Noto Sans Thai",system-ui,sans-serif;color:#4a3a22}
.storage-progress{margin:0;font:600 17px/30px Prompt,"Noto Sans Thai",system-ui,sans-serif;color:#4a3a22;text-align:right}
.storage-tip{margin:0;font-weight:500;font-size:16px}
.storage-temp{margin:0;font-weight:500;font-size:14px;color:#8b7a5c}
`;
  document.head.appendChild(style);
}

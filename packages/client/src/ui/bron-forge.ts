import { forgeStat, forgeStep, FORGE_MAX, type ForgeDecision, type ForgeFailure } from "@upclass/shared/data/forge.ts";
import { ITEM, ITEM_TYPES } from "@upclass/shared/data/items.ts";
import type { ShopView } from "../view/renderer.ts";
import { itemIcon } from "./item-icon.ts";
import "./bron-forge.css";

const errors: Record<ForgeFailure, string> = {
  "not-shop": "เปิดร้านบรอนอีกครั้ง", "too-far": "ขยับเข้าใกล้บรอนอีกนิด",
  invalid: "ไม่พบอุปกรณ์ชิ้นนี้", locked: "ปลดล็อกอุปกรณ์ก่อนตีบวก", changed: "ระดับเปลี่ยนแล้ว ตรวจสอบอีกครั้ง",
  max: "ถึงระดับสูงสุดแล้ว", coins: "เหรียญไม่พอ", materials: "วัตถุดิบไม่พอ",
};

function add<K extends keyof HTMLElementTagNameMap>(host: HTMLElement, tag: K, cls: string, text = "") {
  const el = document.createElement(tag);
  el.className = cls;
  el.textContent = text;
  host.append(el);
  return el;
}
const num = (n: number) => n.toLocaleString("en-US");

export class BronForge {
  active = false;
  private selection = "";
  private last = "";
  private list: HTMLElement;
  private main: HTMLElement;
  private side: HTMLElement;
  private fx: HTMLElement;
  private view?: ShopView;

  constructor(private bag: HTMLElement, private shop: HTMLElement, private send: (id: string, level: number) => boolean) {
    this.list = add(bag, "div", "bf-list");
    this.main = add(shop, "div", "bf-main");
    this.side = add(shop, "div", "bf-side");
    this.fx = add(shop, "div", "bf-fx");
    this.fx.setAttribute("role", "status");
  }

  reset(last = "") {
    this.active = false;
    this.selection = "";
    this.last = last;
    this.view = undefined;
    this.fx.replaceChildren();
    this.list.replaceChildren();
    this.mode();
  }

  private mode() {
    this.bag.classList.toggle("forge-bag", this.active);
    this.shop.classList.toggle("forge-shop", this.active);
    for (const tab of this.shop.querySelectorAll<HTMLElement>(".bron-nav [data-tab]")) {
      tab.setAttribute("aria-pressed", String((tab.dataset.tab === "upgrade") === this.active));
    }
  }

  render(v: ShopView) {
    this.mode();
    if (!this.active) return;
    this.view = v;
    const scroll = this.list.querySelector<HTMLElement>(".bf-grid")?.scrollTop ?? 0;
    this.list.replaceChildren();
    this.main.replaceChildren();
    this.side.replaceChildren();
    const { stacks = [], equipped = [] } = v.forgeBag ?? {};
    const rows = [...equipped, ...stacks].filter(s => forgeStat(s.itemTypeId));
    const selected = rows.find(s => s.stackId === this.selection) ?? rows.find(s => !s.locked && (s.forgeLevel ?? 0) < FORGE_MAX) ?? rows[0];
    this.selection = selected?.stackId ?? "";
    const heading = add(this.list, "div", "bf-row");
    add(heading, "b", "", "เลือกอุปกรณ์");
    add(heading, "small", "", "สวมอยู่และในกระเป๋า");
    const grid = add(this.list, "div", "bf-grid");
    for (let i = 0; i < Math.max(30, rows.length); i++) {
      const row = rows[i];
      if (!row) { add(grid, "div", "bf-empty"); continue; }
      const b = add(grid, "button", "bf-slot");
      b.dataset.stack = row.stackId;
      b.title = ITEM_TYPES[row.itemTypeId]!.name + " +" + (row.forgeLevel ?? 0) + ("slot" in row ? " · สวมอยู่" : "") + (row.locked ? " · ล็อก" : "");
      b.setAttribute("aria-label", b.title);
      b.setAttribute("aria-pressed", String(row === selected));
      itemIcon(row.itemTypeId, b, 44);
      if ("slot" in row) add(b, "i", "bf-worn");
      if (row.forgeLevel) add(b, "b", "", "+" + row.forgeLevel);
      b.disabled = !!v.forgePending;
      b.onclick = () => {
        this.selection = row.stackId;
        this.fx.replaceChildren();
        this.render(v);
        const next = this.list.querySelector<HTMLElement>(".bf-grid")!;
        next.querySelector<HTMLElement>("[aria-pressed=true]")?.focus({ preventScroll: true });
      };
    }
    grid.scrollTop = scroll;
    add(this.list, "small", "bf-help", rows.length ? "เลือก 1 ชิ้นเพื่อดูผลก่อนยืนยัน" : "ยังไม่มีอุปกรณ์");
    if (!selected) {
      add(this.main, "h3", "", "ยังไม่มีอุปกรณ์ให้ตีบวก");
      add(this.main, "p", "", "เลือกร้านอุปกรณ์เพื่อซื้อของฝึกหัด หรือนำอุปกรณ์จากการล่ามาให้บรอน");
      return;
    }
    const id = selected.itemTypeId, lv = selected.forgeLevel ?? 0, stat = forgeStat(id)!;
    const step = forgeStep(lv), target = step?.target ?? lv;
    const head = add(this.main, "div", "bf-row");
    add(head, "b", "", ITEM_TYPES[id]!.name + " +" + lv);
    add(head, "small", "bf-tag", "slot" in selected ? "กำลังสวมใส่" : "ในกระเป๋า");
    const stage = add(this.main, "div", "bf-stage");
    const disc = (n: number, cls: string) => {
      const el = add(stage, "div", "bf-disc " + cls);
      itemIcon(id, el, 100);
      add(el, "b", "", "+" + n);
    };
    if (step) { disc(lv, ""); add(stage, "strong", "", "»"); }
    disc(target, "bf-next");
    const stats = add(this.main, "div", "bf-row bf-stat");
    add(stats, "span", "", stat.label);
    add(stats, "b", "", "+" + (stat.base + lv) + (step ? "    →    +" + (stat.base + target) : ""));
    if (stat.weapon) add(this.main, "div", "bf-note", lv >= 7 ? "อาวุธเปล่งแสงแล้ว" : "อาวุธเริ่มเปล่งแสงที่ +7");
    if (v.forgeOutcome && v.forgeOutcome.requestId !== this.last) {
      this.last = v.forgeOutcome.requestId;
      this.effect(v.forgeOutcome);
    }
    if (!step) {
      add(this.side, "h2", "bf-max", "ระดับสูงสุด +10");
      add(this.side, "p", "", "ตีบวกอุปกรณ์ชิ้นนี้ครบแล้ว");
      return;
    }
    const count = (item: string) => stacks.reduce((n, s) => n + (s.itemTypeId === item && !s.locked ? s.qty : 0), 0);
    const coins = count(ITEM.coin);
    add(this.main, "b", "bf-sub", "วัตถุดิบที่ใช้");
    const mats = add(this.main, "div", "bf-mats");
    let enough = true;
    for (const mat of step.materials) {
      const have = count(mat.id);
      const box = add(mats, "div", have >= mat.qty ? "" : "bf-low");
      itemIcon(mat.id, box, 42);
      const info = add(box, "div", "");
      add(info, "b", "", ITEM_TYPES[mat.id]!.name);
      add(info, "small", "", "มี " + num(have) + " ชิ้น");
      add(box, "b", "", "× " + mat.qty);
      if (have < mat.qty) enough = false;
    }
    const chance = add(this.side, "div", "bf-row");
    add(chance, "b", "", "โอกาสสำเร็จ");
    add(chance, "strong", "", step.chance + "%");
    const bar = add(this.side, "div", "bf-bar");
    add(bar, "div", "").style.width = step.chance + "%";
    const win = add(this.side, "div", "bf-row bf-stat");
    add(win, "span", "", "เมื่อตีบวกสำเร็จ");
    add(win, "b", "", "+" + lv + " → +" + target);
    const risk = add(this.side, "div", "bf-risk" + (step.failure < lv ? " bf-danger" : ""));
    add(risk, "b", "", step.chance === 100 ? "สำเร็จแน่นอน" : step.failure < lv ? "หากพลาด ลดลง 1 ขั้น" : "หากพลาด ระดับคงเดิม");
    add(risk, "strong", "", "+" + lv + " → +" + (step.chance === 100 ? target : step.failure));
    add(risk, "small", "", step.chance === 100 ? "ใช้เงินและวัตถุดิบตามที่แสดง" : "อุปกรณ์ไม่แตก เสียเงินและวัตถุดิบ");
    const cost = add(this.side, "div", "bf-cost");
    for (const [name, n] of [["ค่าตีบวก",step.coins],["เงินที่มี",coins],["เงินคงเหลือ",coins-step.coins]] as const) {
      const line = add(cost, "div", "bf-row");
      add(line, "span", "", name);
      add(line, "b", "", num(n));
    }
    const warning = selected.locked ? errors.locked : coins < step.coins ? errors.coins : !enough ? errors.materials : "";
    const note = add(this.side, "div", "bf-hint", warning || "ตรวจสอบอีกครั้งก่อนยืนยัน");
    const btn = add(this.side, "button", "bf-go", v.forgePending ? "กำลังตีบวก…" : "ตีบวกเป็น +" + target);
    btn.disabled = !!warning || !!v.forgePending;
    btn.onclick = () => {
      if (!this.active || this.view !== v || btn.disabled || !btn.isConnected) return;
      if (!this.send(selected.stackId, lv)) note.textContent = "เชื่อมต่อเซิร์ฟเวอร์ไม่ได้";
    };
  }

  private effect(result: ForgeDecision) {
    this.fx.replaceChildren();
    const win = result.ok && result.success;
    const flash = add(this.fx, "div", win ? "bf-win" : "bf-miss");
    if (result.ok) {
      for (let i = 0; i < 24; i++) {
        const spark = add(flash, "i", "");
        const theta = i * Math.PI / 12, distance = 70 + (i % 5) * 17;
        spark.style.setProperty("--dx", Math.cos(theta) * distance + "px");
        spark.style.setProperty("--dy", (win ? Math.sin(theta) * distance : 44 + i * 3) + "px");
        spark.style.animationDelay = (i % 4) * 32 + "ms";
      }
    }
    add(flash, "b", "", result.ok ? (win ? "ตีบวกสำเร็จ  +" + result.after :
      "ตีบวกพลาด  " + (result.before === result.after ? "คงเดิม +" : "ลดเหลือ +") + result.after) : errors[result.reason]);
    flash.onanimationend = e => { if (e.target === flash) flash.remove(); };
  }
}

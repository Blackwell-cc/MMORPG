// (G8.36 แชมป์) ภาพชาร์จตีบวกโหลดตอนเปิดแท็บตีบวกครั้งแรก ไม่อยู่ในไฟล์เริ่มเกม · โหลดไม่ได้ = แสดงภาพนิ่ง ตีบวกได้ตามปกติ
type Motion = typeof import("./bron-motion.ts");
let motion: Motion | undefined;
let loading: Promise<unknown> | undefined;
const loadMotion = () => loading ??= import("./bron-motion.ts").then(m => { motion = m; }, () => undefined);
import { forgeStat, forgeStep, FORGE_MAX, type ForgeDecision, type ForgeFailure } from "@upclass/shared/data/forge.ts";
import { ITEM, ITEM_TYPES } from "@upclass/shared/data/items.ts";
import {forgeMaterialCount,forgeMaterialIds} from "@upclass/shared/data/forge-materials.ts";
import type { ShopView } from "../view/renderer.ts";
import { paintQuality } from "./gear-quality.ts";
import { itemIcon } from "./item-icon.ts";
import { touchMode } from "../logic/touch-mode.ts";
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
/** (G7.215) กดข้ามแล้วภาพผลค้างไว้เท่านี้ ก่อนกลับเป็นภาพขั้นถัดไป (เท่ากับช่วงโชว์ผลของภาพเต็ม) */
const STILL_MS = 1500;
type Forged = Extract<ForgeDecision, { ok: true }>;

export class BronForge {
  active = false;
  private selection = "";
  private last = "";
  private list: HTMLElement;
  private main: HTMLElement;
  private side: HTMLElement;
  /** (G15.57) จอสัมผัส: แถบล่างค้างไว้ (ของที่เลือก ค่าตีบวก ปุ่มตีบวก) · รายการอุปกรณ์อยู่หน้าเดียวกับร้าน เลื่อนด้วยกัน */
  private foot: HTMLElement | undefined;
  private frame?: number;
  private draw?: ReturnType<Motion["forgeMotion"]>;
  /** (G7.215) ผลที่ค้างให้ดูหลังกดข้าม */
  private still?: Forged;
  private stillTimer?: ReturnType<typeof setTimeout>;
  private preview?: () => void;
  get busy() { return this.frame !== undefined; }
  private view?: ShopView;

  constructor(private bag: HTMLElement, private shop: HTMLElement, private send: (id: string, level: number) => boolean) {
    const touch = touchMode();
    const page = touch ? add(shop, "div", "bf-scroll") : shop;
    this.list = add(touch ? page : bag, "div", "bf-list");
    this.main = add(page, "div", "bf-main");
    this.side = add(page, "div", "bf-side");
    if (touch) this.foot = add(shop, "div", "bf-foot");
  }

  reset(last = "") {
    this.active = false;
    this.selection = "";
    this.last = last;
    this.view = undefined;
    if (this.frame !== undefined) cancelAnimationFrame(this.frame);
    this.frame = undefined;
    this.draw = undefined;
    clearTimeout(this.stillTimer);
    this.still = this.preview = undefined;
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
    if (!motion) void loadMotion().then(() => { if (motion && this.active && !this.busy && this.view) this.render(this.view); });
    if (this.busy) return;
    const out = v.forgeOutcome;
    if (out && out.requestId !== this.last) {
      this.last = out.requestId;
      if (out.ok && out.stackId === this.selection && this.draw) {
        this.play(out);
        return;
      }
    }
    const scroll = this.list.querySelector<HTMLElement>(".bf-grid")?.scrollTop ?? 0;
    this.list.replaceChildren();
    this.main.replaceChildren();
    this.side.replaceChildren();
    this.foot?.replaceChildren();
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
      const title = b.title;
      paintQuality(b, row);
      b.title = title;
      itemIcon(row.itemTypeId, b, 44);
      if ("slot" in row) add(b, "i", "bf-worn");
      if (row.forgeLevel) add(b, "b", "", "+" + row.forgeLevel);
      b.disabled = !!v.forgePending;
      b.onclick = () => {
        this.selection = row.stackId;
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
    const step = forgeStep(lv,id), target = step?.target ?? lv;
    const head = add(this.main, "div", "bf-row");
    add(head, "b", "", ITEM_TYPES[id]!.name + " +" + lv);
    add(head, "small", "bf-tag", "slot" in selected ? "กำลังสวมใส่" : "ในกระเป๋า");
    const stage = add(this.main, "div", "bf-stage");
    stage.setAttribute("role", "img");
    stage.setAttribute("aria-label", step ? "จาก +" + lv + " เป็น +" + target : "สูงสุด +" + lv);
    this.draw = this.preview = undefined;
    if (step && motion) {
      const canvas = add(stage, "canvas", "bf-motion");
      canvas.width = 1050;
      canvas.height = 450;
      const icon = itemIcon(id, canvas, 100) as HTMLImageElement;
      const draw = this.draw = motion.forgeMotion(canvas, icon);
      const preview = this.preview = () => {
        if (this.draw !== draw || this.busy) return;
        const r = this.still?.stackId === selected.stackId ? this.still : undefined;
        if (r) draw(motion!.FORGE_MOTION_SECONDS, r.success, r.before, r.after, true);
        else draw(0, true, lv, lv, true);
      };
      // (G7.218) ภาพเคียวและตะเกียงใส่ที่อยู่ภาพทีหลัง: ตอนนี้ยังว่างแต่นับว่าโหลดครบ จึงต้องรอด้วย ไม่งั้นค้างเป็น ?
      if (!icon.complete || !icon.naturalWidth) icon.addEventListener("load", preview, { once: true });
      preview();
    } else {
      const el = add(stage, "div", "bf-disc bf-next");
      itemIcon(id, el, 100);
      add(el, "b", "", "+" + lv);
    }
    const stats = add(this.main, "div", "bf-row bf-stat");
    add(stats, "span", "", stat.label);
    add(stats, "b", "", "+" + (stat.base + lv) + (step ? "    →    +" + (stat.base + target) : ""));
    const notes = add(this.main, "div", "bf-notes");
    if (stat.weapon) add(notes, "div", "bf-note", lv === 10 ? "ออร่าสูงสุด +10" : lv >= 7 ? "ออร่าสูงสุดที่ +10" : "อาวุธเริ่มเปล่งแสงที่ +7");
    if (out && (!out.ok || out.stackId === this.selection)) {
      const message = !out.ok ? errors[out.reason] : (out.success ? "ตีบวกสำเร็จ +" : "ตีบวกพลาด ระดับ +") + out.after;
      add(notes, "div", "bf-feedback", message).setAttribute("role", "status");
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
      const have = forgeMaterialCount(mat,stacks);
      const box = add(mats, "div", have >= mat.qty ? "" : "bf-low");
      itemIcon(forgeMaterialIds(mat).find(id=>count(id)>0)??mat.id, box, 42);
      const info = add(box, "div", "");
      add(info, "b", "", mat.label??ITEM_TYPES[mat.id]!.name);
      if(mat.alternatives?.length){
        const details=add(info,"details","bf-material-options");
        add(details,"summary","","ดูของที่ใช้แทนกันได้");
        const options=add(details,"div","bf-options-list");
        for(const material of forgeMaterialIds(mat))add(options,"small","",ITEM_TYPES[material]!.name+" · มี "+count(material));
      }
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
    const foot = this.foot ?? this.side;
    if (this.foot) {
      itemIcon(id, foot, 40);
      const what = add(foot, "div", "bf-foot-what");
      add(what, "b", "", ITEM_TYPES[id]!.name);
      add(what, "small", "", "+" + lv + " → +" + target + " · " + step.chance + "%");
      const pay = add(foot, "div", "bf-foot-pay" + (coins < step.coins ? " short" : ""));
      itemIcon(ITEM.coin, pay, 20);
      add(pay, "b", "", num(step.coins));
    }
    const note = add(foot, "div", "bf-hint", warning || "ตรวจสอบอีกครั้งก่อนยืนยัน");
    const btn = add(foot, "button", "bf-go", v.forgePending ? "กำลังตีบวก…" : "ตีบวกเป็น +" + target);
    btn.disabled = !!warning || !!v.forgePending;
    btn.onclick = () => {
      if (!this.active || this.view !== v || btn.disabled || !btn.isConnected) return;
      this.still = undefined;
      if (!this.send(selected.stackId, lv)) note.textContent = "เชื่อมต่อเซิร์ฟเวอร์ไม่ได้";
    };
  }

  // Keep the old selection and price on screen until the server result is revealed.
  private play(result: Forged) {
    const draw = this.draw!;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const start = performance.now();
    const stage = this.main.querySelector(".bf-stage")!;
    const hint = this.shop.querySelector(".bf-hint");
    if (hint) hint.textContent = "บรอนกำลังตีบวกอุปกรณ์";
    const balance = this.side.querySelector(".bf-cost .bf-row:nth-child(2) span");
    if (balance) balance.textContent = "เงินก่อนตีบวก";
    stage.setAttribute("aria-busy", "true");
    stage.setAttribute("role", "group");
    const skip = add(stage as HTMLElement, "button", "bf-skip");
    skip.type = "button";
    add(skip, "span", "", "ข้าม");
    skip.onclick = () => this.skip(result);
    for (const b of this.list.querySelectorAll("button")) b.disabled = true;
    const btn = this.shop.querySelector<HTMLButtonElement>(".bf-go");
    if (btn) {
      btn.disabled = true;
      btn.textContent = "กำลังตีบวก…";
    }
    const tick = (now: number) => {
      const t = Math.max(0, (now - start) / 1000);
      if (t >= motion!.FORGE_MOTION_SECONDS) {
        this.frame = undefined;
        if (this.view) this.render(this.view);
        return;
      }
      draw(t, result.success, result.before, result.after, calm);
      this.frame = requestAnimationFrame(tick);
    };
    tick(start);
  }

  /** (G7.215) ปุ่มข้ามมีเฉพาะตอนภาพเล่น ซึ่งเริ่มหลังได้ผลจากเซิร์ฟเวอร์แล้ว: แค่จบภาพ ไม่ส่งอะไร และตีบวกต่อได้ทันที */
  private skip(result: Forged) {
    if (this.frame === undefined) return;
    cancelAnimationFrame(this.frame);
    this.frame = undefined;
    clearTimeout(this.stillTimer);
    this.still = result;
    this.stillTimer = setTimeout(() => { this.still = undefined; this.preview?.(); }, STILL_MS);
    if (this.view) this.render(this.view);
  }
}

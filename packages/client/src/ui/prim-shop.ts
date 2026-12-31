import { fieldDrops } from "@upclass/shared/rules/assassin-drops.ts";
import {WORKSHOP,craftable,recipeKey,type WorkshopRecipe} from "@upclass/shared/data/workshop.ts";
import {AMBER_TYPES,MILL_TYPES,CAMP_TYPES,TOWER_TYPES} from "@upclass/shared/data/forest-monsters.ts";
const campMobs=CAMP_TYPES.filter((m,i)=>CAMP_TYPES.findIndex(t=>t.codexKey===m.codexKey)===i);
const amberMobs=AMBER_TYPES.filter((m,i)=>AMBER_TYPES.findIndex(t=>t.codexKey===m.codexKey)===i);
const millMobs=MILL_TYPES.filter((m,i)=>MILL_TYPES.findIndex(t=>t.codexKey===m.codexKey)===i);
const towerMobs=TOWER_TYPES.filter((m,i)=>TOWER_TYPES.findIndex(t=>t.codexKey===m.codexKey)===i);
import { consumableOf } from "@upclass/shared/data/consumables.ts";
import { ITEM, ITEM_TYPES } from "@upclass/shared/data/items.ts";
import { dropOdds } from "@upclass/shared/rules/combat.ts";
import { BREW_MAX_QTY, POTION_RECIPES } from "@upclass/shared/data/recipes.ts";
import { SLIME_LEAF } from "@upclass/shared/data/slime.ts";
import { PUFFCAP, SPROUT_BUN, PEBBLE_CRAB, ACORN_BEETLE, ROOKIE_GOBLIN } from "@upclass/shared/data/youngleaf.ts";
import type { BagLine } from "../view/renderer.ts";
import { chanceText } from "../logic/bag-v88.ts";
import type { CartSource } from "../logic/shop-cart.ts";
import { itemIcon } from "./item-icon.ts";
import { formatCount } from "../art/hud/hud-math.ts";
import { el } from "./town-panels.ts";
import { keepTyping, qtyInput } from "./qty-input.ts";
import { TouchShopBar } from "./touch-shop-bar.ts";
import { touchMode } from "../logic/touch-mode.ts";
import "./prim-shop.css";

const name = (id: string) => ITEM_TYPES[id]?.name ?? id;
const monsters = [SLIME_LEAF, PUFFCAP, SPROUT_BUN, PEBBLE_CRAB, ACORN_BEETLE, ROOKIE_GOBLIN];
const notes: Record<string, string> = {
  [ITEM.hpPotionS]: "เติมเลือดระหว่างล่า เหมาะสำหรับนักผจญภัยที่เพิ่งเริ่มออกเดินทาง",
  [ITEM.hpPotionM]: "เหมาะเมื่อเสียเลือดมากระหว่างต่อสู้ ฟื้นได้ไม่เกิน HP สูงสุด",
  [ITEM.hpPotionL]: "พกไว้รับมือศัตรูที่โจมตีหนัก ฟื้นได้ไม่เกิน HP สูงสุด",
  [ITEM.mpPotionS]: "เติมมานาระหว่างต่อสู้ ลากขวดยาจากกระเป๋าไปวางบนแถบลัดเพื่อใช้ได้ทันที",
  [ITEM.mpPotionM]: "เหมาะกับการใช้สกิลต่อเนื่อง ฟื้นได้ไม่เกิน MP สูงสุด",
  [ITEM.mpPotionL]: "ใช้เมื่อมานาใกล้หมดและต้องร่ายสกิลต่อ ฟื้นได้ไม่เกิน MP สูงสุด",
  [ITEM.dawnDrop]: "พกติดกระเป๋าไว้ ล้มเมื่อไรใช้ลุกขึ้นตรงนั้นได้ทันที เลือดและมานาเต็ม",
  [ITEM.skillResetTicket]: "คืนแต้มสกิลที่ครูนาเดีย ใช้ 1 ใบหลังเลเวล 30",
  [ITEM.statResetCard]: "คืนแต้มสเตตัสทั้งหมด ใช้ 1 ใบจากกระเป๋า",
};

function text(parent: HTMLElement, label: string, cls = "", tag: "b" | "small" | "span" | "strong" = "span") {
  const node = el(tag, cls, parent);
  node.textContent = label;
  return node;
}

function button(parent: HTMLElement, label: string, cls: string, click: () => void, disabled = false) {
  const b = el("button", cls, parent);
  b.type = "button";
  b.textContent = label;
  b.disabled = disabled;
  b.addEventListener("click", click);
  return b;
}

function stepper(parent: HTMLElement, key: string, qty: number, max: number, set: (n: number) => void) {
  const row = el("div", "prim-step", parent);
  button(row, "−", "", () => set(qty - 1), qty <= 1).ariaLabel = "ลดจำนวน";
  // (G8.39) ตัวเลขคลิกแล้วพิมพ์ได้
  qtyInput(row, { key, className: "prim-qty", value: qty, max, label: "พิมพ์จำนวน", disabled: max < 1, set });
  button(row, "+", "", () => set(qty + 1), qty >= max).ariaLabel = "เพิ่มจำนวน";
}

/** ผลของยาแบบสั้น (การ์ดและแถบล่างจอมือถือ) · ไม่ใช่ยา = ว่าง */
export function effectText(id: string): string {
  const def = consumableOf(id);
  return def ? `${def.mp ? "MP" : "HP"} +${def.mp ?? def.heal}` : "";
}

export function potionEffect(parent: HTMLElement, id: string, full = false) {
  const def = consumableOf(id);
  if (!def) return;
  const label = def.mp ? "MP" : "HP";
  const amount = def.mp ?? def.heal;
  text(parent, full ? `ฟื้นฟู ${label} ${amount} หน่วยทันที` : `${label} +${amount}`, def.mp ? "prim-blue" : "prim-red", "strong");
  if (full) text(parent, `ใช้ซ้ำได้ทุก ${def.cooldownMs / 1000} วินาที`, "", "small");
}

function info(parent: HTMLElement, id: string) {
  const box = el("div", "prim-info", parent);
  itemIcon(id, el("div", "prim-orb", box), 80);
  const desc = el("div", "", box);
  text(desc, name(id), "", "b");
  potionEffect(desc, id, true);
  return box;
}

export function buyDetails(parent: HTMLElement, s: CartSource, qty: number, max: number, update: (n: number) => void, add: () => void) {
  const price = el("div", "prim-price", info(parent, s.itemTypeId));
  text(price, consumableOf(s.itemTypeId) ? "ราคาต่อขวด" : "ราคาต่อชิ้น", "", "small");
  const cost = el("div", "prim-row", price);
  itemIcon(ITEM.coin, cost, 20);
  text(cost, formatCount(s.price ?? 0), "", "b");
  text(el("div", "prim-desc", parent), notes[s.itemTypeId] ?? "");
  const row = el("div", "prim-actions", parent);
  stepper(row, "buy-" + s.key, qty, max, update);
  const action = button(row, "เพิ่มลงตะกร้า", "prim-btn gold prim-add", add, qty > max);
  itemIcon(ITEM.coin, action, 21);
  text(action, formatCount((s.price ?? 0) * qty));
}

export class PrimBrew {
  private selected:WorkshopRecipe = POTION_RECIPES[0]!;
  private qty = 1;
  private modal?: HTMLElement;
  private opener?: HTMLElement;
  readonly panel: HTMLElement;
  readonly nav: HTMLElement;
  private readonly shopBtn: HTMLButtonElement;
  private readonly brewBtn: HTMLButtonElement;
  /** (G15.57) จอสัมผัส: แถบล่างของหน้าปรุงยา (จำนวนและปุ่มปรุงเห็นตลอด) · รายละเอียดวัตถุดิบอยู่ในแผ่นที่กาง */
  private readonly bar: TouchShopBar | undefined;
  private act: { set(n: number): void; max(): void; go(): void } | undefined;

  constructor(private readonly host: HTMLElement, switchTab: (brew: boolean) => void) {
    this.nav = el("div", "prim-nav", host);
    this.panel = el("div", "prim-brew", host);
    this.shopBtn = button(this.nav, "", "d2-btn", () => switchTab(false));
    // (G9.80 ต่อ 2) ร้านสร้างพร้อมฉาก (ปิดอยู่): ไอคอนแท็บรอภาพในจอแรกครบ · ระหว่างรอเห็นชื่อแท็บ
    itemIcon(ITEM.hpPotionM, this.shopBtn, 28, "", undefined, true);
    text(this.shopBtn, "ของใช้");
    this.brewBtn = button(this.nav, "", "d2-btn", () => switchTab(true));
    itemIcon(ITEM.hibiscus, this.brewBtn, 26, "", undefined, true);
    text(this.brewBtn, WORKSHOP.length>POTION_RECIPES.length?"คราฟต์":"ปรุงยา");
    if (touchMode()) {
      const go = button(host, "", "prim-btn gold", () => this.act?.go());
      this.bar = new TouchShopBar(host, { className: "prim-foot", key: "brew-bar", go, set: (n) => this.act?.set(n) });
      this.bar.extra.textContent = "สูงสุด";
      this.bar.extra.addEventListener("click", () => this.act?.max());
    }
    this.show(false, false);
  }

  show(prim: boolean, brew: boolean) {
    this.nav.hidden = !prim;
    this.panel.hidden = !brew;
    if (this.bar) this.bar.node.hidden = !brew;
    this.shopBtn.classList.toggle("on", !brew);
    this.brewBtn.classList.toggle("on", brew);
    this.shopBtn.setAttribute("aria-pressed", String(!brew));
    this.brewBtn.setAttribute("aria-pressed", String(brew));
    if (!brew) this.dismiss();
  }

  reset() {
    this.dismiss();
    this.selected = POTION_RECIPES[0]!;
    this.qty = 1;
    this.panel.replaceChildren();
  }

  dismiss() {
    if (!this.modal) return this.bar?.close() ?? false;
    this.modal.remove();
    this.modal = undefined;
    this.opener?.focus({ preventScroll: true });
    return true;
  }

  private sources(id: string, have: number, opener: HTMLElement) {
    this.opener = opener;
    const shade = this.modal = el("div", "prim-shade", this.host);
    const dialog = el("div", "prim-dialog", shade);
    dialog.setAttribute("role", "dialog");
    dialog.setAttribute("aria-label", "แหล่งวัตถุดิบ");
    dialog.setAttribute("aria-modal", "true");
    const header = el("header", "prim-flex", dialog);
    text(header, "แหล่งวัตถุดิบ");
    const close = button(header, "×", "d2-btn", () => this.dismiss());
    close.ariaLabel = "ปิด";
    const head = el("div", "prim-row", dialog);
    itemIcon(id, head, 66);
    const desc = el("div", "", head);
    text(desc, name(id), "prim-sub", "b");
    text(desc, `มีพร้อมใช้ ${have} ชิ้น`, "", "small");
    const title = el("div", "prim-flex", dialog);
    const amber=id.startsWith("ag-"), mill=id.startsWith("wb-"), camp=id.startsWith("cc-"), tower=id.startsWith("wt-");
    text(title, amber?"ป่ารากอำพัน":mill?"กังหันกลางผา":camp?"ค่ายกระโจม":tower?"หอคอย":"ทุ่งใบอ่อน", "", "b");
    text(title, "โอกาสดรอป", "", "small");
    (amber?amberMobs:mill?millMobs:camp?campMobs:tower?towerMobs:monsters).forEach((mon, index) => {
      const odds = dropOdds(fieldDrops(amber?"amber-root-01":mill?"windmill-bluff-01":camp?"caravan-camp-01":tower?"watchtower-01":"meadow-01",mon), mon.level).get(id);
      if (odds === undefined) return;
      const row = el("div", "prim-row prim-tile", dialog);
      const icon = el("div", "prim-mon", row);
      if(camp)icon.style.backgroundImage="url("+new URL("../../../../data/Monster/caravan-camp-v1/field-review/atlas.png",import.meta.url).href+")";
      if(amber)icon.style.backgroundImage="url("+new URL("../../../../data/Monster/amber-grove-v1/field-review/atlas.png",import.meta.url).href+")";
      if(mill)icon.style.backgroundImage="url("+new URL("../../../../data/Monster/windmill-bluff-v1/field-review/atlas.png",import.meta.url).href+")";
      if(tower)icon.style.backgroundImage="url("+new URL("../../../../data/Monster/watchtower-v1/field-review/atlas.png",import.meta.url).href+")";
      icon.style.backgroundPosition = `${(index % 3) * 50}% ${index < 3 ? 0 : 100}%`;
      const labels = el("div", "", row);
      text(labels, mon.name, "", "b");
      text(labels, `Lv. ${mon.level}${camp||mill||amber?"–"+Math.max(...(amber?AMBER_TYPES:mill?MILL_TYPES:CAMP_TYPES).filter(t=>t.codexKey===mon.codexKey).map(t=>t.level!)):""} · ครั้งละ 1 ชิ้น`, "", "small");
      text(row, chanceText(odds), "prim-tag", "b");
    });
    const back = button(dialog, "กลับ", "prim-btn gold", () => this.dismiss());
    shade.onclick = e => { if (e.target === shade) this.dismiss(); };
    dialog.onkeydown = e => {
      if (e.key === "Tab") {
        e.preventDefault();
        (document.activeElement === close ? back : close).focus();
      }
    };
    close.focus({ preventScroll: true });
  }

  render(bag: readonly BagLine[], wallet:number, query: string, enabled: boolean, submit: (id: string, n: number) => void) {
    const have = (id: string) => bag.reduce((n, line) => n + (line.itemTypeId === id && !line.locked ? line.qty : 0), 0);
    const max = (recipe: WorkshopRecipe) => craftable(recipe, wallet, have, BREW_MAX_QTY);
    const redraw = () => keepTyping(this.panel, () => this.render(bag, wallet, query, enabled, submit));
    const results = WORKSHOP.filter(r => [r, ...r.ingredients].some(i => name(i.itemTypeId).includes(query.trim())));
    const top = this.panel.querySelector(".prim-scroll")?.scrollTop ?? 0;
    this.panel.replaceChildren();
    this.bar?.sheet.replaceChildren();
    this.act = undefined;
    const left = el("section", "", this.panel);
    const heading = el("div", "prim-flex", left);
    text(heading, WORKSHOP.length>POTION_RECIPES.length?"ปรุงยาและแลกอุปกรณ์":"สูตรยาทุ่งใบอ่อน", "prim-sub", "b");
    text(heading, `${results.length} สูตร`, "", "small");
    const list = el("div", "prim-scroll", left);
    list.tabIndex = 0;
    if (!results.length) {
      text(list, "ไม่พบสูตร");
      if (this.bar) {
        this.bar.show({ name: "ไม่พบสูตร", qty: 1, max: 0, total: "0", note: "", sheet: false, extraOff: true });
        this.bar.go("วัตถุดิบไม่พอ", true);
      }
      return;
    }
    if (!results.includes(this.selected)) {
      this.selected = results[0]!;
      this.qty = 1;
    }
    const material = (parent: HTMLElement, id: string) => {
      const btn = button(parent, "", "prim-mat", () => this.sources(id, have(id), btn));
      btn.title = "ดูแหล่งวัตถุดิบ · " + name(id);
      return btn;
    };
    for (const recipe of results) {
      const tile = el("div", "prim-tile prim-recipe" + (this.selected === recipe ? " on" : ""), list);
      const pick = button(tile, "", "prim-row prim-pick", () => {
        this.selected = recipe;
        this.qty = 1;
        redraw();
      });
      itemIcon(recipe.itemTypeId, pick, 66);
      const detail = el("div", "", pick);
      text(detail, name(recipe.itemTypeId), "", "b");
      if(recipe.fee===0)text(detail,"Lv.20 · แลกเศษแกน · สุ่มเกรด","","small");
      else if(recipe.fee)text(detail,(recipe.itemTypeId.startsWith("ag-")?"Lv.40":recipe.itemTypeId.startsWith("wb-")?"Lv.35":recipe.itemTypeId.startsWith("cc-")?"Lv.30":"Lv.25")+" · "+recipe.fee+" เหรียญ","","small");
      else potionEffect(detail, recipe.itemTypeId);
      const available = max(recipe);
      text(pick, recipe.fee!==undefined?(available?"พร้อมคราฟต์":wallet<recipe.fee?"เหรียญไม่พอ":"วัตถุดิบไม่พอ"):available ? `ปรุงได้ ${available} ขวด` : "วัตถุดิบไม่พอ", available ? "prim-tag" : "prim-tag short");
      const chips = el("div", "prim-row", tile);
      for (const m of recipe.ingredients) {
        const chip = material(chips, m.itemTypeId);
        itemIcon(m.itemTypeId, chip, 36);
        text(chip, name(m.itemTypeId));
        text(chip, "×" + m.qty, "", "b");
      }
    }
    list.scrollTop = top;
    text(left, "ทุกสูตรใช้วัตถุดิบจากกระเป๋าเดียวกัน ยกเว้นกองที่ล็อกไว้", "", "b");
    text(left, "กดรูปหรือชื่อวัตถุดิบเพื่อดูแหล่งที่หาได้", "", "small");

    const right = el("section", "prim-craft", this.bar?.sheet ?? this.panel);
    const recipe = this.selected;
    const available = max(recipe);
    this.qty = Math.max(1, Math.min(this.qty, available));
    const amount = this.qty;
    const gear=recipe.fee!==undefined;
    text(right, recipe.fee===0?"Lv.20 · สุ่มเกรดและออปชัน":gear?"อุปกรณ์ "+(recipe.itemTypeId.startsWith("ag-")?"Lv.40":recipe.itemTypeId.startsWith("wb-")?"Lv.35":recipe.itemTypeId.startsWith("cc-")?"Lv.30":"Lv.25")+" · เกรดธรรมดา":"ยาที่จะปรุง", "prim-sub", "b");
    info(el("div", "prim-tile", right), recipe.itemTypeId);
    const set = (qty: number) => { this.qty = qty; redraw(); };
    if (!this.bar) {
      const row = el("div", "prim-flex", right);
      text(row, gear?"จำนวนที่คราฟต์":"จำนวนที่ปรุง", "", "b");
      stepper(row, "brew-" + recipe.itemTypeId, amount, available, set);
      button(row, "สูงสุด", "prim-btn", () => set(available), !available);
    }
    const title = el("div", "prim-flex", right);
    text(title, gear?"วัตถุดิบสำหรับ 1 ชิ้น":`วัตถุดิบสำหรับ ${amount} ขวด`, "", "b");
    text(title, "มี / ใช้", "", "small");
    for (const m of recipe.ingredients) {
      const id = m.itemTypeId;
      const chip = material(right, id);
      itemIcon(id, chip, 45);
      const detail = el("div", "", chip);
      text(detail, name(id));
      const need = m.qty * amount;
      const leftOver = have(id) - need;
      text(detail, leftOver < 0 ? `ขาดอีก ${-leftOver} ชิ้น` : `คงเหลือ ${leftOver} ชิ้น`, leftOver < 0 ? "prim-red" : "", "small");
      text(chip, `${have(id)} / ${need}`, "", "b");
    }
    const summary = el("div", "prim-total", right);
    for (const [label, value] of [["ผลลัพธ์", recipe.fee===0?"1 ชิ้น · สุ่มเกรด":gear?"1 ชิ้น · ไม่มีออปชัน":`${amount} ขวด`], [gear?"ค่าแรง":"ค่าปรุง", gear?recipe.fee+" เหรียญ":"ฟรี"]] as const) {
      const line = el("div", "prim-flex", summary);
      text(line, label);
      text(line, value, "", "b");
    }
    const label = recipe.fee!==undefined?(available?"คราฟต์ 1 ชิ้น":wallet<recipe.fee?"เหรียญไม่พอ":"วัตถุดิบไม่พอ"):available ? `ปรุงยา ${amount} ขวด` : "วัตถุดิบไม่พอ";
    if (this.bar) {
      this.act = { set, max: () => set(available), go: () => submit(recipeKey(recipe), amount) };
      const lacking = recipe.ingredients.some(m => have(m.itemTypeId) < m.qty * amount);
      this.bar.show({
        itemTypeId: recipe.itemTypeId,
        name: name(recipe.itemTypeId),
        sub: recipe.fee===0?"สุ่มเกรดและออปชัน":gear ? "เกรดธรรมดา" : [effectText(recipe.itemTypeId), available ? `ปรุงได้ ${available} ขวด` : ""].filter(Boolean).join(" · "),
        qty: amount,
        max: available,
        total: recipe.fee ? String(recipe.fee) : "ฟรี",
        free: !recipe.fee,
        note: "วัตถุดิบ",
        warn: lacking,
        sheet: true,
        extraOff: amount >= available,
      });
      this.bar.go(label, !available || !enabled);
      return;
    }
    button(right, label, "prim-btn gold", () => submit(recipeKey(recipe), amount), !available || !enabled);
  }
}

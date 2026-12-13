// หน้าต่างของ HUD: กระเป๋า ร้านรับซื้อ และตั้งค่า · เจ้าของไฟล์: ลูกทีม ค (r8 13 ธ.ค.)
// ไม่มีภาพใหม่: ใช้กรอบกระดานภารกิจ (quest-board.png) แถว (quest-row.png) ปุ่ม (next*.png) และปุ่มปิด (close.png) ของชุด v71
// กับไอคอนจาก icons.png ของ HUD V34 · หน้าตาเดียวกับกระดานภารกิจที่เจ้าของอนุมัติ (คลาส tboard-*)
// แสดงอย่างเดียว ค่าทุกตัวมาจากเซิร์ฟเวอร์ผ่านฉาก ปุ่มขายแค่เรียก onSell ให้ฉากส่งคำขอ
import { ITEM } from "@upclass/shared/data/items.ts";
import { HUD_ASSETS, iconBackground } from "../art/hud/assets.ts";
import { formatCount, HUD_PERCENT } from "../art/hud/hud-math.ts";
import { ICON } from "../art/hud/paint.ts";
import { makeLootPainters } from "../art/world/codex/painters.js";
import { borderImage, QUEST_UI, questArt } from "../art/ui/v71-art.ts";
import { BUY_STEPS, buyRows, canBuy, type BuyRow } from "../logic/potion.ts";
import { canSell, shopRows, type ShopRow } from "../logic/shop.ts";
import { TH } from "../logic/text-th.ts";
import type { BagLine, ShopView } from "../view/renderer.ts";
import { closeButton, el, ensurePanelStyle, keepFromGame } from "./town-panels.ts";

const STYLE_ID = "upclass-hud-windows-style";

/** ไอคอนจาก icons.png ของ HUD (แบบพื้นหลัง CSS เหมือนการ์ดเควสของ Codex) */
function iconNode(index: number, className: string, parent?: HTMLElement): HTMLElement {
  const i = el("i", `hwin-ico ${className}`, parent);
  i.style.backgroundPosition = iconBackground(index);
  i.setAttribute("aria-hidden", "true");
  return i;
}

/**
 * (หัวหน้าเพิ่ม 13 ธ.ค. ร้านยา) ไอคอนที่เจ้าของอนุมัติแล้ว (art/final/items-v93 · อนุมัติเฉพาะภาพ)
 * คัดไว้ที่ public/art/v93/items/ · sha256 ตรวจกับ manifest ใน test/potion-icon.test.ts
 */
export const ITEM_ICON_FILES: Readonly<Record<string, string>> = {
  [ITEM.hpPotionS]: "art/v93/items/hp-s.png",
};

/** ไอคอนของไอเทม: เหรียญใช้ช่อง 9 ของ icons.png · ยา HP ใช้ภาพ V93 · วุ้นและของอื่นวาดด้วยไอคอนของตกของ Codex (loot icon 0) แบบเดียวกับบนพื้น */
function itemIcon(itemTypeId: string, parent: HTMLElement): HTMLElement {
  if (itemTypeId === ITEM.coin) return iconNode(ICON.coin, "hwin-item", parent);
  const file = Object.hasOwn(ITEM_ICON_FILES, itemTypeId) ? ITEM_ICON_FILES[itemTypeId] : undefined;
  if (file) {
    const img = el("img", "hwin-item", parent);
    img.src = `${import.meta.env?.BASE_URL ?? "/"}${file}`;
    img.alt = "";
    img.draggable = false;
    img.setAttribute("aria-hidden", "true");
    return img;
  }
  const c = el("canvas", "hwin-item", parent);
  const dpr = Math.min(3, globalThis.devicePixelRatio || 1);
  c.width = c.height = Math.round(36 * dpr);
  c.setAttribute("aria-hidden", "true");
  const ctx = c.getContext("2d");
  if (ctx) {
    ctx.scale(dpr, dpr);
    makeLootPainters(ctx, { checked: true }).icon(0, 18, 20, 0.95);
  }
  return c;
}

/** ปุ่มกรอบ next.png 3 สถานะ (ปกติ ชี้ กด) อักษรวางด้วยโค้ด */
function skinButton(parent: HTMLElement, text: string, onClick: () => void): HTMLButtonElement {
  const b = el("button", "hwin-btn v71-skin", parent);
  b.type = "button";
  b.textContent = text;
  b.style.setProperty("--skin", borderImage(questArt(QUEST_UI.next), QUEST_UI.next.nineSlice));
  b.style.setProperty("--skin-hover", borderImage(questArt(QUEST_UI.nextHover), QUEST_UI.nextHover.nineSlice));
  b.style.setProperty("--skin-pressed", borderImage(questArt(QUEST_UI.nextPressed), QUEST_UI.nextPressed.nineSlice));
  b.addEventListener("click", onClick);
  return b;
}

/** กรอบหน้าต่างแบบกระดานภารกิจ: หัว (ไอคอน ชื่อ ปุ่มปิด) เนื้อหา และแถบล่างสองฝั่ง */
abstract class HudWindow {
  protected readonly root: HTMLDivElement;
  protected readonly frame: HTMLElement;
  protected readonly titleEl: HTMLSpanElement;
  protected readonly body: HTMLDivElement;
  protected readonly noteLeft: HTMLSpanElement;
  protected readonly noteRight: HTMLSpanElement;
  /** เรียกครั้งเดียวเมื่อหน้าต่างปิด (Esc ปุ่มปิด คลิกพื้นหลัง หรือสั่งปิด) ให้เจ้าของล้างสถานะของตัวเอง */
  protected onClosed: (() => void) | undefined;
  private readonly onKey = (e: KeyboardEvent) => {
    if (e.key === "Escape" && this.isOpen) this.close();
  };

  constructor(host: HTMLElement, kind: string, icon: number, title: string) {
    ensurePanelStyle();
    ensureStyle();
    this.root = el("div", `tboard hwin hwin-${kind}`, host);
    this.root.hidden = true;
    keepFromGame(this.root);
    this.root.addEventListener("click", (e) => {
      if (e.target === this.root) this.close();
    });
    this.frame = el("section", "tboard-frame hwin-frame v71-skin", this.root);
    this.frame.setAttribute("role", "dialog");
    this.frame.style.setProperty("--skin", borderImage(questArt(QUEST_UI.board), QUEST_UI.board.nineSlice));
    const head = el("div", "tboard-head", this.frame);
    iconNode(icon, "hwin-head-ico", head);
    this.titleEl = el("span", "tboard-title", head);
    this.titleEl.textContent = title;
    this.frame.setAttribute("aria-label", title);
    closeButton(head, TH.town.close, () => this.close());
    this.body = el("div", "tboard-body hwin-body", this.frame);
    const foot = el("div", "tboard-note", this.frame);
    this.noteLeft = el("span", "", foot);
    this.noteRight = el("span", "", foot);
    this.noteRight.textContent = TH.r8.escClose;
  }

  get isOpen(): boolean {
    return !this.root.hidden;
  }

  protected show(): void {
    if (this.isOpen) return;
    this.root.hidden = false;
    document.addEventListener("keydown", this.onKey);
  }

  close(): void {
    if (!this.isOpen) return;
    this.root.hidden = true;
    document.removeEventListener("keydown", this.onKey);
    const done = this.onClosed;
    this.onClosed = undefined;
    done?.();
  }

  destroy(): void {
    document.removeEventListener("keydown", this.onKey);
    this.root.remove();
  }
}

/** แถวของ 1 ชนิด: ไอคอน ชื่อ จำนวน (และฝั่งขวาที่หน้าต่างเติมเอง) */
function itemRow(list: HTMLElement, itemTypeId: string, name: string, sub: string): HTMLElement {
  const row = el("div", "hwin-row v71-skin", list);
  row.style.setProperty("--skin", borderImage(questArt(QUEST_UI.row), QUEST_UI.row.nineSlice));
  row.dataset.item = itemTypeId;
  itemIcon(itemTypeId, row);
  const text = el("div", "hwin-text", row);
  el("b", "", text).textContent = name;
  el("span", "", text).textContent = sub;
  return row;
}

/** กระเป๋า: ของทุกชนิดที่เซิร์ฟเวอร์ยืนยัน (ไม่รวมเหรียญ เหรียญอยู่แถบล่าง) */
export class BagWindow extends HudWindow {
  private readonly list: HTMLDivElement;
  private lines: BagLine[] = [];
  private coins: number | undefined;

  constructor(host: HTMLElement) {
    super(host, "bag", ICON.bag, TH.r8.bagTitle);
    this.list = el("div", "tboard-list hwin-list", this.body);
  }

  open(): void {
    this.render();
    this.show();
  }

  setBag(lines: readonly BagLine[], coins: number | undefined): void {
    this.lines = [...lines];
    this.coins = coins;
    if (this.isOpen) this.render();
  }

  private render(): void {
    this.list.replaceChildren();
    const items = this.lines.filter((l) => l.itemTypeId !== ITEM.coin);
    for (const l of items) itemRow(this.list, l.itemTypeId ?? l.stackId, l.name, TH.r8.owned(formatCount(l.qty)));
    if (items.length === 0) el("p", "tboard-empty", this.list).textContent = TH.bagEmpty;
    this.noteLeft.replaceChildren();
    iconNode(ICON.coin, "hwin-note-ico", this.noteLeft);
    this.noteLeft.append(`${TH.hud.wallet} ${this.coins === undefined ? "—" : formatCount(this.coins)}`);
  }

  read(): { open: boolean; rows: Array<{ item: string; text: string }>; money: string } {
    return {
      open: this.isOpen,
      rows: [...this.list.querySelectorAll<HTMLElement>(".hwin-row")].map((r) => ({ item: r.dataset.item ?? "", text: r.textContent ?? "" })),
      money: this.noteLeft.textContent ?? "",
    };
  }
}

/** ร้านรับซื้อ: ราคาจากร้าน (เซิร์ฟเวอร์) + ของในกระเป๋า · กดขายแล้วรอผลจากเซิร์ฟเวอร์ ปุ่มขายปิดระหว่างรอ */
export class ShopWindow extends HudWindow {
  private readonly list: HTMLDivElement;
  private view: ShopView | undefined;
  private onSell: ((itemTypeId: string, qty: number) => void) | undefined;
  private lines: BagLine[] = [];
  private coins: number | undefined;
  private rows: ShopRow[] = [];
  /** (ร้านยา) แท็บขาย/ซื้อ · แถบแท็บซ่อนเมื่อร้านไม่มีสินค้า (stock ว่าง) */
  private readonly hint: HTMLElement;
  private readonly tabs: HTMLDivElement;
  private readonly tabButtons: Record<"sell" | "buy", HTMLButtonElement>;
  private tab: "sell" | "buy" = "sell";
  private onBuy: ((itemTypeId: string, qty: number) => void) | undefined;
  private buys: BuyRow[] = [];

  constructor(
    host: HTMLElement,
    private readonly nameOf: (itemTypeId: string) => string,
  ) {
    super(host, "shop", ICON.market, TH.r8.shopTitle);
    this.hint = el("h3", "", this.body);
    this.hint.textContent = TH.r8.shopHint;
    this.tabs = el("div", "hwin-tabs", this.body);
    this.tabButtons = {
      sell: skinButton(this.tabs, TH.potion.tabSell, () => this.showTab("sell")),
      buy: skinButton(this.tabs, TH.potion.tabBuy, () => this.showTab("buy")),
    };
    this.tabButtons.sell.dataset.tab = "sell";
    this.tabButtons.buy.dataset.tab = "buy";
    this.list = el("div", "tboard-list hwin-list", this.body);
  }

  /** (ร้านยา) กดซื้อ = handler (ฉากส่งคำขอเอง) */
  setOnBuy(handler: (itemTypeId: string, qty: number) => void): void {
    this.onBuy = handler;
  }

  private showTab(tab: "sell" | "buy"): void {
    this.tab = tab;
    this.render();
  }

  get npcId(): string | undefined {
    return this.isOpen ? this.view?.npcId : undefined;
  }

  open(view: ShopView, onSell: (itemTypeId: string, qty: number) => void, onClose?: () => void): void {
    this.view = { ...view, offers: [...view.offers] };
    this.tab = "sell";
    this.onSell = onSell;
    this.onClosed = onClose;
    this.titleEl.textContent = view.title || TH.r8.shopTitle;
    this.render();
    this.show();
  }

  update(view: ShopView): void {
    this.view = { ...view, offers: [...view.offers] };
    if (this.isOpen) this.render();
  }

  setBag(lines: readonly BagLine[], coins: number | undefined): void {
    this.lines = [...lines];
    this.coins = coins;
    if (this.isOpen) this.render();
  }

  private render(): void {
    const v = this.view;
    if (!v) return;
    const hasStock = (v.stock?.length ?? 0) > 0;
    this.tabs.hidden = !hasStock;
    if (!hasStock) this.tab = "sell";
    this.tabButtons.sell.classList.toggle("is-on", this.tab === "sell");
    this.tabButtons.buy.classList.toggle("is-on", this.tab === "buy");
    if (this.tab === "buy") return this.renderBuy(v);
    this.hint.textContent = TH.r8.shopHint;
    this.rows = shopRows(v.offers, this.lines, ITEM.coin, this.nameOf);
    this.list.replaceChildren();
    for (const r of this.rows) {
      const row = itemRow(this.list, r.itemTypeId, r.name, TH.r8.owned(formatCount(r.owned)));
      const side = el("div", "hwin-side", row);
      if (r.price === undefined) {
        el("small", "hwin-dim", side).textContent = TH.r8.notBuying;
        continue;
      }
      el("strong", "hwin-price", side).textContent = TH.r8.priceEach(formatCount(r.price));
      const one = skinButton(side, TH.r8.sellOne, () => this.sell(r.itemTypeId, 1));
      const all = skinButton(side, TH.r8.sellAll, () => this.sell(r.itemTypeId, this.ownedOf(r.itemTypeId)));
      one.disabled = !canSell(r, 1, v.pending);
      all.disabled = !canSell(r, r.owned, v.pending);
      one.dataset.sell = "1";
      all.dataset.sell = "all";
    }
    if (this.rows.length === 0) el("p", "tboard-empty", this.list).textContent = v.offers.length === 0 ? TH.r8.noOffers : TH.bagEmpty;
    this.noteLeft.replaceChildren();
    iconNode(ICON.coin, "hwin-note-ico", this.noteLeft);
    this.noteLeft.append(`${TH.hud.wallet} ${this.coins === undefined ? "—" : formatCount(this.coins)}`);
    this.noteRight.textContent = v.pending ? TH.r8.selling : TH.r8.escClose;
  }

  /** (ร้านยา) แท็บซื้อ: สินค้าและราคาจากเซิร์ฟเวอร์ · ปุ่มซื้อ 1 และซื้อเพดาน · เงินไม่พอหรือมีคำขอค้าง = กดไม่ได้ */
  private renderBuy(v: ShopView): void {
    this.hint.textContent = TH.potion.buyHint;
    this.buys = buyRows(v.stock ?? [], this.lines, this.nameOf);
    this.list.replaceChildren();
    const pending = v.buyPending ?? false;
    for (const r of this.buys) {
      const row = itemRow(this.list, r.itemTypeId, r.name, TH.r8.owned(formatCount(r.owned)));
      const side = el("div", "hwin-side", row);
      el("strong", "hwin-price", side).textContent = TH.r8.priceEach(formatCount(r.price));
      for (const qty of BUY_STEPS) {
        const b = skinButton(side, TH.potion.buyQty(qty), () => this.buy(r.itemTypeId, qty));
        b.disabled = !canBuy(r, qty, this.coins, pending);
        b.dataset.buy = String(qty);
      }
    }
    if (this.buys.length === 0) el("p", "tboard-empty", this.list).textContent = TH.potion.noStock;
    this.noteLeft.replaceChildren();
    iconNode(ICON.coin, "hwin-note-ico", this.noteLeft);
    this.noteLeft.append(`${TH.hud.wallet} ${this.coins === undefined ? "—" : formatCount(this.coins)}`);
    this.noteRight.textContent = pending ? TH.potion.buying : TH.r8.escClose;
  }

  private buy(itemTypeId: string, qty: number): void {
    const r = this.buys.find((x) => x.itemTypeId === itemTypeId);
    if (!r || !this.view || !canBuy(r, qty, this.coins, this.view.buyPending ?? false)) return;
    this.onBuy?.(itemTypeId, qty);
  }

  /** (ร้านยา) สถานะแท็บซื้อสำหรับสคริปต์ทดสอบ */
  readBuy(): { tab: "sell" | "buy"; tabsShown: boolean; pending: boolean; rows: Array<{ item: string; owned: number; price: number; icon: string; buttons: Record<string, boolean> }> } {
    return {
      tab: this.tab,
      tabsShown: !this.tabs.hidden,
      pending: this.view?.buyPending ?? false,
      rows: this.tab !== "buy" ? [] : this.buys.map((r) => {
        const node = this.list.querySelector<HTMLElement>(`.hwin-row[data-item="${CSS.escape(r.itemTypeId)}"]`);
        const buttons: Record<string, boolean> = {};
        for (const b of node?.querySelectorAll<HTMLButtonElement>("[data-buy]") ?? []) buttons[b.dataset.buy!] = !b.disabled;
        const icon = node?.querySelector<HTMLImageElement>("img.hwin-item");
        return { item: r.itemTypeId, owned: r.owned, price: r.price, icon: icon ? `${icon.naturalWidth}x${icon.naturalHeight}` : "", buttons };
      }),
    };
  }

  private ownedOf(itemTypeId: string): number {
    return this.rows.find((r) => r.itemTypeId === itemTypeId)?.owned ?? 0;
  }

  private sell(itemTypeId: string, qty: number): void {
    const r = this.rows.find((x) => x.itemTypeId === itemTypeId);
    if (!r || !this.view || !canSell(r, qty, this.view.pending)) return;
    this.onSell?.(itemTypeId, qty);
  }

  read(): { open: boolean; npcId?: string; pending: boolean; rows: Array<{ item: string; owned: number; price?: number; sellOne: boolean; sellAll: boolean }>; money: string } {
    return {
      open: this.isOpen,
      ...(this.view ? { npcId: this.view.npcId } : {}),
      pending: this.view?.pending ?? false,
      rows: this.rows.map((r) => {
        const node = this.list.querySelector<HTMLElement>(`.hwin-row[data-item="${CSS.escape(r.itemTypeId)}"]`);
        const btn = (k: string) => node?.querySelector<HTMLButtonElement>(`[data-sell="${k}"]`);
        return { item: r.itemTypeId, owned: r.owned, ...(r.price !== undefined ? { price: r.price } : {}), sellOne: btn("1")?.disabled === false, sellAll: btn("all")?.disabled === false };
      }),
      money: this.noteLeft.textContent ?? "",
    };
  }
}

/** ตั้งค่า: ขนาด HUD 75–110% (ค่าเริ่ม 85%) เก็บในเครื่องนี้ ไม่มีอย่างอื่น */
export class SettingsWindow extends HudWindow {
  private readonly range: HTMLInputElement;
  private readonly output: HTMLOutputElement;

  constructor(
    host: HTMLElement,
    private readonly get: () => number,
    private readonly set: (percent: number) => void,
  ) {
    super(host, "settings", ICON.settings, TH.r8.settingsTitle);
    const list = el("div", "tboard-list hwin-list", this.body);
    const row = el("label", "hwin-row hwin-setting v71-skin", list);
    row.style.setProperty("--skin", borderImage(questArt(QUEST_UI.row), QUEST_UI.row.nineSlice));
    el("b", "", row).textContent = TH.r8.hudSize;
    this.range = el("input", "hwin-range", row);
    Object.assign(this.range, { type: "range", min: String(HUD_PERCENT.min), max: String(HUD_PERCENT.max), step: "5" });
    this.range.setAttribute("aria-label", TH.r8.hudSize);
    this.output = el("output", "hwin-out", row);
    skinButton(row, TH.r8.reset, () => this.apply(HUD_PERCENT.default));
    this.range.addEventListener("input", () => this.apply(Number(this.range.value)));
    this.noteLeft.textContent = TH.r8.savedHere;
  }

  open(): void {
    this.sync();
    this.show();
  }

  private apply(p: number): void {
    this.set(p);
    this.sync();
  }

  private sync(): void {
    const p = this.get();
    this.range.value = String(p);
    this.output.textContent = `${p}%`;
  }

  read(): { open: boolean; value: number } {
    return { open: this.isOpen, value: Number(this.range.value) };
  }
}

function ensureStyle(): void {
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = `
.hwin-ico{display:inline-block;flex:none;background:url("${HUD_ASSETS.icons.url}") 0 0/500% 500% no-repeat}
.hwin-head-ico{width:36px;height:36px}
.hwin-note-ico{width:20px;height:20px;margin-right:6px;vertical-align:-4px}
.hwin .tboard-note span:first-child{display:flex;align-items:center}
.hwin-body{text-align:left}
.hwin-list{max-height:100%;padding:0 2px 6px}
.hwin-row{min-height:60px;display:flex;align-items:center;gap:12px;padding:7px 14px;filter:drop-shadow(0 2px 1px #3e2a121f)}
.hwin-item{width:36px;height:36px;flex:none}
img.hwin-item{object-fit:contain}
.hwin-tabs{display:flex;gap:8px;margin:0 0 8px}
.hwin-tabs[hidden]{display:none}
.hwin-tabs .hwin-btn.is-on{color:#205738;text-decoration:underline;text-underline-offset:4px}
.hwin-text{display:flex;flex-direction:column;min-width:0;flex:1}
.hwin-text b{font-weight:600;font-size:17px;color:#173c36;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.hwin-text span{font-size:15px;color:#39291f}
.hwin-side{display:flex;align-items:center;gap:8px;margin-left:auto;flex:none}
.hwin-price{font-weight:600;font-size:15px;color:#205738;white-space:nowrap}
.hwin-dim{font-size:14px;color:#7a6650}
.hwin-btn{cursor:pointer;border:0;background:none;padding:0 12px;min-width:84px;height:40px;display:grid;place-items:center;font:600 15px Prompt,Tahoma,sans-serif;color:#39291f;white-space:nowrap;filter:drop-shadow(0 2px 1px #421e162f)}
.hwin-btn:hover:not(:disabled)::before{border-image:var(--skin-hover)}
.hwin-btn:active:not(:disabled)::before{border-image:var(--skin-pressed)}
.hwin-btn:active:not(:disabled){transform:translateY(1px)}
.hwin-btn:disabled{cursor:default;opacity:.45}
.hwin-btn:focus-visible{outline:3px solid #ffda80;outline-offset:3px;border-radius:8px}
.hwin-setting{cursor:default}
.hwin-setting b{font-weight:600;font-size:17px;color:#173c36;white-space:nowrap}
.hwin-range{flex:1;min-width:80px;accent-color:#2f7d61;cursor:pointer}
.hwin-out{min-width:48px;text-align:right;font-weight:600;color:#205738}
@media (max-width:670px){.hwin-btn{min-width:64px;padding:0 8px;font-size:13px}.hwin-price{font-size:13px}.hwin-item{width:28px;height:28px}}
`;
  document.head.append(style);
}

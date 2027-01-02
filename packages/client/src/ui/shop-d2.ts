import { touchMode } from "../logic/touch-mode.ts";
import { smoothPanels } from "./panel-surface.ts";
import { fitNames } from "./fit-names.ts";
import { paintQuality } from "./gear-quality.ts";
import { BronForge } from "./bron-forge.ts";
import { bronHeader, bronGroup } from "./bron-shop.ts";
// ร้านค้า D2 และกระเป๋าแบบ D2 · เจ้าของไฟล์: ลูกทีม ค (รอบ 11 · 13 ธ.ค. 2026)
// แบบที่เจ้าของเลือก: coord/visual-handoff-v86.md + coord/screens-v86/D2-{sell,buy,buyback}.png (สาขา codex/visual-team-v71)
// ภาพทุกชิ้นมาจากชุดที่อนุมัติ (public/art/v86/shop · v71/quest · v62/hud/icons.png) ตัวอักษร ตัวเลข และพื้นที่กดวางด้วยโค้ด
// ตำแหน่งทุกตัวเป็นหน่วยผัง 1440 × 810 (ทั้งจอปรับสเกลด้วย d2Fit) คัดจาก manifest.panels และวัดจากภาพอ้างอิง 1920 × 1080 (÷ 4/3)
// หน้าต่างแสดงอย่างเดียว: ของ เงิน ราคา รายการซื้อคืน และผลการขาย มาจากเซิร์ฟเวอร์ผ่านฉาก · ปุ่มยืนยันเรียก ShopActions ให้ฉากส่งคำขอ
// คลิกขวา การลาก ล้อเมาส์ และปุ่มคีย์บอร์ดในหน้าต่าง ไม่ส่งต่อไปเดิน/ซูมกล้อง/บังคับตัวละคร
// (V97 · 14 ธ.ค.) ภาพของ Codex: ไอคอนตัวกรอง 5 ชิ้น (ตำแหน่งปุ่มใหม่) · ช่องเหรียญยืดได้ · ภาพ −/+ · แผงเงื่อนไขเลือกขายอัตโนมัติและช่องเลือก
//   checkbox และ input ยังเป็นของจริง (เปลี่ยนแค่หน้าตา) · ไม่เพิ่มพฤติกรรมขายใหม่
import { ITEM } from "@upclass/shared/data/items.ts";
import { BUY_MAX_QTY } from "@upclass/shared/data/shop.ts";
import { HUD_ASSETS, iconBackground } from "../art/hud/assets.ts";
import { formatCount } from "../art/hud/hud-math.ts";
import { ICON } from "../art/hud/paint.ts";
import {
  D2_BOARD_IMAGE, d2BoardImageScaled,
  D2_CLOSE,
  D2_COLORS as C,
  D2_CONFIRM_FILL,
  D2_CONFIRM_IMAGE,
  D2_CREST,
  D2_PANELS,
  D2_SPRITES,
  D2_TYPE as T,
  d2Art,
  d2ArtUrls,
  d2BorderImage,
  d2Fit,
  type D2SpriteId,
} from "../art/ui/v86-art.ts";
import { boardPictureReady, laterPicture, needWindowPictures, windowPicture } from "../art/ui/board-picture.ts";
import {
  V97_AUTO_PANEL,
  V97_SHOP_FILTER,
  V97_SHOP_FILTER_Y,
  V97_SHOP_ICON,
  V97_STEP_ICON,
  V97_WALLET,
  loadV97Art,
  v97Art,
  walletStyle,
  walletWidth,
} from "../art/ui/v97-art.ts";
import {
  addAll,
  AUTO_KEEP_MAX,
  AUTO_RULE_KEY,
  autoSelect,
  balanceAfter,
  bagSlotCount,
  buyFits,
  buybackSources,
  buyLineMax,
  buySources,
  cardState,
  cartable,
  cartRequestLines,
  cartTotals,
  CATEGORIES,
  categoryOf,
  filterSources,
  formatAutoRule,
  parseAutoRule,
  reconcile,
  remove,
  sellSources,
  setQty,
  sortSources,
  toggle,
  type AutoRule,
  type CartSource,
  type CategoryFilter,
  type ShopTab,
  type SortKey,
} from "../logic/shop-cart.ts";
import { bagLimit, bagLoad, loadText, loadTone } from "../logic/bag-room.ts";
import { playerStorage, settingsSync } from "../logic/player-storage.ts";
import { TH } from "../logic/text-th.ts";
import type { BagLine, NoticeTone, ShopActions, ShopOutcome, ShopView } from "../view/renderer.ts";
import type { ShopHotbar } from "./hotbar-drag.ts";
import { itemIcon as sharedItemIcon } from "./item-icon.ts";
import { hoverItem, isUpgrade, itemTip } from "./item-hover.ts";
import { upgradeMark } from "./upgrade-mark.ts";
import { PrimBrew, buyDetails, effectText, potionEffect } from "./prim-shop.ts";
import { TouchShopBar } from "./touch-shop-bar.ts";
import { barLine, dropLoose } from "../logic/shop-bar.ts";
import { keepTyping, qtyInput } from "./qty-input.ts";
import { payable } from "../logic/qty-text.ts";
import { el, img } from "./town-panels.ts";

const STYLE_ID = "upclass-shop-d2-style";
const TABS: readonly ShopTab[] = ["buy", "sell", "buyback"];
const SORTS: Record<ShopTab, readonly SortKey[]> = { buy: ["shop", "price", "name"], sell: ["shop", "qty", "price", "name"], buyback: ["recent", "price", "name"] };
const DRAG_START_PX = 5;

export interface D2Deps {
  showHotbar?(itemTypeId: string, overlay: HTMLElement): ShopHotbar | undefined;
  nameOf(itemTypeId: string): string;
  maxStack(itemTypeId: string): number;
  notice(text: string, tone: NoticeTone): void;
}

type Mode = "closed" | "menu" | "shop";
export type Box = { x: number; y: number; w: number; h: number };

/** กล่องบนจอ (พิกัด client) สำหรับสคริปต์ทดสอบ */
export function boxOf(node: Element | null | undefined): Box | null {
  if (!node) return null;
  const r = node.getBoundingClientRect();
  if (r.width === 0 && r.height === 0) return null;
  return { x: Math.round(r.x * 10) / 10, y: Math.round(r.y * 10) / 10, w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10 };
}

/** วางกล่องในหน่วยผัง (เทียบพ่อแม่) */
/**
 * (G5.82 เจ้าของเห็นเส้นกลางปุ่ม 25 ธ.ค.) ภาพปุ่มยืนยัน D2 (.d2-confirm): กรอบ 9 ส่วน (--d2-next…) และภาพเดียวกันยืดเต็มปุ่ม (--d2-next…-fill)
 * หน้าต่างย่อขยายด้วย scale ที่ไม่เป็นเลขเต็ม ขอบของแต่ละชิ้นในกรอบโปร่งบางส่วน พื้นมืดข้างหลังจึงเห็นเป็นเส้นตรงรอยต่อ
 * ภาพยืดที่รองข้างใต้มีสีเดียวกันตรงรอยต่อ เส้นจึงหาย · ไม่แก้ไฟล์ภาพของ Codex
 */
export function setD2ConfirmArt(node: HTMLElement): void {
  for (const [name, file] of [["--d2-next", "next.png"], ["--d2-next-hover", "next-hover.png"], ["--d2-next-pressed", "next-pressed.png"]] as const) {
    node.style.setProperty(name, D2_CONFIRM_IMAGE(file));
    node.style.setProperty(`${name}-fill`, D2_CONFIRM_FILL(file));
  }
}

export function place(node: HTMLElement, x: number, y: number, w?: number, h?: number): void {
  node.style.left = `${x}px`;
  node.style.top = `${y}px`;
  if (w !== undefined) node.style.width = `${w}px`;
  if (h !== undefined) node.style.height = `${h}px`;
}

/** ใส่ภาพ D2 แบบยืด 9 ส่วนเป็นพื้นของกล่อง (ภาพทั้งไฟล์ขยายออกด้านละ 4 หน่วย) */
export function skin(node: HTMLElement, id: D2SpriteId): void {
  node.classList.add("d2-skin");
  node.style.setProperty("--d2-skin", d2BorderImage(id));
}

/** ภาพ D2 ที่ไม่ยืด วางที่ (x, y) ขนาดตาม manifest (รวมขอบโปร่ง) */
export function sprite(id: D2SpriteId, parent: HTMLElement, x: number, y: number, className = ""): HTMLImageElement {
  const s = D2_SPRITES[id];
  // (G9.80 ต่อ 3) ภาพในหน้าต่างร้าน/กระเป๋า (รูปคนขาย ปุ่มย้าย ป้ายล็อก): รอภาพในจอแรกครบเหมือนภาพหน้าต่างอื่น · เปิดหน้าต่าง = เริ่มทันที
  const i = windowPicture(d2Art(id), img("", `d2-abs ${className}`, parent, true));
  place(i, x - 4, y - 4, s.size[0] + 8, s.size[1] + 8);
  return i;
}

/** ไอคอนจาก icons.png ของ HUD */
export function hudIcon(index: number, parent: HTMLElement, size: number, className = ""): HTMLElement {
  const i = el("i", `d2-hud-ico ${className}`, parent);
  i.style.width = i.style.height = `${size}px`;
  i.style.backgroundPosition = iconBackground(index);
  i.setAttribute("aria-hidden", "true");
  return i;
}

export function coin(parent: HTMLElement, size: number): HTMLElement {
  return hudIcon(ICON.coin, parent, size, "d2-coin");
}

type WalletKind = keyof typeof V97_WALLET;

/** ช่องเหรียญ V97 (ร้าน 97 × 40 · กระเป๋า 126 × 40): พื้นยืดเฉพาะช่วงกลาง · เหรียญ HUD 26 + ยอดจากเกม · ยึดขอบขวา */
export function walletPill(parent: HTMLElement, kind: WalletKind): HTMLDivElement {
  const w = V97_WALLET[kind];
  const pill = el("div", "d2-pill v97-wallet d2-abs", parent);
  pill.dataset.wallet = kind;
  const ws = walletStyle(kind);
  pill.style.setProperty("--v97-wallet", ws.url);
  pill.style.setProperty("--v97-wallet-w", ws.base);
  pill.style.setProperty("--v97-wallet-cap", ws.cap);
  place(pill, w.right - w.base, w.y, w.base, 40);
  coin(pill, 26);
  el("span", "", pill);
  return pill;
}

let measureCtx: CanvasRenderingContext2D | null | undefined;
/** ความกว้างตัวหนังสือด้วยฟอนต์จริงของช่อง (หน่วยผัง · วัดได้แม้หน้าต่างยังซ่อน) */
function textWidth(node: HTMLElement, text: string): number {
  measureCtx ??= document.createElement("canvas").getContext("2d");
  if (!measureCtx) return 0;
  const cs = getComputedStyle(node);
  measureCtx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
  return measureCtx.measureText(text).width;
}

/** ตั้งยอดเงิน แล้วปรับความกว้าง = max(ขนาดเดิม, ตัวเลขจริงปัดขึ้น + 58) โดยขอบขวาอยู่ที่เดิม (ยอดยาวขยายไปทางซ้าย) */
export function setWallet(pill: HTMLElement, kind: WalletKind, text: string): void {
  const span = pill.querySelector("span");
  if (!span) return;
  if (span.textContent !== text) span.textContent = text;
  const w = V97_WALLET[kind];
  const width = walletWidth(kind, textWidth(span, text));
  place(pill, w.right - width, w.y, width, 40);
}

/** ไอคอนไอเทม (รอบ 12): ภาพ V93 ตามรหัสจริง · เหรียญ = ภาพเหรียญ HUD · รหัสอื่น = ภาพสำรองกลาง ๆ (ui/item-icon.ts) */
function itemIcon(itemTypeId: string, parent: HTMLElement, size: number, className: string, prefer: 48 | 64): HTMLElement {
  return sharedItemIcon(itemTypeId, parent, size, `d2-item ${className}`, prefer);
}

export function infoDot(parent: HTMLElement): HTMLElement {
  const i = el("span", "d2-info", parent);
  i.textContent = "i";
  i.setAttribute("aria-hidden", "true");
  return i;
}

/** ปุ่มพื้น tab.png (ใช้กับปุ่มรองทุกปุ่ม) */
export function tabButton(parent: HTMLElement, className: string, label: string): HTMLButtonElement {
  const b = el("button", `d2-btn ${className}`, parent);
  b.type = "button";
  skin(b, "tab");
  b.textContent = label;
  return b;
}

/** คลิก/ลาก/ล้อ/คลิกขวาในหน้าต่างไม่ส่งต่อให้เกม และปุ่มที่พิมพ์ในช่องค้นหาไม่ไปบังคับตัวละคร */
export function keepInside(node: HTMLElement): void {
  // ปล่อยปุ่ม (pointerup/mouseup) ไม่กัน: กดค้างโจมตีบนแผนที่แล้วมาปล่อยบนหน้าต่าง เกมต้องรู้ว่าปล่อยแล้ว
  for (const type of ["pointerdown", "mousedown", "click", "dblclick", "wheel", "touchstart"] as const) {
    node.addEventListener(type, (e) => e.stopPropagation(), { passive: true });
  }
  node.addEventListener("contextmenu", (e) => {
    e.preventDefault();
    e.stopPropagation();
  });
  // พิมพ์ในช่องค้นหา/จำนวน: ตัวอักษรไม่ไปเดินหรือกดปุ่มเกม (Phaser ฟังคีย์ที่ window) · Esc ยังปิดหน้าต่างได้
  // กันเฉพาะกดลง: ปล่อยปุ่ม (keyup) ส่งต่อเสมอ ปุ่มที่กดค้างไว้ก่อนเข้าช่องพิมพ์จะได้ไม่ค้างในเกม
  node.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" && isTyping(e.target)) e.stopPropagation();
  });
}

export function isTyping(t: EventTarget | null): boolean {
  return t instanceof HTMLElement && (t.tagName === "INPUT" || t.tagName === "SELECT" || t.tagName === "TEXTAREA" || t.isContentEditable);
}

export class D2Shop {
  private readonly root: HTMLDivElement;
  private readonly stage: HTMLDivElement;
  private readonly stopSmoothing: () => void;
  /** (G15.48) ปรับชื่อการ์ดใหม่ตอนกล่องรายการได้ขนาด (วาดตอนหน้าต่างซ่อนอยู่ = กว้าง 0 ยังวัดไม่ได้) */
  private readonly nameFit?: ResizeObserver;
  /** ภาพ D2 ที่โหลดล่วงหน้า (ถือไว้ให้โหลดจนจบ) · ภาพ V97 โหลดตอนเปิดครั้งแรก (loadV97Art) · read().artReady บอกว่าครบหรือยัง */
  private v97Art: readonly HTMLImageElement[] = [];
  // (G9.80 ต่อ) กรอบกระดาน (1.1 MB) ไม่โหลดตอนสร้าง: รอหลังจอเปิด หรือเปิดหน้าต่างแล้วโหลดทันที (board-picture.ts)
  // (G9.80 ต่อ 2) รูปคนขายและปุ่มกระดาน: รอภาพในจอแรกครบ · เปิดร้าน = เริ่มทันที (board-picture.ts)
  private readonly preload: HTMLImageElement[] = [...d2ArtUrls().filter((u) => !laterPicture(u)), PORTRAIT.smith, PORTRAIT.prim].map((url) => windowPicture(url));
  private readonly bagPanel: HTMLElement;
  private readonly shopPanel: HTMLElement;
  private readonly prim: PrimBrew;
  private brewing = false;
  private buyQty = 1;
  private readonly forge: BronForge;
  private get isBron() { return this.npcId === "smith"; }
  private get isPrim() { return this.npcId === "potion-seller"; }
  private mode: Mode = "closed";
  private bagShown = false;
  private view: ShopView | undefined;
  private actions: ShopActions | undefined;
  private onClosed: (() => void) | undefined;
  private bag: BagLine[] = [];
  private wallet: number | undefined;
  private tab: ShopTab = "sell";
  private readonly carts: Record<ShopTab, Map<string, number>> = { buy: new Map(), sell: new Map(), buyback: new Map() };
  private readonly selected: Record<ShopTab, string | undefined> = { buy: undefined, sell: undefined, buyback: undefined };
  /** (G15.57) จอสัมผัส: แถบซื้อขายล่างจอ · loose = สินค้าที่แตะเลือกแต่ยังไม่ได้เก็บลงตะกร้า (แตะชิ้นอื่น = แทนกัน) */
  private bar: TouchShopBar | undefined;
  private loose: string | undefined;
  /** (G8.40) รายการที่วาดอยู่: แท็บ หมวด คำค้น การเรียง */
  private listKey = "";
  private readonly sorts: Record<ShopTab, SortKey> = { buy: "shop", sell: "shop", buyback: "recent" };
  private category: CategoryFilter = "all";
  private query = "";
  private bagQuery = "";
  private bagCategory: CategoryFilter = "all";
  private lockMode = false;
  private lockAvailable = false;
  /** กองที่ขอล็อก/ปลดล็อกแล้วรอผล → ค่าที่ขอ */
  private readonly lockPending = new Map<string, boolean>();
  private failed: { tab: ShopTab; key: string } | undefined;
  /** กดยืนยันแล้วรอฉากบอกสถานะรอ (กันกดสองครั้งก่อนวาดใหม่) */
  private sending: ShopTab | undefined;
  private autoRule: AutoRule;
  private readonly offRule: () => void;
  private popoverOpen = false;
  private readonly offset = { bag: { x: 0, y: 0 }, shop: { x: 0, y: 0 } };
  private fit = { scale: 1, x: 0, y: 0 };
  private drag: {
    stackId: string; startX: number; startY: number; pointerId: number;
    ghost?: HTMLElement; hotbar?: ShopHotbar | undefined;
  } | undefined;
  private suppressClick = false;
  /** แสดงผลล่าสุดของแต่ละส่วน (วาดใหม่เมื่อข้อมูลเปลี่ยนเท่านั้น) */
  /** Esc ทีละชั้น: ลากของค้าง → ป๊อปอัปเงื่อนไข → หน้าต่าง · ใช้แล้วไม่ส่งต่อให้เกม (ฉากจะได้ไม่ปิดอย่างอื่นซ้อน) */
  private readonly onKey = (e: KeyboardEvent) => {
    if (e.key !== "Escape" || this.mode === "closed") return;
    e.stopPropagation();
    if (this.prim.dismiss() || this.bar?.close()) return;
    if (this.drag) return this.cancelDrag();
    if (this.popoverOpen) return this.setPopover(false);
    this.close();
  };
  private readonly onResize = () => this.layout();

  // ส่วนที่วาดใหม่
  private readonly el: {
    slots: HTMLDivElement;
    capacity: HTMLSpanElement;
    lockBtn: HTMLButtonElement;
    bagSearch: HTMLInputElement;
    bagCat: HTMLSelectElement;
    merchant: HTMLDivElement;
    portrait: HTMLImageElement;
    merchantName: HTMLElement;
    merchantLines: HTMLElement;
    walletRow: HTMLDivElement;
    bagTip: HTMLSpanElement;
    title: HTMLSpanElement;
    wallet: HTMLDivElement;
    section: HTMLSpanElement;
    sectionRight: HTMLSpanElement;
    autoBtn: HTMLButtonElement;
    gearBtn: HTMLButtonElement;
    popover: HTMLDivElement;
    tabs: Record<ShopTab, HTMLButtonElement>;
    cats: Record<CategoryFilter, HTMLButtonElement>;
    underline: HTMLDivElement;
    search: HTMLInputElement;
    sort: HTMLSelectElement;
    catalog: HTMLDivElement;
    detail: HTMLDivElement;
    cartCount: HTMLSpanElement;
    cart: HTMLDivElement;
    cartLines: HTMLDivElement;
    totals: HTMLDivElement;
    note: HTMLSpanElement;
    confirm: HTMLButtonElement;
    clear: HTMLButtonElement;
  };

  constructor(
    host: HTMLElement,
    private readonly deps: D2Deps,
  ) {
    ensureStyle();
    this.autoRule = parseAutoRule(playerStorage.getItem(AUTO_RULE_KEY));
    this.offRule = playerStorage.onApplied(AUTO_RULE_KEY, () => { this.autoRule = parseAutoRule(playerStorage.getItem(AUTO_RULE_KEY)); });
    this.root = el("div", "d2", host);
    this.root.hidden = true;
    this.stage = el("div", "d2-stage", this.root);
    this.stopSmoothing = smoothPanels(this.stage);
    const [bx, by, bw, bh] = D2_PANELS.bag;
    const [sx, sy, sw, sh] = D2_PANELS.shop;
    this.bagPanel = el("section", "d2-panel d2-bag", this.stage);
    place(this.bagPanel, bx, by, bw, bh);
    this.shopPanel = el("section", "d2-panel d2-shop", this.stage);
    place(this.shopPanel, sx, sy, sw, sh);
    for (const p of [this.bagPanel, this.shopPanel]) {
      p.style.setProperty("--d2-board", D2_BOARD_IMAGE());
      p.setAttribute("role", "dialog");
      keepInside(p);
    }
    this.bagPanel.setAttribute("aria-label", TH.d2.bagTitle);
    this.shopPanel.setAttribute("aria-label", TH.d2.shopTitle);
    this.el = { ...this.buildBag(), ...this.buildShop() };
    // (G15.48) ชื่อยาวลดตัวอักษรให้พอดีการ์ด: วัดตอนรายการได้ขนาดครั้งแรก และหลังฟอนต์โหลดเสร็จ (วัดด้วยฟอนต์สำรองกว้างไม่เท่า)
    if (typeof ResizeObserver === "function") {
      this.nameFit = new ResizeObserver(() => this.fitCardNames());
      this.nameFit.observe(this.el.catalog);
    }
    void document.fonts?.ready.then(() => this.fitCardNames());
    this.forge = new BronForge(this.bagPanel, this.shopPanel, (id, level) => !!this.actions?.forge?.(id, level));
    bronHeader(this.shopPanel, active => {
      if (!this.isBron || this.pending() || this.view?.forgePending || this.forge.busy) return;
      this.cancelDrag();
      this.setPopover(false);
      this.forge.active = active;
      this.bagShown = !touchMode();
      this.render();
    });
    if (touchMode()) this.touchLayout();
    this.prim = new PrimBrew(this.shopPanel, (brew) => {
      if (brew === this.brewing) return;
      this.setPopover(false);
      this.brewing = brew;
      this.query = this.el.search.value = "";
      this.render();
    });
  }

  /**
   * (G15.51 G15.57) จอสัมผัส: แผ่นร้านเรียงเป็นตารางเต็มจอ (ui/mobile.css) รายการของเลื่อนในช่องตัวเอง แถบซื้อขายค้างล่างเสมอ
   * ชิ้นตะกร้าเดิมย้ายไปอยู่ในแผ่นที่กางเหนือแถบ · ชิ้นอื่นยังเป็นลูกตรงของแผง (สไตล์ร้านพริมและบรอนอ้างแบบ .d2-shop>)
   */
  private touchLayout(): void {
    const E = this.el;
    this.root.classList.add("tf-shop");
    for (const p of [this.bagPanel, this.shopPanel]) {
      p.style.setProperty("--d2-board", d2BoardImageScaled(0.5));
      p.querySelector(".d2-head")?.classList.add("tf-head");
    }
    const heading = E.cartCount.previousElementSibling!;
    this.bar = new TouchShopBar(this.shopPanel, {
      key: "bar",
      go: E.confirm,
      set: (n) => {
        const s = this.barSource();
        if (s) this.changeCart((c) => setQty(c, s, n));
      },
    });
    this.bar.sheet.append(heading, E.cartCount, E.cart, E.totals, E.note.parentElement!, E.clear);
    this.bar.extra.addEventListener("click", () => {
      if (this.tab === "buy") this.loose = undefined;
      else {
        const s = this.barSource();
        if (s) return this.changeCart((c) => setQty(c, s, this.lineMax(this.tab, s, c)));
      }
      this.render();
    });
  }

  /** (G15.57) ของที่แถบล่างกำลังแสดง */
  private barSource(): CartSource | undefined {
    const key = barLine(this.carts[this.tab], this.selected[this.tab]);
    return key === undefined ? undefined : this.sources(this.tab).find((s) => s.key === key);
  }

  /** (G15.57) จอสัมผัส แท็บซื้อ: แตะการ์ด = เลือกชิ้นนั้น 1 ชิ้น แทนชิ้นที่เลือกค้างไว้ · ของที่เก็บลงตะกร้าแล้วไม่หาย */
  private pickBuy(key: string): void {
    if (this.pending()) return;
    this.carts.buy = dropLoose(this.carts.buy, this.loose, key);
    this.selected.buy = key;
    const s = this.sources("buy").find((x) => x.key === key);
    if (s && !this.carts.buy.has(key)) {
      this.loose = key;
      this.carts.buy = setQty(this.carts.buy, s, 1);
    }
    if (this.failed?.tab === "buy") this.failed = undefined;
    this.render();
  }

  // ---------- เปิด ปิด ----------

  get isOpen(): boolean {
    return this.mode !== "closed";
  }

  get shopOpen(): boolean {
    return this.mode === "shop";
  }

  get bagOpen(): boolean {
    return this.mode !== "closed" && this.bagShown;
  }

  get npcId(): string | undefined {
    return this.mode === "shop" ? this.view?.npcId : undefined;
  }

  /** กระเป๋าจากเมนู (ไม่มีร้าน): กดซ้ำ = ปิด · ร้านเปิดอยู่ = ซ่อน/แสดงบานกระเป๋าข้างร้าน */
  toggleBag(): void {
    if (this.mode === "shop") {
      this.bagShown = !this.bagShown;
      this.render();
      return;
    }
    if (this.mode === "menu") return this.close();
    this.mode = "menu";
    this.bagShown = true;
    this.lockMode = false;
    this.show();
  }

  openShop(view: ShopView, onClose?: () => void): void {
    needWindowPictures();
    const same = this.mode === "shop" && this.view?.npcId === view.npcId;
    this.view = copyView(view);
    this.onClosed = onClose;
    this.mode = "shop";
    // (G15.51) จอสัมผัส: ร้านเต็มจอก่อน · กระเป๋าขึ้นเฉพาะหน้าตีบวก (เลือกอาวุธ)
    this.bagShown = !touchMode() || (same && this.bagShown);
    if (!same) {
      this.brewing = false;
      this.forge.reset(view.forgeOutcome?.requestId);
      this.prim.reset();
      this.buyQty = 1;
      this.loose = undefined;
      this.bar?.close();
      this.category = "all";
      this.query = this.el.search.value = "";
      this.selected.buy = undefined;
      // ร้านที่มีของขายเปิดที่แท็บซื้อก่อน · ร้านรับซื้ออย่างเดียวเปิดที่แท็บขาย
      this.tab = this.hasStock() ? "buy" : "sell";
      this.failed = undefined;
      this.lockMode = false;
      for (const t of TABS) this.carts[t].clear();
    }
    this.show();
  }

  updateShop(view: ShopView): void {
    this.view = copyView(view);
    if (!view.pending) this.sending = undefined;
    if (this.mode === "shop") this.render();
  }

  close(): void {
    if (this.mode === "closed") return;
    this.cancelDrag();
    this.forge.reset();
    this.prim.dismiss();
    this.bar?.close();
    this.setPopover(false);
    this.mode = "closed";
    this.root.hidden = true;
    itemTip().hide();
    this.lockMode = false;
    document.removeEventListener("keydown", this.onKey);
    window.removeEventListener("resize", this.onResize);
    const done = this.onClosed;
    this.onClosed = undefined;
    done?.();
  }

  destroy(): void {
    this.offRule();
    this.stopSmoothing();
    this.nameFit?.disconnect();
    document.removeEventListener("keydown", this.onKey);
    window.removeEventListener("resize", this.onResize);
    this.root.remove();
  }

  private show(): void {
    const opening = this.root.hidden;
    if (opening) {
      // (G9.80 ต่อ 5 แก้ 2) ชุด V97 ที่ถือไว้เข้าคิว · ภาพของร้านบนจอมาจาก CSS/รูปบนจอเอง
      this.v97Art = loadV97Art(true);
      this.root.hidden = false;
      document.addEventListener("keydown", this.onKey);
      window.addEventListener("resize", this.onResize);
    }
    this.layout();
    this.render();
    // เปิดใหม่ทุกครั้งเริ่มที่บนสุด: ของที่มีอยู่ช่องแรก ๆ ต้องเห็นทันที ไม่ค้างตำแหน่งเลื่อนจากครั้งก่อน
    if (opening) for (const list of [this.el.slots, this.el.catalog, this.el.cartLines]) list.scrollTop = 0;
  }

  // ---------- ข้อมูลจากฉาก ----------

  setBag(lines: readonly BagLine[], wallet: number | undefined): void {
    this.bag = lines.map((l) => ({ ...l }));
    this.wallet = wallet;
    for (const l of this.bag) if (this.lockPending.get(l.stackId) === (l.locked === true)) this.lockPending.delete(l.stackId);
    for (const id of [...this.lockPending.keys()]) if (!this.bag.some((l) => l.stackId === id)) this.lockPending.delete(id);
    if (this.isOpen) this.render();
  }

  setActions(a: ShopActions): void {
    this.actions = a;
  }

  setLockAvailable(available: boolean): void {
    this.lockAvailable = available;
    if (!available) this.lockMode = false;
    if (this.isOpen) this.render();
  }

  outcome(o: ShopOutcome): void {
    if (o.kind === "brew") {
      if (this.isOpen) this.render();
      return;
    }
    if (o.kind === "lock") {
      if (o.stackId) this.lockPending.delete(o.stackId);
    } else {
      const tab: ShopTab = o.kind === "sell" ? "sell" : o.kind === "buy" ? "buy" : "buyback";
      this.sending = undefined;
      if (o.ok) {
        this.carts[tab].clear();
        if (tab === "buy") this.loose = undefined;
        this.failed = undefined;
      } else if (o.failedKey) {
        this.failed = { tab, key: o.failedKey };
        this.selected[tab] = o.failedKey;
      }
    }
    if (this.isOpen) this.render();
  }

  // ---------- จัดวาง ----------

  private layout(): void {
    const host = this.root.parentElement;
    if (!host) return;
    if (touchMode()) return void (this.fit = { scale: 1, x: 0, y: 0 });
    const r = host.getBoundingClientRect();
    this.fit = d2Fit(r.width || window.innerWidth, r.height || window.innerHeight);
    this.stage.style.transform = `translate(${this.fit.x}px, ${this.fit.y}px) scale(${this.fit.scale})`;
    this.clampOffsets();
  }

  /** หน้าต่างที่ลากไว้ต้องเหลือหัวบนจอเสมอ */
  private clampOffsets(): void {
    const host = this.root.parentElement?.getBoundingClientRect();
    const W = (host?.width ?? window.innerWidth) / this.fit.scale;
    const H = (host?.height ?? window.innerHeight) / this.fit.scale;
    const ox = -this.fit.x / this.fit.scale;
    const oy = -this.fit.y / this.fit.scale;
    for (const [key, panel] of [
      ["bag", D2_PANELS.bag],
      ["shop", D2_PANELS.shop],
    ] as const) {
      const o = this.offset[key];
      const [x, y, w] = panel;
      o.x = Math.min(ox + W - 80 - x, Math.max(ox - w + 80 - x, o.x));
      o.y = Math.min(oy + H - 60 - y, Math.max(oy - y, o.y));
    }
    this.bagPanel.style.translate = `${this.offset.bag.x}px ${this.offset.bag.y}px`;
    this.shopPanel.style.translate = `${this.offset.shop.x}px ${this.offset.shop.y}px`;
  }

  // ---------- สร้างบานกระเป๋า ----------

  private buildBag() {
    const p = this.bagPanel;
    const head = el("div", "d2-head", p);
    place(head, 0, 0, 405, 80);
    const ico = hudIcon(ICON.bag, head, 36, "d2-abs");
    place(ico, 30, 26);
    const title = el("span", "d2-title d2-abs", head);
    title.textContent = TH.d2.bagTitle;
    place(title, 86, 26, 170, 36);
    this.mover(head, "bag");
    const mv = sprite("move", head, 263, 37, "d2-move");
    mv.title = TH.d2.move;
    const close = this.closeButton(head, () => (this.mode === "shop" ? this.hideBag() : this.close()));
    place(close, 345, 29);

    const searchBox = el("label", "d2-field d2-abs", p);
    skin(searchBox, "search");
    place(searchBox, 28, 106, 223, 41);
    const bagSearch = el("input", "d2-input", searchBox);
    bagSearch.type = "search";
    bagSearch.placeholder = TH.d2.bagSearch;
    bagSearch.setAttribute("aria-label", TH.d2.bagSearch);
    bagSearch.addEventListener("input", () => {
      this.bagQuery = bagSearch.value;
      this.renderBag();
    });
    const catBox = el("label", "d2-field d2-select d2-abs", p);
    skin(catBox, "sort");
    place(catBox, 262, 106, 115, 41);
    const bagCat = el("select", "d2-input", catBox);
    bagCat.setAttribute("aria-label", TH.d2.allCategories);
    for (const c of ["all", ...CATEGORIES] as CategoryFilter[]) {
      const o = el("option", "", bagCat);
      o.value = c;
      o.textContent = c === "all" ? TH.d2.allCategories : TH.d2.categories[c]!;
    }
    bagCat.addEventListener("change", () => {
      this.bagCategory = bagCat.value as CategoryFilter;
      this.renderBag();
    });

    const capacity = el("span", "d2-capacity d2-abs", p);
    place(capacity, 28, 163, 190, 30);
    const lockBtn = tabButton(p, "d2-abs d2-lock", "");
    place(lockBtn, 223, 161, 154, 35);
    lockBtn.addEventListener("click", () => this.toggleLockMode());

    const slots = el("div", "d2-slots d2-abs", p);
    // 6 คอลัมน์ตาม manifest (349 กว้าง) + ที่ของแถบเลื่อนด้านขวา ไม่ให้คอลัมน์สุดท้ายถูกบัง
    place(slots, 24, 209, 369, 298);
    slots.setAttribute("role", "grid");
    slots.setAttribute("aria-label", TH.d2.bagTitle);

    const rule = el("div", "d2-rule d2-abs", p);
    place(rule, 30, 521, 344, 1);

    const merchant = el("div", "d2-merchant d2-abs", p);
    place(merchant, 0, 530, 405, 110);
    const portrait = sprite("merchant", merchant, 28, 15);
    portrait.alt = "";
    const merchantName = el("b", "d2-mname d2-abs", merchant);
    place(merchantName, 117, 18, 270, 28);
    const merchantLines = el("span", "d2-mlines d2-abs", merchant);
    place(merchantLines, 117, 46, 270, 44);
    const walletRow = el("div", "d2-wallet-row d2-abs", p);
    place(walletRow, 28, 548, 349, 40);

    const tip = el("div", "d2-tip d2-abs", p);
    place(tip, 28, 628, 360, 24);
    infoDot(tip);
    const bagTip = el("span", "", tip);
    return { slots, capacity, lockBtn, bagSearch, bagCat, merchant, portrait, merchantName, merchantLines, walletRow, bagTip };
  }

  // ---------- สร้างแผงร้าน ----------

  private buildShop() {
    const p = this.shopPanel;
    const head = el("div", "d2-head", p);
    place(head, 0, 0, 975, 84);
    const crest = img(D2_CREST, "d2-abs", head);
    place(crest, 26, 22, 48, 48);
    const title = el("span", "d2-title d2-abs", head);
    place(title, 91, 28, 320, 36);
    this.mover(head, "shop");
    const mv = sprite("move", head, 452, 38, "d2-move");
    mv.title = TH.d2.move;
    const wallet = walletPill(head, "shop");
    const close = this.closeButton(head, () => this.close());
    place(close, 908, 30);

    // หัวคอลัมน์สินค้า
    const sec = el("div", "d2-section d2-abs", p);
    place(sec, 30, 106, 360, 34);
    hudIcon(ICON.market, sec, 28);
    const section = el("span", "", sec);
    const sectionRight = el("span", "d2-section-right d2-abs", p);
    place(sectionRight, 300, 106, 259, 34);
    const autoBtn = tabButton(p, "d2-abs d2-auto", TH.d2.auto);
    place(autoBtn, 378, 107, 136, 34);
    autoBtn.addEventListener("click", () => this.runAuto());
    const gearBtn = tabButton(p, "d2-abs d2-gear", "");
    place(gearBtn, 521, 107, 38, 34);
    hudIcon(ICON.settings, gearBtn, 24);
    gearBtn.setAttribute("aria-label", TH.d2.autoSettings);
    gearBtn.title = TH.d2.autoSettings;
    gearBtn.addEventListener("click", () => this.setPopover(!this.popoverOpen));
    const popover = this.buildPopover(p);

    const tabs = {} as Record<ShopTab, HTMLButtonElement>;
    TABS.forEach((t, i) => {
      const b = el("button", "d2-tab d2-btn d2-abs", p);
      b.type = "button";
      b.textContent = TH.d2.tabs[t]!;
      b.dataset.tab = t;
      place(b, 34 + i * 178, 158, 169, 46);
      b.addEventListener("click", () => this.setTab(t));
      tabs[t] = b;
    });

    const cats = {} as Record<CategoryFilter, HTMLButtonElement>;
    for (const c of ["all", ...CATEGORIES] as CategoryFilter[]) {
      const b = el("button", "d2-cat d2-abs", p);
      b.type = "button";
      // V97: ปุ่ม (x, กว้าง) ที่ y 218 · ไอคอน 22 × 22 ที่ x+2 · ตัวหนังสือที่ x+29
      const [x, w] = V97_SHOP_FILTER[c];
      place(b, x, V97_SHOP_FILTER_Y, w, 34);
      windowPicture(v97Art(V97_SHOP_ICON[c]), img("", "d2-cat-img", b, true)).setAttribute("aria-hidden", "true");
      el("span", "", b).textContent = TH.d2.categories[c]!;
      b.dataset.cat = c;
      b.addEventListener("click", () => {
        this.category = c;
        this.renderCatalog();
      });
      cats[c] = b;
    }
    const line = el("div", "d2-cat-line d2-abs", p);
    place(line, 34, 255, 525, 1);
    const underline = el("div", "d2-cat-under d2-abs", p);

    const searchBox = el("label", "d2-field d2-abs", p);
    skin(searchBox, "search");
    place(searchBox, 34, 270, 343, 43);
    const search = el("input", "d2-input", searchBox);
    search.type = "search";
    search.placeholder = TH.d2.search;
    search.setAttribute("aria-label", TH.d2.search);
    search.addEventListener("input", () => {
      this.query = search.value;
      if (this.brewing) return this.renderShop();
      this.renderCatalog();
    });
    const sortBox = el("label", "d2-field d2-select d2-abs", p);
    skin(sortBox, "sort");
    place(sortBox, 389, 271, 170, 42);
    const sort = el("select", "d2-input", sortBox);
    sort.setAttribute("aria-label", TH.d2.sort.shop!);
    sort.addEventListener("change", () => {
      this.sorts[this.tab] = sort.value as SortKey;
      this.renderCatalog();
    });

    const catalog = el("div", "d2-catalog d2-abs", p);
    place(catalog, 30, 325, 533, 323);
    const detail = el("div", "d2-detail d2-abs", p);
    skin(detail, "card-item");
    place(detail, 34, 662, 525, 64);

    const vrule = el("div", "d2-vrule d2-abs", p);
    place(vrule, 580, 105, 1, 611);

    // ตะกร้า
    const cartHead = el("div", "d2-section d2-abs", p);
    place(cartHead, 598, 106, 200, 34);
    hudIcon(ICON.chest, cartHead, 28);
    el("span", "", cartHead).textContent = TH.d2.cart;
    const cartCount = el("span", "d2-section-right d2-abs", p);
    place(cartCount, 700, 106, 241, 34);
    const cart = el("div", "d2-cart d2-abs", p);
    skin(cart, "cart");
    place(cart, 600, 158, 342, 331);
    const cartLines = el("div", "d2-cart-lines", cart);
    const totals = el("div", "d2-totals d2-abs", p);
    skin(totals, "summary");
    place(totals, 600, 506, 342, 130);
    const noteRow = el("div", "d2-tip d2-abs", p);
    place(noteRow, 602, 646, 340, 24);
    infoDot(noteRow);
    const note = el("span", "", noteRow);
    const confirm = el("button", "d2-confirm d2-abs", p);
    confirm.type = "button";
    place(confirm, 600, 679, 228, 47);
    setD2ConfirmArt(confirm);
    confirm.addEventListener("click", () => this.confirm());
    const clear = tabButton(p, "d2-abs d2-clear", TH.d2.clear);
    place(clear, 839, 679, 102, 47);
    clear.addEventListener("click", () => this.clearCart());

    // ลากของจากกระเป๋ามาวางที่ตะกร้า
    for (const zone of [cart, totals]) zone.dataset.drop = "cart";
    return { title, wallet, section, sectionRight, autoBtn, gearBtn, popover, tabs, cats, underline, search, sort, catalog, detail, cartCount, cart, cartLines, totals, note, confirm, clear };
  }

  /** แผงเงื่อนไขเลือกขายอัตโนมัติ V97 (259 × 196 ที่ 320,146): ภาพพื้นมีหัวเขียวและเส้นคั่นสองเส้น · ตำแหน่งตาม render.mjs ของ V97 */
  private buildPopover(parent: HTMLElement): HTMLDivElement {
    const box = el("div", "d2-popover v97-auto d2-abs", parent);
    const [ax, ay] = V97_AUTO_PANEL.at;
    place(box, ax, ay, V97_AUTO_PANEL.size[0], V97_AUTO_PANEL.size[1]);
    box.style.backgroundImage = `url("${v97Art("auto-panel")}")`;
    box.style.setProperty("--v97-check-on", `url("${v97Art("check-on")}")`);
    box.style.setProperty("--v97-check-off", `url("${v97Art("check-off")}")`);
    box.hidden = true;
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-label", TH.d2.autoTitle);
    const title = el("b", "v97-auto-title d2-abs", box);
    place(title, 13, 8, 233, 24);
    title.textContent = TH.d2.autoTitle;
    const list = el("div", "d2-pop-cats", box);
    for (const [i, c] of CATEGORIES.entries()) {
      const lab = el("label", "d2-pop-cat d2-abs", list);
      place(lab, 18 + (i % 2) * 114, 47 + Math.floor(i / 2) * 28, 110, 20);
      // checkbox จริง (คลิก แป้นพิมพ์ โปรแกรมอ่านหน้าจอใช้ได้ตามเดิม) แต่วาดด้วยภาพ check-on / check-off ของ V97
      const cb = el("input", "", lab);
      cb.type = "checkbox";
      cb.dataset.cat = c;
      cb.checked = this.autoRule.categories.includes(c);
      cb.addEventListener("change", () => {
        const set = new Set(this.autoRule.categories);
        if (cb.checked) set.add(c);
        else set.delete(c);
        this.saveAuto({ ...this.autoRule, categories: CATEGORIES.filter((x) => set.has(x)) });
      });
      el("span", "", lab).textContent = TH.d2.categoryName[c]!;
    }
    const keep = el("label", "d2-pop-keep d2-abs", box);
    place(keep, 18, 114, 223, 27);
    el("span", "", keep).textContent = TH.d2.autoKeep;
    const field = el("span", "d2-qty-field d2-abs", keep);
    skin(field, "quantity-field");
    place(field, 114, 0, 65, 27);
    const input = el("input", "d2-input", field);
    input.type = "number";
    input.min = "0";
    input.max = String(AUTO_KEEP_MAX);
    input.value = String(this.autoRule.keep);
    input.setAttribute("aria-label", TH.d2.autoKeep);
    input.addEventListener("change", () => {
      const v = Math.min(AUTO_KEEP_MAX, Math.max(0, Math.floor(Number(input.value) || 0)));
      input.value = String(v);
      this.saveAuto({ ...this.autoRule, keep: v });
    });
    const unit = el("span", "d2-abs", keep);
    place(unit, 191, 0, 32, 27);
    unit.textContent = TH.d2.autoKeepUnit;
    const locked = el("small", "v97-auto-locked d2-abs", box);
    place(locked, 13, 151, 233, 20);
    locked.textContent = TH.d2.autoNoteLocked;
    const saved = el("small", "v97-auto-saved d2-abs", box);
    place(saved, 13, 170, 233, 16);
    saved.textContent = settingsSync.following ? TH.d2.autoNoteAccount : TH.d2.autoNoteSaved;
    return box;
  }

  private closeButton(parent: HTMLElement, onClick: () => void): HTMLButtonElement {
    const b = el("button", "d2-close d2-abs", parent);
    b.type = "button";
    b.setAttribute("aria-label", TH.d2.close);
    img(D2_CLOSE, "", b);
    b.addEventListener("click", onClick);
    return b;
  }

  /** ลากหัวหน้าต่างเพื่อย้าย (ปุ่มในหัวยังกดได้ตามปกติ) */
  private mover(head: HTMLElement, key: "bag" | "shop"): void {
    head.addEventListener("pointerdown", (e) => {
      if (touchMode() || e.button !== 0 || (e.target as HTMLElement).closest("button")) return;
      e.preventDefault();
      const start = { x: e.clientX, y: e.clientY, ox: this.offset[key].x, oy: this.offset[key].y };
      head.setPointerCapture(e.pointerId);
      head.classList.add("dragging");
      const move = (m: PointerEvent) => {
        this.offset[key].x = start.ox + (m.clientX - start.x) / this.fit.scale;
        this.offset[key].y = start.oy + (m.clientY - start.y) / this.fit.scale;
        this.clampOffsets();
      };
      const up = () => {
        head.classList.remove("dragging");
        head.removeEventListener("pointermove", move);
        head.removeEventListener("pointerup", up);
        head.removeEventListener("pointercancel", up);
      };
      head.addEventListener("pointermove", move);
      head.addEventListener("pointerup", up);
      head.addEventListener("pointercancel", up);
    });
  }

  // ---------- คำสั่งของผู้เล่น ----------

  private hideBag(): void {
    this.bagShown = false;
    itemTip().hide();
    this.cancelDrag();
    this.render();
  }

  /** (ร้านยารอบ 2) ร้านนี้มีสินค้าขาย (แท็บซื้อ) */
  private hasStock(): boolean {
    return (this.view?.stock?.length ?? 0) > 0;
  }

  private setTab(t: ShopTab): void {
    if (t === "buy" && !this.hasStock()) t = "sell";
    if (this.tab === t) return;
    this.tab = t;
    this.query = "";
    this.el.search.value = "";
    this.setPopover(false);
    this.bar?.close();
    this.render();
  }

  private toggleLockMode(): void {
    if (!this.lockAvailable) {
      this.deps.notice(TH.d2.lockTownOnly, "info");
      return;
    }
    this.lockMode = !this.lockMode;
    this.render();
  }

  /** เส้นเลือกใต้ตัวกรอง (V97): จาก x+2 ถึง x+กว้าง−3 ของปุ่มที่เลือก */
  private placeUnderline(): void {
    const [ux, uw] = V97_SHOP_FILTER[this.category];
    place(this.el.underline, ux + 2, 252, uw - 5, 3);
  }

  private setPopover(open: boolean): void {
    if (this.popoverOpen === open) return;
    this.popoverOpen = open;
    this.el.popover.hidden = !open;
    this.el.gearBtn.classList.toggle("on", open);
    skin(this.el.gearBtn, open ? "tab-active" : "tab");
  }

  private saveAuto(rule: AutoRule): void {
    this.autoRule = rule;
    try {
      playerStorage.setItem(AUTO_RULE_KEY, formatAutoRule(rule));
    } catch {
      // เก็บไม่ได้ (โหมดส่วนตัว) ใช้ค่าในหน้านี้ต่อ
    }
  }

  private runAuto(): void {
    if (this.tab !== "sell" || this.pending()) return;
    const before = this.carts.sell.size;
    const next = autoSelect(this.carts.sell, this.sources("sell"), this.autoRule);
    this.carts.sell = next;
    this.failed = undefined;
    if (next.size === 0 || (next.size === before && before === 0)) this.deps.notice(TH.d2.autoNone, "info");
    this.render();
  }

  private clearCart(): void {
    if (this.pending()) return;
    this.carts[this.tab].clear();
    if (this.tab === "buy") this.loose = undefined;
    this.failed = undefined;
    this.render();
  }

  /** ใส่/เอาออกจากตะกร้าแท็บปัจจุบัน (ระหว่างรอผลแก้ตะกร้าไม่ได้) */
  private changeCart(fn: (cart: Map<string, number>) => Map<string, number>, tab: ShopTab = this.tab): void {
    if (this.pending()) return;
    this.carts[tab] = fn(this.carts[tab]);
    if (this.failed?.tab === tab) this.failed = undefined;
    this.render();
  }

  /** ของจากกระเป๋าเข้าตะกร้าขาย (คลิกขวา / ลาก) · บอกเหตุถ้าใส่ไม่ได้ */
  private bagToCart(stackId: string, mode: "add" | "toggle"): void {
    if (this.brewing) return;
    if (this.mode !== "shop") return;
    const line = this.bag.find((l) => l.stackId === stackId);
    if (!line) return;
    const src = this.sources("sell").find((s) => s.key === stackId);
    if (!src) {
      this.deps.notice(TH.d2.notBought(line.name), "info");
      return;
    }
    if (src.locked) {
      this.deps.notice(TH.d2.lockedNoSell, "info");
      return;
    }
    if (this.tab !== "sell") this.setTab("sell");
    this.selected.sell = stackId;
    this.changeCart((c) => (mode === "toggle" ? toggle(c, src) : addAll(c, src)), "sell");
  }

  private requestLock(stackId: string): void {
    const line = this.bag.find((l) => l.stackId === stackId);
    if (!line || line.itemTypeId === ITEM.coin || this.lockPending.has(stackId)) return;
    if (!this.lockAvailable || !this.actions) {
      this.deps.notice(TH.d2.lockTownOnly, "info");
      return;
    }
    const want = !(line.locked === true);
    if (this.actions.lock(stackId, want)) this.lockPending.set(stackId, want);
    this.render();
  }

  private confirm(): void {
    const tab = this.tab;
    const a = this.actions;
    if (!a || this.pending() || !this.canConfirm(tab)) return;
    const lines = cartRequestLines(this.carts[tab], this.sources(tab));
    if (lines.length === 0) return;
    // (ร้านยา) แท็บซื้อ: key ของสินค้าคือ itemTypeId (buySources)
    const sent = tab === "sell" ? a.sellCart(lines.map((l) => ({ stackId: l.key, qty: l.qty }))) : tab === "buyback" ? a.buyback(lines.map((l) => ({ entryId: l.key, qty: l.qty }))) : (a.buy?.(lines.map((l) => ({ itemTypeId: l.key, qty: l.qty }))) ?? false);
    if (sent) {
      this.sending = tab;
      this.failed = undefined;
    }
    this.render();
  }

  private pending(): boolean {
    return this.view?.brewPending === true || this.sending !== undefined || this.view?.pending === true || this.view?.buyPending === true;
  }

  private canConfirm(tab: ShopTab): boolean {
    const v = this.view;
    if (!v || this.mode !== "shop") return false;
    const src = this.sources(tab);
    const t = cartTotals(this.carts[tab], src);
    if (t.lines === 0) return false;
    // (ร้านยา) ซื้อ: ฉากรองรับ · (รอบ 2) ทั้งตะกร้าเมื่อ v.buyCart ไม่งั้น 1 ชนิดต่อคำขอ (จำนวนต่อบรรทัดถูกบีบไม่เกิน BUY_MAX_QTY ใน sources) · เงินพอ
    if (tab === "buy") {
      const after = balanceAfter(tab, this.wallet, t.total);
      return typeof this.actions?.buy === "function" && (t.lines === 1 || v.buyCart === true) && after !== undefined && after >= 0;
    }
    if (tab === "buyback") {
      const after = balanceAfter(tab, this.wallet, t.total);
      return v.cart === true && after !== undefined && after >= 0;
    }
    return v.cart === true || t.lines === 1;
  }

  // ---------- ข้อมูลที่แสดง ----------

  private sources(tab: ShopTab): CartSource[] {
    const v = this.view;
    if (!v) return [];
    if (tab === "sell") {
      const lines = this.bag.map((l) => ({ ...l, locked: l.locked === true }));
      return sellSources(lines, v.offers, ITEM.coin);
    }
    if (tab === "buyback") return v.cart ? buybackSources(v.buyback ?? [], this.deps.nameOf) : [];
    // (ร้านยา) เซิร์ฟเวอร์รับไม่เกิน BUY_MAX_QTY ต่อบรรทัด · (N5) อุปกรณ์ซื้อได้หลายชิ้นต่อชนิด
    // (G7.3) เท่าที่น้ำหนักกระเป๋ายังรับได้ รวมของอื่นในตะกร้าแล้ว
    const load = bagLoad(this.bag);
    return buySources(v.stock ?? [], this.deps.nameOf, (id) => buyLineMax(this.deps.maxStack(id), buyFits(load, bagLimit(), this.carts.buy, id), BUY_MAX_QTY));
  }

  // ---------- วาด ----------

  private render(): void {
    // (G8.39) กำลังพิมพ์จำนวนอยู่แล้วข้อมูลร้านเปลี่ยน: พิมพ์ต่อได้
    keepTyping(this.root, () => this.draw());
  }

  private draw(): void {
    if (this.mode === "closed") return;
    if (this.root.hidden) this.v97Art = loadV97Art(true);
    this.root.hidden = false;
    // ตะกร้าตามกระเป๋า/รายการล่าสุดที่เซิร์ฟเวอร์ยืนยัน (ไม่ตัดระหว่างรอผล ให้เห็นสิ่งที่ส่งไป)
    if (!this.pending()) for (const t of TABS) this.carts[t] = reconcile(this.carts[t], this.sources(t));
    const shop = this.mode === "shop";
    this.bagPanel.hidden = !this.bagShown;
    this.shopPanel.hidden = !shop;
    this.root.classList.toggle("menu", !shop);
    this.renderBag();
    if (shop) this.renderShop();
  }

  private renderBag(): void {
    if (!this.bagShown) return;
    const shop = this.mode === "shop";
    const items = this.bag.filter((l) => l.itemTypeId !== ITEM.coin);
    const shown = filterSources(
      items.map((l) => ({ ...l, itemTypeId: l.itemTypeId ?? "" })),
      this.bagCategory,
      this.bagQuery,
    );
    const shownIds = new Set(shown.map((l) => l.stackId));
    const load = bagLoad(items);
    this.el.capacity.textContent = loadText(load);
    this.el.capacity.dataset.load = loadTone(load);
    const lb = this.el.lockBtn;
    lb.replaceChildren();
    img(d2Art("badge-locked"), "d2-lock-ico", lb);
    el("span", "", lb).textContent = this.lockMode ? TH.d2.lockModeOn : TH.d2.lockMode;
    lb.classList.toggle("on", this.lockMode);
    lb.style.setProperty("--d2-skin", d2BorderImage(this.lockMode ? "tab-active" : "tab"));
    lb.classList.toggle("off", !this.lockAvailable);
    lb.title = this.lockAvailable ? "" : TH.d2.lockTownOnly;
    lb.setAttribute("aria-pressed", String(this.lockMode));

    const cart = this.carts.sell;
    const grid = this.el.slots;
    const count = bagSlotCount(items.length, 6);
    while (grid.childElementCount < count) this.makeSlot(grid);
    while (grid.childElementCount > count) grid.lastElementChild?.remove();
    // ของที่ค้นหาเจอขึ้นก่อน ช่องที่เหลือว่าง
    const order = [...shown, ...items.filter((l) => !shownIds.has(l.stackId)).map(() => undefined)];
    [...grid.children].forEach((node, i) => {
      const slot = node as HTMLElement;
      const l = i < shown.length ? order[i] : undefined;
      this.fillSlot(slot, l && items.find((x) => x.stackId === l.stackId), shop ? cart : undefined);
    });
    grid.classList.toggle("lock-mode", this.lockMode);

    // พ่อค้าข้างกระเป๋าเฉพาะตอนเปิดร้าน · จากเมนูแสดงเงินแทน
    this.el.merchant.hidden = !shop;
    this.el.walletRow.hidden = shop;
    if (shop) {
      this.el.merchantName.textContent = this.view?.npcName || this.view?.title || "";
      const prim = this.isPrim;
      this.el.merchant.classList.toggle("prim-merchant", prim || this.isBron);
      const url = this.isBron ? PORTRAIT.smith : prim ? PORTRAIT.prim : d2Art("merchant");
      if (this.el.portrait.getAttribute("src") !== url) {
        // (G8.27 แชมป์ 23 ธ.ค.) ระหว่างโหลดรูปใหม่ ซ่อนไว้ ไม่ให้รูปคนขายคนก่อนค้าง (เปิดร้านพริมครั้งแรกเคยเห็นนักผจญภัยชาย)
        const img = this.el.portrait;
        img.style.visibility = "hidden";
        img.onload = () => { if (img.getAttribute("src") === url) img.style.visibility = ""; };
        img.src = url;
        if (img.complete && img.naturalWidth > 0) img.style.visibility = "";
      }
      const lines = this.isBron && this.forge.active ? ["ตีบวกได้แม้กำลังสวมอยู่", "พลาดแล้วของไม่แตก!"] : this.isBron ? ["อาวุธต้องเลือกให้ถนัดมือ", "ชุดฝึกหัดใช้ได้ทุกอาชีพ!"] : !prim ? TH.d2.merchantSays[this.tab] ?? [] : this.brewing
        ? ["มีสมุนไพรติดกระเป๋ามาไหมคะ", "เลือกสูตรแล้วมาคราฟต์กันค่ะ"]
        : this.tab === "buy" ? ["ลองดูสรรพคุณก่อนได้นะคะ", "ถูกใจแล้วค่อยใส่ตะกร้าค่ะ"]
        : this.tab === "sell" ? ["พริมรับซื้อยาทั้งหกชนิดค่ะ", "เลือกขวดที่อยากขายได้เลยนะคะ"]
        : ["อยากได้ยาที่ขายไปคืนไหมคะ", "เลือกดูรายการได้เลยค่ะ"];
      this.el.merchantLines.replaceChildren(...lines.map((t) => Object.assign(document.createElement("span"), { textContent: t })));
      this.el.bagTip.textContent = this.forge.active ? "เลือกอุปกรณ์ทางซ้ายเพื่อดูผลการตีบวก" : prim && this.brewing ? "กดวัตถุดิบในสูตรเพื่อดูแหล่งที่มา" : prim && this.tab === "buy" ? "เลือกยาเพื่ออ่านรายละเอียดก่อนใส่ตะกร้า" : TH.d2.bagTip[this.tab] ?? "";
    } else {
      this.el.walletRow.replaceChildren();
      coin(this.el.walletRow, 28);
      el("span", "", this.el.walletRow).textContent = TH.d2.wallet;
      el("b", "", this.el.walletRow).textContent = this.wallet === undefined ? "—" : formatCount(this.wallet);
      this.el.bagTip.textContent = this.lockAvailable ? TH.d2.menuTip : TH.d2.lockTownOnly;
    }
  }

  private makeSlot(grid: HTMLElement): void {
    const slot = el("div", "d2-slot", grid);
    skin(slot, "slot-empty");
    slot.setAttribute("role", "gridcell");
    slot.addEventListener("click", () => {
      if (this.suppressClick) return;
      const id = slot.dataset.stack;
      if (!id) return;
      if (this.lockMode) return this.requestLock(id);
      if (this.mode === "shop" && this.tab === "sell") {
        // (G15.51) จอสัมผัสไม่มีคลิกขวา: แตะ = ใส่หรือเอาออกจากตะกร้าขาย
        if (touchMode()) return this.bagToCart(id, "toggle");
        this.selected.sell = id;
        this.renderShop();
      }
    });
    slot.addEventListener("contextmenu", (e) => {
      e.preventDefault();
      const id = slot.dataset.stack;
      if (!id || this.lockMode) return;
      this.bagToCart(id, "toggle");
    });
    slot.addEventListener("pointerdown", (e) => this.beginItemDrag(e, slot));
    // (G7.113) ชี้ค้าง ~100 ms = กล่องรายละเอียดชุดเดียวกับกระเป๋า · ลากไปแถบลัดแล้วกล่องปิด
    hoverItem(slot, () => {
      const id = slot.dataset.stack;
      return id && this.mode !== "closed" && !this.lockMode ? this.bag.find((b) => b.stackId === id) : undefined;
    });
  }

  private fillSlot(slot: HTMLElement, line: BagLine | undefined, cart: Map<string, number> | undefined): void {
    const better = isUpgrade(line); // (G7.129) ▲ มุมช่อง: ใส่ได้ตอนนี้และดีกว่าที่ใส่อยู่
    const key = line ? `${line.stackId}|${line.qty}|${line.forgeLevel ?? 0}|${line.locked ? 1 : 0}|${cart?.get(line.stackId) ?? ""}|${this.lockPending.has(line.stackId) ? 1 : 0}|${better ? 1 : 0}` : "";
    if (slot.dataset.key === key) return;
    slot.dataset.key = key;
    slot.replaceChildren();
    paintQuality(slot, line);
    slot.removeAttribute("title"); // (G7.113) กล่องขึ้นตอนชี้แทนป้ายของเบราว์เซอร์
    if (!line) {
      delete slot.dataset.stack;
      delete slot.dataset.item;
      slot.style.setProperty("--d2-skin", d2BorderImage("slot-empty"));
      slot.className = "d2-slot d2-skin empty";
      slot.removeAttribute("aria-label");
      return;
    }
    const inCart = cart?.get(line.stackId);
    slot.dataset.stack = line.stackId;
    slot.dataset.item = line.itemTypeId ?? "";
    slot.className = `d2-slot d2-skin${inCart ? " in-cart" : ""}${line.locked ? " locked" : ""}${this.lockPending.has(line.stackId) ? " lock-pending" : ""}`;
    slot.style.setProperty("--d2-skin", d2BorderImage(inCart ? "slot-selected" : "slot-item"));
    itemIcon(line.itemTypeId ?? "", slot, 40, "d2-slot-ico", 64);
    const q = el("span", `d2-slot-qty${line.forgeLevel ? " forged" : ""}`, slot);
    q.textContent = line.forgeLevel ? "+" + line.forgeLevel : inCart && inCart < line.qty ? `${formatCount(inCart)}/${formatCount(line.qty)}` : formatCount(line.qty);
    if (line.locked) sprite("badge-locked", slot, 33, -4, "d2-badge");
    else if (inCart) sprite("badge-checked", slot, 33, -4, "d2-badge");
    if (better) upgradeMark(slot);
    slot.setAttribute("aria-label", `${line.name} ${formatCount(line.qty)}${line.locked ? ` ${TH.d2.lockedTag}` : ""}${better ? ` ${TH.compare.mark}` : ""}`);
  }

  /** ชิ้นจริงของแถวนี้ (ระดับ ออปชัน ตีบวก) · แท็บซื้อ = ของใหม่จากร้าน ไม่มีชิ้น */
  private sourceOf(tab: ShopTab, key: string) {
    return tab === "buyback" ? this.view?.buyback?.find((b) => b.entryId === key) : tab === "sell" ? this.bag.find((b) => b.stackId === key) : undefined;
  }

  private renderShop(): void {
    const v = this.view;
    if (!v || this.mode !== "shop") return;
    const tab = this.tab;
    const prim = this.isPrim;
    this.shopPanel.classList.toggle("bron", this.isBron);
    this.shopPanel.classList.toggle("bron-buy", this.isBron && tab === "buy");
    this.el.section.parentElement!.classList.toggle("bron-hide", this.isBron);
    this.el.sectionRight.classList.toggle("bron-hide", this.isBron);
    this.shopPanel.classList.toggle("prim", prim);
    this.shopPanel.classList.toggle("buying", prim && tab === "buy");
    this.shopPanel.classList.toggle("selling", prim && tab === "sell");
    this.shopPanel.classList.toggle("brewing", this.brewing);
    this.el.section.parentElement!.classList.toggle("prim-hide", prim);
    this.el.sectionRight.classList.toggle("prim-hide", prim);
    this.el.search.parentElement!.classList.toggle("prim-search", prim);
    this.el.search.placeholder = prim ? this.brewing ? "ค้นหาสูตรยา" : "ค้นหาชื่อยา" : TH.d2.search;
    this.el.search.setAttribute("aria-label", this.el.search.placeholder);
    this.prim.show(prim, this.brewing);
    this.el.title.textContent = prim ? "ร้านน้ำยาของพริม" : this.isBron ? "โรงตีเหล็กของบรอน" : TH.d2.shopTitle;
    setWallet(this.el.wallet, "shop", this.wallet === undefined ? "—" : formatCount(this.wallet));
    this.forge.render(v);
    if (this.forge.active) return;
    if (this.brewing) {
      this.prim.render(this.bag, this.wallet??0, this.query, !!v.canBrew && !this.pending(), (id, qty) => {
        if (!this.pending() && this.actions?.brew?.(id, qty)) this.render();
      });
      return;
    }
    this.el.section.textContent = TH.d2.section[tab] ?? "";
    const sell = tab === "sell";
    this.el.autoBtn.hidden = !sell;
    this.el.gearBtn.hidden = !sell;
    if (!sell) this.setPopover(false);
    const bb = this.sources("buyback").length;
    this.el.sectionRight.textContent = tab === "buy" ? TH.d2.buyHint : tab === "buyback" ? TH.d2.buybackCount(bb) : "";
    this.el.sectionRight.hidden = sell;
    this.el.autoBtn.disabled = this.pending();
    // (ร้านยารอบ 2 · เจ้าของขอ 14 ธ.ค.) ร้านที่ไม่มีสินค้าขาย (ร้านรับซื้อ) ไม่มีแท็บซื้อ · แท็บที่เหลือเลื่อนมาชิดซ้าย
    const shown = TABS.filter((t) => t !== "buy" || this.hasStock());
    for (const t of TABS) {
      const b = this.el.tabs[t];
      const at = shown.indexOf(t);
      b.style.display = at < 0 ? "none" : "";
      if (at >= 0) place(b, 34 + at * 178, 158, 169, 46);
      const on = t === tab;
      skin(b, on ? "tab-active" : "tab");
      b.classList.toggle("on", on);
      b.setAttribute("aria-pressed", String(on));
    }
    for (const c of ["all", ...CATEGORIES] as CategoryFilter[]) this.el.cats[c].classList.toggle("on", c === this.category);
    this.placeUnderline();
    // ตัวเลือกเรียงตามแท็บ
    const sort = this.el.sort;
    const keys = SORTS[tab];
    if (sort.dataset.tab !== tab) {
      sort.dataset.tab = tab;
      sort.replaceChildren(...keys.map((k) => Object.assign(document.createElement("option"), { value: k, textContent: TH.d2.sort[k] ?? k })));
    }
    if (!keys.includes(this.sorts[tab])) this.sorts[tab] = keys[0]!;
    sort.value = this.sorts[tab];
    this.renderCatalog();
    this.renderCart();
  }

  private renderCatalog(): void {
    const v = this.view;
    if (!v || this.mode !== "shop") return;
    const tab = this.tab;
    const all = this.sources(tab);
    const list = this.isBron && tab === "buy" ? all : sortSources(filterSources(all, this.category, this.query), this.sorts[tab]);
    const cart = this.carts[tab];
    const preview = this.isPrim && tab === "buy" && !this.bar;
    const picked = this.bar ? barLine(cart, this.selected[tab]) : undefined;
    if (preview && !list.some(s => s.key === this.selected.buy)) {
      this.selected.buy = list[0]?.key;
      this.buyQty = 1;
    }
    const grid = this.el.catalog;
    // (G8.40) วาดการ์ดใหม่ทั้งรายการแล้วรายการเด้งขึ้นบน: รายการเดิมกลับไปที่เดิม · เปลี่ยนแท็บ หมวด คำค้น หรือการเรียง = เริ่มที่บนสุด
    const listKey = JSON.stringify([tab, this.category, this.query, this.sorts[tab]]);
    const top = listKey === this.listKey ? grid.scrollTop : 0;
    this.listKey = listKey;
    grid.replaceChildren();
    for (const c of ["all", ...CATEGORIES] as CategoryFilter[]) this.el.cats[c].classList.toggle("on", c === this.category);
    this.placeUnderline();
    if (list.length === 0) {
      const empty = el("p", "d2-empty", grid);
      empty.textContent =
        all.length > 0 ? TH.d2.noMatch : tab === "buy" ? TH.d2.buyEmpty : tab === "buyback" ? (v.cart ? TH.d2.buybackEmpty : TH.d2.buybackOff) : TH.d2.sellEmpty;
    }
    let lastGroup: boolean | undefined;
    for (const s of list) {
      const inCart = cart.get(s.key);
      const state = cardState(s, inCart);
      if (this.isBron && tab === "buy") {
        const weapon = s.itemTypeId.startsWith("weapon.");
        if (weapon !== lastGroup) bronGroup(grid, weapon);
        lastGroup = weapon;
      }
      const card = el("button", `d2-card ${state}`, grid);
      card.type = "button";
      card.dataset.key = s.key;
      card.dataset.item = s.itemTypeId;
      const source = this.sourceOf(tab, s.key);
      paintQuality(card, source ?? { itemTypeId: s.itemTypeId });
      card.removeAttribute("title");
      skin(card, state === "locked" ? "card-locked" : state === "full" ? "card-full" : state === "selected" ? "card-selected" : "card-item");
      el("span", "d2-card-qty", card).textContent = tab === "buy" ? "" : `×${formatCount(s.max)}`;
      if (state === "locked") sprite("badge-locked", card, 97.5, 5.5, "d2-badge");
      else if (inCart) sprite("badge-checked", card, 97.5, 5.5, "d2-badge");
      // (G7.113 G7.126) ชี้การ์ดค้าง = กล่องรายละเอียดชุดเดียวกับกระเป๋า ทุกร้านรวมร้านบรอน
      hoverItem(card, () => (tab === "buy" ? { itemTypeId: s.itemTypeId, name: s.name } : { ...source, itemTypeId: s.itemTypeId, name: s.name, qty: s.max }));
      // (G7.129) ▲ บนการ์ด: ใส่ได้ตอนนี้และดีกว่าที่ใส่อยู่
      const better = isUpgrade({ ...(tab === "buy" ? {} : source), itemTypeId: s.itemTypeId, name: s.name });
      if (better) upgradeMark(card);
      itemIcon(s.itemTypeId, card, this.isBron ? (tab === "buy" ? 72 : 61) : this.isPrim ? 61 : 48, "d2-card-ico", 48);
      if (preview) {
        const active = s.key === this.selected.buy;
        card.classList.toggle("preview", active);
        card.setAttribute("aria-pressed", String(active));
      }
      if (this.bar) card.classList.toggle("tf-on", s.key === picked);
      el("b", "d2-card-name", card).textContent = s.name;
      const price = el("span", "d2-card-price", card);
      if (state === "locked") price.textContent = TH.d2.lockedTag;
      else {
        if (this.isPrim) potionEffect(price, s.itemTypeId);
        coin(price, 18);
        el("span", "", price).textContent = s.price === undefined ? "—" : formatCount(s.price);
      }
      card.setAttribute("aria-label", `${s.name} ×${s.max}${state === "locked" ? ` ${TH.d2.lockedTag}` : ""}${better ? ` ${TH.compare.mark}` : ""}`);
      card.addEventListener("click", () => {
        if (this.bar && tab === "buy") return this.pickBuy(s.key);
        this.selected[tab] = s.key;
        if (preview) {
          this.buyQty = 1;
          this.renderCatalog();
          return;
        }
        if (state === "locked") {
          this.deps.notice(TH.d2.lockedNoSell, "info");
          this.renderCatalog();
          return;
        }
        // (ร้านยารอบ 2 · เจ้าของขอ 14 ธ.ค.) แท็บซื้อใส่ตะกร้าทีละ 1 ชิ้น (เพดาน 9,999 ใหญ่เกินเป็นค่าเริ่ม) · แท็บอื่นใส่ทั้งกองเหมือนเดิม
        // (N17) ติ๊กถูกอยู่แล้ว = คลิกซ้ายเอาออก เหมือนคลิกขวา
        if (cart.has(s.key)) this.changeCart((c) => remove(c, s.key));
        else if (cartable(s)) this.changeCart((c) => (tab === "buy" ? setQty(c, s, 1) : addAll(c, s)));
        else this.renderCatalog();
      });
      card.addEventListener("contextmenu", (e) => {
        e.preventDefault();
        if (preview || !cartable(s)) return;
        if (tab === "buy") this.changeCart((c) => (c.has(s.key) ? remove(c, s.key) : setQty(c, s, 1)));
        else this.changeCart((c) => toggle(c, s));
      });
    }
    this.fitCardNames();
    this.renderDetail(preview ? list : all);
    grid.scrollTop = top;
    itemTip().hideDetached();
  }

  /** (G15.48) ชื่อการ์ดที่ยาวเกินกล่อง: ลดตัวอักษรเฉพาะชื่อนั้น ไม่ต่ำกว่า 14 px (fit-names.ts) */
  private fitCardNames(): void {
    if (this.root.hidden) return;
    fitNames([...this.el.catalog.querySelectorAll<HTMLElement>(".d2-card-name")]);
  }

  private renderDetail(all: readonly CartSource[]): void {
    const tab = this.tab;
    const cart = this.carts[tab];
    const key = this.selected[tab];
    const s = all.find((x) => x.key === key) ?? all.find((x) => cart.has(x.key)) ?? all[0];
    const d = this.el.detail;
    d.replaceChildren();
    d.hidden = this.isBron || !s || !!this.bar;
    if (d.hidden) return;
    const preview = this.isPrim && tab === "buy";
    d.classList.toggle("prim-buy", preview);
    if (!s) return;
    if (preview) {
      const inCart = cart.get(s.key) ?? 0;
      const funds = (this.wallet ?? 0) - cartTotals(cart, this.sources(tab)).total;
      const max = this.pending() || !s.price ? 0 : Math.min(s.max - inCart, Math.floor(funds / s.price));
      const qty = this.buyQty;
      buyDetails(d, s, qty, max, n => {
        this.buyQty = n;
        keepTyping(d, () => this.renderDetail(all));
      }, () => {
        this.buyQty = 1;
        this.changeCart(current => setQty(current, s, (current.get(s.key) ?? 0) + qty));
      });
      return;
    }
    const box = el("span", "d2-detail-slot", d);
    skin(box, "slot-item");
    paintQuality(box, this.sourceOf(tab, s.key) ?? { itemTypeId: s.itemTypeId });
    box.removeAttribute("title");
    itemIcon(s.itemTypeId, box, 40, "", 48);
    el("b", "d2-detail-name", d).textContent = s.name;
    const kind = tab === "buyback" ? TH.d2.soldItem : TH.d2.categoryName[categoryOf(s.itemTypeId)];
    el("span", "d2-detail-sub", d).textContent = `${kind} · ${s.price === undefined ? "—" : TH.d2.each(formatCount(s.price))}`;
    const n = cart.get(s.key);
    const right = el("span", "d2-detail-in", d);
    right.textContent = s.locked ? TH.d2.lockedTag : n ? TH.d2.inCart(n) : "";
  }

  /** (G8.39) จำนวนมากสุดของบรรทัด: ไม่เกินที่มีหรือที่เงินพอ (เงินที่เหลือหลังหักบรรทัดอื่น) */
  private lineMax(tab: ShopTab, s: CartSource, cart: ReadonlyMap<string, number>): number {
    if (tab === "sell") return s.max;
    const others = cartTotals(cart, this.sources(tab)).total - (cart.get(s.key) ?? 0) * (s.price ?? 0);
    return payable(s.max, s.price, this.wallet === undefined ? undefined : this.wallet - others);
  }

  private renderCart(): void {
    const v = this.view;
    if (!v) return;
    const tab = this.tab;
    const src = this.sources(tab);
    const by = new Map(src.map((s) => [s.key, s]));
    const cart = this.carts[tab];
    const t = cartTotals(cart, src);
    const pending = this.pending();
    this.el.cartCount.textContent = TH.d2.cartCount(t.lines, t.items);
    const box = this.el.cartLines;
    const cartTop = box.scrollTop; // (G8.40) ตะกร้าก็อยู่ที่เดิมเมื่อแก้จำนวน
    box.replaceChildren();
    if (cart.size === 0) el("p", "d2-empty d2-cart-empty", box).textContent = `${TH.d2.cartEmpty}\n${TH.d2.cartHint[tab] ?? ""}`;
    for (const [key, qty] of cart) {
      const s = by.get(key);
      if (!s) continue;
      const failed = this.failed?.tab === tab && this.failed.key === key;
      const widePrice = (s.price ?? 0) >= 100_000 || qty * (s.price ?? 0) >= 100_000;
      const line = el("div", `d2-line${failed ? " failed" : ""}${widePrice ? " wide-price" : ""}`, box);
      skin(line, "cart-line");
      line.dataset.key = key;
      const ico = el("span", "d2-line-ico", line);
      paintQuality(ico, this.sourceOf(tab, key) ?? { itemTypeId: s.itemTypeId });
      ico.removeAttribute("title");
      itemIcon(s.itemTypeId, ico, 40, "", 48);
      const name = el("b", "d2-line-name", line);
      name.textContent = s.name;
      name.title = s.name;
      const sum = el("span", "d2-line-sum", line);
      coin(sum, 20);
      el("span", "", sum).textContent = formatCount(qty * (s.price ?? 0));
      const x = el("button", "d2-line-x", line);
      x.type = "button";
      skin(x, "quantity-button");
      x.textContent = "✕";
      x.setAttribute("aria-label", TH.d2.removeLine);
      x.disabled = pending;
      x.addEventListener("click", () => this.changeCart((c) => remove(c, key)));
      const step = (cls: string, label: string, aria: string, next: () => number, disabled: boolean) => {
        const b = el("button", `d2-step ${cls}`, line);
        b.type = "button";
        skin(b, "quantity-button");
        b.textContent = label;
        // ปุ่ม −/+ ใช้ภาพ V97 14 × 14 กลางปุ่มเดิม 29 × 27 · ชื่อปุ่มสำหรับโปรแกรมอ่านหน้าจอคงเดิม (aria-label)
        if (cls === "less" || cls === "more") {
          const icon = img(v97Art(cls === "less" ? "minus" : "plus"), "d2-step-ico", b);
          icon.setAttribute("aria-hidden", "true");
          icon.width = icon.height = V97_STEP_ICON;
        }
        b.setAttribute("aria-label", aria);
        b.disabled = pending || disabled;
        b.addEventListener("click", () => this.changeCart((c) => setQty(c, s, next())));
        return b;
      };
      step("min", TH.d2.min, TH.d2.min, () => 1, qty <= 1);
      step("less", "", TH.d2.less, () => qty - 1, qty <= 1);
      const field = el("span", "d2-qty-field", line);
      skin(field, "quantity-field");
      // (G8.39) พิมพ์จำนวนได้ ไม่เกินที่มีหรือที่เงินพอ (เงินที่เหลือหลังหักบรรทัดอื่น) · ปุ่มสูงสุดใช้เลขเดียวกัน
      const max = this.lineMax(tab, s, cart);
      qtyInput(field, { key: "cart-" + key, className: "d2-input", value: qty, max, label: `${TH.d2.qty} ${s.name}`, disabled: pending, set: (n) => this.changeCart((c) => setQty(c, s, n)) });
      step("more", "", TH.d2.more, () => qty + 1, qty >= max);
      step("max", TH.d2.max, TH.d2.max, () => max, qty === max);
      el("span", "d2-line-each", line).textContent = `× ${formatCount(s.price ?? 0)}`;
    }

    box.scrollTop = cartTop;

    // สรุปยอด
    const after = balanceAfter(tab, this.wallet, t.total);
    const short = tab !== "sell" && after !== undefined && after < 0;
    const tot = this.el.totals;
    tot.replaceChildren();
    const row = (cls: string, label: string, value: string) => {
      const r = el("div", `d2-sum ${cls}`, tot);
      el("span", "", r).textContent = label;
      const right = el("b", "", r);
      coin(right, cls === "after" ? 26 : 20);
      el("span", "", right).textContent = value;
      return r;
    };
    row("total", TH.d2.total[tab] ?? "", `${tab === "sell" && t.total > 0 ? "+" : ""}${formatCount(t.total)}`);
    row("wallet", TH.d2.wallet, this.wallet === undefined ? "—" : formatCount(this.wallet));
    el("div", "d2-sum-rule", tot);
    row(`after${short ? " short" : ""}`, TH.d2.after[tab] ?? "", after === undefined ? "—" : formatCount(after));

    const oneOnly = tab === "sell" && !v.cart && t.lines > 1;
    const oneKind = tab === "buy" && t.lines > 1 && v.buyCart !== true;
    this.el.note.textContent = short ? TH.d2.notEnough : oneOnly ? TH.d2.oneLineOnly : oneKind ? TH.potion.oneKindOnly(BUY_MAX_QTY) : (TH.d2.note[tab] ?? "");
    this.el.note.parentElement?.classList.toggle("warn", short || oneOnly || oneKind);
    const c = this.el.confirm;
    c.replaceChildren();
    el("span", "d2-confirm-tick", c).textContent = "✓";
    el("span", "", c).textContent = pending ? TH.d2.sending : (TH.d2.confirm[tab] ?? "");
    c.disabled = pending || !this.canConfirm(tab);
    c.classList.toggle("busy", pending);
    this.el.clear.disabled = pending || cart.size === 0;
    if (this.bar) this.renderBar(this.bar, tab, by, t, after, short, oneOnly || oneKind);
  }

  /** (G15.57) แถบล่าง: ค่าเดียวกับตะกร้าทุกตัว ปุ่มยืนยันเป็นปุ่มเดิม ย่อคำเป็นชื่อแท็บ (ซื้อ ขาย ซื้อคืน) */
  private renderBar(bar: TouchShopBar, tab: ShopTab, by: ReadonlyMap<string, CartSource>, t: { lines: number; total: number }, after: number | undefined, short: boolean, blocked: boolean): void {
    const cart = this.carts[tab];
    const pending = this.pending();
    const s = by.get(barLine(cart, this.selected[tab]) ?? "");
    const buy = tab === "buy";
    const kept = buy && t.lines > 0 && !(this.loose !== undefined && cart.has(this.loose));
    const effect = s && buy ? effectText(s.itemTypeId) : "";
    const each = s?.price === undefined ? "" : TH.d2.each(formatCount(s.price));
    bar.show({
      itemTypeId: s?.itemTypeId,
      quality: s && this.sourceOf(tab, s.key)?.quality,
      name: s?.name ?? TH.d2.cartHint[tab] ?? "",
      sub: !s ? "" : blocked ? this.el.note.textContent ?? "" : [buy ? effect : `×${formatCount(s.max)}`, each].filter(Boolean).join(" · "),
      qty: s ? cart.get(s.key) ?? 1 : 1,
      max: !s || pending ? 0 : this.lineMax(tab, s, cart),
      total: `${tab === "sell" && t.total > 0 ? "+" : ""}${formatCount(t.total)}`,
      note: t.lines === 0 ? TH.d2.total[tab] ?? "" : short ? TH.d2.notEnough : t.lines > 1 || kept ? `${t.lines} รายการ` : `${TH.d2.after[tab] ?? ""} ${after === undefined ? "—" : formatCount(after)}`,
      warn: short || blocked,
      sheet: t.lines > 0,
      extraOff: !s || pending || (buy ? this.loose !== s.key : cart.get(s.key) === this.lineMax(tab, s, cart)),
    });
    this.el.confirm.lastElementChild!.textContent = pending ? TH.d2.sending : TH.d2.tabs[tab] ?? "";
    const x = bar.extra;
    const kind = buy ? "keep" : "max";
    if (x.dataset.kind === kind) return;
    x.dataset.kind = kind;
    x.replaceChildren();
    if (buy) {
      hudIcon(ICON.chest, x, 28);
      el("b", "", x).textContent = "+";
      x.setAttribute("aria-label", "เพิ่มลงตะกร้า");
    } else {
      x.textContent = TH.d2.max;
      x.removeAttribute("aria-label");
    }
  }

  // ---------- ลากของจากกระเป๋า ----------

  private beginItemDrag(e: PointerEvent, slot: HTMLElement): void {
    const id = slot.dataset.stack;
    if (e.button !== 0 || !id || this.drag || this.lockMode || this.mode !== "shop") return;
    this.drag = { stackId: id, startX: e.clientX, startY: e.clientY, pointerId: e.pointerId };
    const drag = this.drag;
    slot.setPointerCapture(e.pointerId);
    const move = (m: PointerEvent) => {
      const d = this.drag;
      if (d !== drag || m.pointerId !== d.pointerId) return;
      if (!d.ghost && Math.hypot(m.clientX - d.startX, m.clientY - d.startY) < DRAG_START_PX) return;
      if (!d.ghost) {
        const line = this.bag.find((l) => l.stackId === d.stackId);
        if (line?.itemTypeId) d.hotbar = this.deps.showHotbar?.(line.itemTypeId, this.root);
        d.ghost = el("div", "d2-ghost d2-abs", this.root);
        itemIcon(line?.itemTypeId ?? "", d.ghost, 44, "", 64);
        this.shopPanel.classList.add("drop-ready");
      }
      // The bar is in screen coordinates, outside the scaled D2 stage.
      const bounds = this.root.getBoundingClientRect();
      place(d.ghost, m.clientX - bounds.left - 22, m.clientY - bounds.top - 22);
      const over = this.dropTarget(m.clientX, m.clientY);
      this.el.cart.classList.toggle("drop-over", over);
    };
    const up = (u: PointerEvent) => {
      const d = this.drag;
      if (u.pointerId !== e.pointerId) return;
      slot.removeEventListener("pointermove", move);
      slot.removeEventListener("pointerup", up);
      slot.removeEventListener("pointercancel", up);
      slot.removeEventListener("lostpointercapture", up);
      if (drag.ghost && u.type === "pointerup") {
        // Esc may already have cancelled the drag. Do not turn the release into a sale click.
        this.suppressClick = true;
        setTimeout(() => (this.suppressClick = false), 0);
      }
      if (d !== drag) return;
      const dragged = Boolean(d.ghost);
      const valid = dragged && u.type === "pointerup" && this.mode === "shop" && !this.lockMode &&
        this.bag.some(line => line.stackId === d.stackId && line.qty > 0);
      const drop = valid && !d.hotbar?.drop(u.clientX, u.clientY) && this.dropTarget(u.clientX, u.clientY);
      this.cancelDrag();
      if (drop) this.bagToCart(d.stackId, "add");
    };
    slot.addEventListener("pointermove", move);
    slot.addEventListener("pointerup", up);
    slot.addEventListener("pointercancel", up);
    slot.addEventListener("lostpointercapture", up);
  }

  /** ปล่อยบนตะกร้า (กรอบตะกร้า สรุปยอด หรือคอลัมน์ตะกร้า) */
  private dropTarget(x: number, y: number): boolean {
    const hit = document.elementFromPoint(x, y);
    if (hit?.closest('[data-drop="cart"]')) return true;
    const r = this.el.cart.getBoundingClientRect();
    const t = this.el.totals.getBoundingClientRect();
    return x >= r.left && x <= r.right && y >= r.top && y <= t.bottom;
  }

  private cancelDrag(): void {
    const d = this.drag;
    this.drag = undefined;
    d?.hotbar?.close();
    d?.ghost?.remove();
    this.shopPanel.classList.remove("drop-ready");
    this.el?.cart.classList.remove("drop-over");
  }

  // ---------- ทดสอบ ----------

  /** สิ่งที่แสดงอยู่ พร้อมกล่องบนจอให้สคริปต์คลิกเมาส์จริง (tools/e2e/town.mjs) */
  read() {
    const tab = this.tab;
    const src = this.sources(tab);
    const t = cartTotals(this.carts[tab], src);
    const q = <E extends Element>(root: Element, sel: string) => [...root.querySelectorAll<E>(sel)];
    return {
      open: this.isOpen,
      artReady: [...this.preload, ...this.v97Art].every((i) => i.complete && i.naturalWidth > 0) && boardPictureReady(),
      artMissing: [...this.preload, ...this.v97Art].filter((i) => i.src && i.complete && i.naturalWidth === 0).map((i) => i.src),
      mode: this.mode,
      bagOpen: this.bagOpen,
      shopOpen: this.shopOpen,
      npcId: this.view?.npcId,
      tab,
      cartSupported: this.view?.cart === true,
      pending: this.pending(),
      lockMode: this.lockMode,
      lockAvailable: this.lockAvailable,
      lockPending: [...this.lockPending.keys()],
      wallet: this.wallet,
      walletPill: { text: this.el.wallet.textContent ?? "", box: boxOf(this.el.wallet) },
      filters: (["all", ...CATEGORIES] as CategoryFilter[]).map((c) => {
        const icon = this.el.cats[c].querySelector<HTMLImageElement>(".d2-cat-img");
        return { id: c, on: this.el.cats[c].classList.contains("on"), box: boxOf(this.el.cats[c]), iconLoaded: !!icon && icon.complete && icon.naturalWidth > 0, iconSrc: icon?.src ?? "" };
      }),
      underline: boxOf(this.el.underline),
      capacity: this.el.capacity.textContent,
      scale: this.fit.scale,
      panels: { bag: this.bagShown ? boxOf(this.bagPanel) : null, shop: this.shopOpen ? boxOf(this.shopPanel) : null, bagHead: boxOf(this.bagPanel.querySelector(".d2-head")), shopHead: boxOf(this.shopPanel.querySelector(".d2-head")), cart: boxOf(this.el.cart), totals: boxOf(this.el.totals), catalog: boxOf(this.el.catalog) },
      offset: { bag: { ...this.offset.bag }, shop: { ...this.offset.shop } },
      bag: q<HTMLElement>(this.el.slots, ".d2-slot[data-stack]").map((s) => ({
        stackId: s.dataset.stack!,
        itemTypeId: s.dataset.item ?? "",
        text: s.querySelector(".d2-slot-qty")?.textContent ?? "",
        inCart: s.classList.contains("in-cart"),
        locked: s.classList.contains("locked"),
        lockPending: s.classList.contains("lock-pending"),
        box: boxOf(s),
      })),
      slots: this.el.slots.childElementCount,
      cards: q<HTMLElement>(this.el.catalog, ".d2-card").map((c) => ({
        key: c.dataset.key!,
        itemTypeId: c.dataset.item ?? "",
        state: (["locked", "full", "selected", "item"] as const).find((s) => c.classList.contains(s)) ?? "item",
        qty: c.querySelector(".d2-card-qty")?.textContent ?? "",
        price: c.querySelector(".d2-card-price")?.textContent ?? "",
        box: boxOf(c),
      })),
      empty: this.el.catalog.querySelector(".d2-empty")?.textContent ?? null,
      cart: q<HTMLElement>(this.el.cartLines, ".d2-line").map((l) => ({
        key: l.dataset.key!,
        qty: Number(l.querySelector<HTMLInputElement>(".d2-input")?.value ?? 0),
        sum: l.querySelector(".d2-line-sum")?.textContent ?? "",
        failed: l.classList.contains("failed"),
        box: boxOf(l),
        buttons: Object.fromEntries(["min", "less", "more", "max"].map((k) => [k, { box: boxOf(l.querySelector(`.d2-step.${k}`)), disabled: l.querySelector<HTMLButtonElement>(`.d2-step.${k}`)?.disabled ?? true }])),
        stepIcons: q<HTMLImageElement>(l, ".d2-step-ico").map((i) => ({ src: i.src, loaded: i.complete && i.naturalWidth > 0, box: boxOf(i) })),
        remove: boxOf(l.querySelector(".d2-line-x")),
        field: boxOf(l.querySelector(".d2-qty-field")),
      })),
      totals: { ...t, after: balanceAfter(tab, this.wallet, t.total), text: q<HTMLElement>(this.el.totals, ".d2-sum").map((r) => r.textContent ?? "") },
      cartCount: this.el.cartCount.textContent,
      note: this.el.note.textContent,
      detail: this.el.detail.hidden ? null : this.el.detail.textContent,
      confirm: { text: this.el.confirm.textContent, disabled: this.el.confirm.disabled, box: boxOf(this.el.confirm) },
      clear: { disabled: this.el.clear.disabled, box: boxOf(this.el.clear) },
      auto: { box: boxOf(this.el.autoBtn), hidden: this.el.autoBtn.hidden },
      gear: {
        box: boxOf(this.el.gearBtn),
        popover: this.popoverOpen,
        rule: { ...this.autoRule },
        panel: this.popoverOpen ? boxOf(this.el.popover) : null,
        panelImage: this.el.popover.style.backgroundImage,
        checks: q<HTMLInputElement>(this.el.popover, "input[type=checkbox]").map((cb) => ({ cat: cb.dataset.cat, checked: cb.checked, image: getComputedStyle(cb).backgroundImage })),
      },
      lockButton: { box: boxOf(this.el.lockBtn), text: this.el.lockBtn.textContent },
      tabs: Object.fromEntries(TABS.map((x) => [x, { box: boxOf(this.el.tabs[x]), on: x === tab, hidden: this.el.tabs[x].style.display === "none" }])),
      merchant: this.el.merchant.hidden ? null : this.el.merchant.textContent,
      walletRow: this.el.walletRow.hidden ? null : this.el.walletRow.textContent,
      tip: this.el.bagTip.textContent,
    };
  }
}

/** (G8.27 G8.33) รูปคนขายของพริมและบรอน · โหลดล่วงหน้าพร้อมภาพ D2 ให้เปิดร้านครั้งแรกเห็นคนที่ถูก */
const PORTRAIT = { smith: "/art/v81/npc/portraits/smith.webp", prim: "/art/v81/npc/portraits/potion-seller.webp" } as const;

function copyView(v: ShopView): ShopView {
  return { ...v, offers: [...v.offers], ...(v.stock ? { stock: [...v.stock] } : {}), ...(v.buyback ? { buyback: v.buyback.map((b) => ({ ...b })) } : {}) };
}

export function ensureStyle(): void {
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement("style");
  style.id = STYLE_ID;
  const font = `${T.font},Tahoma,sans-serif`;
  style.textContent = `
.d2{position:absolute;inset:0;z-index:6;pointer-events:none;overflow:hidden;font:${T.regular} ${T.item}px ${font};color:${C.ink};user-select:none;-webkit-user-select:none}
.d2[hidden],.d2 [hidden]{display:none!important}
.d2 *{box-sizing:border-box}
.d2-stage{position:absolute;left:0;top:0;width:1440px;height:810px;transform-origin:0 0}
.d2-abs{position:absolute}
/* (G4.55) The shadow belongs to the painted board, never to the whole window: when only a part of a window with a filter is
   painted again (pointing at a + button), Chrome left out the texts beside it. test/window-shadow.test.ts */
.d2-panel{position:absolute;pointer-events:auto;isolation:isolate}
.d2-panel::before{content:"";position:absolute;inset:0;z-index:-1;pointer-events:none;border:1px solid transparent;border-image:var(--d2-board);filter:drop-shadow(0 6px 8px #1e120a66)}
.d2-stage [data-smooth="1"]::before{border:none!important;background:var(--panel-surface) center/100% 100% no-repeat}
[data-grade]>.gear-frame{position:absolute;inset:0;z-index:1;container-type:inline-size;pointer-events:none;border-radius:9px;box-shadow:inset 0 0 0 2px var(--quality),0 2px 4px #02142150}
[data-grade].d2-card>.gear-frame{inset:5px auto auto 37.5px;width:50px;height:50px}
[data-grade].d2-card>.d2-card-ico{position:absolute}
[data-grade]:not(.d2-card)::before{content:none!important}
[data-grade]:not(.d2-card){isolation:isolate;border-radius:9px;background:radial-gradient(ellipse at 52% 48%,color-mix(in srgb,var(--quality) 42%,#182133) 0%,#1b2537 80%)!important}
[data-grade] .gear-frame::before,[data-grade] .gear-frame::after{position:absolute;display:block;z-index:3;font:bold 13px/16px Arial,sans-serif;font-size:clamp(9px,26cqw,13px);line-height:1.23}
[data-grade] .gear-frame::before{content:attr(data-rank);top:0;right:0;border-radius:0 9px 0 6px;color:#09182a;background:var(--quality);padding:1px 4px}
[data-grade] .gear-frame::after{content:attr(data-level);bottom:2px;left:2px;padding:0 3px;color:white;background:#08101cf5;border-radius:0 5px 0 7px}
/* (G7.202) ภาพเล็กกว่า 27 px (แถวเก็บของ): เหลือสีกรอบ ขีดและเลเวลอ่านไม่ออก */
@container (max-width:26px){[data-grade] .gear-frame::before,[data-grade] .gear-frame::after{display:none}}
[data-grade]>.ui-item{position:relative;z-index:0;pointer-events:none;filter:drop-shadow(0 1px 2px #0e1529b0)}
[data-grade].open,[data-grade].in-cart{outline:2px solid #da922c;outline-offset:1px}
[data-grade]>.d2-slot-qty{display:none}
[data-grade]>.d2-slot-qty.forged{display:block;z-index:2;right:auto;bottom:auto;left:3px;top:1px}
[data-grade]>.d2-badge{z-index:2}
.d2-skin{position:relative;isolation:isolate}
.d2-skin.d2-abs{position:absolute}
.d2-skin::before{content:"";position:absolute;inset:-4px;z-index:-1;pointer-events:none;border:1px solid transparent;border-image:var(--d2-skin)}
.d2-hud-ico{display:inline-block;flex:none;background:url("${HUD_ASSETS.icons.url}") 0 0/500% 500% no-repeat}
.d2-head{position:absolute;cursor:grab;touch-action:none}
.d2-head.dragging{cursor:grabbing}
.d2-title{font:${T.emphasis} ${T.title}px ${font};color:${C.text};line-height:36px;white-space:nowrap;text-shadow:0 2px 0 #0b241c88}
.d2-move{pointer-events:none}
.d2-close{cursor:pointer;padding:0;border:0;background:none;width:32px;height:32px;display:grid;place-items:center}
.d2-close img{width:32px;height:32px;display:block}
.d2-close:hover{filter:brightness(1.1)}
.d2-btn{cursor:pointer;border:0;background:none;padding:0 8px;font:${T.emphasis} ${T.item}px ${font};color:${C.ink};display:flex;align-items:center;justify-content:center;gap:8px;white-space:nowrap}
.d2-btn:hover:not(:disabled){filter:brightness(1.05)}
.d2-btn:active:not(:disabled){transform:translateY(1px)}
.d2-btn:disabled{cursor:default;opacity:.5}
.d2 button:focus-visible,.d2 input:focus-visible,.d2 select:focus-visible{outline:3px solid #ffda80;outline-offset:2px;border-radius:8px}
.d2-tab{font-size:${T.tab}px}
.d2-tab.on{color:${C.text}}
.d2-lock{font-size:16px}
.d2-lock.on{color:${C.text}}
.d2-lock.off{opacity:.55}
.d2-lock-ico{width:22px;height:22px}
.d2-gear.on{filter:brightness(.92)}
.d2-field{display:flex;align-items:center}
.d2-input{width:100%;height:100%;border:0;background:none;outline:0;font:${T.regular} 16px ${font};color:${C.ink};padding:0 0 0 43px;appearance:none;-webkit-appearance:none}
.d2-input::placeholder{color:${C.sub};opacity:.85}
.d2-input::-webkit-search-cancel-button{cursor:pointer}
.d2-select .d2-input{padding:0 34px 0 12px;cursor:pointer;font-weight:${T.emphasis};text-overflow:ellipsis}
.d2-select option{color:${C.ink};background:${C.paper}}
.d2-capacity{font:${T.emphasis} ${T.qty}px ${font};color:${C.sub};line-height:30px}
:is(.d2-capacity,.v88-capacity)[data-load=near]{color:#a35a00}
:is(.d2-capacity,.v88-capacity)[data-load=over]{color:#b3261e}
.d2-slots{display:grid;grid-template-columns:repeat(6,52px);grid-auto-rows:52px;gap:7.4px;padding:4px;scrollbar-gutter:stable;overflow-y:auto;overflow-x:hidden;scrollbar-width:thin;scrollbar-color:${C.thin} transparent;overscroll-behavior:contain}
.d2-slot{position:relative;width:52px;height:52px;display:grid;place-items:center;cursor:default}
.d2-slot[data-stack]{cursor:grab;touch-action:none}
.d2-slots.lock-mode .d2-slot[data-stack]{cursor:pointer}
.d2-slots.lock-mode .d2-slot[data-stack]:hover{outline:2px dashed ${C.focus};outline-offset:2px;border-radius:8px}
.d2-slot-ico{width:40px;height:40px;pointer-events:none}
.d2-slot.locked .d2-slot-ico{filter:saturate(.55) brightness(.9)}
.d2-slot-qty{position:absolute;right:3px;bottom:0;font:${T.emphasis} ${T.step}px/1 ${font};color:#fff;pointer-events:none;text-shadow:-1px -1px 0 ${C.ink},1px -1px 0 ${C.ink},-1px 1px 0 ${C.ink},1px 1px 0 ${C.ink},0 2px 0 ${C.ink}}
.d2-slot.lock-pending{animation:d2-pulse .8s ease-in-out infinite alternate}
@keyframes d2-pulse{from{opacity:1}to{opacity:.5}}
.d2-badge{pointer-events:none;z-index:1}
.d2-rule,.d2-cat-line{background:${C.line}}
.d2-rule::before,.d2-rule::after{content:"";position:absolute;top:-3px;width:7px;height:7px;background:${C.thin};transform:rotate(45deg)}
.d2-rule::before{left:-3px}.d2-rule::after{right:-3px}
.d2-vrule{background:${C.line}}
.d2-vrule::before,.d2-vrule::after{content:"";position:absolute;left:-3px;width:7px;height:7px;background:${C.thin};transform:rotate(45deg)}
.d2-vrule::before{top:-3px}.d2-vrule::after{bottom:-3px}
.d2-mname{font:${T.emphasis} ${T.section}px/28px ${font};color:${C.ink};white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.d2-mlines{display:flex;flex-direction:column;font:${T.regular} ${T.item}px/22px ${font};color:${C.sub}}
.d2-wallet-row{display:flex;align-items:center;gap:10px;font:${T.emphasis} 18px ${font};color:${C.ink}}
.d2-wallet-row b{margin-left:auto;font-size:${T.title}px}
.d2-tip{display:flex;align-items:center;gap:8px;font:${T.regular} 14px/24px ${font};color:${C.sub};white-space:nowrap}
.d2-tip.warn{color:#9b2c1c}
.d2-info{flex:none;width:18px;height:18px;border-radius:50%;background:${C.ink};color:${C.paper};font:${T.emphasis} 12px/18px ${font};text-align:center}
.d2-pill{width:max-content;min-width:97px;max-width:380px;white-space:nowrap;display:flex;align-items:center;gap:8px;padding:0 14px 0 10px;font:${T.emphasis} ${T.primary + 3}px ${font};color:${C.ink}}
.d2-pill span{margin-left:auto;text-align:right;overflow:hidden;text-overflow:ellipsis}
.v97-wallet{isolation:isolate;padding:0 13px 0 9px;gap:10px;background:var(--v97-wallet) 0 0/100% 100% no-repeat}
.v97-wallet::before,.v97-wallet::after{content:"";position:absolute;top:0;bottom:0;width:var(--v97-wallet-cap);z-index:-1;pointer-events:none;background:var(--v97-wallet) 0 0/var(--v97-wallet-w) 100% no-repeat}
.v97-wallet::before{left:0}
.v97-wallet::after{right:0;background-position:100% 0}
.v97-wallet span{white-space:nowrap;font-variant-numeric:tabular-nums}
.d2-section{display:flex;align-items:center;gap:10px;font:${T.emphasis} ${T.section}px ${font};color:${C.ink};white-space:nowrap}
.d2-section-right{display:flex;align-items:center;justify-content:flex-end;font:${T.emphasis} ${T.item}px ${font};color:${C.sub};white-space:nowrap;pointer-events:none}
.d2-cat{cursor:pointer;border:0;background:none;padding:0 0 0 2px;display:flex;align-items:center;justify-content:flex-start;gap:5px;font:${T.emphasis} 16px ${font};color:${C.ink};white-space:nowrap}
.d2-cat:not(.on){color:${C.sub}}
.d2-cat:hover{color:${C.focus}}
.d2-cat-img{width:22px;height:22px;flex:none;pointer-events:none}
.d2-cat-under{background:${C.focus};border-radius:2px}
.d2-catalog{display:grid;grid-template-columns:repeat(4,125px);grid-auto-rows:99px;column-gap:8.33px;row-gap:9px;padding:4px;overflow-y:auto;overflow-x:hidden;align-content:start;scrollbar-width:thin;scrollbar-color:${C.thin} transparent;overscroll-behavior:contain}
.d2-card{position:relative;width:125px;height:99px;border:0;background:none;padding:0;cursor:pointer;font:inherit;color:${C.ink}}
.d2-card:hover{filter:brightness(1.03)}
.d2-card.locked{cursor:default;color:${C.sub}}
.d2-card-qty{position:absolute;left:13px;top:6px;font:${T.regular} ${T.step}px/16px ${font};color:${C.sub}}
.d2-card-ico{position:absolute;left:38.5px;top:8px;pointer-events:none}
.d2-card.locked .d2-card-ico{filter:grayscale(.6) opacity(.7)}
/* (G15.34) ตัดเฉพาะแนวนอน (…): สระบน/วรรณยุกต์/สระล่างของชื่อไทยเกินบรรทัด 20px ได้ ไม่โดนตัด */
.d2-card-name{position:absolute;left:2px;right:2px;top:54px;font:${T.emphasis} ${T.item}px/20px ${font};text-align:center;white-space:nowrap;overflow-x:clip;overflow-y:visible;text-overflow:ellipsis}
/* (G15.48) ชื่อที่ยาวเกินแม้ 14 px บีบระยะตัวอักษรสุดแล้ว (fit-names.ts ตั้ง data-lines="2"): สองบรรทัด 14 px · ไอคอนและกรอบระดับย่อเหลือ 2/3 ให้ที่
   เฉพาะการ์ด 4 คอลัมน์ (ร้านโทบี้): ร้านยาและร้านบรอนการ์ดกว้าง 165 px ทุกชื่อพอดีบรรทัดเดียว (วัดจากฟอนต์ 25 ธ.ค.) */
.d2-shop:not(.bron,.prim) .d2-card-name[data-lines="2"]{top:40px;line-height:17px;white-space:normal;overflow-wrap:anywhere;text-overflow:clip}
.d2-shop:not(.bron,.prim) .d2-card:has(>.d2-card-name[data-lines="2"])>.d2-card-ico{transform:scale(.67);transform-origin:50% 0}
.d2-shop:not(.bron,.prim) [data-grade].d2-card:has(>.d2-card-name[data-lines="2"])>.gear-frame{inset:5px auto auto 45.5px;width:34px;height:34px}
.d2-card-price{position:absolute;left:0;right:0;top:75px;display:flex;align-items:center;justify-content:center;gap:5px;font:${T.emphasis} ${T.item}px/20px ${font}}
.d2-card.locked .d2-card-price{font-weight:${T.regular};color:${C.sub};opacity:.8}
.d2-empty{grid-column:1/-1;margin:24px 0 0;text-align:center;font:${T.emphasis} 16px/1.6 ${font};color:${C.sub};white-space:pre-line}
.d2-detail{display:block}
.d2-detail-slot{position:absolute;left:10px;top:6px;width:52px;height:52px;display:grid;place-items:center}
.d2-detail-name{position:absolute;left:75px;top:6px;font:${T.emphasis} ${T.section}px/28px ${font};color:${C.ink}}
.d2-detail-sub{position:absolute;left:75px;top:33px;font:${T.regular} ${T.item}px/22px ${font};color:${C.sub};white-space:nowrap}
.d2-detail-in{position:absolute;right:16px;top:20px;font:${T.emphasis} 16px/24px ${font};color:${C.focus}}
.d2-cart{display:block}
.d2-shop.drop-ready .d2-cart::after{content:"";position:absolute;inset:6px;border:2px dashed ${C.thin};border-radius:12px;pointer-events:none}
.d2-cart.drop-over::after{border-color:${C.focus}!important;background:#2156381a}
.d2-cart-lines{position:absolute;inset:3px 3px 3px 3px;padding:5px 4px;display:flex;flex-direction:column;gap:8.75px;overflow-y:auto;overflow-x:hidden;scrollbar-width:thin;scrollbar-color:${C.thin} transparent;overscroll-behavior:contain}
.d2-cart-empty{margin-top:110px}
.d2-line{position:relative;flex:none;width:328px;height:88px}
.d2-line.failed{outline:3px solid #b8432c;outline-offset:-2px;border-radius:12px}
.d2-line-ico{position:absolute;left:8px;top:24px;width:40px;height:40px;pointer-events:none}
.d2-line-name{position:absolute;left:55px;top:8px;width:170px;font:${T.emphasis} 17px/26px ${font};white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.d2-line-sum{position:absolute;right:45px;top:8px;display:flex;align-items:center;gap:6px;font:${T.emphasis} 17px/26px ${font}}
.d2-line-x{position:absolute;left:296px;top:9px;width:24px;height:24px;border:0;background:none;padding:0;cursor:pointer;font:${T.emphasis} 13px/24px ${font};color:${C.ink}}
.d2-step{position:absolute;top:46px;height:27px;border:0;background:none;padding:0;cursor:pointer;font:${T.emphasis} ${T.step}px/27px ${font};color:${C.ink};white-space:nowrap}
.d2-step.min{left:55px;width:52px}.d2-step.less{left:111px;width:29px;font-size:18px}.d2-step.more{left:185px;width:29px;font-size:18px}.d2-step.max{left:219px;width:52px}
.d2-step.less,.d2-step.more{display:grid;place-items:center}
.d2-step-ico{display:block;width:14px;height:14px;pointer-events:none}
.d2-step:disabled,.d2-line-x:disabled{cursor:default;opacity:.45}
.d2-step:active:not(:disabled),.d2-line-x:active:not(:disabled){transform:translateY(1px)}
.d2-line .d2-qty-field{position:absolute;left:145px;top:45.5px;width:40px;height:28px}
.d2-qty-field .d2-input{padding:0;text-align:center;font:${T.emphasis} ${T.qty}px ${font};-moz-appearance:textfield}
.d2-qty-field .d2-input::-webkit-inner-spin-button,.d2-qty-field .d2-input::-webkit-outer-spin-button{-webkit-appearance:none;margin:0}
.d2-line-each{position:absolute;right:11px;top:46px;font:${T.emphasis} ${T.step}px/27px ${font};color:${C.sub}}
.d2-line.wide-price{height:110px}
.d2-line.wide-price .d2-line-name{width:125px}
.d2-line.wide-price .d2-line-each{top:77px}
.d2-totals{display:flex;flex-direction:column;padding:12px 19px 0 18px;color:${C.text}}
.d2-sum{display:flex;align-items:center;justify-content:space-between;height:33px;font:${T.emphasis} 18px ${font}}
.d2-sum b{display:flex;align-items:center;gap:6px;font-weight:${T.emphasis}}
.d2-sum.wallet{font-weight:${T.regular};font-size:16px;opacity:.92}
.d2-sum.after{height:42px;font-size:${T.section}px}
.d2-sum.after b{font-size:${T.title}px}
.d2-sum.after.short b{color:#ffb19e}
.d2-sum-rule{height:1px;margin:1px 0 2px;background:${C.line};opacity:.6}
.d2-confirm{cursor:pointer;border:0;background:none;padding:0 18px 0 30px;display:flex;align-items:center;gap:14px;font:${T.emphasis} ${T.primary}px ${font};color:${C.ink};isolation:isolate;filter:drop-shadow(0 2px 1px #421e162f)}
.d2-confirm::before{content:"";position:absolute;inset:0;z-index:-1;pointer-events:none;border:1px solid transparent;border-image:var(--d2-next);background:var(--d2-next-fill) 0 0/100% 100% no-repeat border-box}
.d2-confirm:hover:not(:disabled)::before{border-image:var(--d2-next-hover);background-image:var(--d2-next-hover-fill)}
.d2-confirm:active:not(:disabled)::before{border-image:var(--d2-next-pressed);background-image:var(--d2-next-pressed-fill)}
.d2-confirm:disabled{cursor:default;opacity:.55}
.d2-confirm.busy{opacity:.8}
.d2-confirm-tick{font-size:22px}
.d2-confirm span:last-child{flex:1;text-align:center}
.d2-clear{font-size:${T.tab}px}
.d2-popover{z-index:5;font:${T.emphasis} 15px ${font};color:${C.ink};pointer-events:auto;background:0 0/100% 100% no-repeat;filter:drop-shadow(0 5px 9px #281300ad)}
.v97-auto-title{font:${T.emphasis} 16px/24px ${font};color:${C.paper};text-align:center;white-space:nowrap}
.d2-pop-cat{display:flex;align-items:center;gap:6px;cursor:pointer;line-height:20px;white-space:nowrap}
.d2-pop-cat input{appearance:none;-webkit-appearance:none;margin:0;flex:none;width:20px;height:20px;border:0;border-radius:4px;background:var(--v97-check-off) 0 0/100% 100% no-repeat;cursor:pointer}
.d2-pop-cat input:checked{background-image:var(--v97-check-on)}
.d2-pop-keep{display:block;line-height:27px;white-space:nowrap}
.v97-auto-locked{font:${T.emphasis} 13px/20px ${font};color:${C.focus};text-align:center}
.v97-auto-saved{font:${T.regular} 12px/16px ${font};color:${C.sub};text-align:center}
.d2>.ahud-hotbar{z-index:10;filter:drop-shadow(0 1px 10px #1e120acf)}
.d2>.ahud-hotbar .ahud-hit{pointer-events:none}
.d2>.ahud-hotbar .ahud-hit:is([data-key="3"],[data-key="4"],[data-key="5"],[data-key="6"],[data-key="7"]){outline:2px dashed #ffdb70}
.d2-ghost{z-index:20;pointer-events:none;width:44px;height:44px;filter:drop-shadow(0 4px 4px #0006);opacity:.92}
.d2-coin{vertical-align:middle}
`;
  document.head.append(style);
}

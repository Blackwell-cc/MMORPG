// (G7.113 · แชมป์ 23 ธ.ค.) ชี้ของแล้วเห็นรายละเอียดเลย ไม่ต้องคลิก
// - bindHover: ต่อ HoverGate (logic/hover-gate.ts) เข้ากับ pointer events ของช่อง · ค้าง ~100 ms แล้วขึ้น ออก = ปิด · นิ้วไม่ใช้ทางนี้ · ลากแล้วปิด
// - ItemTip: กล่องลอยสำหรับร้าน คลัง และแถบลัด · ข้อมูลชุดเดียวกับกล่องในกระเป๋า (logic/item-card.ts)
//   หน้าตาแบบกล่องชี้ของในร้านบรอน (bron-tip) ที่มีในเกมแล้ว ไม่มีภาพใหม่ · pointer-events:none จึงไม่บังคลิก
//   วางข้างของ (ขวาก่อน ไม่พอ = ซ้าย) ไม่ทับของใต้เมาส์
// - (G7.129) ชี้อุปกรณ์ที่อาชีพเราใส่ได้ = สองกล่องเทียบกับชิ้นที่ใส่อยู่ (logic/gear-compare.ts · ui/item-compare-view.ts)
//   จอเล็ก: กล่องซ้ายเหลือชื่อกับแถวค่าก่อน แล้วค่อยย่อ · เล็กจนอ่านไม่ออก = กล่องเดียวแบบเดิม
import { GearComparer, type CompareLine, type GearCompare } from "../logic/gear-compare.ts";
import { HoverGate, tipScale } from "../logic/hover-gate.ts";
import { bindHold } from "./touch-hold.ts";
import { itemCardData, type ItemCardContext, type ItemCardData } from "../logic/item-card.ts";
import { touchMode } from "../logic/touch-mode.ts";
import { placeTip } from "../logic/tip-place.ts";
import { itemCardBody } from "./item-card-view.ts";
import { itemCompareBody } from "./item-compare-view.ts";
import { paintQuality } from "./gear-quality.ts";
import { itemIcon } from "./item-icon.ts";

export function bindHover(node: HTMLElement, show: () => void, hide: () => void, delayMs?: number | (() => number)): HoverGate {
  const gate = new HoverGate(show, hide, delayMs);
  node.addEventListener("pointerenter", (e) => gate.enter(e));
  node.addEventListener("pointerleave", () => gate.leave());
  node.addEventListener("pointerdown", (e) => gate.down(e));
  node.addEventListener("pointermove", (e) => gate.move(e));
  node.addEventListener("pointerup", () => gate.up());
  node.addEventListener("pointercancel", () => gate.leave());
  // เลื่อนรายการด้วยล้อ: ของใต้เมาส์เปลี่ยน ปิดไว้ก่อนจนชี้ใหม่
  node.addEventListener("wheel", () => gate.leave(), { passive: true });
  bindHold(node, show, hide); // (G2.21) นิ้วกดค้าง = ชี้
  return gate;
}

/** ของที่สวมอยู่และอาชีพ (นับชิ้นเซ็ต) · หน้าต่างตัวละครตั้งให้ (bag-v88) */
let context: () => ItemCardContext = () => ({ equipped: [] });
export function setItemCardContext(fn: () => ItemCardContext): void {
  context = fn;
}

/** (G7.129) ตัวเทียบของชุดที่ใส่อยู่ · หน้าต่างตัวละครตั้งให้ (bag-v88 รู้ของที่สวม เลเวล อาชีพ และสเตตัส) */
let comparer: () => GearComparer = () => new GearComparer({ equipped: [] });
export function setGearComparer(fn: () => GearComparer): void {
  comparer = fn;
}
/** ของชิ้นนี้ใส่ได้ตอนนี้และดีกว่าที่ใส่อยู่ไหม (เครื่องหมาย ▲ ในรายการของ · จำผลไว้ต่อชิ้น) */
export function isUpgrade(line: CompareLine | undefined): boolean {
  return comparer().upgrade(line);
}
/** จอเล็กจนไม่มีที่พอที่ขนาดปกติ: ย่อกล่องเทียบได้ถึงเท่านี้ */
const COMPARE_MIN_SCALE = 0.75;

const STYLE_ID = "upclass-item-tip-style";
const GAP = 10;
const EDGE = 8;

function ensureStyle(): void {
  if (document.getElementById(STYLE_ID)) return;
  const s = document.createElement("style");
  s.id = STYLE_ID;
  s.textContent = `
.itip{position:fixed;left:0;top:0;z-index:70;width:344px;box-sizing:border-box;pointer-events:none;transform-origin:0 0;padding:12px 16px 12px;border:3px solid #69432a;box-shadow:0 0 0 2px #efc278,0 6px 14px #2f180b55;border-radius:12px;background:#fff5dc;color:#55331e;font:500 15px/1.45 Prompt,Tahoma,sans-serif}
.itip[hidden]{display:none}
.itip.requirement{width:max-content;max-width:calc(100vw - 24px);padding:6px 9px;display:flex;align-items:center;gap:5px;font-size:14px;border-width:2px}
.itip.requirement[hidden]{display:none}
.itip-top{display:flex;gap:10px;align-items:center;margin-bottom:6px}
.itip-ico{position:relative;flex:none;width:52px;height:52px;display:grid;place-items:center;border:2px solid #b98750;border-radius:9px;background:#fffae8}
.itip-top b{display:block;font-size:18px;line-height:1.3;color:#3f2a19}
.itip-top small{display:block;font-size:14px;color:#8a6a45}
.itip.wide{width:min(660px,calc(100vw - 16px))}
.itip.wide .icb{display:block;columns:2;column-gap:12px}
.itip.wide .icb>*{break-inside:avoid;margin-bottom:7px}
.itip-hint{margin-top:4px;color:#15584b;font-weight:600}
`;
  document.head.append(s);
}

function add(parent: HTMLElement, tag: string, cls = "", text?: string): HTMLElement {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  parent.append(n);
  return n;
}

/** "side" = ข้างช่อง · { above: y } = เหนือเส้น y บนจอ (แถบลัด: เหนือทั้งแถบ ไม่ทับปุ่มเล็กเหนือช่อง) */
export type TipSide = "side" | { above: number };

/** กล่องลอยตัวเดียวทั้งเกม (ชี้ได้ทีละชิ้น) */
export class ItemTip {
  private root: HTMLDivElement | undefined;
  private anchor: HTMLElement | undefined;
  private where: TipSide = "side";

  /**
   * แสดงข้อมูลของ line ข้าง anchor · hint = บรรทัดวิธีใช้ท้ายกล่อง (ช่องลัด)
   * อุปกรณ์ที่ใส่ได้ = สองกล่องเทียบกับชิ้นที่ใส่อยู่ (G7.129)
   * of = (G11.129) ของชิ้นนี้คนอื่นสวมอยู่: นับเซตจากชุดของเขา และไม่เทียบกับของเรา
   * where: "side" = ขวาของช่อง (ไม่พอไปซ้าย) · { above: y } = เหนือเส้น y กึ่งกลางตรงช่อง (แถบลัดล่างจอ · ที่ไม่พอไปข้าง)
   */
  show(anchor: HTMLElement, line: CompareLine, hint?: string, where: TipSide = "side", of?: ItemCardContext): void {
    if (!anchor.isConnected) return;
    ensureStyle();
    const root = (this.root ??= (() => {
      const r = document.createElement("div");
      r.className = "itip";
      r.setAttribute("role", "tooltip");
      r.hidden = true;
      return r;
    })());
    // หน้าต่างแบบ dialog (รางวัลเควส) อยู่ชั้นบนสุดของเบราว์เซอร์: กล่องต้องอยู่ใน dialog นั้นถึงจะเห็น
    const host = anchor.closest("dialog") ?? document.body;
    if (root.parentElement !== host) host.append(root);
    root.classList.remove("requirement");
    // (G11.129) โทรศัพท์แนวนอน: แบ่งสองคอลัมน์ ตัวหนังสือไม่ต้องย่อจนเล็ก
    root.classList.toggle("wide", !!of && touchMode() && window.innerHeight < 480);
    const card = itemCardData(line, of ?? context());
    const cmp = where === "side" && !of ? comparer().compare(line) : undefined;
    this.anchor = anchor;
    this.where = where;
    if (cmp && this.showCompare(cmp, card)) return;
    root.classList.remove("cmp");
    root.replaceChildren();
    const top = add(root, "div", "itip-top");
    const ico = add(top, "span", "itip-ico");
    paintQuality(ico, card);
    ico.removeAttribute("title");
    itemIcon(card.itemTypeId, ico, 44, "", 48);
    const cap = add(top, "div");
    add(cap, "b", "", card.name);
    const sub = add(cap, "small", "", card.sub);
    if (card.subColor) sub.style.color = card.subColor;
    root.append(itemCardBody(card));
    if (hint) add(root, "div", "itip-hint", hint);
    root.hidden = false;
    this.place();
  }

  /** Compact requirement tooltip, using the same placement and hover lifecycle as item cards. */
  showRequirement(anchor:HTMLElement,itemId:string|undefined,text:string):void {
    if (!anchor.isConnected) return;
    ensureStyle();
    const root=this.root ??= document.createElement("div");
    root.className="itip requirement";
    root.setAttribute("role","tooltip");
    (anchor.closest("dialog") ?? document.body).append(root);
    root.replaceChildren();
    if (itemId) itemIcon(itemId,add(root,"span"),14,"",48);
    add(root,"span","",text);
    this.anchor=anchor;
    this.where={above:anchor.getBoundingClientRect().top};
    root.hidden=false;
    this.place();
  }

  /** (G7.129) สองกล่องเทียบ · false = จอนี้ไม่มีที่พอ ให้แสดงกล่องเดียวแบบเดิม */
  private showCompare(cmp: GearCompare, pointed: ItemCardData): boolean {
    const root = this.root!;
    const worn = cmp.worn && itemCardData(cmp.worn, context());
    const r = this.anchor!.getBoundingClientRect();
    const view = { w: window.innerWidth, h: window.innerHeight };
    const scale = touchMode() ? 1 : tipScale(view.h);
    root.classList.add("cmp");
    root.style.transform = "none";
    root.style.left = root.style.top = "0px";
    root.hidden = false;
    for (const small of [false, true]) {
      root.replaceChildren(itemCompareBody(cmp, worn, pointed, small));
      const at = placeTip({ x: r.left, y: r.top, w: r.width, h: r.height }, root.offsetWidth, root.offsetHeight, view, scale, small ? COMPARE_MIN_SCALE : scale);
      if (!at) continue;
      root.style.transform = `scale(${at.scale})`;
      root.style.left = `${Math.round(at.x)}px`;
      root.style.top = `${Math.round(at.y)}px`;
      return true;
    }
    return false;
  }

  /** ปิดถ้าเปิดอยู่ (anchor ไม่ใส่ = ปิดเสมอ · ใส่ = ปิดเฉพาะเมื่อกล่องชี้ของชิ้นนั้น) */
  hide(anchor?: HTMLElement): void {
    if (!this.root || this.root.hidden) return;
    if (anchor && anchor !== this.anchor) return;
    this.root.hidden = true;
    this.anchor = undefined;
  }

  /** หน้าต่างวาดรายการใหม่ (ช่องเดิมถูกถอดออก): ปิดกล่องที่ชี้ช่องที่ไม่อยู่แล้ว */
  hideDetached(): void {
    if (this.anchor && !this.anchor.isConnected) this.hide();
  }

  get isOpen(): boolean {
    return !!this.root && !this.root.hidden;
  }

  /** ทดสอบ: ข้อความในกล่อง */
  text(): string | null {
    return this.isOpen ? this.root!.textContent : null;
  }

  private place(): void {
    const root = this.root!, anchor = this.anchor!;
    const vw = window.innerWidth, vh = window.innerHeight;
    // ย่อตามจอ: จอ 1080 สูง = เต็มขนาด · (แชมป์ 23 ธ.ค. ดูภาพจริง) ไม่เล็กกว่า 0.85 ตัวหนังสือยังอ่านง่ายที่ 1366 × 768
    // (G15.51) จอสัมผัส: ขนาดจริง ย่อเฉพาะเมื่อกล่องสูงเกินจอ
    const scale = touchMode() ? Math.min(1, (vh - 2 * EDGE) / Math.max(1, root.offsetHeight)) : tipScale(vh);
    root.style.transform = `scale(${scale})`;
    const w = root.offsetWidth * scale, h = root.offsetHeight * scale;
    const r = anchor.getBoundingClientRect();
    const above = typeof this.where === "object" ? Math.min(r.top, this.where.above) - GAP - h : -1;
    if (above >= EDGE) {
      root.style.left = `${Math.round(Math.max(EDGE, Math.min(vw - EDGE - w, r.left + r.width / 2 - w / 2)))}px`;
      root.style.top = `${Math.round(above)}px`;
      return;
    }
    let x = r.right + GAP;
    if (x + w > vw - EDGE) x = r.left - GAP - w;
    if (x < EDGE) x = Math.max(EDGE, Math.min(vw - EDGE - w, r.right + GAP));
    const y = Math.max(EDGE, Math.min(vh - EDGE - h, r.top + r.height / 2 - h / 2));
    root.style.left = `${Math.round(x)}px`;
    root.style.top = `${Math.round(y)}px`;
  }
}

let shared: ItemTip | undefined;
/** กล่องลอยที่ทุกหน้าต่างใช้ร่วมกัน */
export function itemTip(): ItemTip {
  return (shared ??= new ItemTip());
}

/** ผูกกล่องลอยกับช่อง: line() คืนของในช่องตอนจะแสดง (ไม่มี = ไม่แสดง) */
export function hoverItem(node: HTMLElement, line: () => CompareLine | undefined): HoverGate {
  return bindHover(
    node,
    () => {
      const l = line();
      if (l) itemTip().show(node, l);
    },
    () => itemTip().hide(node),
  );
}

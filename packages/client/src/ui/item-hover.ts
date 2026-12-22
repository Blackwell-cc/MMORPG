// (G7.113 · แชมป์ 23 ธ.ค.) ชี้ของแล้วเห็นรายละเอียดเลย ไม่ต้องคลิก
// - bindHover: ต่อ HoverGate (logic/hover-gate.ts) เข้ากับ pointer events ของช่อง · ค้าง ~100 ms แล้วขึ้น ออก = ปิด · นิ้วไม่ใช้ทางนี้ · ลากแล้วปิด
// - ItemTip: กล่องลอยสำหรับร้าน คลัง และแถบลัด · ข้อมูลชุดเดียวกับกล่องในกระเป๋า (logic/item-card.ts)
//   หน้าตาแบบกล่องชี้ของในร้านบรอน (bron-tip) ที่มีในเกมแล้ว ไม่มีภาพใหม่ · pointer-events:none จึงไม่บังคลิก
//   วางข้างของ (ขวาก่อน ไม่พอ = ซ้าย) ไม่ทับของใต้เมาส์
import { HoverGate, tipScale } from "../logic/hover-gate.ts";
import { itemCardData, type ItemCardContext, type ItemCardLine } from "../logic/item-card.ts";
import { TH } from "../logic/text-th.ts";
import { formatCount } from "../art/hud/hud-math.ts";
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
  return gate;
}

/** ของที่สวมอยู่และอาชีพ (นับชิ้นเซ็ต) · หน้าต่างตัวละครตั้งให้ (bag-v88) */
let context: () => ItemCardContext = () => ({ equipped: [] });
export function setItemCardContext(fn: () => ItemCardContext): void {
  context = fn;
}

const STYLE_ID = "upclass-item-tip-style";
const GAP = 10;
const EDGE = 8;

function ensureStyle(): void {
  if (document.getElementById(STYLE_ID)) return;
  const s = document.createElement("style");
  s.id = STYLE_ID;
  s.textContent = `
.itip{position:fixed;left:0;top:0;z-index:70;width:330px;box-sizing:border-box;pointer-events:none;transform-origin:0 0;padding:12px 16px 12px;border:3px solid #69432a;box-shadow:0 0 0 2px #efc278,0 6px 14px #2f180b55;border-radius:12px;background:#fff5dc;color:#55331e;font:500 15px/1.45 Prompt,Tahoma,sans-serif}
.itip[hidden]{display:none}
.itip-top{display:flex;gap:10px;align-items:center;margin-bottom:6px}
.itip-ico{flex:none;width:52px;height:52px;display:grid;place-items:center;border:2px solid #b98750;border-radius:9px;background:#fffae8}
.itip-top b{display:block;font-size:18px;line-height:1.3;color:#3f2a19}
.itip-top small{display:block;font-size:14px;color:#8a6a45}
.itip-lore{margin:0 0 6px;font-size:14.5px;color:#55331e}
.itip-row{display:flex;justify-content:space-between;gap:10px;border-top:1px solid #e3c99a;padding:3px 0;color:#765130}
.itip-row b{color:#105446;white-space:pre;text-align:right}
.itip-opts{display:grid;margin:4px 0;padding:4px 10px;border-radius:7px;background:#e1eff5;color:#164d78;border-left:4px solid #2e82b5}
.itip-opts b{color:#125888}
.itip-from{border-top:1px solid #e3c99a;padding-top:4px;margin-top:2px}
.itip-from>span{color:#8a6a45;font-weight:600;margin-right:6px}
.itip-src{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));column-gap:6px}
.itip-src .wide{grid-column:1/-1}
.itip-sell{border-top:1px solid #e3c99a;padding-top:4px;margin-top:4px;color:#765130}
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
   * where: "side" = ขวาของช่อง (ไม่พอไปซ้าย) · { above: y } = เหนือเส้น y กึ่งกลางตรงช่อง (แถบลัดล่างจอ · ที่ไม่พอไปข้าง)
   */
  show(anchor: HTMLElement, line: ItemCardLine, hint?: string, where: TipSide = "side"): void {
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
    const card = itemCardData(line, context());
    root.replaceChildren();
    const top = add(root, "div", "itip-top");
    const ico = add(top, "span", "itip-ico");
    itemIcon(card.itemTypeId, ico, 44, "", 48);
    const cap = add(top, "div");
    add(cap, "b", "", card.name);
    const sub = add(cap, "small", "", card.sub);
    if (card.subColor) sub.style.color = card.subColor;
    add(root, "p", "itip-lore", card.lore);
    for (const [name, value] of card.rows) {
      const r = add(root, "div", "itip-row", name);
      add(r, "b", "", value);
    }
    if (card.options.length) {
      const o = add(root, "div", "itip-opts");
      add(o, "b", "", "ออปชันสุ่ม");
      for (const t of card.options) add(o, "span", "", t);
    }
    const from = add(root, "div", "itip-from");
    add(from, "span", "", TH.v88.from);
    if (!card.from.all.length) add(from, "em", "", TH.v88.noSource).style.fontStyle = "normal";
    else {
      const list = add(from, "div", "itip-src");
      for (const t of card.from.wide) add(list, "span", "wide", t);
      for (const t of card.from.names) add(list, "span", "", t);
      if (card.from.more) add(list, "span", "wide", TH.v88.fromMore(card.from.more));
    }
    add(root, "div", "itip-sell", `${TH.v88.sell} · ${card.sellPrice === undefined ? TH.v88.sellNo : TH.v88.sellEach(formatCount(card.sellPrice))}`);
    if (hint) add(root, "div", "itip-hint", hint);
    this.anchor = anchor;
    this.where = where;
    root.hidden = false;
    this.place();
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
    const scale = tipScale(vh);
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
export function hoverItem(node: HTMLElement, line: () => ItemCardLine | undefined): HoverGate {
  return bindHover(
    node,
    () => {
      const l = line();
      if (l) itemTip().show(node, l);
    },
    () => itemTip().hide(node),
  );
}

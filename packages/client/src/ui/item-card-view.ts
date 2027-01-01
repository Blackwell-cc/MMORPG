import { BOOST_DURATION, boostOf } from "@upclass/shared/boosts.ts";
import { HUD_ASSETS, iconBackground } from "../art/hud/assets.ts";
import { ICON } from "../art/hud/paint.ts";
// (G7.126 · แชมป์ 27 ธ.ค. เจ้าของสั่ง) เนื้อกล่องรายละเอียดไอเทมแบบแบ่งช่อง
// ใช้ร่วมกันทั้งกล่องในกระเป๋า (bag-v88) และกล่องลอยในร้าน คลัง แถบลัด รางวัลเควส (item-hover)
// ข้อมูลทั้งหมดมาจาก logic/item-card.ts · ไม่มีภาพใหม่ ใช้สีกระดาษเดิมของเกม
import type { ItemCardData } from "../logic/item-card.ts";
import { TH } from "../logic/text-th.ts";
import { formatCount } from "../art/hud/hud-math.ts";

const STYLE_ID = "upclass-item-card-style";
const T = TH.itemCard;

function ensureStyle(): void {
  if (document.getElementById(STYLE_ID)) return;
  const s = document.createElement("style");
  s.id = STYLE_ID;
  s.textContent = `
.icb{display:grid;gap:7px;font:500 14.5px/1.42 Prompt,Tahoma,sans-serif;color:#4a3120;text-align:left}
.icb p,.icb h5{margin:0}
.icb-tags{display:flex;flex-wrap:wrap;gap:6px}
.icb-tags span{padding:1px 11px;border-radius:20px;background:#efdcae;color:#553719;font-size:13.5px;font-weight:600}
.icb-tags .bad{background:#f7d2c4;color:#98290f}
.icb-lore{color:#412c1c;font-size:16px;font-weight:600;line-height:1.5}
.icb-boost{padding:8px 10px;background:linear-gradient(110deg,#e3f1cd,#f3f4d9);border:1px solid #b1c985;border-left:4px solid #367744;border-radius:8px;color:#135231}
.icb-boost strong{display:block;font-size:17px;font-weight:700}
.icb-boost small{display:block;font-size:13px;color:#435439}
.icb-boost-time{display:flex;align-items:center;gap:6px;font-size:15px;font-weight:600;margin:3px 0}
.icb-boost-time:before{content:"";width:12px;height:12px;border:2px solid currentColor;border-radius:50%;background:linear-gradient(currentColor,currentColor) 50% 22%/1.6px 5px no-repeat,linear-gradient(currentColor,currentColor) 71% 50%/4px 1.6px no-repeat}
.icb-sec{padding:5px 11px 7px;border:1px solid #dbbb82;border-radius:9px;background:#fffaec}
.icb-sec>h5{display:flex;align-items:baseline;justify-content:space-between;gap:8px;font-size:13.5px;font-weight:600;color:#8a5723}
.icb-sec>h5>em{font-style:normal;color:#735b42}
.icb-row{display:flex;align-items:baseline;justify-content:space-between;gap:10px;font-size:15px}
.icb-row b{font-size:16px;font-weight:600;color:#0f5243;white-space:nowrap}
.icb-row small{margin-right:8px;font-size:13px;font-weight:600;color:#9a5a00}
.icb-attrs{display:grid;grid-template-columns:repeat(3,auto);justify-content:space-between;gap:0 12px;font-size:15px}
.icb-attrs b{margin-left:5px;font-weight:600;color:#0f5243}
.icb-opt{border-color:#8fbcd3;background:#e8f3f8}
.icb-opt>h5,.icb-opt .icb-row b{color:#12517c}
.icb-unique{border-color:#e0a24a;background:#fff0d2}
.icb-unique>h5,.icb-unique .icb-row b{color:#8a4a00}
.icb-set{border-color:#a5c386;background:#eff6e5}
.icb-set>h5{color:#386321}
.icb-set>h5>em{color:#386321}
.icb-part{display:grid;grid-template-columns:15px 48px minmax(0,1fr) auto;gap:4px;font-size:14px;line-height:1.4;color:#6f6048}
.icb-part.on{color:#2c4a1c;font-weight:600}
.icb-part i{font-style:normal;text-align:center}
.icb-part small{font-size:12.5px}
.icb-tier{display:grid;grid-template-columns:auto minmax(0,1fr);gap:8px;margin-top:3px;font-size:14px;line-height:1.4;color:#6f6048}
.icb-tier b{align-self:start;padding:0 8px;border-radius:12px;background:#dde3cd;font-size:12.5px;font-weight:600;line-height:20px}
.icb-tier.on{color:#235c13;font-weight:600}
.icb-tier.on b{background:#3f7a28;color:#fff}
.icb-tiers{margin-top:5px;padding-top:2px;border-top:1px dashed #b4cc99}
.icb-note{font-size:13.5px;color:#735b42}
.icb-foot{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:2px 6px;padding:6px 0 0;border-top:1px solid #dbbb82;font-size:12.5px;color:#765d46;font-weight:500}
.icb-foot .icb-price{display:inline-flex;align-items:center;gap:4px;white-space:nowrap;margin-left:auto}
.icb-coin{display:inline-block;width:15px;height:15px;background-size:500% 500%;background-repeat:no-repeat}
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

function section(parent: HTMLElement, cls: string, title: string, right?: string): HTMLElement {
  const box = add(parent, "div", `icb-sec ${cls}`.trim());
  const h = add(box, "h5", "", title);
  if (right !== undefined) add(h, "em", "", right);
  return box;
}

/** เลเวลและอาชีพที่ใส่ได้ (กล่องเทียบใช้ด้วย G7.129) */
export function itemCardTags(root: HTMLElement, card: ItemCardData): void {
  ensureStyle();
  if (!card.tags.length) return;
  const tags = add(root, "div", "icb-tags");
  for (const t of card.tags) add(tags, "span", t.bad ? "bad" : "", t.text);
}

/** เนื้อกล่อง (ใต้ไอคอนและชื่อ) · ความสูงตามเนื้อหาจริง ผู้เรียกวัดเอง */
export function itemCardBody(card: ItemCardData): HTMLElement {
  ensureStyle();
  const root = document.createElement("div");
  root.className = "icb";
  itemCardTags(root, card);
  const boost = boostOf(card.itemTypeId);
  if (boost) {
    const box = add(root, "div", "icb-boost");
    add(box, "strong", "", boost.effect);
    add(box, "div", "icb-boost-time", BOOST_DURATION + " ต่อชิ้น");
    add(box, "small", "", "นับเฉพาะเวลาออนไลน์ · ใช้ซ้ำเพื่อต่อเวลา");
  } else {
    add(root, "p", "icb-lore", card.lore);
  }
  if (card.power.length) {
    const box = section(root, "icb-power", T.power);
    for (const p of card.power) {
      const r = add(box, "div", "icb-row", p.label);
      const v = add(r, "span");
      if (p.forged) add(v, "small", "", T.forged(p.forged));
      add(v, "b", "", `+${p.value}`);
    }
  }
  if (card.attrs.length) {
    const list = add(section(root, "icb-stat", T.attrs), "div", "icb-attrs");
    for (const a of card.attrs) add(add(list, "span", "", a.key), "b", "", `+${a.value}`);
  }
  if (card.options) {
    const box = section(root, "icb-opt", T.options, card.options.length ? undefined : T.none);
    for (const o of card.options) add(add(box, "div", "icb-row", o.label), "b", "", o.value);
    if (card.optionNote) add(box, "p", "icb-note", card.optionNote);
  }
  itemCardUnique(root, card);
  itemCardSet(root, card);
  itemCardFoot(root, card);
  return root;
}

/** (G7.195) พลังเฉพาะของเครื่องประดับสีส้ม: กล่องของตัวเอง ไม่ปนกับออปชั่นที่สุ่มได้ (กล่องเทียบใช้ด้วย) */
export function itemCardUnique(root: HTMLElement, card: ItemCardData): void {
  if (!card.unique) return;
  const box = section(root, "icb-unique", T.unique(card.unique.name));
  for (const o of card.unique.lines) add(add(box, "div", "icb-row", o.label), "b", "", o.value);
}

/** ไอเทมเซต: ชิ้นที่ใส่แล้วและโบนัสแต่ละขั้น */
export function itemCardSet(root: HTMLElement, card: ItemCardData): void {
  if (card.set) {
    const s = card.set;
    const box = section(root, "icb-set", T.set(s.name), T.setHave(s.have, s.need));
    for (const p of s.parts) {
      const r = add(box, "div", `icb-part${p.worn ? " on" : ""}`);
      add(r, "i", "", p.worn ? "✓" : "○").setAttribute("aria-hidden", "true");
      add(r, "span", "", p.label);
      add(r, "span", "", p.name);
      add(r, "small", "", p.more ? T.more(p.more) : "");
    }
    const tiers = add(box, "div", "icb-tiers");
    for (const t of s.tiers) {
      const r = add(tiers, "div", `icb-tier${t.on ? " on" : ""}`);
      add(r, "b", "", t.on ? `✓ ${T.tier(t.count)}` : T.tier(t.count));
      add(r, "span", "", t.text);
    }
    if (s.note) add(box, "p", "icb-note", s.note);
  } else if (card.setNote) {
    add(section(root, "icb-set", T.setTitle, T.none), "p", "icb-note", card.setNote);
  }
}

/** น้ำหนักและราคาขาย */
export function itemCardFoot(root: HTMLElement, card: ItemCardData): void {
  const foot = add(root, "div", "icb-foot");
  add(foot, "span", "", card.weight);
  const price = add(foot, "span", "icb-price");
  if (card.sellPrice === undefined) {
    price.textContent = TH.v88.sellNo;
  } else {
    const amount = formatCount(card.sellPrice);
    price.setAttribute("aria-label", TH.v88.sell + " " + TH.v88.sellEach(amount));
    price.append("ขายชิ้นละ ");
    const icon = add(price, "i", "icb-coin");
    icon.setAttribute("aria-hidden", "true");
    icon.style.backgroundImage = "url(" + HUD_ASSETS.icons.url + ")";
    icon.style.backgroundPosition = iconBackground(ICON.coin);
    price.append(amount);
  }
}

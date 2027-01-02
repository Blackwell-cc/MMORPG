// (G7.129 · แชมป์ 27 ธ.ค. เจ้าของสั่ง) กล่องเทียบสองกล่อง: ซ้าย = ที่ใส่อยู่ · ขวา = ชิ้นที่ชี้ · แถบบนบอกว่าชิ้นไหนดีกว่า
// ผลทั้งหมดมาจาก logic/gear-compare.ts · ใช้กระดาษและสีของกล่องไอเทมเดิม (.itip .icb) ไม่มีภาพใหม่
// สองกล่องใช้แถวของตารางเดียวกัน (subgrid) หัว ค่า และเซตจึงอยู่ตรงกันเสมอ อ่านข้ามได้
import type { CompareRow, GearCompare, Verdict } from "../logic/gear-compare.ts";
import { isAccessorySlot } from "@upclass/shared/data/equipment.ts";
import type { ItemCardData } from "../logic/item-card.ts";
import { TH } from "../logic/text-th.ts";
import { itemCardFoot, itemCardSet, itemCardTags, itemCardUnique } from "./item-card-view.ts";
import { paintQuality } from "./gear-quality.ts";
import { itemIcon } from "./item-icon.ts";

const STYLE_ID = "upclass-item-compare-style";
const T = TH.compare;
/** (G7.205) เครื่องประดับใส่ได้ 2 ชิ้น: บอกว่าเทียบกับช่องไหน */
const wornLabel = (slot: string): string => (isAccessorySlot(slot) ? `${T.worn} · ${TH.v88.equip[slot]}` : T.worn);

function ensureStyle(): void {
  if (document.getElementById(STYLE_ID)) return;
  const s = document.createElement("style");
  s.id = STYLE_ID;
  s.textContent = `
.itip.cmp{width:min-content;padding:10px 11px 11px}
.cmp-vd{display:flex;flex-wrap:wrap;align-items:baseline;gap:1px 14px;margin-bottom:9px;padding:7px 13px 8px;border:2px solid #a08a63;border-radius:9px;background:#efe4c8;color:#5d4a30;font:600 15px/1.45 Prompt,Tahoma,sans-serif}
.cmp-vd>b{font-size:22px;line-height:1.35;font-weight:600;white-space:nowrap}
.cmp-vd .gain{color:#235c13}
.cmp-vd .lose{color:#98290f}
.cmp-vd .note{color:#7a4a00}
.cmp-vd.up{border-color:#3f7a28;background:#e3f2d8}
.cmp-vd.up>b{color:#235c13}
.cmp-vd.down{border-color:#b3341a;background:#fae0d6}
.cmp-vd.down>b{color:#98290f}
.cmp-vd.mixed{border-color:#c07a10;background:#fdebc4}
.cmp-vd.mixed>b{color:#7a4a00}
.cmp-two{display:grid;grid-template-columns:300px 322px;grid-template-rows:auto auto 1fr auto;gap:0 9px}
.cmp-box{display:grid;grid-template-rows:subgrid;grid-row:1/span 4;min-width:0;box-sizing:border-box;padding:8px 11px 9px;border:2px solid #b98750;border-radius:10px;background:#f8ecce}
.cmp-box.new{border:3px solid #a08a63;padding:7px 10px 8px;background:#fffaec}
.cmp-box.new.up{border-color:#3f7a28}
.cmp-box.new.down{border-color:#b3341a}
.cmp-box.new.mixed{border-color:#c07a10}
.cmp-side{margin:0 0 3px;font-size:13.5px;font-weight:600;color:#735b42}
.cmp-top{display:flex;gap:9px;align-items:center;margin-bottom:7px}
.cmp-top .itip-ico{width:46px;height:46px}
.cmp-top>div{min-width:0}
.cmp-top b{display:block;font-size:17px;line-height:1.3;color:#3f2a19}
.cmp-top small{display:block;font-size:13.5px;color:#8a6a45}
.cmp-box .icb-tags{margin-bottom:6px}
.cmp-row{display:flex;align-items:center;justify-content:space-between;gap:8px;height:29px;border-top:1px solid #dbbb82;font-size:15px;white-space:nowrap}
.cmp-row>span{display:flex;align-items:center;gap:8px}
.cmp-row b{font-size:16px;font-weight:600;color:#3f2a19}
.cmp-row i{min-width:58px;box-sizing:border-box;padding:0 8px;border-radius:12px;font:600 13.5px/22px Prompt,Tahoma,sans-serif;text-align:center;background:#e4d6b4;color:#735b42}
.cmp-row i.up{background:#3f7a28;color:#fff}
.cmp-row i.down{background:#b3341a;color:#fff}
.cmp-empty{margin:0;padding:5px 0;font-size:14px;color:#735b42}
.cmp-more{margin-top:7px}
.cmp-box .icb-foot{margin-top:7px}
.cmp-two.small{grid-template-columns:188px 300px}
.cmp-two.small .cmp-box:not(.new) :is(.itip-ico,small,.icb-tags,.cmp-more,.icb-foot){display:none}
.cmp-two.small .cmp-row{font-size:14px}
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

/** แถบบน: คำตัดสิน · ค่าของตัวละครที่เปลี่ยนจริง · โบนัสเซต · เลเวลที่ใส่ได้ */
function verdictStrip(root: HTMLElement, cmp: GearCompare, v: Verdict | undefined): void {
  if (!v && !cmp.sets.length && !cmp.levelNote) return;
  const strip = add(root, "div", `cmp-vd ${v?.tone ?? "same"}`);
  if (v) {
    add(strip, "b", "", v.title);
    const both = v.gains.length > 0 && v.losses.length > 0;
    if (v.gains.length) add(strip, "span", "gain", `${both ? T.gain : T.after} ${v.gains.join(" · ")}`);
    if (v.losses.length) add(strip, "span", "lose", `${both ? T.lose : T.after} ${v.losses.join(" · ")}`);
  }
  for (const s of cmp.sets) add(strip, "span", s.tone === "up" ? "gain" : "lose", s.text);
  if (cmp.levelNote) add(strip, "span", "note", cmp.levelNote);
}

function box(parent: HTMLElement, cls: string, side: string, card: ItemCardData | undefined, rows: readonly CompareRow[], right: boolean, note?: string): void {
  const b = add(parent, "div", `cmp-box ${cls}`.trim());
  const head = add(b, "div");
  add(head, "p", "cmp-side", side);
  const top = add(head, "div", "cmp-top");
  const ico = add(top, "span", "itip-ico");
  if (card) {
    paintQuality(ico, card);
    ico.removeAttribute("title");
    itemIcon(card.itemTypeId, ico, 40, "", 48);
  }
  const cap = add(top, "div");
  add(cap, "b", "", card?.name ?? T.nothingWorn);
  if (card) {
    const sub = add(cap, "small", "", card.sub);
    if (card.subColor) sub.style.color = card.subColor;
    itemCardTags(head, card);
  }
  const list = add(b, "div", "cmp-rows");
  for (const r of rows) {
    const row = add(list, "div", "cmp-row");
    add(row, "span", "", r.label);
    const v = add(row, "span");
    add(v, "b", "", right ? r.right : r.left);
    if (right) add(v, "i", r.chip.tone, r.chip.text);
  }
  const more = add(b, "div", "cmp-more icb");
  if (note) add(more, "p", "cmp-empty", note);
  if (card) {
    itemCardUnique(more, card);
    itemCardSet(more, card);
    itemCardFoot(add(b, "div", "icb"), card);
  }
}

/** (G15.51) จอสัมผัส: ผลเทียบแผ่นเดียวในกล่องรายละเอียด · แถวละ ค่าที่ใส่อยู่ → ค่าของชิ้นนี้ */
export function itemCompareSummary(cmp: GearCompare): HTMLElement {
  ensureStyle();
  const root = document.createElement("div");
  root.className = "cmp-touch";
  add(root, "p", "cmp-side", cmp.worn ? `${wornLabel(cmp.slot)}: ${cmp.worn.name}` : T.nothingWorn);
  verdictStrip(root, cmp, cmp.verdict);
  if (cmp.wornInactive) add(root, "p", "cmp-empty", T.wornInactive);
  for (const r of cmp.rows) {
    const row = add(root, "div", "cmp-row");
    add(row, "span", "", r.label);
    const v = add(row, "span");
    add(v, "b", "", `${r.left} → ${r.right}`);
    add(v, "i", r.chip.tone, r.chip.text);
  }
  return root;
}

/** เนื้อของกล่องเทียบ · small = จอเล็ก: กล่องซ้ายเหลือชื่อกับแถวค่า */
export function itemCompareBody(cmp: GearCompare, worn: ItemCardData | undefined, pointed: ItemCardData, small: boolean): HTMLElement {
  ensureStyle();
  const root = document.createElement("div");
  verdictStrip(root, cmp, cmp.verdict);
  const two = add(root, "div", `cmp-two${small ? " small" : ""}`);
  box(two, "", wornLabel(cmp.slot), worn, cmp.rows, false, cmp.wornInactive ? T.wornInactive : undefined);
  box(two, `new ${cmp.verdict?.tone ?? ""}`.trim(), T.pointed, pointed, cmp.rows, true);
  return root;
}

// Shared D2 layout. Class-specific data, actions and persistence stay in their controllers.
import { windowPicture } from "../art/ui/board-picture.ts";
import { v109Art } from "../art/ui/v109-art.ts";
import { D2_BOARD_IMAGE, D2_CLOSE, D2_CREST } from "../art/ui/v86-art.ts";
import { SKILL_WINDOW as W } from "../logic/skill-tree.ts";
import { TH } from "../logic/text-th.ts";
import { keepInside, place, setD2ConfirmArt } from "./shop-d2.ts";
import { el, img } from "./town-panels.ts";

const assetRoot = `${import.meta.env?.BASE_URL ?? "/"}art/`;
const dial = assetRoot + "v109-dial.svg";

export function createSkillFrame(stage: HTMLElement, heading: string, subtitle: string, onClose: () => void) {
  const [fx, fy, fw, fh] = W.frame;
  const frame = el("section", "d2-panel skw-frame", stage);
  place(frame, fx, fy, fw, fh);
  frame.style.setProperty("--d2-board", D2_BOARD_IMAGE());
  frame.setAttribute("role", "dialog");
  frame.setAttribute("aria-label", heading);
  keepInside(frame);

  // หัวหน้าต่าง: ตรา ชื่อ อาชีพ · ป้ายแต้มสกิล · ปุ่มปิด
  const head = el("div", "skw-head d2-abs", frame);
  place(head, 0, 0, fw, W.head);
  place(img(D2_CREST, "d2-abs", head), 26, 13, 40, 40);
  const title = el("span", "d2-title d2-abs", head);
  place(title, 78, 14, 190, 36);
  title.textContent = heading;
  const sub = el("span", "skw-sub d2-abs", head);
  place(sub, 272, 14, 220, 36);
  sub.textContent = subtitle;
  const pill = el("div", "skw-points d2-abs", head);
  place(pill, 805, 12, 222, 40);
  const career = el("button", "skw-nav d2-abs", head);
  place(career, 1040, 12, 150, 40);
  career.textContent = "เส้นทางอาชีพ  ›";
  // (G9.80 ต่อ 3) หน้าต่างสกิลยังปิดตอนจอแรก: ไอคอนรอภาพในจอแรกครบ · เปิดหน้าต่าง = เริ่มทันที
  windowPicture(v109Art("icon-skill-point"), img("", "skw-star", pill, true));
  const points = el("span", "", pill);
  const close = el("button", "d2-close d2-abs", head);
  close.type = "button";
  close.setAttribute("aria-label", TH.skills.close);
  img(D2_CLOSE, "", close);
  place(close, fw - 54, 16);
  close.addEventListener("click", onClose);

  // กระดานผัง (ซ้าย)
  const [bx, by, bw, bh] = W.board;
  const board = el("div", "skw-board d2-abs", frame);
  place(board, bx, by, bw, bh);
  board.style.setProperty("--dial", `url("${dial}")`);
  const links = el("div", "skw-links d2-abs", board);
  place(links, 0, 0, bw, bh);
  const panel = el("section", "skw-plan d2-abs", frame);
  place(panel, 502, 60, 290, 480);
  panel.hidden = true;
  const exitPlan = el("button", "skw-plan-title", panel);
  exitPlan.textContent = "แผนอัปสกิล　　　ปิด ×";
  exitPlan.onclick = () => { panel.hidden = true; summary.focus(); };
  const summary = el("button", "skw-nav d2-abs", head);
  place(summary, 546, 12, 246, 40);
  summary.onclick = () => {
    panel.hidden = !panel.hidden;
  };
  summary.setAttribute("aria-live", "polite");
  const changes = el("div", "skw-changes", panel);
  const note = el("div", "skw-plan-note", panel);
  note.textContent = "ใช้แต้มเมื่อยืนยันเท่านั้น\nปิดหน้าต่างเพื่อล้างแผน";
  const legend = el("div", "skw-legend d2-abs", board);
  place(legend, 22, W.legend, bw - 44, 36);
  const item = (cls: string, text: string) => {
    const s = el("span", `skw-legend-item ${cls}`, legend);
    el("i", "", s);
    el("span", "", s).textContent = text;
  };
  item("learned", TH.skills.legendLearned);
  item("ready", TH.skills.legendReady);
  item("locked", TH.skills.legendLocked);

  el("span", "skw-legend-note", legend).textContent = TH.skills.legendNote;

  // แผงรายละเอียด (ขวา)
  const [dx, dy, dw, dh] = W.detail;
  const d = el("div", "skw-detail d2-abs", frame);
  place(d, dx, dy, dw, dh);
  const ico = el("div", "skw-detail-ico skw-art d2-abs", d);
  place(ico, 20, 17, 56, 56);
  const line = el("span", "skw-detail-line d2-abs", d);
  place(line, 88, 16, 60, 22);
  const kind = el("span", "skw-tag d2-abs", d);
  place(kind, 150, 16, 56, 22);
  const name = el("b", "skw-detail-name d2-abs", d);
  place(name, 88, 40, 230, 42);
  const lv = el("span", "skw-detail-lv d2-abs", d);
  place(lv, 318, 26, 130, 30);
  const pips = el("div", "skw-pips d2-abs", d);
  place(pips, 338, 60, 110, 8);
  const effect = el("p", "skw-status d2-abs", d);
  place(effect, 21, 77, 426, 24);
  // (G5.86) มือใหม่: ประเภท และเป้าหมายกับระยะ · ตำแหน่งแผงของผัง Novice อยู่ใน skill-window.ts (.skw[data-tree=novice])
  const facts = el("div", "skw-facts d2-abs", d);
  place(facts, 21, 141, 426, 42);
  const status = el("p", "skw-status skw-tip d2-abs", d);
  place(status, 21, 437, 426, 24);
  status.setAttribute("aria-live", "polite");
  const info = (x: number, icon: "icon-mp" | "icon-cooldown" | "icon-cast", label: string) => {
    const box = el("div", "skw-info d2-abs", d);
    place(box, x, 105, 137, 44);
    windowPicture(v109Art(icon), img("", "skw-info-icon", box, true));
    el("span", "skw-info-label", box).textContent = label;
    return el("b", "skw-info-value", box);
  };
  const mana = info(21, "icon-mp", TH.skills.mana);
  const cooldown = info(165, "icon-cooldown", "คูลดาวน์");
  const cast = info(309, "icon-cast", "ออกท่า");
  const levels = el("section", "skw-levels d2-abs", d);
  levels.setAttribute("aria-label", "เปรียบเทียบระดับและโบนัสสกิล");
  place(levels, 21, 156, 426, 193);
  const chain = el("div", "skw-chain d2-abs", d);
  chain.setAttribute("aria-label", TH.skills.needsTitle);
  const titleNeeds = el("b", "skw-section d2-abs", d);
  titleNeeds.textContent = "เงื่อนไขการเรียน";
  place(titleNeeds, 21, 354, 426, 23);
  place(chain, 21, 381, 426, 51);
  const minus = el("button", "skw-minus d2-abs", d);
  minus.type = "button";
  minus.textContent = "−";
  minus.setAttribute("aria-label", "คืน 1 แต้มจากสกิลนี้");
  place(minus, 21, 463, 50, 43);
  const btn = el("button", "d2-confirm d2-abs skw-up", d);
  btn.type = "button";
  place(btn, 79, 463, 368, 43);
  setD2ConfirmArt(btn);
  const btnMain = el("span", "skw-up-main", btn);
  const btnCost = el("span", "skw-up-cost", btn);
  const reset = el("button", "skw-reset d2-abs", d);
  reset.type = "button";
  reset.textContent = "ล้างแผน";
  place(reset, 21, 522, 135, 43);
  const confirm = el("button", "skw-confirm d2-abs", d);
  confirm.type = "button";
  place(confirm, 166, 522, 281, 43);
  const dt = { ico, line, kind, name, lv, pips, effect, facts, status, mana, cooldown, cast, chain, btn, btnMain, btnCost };
  return { frame, head, title, sub, board, links, legend, points, career, summary, planPanel: panel, changes, note,
    levels, dt, minus, reset, confirm, titleNeeds };
}

export function createSkillNode(board: HTMLElement, id: string, name: string, kind: string, x: number, y: number) {
  const half = W.node / 2;
  const btn = el("button", "skw-node skw-art d2-abs", board);
  btn.type = "button";
  place(btn, x - half, y - half, W.node, W.node);
  btn.dataset.skill = id;
  const label = el("span", "skw-node-name d2-abs", board);
  place(label, x - 70, y + half + 1, 140, 18);
  label.textContent = name;
  const row = el("div", "skw-node-row d2-abs", board);
  place(row, x - 70, y + half + 20, 140, 18);
  const tag = el("span", `skw-tag ${kind}`, row);
  tag.textContent = TH.skills.kinds[kind] ?? "";
  const lv = el("span", "skw-node-lv", row);
  return { id, btn, tag, lv, label, row };
}

type Point = { x: number; y: number };
// A fork labels the destination branch. A join labels each incoming branch before they meet.
export function drawSkillLink(links: HTMLElement, a: Point, b: Point, tone: string,
  key: string, label: string, met: boolean, options: { join?: boolean; group?: boolean; allMet?: boolean } = {}) {
  const { join, group, allMet = met } = options;
  const width = group ? 88 : 44;
  const half = W.node / 2;
  const x0 = a.x + half;
  const x1 = b.x - half;
  const mid = Math.round((x0 + x1) / 2) + (join ? 26 : -26);
  const seg = (x: number, y: number, w: number, h: number, active = met) => {
    const line = el("i", active ? "skw-link met" : "skw-link", links);
    line.style.setProperty("--tone", tone);
    place(line, x, y, w, h);
  };
  seg(x0, a.y - 1, mid - x0, 2);
  if (a.y !== b.y) seg(mid - 1, Math.min(a.y, b.y), 2, Math.abs(b.y - a.y));
  seg(mid, b.y - 1, x1 - mid, 2, allMet);
  const tag = el("span", `skw-link-lv ${met ? "met" : ""}`, links);
  place(tag, join ? mid - width - 6 : mid + 6, (join ? a.y : b.y) - 11, width, 22);
  if (group) tag.classList.add("group");
  tag.textContent = label;
  if (met) tag.style.background = tag.style.borderColor = tone;
  const arrow = el("i", "skw-arrow d2-abs", links);
  arrow.style.color = tone;
  place(arrow, x1 - 7, b.y - 5, 0, 0);
  tag.dataset.link = key;
}

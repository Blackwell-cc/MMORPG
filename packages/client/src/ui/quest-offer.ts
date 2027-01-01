import { isExpansionItem } from "@upclass/shared/data/capacity.ts";
import { ITEM_TYPES } from "@upclass/shared/data/items.ts";
import { consumableOf } from "@upclass/shared/data/consumables.ts";
import { HUD_ASSETS, iconBackground } from "../art/hud/assets.ts";
import { ICON } from "../art/hud/paint.ts";
import { pickItemIcon } from "../art/ui/item-art.ts";
import { QUEST_UI, questArt } from "../art/ui/v71-art.ts";
import { youngleafKey, YOUNGLEAF_LOOKS } from "../art/world/youngleaf-look.ts";
import type { JournalEntry } from "../logic/quest-journal.ts";
import type { GoalIcon, QuestOffer } from "../logic/quest-offer.ts";
import "./quest-offer.css";
import { hoverItem } from "./item-hover.ts";

function node<K extends keyof HTMLElementTagNameMap>(parent: HTMLElement, tag: K, cls: string, label = "") {
  const child = document.createElement(tag);
  child.className = cls;
  child.textContent = label;
  parent.append(child);
  return child;
}
function image(parent: HTMLElement, src: string) {
  const img = node(parent, "img", "");
  img.alt = "";
  img.draggable = false;
  img.src = src;
}
function item(parent: HTMLElement, id: string) {
  const icon = pickItemIcon(id, 48);
  if ("url" in icon) image(parent, icon.url);
}
function goalImage(parent: HTMLElement, icon: GoalIcon) {
  if (typeof icon === "string") return image(parent, questArt(icon === "inspect" ? QUEST_UI.ledger : QUEST_UI.notice));
  if ("item" in icon) return item(parent, icon.item);
  const key = youngleafKey(icon.monster);
  if (!key) return image(parent, questArt(QUEST_UI.crest));
  const cell = YOUNGLEAF_LOOKS[key].cell;
  const art = node(parent, "span", "qo-monster");
  art.style.backgroundImage = "url(" + import.meta.env.BASE_URL + "art/youngleaf/concepts.png)";
  art.style.backgroundPosition = (cell % 3) * 50 + "% " + Math.floor(cell / 3) * 100 + "%";
}
function section(parent: HTMLElement, text: string) {
  node(parent, "h3", "qo-section", text);
}
function rewardTile(grid: HTMLElement, value: string, label: string) {
  const card = node(grid, "div", "qo-tile");
  const badge = node(card, "span", "qo-badge");
  badge.setAttribute("aria-hidden", "true");
  const copy = node(card, "div", "qo-copy");
  node(copy, "strong", "", value);
  node(copy, "span", "", label);
  return badge;
}

/** Only the explicit primary action may submit. Keep native focus and Escape inside this dialog. */
export function openQuestOffer(host: HTMLElement, data: QuestOffer, action: (() => void) | { entry: JournalEntry; exit: () => void }, dismiss: () => void, primaryLabel = "รับเควส") {
  const modal = node(host, "dialog", "quest-offer");
  modal.setAttribute("aria-label", data.title);
  const head = node(modal, "header", "qo-head");
  image(head, questArt(QUEST_UI.ledger));
  const heading = node(head, "div", "qo-heading");
  node(heading, "div", "qo-kicker", data.category + "   ·   แนะนำ Lv. " + data.level);
  node(heading, "h2", "", data.title);
  const close = node(head, "button", "qo-close");
  close.setAttribute("aria-label", "ปิดรายละเอียดเควส");
  image(close, questArt(QUEST_UI.close));
  const body = node(modal, "div", "qo-body");
  const journal = typeof action === "function" ? undefined : action;
  if (journal) {
    const { status, action: instruction, progress } = journal.entry;
    const bar = node(body, "div", "qo-current");
    node(bar, "b", "", status);
    node(bar, "span", "", instruction);
    if (progress) node(bar, "strong", "", progress);
  }
  section(body, "เป้าหมาย");
  const list = node(body, "ol", "qo-list");
  for (const goal of data.goals) {
    const row = node(list, "li", "qo-goal");
    goalImage(node(row, "div", "qo-icon"), goal.icon);
    const text = node(row, "div", "qo-copy");
    node(text, "strong", "", goal.title);
    node(text, "span", "", goal.location);
    node(row, "b", "qo-count", goal.count);
  }
  const r = data.reward;
  if (r) {
    section(body, journal?.entry.status === "สำเร็จแล้ว" ? "รางวัลของภารกิจ (ตามข้อมูลปัจจุบัน)" : "รางวัลเมื่อส่งเควส");
    const grid = node(body, "div", "qo-rewards");
    if (r.items.length === 2) grid.classList.add("qo-rewards-five");
    if (r.items.length === 3) grid.classList.add("qo-rewards-six");
    const xp = rewardTile(grid, "+" + r.baseExp, "EXP ตัวละคร");
    xp.classList.add("qo-exp");
    xp.textContent = "EXP";
    const job = rewardTile(grid, "+" + r.jobExp, "EXP อาชีพ");
    job.classList.add("qo-job");
    job.textContent = "JOB";
    const gold = rewardTile(grid, r.coins.toLocaleString("en-US"), "เหรียญ");
    gold.style.background = "url(" + HUD_ASSETS.icons.url + ") " + iconBackground(ICON.coin) + " / 500% 500% no-repeat";
    for (const it of r.items) {
      const badge = rewardTile(grid, `${it.qty} ${consumableOf(it.itemTypeId) ? "ขวด" : isExpansionItem(it.itemTypeId) ? "ใบ" : "ชิ้น"}`, ITEM_TYPES[it.itemTypeId]!.name);
      item(badge, it.itemTypeId);
      // (G7.113 แชมป์ 23 ธ.ค.) ชี้ของรางวัลค้าง = กล่องรายละเอียดชุดเดียวกับกระเป๋า
      if (badge.parentElement) hoverItem(badge.parentElement, () => ({ itemTypeId: it.itemTypeId, name: ITEM_TYPES[it.itemTypeId]!.name, qty: it.qty }));
    }
  }
  const foot = node(modal, "footer", "qo-foot");
  if(journal?.entry.onTrack)foot.classList.add("qo-foot-tracking");
  const recipient = node(foot, "span", "qo-return");
  image(recipient, questArt(QUEST_UI.crest));
  node(recipient, "span", "", "ส่งเควสกับ" + data.recipient);
  if (typeof action === "function") {
    const later = node(foot, "button", "qo-later", "ไว้ก่อน");
    const yes = node(foot, "button", "qo-accept");
    node(yes, "kbd", "", "E");
    node(yes, "span", "", primaryLabel);
    yes.autofocus = true;
    yes.onclick = action;
    later.onclick = dismiss;
  } else {
    const back = node(foot, "button", "qo-back", "กลับสู่รายการ");
    back.autofocus = true;
    back.onclick = dismiss;
    if(journal?.entry.onTrack){
      const choose=node(foot,"button","qo-accept");
      node(choose,"kbd","","E");
      node(choose,"span","","ติดตามเส้นทางนี้");
      choose.onclick=()=>{journal.entry.onTrack?.();dismiss();};
    }
  }
  close.onclick = dismiss;
  modal.oncancel = e => { e.preventDefault(); dismiss(); };
  const onKey = (e: KeyboardEvent) => {
    if (journal && e.code === "KeyJ") {
      e.preventDefault();
      e.stopPropagation();
      if (!e.repeat) journal.exit();
      return;
    }
    if (e.code !== "KeyE" && e.key !== "Escape") return;
    e.preventDefault();
    e.stopPropagation();
    if (e.repeat) return;
    if (e.key === "Escape") dismiss();
    else if (typeof action === "function") action();
    else if(journal?.entry.onTrack){journal.entry.onTrack();dismiss();}
  };
  modal.onkeydown = onKey;
  // (G10.79) คลิกที่ว่างในการ์ดแล้วโฟกัสหลุดไปที่หน้าเว็บ: ปุ่มยังมาถึงการ์ดนี้ และไม่หลุดไปถึงตัวเกม
  const outside = (e: KeyboardEvent) => {
    if (!modal.isConnected || !modal.open) window.removeEventListener("keydown", outside, true);
    else if (!modal.contains(e.target as Node | null)) onKey(e);
  };
  window.addEventListener("keydown", outside, true);
  for (const event of ["pointerdown", "mousedown", "click", "wheel", "contextmenu"]) {
    modal.addEventListener(event, e => e.stopPropagation());
  }
  modal.showModal();
  return modal;
}

import { ITEM_TYPES } from "@upclass/shared/data/items.ts";
import { HUD_ASSETS, iconBackground } from "../art/hud/assets.ts";
import { ICON } from "../art/hud/paint.ts";
import { pickItemIcon } from "../art/ui/item-art.ts";
import { QUEST_UI, questArt } from "../art/ui/v71-art.ts";
import { youngleafKey, YOUNGLEAF_LOOKS } from "../art/world/youngleaf-look.ts";
import type { GoalIcon, QuestOffer } from "../logic/quest-offer.ts";
import "./quest-offer.css";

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
export function openQuestOffer(host: HTMLElement, data: QuestOffer, accept: () => void, dismiss: () => void) {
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
  section(body, "รางวัลเมื่อส่งเควส");
  const grid = node(body, "div", "qo-rewards");
  const r = data.reward;
  const xp = rewardTile(grid, "+" + r.baseExp, "EXP ตัวละคร");
  xp.classList.add("qo-exp");
  xp.textContent = "EXP";
  const job = rewardTile(grid, "+" + r.jobExp, "EXP อาชีพ");
  job.classList.add("qo-job");
  job.textContent = "JOB";
  const gold = rewardTile(grid, r.coins.toLocaleString("en-US"), "เหรียญ");
  gold.style.background = "url(" + HUD_ASSETS.icons.url + ") " + iconBackground(ICON.coin) + " / 500% 500% no-repeat";
  for (const it of r.items) item(rewardTile(grid, it.qty + " ขวด", ITEM_TYPES[it.itemTypeId]!.name), it.itemTypeId);
  const foot = node(modal, "footer", "qo-foot");
  const recipient = node(foot, "span", "qo-return");
  image(recipient, questArt(QUEST_UI.crest));
  node(recipient, "span", "", "ส่งเควสกับ" + data.recipient);
  const later = node(foot, "button", "qo-later", "ไว้ก่อน");
  const yes = node(foot, "button", "qo-accept");
  node(yes, "kbd", "", "E");
  node(yes, "span", "", "รับเควส");
  yes.autofocus = true;
  yes.onclick = accept;
  later.onclick = close.onclick = dismiss;
  modal.oncancel = e => { e.preventDefault(); dismiss(); };
  modal.onkeydown = e => {
    if (e.code !== "KeyE" && e.key !== "Escape") return;
    e.preventDefault();
    e.stopPropagation();
    if (e.repeat) return;
    if (e.key === "Escape") dismiss();
    else accept();
  };
  for (const event of ["pointerdown", "mousedown", "click", "wheel", "contextmenu"]) {
    modal.addEventListener(event, e => e.stopPropagation());
  }
  modal.showModal();
  return modal;
}

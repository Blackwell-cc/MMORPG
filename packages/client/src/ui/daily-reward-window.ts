import { DAILY_REWARD_LENGTH, DAILY_REWARDS, type DailyRewardItem, type DailyRewardState } from "@upclass/shared/daily-reward.ts";
import { ITEM_TYPES } from "@upclass/shared/data/items.ts";
import { TUNING } from "../config/tuning.ts";
import { hoverItem, itemTip } from "./item-hover.ts";
import { itemIcon } from "./item-icon.ts";
import "./daily-reward-window.css";

function node<K extends keyof HTMLElementTagNameMap>(parent: HTMLElement, tag: K, className: string, text?: string) {
  const el = document.createElement(tag);
  el.className = className;
  if (text !== undefined) el.textContent = text;
  parent.append(el);
  return el;
}

function itemButton(parent: HTMLElement, reward: DailyRewardItem, small = false): HTMLButtonElement {
  const button = node(parent, "button", small ? "dr-bundle-item" : "dr-item");
  button.type = "button";
  const name = ITEM_TYPES[reward.itemTypeId]?.name ?? reward.itemTypeId;
  button.setAttribute("aria-label", `รายละเอียด ${name} จำนวน ${reward.qty}`);
  itemIcon(reward.itemTypeId, button, small ? 30 : 64);
  if (!small) node(button, "strong", "dr-qty", "×" + reward.qty);
  const line = { itemTypeId: reward.itemTypeId, name, qty: reward.qty };
  hoverItem(button, () => line);
  button.addEventListener("click", () => itemTip().show(button, line));
  button.addEventListener("focus", () => itemTip().show(button, line));
  button.addEventListener("blur", () => itemTip().hide(button));
  return button;
}

/** The UI displays server state and submits only an explicit claim request. */
export class DailyRewardWindow {
  private dialog?: HTMLDialogElement;
  private state?: DailyRewardState;
  private pending = false;
  private resetTimer?: ReturnType<typeof setInterval>;
  private claimTimer?: ReturnType<typeof setTimeout>;
  private claimNotice = "";

  constructor(
    private readonly host: HTMLElement,
    private readonly claim: () => boolean,
    private readonly refresh: () => void,
  ) {}

  update(state: DailyRewardState): void {
    this.state = state;
    this.clearClaim();
    if (this.dialog) this.render();
  }

  private clearClaim(): void {
    clearTimeout(this.claimTimer);
    this.claimTimer = undefined;
    this.pending = false;
    this.claimNotice = "";
  }

  open(): void {
    if (this.dialog?.open) {
      this.refresh();
      return;
    }
    clearInterval(this.resetTimer);
    const dialog = node(this.host, "dialog", "daily-reward");
    dialog.setAttribute("aria-label", "รางวัลล็อกอินรายวัน");
    dialog.addEventListener("close", () => {
      itemTip().hide();
      dialog.remove();
      if (this.dialog === dialog) {
        clearInterval(this.resetTimer);
        this.clearClaim();
        this.dialog = undefined;
      }
    }, { once: true });
    this.dialog = dialog;
    this.clearClaim();
    this.render();
    dialog.showModal();
    this.refresh();
    this.resetTimer = setInterval(() => {
      if (this.state && Date.now() >= this.state.nextResetAt) this.refresh();
    }, 30_000);
  }

  destroy(): void {
    clearInterval(this.resetTimer);
    this.clearClaim();
    this.dialog?.close();
    this.dialog = undefined;
  }

  private badge(parent: HTMLElement, day: number): void {
    const claimed = (this.state?.claimed ?? 0) >= day;
    const today = this.state?.claimDay === day;
    parent.classList.toggle("done", claimed);
    parent.classList.toggle("today", today);
    node(parent, "span", "dr-badge", claimed ? "✓ รับแล้ว" : today ? "วันนี้" : "🔒 ยังไม่ถึงวัน");
  }

  private render(): void {
    const dialog = this.dialog;
    if (!dialog) return;
    itemTip().hide();
    dialog.replaceChildren();
    const head = node(dialog, "header", "dr-head");
    const title = node(head, "div", "");
    node(title, "h2", "", "รางวัลล็อกอินรายวัน");
    node(title, "p", "", "รางวัลนักผจญภัย · 7 วันสะสม");
    const close = node(head, "button", "dr-close", "×");
    close.type = "button";
    close.setAttribute("aria-label", "ปิดหน้าต่าง");
    close.onclick = () => dialog.close();

    const calendar = node(dialog, "section", "dr-calendar");
    const days = node(calendar, "div", "dr-days");
    DAILY_REWARDS.slice(0, -1).forEach((items, index) => {
      const day = index + 1;
      const card = node(days, "article", "dr-day");
      node(card, "span", "dr-number", "วันที่ " + day);
      itemButton(card, items[0]!);
      this.badge(card, day);
    });

    const final = node(calendar, "article", "dr-milestone");
    node(final, "span", "dr-number", "วันที่ " + DAILY_REWARD_LENGTH);
    const chest = node(final, "img", "dr-chest");
    chest.src = "/art/daily-reward/chest.png?v=62";
    chest.alt = "";
    node(final, "strong", "dr-bundle-title", "ชุดบัฟนักผจญภัย");
    node(final, "span", "dr-bundle-copy", "รับครบ 4 ชิ้น");
    const items = node(final, "div", "dr-bundle");
    for (const item of DAILY_REWARDS[DAILY_REWARD_LENGTH - 1]!) itemButton(items, item, true);
    this.badge(final, DAILY_REWARD_LENGTH);

    const foot = node(dialog, "footer", "dr-foot");
    node(foot, "strong", "dr-progress", this.state ? `รับแล้ว ${this.state.claimed} / ${DAILY_REWARD_LENGTH}` : "กำลังโหลด…");
    const button = node(foot, "button", "dr-claim", this.pending ? "กำลังรับ…" : this.state?.claimDay ? "รับรางวัลวันนี้" : this.state ? "✓ รับแล้ววันนี้" : "กำลังโหลด…");
    button.type = "button";
    button.disabled = this.pending || this.state?.claimDay == null;
    button.onclick = () => {
      if (button.disabled) return;
      this.pending = this.claim();
      this.claimNotice = this.pending ? "" : "ยังรับรางวัลไม่ได้ · ลองใหม่เมื่อพร้อม";
      if (this.pending) {
        this.claimTimer = setTimeout(() => {
          this.clearClaim();
          this.claimNotice = "ยังไม่ได้รับการตอบกลับ · ลองใหม่เมื่อพร้อม";
          this.render();
          this.refresh();
        }, TUNING.pendingTimeoutMs);
      }
      this.render();
    };
    node(foot, "small", "dr-reset", "รีเซ็ตทุกวัน 00:00 น. เวลาไทย");
    if (this.claimNotice) node(foot, "small", "dr-claim-notice", this.claimNotice).setAttribute("role", "status");
  }
}

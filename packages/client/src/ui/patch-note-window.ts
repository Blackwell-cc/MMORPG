import { UPDATE_NEWS, type UpdateNews } from "@upclass/shared/update-news.ts";
import "./patch-note-window.css";

export const PATCH_NOTE_ICON = `${import.meta.env?.BASE_URL ?? "/"}art/v71/ui/patch-note.webp`;

function node<K extends keyof HTMLElementTagNameMap>(parent: HTMLElement, tag: K, className: string, text?: string): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  element.className = className;
  if (text !== undefined) element.textContent = text;
  parent.append(element);
  return element;
}

const dateLabel = (date: string) => date.split("-").reverse().join("/");

/** Both the announcement and the archive read the shared release log. */
export class PatchNoteWindow {
  private dialog?: HTMLDialogElement;

  constructor(private readonly host: HTMLElement) {}

  open(): void {
    if (this.dialog?.open) return;
    const dialog = node(this.host, "dialog", "patch-note");
    this.dialog = dialog;
    dialog.setAttribute("aria-labelledby", "pn-title");
    // Phaser captures Escape and movement keys on window; keep the modal's own keyboard controls.
    dialog.addEventListener("keydown", event => {
      event.stopPropagation();
      if (event.key === "Escape") {
        event.preventDefault();
        dialog.close();
      }
    });
    dialog.addEventListener("keyup", event => event.stopPropagation());

    dialog.addEventListener("close", () => {
      dialog.remove();
      if (this.dialog === dialog) this.dialog = undefined;
    }, { once: true });

    const header = node(dialog, "header", "pn-header");
    const icon = node(header, "img", "pn-icon");
    icon.src = PATCH_NOTE_ICON;
    icon.alt = "";
    const title = node(header, "div", "pn-heading");
    const heading = node(title, "h2", "", "บันทึกอัปเดต");
    heading.id = "pn-title";
    node(title, "span", "", "Patch Note");
    const close = node(header, "button", "pn-close", "×");
    close.type = "button";
    close.setAttribute("aria-label", "ปิดบันทึกอัปเดต");
    close.onclick = () => dialog.close();

    const body = node(dialog, "div", "pn-body");
    const history = node(body, "aside", "pn-history");
    const label = node(history, "h3", "pn-history-heading", "ประวัติอัปเดต");
    label.id = "pn-history-heading";
    const list = node(history, "div", "pn-list");
    list.setAttribute("aria-labelledby", label.id);
    const select = node(history, "select", "pn-select");
    select.setAttribute("aria-label", "เลือกอัปเดตย้อนหลัง");
    const detail = node(body, "article", "pn-detail");
    const rows = new Map<string, HTMLButtonElement>();

    const show = (news: UpdateNews): void => {
      for (const [id, button] of rows) button.setAttribute("aria-pressed", String(id === news.id));
      select.value = news.id;
      detail.replaceChildren();
      const meta = node(detail, "div", "pn-meta");
      const date = node(meta, "time", "", dateLabel(news.date));
      date.dateTime = news.date;
      if (news.id === UPDATE_NEWS[0]?.id) node(meta, "span", "pn-new", "ล่าสุด");
      node(detail, "h3", "pn-release-title", news.title);
      if (news.image) {
        const picture = node(detail, "img", "pn-release-image");
        picture.src = `${import.meta.env?.BASE_URL ?? "/"}${news.image}`;
        picture.alt = news.title;
      }
      const items = node(detail, "ul", "pn-changes");
      for (const item of news.items) node(items, "li", "", item);
      detail.scrollTop = 0;
    };

    for (const [index, news] of UPDATE_NEWS.entries()) {
      const button = node(list, "button", "pn-row");
      button.type = "button";
      button.dataset.patchId = news.id;
      const meta = node(button, "span", "pn-row-meta", dateLabel(news.date));
      if (index === 0) node(meta, "span", "pn-row-new", "ล่าสุด");
      node(button, "strong", "", news.title);
      button.onclick = () => show(news);
      rows.set(news.id, button);
      const option = node(select, "option", "", `${dateLabel(news.date)} · ${news.title}`);
      option.value = news.id;
    }
    select.onchange = () => {
      const news = UPDATE_NEWS.find(entry => entry.id === select.value);
      if (news) show(news);
    };
    const latest = UPDATE_NEWS[0];
    if (latest) show(latest);
    else node(detail, "p", "", "ยังไม่มีบันทึกอัปเดต");
    dialog.showModal();
  }

  destroy(): void {
    this.dialog?.close();
    this.dialog?.remove();
    this.dialog = undefined;
  }
}

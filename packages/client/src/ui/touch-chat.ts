// (G15.51 แชมป์ ทีม C) แชตบนจอสัมผัส · (G15.55 เจ้าของสั่ง 29 ธ.ค. 2026) ปกติเหลือไอคอนเดียว 44 px กับตัวเลขข้อความที่ยังไม่อ่าน
// แตะ = แผ่นแชตเต็ม ช่องพิมพ์อยู่เหนือแป้นพิมพ์ · ปิดแผ่น = อ่านแล้ว
import { holdWindow } from "./touch-ui.ts";
import type { Box } from "../art/hud/v34-layout.ts";
import { unreadText } from "../logic/chat-unread.ts";

/** กล่องคำพูดเส้นเดียวกับปุ่มรอบข้าง (ไม่มีไฟล์ภาพใหม่) */
const BUBBLE = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M7 5h18a4 4 0 0 1 4 4v9a4 4 0 0 1-4 4H15l-7 6v-6H7a4 4 0 0 1-4-4V9a4 4 0 0 1 4-4z"/><g><circle cx="10" cy="13.5" r="2"/><circle cx="16" cy="13.5" r="2"/><circle cx="22" cy="13.5" r="2"/></g></svg>';

export class TouchChat {
  private readonly opener: HTMLButtonElement;
  private readonly badge: HTMLElement;
  private readonly closer: HTMLButtonElement;
  private readonly shade: HTMLDivElement;
  private count = 0;

  constructor(private readonly box: HTMLElement, anchor: HTMLElement) {
    this.shade = document.createElement("div");
    this.shade.className = "tch-shade tch-chat-shade";
    this.shade.hidden = true;
    this.opener = document.createElement("button");
    this.opener.type = "button";
    this.opener.className = "tch-chat-open";
    this.opener.innerHTML = BUBBLE;
    this.badge = document.createElement("b");
    this.badge.className = "ahud-badge tch-badge";
    this.opener.append(this.badge);
    anchor.insertBefore(this.opener, box);
    anchor.insertBefore(this.shade, box);
    this.closer = document.createElement("button");
    this.closer.type = "button";
    this.closer.className = "tch-chat-close";
    this.closer.setAttribute("aria-label", "ปิดแชต");
    this.closer.textContent = "✕";
    box.querySelector(".chat-a-tabs")?.append(this.closer);
    box.classList.add("tch-mini-chat");
    for (const n of [this.opener, this.shade]) {
      n.addEventListener("pointerdown", (e) => e.stopPropagation());
      n.addEventListener("mousedown", (e) => e.stopPropagation());
    }
    this.opener.addEventListener("click", () => this.set(true));
    this.closer.addEventListener("click", () => this.set(false));
    this.shade.addEventListener("click", () => this.set(false));
    this.paintBadge();
  }

  get isOpen(): boolean {
    return !this.box.classList.contains("tch-mini-chat");
  }

  /** ข้อความใหม่ของคนอื่น (logic/chat-unread.ts) · แผ่นเปิดอยู่ = เห็นแล้ว ไม่นับ */
  unread(): void {
    if (this.isOpen) return;
    this.count++;
    this.paintBadge();
  }

  set(open: boolean): void {
    if (open === this.isOpen) return;
    if (!open && this.box.contains(document.activeElement)) (document.activeElement as HTMLElement).blur();
    this.box.classList.toggle("tch-mini-chat", !open);
    this.shade.hidden = !open;
    this.count = 0;
    this.paintBadge();
    holdWindow("chat", open);
    const feed = this.box.querySelector(".chat-a-feed");
    if (feed) feed.scrollTop = feed.scrollHeight;
  }

  place(b: Box): void {
    Object.assign(this.opener.style, { left: `${Math.round(b.x)}px`, top: `${Math.round(b.y)}px`, width: `${Math.round(b.w)}px`, height: `${Math.round(b.h)}px` });
  }

  private paintBadge(): void {
    const text = unreadText(this.count);
    this.badge.textContent = text;
    this.badge.hidden = text === "";
    this.opener.setAttribute("aria-label", text ? `เปิดแชต · ยังไม่อ่าน ${text} ข้อความ` : "เปิดแชต");
  }
}

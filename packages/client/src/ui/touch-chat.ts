// (G15.51 แชมป์ ทีม C) แชตบนจอสัมผัส: ปกติเหลือแถวข้อความล่าสุด · แตะ = แผ่นแชตเต็ม ช่องพิมพ์อยู่เหนือแป้นพิมพ์
import { holdWindow } from "./touch-ui.ts";
import type { Box } from "../art/hud/v34-layout.ts";

export class TouchChat {
  private readonly opener: HTMLButtonElement;
  private readonly closer: HTMLButtonElement;
  private readonly shade: HTMLDivElement;

  constructor(private readonly box: HTMLElement, anchor: HTMLElement) {
    this.shade = document.createElement("div");
    this.shade.className = "tch-shade tch-chat-shade";
    this.shade.hidden = true;
    anchor.insertBefore(this.shade, box);
    this.opener = document.createElement("button");
    this.opener.type = "button";
    this.opener.className = "tch-chat-open";
    this.opener.setAttribute("aria-label", "เปิดแชต");
    this.closer = document.createElement("button");
    this.closer.type = "button";
    this.closer.className = "tch-chat-close";
    this.closer.setAttribute("aria-label", "ปิดแชต");
    this.closer.textContent = "✕";
    box.append(this.opener);
    box.querySelector(".chat-a-tabs")?.append(this.closer);
    box.classList.add("tch-mini-chat");
    for (const n of [this.opener, this.shade]) {
      n.addEventListener("pointerdown", (e) => e.stopPropagation());
      n.addEventListener("mousedown", (e) => e.stopPropagation());
    }
    this.opener.addEventListener("click", () => this.set(true));
    this.closer.addEventListener("click", () => this.set(false));
    this.shade.addEventListener("click", () => this.set(false));
  }

  get isOpen(): boolean {
    return !this.box.classList.contains("tch-mini-chat");
  }

  set(open: boolean): void {
    if (open === this.isOpen) return;
    if (!open && this.box.contains(document.activeElement)) (document.activeElement as HTMLElement).blur();
    this.box.classList.toggle("tch-mini-chat", !open);
    this.shade.hidden = !open;
    holdWindow("chat", open);
    const feed = this.box.querySelector(".chat-a-feed");
    if (feed) feed.scrollTop = feed.scrollHeight;
  }

  place(b: Box): void {
    const s = this.box.style;
    s.setProperty("--cx", `${Math.round(b.x)}px`);
    s.setProperty("--cy", `${Math.round(b.y)}px`);
    s.setProperty("--cw", `${Math.round(b.w)}px`);
    s.setProperty("--ch", `${Math.round(b.h)}px`);
  }
}

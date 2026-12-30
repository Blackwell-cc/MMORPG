import type { RescueNotice } from "@upclass/shared";

export type RescueRow = RescueNotice & { seconds: number; enabled: boolean; hint: string };

const titleOf = (row: RescueRow): string => `${row.name} ขอให้ช่วยชุบ · ${row.seconds} วิ`;

/** Compact companion notification, kept clear of the map and action bar. */
export class PartyRescuePanel {
  private readonly root: HTMLDivElement;
  private stamp = "";
  /** (G3.17) one title per card: the countdown changes only this text, so a press is never lost to a rebuilt button */
  private titles: HTMLElement[] = [];
  constructor(host: HTMLElement, private readonly assist: (notice: RescueNotice) => void) {
    this.root = document.createElement("div");
    this.root.className = "party-rescue-panel";
    if (!document.getElementById("party-rescue-style")) {
      const style = document.createElement("style");
      style.id = "party-rescue-style";
      style.textContent = `.party-rescue-panel{position:absolute;z-index:31;top:22%;left:50%;transform:translateX(-50%);width:min(340px,86%);display:grid;gap:6px;pointer-events:none;max-height:34%;overflow:auto}@media(max-width:620px),(max-height:500px){.party-rescue-panel{top:auto;bottom:31%;max-height:25%}}`;
      document.head.append(style);
    }
    host.append(this.root);
  }
  update(rows: readonly RescueRow[]): void {
    const stamp = JSON.stringify(rows.map(({ seconds: _seconds, ...row }) => row));
    if (stamp === this.stamp) {
      rows.forEach((row, i) => {
        const text = titleOf(row);
        if (this.titles[i]!.textContent !== text) this.titles[i]!.textContent = text;
      });
      return;
    }
    this.stamp = stamp;
    this.titles = [];
    this.root.replaceChildren();
    for (const row of rows) {
      const card = document.createElement("div");
      card.style.cssText = "background:#163c32;color:#fff0d1;border:2px solid #d7aa55;border-radius:10px;padding:8px 10px;display:grid;grid-template-columns:1fr auto;gap:6px;align-items:center;box-shadow:0 3px 9px #0008;font:600 13px Prompt,Tahoma,sans-serif;pointer-events:auto";
      const text = document.createElement("div");
      const title = document.createElement("strong");
      title.textContent = titleOf(row);
      this.titles.push(title);
      const hint = document.createElement("small");
      hint.textContent = row.hint;
      hint.style.cssText = "display:block;color:#e6d6a8;font-size:11px;font-weight:400";
      text.append(title, hint);
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = "ชุบชีวิต";
      button.disabled = !row.enabled;
      button.style.cssText = `border:1px solid #caab59;border-radius:6px;padding:7px 11px;font:600 13px Prompt,Tahoma,sans-serif;background:${row.enabled ? "#f6d489" : "#597268"};color:${row.enabled ? "#38291b" : "#e8ddc5"};cursor:${row.enabled ? "pointer" : "default"}`;
      button.addEventListener("click", () => this.assist(row));
      button.addEventListener("keydown", event => event.stopPropagation());
      card.append(text, button);
      this.root.append(card);
    }
  }
  destroy(): void { this.root.remove(); }
}

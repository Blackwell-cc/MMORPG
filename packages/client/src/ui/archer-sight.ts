import { SIGHT, type archerRange } from "@upclass/shared/data/archer.ts";
import { shotRange } from "../logic/archer-reach.ts";
import { setArcherIcon } from "./archer-skill-board.ts";
import "./archer-sight.css";

// Read-only indicator for the opt-in field comparison. The room still validates every shot.
export class ArcherSightMeter {
  private readonly panel = document.createElement("aside");
  private readonly title = document.createElement("strong");
  private readonly stats = document.createElement("span");
  private readonly target = document.createElement("span");
  private readonly status = document.createElement("strong");
  private last = "";
  private next = 0;
  dex?: number;

  constructor() {
    const icon = document.createElement("i");
    setArcherIcon(icon, SIGHT.codexId);
    const info = document.createElement("div");
    info.append(this.title, this.stats);
    const lock = document.createElement("div");
    lock.append(this.target, this.status);
    this.panel.className = "archer-sight-meter";
    this.panel.setAttribute("aria-label", "ทดสอบระยะยิงเนตรเวหา");
    this.panel.hidden = true;
    this.panel.append(icon, info, lock);
    // Let notices flow underneath this readout, even when multiple rewards arrive.
    this.panel.setAttribute("aria-live", "off");
    document.querySelector(".ahud-notices")?.prepend(this.panel);
  }

  update(now: number, serverNow: number, player: Parameters<typeof archerRange>[0] | undefined,
    pos: {x:number;y:number} | undefined, targets: Iterable<{id:string;x:number;y:number;alive:boolean}>, lock?:string) {
    if (!player || !pos || this.dex === undefined) {
      if (!this.panel.hidden) this.panel.hidden = true;
      return;
    }
    if (now < this.next && !this.panel.hidden) return;
    this.next = now + 75;
    let distance = Infinity;
    for (const t of targets) {
      if (!t.alive || (lock && t.id !== lock)) continue;
      distance = Math.min(distance, Math.hypot(t.x-pos.x,t.y-pos.y));
    }
    const rank = player.sightRank ?? 0;
    // (G12.26) เลขเดียวกับที่ AUTO และการยิงใช้
    const range = shotRange(player, serverNow);
    const d = Math.ceil(distance);
    const key = [rank, this.dex, range, d, lock].join("/");
    if (this.panel.hidden) this.panel.hidden = false;
    if (key === this.last) return;
    this.last = key;
    this.title.textContent = SIGHT.name + (rank ? "  Lv. " + rank : "  ·  ก่อนอัป");
    this.stats.textContent = `DEX ${this.dex}  ·  ระยะยิง ${range}`;
    this.target.textContent = Number.isFinite(d) ? (lock ? "เป้าที่ล็อก " : "เป้าใกล้สุด ") + d : "ยังไม่มีเป้า";
    this.panel.dataset.range = d <= range ? "in" : "out";
    this.status.textContent = !Number.isFinite(d) ? "หาเป้าหมาย" : d <= range ? "อยู่ในระยะ" : `ขยับอีก ${d-range}`;
  }

  destroy() { this.panel.remove(); }
}

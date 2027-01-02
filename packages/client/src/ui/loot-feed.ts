// (G15.36 แชมป์ 25 ธ.ค. 2026) แถวเก็บของซ้ายล่างเหนือแชต · กติกาอยู่ใน logic/loot-feed.ts · ไม่รับคลิก ไม่มีภาพใหม่
// ขนาดคูณ --t ของ HUD (75–110%) มีขั้นต่ำให้อ่านออกบนจอเล็ก · ลำดับการมา: ขาว จางเข้า → เขียว ฟ้า เลื่อนเข้า → ม่วง เรืองแสง → ส้มทอง เด้งและเรืองแสง
import { LootLog, LOOT_COLOR, LOOT_FADE_MS, type LootPick, type LootPlace, type LootRow } from "../logic/loot-feed.ts";
import { paintQuality } from "./gear-quality.ts";
import { itemIcon } from "./item-icon.ts";
import { el } from "./town-panels.ts";

const CSS = `
.loot-feed{position:absolute;display:flex;flex-direction:column;align-items:flex-start;gap:3px;pointer-events:none}
.loot-row{transform-origin:0 50%;--icon:max(16px,calc(21px*var(--t)));display:flex;align-items:center;gap:max(4px,calc(6px*var(--t)));max-width:100%;height:max(20px,calc(27px*var(--t)));padding:0 max(9px,calc(12px*var(--t))) 0 max(4px,calc(5px*var(--t)));border-radius:7px;background:#0b1f1eb8;font-weight:600;font-size:max(11px,calc(15px*var(--t)));line-height:1.5;white-space:nowrap;text-shadow:0 1px 2px #000c;animation:loot-in .14s ease-out;transition:opacity ${LOOT_FADE_MS}ms linear}
.loot-row.out{opacity:0}
.loot-row .ui-item{width:var(--icon)!important;height:var(--icon)!important;font-size:max(9px,calc(11px*var(--t)))!important}
.loot-ico{position:relative;flex:none;display:block}
.loot-ico[data-grade],.loot-ico[data-grade]>.gear-frame{border-radius:4px}
.loot-name{min-width:0;overflow:hidden;text-overflow:ellipsis}
.loot-qty{flex:none}
.loot-row.uncommon{animation:loot-slide .2s ease-out}
.loot-row.rare{animation:loot-slide .3s ease-out;box-shadow:inset 3px 0 #69baff}
.loot-row.epic{animation:loot-pop .4s ease-out;background:#1d1433cc;box-shadow:inset 3px 0 #c18cff,0 0 8px #b26bff80;text-shadow:0 1px 2px #000c,0 0 8px #b26bffb3}
.loot-row.legendary{animation:loot-pop .55s ease-out,loot-glow 1.3s .55s ease-in-out 3;background:#3a2206d9;box-shadow:inset 0 0 0 1px #ffb748,0 0 14px #ff9d2ea6;text-shadow:0 1px 2px #000c,0 0 10px #ffa52ee6}
@keyframes loot-in{from{opacity:0}}
@keyframes loot-slide{from{opacity:0;transform:translateX(-16px)}}
@keyframes loot-pop{0%{opacity:0;transform:translateX(-26px) scale(1.18);filter:brightness(1.9)}60%{opacity:1;transform:scale(1.05);filter:brightness(1.4)}}
@keyframes loot-glow{50%{box-shadow:inset 0 0 0 1px #ffe3a1,0 0 24px #ffb748}}
@media (prefers-reduced-motion:reduce){.loot-feed .loot-row{animation:none;transition:none}}
`;

function ensureStyle(): void {
  if (document.getElementById("upclass-loot-feed")) return;
  const s = document.createElement("style");
  s.id = "upclass-loot-feed";
  s.textContent = CSS;
  document.head.append(s);
}

export class LootFeed {
  private readonly box: HTMLDivElement;
  private readonly log = new LootLog();
  private readonly shown = new Map<number, { row: HTMLElement; qty: HTMLElement; count: number }>();
  private max: number | undefined;

  /** before = กล่องแชต (แถวอยู่ใต้เมนูของแชตเสมอ) */
  constructor(parent: HTMLElement, before: HTMLElement) {
    ensureStyle();
    this.box = el("div", "loot-feed");
    // แชตอ่านออกเสียงบรรทัด [ได้รับ] อยู่แล้ว
    this.box.setAttribute("aria-hidden", "true");
    parent.insertBefore(this.box, before);
  }

  place(p: LootPlace, screenH: number): void {
    this.max = p.max;
    Object.assign(this.box.style, { left: `${p.left}px`, bottom: `${screenH - p.bottom}px`, width: `${p.width}px`, display: p.width > 0 ? "" : "none" });
  }

  add(p: LootPick, now: number): void {
    this.log.add(p, now, this.max);
    this.update(now);
  }

  /** ทุกเฟรม: แตะหน้าเว็บเฉพาะแถวที่เปลี่ยน */
  update(now: number): void {
    if (!this.shown.size && !this.log.rows.length) return;
    this.log.expire(now);
    for (const [id, s] of this.shown) {
      if (this.log.rows.some((r) => r.id === id)) continue;
      s.row.remove();
      this.shown.delete(id);
    }
    for (const r of this.log.rows) {
      const s = this.shown.get(r.id) ?? this.draw(r);
      if (s.count !== r.qty) s.qty.textContent = `×${(s.count = r.qty)}`;
      s.row.classList.toggle("out", now >= r.until);
    }
  }

  private draw(r: LootRow): { row: HTMLElement; qty: HTMLElement; count: number } {
    const row = el("div", `loot-row ${r.tier}`, this.box);
    row.style.color = LOOT_COLOR[r.tier];
    const ico = el("span", "loot-ico", row);
    paintQuality(ico, { itemTypeId: r.itemTypeId, quality: r.grade && { grade: r.grade, options: [] } });
    ico.removeAttribute("title");
    itemIcon(r.itemTypeId, ico, 21);
    el("span", "loot-name", row).textContent = r.name;
    const s = { row, qty: el("span", "loot-qty", row), count: 0 };
    this.shown.set(r.id, s);
    return s;
  }

  destroy(): void {
    this.box.remove();
  }
}

// (G15.51 แชมป์ ทีม C 28 ธ.ค. 2026 · เจ้าของสั่ง) ชิ้นของ HUD ที่มีเฉพาะจอสัมผัส
// - แถวปุ่มบน: กระเป๋า · เมนู · AUTO (ไอคอนเดิมจาก icons.png) ขนาดแตะ 46 px ขึ้นไป
// - เมนูย่อ: ปุ่ม 4 × 2 เดิมของ V34 ลอยใต้ปุ่มเมนู + แถวตัวเลือกของมือถือ (ตัวละคร ตั้งค่า AUTO แผนที่ย่อ เต็มจอ)
// - ปุ่มพับกล่องเควส จำไว้ในเครื่อง
// ไม่ตัดสินผลใดเอง: ทุกปุ่มเรียกคำสั่งเดิมของ HUD
import { HUD_ASSETS, iconBackground } from "../art/hud/assets.ts";
import { DISCORD_ICON } from "../logic/discord-community.ts";
import { PATCH_NOTE_ICON } from "./patch-note-window.ts";
import { ICON } from "../art/hud/paint.ts";
import { badgeText } from "../logic/hud-points.ts";
import type { TouchHud } from "../logic/touch-hud.ts";

const FOLD_KEY = "upclass.touch.fold";

export const TOUCH_TH = {
  bag: "กระเป๋า",
  menu: "เมนู",
  quests: "ย่อหรือขยายกล่องเควส",
  character: "ตัวละคร",
  autoSettings: "ตั้งค่า AUTO",
  miniHide: "ซ่อนแผนที่ย่อ",
  miniShow: "แสดงแผนที่ย่อ",
  hint: "ปิดเมนู",
} as const;

const WAITING_TH = { guild: "กิลด์", friends: "คำขอเป็นเพื่อน", mail: "จดหมาย", market: "ขายออกแล้ว", news: "บันทึกอัปเดต", skills: "แต้มสกิล" } as const;

export interface TouchBarDeps {
  bag(): void;
  character(): void;
  patchNotes(): void;
  discord?(): void;
  battlePass?(): void;
  mailbox?(): void;
  market?(): void;
  auto(settings: boolean): void;
  /** เปิดหรือปิดเมนู 4 × 2 เดิม */
  showMenu(open: boolean): void;
  /** กล่องเควสหรือแผนที่ย่อพับ/กาง */
  folded(state: { quests: boolean; mini: boolean }): void;
}

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, parent: HTMLElement): HTMLElementTagNameMap[K] => {
  const node = document.createElement(tag);
  node.className = cls;
  parent.append(node);
  return node;
};

function keep(node: HTMLElement): void {
  for (const type of ["pointerdown", "mousedown", "touchstart"] as const) node.addEventListener(type, (e) => e.stopPropagation(), { passive: true });
}

function icon(id: number, parent: HTMLElement): HTMLElement {
  const i = el("i", "tch-ico", parent);
  i.style.backgroundImage = `url("${HUD_ASSETS.icons.url}")`;
  i.style.backgroundPosition = iconBackground(id);
  i.setAttribute("aria-hidden", "true");
  return i;
}

export class TouchHudBar {
  readonly row: HTMLDivElement;
  readonly extras: HTMLDivElement;
  readonly questToggle: HTMLButtonElement;
  readonly buffs: HTMLDivElement;
  private readonly shade: HTMLDivElement;
  private readonly bagBtn: HTMLButtonElement;
  private readonly menuBtn: HTMLButtonElement;
  private readonly menuBadge: HTMLElement;
  /** เรื่องที่รออยู่หลังปุ่มเมนู (G15.73) ตัวเลขบนปุ่มเมนู = รวมทุกอย่าง */
  private readonly waiting = { guild: 0, friends: 0, mail: 0, market: 0, news: 0, skills: 0 };
  private readonly mailBtn: HTMLButtonElement;
  private readonly marketBtn: HTMLButtonElement;
  private readonly passBtn: HTMLButtonElement;
  private readonly patchBtn: HTMLButtonElement;
  private readonly miniBtn: HTMLButtonElement;
  private readonly fold = { quests: false, mini: false };
  private open = false;

  constructor(root: HTMLElement, private readonly deps: TouchBarDeps) {
    try {
      const saved = JSON.parse(localStorage.getItem(FOLD_KEY) ?? "{}") as { quests?: boolean; mini?: boolean };
      this.fold.quests = saved.quests === true;
      this.fold.mini = saved.mini === true;
    } catch {
      // อ่านไม่ได้ = กางไว้
    }
    this.shade = el("div", "tch-shade", root);
    this.shade.hidden = true;
    keep(this.shade);
    this.shade.addEventListener("click", () => this.setOpen(false));
    this.row = el("div", "tch-row", root);
    const make = (cls: string, id: number, label: string, act: () => void): HTMLButtonElement => {
      const b = el("button", `tch-btn ${cls}`, this.row);
      b.type = "button";
      b.setAttribute("aria-label", label);
      icon(id, b);
      keep(b);
      b.addEventListener("click", act);
      return b;
    };
    this.bagBtn = make("tch-bag", ICON.bag, TOUCH_TH.bag, () => {
      this.setOpen(false);
      deps.bag();
    });
    this.menuBtn = make("tch-menu", ICON.settings, TOUCH_TH.menu, () => this.setOpen(!this.open));
    this.menuBtn.replaceChildren();
    for (let i = 0; i < 3; i++) el("i", "tch-line", this.menuBtn);
    el("span", "", this.menuBtn).textContent = TOUCH_TH.menu;
    this.menuBadge = el("b", "ahud-badge tch-badge", this.menuBtn);
    this.menuBadge.hidden = true;
    this.menuBtn.setAttribute("aria-expanded", "false");

    this.extras = el("div", "tch-extras", root);
    this.extras.hidden = true;
    keep(this.extras);
    const extra = (label: string, act: () => void): HTMLButtonElement => {
      const b = el("button", "tch-extra", this.extras);
      b.type = "button";
      b.textContent = label;
      b.addEventListener("click", act);
      return b;
    };
    extra(TOUCH_TH.character, () => {
      this.setOpen(false);
      deps.character();
    });
    extra(TOUCH_TH.autoSettings, () => {
      this.setOpen(false);
      deps.auto(true);
    });
    this.miniBtn = extra("", () => this.setFold("mini", !this.fold.mini));
    const patch = this.patchBtn = extra("บันทึกอัปเดต", () => {
      this.setOpen(false);
      deps.patchNotes();
    });
    const patchIcon = document.createElement("img");
    patchIcon.src = PATCH_NOTE_ICON;
    patchIcon.alt = "";
    patchIcon.className = "pn-menu-icon";
    patch.prepend(patchIcon);
    const battlePass = this.passBtn = extra("Battle Pass", () => { this.setOpen(false); deps.battlePass?.(); });
    battlePass.dataset.battlePass="true";
    battlePass.hidden = true;
    battlePass.prepend(icon(ICON.calendar,battlePass));
    const discord = extra("Discord", () => { this.setOpen(false); deps.discord?.(); });
    discord.dataset.discord = "true";
    const discordIcon = document.createElement("img");
    discordIcon.src = DISCORD_ICON;
    discordIcon.alt = "";
    discordIcon.className = "pn-menu-icon";
    discord.prepend(discordIcon);
    this.mailBtn = extra("จดหมาย", () => { this.setOpen(false); deps.mailbox?.(); });
    this.marketBtn = extra("ตลาดโลก", () => { this.setOpen(false); deps.market?.(); });
    this.marketBtn.hidden = true;
    for (const b of [patch, this.mailBtn, this.marketBtn]) {
      b.classList.add("tch-noted");
      const count = el("b", "tch-mail-count", b);
      count.setAttribute("aria-hidden", "true");
      count.hidden = true;
    }
    this.mailBtn.classList.add("tch-mail");
    this.mailBtn.hidden = true;
    const mailIcon = icon(ICON.mail, this.mailBtn);
    this.mailBtn.prepend(mailIcon);

    this.questToggle = el("button", "tch-quest", root);
    this.questToggle.type = "button";
    this.questToggle.setAttribute("aria-label", TOUCH_TH.quests);
    icon(ICON.scroll, this.questToggle);
    keep(this.questToggle);
    this.questToggle.addEventListener("click", () => this.setFold("quests", !this.fold.quests));
    this.buffs = el("div", "tch-buffs", root);
    this.applyFold();
  }

  place(T: TouchHud, extras: { x: number; y: number; w: number }): void {
    const put = (n: HTMLElement, x: number, y: number) => {
      n.style.left = `${Math.round(x)}px`;
      n.style.top = `${Math.round(y)}px`;
    };
    this.row.style.setProperty("--tch", `${Math.round(T.buttons.h)}px`);
    put(this.row, T.buttons.x, T.buttons.y);
    put(this.questToggle, T.toggle.x, T.toggle.y);
    this.questToggle.style.width = this.questToggle.style.height = `${Math.round(T.toggle.h)}px`;
    put(this.buffs, T.buffs.x, T.buffs.y);
    // (G15.56) บัฟเรียงลงชิดขวา (จอตั้ง) หรือเรียงขวาแถวล่าง (จอนอน)
    this.buffs.classList.toggle("down", T.buffDown);
    this.buffs.style.display = T.buffs.w > 0 ? "" : "none";
    this.buffs.style.setProperty("--tb", `${T.buffSize}px`);
    Object.assign(this.extras.style, { left: `${Math.round(extras.x)}px`, top: `${Math.round(extras.y)}px`, width: `${Math.round(extras.w)}px`, maxHeight: `calc(100dvh - ${Math.round(extras.y + 8)}px)` });
  }

  setBag(tone: "ok" | "near" | "over"): void {
    this.bagBtn.dataset.load = tone;
  }

  /** แต้มสกิลที่ยังไม่ใช้ (แต้มสเตตัสอยู่บนรูปตัวละคร ซึ่งมือถือเห็นอยู่แล้ว) */
  setPoints(count: number): void { this.wait("skills", count); }
  setFriendRequests(count: number): void { this.wait("friends", count); }
  setGuildRequests(count: number): void { this.wait("guild", count); }
  setMailPending(count: number): void {
    this.mailBtn.hidden = !this.deps.mailbox;
    this.wait("mail", count, this.mailBtn, "จดหมาย");
  }
  /** (G15.85) Shown only while the server has a season to show. */
  setBattlePassAvailable(available: boolean): void { this.passBtn.hidden = !available; }
  setMarketAvailable(available: boolean): void { this.marketBtn.hidden = !available; }
  setMarketSold(count: number): void { this.wait("market", count, this.marketBtn, "ตลาดโลก"); }
  setNews(count: number): void { this.wait("news", count, this.patchBtn, "บันทึกอัปเดต"); }

  private wait(kind: keyof typeof WAITING_TH, count: number, button?: HTMLButtonElement, name = ""): void {
    this.waiting[kind] = Math.max(0, Math.floor(count)) || 0;
    if (button) {
      const pill = button.querySelector<HTMLElement>(".tch-mail-count")!, text = badgeText(count);
      pill.textContent = text;
      pill.hidden = !text;
      button.setAttribute("aria-label", text ? `${name} ${text} รายการ` : name);
    }
    const kinds = Object.keys(WAITING_TH) as (keyof typeof WAITING_TH)[];
    const total = badgeText(kinds.reduce((sum, k) => sum + this.waiting[k], 0));
    this.menuBadge.textContent = total;
    this.menuBadge.hidden = total === "";
    this.menuBtn.title = [TOUCH_TH.menu, ...kinds.filter((k) => this.waiting[k]).map((k) => `${WAITING_TH[k]} ${badgeText(this.waiting[k])}`)].join(" · ");
  }

  get menuOpen(): boolean {
    return this.open;
  }

  setOpen(open: boolean): void {
    if (this.open === open) return;
    this.open = open;
    this.shade.hidden = this.extras.hidden = !open;
    this.menuBtn.setAttribute("aria-expanded", String(open));
    this.deps.showMenu(open);
  }

  get questsFolded(): boolean {
    return this.fold.quests;
  }

  get miniFolded(): boolean {
    return this.fold.mini;
  }

  destroy(): void {
    for (const n of [this.shade, this.row, this.extras, this.questToggle, this.buffs]) n.remove();
  }


  private setFold(key: "quests" | "mini", value: boolean): void {
    this.fold[key] = value;
    try {
      localStorage.setItem(FOLD_KEY, JSON.stringify(this.fold));
    } catch {
      // เก็บไม่ได้ ใช้เฉพาะรอบนี้
    }
    this.applyFold();
  }

  private applyFold(): void {
    this.miniBtn.textContent = this.fold.mini ? TOUCH_TH.miniShow : TOUCH_TH.miniHide;
    this.questToggle.setAttribute("aria-expanded", String(!this.fold.quests));
    this.deps.folded({ ...this.fold });
  }
}

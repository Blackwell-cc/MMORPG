// (G15.51 แชมป์ ทีม C 28 ธ.ค. 2026 · เจ้าของสั่ง) ชิ้นของ HUD ที่มีเฉพาะจอสัมผัส
// - แถวปุ่มบน: กระเป๋า · เมนู · AUTO (ไอคอนเดิมจาก icons.png) ขนาดแตะ 46 px ขึ้นไป
// - เมนูย่อ: ปุ่ม 4 × 2 เดิมของ V34 ลอยใต้ปุ่มเมนู + แถวตัวเลือกของมือถือ (ตัวละคร ตั้งค่า AUTO แผนที่ย่อ เต็มจอ)
// - ปุ่มพับกล่องเควส จำไว้ในเครื่อง
// ไม่ตัดสินผลใดเอง: ทุกปุ่มเรียกคำสั่งเดิมของ HUD
import { HUD_ASSETS, iconBackground } from "../art/hud/assets.ts";
import { ICON } from "../art/hud/paint.ts";
import type { Box } from "../art/hud/v34-layout.ts";
import type { TouchHud } from "../logic/touch-hud.ts";

const FOLD_KEY = "upclass.touch.fold";

export const TOUCH_TH = {
  bag: "กระเป๋า",
  menu: "เมนู",
  auto: "AUTO",
  autoStop: "หยุด",
  quests: "ย่อหรือขยายกล่องเควส",
  character: "ตัวละคร",
  autoSettings: "ตั้งค่า AUTO",
  miniHide: "ซ่อนแผนที่ย่อ",
  miniShow: "แสดงแผนที่ย่อ",
  full: "เต็มจอ",
  fullOff: "ออกจากเต็มจอ",
  hint: "ปิดเมนู",
} as const;

export interface TouchBarDeps {
  bag(): void;
  character(): void;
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
  private readonly autoBtn: HTMLButtonElement;
  private readonly autoWord: HTMLElement;
  private readonly menuBadge: HTMLElement;
  private readonly miniBtn: HTMLButtonElement;
  private readonly fullBtn: HTMLButtonElement;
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
    this.autoBtn = make("tch-auto", ICON.auto, TOUCH_TH.auto, () => deps.auto(false));
    this.autoBtn.dataset.hunt = "toggle";
    this.autoWord = el("span", "", this.autoBtn);
    this.setAuto(false);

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
    this.fullBtn = extra(TOUCH_TH.full, () => void this.toggleFull());
    this.fullBtn.hidden = document.fullscreenEnabled !== true;
    document.addEventListener("fullscreenchange", this.onFull);

    this.questToggle = el("button", "tch-quest", root);
    this.questToggle.type = "button";
    this.questToggle.setAttribute("aria-label", TOUCH_TH.quests);
    icon(ICON.scroll, this.questToggle);
    keep(this.questToggle);
    this.questToggle.addEventListener("click", () => this.setFold("quests", !this.fold.quests));
    this.buffs = el("div", "tch-buffs", root);
    this.applyFold();
  }

  place(T: TouchHud, menu: Box): void {
    const put = (n: HTMLElement, x: number, y: number) => {
      n.style.left = `${Math.round(x)}px`;
      n.style.top = `${Math.round(y)}px`;
    };
    this.row.style.setProperty("--tch", `${Math.round(T.buttons.h)}px`);
    put(this.row, T.buttons.x, T.buttons.y);
    put(this.questToggle, T.quests.x, T.quests.y);
    put(this.buffs, T.buffs.x, T.buffs.y);
    Object.assign(this.extras.style, { left: `${Math.round(menu.x)}px`, top: `${Math.round(menu.y + menu.h + 6)}px`, width: `${Math.round(menu.w)}px` });
  }

  setBag(tone: "ok" | "near" | "over"): void {
    this.bagBtn.dataset.load = tone;
  }

  setAuto(running: boolean): void {
    this.autoBtn.setAttribute("aria-pressed", String(running));
    this.autoBtn.setAttribute("aria-label", running ? "หยุด AUTO" : "เริ่ม AUTO");
    this.autoWord.textContent = running ? TOUCH_TH.autoStop : TOUCH_TH.auto;
  }

  setPoints(text: string): void {
    this.menuBadge.textContent = text;
    this.menuBadge.hidden = text === "";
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
    document.removeEventListener("fullscreenchange", this.onFull);
    for (const n of [this.shade, this.row, this.extras, this.questToggle, this.buffs]) n.remove();
  }

  private readonly onFull = (): void => {
    this.fullBtn.textContent = document.fullscreenElement ? TOUCH_TH.fullOff : TOUCH_TH.full;
  };

  private async toggleFull(): Promise<void> {
    this.setOpen(false);
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen({ navigationUI: "hide" });
    } catch {
      // เบราว์เซอร์ไม่ให้เต็มจอ: เล่นต่อได้ตามเดิม
    }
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

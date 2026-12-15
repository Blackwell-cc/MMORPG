// หน้าต่างของ HUD: ตั้งค่า · เจ้าของไฟล์: ลูกทีม ค (r8 13 ธ.ค.)
// รอบ 11: กระเป๋าและร้านย้ายไปเป็นหน้าต่างแบบ D2 (ui/shop-d2.ts) ตามภาพที่เจ้าของเลือก
// ไม่มีภาพใหม่: ใช้กรอบกระดานภารกิจ (quest-board.png) แถว (quest-row.png) ปุ่ม (next*.png) และปุ่มปิด (close.png) ของชุด v71
// กับไอคอนจาก icons.png ของ HUD V34 · หน้าตาเดียวกับกระดานภารกิจที่เจ้าของอนุมัติ (คลาส tboard-*)
import { HUD_ASSETS, iconBackground } from "../art/hud/assets.ts";
import { HUD_PERCENT } from "../art/hud/hud-math.ts";
import { ICON } from "../art/hud/paint.ts";
import { borderImage, QUEST_UI, questArt } from "../art/ui/v71-art.ts";
import { SOUND_GROUPS, soundSettings, type SoundGroup, type SoundSettings, type SoundStore } from "../logic/sound-settings.ts";
import { TH } from "../logic/text-th.ts";
import { closeButton, el, ensurePanelStyle, keepFromGame } from "./town-panels.ts";

const STYLE_ID = "upclass-hud-windows-style";
/** ภาพพื้นแถบเสียงรวม (ทุ่งใบอ่อน B คัดลอกตรง sha256 ดู public/art/sound-ui/SOURCE.txt) โหลดเมื่อเปิดหน้าตั้งค่าครั้งแรก */
const SOUND_UI_ART = `${import.meta.env.BASE_URL}art/sound-ui/ground-B.png`;

/** ไอคอนจาก icons.png ของ HUD (แบบพื้นหลัง CSS เหมือนการ์ดเควสของ Codex) */
function iconNode(index: number, className: string, parent?: HTMLElement): HTMLElement {
  const i = el("i", `hwin-ico ${className}`, parent);
  i.style.backgroundPosition = iconBackground(index);
  i.setAttribute("aria-hidden", "true");
  return i;
}

/** ปุ่มกรอบ next.png 3 สถานะ (ปกติ ชี้ กด) อักษรวางด้วยโค้ด */
function skinButton(parent: HTMLElement, text: string, onClick: () => void): HTMLButtonElement {
  const b = el("button", "hwin-btn v71-skin", parent);
  b.type = "button";
  b.textContent = text;
  b.style.setProperty("--skin", borderImage(questArt(QUEST_UI.next), QUEST_UI.next.nineSlice));
  b.style.setProperty("--skin-hover", borderImage(questArt(QUEST_UI.nextHover), QUEST_UI.nextHover.nineSlice));
  b.style.setProperty("--skin-pressed", borderImage(questArt(QUEST_UI.nextPressed), QUEST_UI.nextPressed.nineSlice));
  b.addEventListener("click", onClick);
  return b;
}

/** กรอบหน้าต่างแบบกระดานภารกิจ: หัว (ไอคอน ชื่อ ปุ่มปิด) เนื้อหา และแถบล่างสองฝั่ง */
abstract class HudWindow {
  protected readonly root: HTMLDivElement;
  protected readonly frame: HTMLElement;
  protected readonly titleEl: HTMLSpanElement;
  protected readonly body: HTMLDivElement;
  protected readonly noteLeft: HTMLSpanElement;
  protected readonly noteRight: HTMLSpanElement;
  /** เรียกครั้งเดียวเมื่อหน้าต่างปิด (Esc ปุ่มปิด คลิกพื้นหลัง หรือสั่งปิด) ให้เจ้าของล้างสถานะของตัวเอง */
  protected onClosed: (() => void) | undefined;
  private readonly onKey = (e: KeyboardEvent) => {
    if (e.key === "Escape" && this.isOpen) this.close();
  };

  constructor(host: HTMLElement, kind: string, icon: number, title: string) {
    ensurePanelStyle();
    ensureStyle();
    this.root = el("div", `tboard hwin hwin-${kind}`, host);
    this.root.hidden = true;
    keepFromGame(this.root);
    this.root.addEventListener("click", (e) => {
      if (e.target === this.root) this.close();
    });
    this.frame = el("section", "tboard-frame hwin-frame v71-skin", this.root);
    this.frame.setAttribute("role", "dialog");
    this.frame.style.setProperty("--skin", borderImage(questArt(QUEST_UI.board), QUEST_UI.board.nineSlice));
    const head = el("div", "tboard-head", this.frame);
    iconNode(icon, "hwin-head-ico", head);
    this.titleEl = el("span", "tboard-title", head);
    this.titleEl.textContent = title;
    this.frame.setAttribute("aria-label", title);
    closeButton(head, TH.town.close, () => this.close());
    this.body = el("div", "tboard-body hwin-body", this.frame);
    const foot = el("div", "tboard-note", this.frame);
    this.noteLeft = el("span", "", foot);
    this.noteRight = el("span", "", foot);
    this.noteRight.textContent = TH.r8.escClose;
  }

  get isOpen(): boolean {
    return !this.root.hidden;
  }

  protected show(): void {
    if (this.isOpen) return;
    this.root.hidden = false;
    document.addEventListener("keydown", this.onKey);
  }

  close(): void {
    if (!this.isOpen) return;
    this.root.hidden = true;
    document.removeEventListener("keydown", this.onKey);
    const done = this.onClosed;
    this.onClosed = undefined;
    done?.();
  }

  destroy(): void {
    document.removeEventListener("keydown", this.onKey);
    this.root.remove();
  }
}

/** ข้อความของหน้าตั้งค่าเสียงแบบ B (ตามภาพ previews/sound-settings/B.jpg ที่เจ้าของเลือก) */
const SND = {
  sound: "เสียงเกม",
  on: "เปิด",
  off: "ปิด",
  master: "เสียงรวม",
  byType: "ปรับแยกตามประเภท",
  test: "ลองฟัง",
  testOff: "เปิดเสียงเกมก่อนจึงลองฟังได้",
  testMuted: "ปิดเสียงทั้งหน้าจากที่อยู่หน้าเว็บ (?mute=1 สำหรับทดสอบ)",
  groups: { combat: "ต่อสู้และสกิล", steps: "ฝีเท้า", pickup: "เก็บของและเลเวลอัป" } as Record<SoundGroup, string>,
  savedHere: "บันทึกอัตโนมัติในเครื่องนี้",
  reset: "คืนค่าเริ่มต้น",
} as const;

/** ไอคอนเส้นของแผงตัวอย่าง (render.cjs ของ Codex) วาดด้วย SVG ในโค้ด ไม่ใช่ไฟล์ภาพใหม่ */
const GLYPH = {
  sound: '<path d="M4 12h6l9-7v22l-9-7H4z" fill="currentColor"/><path d="M23 11q4 5 0 10M26 7q8 9 0 18"/>',
  off: '<path d="M3 12h6l9-7v22l-9-7H3z" fill="currentColor"/><path d="m23 13 6 6m0-6-6 6"/>',
  hud: '<rect x="2" y="5" width="28" height="19" rx="3"/><path d="M11 28h10M16 24v4M6 10h8M6 14h4M22 19h4"/>',
  play: '<path fill="currentColor" d="M9 5v22l17-11z"/>',
  reset: '<path d="M5 14a11 11 0 1 1 2 10M4 6v9h9"/>',
  save: '<path d="M4 12v15h24V12L20 4H4v8M9 4v9h12V5M10 27v-9h12v9"/>',
} as const;

function glyph(id: keyof typeof GLYPH, parent: HTMLElement): void {
  parent.insertAdjacentHTML(
    "beforeend",
    `<svg class="snd-svg" viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${GLYPH[id]}</svg>`,
  );
}

interface Slider {
  input: HTMLInputElement;
  out: HTMLOutputElement;
  row: HTMLElement;
}

/**
 * ตั้งค่าแบบ B (G15.5 เจ้าของเลือก 15 ธ.ค.): สวิตช์เสียงเกม + เสียงรวม · ปรับแยก ต่อสู้และสกิล / ฝีเท้า / เก็บของและเลเวลอัป
 * · ลองฟัง · ขนาด HUD 75–110% (ค่าเดิม) · ทุกค่าเก็บในเครื่องนี้ ไม่ส่งอะไรไปเซิร์ฟเวอร์
 * อินพุต: เปิดแล้วโฟกัสสวิตช์ · Tab วนในแผง · ลูกศรปรับแถบ · Esc/ปุ่มปิดคืนโฟกัสเดิม · คีย์และคลิกในแผงไม่ไปสั่งเกม
 */
export class SettingsWindow extends HudWindow {
  private readonly toggle: HTMLButtonElement;
  private readonly testBtn: HTMLButtonElement;
  private readonly sound: Record<"master" | SoundGroup, Slider>;
  private readonly hud: Slider;
  private readonly titleIcon: HTMLElement;
  private readonly hero: HTMLElement;
  /** ภาพพื้นแถบเสียงรวมที่ถอดรหัสแล้ว (เก็บไว้ไม่ให้ถูกทิ้ง) · undefined = ยังไม่เริ่มโหลด */
  private heroArt: HTMLImageElement | undefined;
  private shownOn: boolean | undefined;
  private returnFocus: Element | null = null;
  private readonly offStore: () => void;

  constructor(
    host: HTMLElement,
    private readonly get: () => number,
    private readonly set: (percent: number) => void,
    private readonly store: SoundStore = soundSettings,
  ) {
    super(host, "settings", ICON.settings, TH.r8.settingsTitle);
    this.frame.tabIndex = -1;
    // คีย์ที่กดในแผง (ลูกศร Tab Space ตัวอักษร) ไม่ไปถึงเกมที่ฟังที่ window · Esc ปล่อยให้ปิดหน้าต่าง
    this.root.addEventListener("keydown", (e) => {
      if (e.key === "Tab") this.trapTab(e);
      if (e.key !== "Escape") e.stopPropagation();
    });
    for (const type of ["click", "dblclick", "wheel", "contextmenu"] as const) {
      this.frame.addEventListener(type, (e) => e.stopPropagation(), { passive: true });
    }

    const list = el("div", "snd-list", this.body);
    const hero = el("div", "snd-hero", list);
    this.hero = hero;
    const title = el("div", "snd-title", hero);
    this.titleIcon = el("span", "snd-title-ico", title);
    el("b", "", title).textContent = SND.sound;
    this.toggle = el("button", "snd-switch", title);
    this.toggle.type = "button";
    this.toggle.setAttribute("role", "switch");
    this.toggle.setAttribute("aria-label", SND.sound);
    this.toggle.addEventListener("click", () => this.store.set({ on: !this.store.get().on }));

    const master = this.slider(hero, SND.master, 0, 100, 1, (v) => this.store.set({ master: v }));
    const sub = el("div", "snd-sub", list);
    el("span", "", sub).textContent = SND.byType;
    this.testBtn = skinButton(sub, SND.test, () => this.store.preview());
    this.testBtn.classList.add("snd-test");
    this.testBtn.textContent = "";
    glyph("play", this.testBtn);
    this.testBtn.append(SND.test);

    const icons: Record<SoundGroup, number> = { combat: ICON.crossedSwords, steps: ICON.boot, pickup: ICON.chest };
    const groups = {} as Record<SoundGroup, Slider>;
    for (const g of SOUND_GROUPS) {
      groups[g] = this.slider(list, SND.groups[g], 0, 100, 1, (v) => this.store.set({ [g]: v }), (label) => iconNode(icons[g], "snd-ico", label));
      groups[g].row.classList.add("snd-group");
    }
    this.sound = { master, ...groups };
    el("div", "snd-line", list);
    this.hud = this.slider(list, TH.r8.hudSize, HUD_PERCENT.min, HUD_PERCENT.max, 5, (v) => this.applyHud(v), (label) => glyph("hud", label));
    this.hud.input.dataset.setting = "hud";
    this.hud.row.classList.add("snd-hud");

    this.noteLeft.classList.add("snd-note");
    glyph("save", this.noteLeft);
    this.noteLeft.append(SND.savedHere);
    this.noteRight.textContent = "";
    const reset = el("button", "snd-reset", this.noteRight);
    reset.type = "button";
    glyph("reset", reset);
    reset.append(SND.reset);
    reset.addEventListener("click", () => {
      this.store.reset();
      this.applyHud(HUD_PERCENT.default);
    });

    this.offStore = this.store.subscribe(() => this.sync());
  }

  private slider(
    parent: HTMLElement,
    text: string,
    min: number,
    max: number,
    step: number,
    onInput: (v: number) => void,
    decorate?: (label: HTMLElement) => void,
  ): Slider {
    const row = el("label", "snd-bar", parent);
    const label = el("span", "snd-label", row);
    decorate?.(label);
    label.append(text);
    const input = el("input", "snd-range", row);
    Object.assign(input, { type: "range", min: String(min), max: String(max), step: String(step) });
    input.setAttribute("aria-label", text);
    const out = el("output", "snd-out", row);
    input.addEventListener("input", () => onInput(Number(input.value)));
    return { input, out, row };
  }

  /** returnTo = ปุ่มที่เปิด (เฟืองของ HUD) ปิดแล้วโฟกัสกลับไปที่นั่น · ไม่ให้มา = ที่ที่โฟกัสอยู่ก่อนเปิด */
  open(returnTo?: HTMLElement | null): void {
    if (this.isOpen) return;
    this.returnFocus = returnTo ?? document.activeElement;
    this.sync();
    this.show();
    this.toggle.focus({ preventScroll: true });
    this.loadHeroArt();
  }

  /**
   * แผงขึ้นทันทีด้วยพื้นเขียวเข้ม แล้วค่อยจางภาพทุ่งเข้าเมื่อโหลดและถอดรหัสเสร็จ (เปิดครั้งแรก)
   * ภาพใหญ่ที่ยังถอดรหัสไม่เสร็จจะทำให้เบราว์เซอร์รอวาดทั้งเฟรม แผงจึงดูเหมือนค้าง
   */
  private loadHeroArt(): void {
    if (this.heroArt) return;
    const img = new Image();
    img.decoding = "async";
    img.src = SOUND_UI_ART;
    this.heroArt = img;
    img
      .decode()
      .then(() => {
        this.hero.style.setProperty("--art", `url("${SOUND_UI_ART}")`);
        this.hero.classList.add("snd-art-on");
      })
      .catch(() => {
        // โหลดไม่ได้ ใช้พื้นเขียวต่อ ลองใหม่เมื่อเปิดครั้งหน้า
        this.heroArt = undefined;
      });
  }

  /** ปิดแล้วคืนโฟกัสที่เดิม (ปุ่มเฟืองของ HUD วาดบนผืนผ้าใบ จึงคืนให้หน้าเกม ให้คีย์ลัดใช้ได้ทันที) */
  override close(): void {
    if (!this.isOpen) return;
    super.close();
    const to = this.returnFocus;
    this.returnFocus = null;
    if (to instanceof HTMLElement && to.isConnected && to !== document.body && !this.root.contains(to)) to.focus({ preventScroll: true });
    else if (document.activeElement instanceof HTMLElement && this.root.contains(document.activeElement)) document.activeElement.blur();
  }

  private trapTab(e: KeyboardEvent): void {
    const items = [...this.frame.querySelectorAll<HTMLElement>("button,input")].filter((n) => !(n as HTMLButtonElement).disabled && n.offsetParent !== null);
    if (items.length === 0) return;
    const first = items[0]!;
    const last = items[items.length - 1]!;
    const at = document.activeElement;
    if (e.shiftKey && (at === first || !this.frame.contains(at))) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && (at === last || !this.frame.contains(at))) {
      e.preventDefault();
      first.focus();
    }
  }

  private applyHud(p: number): void {
    this.set(p);
    this.sync();
  }

  private sync(): void {
    const v = this.store.get();
    const show = (s: Slider, value: number, min = 0, max = 100): void => {
      s.input.value = String(value);
      s.input.style.setProperty("--p", `${((value - min) / (max - min)) * 100}%`);
      s.out.textContent = `${value}%`;
    };
    show(this.sound.master, v.master);
    for (const g of SOUND_GROUPS) show(this.sound[g], v[g]);
    show(this.hud, this.get(), HUD_PERCENT.min, HUD_PERCENT.max);
    this.toggle.setAttribute("aria-checked", String(v.on));
    this.toggle.textContent = v.on ? SND.on : SND.off;
    this.toggle.classList.toggle("off", !v.on);
    if (this.shownOn !== v.on) {
      this.shownOn = v.on;
      this.titleIcon.textContent = "";
      glyph(v.on ? "sound" : "off", this.titleIcon);
    }
    this.body.classList.toggle("snd-muted", !v.on);
    this.testBtn.disabled = !this.store.audible;
    this.testBtn.title = this.store.testMute ? SND.testMuted : v.on ? "" : SND.testOff;
  }

  read(): { open: boolean; value: number; sound: SoundSettings; audible: boolean; testMute: boolean; focus: string } {
    const a = document.activeElement;
    const focus = a instanceof HTMLElement && this.root.contains(a) ? (a.getAttribute("aria-label") ?? a.textContent ?? a.tagName) : "";
    return { open: this.isOpen, value: Number(this.hud.input.value), sound: this.store.get(), audible: this.store.audible, testMute: this.store.testMute, focus };
  }

  override destroy(): void {
    this.offStore();
    super.destroy();
  }
}

function ensureStyle(): void {
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = `
.hwin-ico{display:inline-block;flex:none;background:url("${HUD_ASSETS.icons.url}") 0 0/500% 500% no-repeat}
.hwin-head-ico{width:36px;height:36px}
.hwin-body{text-align:left}
.hwin-list{max-height:100%;padding:0 2px 6px}
.hwin-row{min-height:60px;display:flex;align-items:center;gap:12px;padding:7px 14px;filter:drop-shadow(0 2px 1px #3e2a121f)}
.hwin-btn{cursor:pointer;border:0;background:none;padding:0 12px;min-width:84px;height:40px;display:grid;place-items:center;font:600 15px Prompt,Tahoma,sans-serif;color:#39291f;white-space:nowrap;filter:drop-shadow(0 2px 1px #421e162f)}
.hwin-btn:hover:not(:disabled)::before{border-image:var(--skin-hover)}
.hwin-btn:active:not(:disabled)::before{border-image:var(--skin-pressed)}
.hwin-btn:active:not(:disabled){transform:translateY(1px)}
.hwin-btn:disabled{cursor:default;opacity:.45}
.hwin-btn:focus-visible{outline:3px solid #ffda80;outline-offset:3px;border-radius:8px}
.hwin-setting{cursor:default}
.hwin-setting b{font-weight:600;font-size:17px;color:#173c36;white-space:nowrap}
.hwin-range{flex:1;min-width:80px;accent-color:#2f7d61;cursor:pointer}
.hwin-out{min-width:48px;text-align:right;font-weight:600;color:#205738}
@media (max-width:670px){.hwin-btn{min-width:64px;padding:0 8px;font-size:13px}}
.hwin-settings{justify-items:start;padding-left:clamp(12px,5vw,110px);background:linear-gradient(90deg,#081f1dc9,#081f1d70 45%,#081f1d28 80%)}
.hwin-settings .tboard-frame{width:min(532px,calc(100% - 24px));height:min(572px,calc(100% - 16px));padding:7px 30px 0;outline:none}
.hwin-settings .tboard-body{height:auto;flex:1;min-height:0;margin:16px 0 58px;overflow:auto;text-align:left;color:#312c26}
.snd-list{display:flex;flex-direction:column;padding:2px 2px 6px}
.snd-svg{width:24px;height:24px;flex:none;color:#1a5c52}
.snd-hero{position:relative;isolation:isolate;padding:12px 17px;border:2px solid #62462d;border-radius:10px;box-shadow:inset 0 0 0 1px #dbb867,0 2px 0 #b4894c;background:linear-gradient(90deg,#0b3532,#123e37 45%,#21493b);color:#fff4d6;text-shadow:0 2px 2px #0c211b}
.snd-hero::before{content:"";position:absolute;inset:0;z-index:-1;border-radius:8px;pointer-events:none;background:linear-gradient(90deg,#0b3532f5,#123e37ce 45%,#193f326b),var(--art,none) center 27%/cover;opacity:0;transition:opacity .3s ease-out}
.snd-hero.snd-art-on::before{opacity:1}
@media (prefers-reduced-motion:reduce){.snd-hero::before{transition:none}}
.snd-hero .snd-svg,.snd-hero .snd-out{color:inherit}
.snd-title{display:flex;align-items:center;gap:10px;font-size:21px}
.snd-title b{font-weight:600}
.snd-title-ico{display:flex}
.snd-switch{margin-left:auto;cursor:pointer;display:flex;align-items:center;gap:8px;padding:2px 3px 2px 13px;border:2px solid #143f35;border-radius:20px;background:linear-gradient(#328665,#155845);color:#fff;box-shadow:inset 0 1px 1px #fffa;font:500 15px Prompt,Tahoma,sans-serif}
.snd-switch::after{content:"";display:block;width:23px;height:23px;border-radius:100%;background:linear-gradient(#fffcc4,#eca641);border:1px solid #644023;box-shadow:inset 0 1px 2px #fff,0 1px 1px #171715dd}
.snd-switch.off{background:#65574a;border-color:#3c3027;flex-direction:row-reverse;padding:2px 14px 2px 3px}
.snd-switch.off::after{background:#ffefce}
.snd-switch:focus-visible,.snd-reset:focus-visible{outline:3px solid #ffda80;outline-offset:3px}
.snd-bar{display:flex;align-items:center;gap:16px;height:53px;cursor:default}
.snd-hero .snd-bar{height:44px}
.snd-label{display:flex;align-items:center;gap:8px;width:206px;flex:none;font-weight:600;font-size:16px;white-space:nowrap}
.snd-hero .snd-label{width:100px;font-size:17px}
.snd-ico{width:33px;height:33px}
.snd-label .snd-svg{margin:0 4px}
.snd-range{-webkit-appearance:none;appearance:none;flex:1;min-width:70px;height:26px;margin:0;background:none;cursor:pointer;--p:50%}
.snd-range:focus{outline:none}
.snd-range:focus-visible{outline:3px solid #ffda80;outline-offset:2px;border-radius:12px}
.snd-range::-webkit-slider-runnable-track{height:12px;border:2px solid #3d2e22;border-radius:10px;box-shadow:0 1px 0 #fff;background:linear-gradient(90deg,transparent var(--p),#513a30 var(--p)),linear-gradient(#9be6b1,#38a383 60%,#248662)}
.snd-range::-webkit-slider-thumb{-webkit-appearance:none;width:24px;height:24px;margin-top:-8px;border:2px solid #67411d;border-radius:50%;background:radial-gradient(circle at 40% 27%,#fffbd4,#ffc65d 48%,#b96518 80%);box-shadow:inset 0 0 0 2px #ffe287,0 2px 1px #522c1560}
.snd-range::-moz-range-track{height:8px;border:2px solid #3d2e22;border-radius:10px;background:#513a30}
.snd-range::-moz-range-progress{height:8px;border-radius:8px;background:linear-gradient(#9be6b1,#38a383 60%,#248662)}
.snd-range::-moz-range-thumb{width:20px;height:20px;border:2px solid #67411d;border-radius:50%;background:radial-gradient(circle at 40% 27%,#fffbd4,#ffc65d 48%,#b96518 80%)}
.snd-hero .snd-range::-webkit-slider-runnable-track{box-shadow:0 0 0 1px #ccb277}
.snd-out{width:58px;flex:none;text-align:right;font:600 18px Prompt,Tahoma,sans-serif;color:#16483e}
.snd-sub{display:flex;align-items:center;justify-content:space-between;margin:18px 0 4px;color:#785127;font-weight:600;font-size:16px}
.snd-test.hwin-btn{min-width:0;height:36px;padding:0 16px;display:flex;align-items:center;gap:4px;font-size:15px;color:#472b17}
.snd-test .snd-svg{width:15px;height:15px;color:inherit}
.snd-line{height:1px;background:#bb945f;margin:10px 0;box-shadow:0 1px #fff;flex:none}
.snd-muted .snd-hero .snd-bar,.snd-muted .snd-group{filter:grayscale(1);opacity:.8}
.snd-note,.snd-reset{display:flex;align-items:center;gap:7px}
.snd-note .snd-svg,.snd-reset .snd-svg{width:17px;height:17px;color:inherit}
.snd-reset{cursor:pointer;border:0;background:none;padding:0;color:#ffdb8c;font:500 15px Prompt,Tahoma,sans-serif}
.snd-reset:hover{filter:brightness(1.12)}
.hwin-settings .tboard-note{left:34px;right:34px}
`;
  document.head.append(style);
}

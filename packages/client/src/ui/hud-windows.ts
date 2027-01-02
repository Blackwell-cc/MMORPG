// หน้าต่างของ HUD: ตั้งค่า · เจ้าของไฟล์: ลูกทีม ค (r8 13 ธ.ค.) · (G15.16 แชมป์ 16 ธ.ค.) ตั้งค่าแบบ A 4 หมวด
// รอบ 11: กระเป๋าและร้านย้ายไปเป็นหน้าต่างแบบ D2 (ui/shop-d2.ts) ตามภาพที่เจ้าของเลือก
// ไม่มีภาพใหม่: ใช้กรอบกระดานภารกิจ (quest-board.png) แถว (quest-row.png) ปุ่ม (next*.png) และปุ่มปิด (close.png) ของชุด v71
// กับไอคอนจาก icons.png ของ HUD V34 · หน้าตาเดียวกับกระดานภารกิจที่เจ้าของอนุมัติ (คลาส tboard-*)
import { fetchBetaInfo } from "../logic/invite-code.ts";
import { accountStatus } from "../logic/account.ts";
import { ACCOUNT_CSS, AccountCard } from "./settings-account.ts";
import { TWO_LANGUAGES } from "../logic/language.ts";
import { dodgeWordUrl } from "../art/world/dodge-word.ts";
import { languageSwitch } from "./language-switch.ts";
import type { PlayerStats } from "../view/renderer.ts";
import { defaultEndpoint } from "../net/connection.ts";
import { HUD_ASSETS, iconBackground } from "../art/hud/assets.ts";
import { HUD_PERCENT, hudRail } from "../art/hud/hud-math.ts";
import { ICON } from "../art/hud/paint.ts";
import { borderImage, QUEST_UI, questArt } from "../art/ui/v71-art.ts";
import { WORLD_ART } from "../art/world/assets.ts";
import { displaySettings, type DisplayKey, type DisplaySettings, type DisplayStore } from "../logic/display-settings.ts";
import { MENU_KEYS } from "../logic/menu-shortcuts.ts";
import { BAR_KEYS } from "@upclass/shared/hotbar.ts";
import { settingsSync } from "../logic/player-storage.ts";
import { SOUND_GROUPS, soundSettings, type SoundGroup, type SoundSettings, type SoundStore } from "../logic/sound-settings.ts";
import { TH } from "../logic/text-th.ts";
import { touchMode } from "../logic/touch-mode.ts";
import { FEEDBACK_OPEN_EVENT, FEEDBACK_TEXT } from "../logic/feedback-send.ts";
import { closeButton, el, ensurePanelStyle, keepFromGame } from "./town-panels.ts";

const STYLE_ID = "upclass-hud-windows-style";
/**
 * ภาพพื้นทุ่งใบอ่อน B ของแถบเสียง แผงตัวอย่าง และภาพข้างเมนู (G15.9: ground-B-panel.webp 900 × 225 129 KB ของ Codex
 * แทน ground-B.png 3.5 MB · คัดลอกตรง sha256 ดู public/art/sound-ui/SOURCE.txt) โหลดเมื่อเปิดหน้าตั้งค่าครั้งแรก
 */
const SOUND_UI_ART = `${import.meta.env.BASE_URL}art/sound-ui/ground-B-panel.webp`;

/** ไอคอนจาก icons.png ของ HUD (แบบพื้นหลัง CSS เหมือนการ์ดเควสของ Codex) */
function iconNode(index: number, className: string, parent?: HTMLElement): HTMLElement {
  const i = el("i", `hwin-ico ${className}`, parent);
  i.style.backgroundPosition = iconBackground(index);
  i.setAttribute("aria-hidden", "true");
  return i;
}

/** กรอบหน้าต่างแบบกระดานภารกิจ: หัว (ไอคอน ชื่อ ปุ่มปิด) เนื้อหา และแถบล่างสองฝั่ง */
export abstract class HudWindow {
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

/** ข้อความของหน้าตั้งค่า (เสียงแบบ B ของ G15.5 ย้ายมาเป็นหมวดเสียงของแบบ A) */
const SND = {
  sound: "เสียงเกม",
  on: "เปิด",
  off: "ปิด",
  master: "เสียงรวม",
  byType: "ระดับเสียงแต่ละประเภท",
  test: "ลองฟัง",
  testOff: "เปิดเสียงเกมก่อนจึงลองฟังได้",
  testMuted: "ปิดเสียงทั้งหน้าจากที่อยู่หน้าเว็บ (?mute=1 สำหรับทดสอบ)",
  tip: "กด “ลองฟัง” เพื่อฟังเสียงประเภทที่เพิ่งปรับ",
  groups: { combat: "ต่อสู้และสกิล", steps: "ฝีเท้า", pickup: "เก็บของและเลเวลอัป" } as Record<SoundGroup, string>,
  savedHere: "บันทึกอัตโนมัติในเครื่องนี้",
  /** (G15.70) มีบัญชี: ค่าตามไปทุกเครื่อง */
  savedAccount: "บันทึกไว้ในบัญชีของคุณ",
  reset: "คืนค่าเริ่มต้น",
  resetHint: "คืนค่าทุกหมวด: ขนาด HUD 85% เสียง และสวิตช์การแสดงผล",
  done: "เสร็จสิ้น",
} as const;

/** (G15.16) ข้อความของหมวดในแบบ A (previews/hud-settings-50 render.cjs + tabs.cjs ของ Codex) */
const SET = {
  tabs: { screen: "หน้าจอ", sound: "เสียง", controls: "การควบคุม", gameplay: "การเล่น" } as Record<SettingsTab, string>,
  hudDefault: "85% · ค่าเริ่มต้น",
  sample: "ตัวอย่างแถบสกิล",
  sampleDefault: "ค่าเริ่มต้น",
  sampleNow: "กำลังใช้",
  combatInfo: "ข้อมูลระหว่างต่อสู้",
  fieldTag: "ตัวอย่างการต่อสู้",
  slimeName: "สไลม์ใบอ่อน",
  dodgeAlt: "หลบ",
  move: "เคลื่อนที่และต่อสู้",
  shortcuts: "ทางลัด",
  or: "หรือ",
  qTitle: "จัดสกิลลงแถบลัด",
  qHint: "ลากสกิลที่เรียนแล้วจากหน้าต่างสกิลมาวางช่องด้านล่าง แล้วกดเลขช่องนั้น",
} as const;

/** สวิตช์การแสดงผล: หมวดหน้าจอ 2 ตัว (ภาพ A) หมวดการเล่น 3 ตัว (G15.17) · ทุกตัวเปลี่ยนสิ่งที่วาดจริงใน art/world/world.ts */
const SWITCHES: ReadonlyArray<{ key: DisplayKey; tab: SettingsTab; title: string; info?: string }> = [
  { key: "playerNames", tab: "screen", title: "แสดงชื่อผู้เล่น" },
  { key: "damageNumbers", tab: "screen", title: "แสดงตัวเลขความเสียหาย" },
  { key: "targetName", tab: "gameplay", title: "แสดงชื่อมอนสเตอร์", info: "แสดงธาตุ เลเวล และชื่อมอนสเตอร์ทุกตัว" },
  { key: "targetRing", tab: "gameplay", title: "วงแหวนใต้เป้าหมาย", info: "เน้นมอนสเตอร์ที่กำลังโจมตี" },
  { key: "dodgeText", tab: "gameplay", title: "แจ้งเตือนเมื่อหลบสำเร็จ", info: "แสดงคำว่า “หลบ” เหนือตัวละครเมื่อหลบการโจมตีได้" },
];

/** (G2.27) ปุ่มของแถบลัดทั้งสิบช่อง: ป้าย 1–9 และ 0 */
const BAR_KEYS_TEXT = `${BAR_KEYS[0]}–${BAR_KEYS[8]} ${BAR_KEYS[9]}`;
/**
 * คู่มือปุ่ม (อ่านอย่างเดียว) ตามโค้ดล่าสุด: scenes/FieldScene.ts (WASD E M Shift 1–8 คลิกซ้าย/ขวา) และ F7 ใน art/world/world.ts
 * (เจ้าของสั่ง 25 ธ.ค.) สกิลใช้ด้วยเลข 1–8 ตามช่องที่วางเท่านั้น: เลิกปุ่ม Q (G2.12) และ R T G B Y (G5.92)
 */
const CONTROLS: ReadonlyArray<{ title: string; icon: number; rows: ReadonlyArray<readonly [string, string]> }> = [
  {
    title: SET.move,
    icon: ICON.boot,
    rows: [
      ["เคลื่อนที่", "W A S D"],
      ["เดินไปยังจุดที่เลือก", "คลิกขวา"],
      ["โจมตีปกติ", "คลิกซ้าย"],
      ["พุ่งหลบ", "Shift"],
    ],
  },
  {
    title: SET.shortcuts,
    icon: ICON.huntBook,
    rows: [
      ["ใช้สกิลหรือยาในช่องลัด", BAR_KEYS_TEXT],
      ["เปลี่ยนหน้าแถบสกิล (ปุ่มซ้ายแถบ)", "คลิก\u00a01/2"],
      ["คุยกับ NPC", "E"],
      ["เก็บของ", "เดินทับ"],
      ["เปิดแผนที่", MENU_KEYS.map],
      ["เปิดหรือปิดเสียง", "F7"],
      ["ปิดหน้าต่าง", "Esc"],
    ],
  },
];

/** (G2.21) หน้าการควบคุมบนจอสัมผัส */
const TOUCH_CONTROLS: typeof CONTROLS = [
  {
    title: SET.move,
    icon: ICON.boot,
    rows: [
      ["เดิน", "ลากแป้นซ้าย"],
      ["ตีมอนใกล้สุด", "ปุ่มตี"],
      ["ตีตัวที่เลือก", "แตะมอน"],
      ["พุ่งหลบ", "ปุ่มพุ่ง"],
      ["ตั้งค่า AUTO", "กดค้างปุ่ม AUTO"],
    ],
  },
  {
    title: SET.shortcuts,
    icon: ICON.huntBook,
    rows: [
      ["ดูรายละเอียดสกิลหรือของ", "กดค้าง"],
      ["คุยกับ NPC", "แตะ NPC"],
      ["เก็บของ", "แตะของหรือเดินทับ"],
      ["เมนูผู้เล่น", "กดค้างผู้เล่น"],
      ["ซูมกล้อง", "สองนิ้ว"],
    ],
  },
];

/** ไอคอนเส้นของแผงตัวอย่าง (render.cjs ของ Codex) วาดด้วย SVG ในโค้ด ไม่ใช่ไฟล์ภาพใหม่ */
const GLYPH = {
  sound: '<path d="M4 12h6l9-7v22l-9-7H4z" fill="currentColor"/><path d="M23 11q4 5 0 10M26 7q8 9 0 18"/>',
  off: '<path d="M3 12h6l9-7v22l-9-7H3z" fill="currentColor"/><path d="m23 13 6 6m0-6-6 6"/>',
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

/** ไอคอนหมวดแบบ A (render.cjs glyph ของ Codex: จอ ลำโพง แป้นพิมพ์ โล่ดาว) วาดด้วย SVG ในโค้ด */
const TAB_GLYPH: Record<SettingsTab, string> = {
  screen:
    '<rect x="3" y="5" width="34" height="24" rx="4" fill="#eab35d"/><rect x="6" y="8" width="28" height="18" rx="2" fill="#358c93"/><path d="M9 17l6-6m-3 10 9-9" stroke="#b3f1da"/><path fill="#eab35d" d="M17 29h6l1 4 5 1v2H11v-2l5-1z"/>',
  sound:
    '<path fill="#cd8943" d="M6 16h9l-2 18-5 1z"/><path fill="#ffda70" d="M4 14h8L24 6v25l-12-8H4z"/><path d="M12 14v9"/><path stroke="#fff4b2" d="M16 14l5-3"/><path d="M29 13q6 6 0 12M33 8q11 10 0 21" stroke="#408982" stroke-width="3.4"/>',
  controls:
    '<path fill="#e8af61" d="M6 9h28l4 22H2z"/><path fill="#fff2c8" d="M7 8h26l4 20H3z"/><path d="M9 14h1m4 0h1m4 0h1m4 0h1m4 0h1M9 19h1m4 0h1m4 0h1m4 0h1m4 0h1M13 24h14"/>',
  gameplay: '<path fill="#398b77" d="M20 4l15 5v10q0 10-15 17Q5 29 5 19V9Z"/><path fill="#ffd565" d="M20 8l4 7 8 1-6 6 1 8-7-5-7 5 1-8-6-6 8-1Z"/>',
};

function tabGlyph(tab: SettingsTab, parent: HTMLElement): void {
  parent.insertAdjacentHTML(
    "beforeend",
    `<svg class="set-glyph" viewBox="0 0 40 40" aria-hidden="true" fill="none" stroke="#543520" stroke-width="2.1" stroke-linejoin="round" stroke-linecap="round">${TAB_GLYPH[tab]}</svg>`,
  );
}

export type SettingsTab = "screen" | "sound" | "controls" | "gameplay";
export const SETTINGS_TABS: readonly SettingsTab[] = ["screen", "sound", "controls", "gameplay"];

/** ตัวอย่างแถบลัด: กล่องในพิกัดภาพ 1920 ของกลุ่มช่องลัดกับตัววาดแถบจริงของ HUD (art-hud.ts paintBar) */
export interface BarPreview {
  box: { x: number; y: number; w: number; h: number };
  paint(c: CanvasRenderingContext2D): void;
}

/**
 * ขนาดตัวอย่างแถบลัดในหน้าต่าง: พิกเซลในหน้าต่างต่อพิกเซลภาพ 1920 ที่ HUD 100%
 * เลือกให้ 110% ยังพอดีช่องตัวอย่าง ทั้งสองแถวใช้ตัวคูณเดียวกันจึงเทียบขนาดกันได้ตรง
 */
const PREVIEW_K = 0.56;
/** ขนาดหน้าต่างตามแบบ A ที่จอ 1920 × 1080 · จอเล็กกว่าย่อทั้งหน้าต่าง (ไม่ขึ้นกับขนาด HUD) */
const WINDOW = { w: 1116, h: 736, pad: 24 } as const;

interface Slider {
  input: HTMLInputElement;
  out: HTMLOutputElement;
  row: HTMLElement;
}

interface Sample {
  canvas: HTMLCanvasElement;
  value: HTMLElement;
  percent: number;
}

/**
 * ตั้งค่าแบบ A (G15.16 เจ้าของเลือก 16 ธ.ค.): เมนูซ้าย 4 หมวด หน้าจอ → เสียง → การควบคุม → การเล่น เปิดที่หน้าจอ
 * · หน้าจอ: ขนาด HUD 50–110% ทีละ 5 ตัวอย่างแถบลัดจริงที่ 85% เทียบค่าที่เลือก สวิตช์ชื่อผู้เล่นและเลขดาเมจ
 * · เสียง: ระบบเสียงแบบ B ของ G15.5 (logic/sound-settings.ts) เหมือนเดิมทุกค่า สวิตช์เสียงเกมตรงกับ F7
 * · การควบคุม: คู่มือปุ่มอ่านอย่างเดียว · การเล่น: สวิตช์ชื่อมอนเป้าหมาย วงแหวน และคำหลบ (G15.17) พร้อมภาพตัวอย่างที่เปลี่ยนตาม
 * (G15.70) ทุกค่าอยู่กับบัญชี (logic/player-storage.ts) ไม่มีบัญชี = เก็บในเครื่องนี้ · ตัวอย่างเป็นภาพวาด ไม่มีปุ่ม ไม่รับอินพุตต่อสู้
 * อินพุต: เปิดแล้วโฟกัสหมวดที่เลือก · ลูกศรขึ้นลงเปลี่ยนหมวด · Tab วนในแผง · Esc/ปุ่มปิด/เสร็จสิ้นคืนโฟกัสเดิม · คีย์และคลิกในแผงไม่ไปสั่งเกม
 */
export class SettingsWindow extends HudWindow {
  private readonly tabButtons = new Map<SettingsTab, HTMLButtonElement>();
  private readonly pages = new Map<SettingsTab, HTMLElement>();
  private tab: SettingsTab = "screen";
  private readonly toggle: HTMLButtonElement;
  private readonly testBtn: HTMLButtonElement;
  private readonly sound: Record<"master" | SoundGroup, Slider>;
  private readonly hud: HTMLInputElement;
  private readonly hudOut: HTMLOutputElement;
  private readonly samples: Sample[] = [];
  private readonly switches = new Map<DisplayKey, HTMLButtonElement>();
  private readonly titleIcon: HTMLElement;
  private readonly field: HTMLElement;
  /** ภาพพื้นทุ่ง (ground-B-panel.webp) ที่ถอดรหัสแล้ว · undefined = ยังไม่เริ่มโหลด */
  private heroArt: HTMLImageElement | undefined;
  private shownOn: boolean | undefined;
  private returnFocus: Element | null = null;
  private readonly offStore: () => void;
  private readonly offDisplay: () => void;
  private readonly onResize = () => this.fit();
  private readonly selectAbort = new AbortController();
  private readonly account: AccountCard;

  constructor(
    host: HTMLElement,
    private readonly get: () => number,
    private readonly set: (percent: number) => void,
    private readonly store: SoundStore = soundSettings,
    private readonly preview?: BarPreview,
    private readonly display: DisplayStore = displaySettings,
    /** ตัวละครที่กำลังเล่น (ชื่อ เลเวล รูป) ของการ์ดบัญชี */
    player: () => PlayerStats | undefined = () => undefined,
  ) {
    super(host, "settings", ICON.settings, TH.r8.settingsTitle);
    this.frame.tabIndex = -1;
    // คีย์ที่กดในแผง (ลูกศร Tab Space ตัวอักษร) ไม่ไปถึงเกมที่ฟังที่ window · Esc ปล่อยให้ปิดหน้าต่าง
    this.root.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && this.account.isAsking) {
        // (G15.50) Esc ในหน้ายืนยัน = ปิดหน้ายืนยันอย่างเดียว
        e.stopPropagation();
        this.account.back();
        return;
      }
      if (e.key === "Tab") this.trapTab(e);
      if (e.key !== "Escape" && e.code !== "F7") e.stopPropagation();
    });
    for (const type of ["click", "dblclick", "wheel", "contextmenu"] as const) {
      this.frame.addEventListener(type, (e) => e.stopPropagation(), { passive: true });
    }

    // ---- เมนูซ้าย + ภาพทุ่ง ----
    const aside = el("div", "set-aside", this.body);
    const nav = el("div", "set-nav", aside);
    nav.setAttribute("role", "tablist");
    nav.setAttribute("aria-orientation", "vertical");
    for (const t of SETTINGS_TABS) {
      const b = el("button", "set-tab", nav);
      b.type = "button";
      b.id = `set-tab-${t}`;
      b.dataset.tab = t;
      b.setAttribute("role", "tab");
      b.setAttribute("aria-controls", `set-page-${t}`);
      tabGlyph(t, b);
      el("span", "", b).textContent = SET.tabs[t];
      b.addEventListener("click", () => this.select(t));
      b.addEventListener("keydown", (e) => this.tabKey(e, t));
      this.tabButtons.set(t, b);
    }
    // (G15.50 เจ้าของสั่ง 27 ธ.ค.) ช่องภาพทุ่งเป็นการ์ดบัญชี: ตัวที่เล่นอยู่ เปลี่ยนตัวละคร ออกจากระบบ (ui/settings-account.ts)
    this.account = new AccountCard(el("div", "set-forest set-art", aside), this.frame, player, this.selectAbort.signal);
    void this.account.load(fetchBetaInfo(defaultEndpoint()), accountStatus());
    // (G15.33) คอลัมน์ขวา = หน้าของหมวด + แถวปุ่มในพื้นครีม · แถบเขียวล่างของกรอบสูงแค่ 41 พิกเซล ใส่ปุ่มไม่พอดี
    const main = el("div", "set-main", this.body);
    const pageOf = (t: SettingsTab): HTMLElement => {
      const p = el("section", `set-page set-${t}`, main);
      p.id = `set-page-${t}`;
      p.setAttribute("role", "tabpanel");
      p.setAttribute("aria-labelledby", `set-tab-${t}`);
      const h = el("div", "set-h2", p);
      tabGlyph(t, h);
      el("span", "", h).textContent = SET.tabs[t];
      this.pages.set(t, p);
      return p;
    };

    // ---- หน้าจอ ----
    const screen = pageOf("screen");
    // (G15.79) ภาษา: แถวแรกของหมวดแรก หัวข้อเขียนสองภาษาให้คนที่อ่านอีกภาษาไม่ออกหาเจอ
    const language = el("div", "set-language", screen);
    el("span", "", language).textContent = "ภาษา · Language";
    language.hidden = !TWO_LANGUAGES;
    languageSwitch(language);
    const scale = el("div", "set-scale", screen);
    const head = el("label", "set-scale-head", scale);
    head.htmlFor = "set-hud-range";
    el("span", "", head).textContent = TH.r8.hudSize;
    this.hudOut = el("output", "set-hud-out", head);
    const rail = el("div", "set-rail", scale);
    this.hud = el("input", "set-hud-range", rail);
    this.hud.id = "set-hud-range";
    Object.assign(this.hud, { type: "range", min: String(HUD_PERCENT.min), max: String(HUD_PERCENT.max), step: String(HUD_PERCENT.step) });
    this.hud.dataset.setting = "hud";
    this.hud.setAttribute("aria-label", TH.r8.hudSize);
    this.hud.addEventListener("input", () => this.applyHud(Number(this.hud.value)));
    const marks = el("div", "set-rail-marks", rail);
    marks.setAttribute("aria-hidden", "true");
    const mark = (text: string, at: number, cls: string): void => {
      const m = el("em", cls, marks);
      m.textContent = text;
      m.style.left = `${at * 100}%`;
    };
    mark(`${HUD_PERCENT.min}%`, 0, "set-mark-min");
    mark(SET.hudDefault, hudRail(HUD_PERCENT.default), "set-mark-default");
    mark(`${HUD_PERCENT.max}%`, 1, "set-mark-max");
    el("div", "set-h3", screen).textContent = SET.sample;
    const examples = el("div", "set-examples set-art", screen);
    examples.setAttribute("aria-hidden", "true");
    const sample = (label: string, fixed: number | undefined): void => {
      const row = el("div", "set-sample", examples);
      const text = el("div", "set-sample-text", row);
      el("span", "", text).textContent = label;
      const value = el("strong", "", text);
      const box = el("div", "set-sample-bar", row);
      // แถวกำลังใช้สูงพอสำหรับ 110% เสมอ เลื่อนแถบแล้วหน้าต่างไม่กระโดด
      const tall = Math.ceil((this.preview?.box.h ?? 176) * (HUD_PERCENT.max / 100) * PREVIEW_K);
      if (fixed === undefined) box.style.height = `${tall}px`;
      const canvas = el("canvas", "", box);
      this.samples.push({ canvas, value, percent: fixed ?? -1 });
    };
    sample(SET.sampleDefault, HUD_PERCENT.default);
    sample(SET.sampleNow, undefined);
    const names = el("div", "set-pair", screen);
    for (const s of SWITCHES) if (s.tab === "screen") this.switchRow(names, s);

    // ---- เสียง (G15.5 แบบ B เดิม) ----
    const sound = pageOf("sound");
    const banner = el("div", "set-banner set-art", sound);
    this.titleIcon = el("span", "snd-title-ico", banner);
    el("b", "", banner).textContent = SND.sound;
    el("kbd", "set-kbd", banner).textContent = "F7";
    this.toggle = el("button", "snd-switch", banner);
    this.toggle.type = "button";
    this.toggle.setAttribute("role", "switch");
    this.toggle.setAttribute("aria-label", SND.sound);
    this.toggle.addEventListener("click", () => this.store.set({ on: !this.store.get().on }));
    const master = this.slider(sound, SND.master, (v) => this.store.set({ master: v }), (label) => iconNode(ICON.settings, "snd-ico", label));
    const sub = el("div", "set-h3 set-sub", sound);
    el("span", "", sub).textContent = SND.byType;
    this.testBtn = el("button", "set-btn set-test", sub);
    this.testBtn.type = "button";
    glyph("play", this.testBtn);
    this.testBtn.append(SND.test);
    this.testBtn.addEventListener("click", () => this.store.preview());
    const icons: Record<SoundGroup, number> = { combat: ICON.crossedSwords, steps: ICON.boot, pickup: ICON.chest };
    const groups = {} as Record<SoundGroup, Slider>;
    for (const g of SOUND_GROUPS) {
      groups[g] = this.slider(sound, SND.groups[g], (v) => this.store.set({ [g]: v }), (label) => iconNode(icons[g], "snd-ico", label));
      groups[g].row.classList.add("snd-group");
    }
    this.sound = { master, ...groups };
    el("div", "set-tip", sound).textContent = SND.tip;

    // ---- การควบคุม (อ่านอย่างเดียว) ----
    const controls = pageOf("controls");
    const guide = el("div", "set-guide", controls);
    for (const card of touchMode() ? TOUCH_CONTROLS : CONTROLS) {
      const a = el("article", "set-card", guide);
      const h = el("div", "set-card-head", a);
      iconNode(card.icon, "set-card-ico", h);
      el("span", "", h).textContent = card.title;
      for (const [text, keys] of card.rows) {
        const r = el("div", "set-row set-key-row", a);
        el("span", "", r).textContent = text;
        this.keys(r, keys);
      }
    }
    controls.classList.toggle("touch", touchMode());
    const menuKeys = el("div", "set-menu-keys", controls);
    for (const [label, key] of [["ตัวละคร", MENU_KEYS.character], ["กระเป๋า", MENU_KEYS.bag], ["สกิล", MENU_KEYS.skills],
      ["ภารกิจ", MENU_KEYS.quest], ["ปาร์ตี้", MENU_KEYS.party], ["เพื่อน", "O"]] as const) {
      const item = el("span", "", menuKeys);
      this.keys(item, key);
      el("span", "", item).textContent = label;
    }
    const hint = el("div", "set-keyhint", controls);
    iconNode(ICON.flameSword, "set-keyhint-ico", hint);
    const words = el("div", "set-keyhint-text", hint);
    el("b", "", words).textContent = SET.qTitle;
    el("small", "", words).textContent = SET.qHint;
    this.keys(hint, MENU_KEYS.skills);
    el("span", "set-or", hint).textContent = "→";
    this.keys(hint, BAR_KEYS_TEXT);

    // ---- การเล่น ----
    const play = pageOf("gameplay");
    this.field = el("div", "set-field set-art", play);
    this.field.setAttribute("aria-hidden", "true");
    el("div", "set-field-tag", this.field).textContent = SET.fieldTag;
    const hero = el("div", "set-hero", this.field);
    const dodge = el("img", "set-dodge", hero);
    dodge.dataset.src = dodgeWordUrl();
    dodge.alt = SET.dodgeAlt;
    const warrior = el("img", "set-warrior", hero);
    warrior.dataset.src = HUD_ASSETS.hero.url;
    warrior.alt = "";
    const target = el("div", "set-target", this.field);
    el("span", "set-target-name", target).textContent = SET.slimeName;
    el("i", "set-target-bar", target);
    const slime = el("img", "set-slime", target);
    slime.dataset.src = `${import.meta.env.BASE_URL}art/v62/${WORLD_ART.slime.file}`;
    slime.alt = "";
    el("div", "set-h3", play).textContent = SET.combatInfo;
    for (const s of SWITCHES) if (s.tab === "gameplay") this.switchRow(play, s);

    // ---- แถบล่าง: บันทึกอัตโนมัติ · Esc ปิด ----
    this.noteLeft.classList.add("snd-note");
    glyph("save", this.noteLeft);
    this.noteLeft.append(settingsSync.following ? SND.savedAccount : SND.savedHere);

    // ---- แถวปุ่ม: ส่งความเห็น (ซ้าย) · คืนค่าเริ่มต้น · เสร็จสิ้น (ขวา) ----
    const actions = el("div", "set-actions", main);
    // (G17.32 แชมป์ ทีม G) ส่งความเห็นถึงทีม: ปิดหน้าตั้งค่าแล้วเปิดหน้าต่างความเห็น (ui/feedback-window.ts ฟังเหตุการณ์นี้)
    const feedback = el("button", "set-btn set-feedback", actions);
    feedback.type = "button";
    feedback.title = FEEDBACK_TEXT.openHint;
    iconNode(ICON.mail, "set-feedback-ico", feedback);
    feedback.append(FEEDBACK_TEXT.open);
    feedback.addEventListener("click", () => {
      this.close();
      window.dispatchEvent(new CustomEvent(FEEDBACK_OPEN_EVENT, { detail: host }));
    });
    const reset = el("button", "set-btn set-reset", actions);
    reset.type = "button";
    reset.title = SND.resetHint;
    glyph("reset", reset);
    reset.append(SND.reset);
    reset.addEventListener("click", () => {
      this.store.reset();
      this.display.reset();
      this.applyHud(HUD_PERCENT.default);
    });
    const done = el("button", "set-btn set-done", actions);
    done.type = "button";
    done.textContent = SND.done;
    done.addEventListener("click", () => this.close());

    this.offStore = this.store.subscribe(() => this.sync());
    this.offDisplay = this.display.subscribe(() => this.sync());
    this.select("screen", false);
  }

  /** ป้ายปุ่มแบบ kbd ทีละตัว (เว้นวรรคแยก) */
  private keys(parent: HTMLElement, keys: string): void {
    const box = el("span", "set-keys", parent);
    for (const k of keys.split(" ")) el("kbd", "set-kbd", box).textContent = k;
  }

  private switchRow(parent: HTMLElement, s: (typeof SWITCHES)[number]): void {
    const row = el("div", "set-row set-pref", parent);
    const text = el("div", "set-pref-text", row);
    el("span", "", text).textContent = s.title;
    if (s.info) el("small", "", text).textContent = s.info;
    const b = el("button", "snd-switch", row);
    b.type = "button";
    b.dataset.display = s.key;
    b.setAttribute("role", "switch");
    b.setAttribute("aria-label", s.title);
    b.addEventListener("click", () => this.display.set({ [s.key]: !this.display.on(s.key) }));
    this.switches.set(s.key, b);
  }

  private slider(parent: HTMLElement, text: string, onInput: (v: number) => void, decorate?: (label: HTMLElement) => void): Slider {
    const row = el("label", "snd-bar", parent);
    const label = el("span", "snd-label", row);
    decorate?.(label);
    label.append(text);
    const input = el("input", "snd-range", row);
    Object.assign(input, { type: "range", min: "0", max: "100", step: "1" });
    input.setAttribute("aria-label", text);
    const out = el("output", "snd-out", row);
    input.addEventListener("input", () => onInput(Number(input.value)));
    return { input, out, row };
  }

  /** เปลี่ยนหมวด · focus = ย้ายโฟกัสไปที่ปุ่มหมวด (กดด้วยแป้นพิมพ์) */
  select(tab: SettingsTab, focus = true): void {
    this.tab = tab;
    for (const t of SETTINGS_TABS) {
      const on = t === tab;
      const b = this.tabButtons.get(t)!;
      b.classList.toggle("chosen", on);
      b.setAttribute("aria-selected", String(on));
      b.tabIndex = on ? 0 : -1;
      this.pages.get(t)!.hidden = !on;
    }
    if (tab === "gameplay") this.loadPlayArt();
    if (tab === "screen") this.renderSamples();
    if (focus) this.tabButtons.get(tab)?.focus({ preventScroll: true });
  }

  private tabKey(e: KeyboardEvent, t: SettingsTab): void {
    const i = SETTINGS_TABS.indexOf(t);
    const n = SETTINGS_TABS.length;
    const to = e.key === "ArrowDown" ? (i + 1) % n : e.key === "ArrowUp" ? (i + n - 1) % n : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : -1;
    if (to < 0) return;
    e.preventDefault();
    this.select(SETTINGS_TABS[to]!);
  }

  /** returnTo = ปุ่มที่เปิด (เฟืองของ HUD) ปิดแล้วโฟกัสกลับไปที่นั่น · ไม่ให้มา = ที่ที่โฟกัสอยู่ก่อนเปิด · เปิดที่หมวดหน้าจอทุกครั้ง */
  open(returnTo?: HTMLElement | null): void {
    if (this.isOpen) return;
    this.returnFocus = returnTo ?? document.activeElement;
    this.account.refresh();
    this.sync();
    this.show();
    this.fit();
    globalThis.addEventListener("resize", this.onResize);
    this.select("screen");
    this.loadHeroArt();
  }

  /** ขนาดหน้าต่างตามพื้นที่จอเท่านั้น (ไม่ขึ้นกับขนาด HUD): แบบ 1116 × 690 ย่อลงเมื่อจอเล็กกว่า */
  private fit(): void {
    const w = this.root.clientWidth || globalThis.innerWidth;
    const h = this.root.clientHeight || globalThis.innerHeight;
    const k = Math.min(1, (w - WINDOW.pad) / WINDOW.w, (h - WINDOW.pad) / WINDOW.h);
    this.frame.style.setProperty("--win", String(Math.max(0.3, Math.round(k * 1000) / 1000)));
  }

  /**
   * พื้นทุ่ง (ground-B-panel.webp ของ G15.9) โหลดเมื่อเปิดหน้าตั้งค่าครั้งแรก แผงขึ้นทันทีด้วยพื้นเขียวเข้ม แล้วค่อยจางภาพเข้า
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
        this.root.style.setProperty("--art", `url("${SOUND_UI_ART}")`);
        this.root.classList.add("snd-art-on");
      })
      .catch(() => {
        // โหลดไม่ได้ ใช้พื้นเขียวต่อ ลองใหม่เมื่อเปิดครั้งหน้า
        this.heroArt = undefined;
      });
  }

  /** ภาพตัวอย่างหมวดการเล่น (Warrior สไลม์ และคำหลบ ไฟล์เดิมในเกม + v95) โหลดเมื่อเปิดหมวดนี้ครั้งแรก */
  private loadPlayArt(): void {
    for (const img of this.field.querySelectorAll<HTMLImageElement>("img[data-src]")) {
      img.src = img.dataset.src!;
      delete img.dataset.src;
    }
  }

  /** ตัวอย่างแถบลัด: วาดแถบจริงของ HUD (สถานะช่องตอนนี้) ที่ 85% และค่าที่เลือก ขนาดเทียบกันได้ */
  private renderSamples(): void {
    const p = this.preview;
    if (!p || !this.isOpen) return;
    const dpr = Math.min(3, globalThis.devicePixelRatio || 1);
    for (const s of this.samples) {
      const percent = s.percent > 0 ? s.percent : this.get();
      s.value.textContent = `${percent}%`;
      const k = (percent / 100) * PREVIEW_K;
      const w = Math.round(p.box.w * k);
      const h = Math.round(p.box.h * k);
      const c = s.canvas;
      Object.assign(c.style, { width: `${w}px`, height: `${h}px` });
      c.width = Math.ceil(w * dpr);
      c.height = Math.ceil(h * dpr);
      c.dataset.percent = String(percent);
      const ctx = c.getContext("2d");
      if (!ctx) continue;
      const px = (c.width / p.box.w) as number;
      ctx.setTransform(px, 0, 0, px, -p.box.x * px, -p.box.y * px);
      ctx.lineJoin = "round";
      ctx.imageSmoothingQuality = "high";
      p.paint(ctx);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
    }
  }

  /** ปิดแล้วคืนโฟกัสที่เดิม (ปุ่มเฟืองของ HUD วาดบนผืนผ้าใบ จึงคืนให้หน้าเกม ให้คีย์ลัดใช้ได้ทันที) */
  override close(): void {
    if (!this.isOpen) return;
    this.account.close();
    super.close();
    globalThis.removeEventListener("resize", this.onResize);
    const to = this.returnFocus;
    this.returnFocus = null;
    if (to instanceof HTMLElement && to.isConnected && to !== document.body && !this.root.contains(to)) to.focus({ preventScroll: true });
    else if (document.activeElement instanceof HTMLElement && this.root.contains(document.activeElement)) document.activeElement.blur();
  }

  private trapTab(e: KeyboardEvent): void {
    const inside = (this.account.isAsking ? this.frame.querySelector<HTMLElement>(".set-leave:not([hidden])") : undefined) ?? this.frame;
    const items = [...inside.querySelectorAll<HTMLElement>("button,input")].filter((n) => !(n as HTMLButtonElement).disabled && n.offsetParent !== null && n.tabIndex >= 0);
    if (items.length === 0) return;
    const first = items[0]!;
    const last = items[items.length - 1]!;
    const at = document.activeElement;
    if (e.shiftKey && (at === first || !inside.contains(at))) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && (at === last || !inside.contains(at))) {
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
    const show = (s: Slider, value: number): void => {
      s.input.value = String(value);
      s.input.style.setProperty("--p", `${value}%`);
      s.out.textContent = `${value}%`;
    };
    show(this.sound.master, v.master);
    for (const g of SOUND_GROUPS) show(this.sound[g], v[g]);
    const hud = this.get();
    this.hud.value = String(hud);
    this.hud.style.setProperty("--p", `${hudRail(hud) * 100}%`);
    this.hud.setAttribute("aria-valuetext", `${hud}%`);
    this.hudOut.textContent = `${hud}%`;
    this.toggle.setAttribute("aria-checked", String(v.on));
    this.toggle.textContent = v.on ? SND.on : SND.off;
    this.toggle.classList.toggle("off", !v.on);
    if (this.shownOn !== v.on) {
      this.shownOn = v.on;
      this.titleIcon.textContent = "";
      glyph(v.on ? "sound" : "off", this.titleIcon);
    }
    this.pages.get("sound")?.classList.toggle("snd-muted", !v.on);
    this.testBtn.disabled = !this.store.audible;
    this.testBtn.title = this.store.testMute ? SND.testMuted : v.on ? "" : SND.testOff;
    const d = this.display.get();
    for (const [key, b] of this.switches) {
      b.setAttribute("aria-checked", String(d[key]));
      b.textContent = d[key] ? SND.on : SND.off;
      b.classList.toggle("off", !d[key]);
    }
    // ภาพตัวอย่างหมวดการเล่นเปลี่ยนตามสวิตช์จริง
    this.field.classList.toggle("no-name", !d.targetName);
    this.field.classList.toggle("no-ring", !d.targetRing);
    this.field.classList.toggle("no-dodge", !d.dodgeText);
    this.renderSamples();
  }

  read(): {
    open: boolean;
    value: number;
    sound: SoundSettings;
    audible: boolean;
    testMute: boolean;
    focus: string;
    tab: SettingsTab;
    tabs: string[];
    display: DisplaySettings;
    samples: Array<{ percent: number; w: number; h: number }>;
    frame: { x: number; y: number; w: number; h: number } | null;
  } {
    const a = document.activeElement;
    const focus = a instanceof HTMLElement && this.root.contains(a) ? (a.getAttribute("aria-label") ?? a.textContent ?? a.tagName) : "";
    const r = this.isOpen ? this.frame.getBoundingClientRect() : undefined;
    return {
      open: this.isOpen,
      value: Number(this.hud.value),
      sound: this.store.get(),
      audible: this.store.audible,
      testMute: this.store.testMute,
      focus,
      tab: this.tab,
      tabs: SETTINGS_TABS.map((t) => this.tabButtons.get(t)?.textContent ?? ""),
      display: this.display.get(),
      samples: this.samples.map((s) => ({ percent: Number(s.canvas.dataset.percent ?? 0), w: s.canvas.offsetWidth, h: s.canvas.offsetHeight })),
      frame: r ? { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) } : null,
    };
  }

  override destroy(): void {
    this.selectAbort.abort();
    this.offStore();
    this.offDisplay();
    globalThis.removeEventListener("resize", this.onResize);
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
.snd-svg{width:24px;height:24px;flex:none;color:#1a5c52}
.snd-switch{margin-left:auto;cursor:pointer;display:flex;align-items:center;gap:8px;padding:2px 3px 2px 13px;border:2px solid #143f35;border-radius:20px;background:linear-gradient(#328665,#155845);color:#fff;box-shadow:inset 0 1px 1px #fffa;font:500 15px Prompt,Tahoma,sans-serif}
.snd-switch::after{content:"";display:block;width:23px;height:23px;border-radius:100%;background:linear-gradient(#fffcc4,#eca641);border:1px solid #644023;box-shadow:inset 0 1px 2px #fff,0 1px 1px #171715dd}
.snd-switch.off{background:#65574a;border-color:#3c3027;flex-direction:row-reverse;padding:2px 14px 2px 3px}
.snd-switch.off::after{background:#ffefce}
.snd-bar{display:flex;align-items:center;gap:16px;height:53px;cursor:default}
.snd-label{display:flex;align-items:center;gap:8px;width:206px;flex:none;font-weight:600;font-size:16px;white-space:nowrap}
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
.snd-out{width:58px;flex:none;text-align:right;font:600 18px Prompt,Tahoma,sans-serif;color:#16483e}
.snd-title-ico{display:flex}
.snd-switch:focus-visible{outline:3px solid #ffda80;outline-offset:3px}
.snd-note{display:flex;align-items:center;gap:7px}
.snd-note .snd-svg{width:20px;height:20px;color:#a8e0b5}
.hwin-settings{overflow:hidden;background:radial-gradient(ellipse,#0c201d66 30%,#0a211e88)}
.hwin-settings .tboard-frame{flex:none;width:${WINDOW.w}px;height:${WINDOW.h}px;padding:7px 48px 0;outline:none;transform:scale(var(--win,1));transform-origin:center;color:#2e3026}
.hwin-settings .tboard-head{font-size:28px;gap:12px;color:#fff1c9;text-shadow:0 2px #12291f}
.hwin-settings .hwin-head-ico{width:40px;height:40px}
.hwin-settings .tboard-head .v71-close{right:46px;top:13px}
.hwin-settings .tboard-body{height:auto;flex:1;min-height:0;margin:14px 0 58px;padding:18px 0;display:flex;flex-direction:row;gap:26px;overflow:hidden;text-align:left;color:#2e3026;font:500 18px/1.35 Prompt,Tahoma,sans-serif;white-space:nowrap}
.set-aside{width:258px;flex:none;display:flex;flex-direction:column;border-right:1px solid #caa86e;padding-right:20px}
.set-nav{display:grid;gap:12px}
.set-tab{height:64px;display:flex;align-items:center;gap:12px;padding:0 18px;border:1px solid #bc995b;border-radius:11px;background:linear-gradient(#fff9e7,#f5e3b9);box-shadow:0 2px #b79361;font:600 22px Prompt,Tahoma,sans-serif;color:#54351e;cursor:pointer;text-align:left}
.set-tab:hover:not(.chosen){filter:brightness(1.04)}
.set-tab.chosen{color:#fff3cd;background:linear-gradient(#2a6555,#113d36);box-shadow:inset 0 0 0 2px #edc06a,0 2px #654420;border-color:#573316}
.set-tab.chosen::after{content:"›";margin-left:auto;color:#ffd77a;font-size:30px;line-height:1}
.set-tab.chosen .set-glyph{filter:drop-shadow(0 1px 1px #102720)}
.set-tab:focus-visible,.set-btn:focus-visible,.set-hud-range:focus-visible{outline:3px solid #ffda80;outline-offset:3px}
.set-glyph{width:36px;height:36px;flex:none}
.set-art{background:linear-gradient(100deg,#082d2cee,#15372b88),var(--art,none) center 27%/cover,#123b35}
.set-forest{flex:1;margin-top:18px;border-radius:12px;border:2px solid #b38a4e;box-shadow:inset 0 0 0 2px #fff2ca88;background:linear-gradient(transparent,#54351122),var(--art,none) 18% 27%/auto 100%,#3d5a2f}
.set-main{flex:1;min-width:0;display:flex;flex-direction:column}
.set-page{flex:1;min-height:0;padding:0 7px;overflow-y:auto;overflow-x:hidden}
.set-page[hidden]{display:none}
.set-h2,.set-h3{display:flex;align-items:center;gap:12px;color:#183f39;font-weight:600}
.set-h2{font-size:25px;margin-bottom:12px}
.set-h3{font-size:20px;margin:4px 0 6px}
.set-h2::after,.set-h3::after{content:"";height:1px;background:#c5a367;flex:1}
.set-h2 .set-glyph{width:34px;height:34px}
.set-row{display:flex;align-items:center;justify-content:space-between;gap:12px;height:50px}
.set-row+.set-row{border-top:1px solid #ddc08e}
.set-scale{margin:0 0 8px;padding:0 2px}
.set-scale-head{display:flex;align-items:center;justify-content:space-between;height:46px;font-size:22px;font-weight:600}
.set-hud-out{font-size:24px;background:#163f37;border:2px solid #ad7b38;border-radius:10px;padding:1px 16px;color:#ffedba;font-weight:600}
.set-rail{position:relative;margin:10px 12px 0;height:52px}
.set-hud-range{-webkit-appearance:none;appearance:none;display:block;width:100%;height:31px;margin:0;background:none;cursor:pointer;--p:58.33%;position:relative;z-index:1}
.set-hud-range:focus{outline:none}
.set-hud-range::-webkit-slider-runnable-track{height:15px;border:2px solid #593c22;border-radius:12px;box-shadow:0 1px 1px #fffa;background:linear-gradient(90deg,#31856d,#86d4a2 calc(var(--p) - 1px),transparent var(--p)),linear-gradient(#ceb17b,#ecd1a0)}
.set-hud-range::-webkit-slider-thumb{-webkit-appearance:none;width:31px;height:31px;margin-top:-10px;border:2px solid #73421e;border-radius:50%;background:radial-gradient(circle,#2b6d58 0 3px,transparent 3.5px),conic-gradient(from 45deg,#ffeaba,#efa537,#ffeaba,#efa537,#ffeaba);box-shadow:inset 0 0 0 2px #fff5bd,0 2px 3px #48210266}
.set-hud-range::-moz-range-track{height:11px;border:2px solid #593c22;border-radius:12px;background:linear-gradient(#ceb17b,#ecd1a0)}
.set-hud-range::-moz-range-progress{height:11px;border-radius:10px;background:linear-gradient(90deg,#31856d,#86d4a2)}
.set-hud-range::-moz-range-thumb{width:27px;height:27px;border:2px solid #73421e;border-radius:50%;background:linear-gradient(#ffeaba,#efa537)}
.set-rail-marks{position:absolute;left:15px;right:15px;top:24px;height:28px;pointer-events:none;background:repeating-linear-gradient(to right,#96672b 0 2px,transparent 2px calc(100% / 12)) 0 0/calc(100% + 2px) 6px no-repeat}
.set-rail-marks em{position:absolute;top:9px;transform:translateX(-50%);font-style:normal;font-size:16px;color:#6d4c27}
.set-rail-marks .set-mark-min{color:#116455;font-weight:600}
.set-examples{margin:0 0 6px;padding:4px 16px;border:2px solid #b48846;border-radius:14px;box-shadow:inset 0 0 0 2px #184039;color:#f2ead2}
.set-sample{display:flex;align-items:center;gap:12px;padding:5px 0}
.set-sample+.set-sample{border-top:1px solid #ddc78055}
.set-sample-text{width:104px;flex:none;font-size:15px}
.set-sample-text strong{display:block;color:#ffdf91;font-size:24px;font-weight:600}
.set-sample-bar{flex:1;display:flex;align-items:center}
.set-sample-bar canvas{display:block}
.set-pref{height:50px}
.set-pref-text{display:flex;flex-direction:column}
.set-pref-text small{margin-top:3px;color:#72532f;font:500 15px Prompt,Tahoma,sans-serif}
.set-gameplay .set-pref{height:62px;padding:0 7px}
.set-pair{display:grid;grid-template-columns:1fr 1fr;column-gap:36px}
.set-pair .set-row+.set-row{border-top:0}
.set-banner{height:84px;margin:6px 0 4px;padding:0 25px;display:flex;align-items:center;gap:12px;border:2px solid #b48846;border-radius:14px;box-shadow:inset 0 0 0 2px #184039;color:#ffe9b0;font-size:26px;font-weight:600}
.set-banner .snd-svg{width:34px;height:34px;color:#ffe9b0}
.set-banner b{font-weight:600}
.set-banner .snd-switch{margin-left:auto}
.set-kbd{display:inline-block;font:600 17px Prompt,Tahoma,sans-serif;padding:2px 9px;border-radius:7px;background:linear-gradient(#fff9e8,#eed5a6);box-shadow:0 2px #795633;border:1px solid #997338;min-width:34px;text-align:center;color:#44301c}
.set-keys{display:flex;gap:6px}
.set-sound .snd-bar{height:62px}
.set-sound .snd-bar+.snd-bar{border-top:1px solid #deb97a9e}
.set-sound .snd-label{width:230px;font-size:18px;color:#2e3026}
.set-sound .snd-ico{width:34px;height:34px;margin-right:4px}
.set-sub{margin:8px 0 2px;font-size:19px}
.set-sub::after{order:1}
.set-test{order:2;height:38px;padding:0 15px;font-size:17px}
.set-tip{color:#735330;font-size:16px;margin-top:6px}
.set-muted,.snd-muted .snd-bar{filter:grayscale(1);opacity:.75}
.set-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;cursor:pointer;border:2px solid #724419;border-radius:10px;background:linear-gradient(#fffcef,#f3dca6);color:#573414;box-shadow:inset 0 0 0 2px #fff6d8,0 2px #613716;font:600 18px Prompt,Tahoma,sans-serif;white-space:nowrap}
.set-btn:hover:not(:disabled){filter:brightness(1.05)}
.set-btn:active:not(:disabled){transform:translateY(1px)}
.set-btn:disabled{cursor:default;opacity:.5}
.set-btn .snd-svg{width:17px;height:17px;color:inherit}
.set-guide{display:grid;grid-template-columns:1fr 1fr;gap:18px;margin-top:6px}
.set-card{padding:0 16px 2px;border:1px solid #bc9054;border-radius:13px;box-shadow:inset 0 0 0 3px #fff8e4,0 2px #d3af79;background:#fff5da}
.set-card-head{display:flex;align-items:center;gap:10px;margin:0 -16px 2px;padding:8px 15px;background:linear-gradient(#25584b,#153e38);border-radius:12px 12px 0 0;color:#fff1c6;font-size:20px;font-weight:600}
.set-card-ico{width:34px;height:34px}
.set-key-row{height:39px;font-size:18px}
.set-menu-keys{display:flex;justify-content:space-evenly;align-items:center;margin-top:12px;color:#20493f;font:600 16px Prompt,Tahoma,sans-serif}
.set-menu-keys>span{display:flex;gap:7px;align-items:center}
.set-keyhint{display:flex;align-items:center;gap:12px;padding:11px 18px;border:1px solid #c89852;border-radius:12px;background:#f5e3b9;margin-top:16px;font-size:20px;color:#20493f}
.set-keyhint-ico{width:50px;height:50px;border:2px solid #754e26;border-radius:10px;background-color:#6b2a1c}
.set-keyhint-text{margin-right:auto;display:flex;flex-direction:column}
.set-keyhint-text b{font-weight:600}
.set-keyhint-text small{margin-top:3px;color:#72532f;font:500 16px Prompt,Tahoma,sans-serif}
.set-or{font-size:16px;color:#664727}
.set-field{height:164px;position:relative;margin:4px 0 10px;border-radius:13px;border:2px solid #8c6233;box-shadow:inset 0 0 0 2px #ffe2a794,inset 0 -14px 35px #37270f66;background:linear-gradient(90deg,#18301f6b,transparent 40%,#39220a13),var(--art,none) 48% 48%/cover,#55703c}
.set-field-tag{position:absolute;left:15px;top:13px;padding:4px 13px;border-radius:8px;border:1px solid #e7c473;color:#ffefc6;background:#112f2ce0;font-size:16px}
.set-hero,.set-target{position:absolute;bottom:23px}
.set-hero{left:40%;width:73px}
.set-hero::before,.set-target::before{content:"";position:absolute;bottom:-2px;left:0;width:100%;height:15px;border-radius:50%;background:#34251573}
.set-warrior{width:73px;display:block;position:relative}
.set-dodge{position:absolute;width:83px;top:-34px;left:-5px;z-index:1}
.set-target{left:61%;bottom:24px;width:91px}
.set-target::before{bottom:-7px;height:25px;border:3px solid #fff89f;box-shadow:0 0 0 2px #9a5a13,0 0 12px #ffd918}
.set-slime{display:block;position:relative;width:79px;margin:auto;left:-3px}
.set-target-name,.set-target-bar{position:absolute;left:50%;transform:translateX(-50%)}
.set-target-name{bottom:calc(100% + 23px);width:max-content;font-size:17px;color:#fffae0;-webkit-text-stroke:4px #352827;paint-order:stroke fill}
.set-target-bar{bottom:calc(100% + 13px);width:86px;height:10px;border-radius:6px;border:2px solid #372731;background:linear-gradient(to right,#fb6250 62%,#3b2531 62%)}
.set-field.no-name .set-target-name,.set-field.no-dodge .set-dodge{visibility:hidden}
.set-field.no-ring .set-target::before{border:0;box-shadow:none;bottom:-2px;height:15px}
.hwin-settings .tboard-note{left:48px;right:48px;bottom:8px;height:46px;align-items:center;font-size:17px;color:#e4eedb}
.set-actions{flex:none;display:flex;align-items:center;justify-content:flex-end;gap:14px;margin:10px 7px 0;padding:14px 0 2px;border-top:1px solid #caa86e}
.set-actions .set-btn{height:44px}
.set-feedback{margin-right:auto;padding:0 20px 0 16px}
.set-feedback-ico{width:26px;height:26px}
.set-reset,.set-done{width:178px}
.set-done{background:linear-gradient(#ffe58d,#e89c33);box-shadow:inset 0 0 0 2px #ffefbb,0 2px #784412}
${ACCOUNT_CSS}`;
  document.head.append(style);
}

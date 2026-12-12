// HUD ภาพจริงตามแบบ V34 ของ Codex และมินิแมปแบบ A · เจ้าของไฟล์: ลูกทีม ค
// วาดเป็นชั้น DOM ทับเกม: แผงข้อมูลตัวละครกับช่องลัดวาดด้วย canvas 2D ตามโค้ดต้นฉบับของ Codex
// มินิแมป การ์ดกระเป๋า และข้อความใช้ HTML กับ CSS ที่คัดจากเดโมของ Codex
// แสดงเฉพาะค่าที่ฉากส่งมา (ผลที่เซิร์ฟเวอร์ยืนยัน) ไม่คำนวณผลเกมเอง
// ชั้นนี้ไม่รับคลิก ยกเว้นปุ่มของ HUD เอง (ซูมมินิแมป ช่องลัด)
import type Phaser from "phaser";
import { ITEM } from "@upclass/shared/data/items.ts";
import { getMove } from "@upclass/shared/data/moves.ts";
import { GAME_RULES, TUNING } from "../../config/tuning.ts";
import { TH, type LinkStatus } from "../../logic/text-th.ts";
import type { BagLine, HotbarSlot, HudView, MinimapView, NoticeTone, PerfStats, PlayerStats, QuestLine, Vec2 } from "../../view/renderer.ts";
import { HUD_ASSETS, ensureHudStyle, hudFontsReady, hudImage, iconBackground, mapArt } from "./assets.ts";
import { mapPictureBitmap, hasMapPicture } from "../ui/map-picture.ts";
import { QUEST_UI, questArt } from "../ui/v71-art.ts";
import {
  MINI_PORT,
  MINI_ZOOM,
  bagCardRows,
  coinsInBag,
  cooldownFace,
  cooldownKey,
  expText,
  facingFrom,
  formatCount,
  hpText,
  hudScale,
  miniPoint,
  miniProjection,
  miniSourceRect,
  parseHudPercent,
  ratio,
  stepZoom,
  type CooldownFace,
} from "./hud-math.ts";
import { BRASS, CREAM, DARK, GOLD, ICON, INK, WHITE, makePaint, type Paint } from "./paint.ts";

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

// พิกัดทั้งหมดของแผง canvas เป็นพิกัดภาพ 1920×1080 ของ Codex (hud32.mjs)
const STATUS_ANCHOR: Vec2 = { x: 24, y: 24 };
const STATUS_FRAME: Rect = { x: 14, y: 14, w: 380, h: 200 };
/** กรอบข้อมูลตัวละคร: กว้างและมุมเดิม เตี้ยลงเพราะซ่อน MP, Job EXP และอาชีพ */
const STATUS_SHELL: Rect = { x: 28, y: 27, w: 346, h: 124 };
const WALLET_Y = STATUS_SHELL.y + STATUS_SHELL.h + 8;

const HOTBAR_ANCHOR: Vec2 = { x: 960, y: 1056 };
const HOTBAR_FRAME: Rect = { x: 845, y: 935, w: 230, h: 135 };
const SLOT = { w: 68, h: 69, pitch: 80, pad: 16, top: 970, shellTop: 953, shellH: 102 } as const;

interface SlotDef {
  slot: HotbarSlot;
  icon: number;
  /** สีพื้นช่องจากช่องที่ใช้ไอคอนเดียวกันใน V34 */
  tint: string;
  key: string;
  name: string;
  hint: string;
}

const SLOTS: readonly SlotDef[] = [
  { slot: "basic", icon: ICON.crossedSwords, tint: "#755942", key: TH.hud.basicKey, name: TH.hud.basicName, hint: TH.hud.basicHint },
  {
    slot: "skill1",
    icon: ICON.flameSword,
    tint: "#9c4129",
    key: TH.hud.skillKey,
    name: getMove(GAME_RULES.skillMoveId)?.name ?? TH.hud.skillHint,
    hint: TH.hud.skillHint,
  },
];

const HOTBAR_SHELL_W = SLOT.pad * 2 + (SLOTS.length - 1) * SLOT.pitch + SLOT.w;
const HOTBAR_SHELL_X = HOTBAR_ANCHOR.x - HOTBAR_SHELL_W / 2;
const slotX = (i: number) => HOTBAR_SHELL_X + SLOT.pad + i * SLOT.pitch;

const MAX_NOTICES = 5;

/** แผงที่วาดด้วย canvas ยึดจุดหนึ่งบนจอ ขยายด้วย CSS transform และตั้งความละเอียด canvas ตามสเกลจริง */
class CanvasPanel {
  readonly el = document.createElement("div");
  readonly canvas = document.createElement("canvas");
  private readonly ctx: CanvasRenderingContext2D;
  private px = 0;

  constructor(
    parent: HTMLElement,
    readonly frame: Rect,
    readonly anchor: Vec2,
  ) {
    this.el.className = "ahud-anchor";
    Object.assign(this.canvas.style, {
      left: `${frame.x - anchor.x}px`,
      top: `${frame.y - anchor.y}px`,
      width: `${frame.w}px`,
      height: `${frame.h}px`,
    });
    this.el.append(this.canvas);
    parent.append(this.el);
    const ctx = this.canvas.getContext("2d");
    if (!ctx) throw new Error("canvas 2D ไม่พร้อม");
    this.ctx = ctx;
  }

  /** วางจุดยึดที่ (left, top) บนจอ คืน true เมื่อความละเอียด canvas เปลี่ยน (ต้องวาดใหม่) */
  place(left: number, top: number, scale: number, dpr: number): boolean {
    this.el.style.transform = `translate(${Math.round(left)}px,${Math.round(top)}px) scale(${scale})`;
    const px = scale * dpr;
    if (Math.abs(px - this.px) < 1e-6) return false;
    this.px = px;
    this.canvas.width = Math.ceil(this.frame.w * px);
    this.canvas.height = Math.ceil(this.frame.h * px);
    return true;
  }

  /** ล้างแล้วตั้งพิกัดให้วาดด้วยพิกัดภาพ 1920×1080 ได้ตรง ๆ */
  begin(): CanvasRenderingContext2D {
    const c = this.ctx;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, this.canvas.width, this.canvas.height);
    c.setTransform(this.px, 0, 0, this.px, -this.frame.x * this.px, -this.frame.y * this.px);
    c.lineJoin = "round";
    c.imageSmoothingQuality = "high";
    return c;
  }
}

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, parent?: HTMLElement): HTMLElementTagNameMap[K] => {
  const node = document.createElement(tag);
  node.className = cls;
  parent?.append(node);
  return node;
};

/** กดปุ่มของ HUD แล้วเกมต้องไม่นับเป็นการกดเมาส์ (Phaser อ่าน mousedown ทั้งหน้า ถ้าไม่กันจะฟันตอนกดค้าง) */
const keepClickFromGame = (node: HTMLElement) => node.addEventListener("mousedown", (e) => e.preventDefault());

interface Notice {
  el: HTMLDivElement;
  text: string;
  until: number;
}

export class ArtHud implements HudView {
  private readonly host: HTMLElement;
  private readonly restoreHostPosition: boolean;
  private readonly root: HTMLDivElement;
  private readonly status: CanvasPanel;
  private readonly hotbar: CanvasPanel;
  private readonly tip: HTMLDivElement;
  private readonly rail: HTMLDivElement;
  private readonly mini: HTMLDivElement;
  private readonly miniName: HTMLSpanElement;
  private readonly miniCanvas: HTMLCanvasElement;
  private readonly miniCtx: CanvasRenderingContext2D;
  private readonly zoomInBtn: HTMLButtonElement;
  private readonly zoomOutBtn: HTMLButtonElement;
  private readonly card: HTMLDivElement;
  /** ตัวติดตามภารกิจ (tracker.png v71) อยู่ใต้มินิแมป เหนือกระเป๋า · แตะ = เปิดรายการภารกิจอ่านอย่างเดียว */
  private readonly questCard: HTMLButtonElement;
  private trackerHandler: (() => void) | undefined;
  private questKey = "";
  /** false = ในเมือง ช่องลัดโจมตีซ่อนอยู่ */
  private combat = true;
  private readonly noticeBox: HTMLDivElement;
  private readonly overlay: HTMLDivElement;
  private readonly overlayText: HTMLDivElement;
  private readonly overlayHint: HTMLElement;
  private readonly help: HTMLDivElement;
  private readonly perf: HTMLDivElement;
  private readonly percent: number;
  private readonly images: { icons?: CanvasImageSource; hero?: CanvasImageSource } = {};
  /** ภาพแผนที่ทั้งแมพ ตามรหัสแมพ (โหลดครั้งแรกที่เห็นแมพนั้น) */
  private readonly mapImages = new Map<string, MapImage | "loading">();
  private readonly notices: Notice[] = [];
  private readonly onSceneEnd = () => this.destroy();

  private stats?: PlayerStats;
  private statsKey = "";
  /** เงินจาก setWallet (ค่าหลัก) และจากรายการกระเป๋า (ใช้ระหว่างที่ฉากยังไม่เรียก setWallet) */
  private wallet?: number;
  private walletFromBag?: number;
  private bagKey = "";
  private readonly cooldowns: Record<HotbarSlot, CooldownFace> = {
    basic: cooldownFace(0, 0),
    skill1: cooldownFace(0, 0),
  };
  private readonly cooldownWired: Record<HotbarSlot, boolean> = { basic: false, skill1: false };
  private skillReady = true;
  private minimap?: MinimapView;
  private zoom: number = MINI_ZOOM.start;
  private facing: 1 | -1 = 1;
  private lastSelfX?: number;
  private miniPx = 0;
  private perfKey = "";
  private tipSlot = -1;

  private statusDirty = true;
  private hotbarDirty = true;
  private miniDirty = true;
  private lastW = 0;
  private lastH = 0;
  private lastDpr = 0;
  private destroyed = false;

  constructor(private readonly scene: Phaser.Scene) {
    ensureHudStyle();
    this.percent = parseHudPercent(new URLSearchParams(location.search).get("hud"));
    const canvas = scene.game.canvas;
    this.host = canvas?.parentElement ?? document.body;
    this.restoreHostPosition = getComputedStyle(this.host).position === "static";
    if (this.restoreHostPosition) this.host.style.position = "relative";

    this.root = el("div", "ahud", this.host);

    this.status = new CanvasPanel(this.root, STATUS_FRAME, STATUS_ANCHOR);
    this.status.canvas.setAttribute("aria-hidden", "true");

    // ช่องลัด: canvas วาดภาพ ปุ่มโปร่งใสทับแต่ละช่องไว้ชี้ดูชื่อท่า
    this.hotbar = new CanvasPanel(this.root, HOTBAR_FRAME, HOTBAR_ANCHOR);
    this.hotbar.canvas.setAttribute("aria-hidden", "true");
    this.tip = el("div", "ahud-tip", this.hotbar.el);
    this.tip.hidden = true;
    SLOTS.forEach((d, i) => this.makeSlotButton(d, i));

    // มินิแมป A + การ์ดกระเป๋าแบบกรอบติดตามเควสของแบบ A
    this.rail = el("div", "ahud-rail", this.root);
    this.mini = el("div", "ahud-mini", this.rail);
    this.mini.hidden = true;
    const title = el("div", "ahud-mini-title", this.mini);
    this.miniName = el("span", "", title);
    const port = el("div", "ahud-mini-port", this.mini);
    this.miniCanvas = el("canvas", "", port);
    this.miniCanvas.setAttribute("aria-hidden", "true");
    const miniCtx = this.miniCanvas.getContext("2d");
    if (!miniCtx) throw new Error("canvas 2D ไม่พร้อม");
    this.miniCtx = miniCtx;
    const ctl = el("div", "ahud-mini-ctl", port);
    this.zoomInBtn = this.makeZoomButton(ctl, "+", TH.hud.zoomIn, 1);
    this.zoomOutBtn = this.makeZoomButton(ctl, "−", TH.hud.zoomOut, -1);
    this.refreshZoomButtons();
    this.questCard = el("button", "ahud-tracker ahud-quest", this.rail);
    this.questCard.type = "button";
    this.questCard.setAttribute("aria-label", TH.town.trackerOpen);
    this.questCard.hidden = true;
    // แตะตัวติดตาม: ฉากเปิดรายการภารกิจ (ไม่ส่งคำขอ) · ไม่ให้คลิกทะลุไปเป็นคลิกในเกม
    this.questCard.addEventListener("mousedown", (e) => e.stopPropagation());
    this.questCard.addEventListener("pointerdown", (e) => e.stopPropagation());
    this.questCard.addEventListener("click", () => this.trackerHandler?.());
    this.card = el("div", "ahud-card", this.rail);
    this.card.hidden = true;

    this.noticeBox = el("div", "ahud-notices", this.root);
    this.noticeBox.setAttribute("aria-live", "polite");
    this.overlay = el("div", "ahud-overlay", this.root);
    this.overlay.hidden = true;
    const dialog = el("div", "ahud-dialog", this.overlay);
    this.overlayText = el("div", "", dialog);
    this.overlayHint = el("small", "", dialog);
    this.help = el("div", "ahud-help", this.root);
    this.perf = el("div", "ahud-perf", this.root);

    this.images.icons = hudImage(scene, HUD_ASSETS.icons, (img) => this.imageArrived("icons", img));
    this.images.hero = hudImage(scene, HUD_ASSETS.hero, (img) => this.imageArrived("hero", img));
    void hudFontsReady().then(() => this.markAllDirty());

    scene.events.once("shutdown", this.onSceneEnd);
    scene.events.once("destroy", this.onSceneEnd);
  }

  // ---------- HudView ----------

  setConnection(status: LinkStatus, text: string, hint?: string): void {
    // ย้ายแมพ: ฉากแสดงจอเปลี่ยนแมพของตัวเอง ไม่ซ้อนกล่องสถานะการเชื่อมต่อ
    const show = status !== "connected" && status !== "transferring";
    this.overlay.hidden = !show;
    if (!show) return;
    this.overlayText.textContent = text;
    this.overlayHint.textContent = hint ?? "";
    this.overlayHint.hidden = !hint;
  }

  setPlayerStats(s: PlayerStats): void {
    const key = `${s.name}|${s.level}|${s.exp}|${s.expToNext}|${Math.round(s.hp)}|${s.maxHp}`;
    if (key === this.statsKey) return;
    this.statsKey = key;
    this.stats = { ...s };
    this.statusDirty = true;
  }

  setBag(lines: BagLine[]): void {
    const coins = coinsInBag(lines, ITEM.coin);
    if (coins !== this.walletFromBag) {
      this.walletFromBag = coins;
      if (this.wallet === undefined) this.statusDirty = true;
    }
    const { rows, more } = bagCardRows(lines, ITEM.coin);
    const key = JSON.stringify([rows.map((r) => [r.name, r.qty]), more]);
    if (key === this.bagKey) return;
    this.bagKey = key;
    this.renderCard(rows, more);
  }

  setSkillText(_text: string, ready: boolean): void {
    // ใช้เฉพาะช่วงที่ฉากยังไม่ส่งคูลดาวน์จริงผ่าน setCooldown (บอกได้แค่พร้อมหรือไม่พร้อม)
    if (this.cooldownWired.skill1 || ready === this.skillReady) return;
    this.skillReady = ready;
    this.hotbarDirty = true;
  }

  setCooldown(slot: HotbarSlot, remainingMs: number, totalMs: number): void {
    this.cooldownWired[slot] = true;
    const face = cooldownFace(remainingMs, totalMs);
    if (cooldownKey(face) === cooldownKey(this.cooldowns[slot])) return;
    this.cooldowns[slot] = face;
    this.hotbarDirty = true;
  }

  setWallet(coins: number): void {
    if (coins === this.wallet) return;
    this.wallet = coins;
    this.statusDirty = true;
  }

  setMinimap(view: MinimapView): void {
    if (view.self) {
      this.facing = facingFrom(this.lastSelfX, view.self.x, this.facing);
      this.lastSelfX = view.self.x;
    }
    this.minimap = view;
    const name = view.mapName.trim() || TH.hud.mapFallback;
    if (this.miniName.textContent !== name) this.miniName.textContent = name;
    this.mini.hidden = false;
    this.miniDirty = true;
  }

  setCombatAvailable(available: boolean): void {
    if (available === this.combat) return;
    this.combat = available;
    this.hotbar.el.hidden = !available;
    this.tip.hidden = true;
    // คำแนะนำปุ่มเลื่อนลงไปแทนที่ช่องลัด
    this.lastW = 0;
  }

  setQuests(lines: QuestLine[]): void {
    const key = JSON.stringify(lines.map((l) => [l.questId, l.progress, l.goal, l.completed]));
    if (key === this.questKey) return;
    this.questKey = key;
    if (lines.length === 0) {
      this.questCard.hidden = true;
      return;
    }
    // v71: หัวเรื่อง + ไอคอนประกาศ บรรทัดเป้าหมาย + เครื่องหมายถูก "สำเร็จ" หรือ "0 / 1" (quest-ui-v71.md)
    const rows: HTMLElement[] = [];
    for (const q of lines) {
      const title = el("div", "ahud-tracker-title");
      const notice = el("img", "", title);
      notice.alt = "";
      notice.src = questArt(QUEST_UI.notice);
      el("span", "", title).textContent = q.title;
      const row = el("div", q.completed ? "ahud-tracker-line done" : "ahud-tracker-line");
      el("span", "", row).textContent = q.objective;
      const status = el("b", "", row);
      if (q.completed) {
        const check = el("img", "", status);
        check.alt = "";
        check.src = questArt(QUEST_UI.check);
      }
      status.append(q.completed ? TH.town.questDone : TH.town.questProgress(q.progress, q.goal));
      row.dataset.quest = q.questId;
      rows.push(title, row);
    }
    this.questCard.replaceChildren(...rows);
    this.questCard.hidden = false;
  }

  onTrackerOpen(handler: () => void): void {
    this.trackerHandler = handler;
  }

  setPerf(p: PerfStats): void {
    const text = TH.perf(p.fps, p.players, p.monsters, p.pingMs);
    if (text === this.perfKey) return;
    this.perfKey = text;
    this.perf.textContent = text;
  }

  setHelp(text: string): void {
    this.help.textContent = text;
  }

  notice(text: string, tone: NoticeTone): void {
    if (this.destroyed) return;
    const now = this.scene.time.now;
    // ข้อความเดิมที่ยังแสดงอยู่ ต่อเวลาแทนการซ้อนเพิ่ม
    const same = this.notices.find((n) => n.text === text);
    if (same) {
      same.until = now + TUNING.noticeMs;
      same.el.style.opacity = "1";
      return;
    }
    const node = el("div", `ahud-notice ${tone}`, this.noticeBox);
    node.textContent = text;
    this.notices.push({ el: node, text, until: now + TUNING.noticeMs });
    while (this.notices.length > MAX_NOTICES) this.notices.shift()?.el.remove();
  }

  update(_now: number, width: number, height: number): void {
    if (this.destroyed) return;
    const now = this.scene.time.now;
    for (let i = this.notices.length - 1; i >= 0; i--) {
      const n = this.notices[i]!;
      const left = n.until - now;
      if (left <= 0) {
        n.el.remove();
        this.notices.splice(i, 1);
      } else if (left < 400) {
        n.el.style.opacity = String(left / 400);
      }
    }
    const dpr = Math.min(3, globalThis.devicePixelRatio || 1);
    if (width !== this.lastW || height !== this.lastH || dpr !== this.lastDpr) this.layout(width, height, dpr);
    if (this.statusDirty) this.drawStatus();
    if (this.hotbarDirty) this.drawHotbar();
    if (this.miniDirty) this.drawMinimap();
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.scene.events.off("shutdown", this.onSceneEnd);
    this.scene.events.off("destroy", this.onSceneEnd);
    this.root.remove();
    if (this.restoreHostPosition) this.host.style.position = "";
  }

  // ---------- จัดวาง ----------

  private layout(width: number, height: number, dpr: number): void {
    this.lastW = width;
    this.lastH = height;
    this.lastDpr = dpr;
    const s = hudScale(width, height, this.percent);
    const m = s.margin;
    this.root.style.setProperty("--t", String(s.css));
    if (this.status.place(m, m, s.canvas, dpr)) this.statusDirty = true;
    if (this.hotbar.place(width / 2, height - m, s.canvas, dpr)) this.hotbarDirty = true;
    this.rail.style.transform = `translate(${-m}px,${m}px) scale(${s.css})`;
    const miniPx = s.css * dpr;
    if (Math.abs(miniPx - this.miniPx) > 1e-6) {
      this.miniPx = miniPx;
      this.miniCanvas.width = Math.ceil(MINI_PORT.width * miniPx);
      this.miniCanvas.height = Math.ceil(MINI_PORT.height * miniPx);
      this.miniDirty = true;
    }
    this.noticeBox.style.top = `${m + Math.round(40 * s.css)}px`;
    const hotbarTop = (HOTBAR_ANCHOR.y - SLOT.shellTop) * s.canvas;
    this.help.style.bottom = `${Math.round(m + (this.combat ? hotbarTop : 0) + 8 * s.css)}px`;
    this.perf.style.right = `${m}px`;
    this.perf.style.bottom = `${Math.round(m * 0.5)}px`;
  }

  private markAllDirty(): void {
    this.statusDirty = true;
    this.hotbarDirty = true;
    this.miniDirty = true;
  }

  private imageArrived(which: keyof ArtHud["images"], img: CanvasImageSource): void {
    if (this.destroyed) return;
    this.images[which] = img;
    this.markAllDirty();
  }

  // ---------- ข้อมูลตัวละคร + เงิน (hud32.mjs มุมซ้ายบน) ----------

  private drawStatus(): void {
    this.statusDirty = false;
    const c = this.status.begin();
    const s = this.stats;
    if (!s) return;
    const P = makePaint(c, this.images.icons);
    const { x, y, w, h } = STATUS_SHELL;
    P.shell(x, y, w, h, P.grad(y, h, "#275752", "#122e36"), 24);
    P.oval(76, 78, 56, 56, BRASS, DARK, 3);
    P.oval(76, 78, 51, 51, "#658c74", DARK, 2);
    const hero = this.images.hero;
    if (hero) P.clip(27, 29, 98, 98, 49, () => c.drawImage(hero, 18, 23, 124, 182));
    P.sprig(33, 119, 1, 0.86);

    const lv = `Lv. ${s.level}`;
    P.num(lv, 353, 51, 22, GOLD, "right");
    const nameMax = 353 - P.measure(lv, 22) - 12 - 145;
    P.num(P.fit(s.name, 26, nameMax), 145, 51, 26, WHITE, "left");

    // แถว HP ตำแหน่งเดียวกับแถวอาชีพเดิม แถว EXP แทนแถว MP เดิม (MP, Job EXP ยังไม่มีระบบ)
    P.num("HP", 153, 83, 14, CREAM);
    P.bar(172, 74, 182, 18, ratio(s.hp, s.maxHp), "#ff9987", "#d43849");
    P.num(hpText(s.hp, s.maxHp), 263, 82, 16, WHITE, "center", 3);
    P.num("EXP", 153, 111, 14, CREAM);
    P.bar(172, 106, 120, 10, s.expToNext > 0 ? ratio(s.exp, s.expToNext) : 1, "#ffe080", "#e69728");
    P.num(expText(s.exp, s.expToNext), 354, 111, 15, WHITE, "right");

    const coins = this.wallet ?? this.walletFromBag;
    if (coins !== undefined) this.drawWallet(P, coins);
  }

  /** แถบเงินรอบ 34: สีเข้ม เหรียญ คำว่าเงิน และยอดสีอ่อน (compact.mjs wallet) */
  private drawWallet(P: Paint, coins: number): void {
    const label = TH.hud.wallet;
    const value = formatCount(coins);
    const cy = WALLET_Y + 18;
    const w = Math.max(158, 70 + P.measure(label, 16) + 14 + P.measure(value, 20) + 16 - 29);
    P.box(29, WALLET_Y, w, 37, 12, "#132f32f2", "#6e8274", 1.4);
    P.icon(ICON.coin, 50, cy, 24);
    P.txt(label, 70, cy, 16, "#cde0d6", "left");
    P.num(value, 29 + w - 16, cy, 20, "#fff5d8", "right");
  }

  // ---------- ช่องลัด (hud32.mjs กลางล่าง) ----------

  private faceFor(slot: HotbarSlot): CooldownFace {
    if (this.cooldownWired[slot]) return this.cooldowns[slot];
    if (slot === "skill1" && !this.skillReady) return { active: true, fraction: 1, label: "" };
    return this.cooldowns[slot];
  }

  private drawHotbar(): void {
    this.hotbarDirty = false;
    const c = this.hotbar.begin();
    const P = makePaint(c, this.images.icons);
    P.shell(HOTBAR_SHELL_X, SLOT.shellTop, HOTBAR_SHELL_W, SLOT.shellH, P.grad(SLOT.shellTop, SLOT.shellH, "#28544e", "#13292e"), 24);
    SLOTS.forEach((d, i) => {
      const x = slotX(i);
      const y = SLOT.top;
      P.box(x, y, SLOT.w, SLOT.h, 13, P.grad(y, SLOT.h, d.tint, "#201e27"), "#a68e69", 1.6);
      P.icon(d.icon, x + 35, y + 35, 52);
      const face = this.faceFor(d.slot);
      if (face.active) {
        P.clip(x + 1, y + 1, 66, 67, 12, () => {
          c.fillStyle = "#06151f68";
          c.fillRect(x, y, SLOT.w, SLOT.h);
          c.beginPath();
          c.moveTo(x + 34, y + 34);
          c.arc(x + 34, y + 34, 54, -P.pi / 2, -P.pi / 2 + 2 * P.pi * face.fraction);
          c.fillStyle = "#030812ae";
          c.fill();
        });
        if (face.label) P.num(face.label, x + 34, y + 36, 32, WHITE, "center", 5);
      }
      const kw = Math.max(23, P.measure(d.key, 15) + 10);
      P.box(x - 2, y - 5, kw, 22, 6, CREAM, INK);
      P.num(d.key, x - 2 + kw / 2, y + 5, 15, INK);
    });
    P.sprig(HOTBAR_SHELL_X + 6, 1048, 1, 0.87);
  }

  private makeSlotButton(d: SlotDef, i: number): void {
    const b = el("button", "ahud-hit", this.hotbar.el);
    b.type = "button";
    b.setAttribute("aria-label", `${d.name} · ${d.hint}`);
    Object.assign(b.style, {
      left: `${slotX(i) - HOTBAR_ANCHOR.x}px`,
      top: `${SLOT.top - HOTBAR_ANCHOR.y}px`,
      width: `${SLOT.w}px`,
      height: `${SLOT.h}px`,
    });
    keepClickFromGame(b);
    const show = () => this.showTip(i);
    const hide = () => this.hideTip(i);
    b.addEventListener("pointerenter", (e) => {
      if (e.pointerType !== "touch") show();
    });
    b.addEventListener("pointerleave", (e) => {
      if (e.pointerType !== "touch") hide();
    });
    b.addEventListener("focus", show);
    b.addEventListener("blur", hide);
    b.addEventListener("click", show);
  }

  /** คำอธิบายช่องแบบกล่อง #tip ของ compact.html: ชื่อท่าสีทอง ปุ่มกดสีเขียวอ่อน */
  private showTip(i: number): void {
    const d = SLOTS[i];
    if (!d) return;
    this.tipSlot = i;
    const name = document.createElement("strong");
    name.textContent = d.name;
    const hint = document.createElement("span");
    hint.textContent = d.hint;
    this.tip.replaceChildren(name, hint);
    this.tip.style.left = `${slotX(i) + SLOT.w / 2 - HOTBAR_ANCHOR.x}px`;
    this.tip.style.top = `${SLOT.top - 12 - HOTBAR_ANCHOR.y}px`;
    this.tip.hidden = false;
  }

  private hideTip(i: number): void {
    if (this.tipSlot !== i) return;
    this.tipSlot = -1;
    this.tip.hidden = true;
  }

  // ---------- มินิแมป A (classic.js) ----------

  private makeZoomButton(parent: HTMLElement, label: string, aria: string, dir: 1 | -1): HTMLButtonElement {
    const b = el("button", "", parent);
    b.type = "button";
    b.textContent = label;
    b.setAttribute("aria-label", aria);
    keepClickFromGame(b);
    b.addEventListener("click", () => {
      this.zoom = stepZoom(this.zoom, dir);
      this.refreshZoomButtons();
      this.miniDirty = true;
    });
    return b;
  }

  /**
   * ภาพแผนที่ของแมพนี้: v71 ถอดรหัสนอกเธรดหลัก (ui/map-picture.ts) ยังไม่พร้อมก็วาดพื้นสีไปก่อนแล้ววาดใหม่รอบหน้า
   * แมพที่ไม่มีภาพ v71 ใช้ภาพพื้น V34 แบบเดิม
   */
  private mapImage(mapId: string): MapImage | undefined {
    if (hasMapPicture(mapId)) {
      const bitmap = mapPictureBitmap(mapId);
      if (!bitmap) this.miniDirty = true;
      return bitmap;
    }
    const have = this.mapImages.get(mapId);
    if (have) return have === "loading" ? undefined : have;
    this.mapImages.set(mapId, "loading");
    const ready = asMapImage(
      hudImage(this.scene, mapArt(mapId), (img) => {
        const loaded = asMapImage(img);
        if (this.destroyed || !loaded) return;
        this.mapImages.set(mapId, loaded);
        this.miniDirty = true;
      }),
    );
    if (ready) this.mapImages.set(mapId, ready);
    return ready;
  }

  private refreshZoomButtons(): void {
    this.zoomInBtn.disabled = this.zoom >= MINI_ZOOM.max;
    this.zoomOutBtn.disabled = this.zoom <= MINI_ZOOM.min;
  }

  private drawMinimap(): void {
    this.miniDirty = false;
    const v = this.minimap;
    if (!v || !this.miniPx) return;
    const c = this.miniCtx;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, this.miniCanvas.width, this.miniCanvas.height);
    c.setTransform(this.miniPx, 0, 0, this.miniPx, 0, 0);
    c.imageSmoothingQuality = "high";
    const W = MINI_PORT.width;
    const H = MINI_PORT.height;
    const pr = miniProjection(v, v.self, this.zoom);
    const ground = this.mapImage(v.mapId);
    const part = ground ? miniSourceRect(pr, ground) : undefined;
    if (ground && part) c.drawImage(ground, part.sx, part.sy, part.sw, part.sh, part.dx, part.dy, part.dw, part.dh);
    else {
      c.fillStyle = "#5d7a45";
      c.fillRect(0, 0, W, H);
    }
    c.fillStyle = "#0b221836";
    c.fillRect(0, 0, W, H);

    const circle = (x: number, y: number, r: number, fill: string, line?: string, width = 1) => {
      c.beginPath();
      c.arc(x, y, r, 0, Math.PI * 2);
      c.fillStyle = fill;
      c.fill();
      if (line) {
        c.strokeStyle = line;
        c.lineWidth = width;
        c.stroke();
      }
    };
    const glyph = (path: string, fill: string, line: string | null = "#38240f", width = 2) => {
      const p = new Path2D(path);
      c.fillStyle = fill;
      c.fill(p);
      if (line) {
        c.strokeStyle = line;
        c.lineWidth = width;
        c.stroke(p);
      }
    };
    // ของดรอป: จุดทองสีเดียวกับเส้นนำทางของ classic.js (สีจุดนี้ยังไม่ผ่านตรวจ)
    for (const d of v.drops) {
      const p = miniPoint(d, pr);
      circle(p.x, p.y, 3.6, "#513812", "#fff1bc", 1);
      circle(p.x, p.y, 2.2, "#ffe274");
    }
    // มอน: แบบเดียวกับ classic.js
    for (const m of v.monsters) {
      const p = miniPoint(m, pr);
      circle(p.x, p.y, 5, "#411e1c", "#fbe5b2", 1);
      circle(p.x, p.y, 3.2, "#ff735d");
    }
    // ผู้เล่นอื่น: ขนาดเท่ามอน สีฟ้าอมเขียวของหมุดใน classic.js (สีจุดนี้ยังไม่ผ่านตรวจ)
    for (const o of v.players) {
      const p = miniPoint(o, pr);
      circle(p.x, p.y, 5, "#0e2b2a", "#e8fff4", 1);
      circle(p.x, p.y, 3.2, "#96f5ed");
    }
    if (v.self) {
      const a = miniPoint(v.self, pr);
      c.save();
      c.translate(a.x, a.y);
      c.scale(this.facing, 1);
      glyph("M13 0L-10 -10L-6 0L-10 10Z", "#ffe066", "#18231e", 2.7);
      glyph("M9 0L-7 -7L-4 0Z", "#fff8c2", null);
      c.restore();
    }
    c.save();
    c.textAlign = "center";
    c.font = "bold 14px Georgia,serif";
    c.fillStyle = "#fff6dc";
    c.shadowBlur = 4;
    c.shadowColor = "#000";
    c.fillText("N", 17, 18);
    glyph("M17 20L12 30L17 28L22 30Z", "#fff6dc", "#29291f", 1);
    c.restore();
  }

  // ---------- การ์ดกระเป๋า (กรอบติดตามเควสของแบบ A) ----------

  private renderCard(rows: BagLine[], more: number): void {
    const title = el("div", "ahud-card-title");
    const icon = el("i", "", title);
    icon.style.backgroundPosition = iconBackground(ICON.bag);
    title.append(TH.bagTitle);
    const lines: HTMLElement[] = rows.map((r) => {
      const row = el("small", "");
      el("span", "", row).textContent = r.name;
      el("b", "", row).textContent = `×${formatCount(r.qty)}`;
      return row;
    });
    if (rows.length === 0) {
      const empty = el("small", "");
      empty.textContent = TH.bagEmpty;
      lines.push(empty);
    }
    if (more > 0) {
      const extra = el("small", "");
      extra.textContent = TH.hud.bagMore(more);
      lines.push(extra);
    }
    this.card.replaceChildren(title, ...lines);
    this.card.hidden = false;
  }
}

type MapImage = HTMLImageElement | HTMLCanvasElement | ImageBitmap;

function asMapImage(img: CanvasImageSource | undefined): MapImage | undefined {
  return img instanceof HTMLImageElement || img instanceof HTMLCanvasElement || img instanceof ImageBitmap ? img : undefined;
}

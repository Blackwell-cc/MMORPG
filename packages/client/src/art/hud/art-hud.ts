import * as soulPlayer from "../soul/player.mjs";
import { skillMpCost } from "@upclass/shared/rules/mana.ts";
import { flight as sunFlight } from "../world/cleric-art.ts";
import { KNIFE_MOVES, ASSASSIN_SKILL_BOOK, STEP_DURATION, stepPercent } from "@upclass/shared/data/assassin.ts";
import { classOfSkill } from "@upclass/shared/data/class-books.ts";
import { classSkillTip } from "../../logic/class-skill-tip.ts";
import { playerStorage, SETTING_KEYS } from "../../logic/player-storage.ts";
import { skillBoardOf } from "../../logic/skill-reset.ts";
import { iconCut } from "../../logic/skill-icon.ts";
import { classSkillSprite } from "./skill-sprite.ts";
import assassinIcons from "../../../../../previews/assassin-skill-board/icons-v2.png?url";
import { BoostStrip } from "../../ui/boost-strip.ts";
import { DISCORD_ICON, openDiscord } from "../../logic/discord-community.ts";
import { PatchNoteWindow, PATCH_NOTE_ICON } from "../../ui/patch-note-window.ts";
import { BattlePassWindow } from "../../ui/battle-pass-window.ts";
import type { BattlePassState,BattlePassAction } from "@upclass/shared/battle-pass.ts";
import { DailyRewardWindow } from "../../ui/daily-reward-window.ts";
import { MailboxWindow } from "../../ui/mailbox-window.ts";
import type { MarketAccess } from "../../logic/market-access.ts";
import { MarketWindow } from "../../ui/market-window.ts";
import { MarketLatest } from "../../ui/market-latest.ts";
import type { MarketAction, MarketState } from "@upclass/shared/market.ts";
import type { MailboxAction, MailboxState } from "@upclass/shared/mailbox.ts";
import type { DailyRewardAction } from "@upclass/shared/boosts.ts";
// HUD ภาพจริงตามแบบ V34 ของ Codex · เจ้าของไฟล์: ลูกทีม ค
// r8 (13 ธ.ค.): จัดครบแปดกลุ่มตาม hud34.png / compact.mjs ที่ขนาดเริ่มต้น 85%
//   ซ้ายบน ข้อมูลตัวละคร + เงิน · ขวาบนค่อนกลาง ปุ่มลัด 6 ปุ่ม · ขวาบน มินิแมป A + ตัวติดตามภารกิจ v71
//   ซ้ายล่าง แชท · กลางล่าง บัฟ ช่องลัด 8 ช่อง และ AUTO · ขวาล่าง เมนู 4 × 2
// กติกาความจริง: แสดงเฉพาะค่าจริงจากฉาก (ผลที่เซิร์ฟเวอร์ยืนยัน) ไม่มีตัวเลขหรือป้ายตัวอย่างของแบบ
//   แถวของระบบที่ยังไม่มี (MP, Job Lv, Job EXP) คงที่ไว้แต่ขึ้น "—" จาง ๆ
//   ปุ่มของระบบที่ยังไม่มี กดแล้วบอก "ยังไม่เปิด" สั้น ๆ ไม่ส่งอะไรไปเซิร์ฟเวอร์
// วาดเป็นชั้น DOM ทับเกม: แผงรูปทรงวาดด้วย canvas 2D ตามโค้ดต้นฉบับของ Codex ข้อความแชทและหน้าต่างใช้ HTML
// ชั้นนี้ไม่รับคลิก ยกเว้นปุ่มของ HUD เอง
import { tapWords } from "../../logic/touch-text.ts";
import { ON_GPU } from "../steady-canvas.ts";
import { HpMotion } from "../../logic/hp-motion.ts";
import { bagLimit, bagLoad, loadText, loadTone } from "../../logic/bag-room.ts";
import { skillArt } from "../ui/v109-art.ts";
import { buffTime } from "../../logic/buff-time.ts";
import { noviceTip } from "../../logic/novice-lore.ts";
import { vitalGem, vitalMeter } from "../vital-meter.ts";
import { menuKeyHint, type MenuShortcut } from "../../logic/menu-shortcuts.ts";
import { drawElement } from "../world/monster-mark.ts";
import { MAP_LAYOUTS } from "@upclass/shared/data/maps.ts";
import { railCoversGate } from "../world/gate-sign.ts";
import type Phaser from "phaser";
import type { CardLane, ReviveView } from "../../logic/field-revive.ts";
import { ReviveCard } from "../../ui/field-revive-card.ts";
import type { ReviveMode } from "@upclass/shared";
import { ITEM, ITEM_TYPES } from "@upclass/shared/data/items.ts";
import { getMove } from "@upclass/shared/data/moves.ts";
import { GAME_RULES, TUNING } from "../../config/tuning.ts";
import { TH, type LinkStatus } from "../../logic/text-th.ts";
import { ChatPanel } from "../../ui/chat-panel.ts";
import { touchMode } from "../../logic/touch-mode.ts";
import { playerSlot } from "../../logic/player-slot.ts";
import { COMPACT_STATUS, menuPlace, NO_INSETS, noteBeside, sparResult, TOUCH_LOOT, touchHud, touchInsets, type TouchHud } from "../../logic/touch-hud.ts";
import { TouchHudBar } from "../../ui/touch-hud-bar.ts";
import { TouchChat } from "../../ui/touch-chat.ts";
import { countsUnread } from "../../logic/chat-unread.ts";
import { phoneRuns, questSays } from "../../logic/touch-notes.ts";
import { holdWindow } from "../../ui/touch-ui.ts";
import { LootFeed } from "../../ui/loot-feed.ts";
import { lootPlace, type LootPick } from "../../logic/loot-feed.ts";
import type {
  BagLine,
  EquippedLine,
  ChatLine,
  HotbarSlot,
  HudMenuId,
  HudView,
  MinimapView,
  NoticeTone,
  PerfStats,
  PlayerStats,
  QuestGuide,
  QuestLine,
  ShopActions,
  ShopOutcome,
  GrowthOutcome,
  GrowthView,
  ShopView,
  ConnectionAction,
  Vec2,
} from "../../view/renderer.ts";
import { SettingsWindow } from "../../ui/hud-windows.ts";
import { V88Windows } from "../../ui/bag-v88.ts";
import { MENU_KEYS } from "../../logic/menu-shortcuts.ts";
import { noticeFamily } from "../../logic/notice-family.ts";
import { ButtonBadges, HudBadges } from "../../ui/hud-badges.ts";
import { dailyAskIn, NewsRead, rewardsReady, SoldSeen } from "../../logic/button-notices.ts";
import { badgeText, pointBadges } from "../../logic/hud-points.ts";
import { SkillWindow } from "../../ui/skill-window.ts";
import { D2Shop } from "../../ui/shop-d2.ts";
import { bindHover, itemTip } from "../../ui/item-hover.ts";
import type { HudTouch, TouchIcon } from "../../ui/touch-controls.ts";
import { HotbarDrag, isItemSource, itemIconImage, type DragSource } from "../../ui/hotbar-drag.ts";
import { ART as archerArt, liveSkills as archerSkills, setArcherIcon } from "../../ui/archer-skill-board.ts";
import { SIGHT, archerRange, ROOTS, ROOT_GUARD, rootShieldPct, THORNS, ARCHER_THORNS, THORN_BLOOM, thornPercent, SEED, SEED_POD, burstDurationMs, BURST, FIRE_BURST, burstPercent, RAIN, ARCHER_RAIN, FIRE_RAIN, BRAND, ARCHER_BRAND, FIRE_BRAND, WING, WING_TIME, wingPercent, TEMPEST, ARCHER_TEMPEST, STORM, VOLLEY, PIERCE, PIERCE_PATH, ARCHER_PIERCE } from "@upclass/shared/data/archer.ts";
import { BAR_KEYS, BAR_PAGES, barKeyOf, barPageOf, barSlot, type BarKey, type BarPage } from "@upclass/shared/hotbar.ts";
import { canAssign, type ItemSlotFace, type SkillSlotFace } from "../../logic/hotbar-items.ts";
import { HUD_ASSETS, ensureHudStyle, hudFontsReady, hudImage, mapArt, type HudAsset } from "./assets.ts";
import { mapPictureBitmap, hasMapPicture } from "../ui/map-picture.ts";
import { QUEST_UI, questArt } from "../ui/v71-art.ts";
import { questBox, questBoxKey } from "./quest-boxes.ts";
import { questRoom, questShort } from "./quest-fit.ts";
import {
  HUD_PERCENT,
  MINI_PORT,
  MINI_VIEW_FRAME,
  MINI_ZOOM,
  clipToPort,
  coinsInBag,
  cooldownFace,
  cooldownKey,
  expText,
  formatCount,
  hpText,
  mpText,
  miniPoint,
  miniProjection,
  miniSourceRect,
  miniViewRect,
  parseHudPercent,
  ratio,
  stepZoom,
  type CooldownFace,
  type MiniProjection,
  type MiniRect,
} from "./hud-math.ts";
import { diffImages, zoomPair, type PixelDiff } from "./hotbar-pixels.ts";
import { AUTO_REACH, devicePixels, grow, hotbarChange, overlaps, ringRegion, slotFaceKeys, slotReach, SPRIG_REACH, type FaceKeys } from "./hotbar-redraw.ts";
import { BRASS, CREAM, DARK, GOLD, ICON, INK, WHITE, makePaint, type Paint } from "./paint.ts";
import { blockRects, CHAT_A, chatWidth, hudLayout, menuCell, pageBox, shortcutCenter, slotBox, V34, type Anchor, type Box, type HudLayout } from "./v34-layout.ts";
import { paintArrow } from "../world/archer-art.ts";
import { drawMiniNpc } from "./mini-npc.ts";
import { paintQuestMapSign, QUEST_MINI_MARK_SIZE } from "../ui/quest-sign-art.ts";
import { answerBoxOpen } from "../../logic/notice-layer.ts";
import { raiseOverMarket } from "../../ui/notice-over-market.ts";
import { bolt as drawMageBolt } from "../world/codex/mage/mage.mjs";

/** แผงที่วาดด้วย canvas ยึดจุดหนึ่งบนจอ ขยายด้วย CSS transform และตั้งความละเอียด canvas ตามสเกลจริง */
class CanvasPanel {
  readonly el = document.createElement("div");
  readonly canvas = document.createElement("canvas");
  private readonly ctx: CanvasRenderingContext2D;
  private px = 0;
  /** ตำแหน่งจุดยึดบนจอและสเกลล่าสุด (ใช้แปลงกล่องในพิกัดภาพเป็นพิกัดจอให้ e2e) */
  at = { x: 0, y: 0, scale: 1 };

  constructor(
    parent: HTMLElement,
    readonly frame: Box,
    readonly anchor: Anchor,
    readonly name: string,
  ) {
    this.el.className = `ahud-anchor ahud-${name}`;
    Object.assign(this.canvas.style, {
      left: `${frame.x - anchor.x}px`,
      top: `${frame.y - anchor.y}px`,
      width: `${frame.w}px`,
      height: `${frame.h}px`,
    });
    this.canvas.setAttribute("aria-hidden", "true");
    this.el.append(this.canvas);
    parent.append(this.el);
    const ctx = this.canvas.getContext("2d", ON_GPU);
    if (!ctx) throw new Error("canvas 2D ไม่พร้อม");
    this.ctx = ctx;
  }

  /** วางจุดยึดที่ (left, top) บนจอ คืน true เมื่อความละเอียด canvas เปลี่ยน (ต้องวาดใหม่) */
  place(left: number, top: number, scale: number, dpr: number): boolean {
    this.at = { x: Math.round(left), y: Math.round(top), scale };
    this.el.style.transform = `translate(${this.at.x}px,${this.at.y}px) scale(${scale})`;
    const px = scale * dpr;
    if (Math.abs(px - this.px) < 1e-6) return false;
    this.px = px;
    this.canvas.width = Math.ceil(this.frame.w * px);
    this.canvas.height = Math.ceil(this.frame.h * px);
    return true;
  }

  /** ล้างแล้วตั้งพิกัดให้วาดด้วยพิกัดภาพ 1920×1080 ได้ตรง ๆ · (G18.85) under = ชั้นฐานที่วาดไว้แล้ว คัดลอกลงก่อน */
  begin(under?: HTMLCanvasElement): CanvasRenderingContext2D {
    const c = this.ctx;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, this.canvas.width, this.canvas.height);
    if (under) c.drawImage(under, 0, 0);
    this.prepare(c);
    return c;
  }

  /** พิกัดภาพ 1920 และค่าตั้งต้นที่การวาดของแผงใช้ */
  prepare(c: CanvasRenderingContext2D): void {
    c.setTransform(this.px, 0, 0, this.px, -this.frame.x * this.px, -this.frame.y * this.px);
    c.lineJoin = "round";
    c.imageSmoothingQuality = "high";
    c.globalAlpha = 1;
  }

  /**
   * (G18.85) วาดใหม่เฉพาะกรอบหนึ่ง: ตัดตามพิกเซลจริง ล้าง คัดลอกชั้นฐาน แล้วตั้งพิกัดภาพ · จบด้วย endRegion()
   * ผู้เรียกวาดทุกชิ้นที่ทับกรอบซ้ำตามลำดับเดิม ภาพในกรอบจึงเท่ากับวาดทั้งแผง
   */
  beginRegion(b: Box, under?: HTMLCanvasElement): CanvasRenderingContext2D {
    const c = this.ctx;
    const d = devicePixels(b, this.frame, this.px, this.canvas);
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.beginPath();
    c.rect(d.x, d.y, d.w, d.h);
    c.clip();
    c.clearRect(d.x, d.y, d.w, d.h);
    if (under && d.w > 0 && d.h > 0) c.drawImage(under, d.x, d.y, d.w, d.h, d.x, d.y, d.w, d.h);
    this.prepare(c);
    return c;
  }

  endRegion(): void {
    this.ctx.restore();
  }

  private base?: { canvas: HTMLCanvasElement; px: number };
  /** (G9.106) การ์ดจอสะดุด: ชั้นฐานว่างไปแล้ว ต้องวาดใหม่ */
  forgetBase(): void { this.base = undefined; }
  /** (G18.85) ชั้นฐานที่เก็บไว้ ถ้ายังตรงกับความละเอียดตอนนี้ */
  baseCanvas(): HTMLCanvasElement | undefined {
    const b = this.base;
    return b && b.px === this.px && b.canvas.width === this.canvas.width && b.canvas.height === this.canvas.height ? b.canvas : undefined;
  }

  /**
   * (G18.85) ล้างแผงแล้ววางชั้นฐานที่ไม่เปลี่ยนตามเกม (กรอบแถบลัดพร้อมเงา)
   * ครั้งแรกต่อความละเอียด: วาดฐานลง canvas ของแผงเอง (ทางวาดภาพเดียวกับทุกอย่างบนแผง) แล้วคัดลอกเก็บ 1:1
   * ครั้งต่อไป: คัดลอกกลับ ไม่ต้องวาดเงากรอบใหม่ · ภาพเท่ากับวาดฐานตรง ๆ ทุกครั้ง
   */
  beginWithBase(paint: (c: CanvasRenderingContext2D) => void): CanvasRenderingContext2D {
    const ready = this.baseCanvas();
    const c = this.begin(ready);
    if (ready) return c;
    paint(c);
    const canvas = this.base?.canvas ?? document.createElement("canvas");
    canvas.width = this.canvas.width;
    canvas.height = this.canvas.height;
    const bc = canvas.getContext("2d", ON_GPU);
    if (!bc) throw new Error("canvas 2D ไม่พร้อม");
    bc.drawImage(this.canvas, 0, 0);
    this.base = { canvas, px: this.px };
    this.prepare(c);
    return c;
  }

  /** กล่องในพิกัดภาพ → พิกัดจอ (CSS px) */
  screen(b: Box): Box {
    const { x, y, scale } = this.at;
    return { x: x + (b.x - this.anchor.x) * scale, y: y + (b.y - this.anchor.y) * scale, w: b.w * scale, h: b.h * scale };
  }

  /** ปุ่มโปร่งใสทับกล่องในพิกัดภาพ */
  hit(b: Box, label: string): HTMLButtonElement {
    const node = el("button", "ahud-hit", this.el);
    node.type = "button";
    node.setAttribute("aria-label", label);
    Object.assign(node.style, { left: `${b.x - this.anchor.x}px`, top: `${b.y - this.anchor.y}px`, width: `${b.w}px`, height: `${b.h}px` });
    keepClickFromGame(node);
    return node;
  }
}

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, parent?: HTMLElement): HTMLElementTagNameMap[K] => {
  const node = document.createElement(tag);
  node.className = cls;
  parent?.append(node);
  return node;
};

/** กดปุ่มของ HUD แล้วเกมต้องไม่นับเป็นการกดเมาส์ (Phaser อ่าน mousedown ทั้งหน้า ถ้าไม่กันจะฟันตอนกดค้าง) */
const keepClickFromGame = (node: HTMLElement) => {
  node.addEventListener("mousedown", (e) => {
    e.preventDefault();
    e.stopPropagation();
  });
  node.addEventListener("pointerdown", (e) => e.stopPropagation());
};

// ---------- ช่องลัด 10 ช่องต่อหน้า (1–9 และ 0) + กล่อง Shift / คลิก (ลูกทีม ง เฟส 2) ----------

/** "slot" = ช่องลัด (ยาหรือสกิลที่ผู้เล่นวาง) key = เลขบนแป้น ช่องจริงขึ้นกับหน้าที่เปิด · dash / basic = กล่องการกระทำแยกจากแถบ */
type SlotKind = "dash" | "basic" | "slot";

interface SlotDef {
  kind: SlotKind;
  icon?: number;
  /** สีพื้นช่องจากช่องในตำแหน่งเดียวกันหรือไอคอนเดียวกันของ V34 */
  tint: string;
  key: string;
  name: string;
  hint: string;
  /** ใช้ไม่ได้ในเมือง (ท่าโจมตี) */
  combat: boolean;
  /** กล่องในพิกัดภาพ 1920 */
  box: Box;
  /** ชื่อสั้นใต้ป้ายปุ่มในกล่อง Shift / คลิก (V48: โจมตี / พุ่งหลบ) */
  label?: string;
}

/**
 * (เฟส 2) กล่อง Shift / คลิก แบบ V48 (สองช่อง ไอคอน + ป้ายปุ่ม + ชื่อ) ย้ายออกจากแถบ ไอคอนเดิมของ V34
 * V48 วางไว้เหนือเมนูขวา แต่ส่วนนั้นเป็นของทีม ค จึงวางเหนือปลายซ้ายของแถบลัด ในแถวบัฟที่ยังว่าง (บัฟเริ่ม x 801)
 * ไม่เลยขอบซ้ายของกลุ่ม (448) สเกลแถวล่างที่จอแคบจึงเท่าเดิม · อยู่ใต้คำแนะนำปุ่ม (ฐานคำแนะนำอยู่เหนือ y 894)
 */
const ACTION_BOX: Box = { x: 448, y: 893, w: 242, h: 56 };
const actionCell = (i: number): Box => ({ x: ACTION_BOX.x + 5 + i * 117, y: ACTION_BOX.y + 4, w: 115, h: 48 });
/** กรอบ canvas ของกลุ่มช่องลัด: V34 + ส่วนบนที่กล่อง Shift / คลิก ใช้ (ป้ายปุ่มยื่นขึ้น 5) */
const HOTBAR_FRAME: Box = (() => {
  const f = V34.hotbar.frame;
  const top = ACTION_BOX.y - 10;
  return { x: f.x, y: top, w: f.w, h: f.y + f.h - top };
})();

const SLOTS: readonly SlotDef[] = [
  { kind: "dash", icon: ICON.boot, tint: "#247482", key: TH.r8.dashKey, name: TH.r8.dashName, hint: TH.r8.dashHint, combat: false, box: actionCell(0), label: TH.hotbar.dashLabel },
  { kind: "basic", icon: ICON.crossedSwords, tint: "#755942", key: TH.hud.basicKey, name: TH.hud.basicName, hint: TH.hud.basicHint, combat: true, box: actionCell(1), label: TH.hotbar.basicLabel },
  ...BAR_KEYS.map((n, i): SlotDef => ({ kind: "slot", tint: "#273638", key: n, name: TH.r8.emptySlot(n), hint: TH.hotbar.emptyHint(n), combat: false, box: slotBox(i) })),
];

/** สีพื้นช่องที่มีสกิล (สีช่อง Q เดิมของ V34) */
const SKILL_TINT = "#9c4129";

/** ปุ่มลัดบน (V34: icon, ชื่อ) ทุกปุ่มยังไม่มีระบบ */
const DISCORD_SHORTCUT = 7;
const SHORTCUT_ICONS = [ICON.gift, ICON.calendar, ICON.trophy, ICON.huntBook, ICON.market, ICON.mail] as const;

const FRIENDS_ICON = `${import.meta.env?.BASE_URL ?? "/"}art/v71/ui/friends.webp`;

/** เมนู 4 ช่องบน 5 ช่องล่าง (G11.38) */
const MENU: ReadonlyArray<{ icon: number; name: string; action: "bag" | "skills" | "settings" | HudMenuId | "locked" }> = [
  { icon: ICON.bag, name: TH.r8.menu[0], action: "bag" },
  // (G4.6 · แชมป์ 15 ธ.ค.) ปุ่มสกิลเปิดผังสกิล V47 แบบ B
  { icon: ICON.crossedSwords, name: TH.r8.menu[1], action: "skills" },
  { icon: ICON.scroll, name: TH.r8.menu[2], action: "quest" },
  { icon: ICON.map, name: TH.r8.menu[3], action: "map" },
  // (G11.2 แชมป์ ทีม E) ปุ่มปาร์ตี้เปิดหน้าต่างปาร์ตี้ (ฉากทำเอง)
  { icon: ICON.party, name: TH.r8.menu[4], action: "party" },
  { icon: ICON.guild, name: TH.r8.menu[5], action: "guild" },
  { icon: ICON.chest, name: TH.r8.menu[6], action: "storage" },
  { icon: ICON.settings, name: TH.r8.menu[7], action: "settings" },
  { icon: ICON.party, name: TH.r8.menu[8], action: "friends" },
];

const MAX_NOTICES = 5;
/** (G15.56) มือถือ: ข้อความแจ้งพร้อมกันไม่เกินสองแถว */
const TOUCH_NOTICES = 2;
/** (G4.35) ข้อความที่บอกครั้งเดียวและต้องได้อ่าน: อยู่บนจอนานกว่าข้อความปกติ */
const IMPORTANT_NOTICE_MS = 12_000;
/** (G4.35) จอโหลดแรก (ui/loading.ts) และจอโหลดเปลี่ยนแมพ (ui/map-loading.ts) ที่ยังบังเกมอยู่ */
const LOADING_COVERS = "#arrival, .map-cover:not([hidden])";
/** ขนาด HUD ที่ผู้เล่นเลือก (ตั้งค่า) · (G15.70) บัญชีจำแยกคอมกับมือถือ */
const HUD_PERCENT_KEY = SETTING_KEYS.hudPc;
/** ความทึบของแถว/ปุ่มที่ยังไม่มีระบบ */
const DIM = 0.42;

/**
 * (G15.16 · แชมป์) ภาพ V95 ที่เจ้าของเลือก (G15.2 แบบ A) public/art/v95 · วาดตามพิกัด V34 ในกลุ่มของตัวเอง จึงย่อพร้อมขนาด HUD
 * slot-empty = ช่องว่าง 68 × 69 · slot-disabled = ช่องที่ใช้ในเมืองไม่ได้ (กรอบทึบ 45% ในภาพแล้ว) · lock = กุญแจ 22 × 22 ของเมนูที่ยังไม่เปิด
 */
const V95_BASE = `${import.meta.env.BASE_URL}art/v95/`;
const V95_ART = {
  slotEmpty: { key: "hud.v95.slot-empty", url: `${V95_BASE}slot-empty.png` },
  slotDisabled: { key: "hud.v95.slot-disabled", url: `${V95_BASE}slot-disabled.png` },
  lock: { key: "hud.v95.lock", url: `${V95_BASE}lock.png` },
} as const satisfies Record<string, HudAsset>;
/** ไอคอนและป้ายปุ่มของช่องที่ใช้ในเมืองไม่ได้ (V95: กรอบเต็ม ไอคอนกับป้าย 45%) */
const OFF_ALPHA = 0.45;
/** กุญแจกึ่งกลางที่ (x, y) พิกัด V34 ขนาด 22 (manifest V95 locks) */
const LOCK_SIZE = 22;
/**
 * (G15.16) ส่วนของแถบลัดที่หน้าตั้งค่าใช้เป็นตัวอย่าง: กล่อง Shift / คลิก (V48) + ช่อง 1–8 ไม่รวม AUTO
 * พิกัดภาพ 1920 ของกลุ่มช่องลัด (กล่องการกระทำเริ่ม y 893 ฐานแถบจบ y 1055)
 */
export const BAR_PREVIEW_BOX: Box = { x: 440, y: 883, w: 874, h: 176 };

interface Notice {
  el: HTMLDivElement;
  text: string;
  until: number;
}

function savedPercent(): number | undefined {
  const raw = playerStorage.getItem(HUD_PERCENT_KEY);
  return raw === null ? undefined : parseHudPercent(raw);
}


function paintSun(c:CanvasRenderingContext2D,x:number,y:number,size:number) {
  c.save();
  c.translate(x,y);
  c.scale(size/54,size/54);
  sunFlight(c,{x:6,y:-6,angle:-.76,d:28},{x:-14,y:14},130,true);
  c.restore();
}

function paintSpell(c: CanvasRenderingContext2D, x: number, y: number, size: number) {
  c.save();
  c.translate(x, y);
  c.scale(size/55, size/55);
  drawMageBolt(c, { x: 5, y: -5, angle: -.76, d: 26 }, true);
  c.restore();
}

export class ArtHud implements HudView {
  private readonly host: HTMLElement;
  private readonly restoreHostPosition: boolean;
  private readonly root: HTMLDivElement;
  private readonly status: CanvasPanel;
  private readonly boosts: BoostStrip;
  private dailyRewards?: DailyRewardWindow;
  private battlePass?: BattlePassWindow;
  private battlePassSend?: (action:BattlePassAction)=>boolean;
  setBattlePass(state:BattlePassState,send:(action:BattlePassAction)=>boolean):void {
    this.battlePassSend=send;
    this.battlePass??=new BattlePassWindow(this.host,action=>this.battlePassSend?.(action)??false);
    this.battlePass.update(state);
    const hit=this.shortcuts.el.querySelector<HTMLElement>("[data-battle-pass]");if(hit?.dataset.locked){delete hit.dataset.locked;hit.setAttribute("aria-label","Battle Pass");this.staticDirty=true;}
    this.touchBar?.setBattlePassAvailable(true);
  }
  private readonly patchNotes: PatchNoteWindow;
  private mailbox?: MailboxWindow;
  private market?: MarketWindow;
  private marketSend?: (action: MarketAction) => boolean;
  private readonly marketLatest = new MarketLatest(state => this.market?.update(state)); // (G14.10) คำตอบเก่าไม่ทับตัวกรองที่เพิ่งเลือก
  setMarket(state: MarketState, send: (action: MarketAction) => boolean): void {
    this.marketSend = send;
    this.market ??= new MarketWindow(this.host, action => { const sent = this.marketSend?.(action) ?? false; if (sent) this.marketLatest.sent(action); return sent; }, () => this.mailbox?.open(), (text,good)=>this.notice(text,good?"good":"warn"));
    this.market.setMailPending(this.mailPending);
    this.marketLatest.receive(state);
    this.marketFilter = state.filter;
    this.sold.receive(state.history);
    if (this.market.isOpen) this.sold.view();
    const hit = this.shortcuts.el.querySelector<HTMLElement>("[data-market]");
    if (hit?.dataset.locked) { delete hit.dataset.locked; this.staticDirty = true; }
    if (hit) { hit.title = "ตลาดโลก"; hit.setAttribute("aria-label", hit.title); }
    this.touchBar?.setMarketAvailable(true);
    this.refreshNotices();
  }
  // ---------- (G15.73) ตัวเลขแจ้งเตือนบนปุ่ม: บันทึกอัปเดต รางวัล จดหมาย ตลาด ----------
  private readonly newsRead = new NewsRead();
  private readonly sold = new SoldSeen(() => playerSlot());
  private marketFilter?: MarketState["filter"];
  /** มีจดหมายเข้าใหม่ (เงินขายของมาทางจดหมาย): ถามประวัติตลาดครั้งเดียว */
  private askSales = false;
  private rewards = 0;
  private dailyAsk?: ReturnType<typeof setTimeout>;
  /** ฉากเรียกทุกเฟรมเมื่อเล่นอยู่ · คืนจำนวนที่ยังไม่อ่าน (undefined = บัญชียังไม่ตอบ) */
  unreadNews(level: number): number | undefined {
    if (this.newsRead.begin(level)) this.refreshNotices();
    return this.newsRead.unread;
  }
  readNews(): void {
    if (this.newsRead.unread !== 1) return;
    this.newsRead.readAll();
    this.refreshNotices();
  }
  private openNews(): void {
    this.patchNotes.open();
    this.newsRead.readAll();
    this.refreshNotices();
  }
  openMarket(access?: MarketAccess): void {
    this.market?.open(access);
    this.sold.view();
    this.refreshNotices();
  }
  closeMarket(): void {
    if(!this.market?.isOpen)return;
    this.host.querySelector<HTMLDialogElement>("dialog.world-market[open]")?.close();
  }
  private refreshNotices(): void {
    const sold = this.market ? this.sold.unseen : 0, news = this.newsRead.unread ?? 0;
    this.buttonBadges.set({ reward: this.rewards, market: sold, mail: this.mailPending, news });
    this.touchBar?.setMarketSold(sold);
    this.touchBar?.setNews(news);
  }
  private mailboxSend?: (action: MailboxAction) => boolean;
  private mailboxTimer?: ReturnType<typeof setInterval>;
  private lastMail?: number;
  private mailPending = 0;
  setMailbox(state: MailboxState, send: (action: MailboxAction) => boolean): void {
    this.mailboxSend = send;
    if (this.lastMail !== undefined && state.latest > this.lastMail) this.askSales = true;
    this.mailbox ??= new MailboxWindow(this.host, action => this.mailboxSend?.(action) ?? false, (text, good) => this.notice(text, good ? "good" : "warn"));
    if ((this.lastMail === undefined || state.latest > this.lastMail) && state.unread > 0) this.notice("มีจดหมายใหม่ · เปิดจดหมายเพื่อดูรายละเอียด", "info");
    this.lastMail = state.latest;
    this.mailPending = state.pending;
    this.market?.setMailPending(state.pending);
    this.touchBar?.setMailPending(state.pending);
    this.mailbox.update(state);
    const hit = this.shortcuts.el.querySelector<HTMLElement>("[data-mailbox]");
    if (hit) {
      if (hit.dataset.locked) { delete hit.dataset.locked; this.staticDirty = true; }
      hit.title = `จดหมาย · ยังไม่อ่าน ${state.unread}`;
      hit.setAttribute("aria-label", hit.title);
    }
    // ตลาดเปิดอยู่ = รอปิดก่อน (รอบ summary ถัดไป) ตัวกรองที่เลือกไว้คงเดิม
    if (this.askSales && this.market && !this.market.isOpen && this.marketFilter && this.marketSend?.({ action: "list", filter: this.marketFilter })) this.askSales = false;
    this.refreshNotices();
    // Low-frequency summary catches delivery written by the operator on another process.
    this.mailboxTimer ??= setInterval(() => this.mailboxSend?.({ action: "summary" }), 15000);
  }
  setPartyBuff(online: number): void {
    this.boosts.party(online);
  }
  /** (G4.62) บัฟพักในเมือง · 0, 0 = ไม่ได้อยู่ในเมือง */
  setTownRest(maxHp: number, maxMp: number): void {
    this.boosts.rest(maxHp, maxMp);
  }
  private dailySend?: (action: DailyRewardAction) => boolean;
  setBoosts(state:import("@upclass/shared/boosts.ts").BoostState,claim:()=>void,refresh:()=>void,dailySend?:(action:DailyRewardAction)=>boolean){
    if (state.daily && dailySend) {
      this.dailySend = dailySend;
      this.dailyRewards ??= new DailyRewardWindow(this.host, () => this.dailySend?.("dailyClaim") ?? false, () => { this.dailySend?.("dailyStatus"); });
      this.dailyRewards.update(state.daily);
    } else {
      this.dailyRewards?.destroy();
      this.dailyRewards = undefined;
    }
    this.boosts.update(state, state.claimed ? ()=>this.notice("รับชุดบัฟไปแล้ว · เปิดกระเป๋าเพื่อเลือกใช้","info") : claim,refresh, this.dailyRewards ? () => this.dailyRewards?.open() : undefined);
    const gift = this.shortcuts.el.querySelector<HTMLElement>(".ahud-hit");
    if(gift?.dataset.locked){delete gift.dataset.locked;this.staticDirty=true}
    if (gift && state.daily) {
      gift.dataset.dailyReady = String(state.daily.claimDay !== null);
      gift.title = state.daily.claimDay ? "รางวัลล็อกอินรายวัน · พร้อมรับ" : "รางวัลล็อกอินรายวัน · รับแล้ววันนี้";
    } else if (gift) delete gift.dataset.dailyReady;
    this.rewards = rewardsReady(state);
    clearTimeout(this.dailyAsk);
    if (state.daily?.claimDay === null && dailySend) this.dailyAsk = setTimeout(() => this.dailySend?.("dailyStatus"), dailyAskIn(state.daily.nextResetAt));
    // มือถือ: ปุ่มรางวัลอยู่ในแถวบัฟ (สร้างใหม่ทุกครั้งที่บัฟเปลี่ยน)
    const daily = this.boosts.row.querySelector<HTMLElement>(".boost-daily");
    if (daily && this.rewards) ButtonBadges.on(daily, "reward").textContent = String(this.rewards);
    this.refreshNotices();
  }
  private readonly shortcuts: CanvasPanel;
  private readonly hotbar: CanvasPanel;
  private readonly menu: CanvasPanel;
  private readonly chatAnchor: HTMLDivElement;
  /** (แชมป์ G11.4) แชต A ตามภาพ G11.13 · ฉากต่อกับเซิร์ฟเวอร์ผ่าน scenes/chat-control.ts */
  readonly chat: ChatPanel;
  /** (G15.36) แถวเก็บของเหนือแชต · ตามความสูงแชตจริง (ย่อหรือซ่อนแล้วแถวเลื่อนลงตาม) */
  private readonly lootFeed: LootFeed;
  private readonly chatSize: ResizeObserver;
  private boostSize?: ResizeObserver;
  private chatH: number = CHAT_A.h;
  private readonly guardStatus: HTMLDivElement;
  private readonly guardIcon: HTMLImageElement;
  private readonly tip: HTMLDivElement;
  private readonly rail: HTMLDivElement;
  private readonly mini: HTMLDivElement;
  private readonly miniName: HTMLSpanElement;
  private readonly miniCanvas: HTMLCanvasElement;
  private readonly miniCtx: CanvasRenderingContext2D;
  private readonly zoomInBtn: HTMLButtonElement;
  private readonly zoomOutBtn: HTMLButtonElement;
  /**
   * ตัวติดตามภารกิจ (tracker.png v71) อยู่ใต้มินิแมป · แตะ = เปิดรายการภารกิจอ่านอย่างเดียว
   * (แชมป์ G10.67) เควสละหนึ่งกล่อง ปุ่มนำทางอยู่ในกล่องของเควสนั้น (แตะกล่อง = เปิดสมุดเควส · กดปุ่ม = นำทางของเควสนั้น)
   */
  private readonly questList: HTMLDivElement;
  private trackerHandler: (() => void) | undefined;
  private menuHandler: ((id: HudMenuId) => void) | undefined;
  private questKey = "";
  /** ปุ่มของแต่ละกล่องตามลำดับ · อัปเดตทุกครั้งที่ฉากส่งรายการ ปุ่มที่กดอ่านค่าล่าสุดนี้ */
  private questGuides: (QuestGuide | undefined)[] = [];
  /** (G10.67) ที่ว่างใต้มินิแมปถึงปุ่มเมนู (หน่วย HUD) · ไม่พอ = กล่องล่างซ่อนข้อความยาว */
  private questSpace = Infinity;
  /** false = ในเมือง ช่องโจมตีจางลง (Dash ยังใช้ได้) */
  private combat = true;
  private readonly noticeBox: HTMLDivElement;
  /** (G15.56) ลำดับข้อความแจ้งบนมือถือ */
  private noticeSeq = 0;
  /** (G8.37) ชั้นของข้อความกลางบน ถัดจาก HUD (ข้อความใน HUD ขึ้นเหนือหน้าต่างไม่ได้ เพราะ HUD เป็นชั้น z 1 ของตัวเอง) */
  private readonly noticeLayer: HTMLDivElement;
  private readonly overlay: HTMLDivElement;
  private readonly overlayText: HTMLDivElement;
  private readonly overlayHint: HTMLElement;
  /** (ลูกทีม ก รอบ 19) ปุ่มในกล่องสถานะ เช่น "ลองอีกครั้ง" หลังเข้าห้องหมดเวลาติดกัน */
  private readonly overlayButton: HTMLButtonElement;
  private overlayAction: (() => void) | undefined;
  private readonly help: HTMLDivElement;
  private readonly perf: HTMLDivElement;
  /** (รอบ 11) กระเป๋า + ร้านแบบ D2 หน้าต่างเดียว: เปิดจากเมนูเป็นกระเป๋า เปิดที่ร้านเป็นกระเป๋า + ร้าน + ตะกร้า */
  private readonly shopD2: D2Shop;
  /** (รอบ 12) ตัวละคร + กระเป๋า V88 ที่เปิดจากเมนู · ในร้านยังใช้กระเป๋า D2 */
  private readonly v88: V88Windows;
  /** (G15.25 G15.26 ทีม G) รูปโปรไฟล์กดเปิดหน้าตัวละคร + ป้ายแต้มสเตตัส (รูป) และแต้มสกิล (ปุ่มสกิล) */
  private readonly badges: HudBadges;
  private readonly buttonBadges: ButtonBadges;
  private readonly friendBadge: HTMLElement;
  private friendRequests = 0;
  private readonly guildBadge: HTMLElement;
  private guildRequests = 0;
  private points?: { statPoints?: number; skillPoints?: number };
  private readonly settingsWindow: SettingsWindow;
  /** (G4.6) ผังสกิลจากปุ่มสกิลในเมนู */
  private readonly skillWindow: SkillWindow;
  /** ขนาด HUD: ?hud= ในลิงก์ (ทดสอบ) > ค่าที่บันทึกในเครื่อง > 85 */
  private percent: number;
  private readonly offPercent: (() => void) | undefined;
  private readonly images: { icons?: CanvasImageSource; hero?: CanvasImageSource; slotEmpty?: CanvasImageSource; slotDisabled?: CanvasImageSource; lock?: CanvasImageSource; patchNote?: CanvasImageSource; discord?: CanvasImageSource; friends?: CanvasImageSource } = {};
  /** ภาพแผนที่ทั้งแมพ ตามรหัสแมพ (โหลดครั้งแรกที่เห็นแมพนั้น) */
  private readonly mapImages = new Map<string, MapImage | "loading">();
  private readonly notices: Notice[] = [];
  /** (G4.35) ข้อความที่มาตอนเข้าห้อง รอจอโหลดปิดก่อนจึงแสดง */
  private afterLoading: string | undefined;
  private readonly onSceneEnd = () => this.destroy();

  private readonly health = new HpMotion();
  private stats?: PlayerStats;
  /** มานา Job Lv Job EXP จาก setGrowth · ยังไม่มี = "—" จาง ๆ */
  private growth?: { mp: number; maxMp: number; jobLevel: number; jobExp: number; jobExpToNext: number };
  private statsKey = "";
  /** เงินจาก setWallet (ค่าหลัก) และจากรายการกระเป๋า (ใช้ระหว่างที่ฉากยังไม่เรียก setWallet) */
  private wallet?: number;
  private walletFromBag?: number;
  /** (G7.3) น้ำหนักในกระเป๋าและความจุที่วาดล่าสุด · ยังไม่มีกระเป๋า = ไม่แสดง */
  private load?: number;
  private loadMax = 0;
  private bag: BagLine[] = [];
  private readonly cooldowns: Record<HotbarSlot, CooldownFace> = {
    basic: cooldownFace(0, 0),
    skill1: cooldownFace(0, 0),
  };
  private readonly cooldownWired: Record<HotbarSlot, boolean> = { basic: false, skill1: false };
  private skillReady = true;
  private dash: { readyAtMs: number; cooldownMs: number } | null = null;
  private dashFace: CooldownFace = cooldownFace(0, 0);
  private minimap?: MinimapView;
  private zoom: number = MINI_ZOOM.start;
  private miniPx = 0;
  /** กรอบมุมกล้องที่วาดรอบล่าสุด (หน่วยช่องมินิแมป) ไว้ให้สคริปต์ทดสอบเทียบกับกล้องจริง */
  private miniFrameNow?: { pr: MiniProjection; view?: { x: number; y: number; width: number; height: number }; rect?: MiniRect };
  private perfKey = "";
  private tipSlot = -1;
  private layoutNow?: HudLayout;
  /** (ร้านยารอบ 2) ยาบนช่อง 1–8 ตามปุ่ม (G2.12) · ลากจากกระเป๋า/ช่อง (ui/hotbar-drag.ts) */
  private itemFaces = new Map<string, ItemSlotFace>();
  private itemKeys?: FaceKeys;
  private itemDropHandler: ((drop: { from: string; itemTypeId: string; to: string | undefined }) => void) | undefined;
  private readonly itemDrag: HotbarDrag;
  /** (ลูกทีม ง เฟส 2) สกิลบนช่อง 1–8 ตามปุ่ม · ฉากส่งมาทุกเฟรม (วาดใหม่เมื่อเปลี่ยน) */
  /** ผังสกิลของตัวนี้เป็นของ Archer (growth.skillTree) · ไม่ผูกกับสามศรไล่เงา: เรียนศรตีตราหรือศรฝังเมล็ดก่อนก็เป็น Archer (G5.92) */
  private archerTree = false;
  private volleyIcon?: HTMLImageElement;
  private tempestIcon?: HTMLImageElement;
  private archerRanks:Record<string,number> = {};
  /** (G5.86) ระดับสกิลของผัง Novice (ว่างเมื่อไม่ใช่มือใหม่) · ใช้ในป้ายตอนชี้ช่อง */
  private noviceRanks:Record<string,number> = {};
  /** (G5.128) ระดับสกิลของอาชีพตอนนี้ (ทุกอาชีพ) */
  private skillRanks:Record<string,number> = {};
  private readonly stepStatus: HTMLElement;
  private readonly wingStatus: HTMLElement;
  private readonly rootsStatus: HTMLElement;
  private readonly burstStatus: HTMLElement;
  private archerPress?: (skillId:string) => void;
  onArcherSkill(handler: (skillId:string) => void) { this.archerPress = handler; }
  /** (G2.14) คลิกช่องลัด/กล่อง Shift = ฉากทำเหมือนกดปุ่ม */
  private slotPress?: (key: string) => void;
  onSlotPress(handler: (key: string) => void) { this.slotPress = handler; }
  private skillFaces = new Map<string, SkillSlotFace>();
  private skillKeys?: FaceKeys;
  private skillDropHandler: ((drop: { from: string; skillId: string; to: string | undefined }) => void) | undefined;
  private readonly slotButtons: HTMLButtonElement[] = [];
  private touchPick?: (source: DragSource) => void;

  private statusDirty = true;
  private hotbarDirty = true;
  /** (G2.27) หน้าของแถบ */
  private barPage: BarPage = 0;
  private pageButtons: HTMLButtonElement[] = [];
  private pagePress: ((page: BarPage) => void) | undefined;
  /** (G18.85) ช่องที่วงคูลดาวน์เปลี่ยนอย่างเดียว วาดเฉพาะช่อง · "dash" "basic" หรือปุ่ม 1–8 */
  private readonly hotbarSlotsDirty = new Set<string>();
  /** (G18.85) นับการวาดแถบลัด: full ทั้งแถบ · partial รอบที่วาดเฉพาะช่อง · slots จำนวนช่องที่วาดเฉพาะ */
  private readonly hotbarDraws = { full: 0, partial: 0, slots: 0 };
  private readonly mageSkillAtlases=new Map<string,HTMLImageElement>();
  /** (G5.128) ภาพไอคอนสกิลมาถึงทีหลัง: ปุ่มแตะบนมือถือต้องวาดไอคอนใหม่ด้วย (จอสัมผัสไม่วาดแถบลัด hotbarDraws.full จึงไม่เดิน ปุ่มค้างรูปดาบ) */
  private skillArtLoads = 0;
  private readonly skillArtArrived = (): void => {
    this.hotbarDirty = true;
    this.skillArtLoads++;
  };

  private drawSkillArt(c: CanvasRenderingContext2D, P: Paint, id: string, x: number, y: number): void {
    const sprite=classSkillSprite(id);
    if(sprite) {
      let atlas=this.mageSkillAtlases.get(sprite.src);
      if(!atlas) {
        atlas=new Image();
        atlas.onload=this.skillArtArrived;
        atlas.src=sprite.src;
        this.mageSkillAtlases.set(sprite.src,atlas);
      }
      if(atlas.complete && atlas.naturalWidth) {
        const w=atlas.naturalWidth, h=atlas.naturalHeight, cut=iconCut(sprite);
        const source=atlas;
        P.clip(x+2,y+2,64,64,11,()=>c.drawImage(source,cut.x*w,cut.y*h,cut.w*w,cut.h*h,x+2,y+2,64,64));
        return;
      }
    }
    const skill = archerSkills.find(s=>s.id===id);
    if (skill) {
      const def = skill.codexId;
      const sheet = def==="tempest" ? this.tempestIcon : this.volleyIcon;
      if (sheet?.complete && sheet.naturalWidth) {
        const [sx,sy,sw,sh] = def==="tempest" ? [0,0,sheet.naturalWidth,sheet.naturalHeight] : archerArt[def];
        P.clip(x+4,y+4,60,60,10,()=>c.drawImage(sheet,sx,sy,sw,sh,x+4,y+4,60,60));
      } else paintArrow(c,x+34,y+34,62);
      return;
    }
    const image = this.skillWindow.skillImage(id);
    if (image?.complete && image.naturalWidth) {
      P.clip(x + 2, y + 2, 64, 64, 11, () => c.drawImage(image, x + 2, y + 2, 64, 64));
    } else {
      P.icon(ICON.crossedSwords, x + 34, y + 34, 52);
    }
  }
  private staticDirty = true;
  private miniDirty = true;
  /** (G15.51) จอสัมผัส: กรอบย่อ แถวปุ่มบน เมนูลอย และแชตบรรทัดเดียว · undefined = จอคอม ผังเดิม */
  private touchBar?: TouchHudBar;
  private touchChat?: TouchChat;
  /** (G3.6 แชมป์) แผงฟื้นอัตโนมัติแบบ C · สร้างเมื่อล้มครั้งแรก */
  private reviveCard?: ReviveCard;
  private lastW = 0;
  private lastH = 0;
  private lastDpr = 0;
  private destroyed = false;

  constructor(private readonly scene: Phaser.Scene) {
    ensureHudStyle();
    const fromUrl = new URLSearchParams(location.search).get("hud");
    this.percent = fromUrl !== null ? parseHudPercent(fromUrl) : (savedPercent() ?? HUD_PERCENT.default);
    // (G15.70) ค่าของบัญชีมาช้ากว่าหน้าเกม: ใช้ทันที
    this.offPercent = fromUrl !== null ? undefined : playerStorage.onApplied(HUD_PERCENT_KEY, () => {
      this.percent = savedPercent() ?? HUD_PERCENT.default;
      this.lastW = 0;
    });
    const canvas = scene.game.canvas;
    this.host = canvas?.parentElement ?? document.body;
    this.restoreHostPosition = getComputedStyle(this.host).position === "static";
    if (this.restoreHostPosition) this.host.style.position = "relative";

    this.root = el("div", "ahud", this.host);
    this.patchNotes = new PatchNoteWindow(this.host);

    const touch = touchMode();
    const S = COMPACT_STATUS;
    const statusAnchor: Anchor = touch ? { x: S.x, y: S.y } : V34.status.anchor;
    this.status = new CanvasPanel(this.root, touch ? { x: S.x - 8, y: S.y - 8, w: S.w + 16, h: S.h + 18 } : V34.status.frame, statusAnchor, "status");

    // ปุ่มลัดบน: วาดด้วย canvas ปุ่มโปร่งใสทับ กดแล้วบอกว่ายังไม่เปิด
    this.shortcuts = new CanvasPanel(this.root, V34.shortcuts.frame, V34.shortcuts.anchor, "shortcuts");
    TH.r8.shortcuts.forEach((name, i) => {
      const x = shortcutCenter(i);
      const b = this.shortcuts.hit({ x: x - 28, y: V34.shortcuts.box.top - 2, w: 56, h: V34.shortcuts.labelY + 12 - V34.shortcuts.box.top }, name);
      if (i !== SHORTCUT_ICONS.length && i !== DISCORD_SHORTCUT) b.dataset.locked = name;
      if (i === DISCORD_SHORTCUT) b.dataset.discord = "true";
      if (i === 1) b.dataset.battlePass = "true";
      if (i === 5) b.dataset.mailbox = "true";
      if (i === 4) b.dataset.market = "true";
      b.addEventListener("click", () => {
        if (i === DISCORD_SHORTCUT) openDiscord();
        else if (i === SHORTCUT_ICONS.length) this.openNews();
        else if (i === 1 && this.battlePass) this.battlePass.open();
        else if (i === 5 && !b.dataset.locked) this.mailbox?.open();
        else if (i === 4 && !b.dataset.locked) this.menuHandler?.("market");
        else if (i === 0 && !b.dataset.locked) {
          if (this.dailyRewards) this.dailyRewards.open();
          else this.boosts.gift();
        } else this.locked(name);
      });
    });
    const hits = this.shortcuts.el.querySelectorAll<HTMLElement>(".ahud-hit");
    this.buttonBadges = new ButtonBadges({ reward: hits[0]!, market: hits[4]!, mail: hits[5]!, news: hits[SHORTCUT_ICONS.length]! });

    // ช่องลัด + AUTO
    this.hotbar = new CanvasPanel(this.root, HOTBAR_FRAME, V34.hotbar.anchor, "hotbar");
    const bar = V34.hotbar;
    this.boosts = new BoostStrip(touch ? this.root : this.status.el,
      touch ? undefined : { parent: this.hotbar.el, x: bar.buffs.x + 20 - bar.anchor.x, y: bar.buffs.y - bar.anchor.y });
    keepClickFromGame(this.boosts.row);
    this.guardStatus = el("div","ahud-guard-buff",this.hotbar.el);
    this.guardStatus.hidden = true;
    this.guardStatus.tabIndex = 0;
    this.guardStatus.setAttribute("role","img");
    this.guardStatus.style.left = (1118 - V34.hotbar.anchor.x) + "px";
    this.guardStatus.style.top = (V34.hotbar.buffs.y - V34.hotbar.anchor.y) + "px";
    // (G9.100 ต่อ 2) ไอคอนตั้งโล่ (Warrior) ขอเมื่อรู้ว่าไม่ใช่ผัง Novice หรือตอนขึ้นจอครั้งแรก: เดิม Novice โหลดตั้งแต่เปิดเกม
    this.guardIcon = el("img","",this.guardStatus);
    this.guardIcon.alt = "";
    el("b","",this.guardStatus);
    el("span","ahud-guard-tip",this.guardStatus).setAttribute("role","tooltip");
    keepClickFromGame(this.guardStatus);
    // Only active effects live above the normal eight slots.
    const buffIcon = (id:"wing"|"burst"|"roots"|"step", offset:number) => {
      const status=el("div","ahud-buff",this.hotbar.el);
      status.hidden=true;
      status.tabIndex=0;
      status.dataset.buff=id;
      status.setAttribute("role","img");
      status.style.left=(1118 + offset - V34.hotbar.anchor.x) + "px";
      status.style.top=(V34.hotbar.buffs.y - V34.hotbar.anchor.y) + "px";
      keepClickFromGame(status);
      const art=el("span","as-art",status);
      if(id==="step") art.style.background='url("'+assassinIcons+'") 50% 0 / 500% 300%';
      else setArcherIcon(art,id);
      el("b","",status);
      el("span","ahud-buff-tip",status).setAttribute("role","tooltip");
      return status;
    };
    soulPlayer.bindBuff(...[0,66,132,198,264].map(x=>buffIcon('step',x)));this.stepStatus=buffIcon('step',0);
    this.wingStatus=buffIcon(WING.codexId,0);
    this.burstStatus=buffIcon(BURST.codexId,66);
    this.rootsStatus=buffIcon(ROOTS.codexId,132);
    this.tip = el("div", "ahud-tip", this.hotbar.el);
    this.tip.hidden = true;
    SLOTS.forEach((d, i) => this.makeSlotButton(d, i));
    // (G2.27 เจ้าของสั่ง 30 ธ.ค. 2026) ปุ่มสี่เหลี่ยมเล็กซ้ายสุด: หน้า 1 / หน้า 2
    this.pageButtons = BAR_PAGES.map((page) => {
      const b = this.hotbar.hit(pageBox(page), TH.hotbar.page(page + 1));
      b.dataset.barPage = String(page);
      b.title = TH.hotbar.page(page + 1);
      b.addEventListener("click", () => this.pagePress?.(page));
      return b;
    });
    this.markBarPage();
    const hb = V34.hotbar;
    const auto = this.hotbar.hit(hb.auto, TH.r8.auto);
    this.autoButton = auto;
    auto.dataset.hunt = "toggle";
    auto.setAttribute("aria-pressed", "false");
    auto.setAttribute("aria-label", `เริ่ม AUTO (${MENU_KEYS.auto})`);
    auto.setAttribute("aria-keyshortcuts", MENU_KEYS.auto);
    auto.addEventListener("click", () => this.autoHandler?.(false));
    const g = hb.autoGear;
    const gear = this.hotbar.hit({ x: g.x - g.r, y: g.y - g.r, w: g.r * 2, h: g.r * 2 }, `${TH.r8.auto} · ${TH.r8.menu[7]}`);
    gear.dataset.hunt = "settings";
    gear.addEventListener("click", () => this.autoHandler?.(true));

    // เมนู 4 × 2
    this.menu = new CanvasPanel(this.root, V34.menu.frame, V34.menu.anchor, "menu");
    MENU.forEach((m, i) => {
      const b = this.menu.hit(menuCell(i), m.name);
      b.dataset.menu = m.action;
      const key = m.action === "friends" ? "O" : menuKeyHint(m.action);
      if (key) {
        b.setAttribute("aria-keyshortcuts", key);
        b.title = `${m.name} (${key})`;
      }
      if (m.action === "locked") b.dataset.locked = m.name;
      b.addEventListener("click", () => this.pressMenu(i));
    });
    const friendCell = menuCell(MENU.findIndex(m => m.action === "friends"));
    this.friendBadge = el("b", "ahud-badge", this.menu.el);
    this.friendBadge.dataset.badge = "friends";
    this.friendBadge.setAttribute("aria-hidden", "true");
    this.friendBadge.style.left = `${friendCell.x + friendCell.w - 7 - V34.menu.anchor.x}px`;
    this.friendBadge.style.top = `${friendCell.y + 6 - V34.menu.anchor.y}px`;
    this.friendBadge.hidden = true;
    const guildCell=menuCell(MENU.findIndex(m=>m.action==="guild"));
    this.guildBadge=el("b","ahud-badge",this.menu.el); this.guildBadge.dataset.badge="guild"; this.guildBadge.setAttribute("aria-hidden","true");
    this.guildBadge.style.left=`${guildCell.x+guildCell.w-7-V34.menu.anchor.x}px`; this.guildBadge.style.top=`${guildCell.y+6-V34.menu.anchor.y}px`; this.guildBadge.hidden=true;
    this.badges = new HudBadges({
      portraitHit: (box, label) => this.status.hit(box, label),
      statusLayer: this.status.el,
      statusAnchor,
      menuLayer: this.menu.el,
      menuAnchor: V34.menu.anchor,
      skillCell: menuCell(MENU.findIndex((m) => m.action === "skills")),
      onPortrait: () => this.pressPortrait(),
    });

    // แชท (DOM ยึดมุมซ้ายล่าง)
    this.chatAnchor = el("div", "ahud-anchor ahud-chat-anchor", this.root);
    this.chat = new ChatPanel(this.chatAnchor, () => this.locked(TH.r8.chat));
    this.lootFeed = new LootFeed(this.root, this.chatAnchor);
    this.chatSize = new ResizeObserver(([e]) => {
      this.chatH = e?.borderBoxSize[0]?.blockSize ?? CHAT_A.h;
      this.placeLoot();
    });
    this.chatSize.observe(this.chat.box);

    // มินิแมป A + ตัวติดตามภารกิจ v71
    this.rail = el("div", "ahud-rail", this.root);
    this.mini = el("div", "ahud-mini", this.rail);
    this.mini.hidden = true;
    // Only the +/- controls change zoom. The rest of the minimap is an M shortcut.
    keepClickFromGame(this.mini);
    this.mini.addEventListener("contextmenu", e => { e.preventDefault(); e.stopPropagation(); });
    this.mini.addEventListener("click", e => {
      if (e.button === 0 && !(e.target as Element).closest(".ahud-mini-ctl")) this.pressShortcut("map");
    });
    const title = el("div", "ahud-mini-title", this.mini);
    this.miniName = el("span", "", title);
    const port = el("div", "ahud-mini-port", this.mini);
    this.miniCanvas = el("canvas", "", port);
    this.miniCanvas.title = title.title = "เปิดแผนที่ (M)";
    this.miniCanvas.setAttribute("aria-hidden", "true");
    const miniCtx = this.miniCanvas.getContext("2d", ON_GPU);
    if (!miniCtx) throw new Error("canvas 2D ไม่พร้อม");
    this.miniCtx = miniCtx;
    // (G9.106) การ์ดจอสะดุดแล้วกลับมา: แผงที่วาดเฉพาะตอนค่าเปลี่ยนต้องวาดใหม่ทั้งหมด
    for (const canvas of [this.miniCanvas, ...[this.status, this.shortcuts, this.hotbar, this.menu].map((p) => p.canvas)]) {
      canvas.addEventListener("contextrestored", () => this.graphicsRestored());
    }
    const ctl = el("div", "ahud-mini-ctl", port);
    this.zoomInBtn = this.makeZoomButton(ctl, "+", TH.hud.zoomIn, 1);
    this.zoomOutBtn = this.makeZoomButton(ctl, "−", TH.hud.zoomOut, -1);
    this.refreshZoomButtons();
    // (G10.67) กล่องเควสเรียงใต้มินิแมป สร้างใหม่ใน setQuests
    this.questList = el("div", "ahud-quests", this.rail);
    this.questList.hidden = true;
    if (touch) this.initTouch();

    // (G8.37 แชมป์ ทีม G) ข้อความกลางบนอยู่ชั้นของตัวเองถัดจาก HUD: เหนือหน้าต่างทุกบาน (ร้าน กระเป๋า คราฟต์ เควส คลัง)
    //   ใต้จอโหลดแผนที่ หน้าตั้งชื่อ จอย้ายแมพ หน้าเข้าเกม · ใช้คลาส .ahud เดิม (ฟอนต์ ขนาด --t ไม่รับคลิก) หน้าตาและตำแหน่งเดิม
    //   กล่องที่ต้องตอบเปิดอยู่ = กลับลงชั้น HUD เดิม (orderNotices)
    this.noticeLayer = el("div", "ahud ahud-top", this.host);
    this.noticeBox = el("div", "ahud-notices", this.noticeLayer);
    this.noticeBox.setAttribute("aria-live", "polite");
    this.overlay = el("div", "ahud-overlay", this.root);
    this.overlay.hidden = true;
    const dialog = el("div", "ahud-dialog", this.overlay);
    this.overlayText = el("div", "", dialog);
    this.overlayHint = el("small", "", dialog);
    this.overlayButton = el("button", "ahud-dialog-btn", dialog);
    this.overlayButton.type = "button";
    this.overlayButton.hidden = true;
    this.overlayButton.addEventListener("click", () => this.overlayAction?.());
    this.help = el("div", "ahud-help", this.root);
    this.perf = el("div", "ahud-perf", this.root);

    this.shopD2 = new D2Shop(this.host, {
      showHotbar: (id, overlay) => canAssign("3", id) ? this.itemDrag.showForShop(id, this.hotbar.el, overlay) : undefined,
      nameOf: (id) => ITEM_TYPES[id]?.name ?? id,
      maxStack: (id) => ITEM_TYPES[id]?.maxStack ?? 1,
      notice: (text, tone) => this.notice(text, tone),
    });
    // (ร้านยารอบ 2) ลากยาจากกระเป๋า V88 ไปวางช่อง 1–8 (G2.12) · ของอื่นลากไม่ได้ (คลิกยังเปิดรายละเอียด)
    // (ลูกทีม ง เฟส 2) ตัวลากเดียวกันลากสกิลด้วย: ยาไปทางเดิม (onItemSlotDrop) สกิลไป onSkillSlotDrop
    this.itemDrag = new HotbarDrag(this.root, {
      // (G7.159) หน้าต่างกระเป๋าทับแถบอยู่ (จอมือถือ) = ปล่อยลงกระเป๋า ไม่ใช่ช่องลัดที่มองไม่เห็น
      slotAt: (x, y) => (this.v88.covers(x, y) ? undefined : this.itemSlotAt(x, y)),
      over: (x, y) => !this.v88.covers(x, y) && this.dragOverPage(x, y),
      drop: (src, to) => this.dropOnHotbar(src, to),
      tapped: (src) => { if (src.from !== "bag" || canAssign("3", src.itemTypeId)) this.touchPick?.(src); },
      bag: {
        over: (x, y) => this.v88.dragOver(x, y),
        end: () => this.v88.dragEnd(),
        drop: (stackId, x, y) => { if (this.v88.covers(x, y) || !this.nearHotbar(x, y)) this.v88.dropStack(stackId, x, y); },
        held: (stackId) => this.v88.openHeld(stackId),
      },
      ghostFor: (src, px) => (isItemSource(src) ? undefined : this.skillGhost(src.skillId, px)),
    });
    this.v88 = new V88Windows(this.host, {
      notice: (text, tone) => this.notice(text, tone),
      onItemPointerDown: (e, itemTypeId, stackId) => this.itemDrag.begin(e, { from: "bag", itemTypeId, stackId }),
      dragging: () => this.itemDrag.dragging,
      // (G15.27) หน้าต่างอยู่เหนือกลุ่มแถบลัด (รวมกล่อง Shift / คลิก)
      hotbarTop: () => (this.layoutNow ? this.hotbar.screen({ x: 0, y: HOTBAR_FRAME.y, w: 0, h: 0 }).y : undefined),
    });
    this.skillWindow = new SkillWindow(this.host, {
      getCareerPlayer: () => this.stats,
      beginSkillDrag: (skillId, e) => this.itemDrag.beginSkillDrag(skillId, e),
      onArtLoad: this.skillArtArrived,
    });
    this.settingsWindow = new SettingsWindow(
      this.host,
      () => this.percent,
      (p) => this.setPercent(p),
      undefined,
      { box: BAR_PREVIEW_BOX, paint: (c) => this.paintBar(c) },
      undefined,
      () => this.stats,
    );

    this.images.icons = hudImage(scene, HUD_ASSETS.icons, (img) => this.imageArrived("icons", img));
    this.images.discord = hudImage(scene, { key: "art.discord-hud", url: DISCORD_ICON }, (img) => this.imageArrived("discord", img));
    this.images.patchNote = hudImage(scene, { key: "art.patch-note", url: PATCH_NOTE_ICON }, (img) => this.imageArrived("patchNote", img));
    this.images.friends = hudImage(scene, { key: "art.friends-hud", url: FRIENDS_ICON }, (img) => this.imageArrived("friends", img));
    this.images.hero = hudImage(scene, HUD_ASSETS.hero, (img) => this.imageArrived("hero", img));
    this.images.slotEmpty = hudImage(scene, V95_ART.slotEmpty, (img) => this.imageArrived("slotEmpty", img));
    this.images.slotDisabled = hudImage(scene, V95_ART.slotDisabled, (img) => this.imageArrived("slotDisabled", img));
    this.images.lock = hudImage(scene, V95_ART.lock, (img) => this.imageArrived("lock", img));
    void hudFontsReady().then(() => this.markAllDirty());

    scene.events.once("shutdown", this.onSceneEnd);
    scene.events.once("destroy", this.onSceneEnd);
    if (import.meta.env.DEV) (globalThis as Record<string, unknown>).__upclassHud = this.debug();
  }

  // ---------- HudView ----------

  setConnection(status: LinkStatus, text: string, hint?: string, action?: ConnectionAction): void {
    // ย้ายแมพ: ฉากแสดงจอเปลี่ยนแมพของตัวเอง ไม่ซ้อนกล่องสถานะการเชื่อมต่อ
    const show = status !== "connected" && status !== "transferring";
    this.overlay.hidden = !show;
    this.overlayAction = show ? action?.run : undefined;
    this.overlayButton.hidden = !this.overlayAction;
    if (action) this.overlayButton.textContent = action.label;
    if (!show) return;
    this.overlayText.textContent = text;
    this.overlayHint.textContent = hint ?? "";
    this.overlayHint.hidden = !hint;
  }

  setPlayerStats(s: PlayerStats): void {
    const key = `${s.equipmentClass}|${s.rangedPortrait?.job}|${s.name}|${s.level}|${s.exp}|${s.expToNext}|${Math.round(s.hp)}|${s.maxHp}`;
    if (key === this.statsKey && s.outfitPortrait === this.stats?.outfitPortrait) return;
    this.statsKey = key;
    if (s.rangedPortrait?.job !== this.stats?.rangedPortrait?.job) this.hotbarDirty = true;
    this.health.set(s.hp, s.maxHp, performance.now());
    this.stats = { ...s };
    this.statusDirty = true;
    this.v88.setStats(s);
    this.refreshBadges();
  }

  private guardArt(): void {
    if (!this.guardIcon.getAttribute("src")) this.guardIcon.src = skillArt("warrior.guard")!;
  }

  setGuardStatus(remainingMs:number, defPct:number): void {
    const seconds=Math.ceil(Math.max(0,remainingMs)/1000);
    const key=seconds+"/"+defPct;
    if(this.guardStatus.dataset.time===key) return;
    this.guardStatus.dataset.time=key;
    this.guardStatus.hidden=seconds<=0 || defPct<=0;
    if(this.guardStatus.hidden) return;
    this.guardArt();
    this.guardStatus.querySelector("b")!.textContent=buffTime(seconds*1000);
    this.guardStatus.dataset.expiring=String(seconds<=3);
    const tip=`ตั้งโล่\nDEF +${defPct}%\nเหลือ ${seconds} วินาที`;
    this.guardStatus.setAttribute("aria-label",tip);
    this.guardStatus.querySelector("span")!.textContent=tip;
  }


  setStepStatus(rank:number,activeMs:number) {
    this.buffStatus(this.stepStatus,"ก้าววายุ",rank,activeMs,STEP_DURATION,"เดินและโจมตีเร็วขึ้น "+stepPercent(rank)+"%");
  }

  /** bow = ตัวเราเป็น Archer · (G5.209) อาชีพอื่นได้ความเร็วเดินจากเพื่อนในปาร์ตี้ */
  setWingStatus(rank:number, activeMs:number, bow = true) {
    this.buffStatus(this.wingStatus, WING.name, rank, activeMs, WING_TIME.durationMs,
      (bow ? "ระยะยิงและ" : "") + "ความเร็วเดิน +" + wingPercent(rank) + "%");
  }

  setBurstStatus(rank:number, activeMs:number) {
    this.buffStatus(this.burstStatus, BURST.name, rank, activeMs, burstDurationMs(rank),
      `ยิงปกติ +${FIRE_BURST.basicBonusPct}%\nทุกท่าที่สังหารมอนทำให้ระเบิด\nดาเมจ ${burstPercent(rank)}% · สูงสุด ${FIRE_BURST.targets} ตัว · 1 ครั้ง/วิ`);
  }

  setRootsStatus(rank:number, activeMs:number, shield:number): void {
    this.buffStatus(this.rootsStatus, ROOTS.name, rank, shield>0 ? activeMs : 0, ROOT_GUARD.shieldMs,
      "โล่เหลือ "+shield+" หน่วย\nตรึงได้สูงสุด "+ROOT_GUARD.targets+" ตัว นาน "+ROOT_GUARD.holdMs/1000+" วิ");
  }

  private buffStatus(status:HTMLElement, name:string, rank:number, remaining:number, duration:number, bonus:string) {
    const activeMs=Math.max(0,Math.min(remaining,duration));
    const key=rank + "/" + Math.ceil(activeMs/100) + "/" + bonus;
    if(status.dataset.timer===key) return;
    status.dataset.timer=key;
    status.hidden=!rank || activeMs<=0;
    if(status.hidden) return;
    status.querySelector("b")!.textContent=buffTime(Math.ceil(activeMs/1000)*1000);
    status.dataset.expiring=String(activeMs<=3000);
    status.style.setProperty("--shade",100*(1-activeMs/duration)+"%");
    const tip=name+" Lv. "+rank+"\n"+bonus+"\nเหลือ "+Math.ceil(activeMs/1000)+" วินาที";
    status.setAttribute("aria-label",tip);
    status.querySelector(".ahud-buff-tip")!.textContent=tip;
  }

  /** (G15.32) ปุ่ม "เลือกอาชีพ" ในหน้าตัวละคร · ฉากบอกว่าเปิดหน้าต่างเลือกอาชีพอย่างไร (undefined = ซ่อน) */
  setClassChoice(open: (() => void) | undefined): void {
    this.v88.setClassChoice(open);
  }

  /** (G7.115) จอแรกปิดแล้ว: ภาพพื้นหลังหน้าตัวละคร (glade 700 KB) โหลดตอนว่าง ไม่รอเปิดครั้งแรก */
  arrived(): void {
    this.v88.warmArt();
  }

  setGrowth(g: GrowthView): void {
    if (g.skillsRefunded) this.afterLoading = g.statsRefunded ? TH.v88.bothRefunded(g.skillsRefunded) : TH.v88.skillRefunded(g.skillsRefunded);
    else if (g.statsRefunded) this.afterLoading = g.jobId === "assassin" ? TH.v88.statRefundedAssassin : TH.v88.statRefunded;
    // (G4.4 · แชมป์) หน้าต่างตัวละคร V88 ใช้ทั้งก้อน (MP Job Lv ค่าสเตตัส) · ส่งต่อก่อนเช็กว่า HUD เปลี่ยนไหม
    this.v88.setGrowth(g);
    this.skillWindow.setGrowth(g);
    if (g.skillTree !== "novice") this.guardArt();
    // เซิร์ฟเวอร์เก่าไม่ส่ง skillTree: ดูจากสามศรไล่เงาแบบเดิม
    const archer = g.skillTree === "archer" || (g.skillTree === undefined && !!g.skillRanks?.[VOLLEY.id]);
    this.archerTree = archer;
    this.archerRanks = archer ? (g.skillRanks ?? {}) : {};
    this.noviceRanks = g.skillTree === "novice" ? (g.skillRanks ?? {}) : {};
    this.skillRanks = g.skillRanks ?? {};
    if (archer && !this.volleyIcon) {
      const texture = (file:string) => {
        const img = new Image();
        img.onload = this.skillArtArrived;
        img.src = (import.meta.env?.BASE_URL ?? "/") + "art/archer-skills/" + file;
        return img;
      };
      this.volleyIcon = texture("board.png");
      this.tempestIcon = texture("tempest.svg");
    }
    this.points = { statPoints: g.statPoints, skillPoints: g.skillPoints };
    this.refreshBadges();
    const o = this.growth;
    if (o && o.mp === g.mp && o.maxMp === g.maxMp && o.jobLevel === g.jobLevel && o.jobExp === g.jobExp && o.jobExpToNext === g.jobExpToNext) return;
    this.growth = { mp: g.mp, maxMp: g.maxMp, jobLevel: g.jobLevel, jobExp: g.jobExp, jobExpToNext: g.jobExpToNext };
    this.statusDirty = true;
  }

  setBag(lines: BagLine[], maxSlots?:number): void {
    const coins = coinsInBag(lines, ITEM.coin);
    if (coins !== this.walletFromBag) {
      this.walletFromBag = coins;
      if (this.wallet === undefined) this.statusDirty = true;
    }
    this.bag = lines.map((l) => ({ ...l }));
    const load = bagLoad(lines);
    if (load !== this.load || bagLimit() !== this.loadMax) {
      this.load = load;
      this.loadMax = bagLimit();
      this.statusDirty = true;
      this.touchBar?.setBag(loadTone(load, this.loadMax));
    }
    this.shopD2.setBag(this.bag, this.coins());
    this.v88.setBag(this.bag, this.coins(), maxSlots);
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
    // (G18.85) คลิกวาดเฉพาะกล่องของมัน · skill1 ไม่ได้วาดบนแถบแล้ว (ช่องสกิล 1–8 มาทาง setSkillSlots) จึงไม่วาดใหม่
    if (slot === "basic") this.hotbarSlotsDirty.add("basic");
  }

  /** (ร้านยารอบ 2) หน้าช่องยา 1–8 · วาดใหม่เมื่อเปลี่ยน (คูลดาวน์เปลี่ยนทุกเฟรมระหว่างนับ) */
  setItemSlots(faces: ItemSlotFace[]): void {
    // (G18.85) ยา จำนวน หรือจางเปลี่ยน = วาดทั้งแถบ · วงคูลดาวน์ขยับอย่างเดียว = วาดเฉพาะช่องนั้น
    const keys = slotFaceKeys(faces, (f) => `${f.key}|${f.itemTypeId}|${f.count}|${f.dim ? 1 : 0}`);
    const change = hotbarChange(this.itemKeys, keys);
    if (change === "same") return;
    this.itemKeys = keys;
    this.itemFaces = new Map(faces.map((f) => [f.key, f]));
    if (change === "full") this.hotbarDirty = true;
    else this.ringsMoved(change);
  }

  /** (G2.27) วงคูลดาวน์ของช่องบนหน้าที่เปิดอยู่เท่านั้นที่ต้องวาด */
  private ringsMoved(slots: readonly string[]): void {
    for (const k of slots) if (barPageOf(k) === this.barPage) this.hotbarSlotsDirty.add(barKeyOf(k));
  }

  /** (G2.27) หน้าของแถบที่เปิดอยู่ · ฉากเป็นเจ้าของ (HotbarItems.page) */
  setBarPage(page: BarPage): void {
    if (page === this.barPage) return;
    this.barPage = page;
    SLOTS.forEach((d, i) => {
      if (d.kind === "slot") this.slotButtons[i]!.dataset.key = this.slotOf(d);
    });
    this.markBarPage();
    this.hideTip(this.tipSlot);
    this.labelSlots();
    this.hotbarDirty = true;
  }

  onBarPage(handler: (page: BarPage) => void): void {
    this.pagePress = handler;
  }

  private markBarPage(): void {
    this.pageButtons.forEach((b, page) => b.setAttribute("aria-pressed", String(page === this.barPage)));
  }

  /** ช่องจริงของปุ่มนี้บนหน้าที่เปิดอยู่ */
  private slotOf(d: SlotDef): string {
    return barSlot(this.barPage, d.key as BarKey);
  }

  private skillOn(d: SlotDef): SkillSlotFace | undefined {
    return this.skillFaces.get(this.slotOf(d));
  }

  private itemOn(d: SlotDef): ItemSlotFace | undefined {
    return this.itemFaces.get(this.slotOf(d));
  }

  onItemSlotDrop(handler: (drop: { from: string; itemTypeId: string; to: string | undefined }) => void): void {
    this.itemDropHandler = handler;
  }

  /** (ลูกทีม ง เฟส 2) หน้าช่องสกิล 1–8 · วาดใหม่เมื่อเปลี่ยน (คูลดาวน์เปลี่ยนทุกเฟรมระหว่างนับ) */
  setSkillSlots(faces: SkillSlotFace[]): void {
    // (G18.85) สกิล ระดับ หรือจางเปลี่ยน = วาดทั้งแถบ (และป้ายปุ่มอ่านออกเสียง) · วงคูลดาวน์ขยับอย่างเดียว = วาดเฉพาะช่องนั้น
    const keys = slotFaceKeys(faces, (f) => `${f.key}|${f.skillId}|${this.archerRanks[f.skillId] ?? 0}|${f.dim ? 1 : 0}`);
    const change = hotbarChange(this.skillKeys, keys);
    if (change === "same") return;
    this.skillKeys = keys;
    this.skillFaces = new Map(faces.map((f) => [f.key, f]));
    if (change !== "full") {
      this.ringsMoved(change);
      return;
    }
    this.labelSlots();
    this.hotbarDirty = true;
  }

  private labelSlots(): void {
    if (this.archerTree) SLOTS.forEach((slot,i) => {
      if (slot.kind!=="slot") return;
      const face = this.skillOn(slot);
      const label = face ? `${face.name} Lv. ${this.archerRanks[face.skillId] ?? 0} · ${slot.key}` : `${slot.name} · ${slot.hint}`;
      this.slotButtons[i]?.setAttribute("aria-label",label);
    });
  }

  onSkillSlotDrop(handler: (drop: { from: string; skillId: string; to: string | undefined }) => void): void {
    this.skillDropHandler = handler;
  }

  /**
   * (ลูกทีม ง เฟส 2) API ให้หน้าต่างสกิล (ทีม ค): เรียกจาก pointerdown บนสกิล · ลากไปวางช่อง 1–8
   * ผลการวางมาทาง onSkillSlotDrop { from: "skill", skillId, to } · ฉากตัดสินว่าวางได้ไหมและบอกผู้เล่น
   */
  beginSkillDrag(skillId: string, e: PointerEvent): void {
    this.itemDrag.beginSkillDrag(skillId, e);
  }

  setDash(s: { readyAtMs: number; cooldownMs: number } | null): void {
    this.dash = s && Number.isFinite(s.readyAtMs) && s.cooldownMs > 0 ? { readyAtMs: s.readyAtMs, cooldownMs: s.cooldownMs } : null;
    this.refreshDash(performance.now());
  }

  setWallet(coins: number): void {
    if (coins === this.wallet) return;
    this.wallet = coins;
    this.statusDirty = true;
    this.shopD2.setBag(this.bag, this.coins());
    this.v88.setBag(this.bag, this.coins());
  }

  setMinimap(view: MinimapView): void {
    this.minimap = view;
    // Keep east gates and their signs visible at the camera boundary. Controls still work at full opacity.
    this.rail.classList.toggle("ahud-near-gate", railCoversGate(MAP_LAYOUTS[view.mapId], view.self));
    const name = view.mapName.trim() || TH.hud.mapFallback;
    if (this.miniName.textContent !== name) this.miniName.textContent = name;
    this.mini.hidden = false;
    this.miniDirty = true;
  }

  setCombatAvailable(available: boolean): void {
    if (available === this.combat) return;
    this.combat = available;
    for(const status of [this.stepStatus,this.wingStatus,this.burstStatus,this.rootsStatus]) {
      if(!available) status.hidden=true;
      delete status.dataset.timer;
    }
    this.hotbarDirty = true;
  }

  setQuests(lines: QuestLine[]): void {
    // (G10.67) ตัวกดของปุ่มเปลี่ยนทุกเฟรมได้ (ฉากสร้างใหม่) จึงเก็บล่าสุดไว้ก่อนเทียบคีย์
    this.questGuides = lines.map((l) => l.guide);
    const key = questBoxKey(lines);
    if (key === this.questKey) return;
    this.questKey = key;
    if (lines.length === 0) {
      this.questList.hidden = true;
      this.questList.replaceChildren();
      this.placeNotices();
      return;
    }
    // (G10.67) เควสละกล่อง (quest-boxes.ts): แตะกล่อง = เปิดสมุดเควส · ปุ่มในกล่อง = ปุ่มของเควสนั้น
    const act = { open: () => this.trackerHandler?.(), press: (i: number) => this.questGuides[i]?.onPress() };
    this.questList.replaceChildren(...lines.map((q, i) => questBox(q, i, act)));
    this.questList.hidden = false;
    // (G15.56) มือถือ: งานที่ทำครั้งเดียว (0 / 1) ไม่ต้องมีเลข ที่ว่างให้ข้อความเต็ม
    if (this.touchBar) lines.forEach((q, i) => { if (q.goal === 1 && !q.completed) this.questList.children[i]?.querySelector(".ahud-tracker-line b")?.remove(); });
    this.fitQuests();
    this.placeNotices();
  }

  /** (G10.67) ที่ว่างใต้มินิแมปไม่พอ: กล่องล่างซ่อนข้อความยาวก่อน กล่องที่นำทางอยู่ซ่อนท้ายสุด (quest-fit.ts) */
  private fitQuests(): void {
    const boxes = [...this.questList.children] as HTMLElement[];
    const short = questShort(
      boxes.map((b) => ({ about: !!b.querySelector(".ahud-quest-about"), walking: b.classList.contains("walking") })),
      this.questSpace,
    );
    boxes.forEach((b, i) => b.classList.toggle("short", short[i] ?? false));
    if (!this.touchBar) return;
    for (const go of this.questList.querySelectorAll<HTMLElement>(".ahud-quest-go")) if (!go.childElementCount) this.keepNames(go, go.textContent ?? "");
    // (G15.56) มือถือ: ข้อความยาวกว่าหนึ่งบรรทัด = ใช้สองบรรทัดแทนที่ชื่อเควส ไม่ตัดคำ
    for (const b of boxes) {
      b.classList.remove("long");
      const row = b.querySelector<HTMLElement>(".ahud-tracker-line>span,.ahud-quest-parts");
      if (!row) continue;
      const line = document.createRange();
      line.selectNodeContents(row);
      if (line.getBoundingClientRect().width <= row.getBoundingClientRect().width + 0.1) continue;
      b.classList.add("long");
      const words = row.matches(".ahud-quest-parts") ? row.querySelector<HTMLElement>(".now") : row;
      if (words && !words.childElementCount) this.keepNames(words, words.textContent ?? "");
    }
  }

  onTrackerOpen(handler: () => void): void {
    this.trackerHandler = handler;
  }

  bagOpen(): boolean {
    return this.v88.isOpen;
  }

  openBag(): void {
    if (this.v88.isOpen) return;
    const i = MENU.findIndex((m) => m.action === "bag");
    if (i >= 0) this.pressMenu(i);
  }

  private readonly autoButton: HTMLElement;
  private autoHandler?: (settings: boolean) => void;
  private hunting = false;
  onAuto(handler: (settings: boolean) => void) { this.autoHandler = handler; }

  setAuto(running: boolean) {
    this.hunting = running;
    this.autoButton.setAttribute("aria-pressed", String(running));
    this.autoButton.setAttribute("aria-label", `${running ? "หยุด AUTO" : "เริ่ม AUTO"} (${MENU_KEYS.auto})`);
    this.hotbarDirty = true;
  }

  onMenu(handler: (id: HudMenuId) => void): void {
    this.menuHandler = handler;
  }

  addChat(line: ChatLine): void {
    if (this.destroyed) return;
    const fresh = this.chat.add(line);
    // (G15.55) มือถือ: แชตเหลือไอคอน นับข้อความของคนอื่นที่ยังไม่อ่าน
    if (fresh && this.touchChat && countsUnread(line, this.chat.selfId, (id) => this.chat.isBlocked(id))) this.touchChat.unread();
  }

  /** ร้าน D2: ปุ่มยืนยันเรียก ShopActions ที่ฉากตั้งไว้ (onSell เดิมไม่ใช้แล้ว ฉากส่งขายแบบเดิมเองถ้าเซิร์ฟเวอร์ยังไม่รองรับตะกร้า) */
  openShop(view: ShopView, _onSell?: (itemTypeId: string, qty: number) => void, onClose?: () => void): void {
    this.settingsWindow.close();
    this.v88.close();
    this.skillWindow.close();
    this.shopD2.openShop(view, onClose);
  }

  updateShop(view: ShopView): void {
    this.shopD2.updateShop(view);
  }

  closeShop(): void {
    if (this.shopD2.shopOpen) this.shopD2.close();
  }

  setShopActions(actions: ShopActions): void {
    this.shopD2.setActions(actions);
    this.v88.setActions(actions);
    this.skillWindow.setActions(actions);
  }

  setFashion(settings: import("@upclass/shared/fashion.ts").FashionSettings): void { this.v88.setFashion(settings); }
  setEquipped(lines: EquippedLine[]): void {
    this.v88.setEquipped(lines);
  }

  setLockAvailable(available: boolean): void {
    this.shopD2.setLockAvailable(available);
    this.v88.setLockAvailable(available);
  }

  /** (G4.4 · แชมป์) ผลคำขอลงแต้ม → หน้าต่าง V88 / ผังสกิล เลิกรอ */
  growthOutcome(o: GrowthOutcome): void {
    this.v88.growthOutcome(o);
    this.skillWindow.growthOutcome(o);
  }

  /** (G5.128 G4.47) Mage และ Cleric มีผังของตัวเอง ฉากเปิดให้ ทั้งจากเมนูและจากครูนาเดีย */
  private get sceneBoard(): boolean {
    const face = this.stats?.rangedPortrait?.job;
    return skillBoardOf(this.stats?.equipmentClass) !== "hud" || face === "Mage" || face === "Cleric";
  }

  /** (G4.41) */
  openSkillReset(): void {
    this.settingsWindow.close();
    this.shopD2.close();
    this.v88.close();
    if (this.sceneBoard) return;
    this.skillWindow.openReset(this.stats?.equipmentClass === "archer" || this.stats?.rangedPortrait?.job === "Archer");
  }

  shopOutcome(o: ShopOutcome): void {
    this.shopD2.outcome(o);
    this.v88.outcome(o);
  }

  windowOpen(): boolean {
    return this.shopD2.isOpen || this.v88.isOpen || this.settingsWindow.isOpen || this.skillWindow.isOpen || !!this.mailbox?.isOpen || !!this.market?.isOpen || !!this.battlePass?.isOpen;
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

  notice(said: string, tone: NoticeTone, ms: number = TUNING.noticeMs): void {
    if (this.destroyed) return;
    const text = tapWords(said);
    const now = this.scene.time.now;
    // ข้อความเดิมที่ยังแสดงอยู่ ต่อเวลาแทนการซ้อนเพิ่ม · (G15.39) เรื่องเดียวกันคนละคำ (อยู่ไกลเกินไป) = แถวเดิมเปลี่ยนคำ
    const family = noticeFamily(text);
    const same = this.notices.find((n) => noticeFamily(n.text) === family);
    if (same) {
      if (same.text !== text) {
        same.text = text;
        same.el.textContent = text;
        this.keepNames(same.el, text);
        same.el.className = `ahud-notice ${tone}`;
      }
      same.until = now + ms;
      same.el.style.opacity = "1";
      if (this.touchBar) same.el.style.order = String(-++this.noticeSeq);
      this.orderNotices();
      return;
    }
    // (G15.56) มือถือ: กล่องเควสบนจอบอกเรื่องเดียวกันอยู่แล้ว ไม่ต้องบอกซ้ำ
    if (this.touchBar && this.questSpeaks(text)) return;
    if (this.touchBar) this.placeNotices();
    const node = el("div", `ahud-notice ${tone}`, this.noticeBox);
    node.textContent = text;
    this.keepNames(node, text);
    this.notices.push({ el: node, text, until: now + ms });
    // ใหม่สุดอยู่บน · แถวเก่าที่สูงไม่พอหลบไปเอง (ui/mobile.css) และกลับมาเมื่อมีที่
    if (this.touchBar) node.style.order = String(-++this.noticeSeq);
    while (this.notices.length > (this.touchBar ? TOUCH_NOTICES : MAX_NOTICES)) this.notices.shift()?.el.remove();
    this.orderNotices();
  }

  /** (G15.56) มือถือ: แถวแคบ ชื่อคน มอน และที่ไม่ถูกตัดกลางบรรทัด (phoneRuns) · จอคอมข้อความเดิม */
  private keepNames(node: HTMLElement, text: string): void {
    if (!this.touchBar) return;
    node.replaceChildren(...phoneRuns(text).map((r) => {
      if (!r.keep) return document.createTextNode(r.text);
      const name = document.createElement("span");
      name.className = "keep";
      name.textContent = r.text;
      return name;
    }));
  }

  /** (G15.36) เก็บของสำเร็จ: แถวเล็กเหนือแชต สีตามระดับของ */
  loot(pick: LootPick): void {
    if (this.destroyed) return;
    this.placeLoot();
    this.lootFeed.add(pick, performance.now());
  }

  private placeLoot(): void {
    const L = this.layoutNow;
    if (!L) return;
    if (this.touchBar) {
      const { loot } = this.touchLayout();
      this.lootFeed.place({ left: Math.round(loot.x), bottom: Math.round(loot.y + loot.h), width: Math.floor(loot.w), max: TOUCH_LOOT.rows }, this.lastH);
      return;
    }
    // กรอบปาร์ตี้อยู่นอก HUD (ui/party-ui.ts) อ่านกล่องจริงบนจอ
    const party = this.host.querySelector(".pty-hud:not([hidden])")?.getBoundingClientRect();
    const host = party && this.host.getBoundingClientRect();
    const chat = { x: Math.round(L.margin), y: L.dockY - this.chatH * L.bottom, w: chatWidth(this.lastW, L) * L.bottom };
    this.lootFeed.place(lootPlace(chat, L.css, party && host && { x: party.x - host.x, y: party.y - host.y, w: party.width, h: party.height }), this.lastH);
  }

  /** (G8.37) กล่องที่ต้องตอบเปิดอยู่ (ยืนยัน ชวนเข้าปาร์ตี้ …): ข้อความลงไปชั้น HUD ใต้หน้าต่าง ไม่ทับกล่องนั้น · ตรวจเฉพาะตอนมีข้อความ */
  private orderNotices(): void {
    this.noticeLayer.classList.toggle("ahud-under", answerBoxOpen(document));
    raiseOverMarket(this.noticeLayer); // (G14.10)
  }

  update(_now: number, width: number, height: number): void {
    if (this.destroyed) return;
    const now = this.scene.time.now;
    if (this.afterLoading && !document.querySelector(LOADING_COVERS)) {
      this.notice(this.afterLoading, "good", IMPORTANT_NOTICE_MS);
      this.afterLoading = undefined;
    }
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
    if (this.notices.length) this.orderNotices();
    this.lootFeed.update(performance.now());
    if (this.dash) this.refreshDash(performance.now());
    const dpr = Math.min(3, globalThis.devicePixelRatio || 1);
    if (width !== this.lastW || height !== this.lastH || dpr !== this.lastDpr) this.layout(width, height, dpr);
    if (this.statusDirty) this.drawStatus();
    if (this.staticDirty) this.drawStatic();
    // (G15.51) จอสัมผัสซ่อนแถบลัดเดิม (ทีม D วาดปุ่มสกิล) จึงไม่วาด
    if (this.touchBar) this.hotbarSlotsDirty.clear();
    else if (this.hotbarDirty) this.drawHotbar();
    else if (this.hotbarSlotsDirty.size) this.drawHotbarSlots();
    if (this.miniDirty) this.drawMinimap();
  }

  /** (G3.6 แชมป์) แผงฟื้นอัตโนมัติแบบ C ใต้ตัวเรา สเกลเดียวกับ HUD (--t ขนาด HUD 75–110%) */
  setRevive(view: ReviveView, anchor: Vec2 | undefined, choose?: (mode: ReviveMode) => void, ask?: () => void): void {
    if (this.destroyed || (!view.show && !this.reviveCard)) return;
    // (G3.8) อยู่เหนือหน้าต่างที่เปิดค้าง (กระเป๋า ร้าน): มีเวลาเลือก 30 วินาที ต้องเห็นปุ่ม
    this.reviveCard ??= new ReviveCard(this.host);
    let lane: CardLane | undefined;
    if (view.show && view.phase === "choose") {
      const { chat, menu } = blockRects(this.lastW, this.lastH, this.percent);
      lane = this.touchBar ? { left: 8, right: this.lastW - 8 } : { left: chat.x + chat.w + 10, right: menu.x - 10 };
    }
    this.reviveCard.update(view, anchor, this.lastW, this.lastH, this.layoutNow?.css ?? 1, lane, choose, ask);
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.reviveCard?.destroy();
    window.removeEventListener("touch-layout", this.onTouchLayout);
    this.touchBar?.destroy();
    holdWindow("menu", false);
    holdWindow("chat", false);
    this.scene.events.off("shutdown", this.onSceneEnd);
    this.scene.events.off("destroy", this.onSceneEnd);
    this.itemDrag.cancel();
    this.shopD2.destroy();
    this.dailyRewards?.destroy();
    this.battlePass?.destroy();
    this.patchNotes.destroy();
    this.mailbox?.destroy();
    this.marketLatest.clear();
    this.market?.destroy();
    clearInterval(this.mailboxTimer);
    clearTimeout(this.dailyAsk);
    this.boosts.destroy();
    this.v88.destroy();
    this.skillWindow.destroy();
    this.settingsWindow.destroy();
    this.offPercent?.();
    this.chatSize.disconnect();
    this.boostSize?.disconnect();
    this.lootFeed.destroy();
    this.chat.destroy();
    this.root.remove();
    this.noticeLayer.remove();
    if (this.restoreHostPosition) this.host.style.position = "";
    const g = globalThis as Record<string, unknown>;
    if (g.__upclassHud && (g.__upclassHud as { owner?: unknown }).owner === this) delete g.__upclassHud;
  }

  // ---------- ปุ่ม ----------

  /** ปุ่มของระบบที่ยังไม่มี: บอกสั้น ๆ ไม่ส่งอะไรออกไป */
  private locked(name: string): void {
    this.notice(TH.r8.locked(name), "info");
  }

  pressShortcut(action: MenuShortcut): void {
    // (G15.30) C = the same as clicking the portrait (its own guards: settings and shops)
    if (action === "character") return this.pressPortrait();
    if (this.settingsWindow.isOpen || (this.shopD2.shopOpen && action !== "bag")) return;
    this.itemDrag.cancel();
    this.pressMenu(MENU.findIndex(m => m.action === action));
  }

  private pressMenu(i: number): void {
    const m = MENU[i];
    if (!m) return;
    this.touchBar?.setOpen(false);
    switch (m.action) {
      case "bag":
        // ร้านเปิดอยู่ = ซ่อน/แสดงบานกระเป๋า D2 ข้างร้าน · ไม่มีร้าน = ตัวละคร + กระเป๋า V88 (รอบ 12 แทนกระเป๋า D2 จากเมนู)
        this.settingsWindow.close();
        if (this.shopD2.shopOpen) {
          this.shopD2.setBag(this.bag, this.coins());
          this.shopD2.toggleBag();
          return;
        }
        this.shopD2.close();
        this.skillWindow.close();
        this.v88.setBag(this.bag, this.coins());
        this.v88.toggle();
        return;
      case "skills":
        // (G5.128) Cleric ใช้ผังของตัวเอง ฉากเปิดให้ (toggleMage541)
        if (this.sceneBoard) {
          this.settingsWindow.close();
          this.shopD2.close();
          this.v88.close();
          this.menuHandler?.("mage-skills");
          return;
        }
        // ผังสกิลกว้างเกือบเต็มจอ: ปิดหน้าต่างอื่นก่อน (ร้านที่เปิดอยู่ปิดด้วย เหมือนตั้งค่า)
        this.settingsWindow.close();
        this.shopD2.close();
        this.v88.close();
        this.skillWindow.toggle(this.stats?.equipmentClass === "archer" || this.stats?.rangedPortrait?.job === "Archer");
        return;
      case "settings":
        if (this.settingsWindow.isOpen) this.settingsWindow.close();
        else {
          this.shopD2.close();
          this.v88.close();
          this.skillWindow.close();
          // ปิดแล้วโฟกัสกลับปุ่มเฟือง (G15.5)
          this.settingsWindow.open(this.menu.el.querySelector<HTMLElement>('.ahud-hit[data-menu="settings"]'));
        }
        return;
      case "quest":
      case "map":
      case "party":
      case "friends":
      case "guild":
      case "storage":
        // เหมือนเดิม: ปิดกระเป๋าจากเมนู ร้านที่เปิดอยู่ไม่ปิด
        if (!this.shopD2.shopOpen) this.shopD2.close();
        this.v88.close();
        this.skillWindow.close();
        this.settingsWindow.close();
        this.menuHandler?.(m.action);
        return;
      default:
        this.locked(m.name);
    }
  }

  /** (G15.26) รูปโปรไฟล์ซ้ายบน: หน้าตัวละคร (สเตตัส ลงแต้ม ของที่สวม) โดยไม่เปิดกระเป๋า · ปิดหน้าต่างใหญ่อื่นเหมือนปุ่มกระเป๋า */
  private pressPortrait(): void {
    if (this.settingsWindow.isOpen || this.shopD2.shopOpen) return;
    this.itemDrag.cancel();
    this.shopD2.close();
    this.skillWindow.close();
    this.v88.toggleCharacter();
  }

  /** (G15.25) ป้ายแต้มจากเซิร์ฟเวอร์ · ทุกอาชีพมีผังสกิลแล้ว ป้ายแต้มสกิลจึงขึ้นทุกอาชีพ (G5.92) */
  setFriendRequests(count: number): void {
    const value = badgeText(count);
    this.friendRequests = count;
    this.friendBadge.textContent = value;
    this.friendBadge.hidden = value === "";
    const button = this.menu.el.querySelector<HTMLButtonElement>('[data-menu="friends"]');
    button?.setAttribute("aria-label", value ? `เพื่อน · คำขอ ${value} รายการ` : "เพื่อน");
    this.touchBar?.setFriendRequests(count);
  }

  setGuildRequests(count:number): void { const value=badgeText(count); this.guildRequests=count; this.guildBadge.textContent=value; this.guildBadge.hidden=!value; this.touchBar?.setGuildRequests(count); }
  private refreshBadges(): void {
    this.badges.set(pointBadges(this.points));
    this.touchBar?.setPoints(this.points?.skillPoints ?? 0);
  }

  /** (G11.12 แชมป์ ทีม E) ขนาด HUD ตอนนี้ ให้กรอบปาร์ตี้ */
  hudPercent(): number {
    return this.percent;
  }

  private setPercent(p: number): void {
    const next = parseHudPercent(String(p));
    try {
      playerStorage.setItem(HUD_PERCENT_KEY, String(next));
    } catch {
      // เก็บไม่ได้ (โหมดส่วนตัว) ใช้ค่านี้เฉพาะรอบนี้
    }
    if (next === this.percent) return;
    this.percent = next;
    this.lastW = 0;
  }

  private coins(): number | undefined {
    return this.wallet ?? this.walletFromBag;
  }

  private refreshDash(nowMs: number): void {
    const d = this.dash;
    const face = d ? cooldownFace(d.readyAtMs - nowMs, d.cooldownMs) : cooldownFace(0, 0);
    if (cooldownKey(face) === cooldownKey(this.dashFace)) return;
    this.dashFace = face;
    this.hotbarSlotsDirty.add("dash");
  }

  // ---------- จัดวาง ----------

  private layout(width: number, height: number, dpr: number): void {
    this.lastW = width;
    this.lastH = height;
    this.lastDpr = dpr;
    const L = hudLayout(width, height, this.percent);
    this.layoutNow = L;
    if (this.touchBar) return this.layoutTouch(L, dpr);
    const m = L.margin;
    this.root.style.setProperty("--t", String(L.css));
    this.noticeLayer.style.setProperty("--t", String(L.css));
    if (this.status.place(m, L.topY, L.canvas, dpr)) this.statusDirty = true;
    if (this.shortcuts.place(L.shortcutsX, m, L.canvas, dpr)) this.staticDirty = true;
    if (this.hotbar.place(width / 2, height - m, L.combat, Math.max(dpr, 1.5))) this.hotbarDirty = true;
    if (this.menu.place(width - m, L.dockY, L.bottom, dpr)) this.staticDirty = true;
    this.chatAnchor.style.transform = `translate(${Math.round(m)}px,${Math.round(L.dockY)}px) scale(${L.bottom})`;
    this.chat.setWidth(chatWidth(width, L));
    this.placeLoot();
    this.rail.style.transform = `translate(${-m}px,${L.topY}px) scale(${L.css})`;
    this.questSpace = questRoom(width, height, this.percent);
    this.fitQuests();
    const miniPx = L.css * dpr;
    if (Math.abs(miniPx - this.miniPx) > 1e-6) {
      this.miniPx = miniPx;
      this.miniCanvas.width = Math.ceil(MINI_PORT.width * miniPx);
      this.miniCanvas.height = Math.ceil(MINI_PORT.height * miniPx);
      this.miniDirty = true;
    }
    // ข้อความแจ้งอยู่กลางบน ใต้แถวปุ่มลัด (จอ 1366 แถวปุ่มลัดเริ่มเกือบกลางจอ)
    const noticeTop = L.stacked ? L.topY + 340 * L.css : m + (V34.shortcuts.labelY + 14 - V34.shortcuts.anchor.y) * L.canvas;
    this.noticeBox.style.top = `${Math.round(noticeTop)}px`;
    this.help.hidden = L.stacked;
    this.perf.hidden = L.stacked;
    // คำแนะนำปุ่มอยู่เหนือแถวบัฟ · ตัวเลขประสิทธิภาพอยู่เหนือเมนูขวาล่าง
    this.tip.style.transformOrigin = "center bottom";
    this.tip.style.transform = `translate(-50%,-100%) scale(${L.bottom / L.combat})`;
    this.help.style.bottom = `${Math.round(m + (V34.hotbar.anchor.y - V34.hotbar.buffs.y) * L.combat + 8)}px`;
    this.perf.style.right = `${m}px`;
    this.perf.style.bottom = `${Math.round(m + (V34.menu.anchor.y - V34.menu.frame.y) * L.bottom + 4)}px`;
    this.staticDirty = true;
    this.v88.relayout();
  }

  // ---------- (G15.51 แชมป์ ทีม C) จอสัมผัส ----------

  private touchLayout() {
    return touchHud(this.lastW, this.lastH, this.percent, touchInsets() ?? NO_INSETS);
  }

  private initTouch(): void {
    this.root.classList.add("touch");
    // กล่องเควสแยกจากมินิแมป: อยู่ใต้กรอบตัวละคร
    this.root.append(this.questList);
    this.questList.classList.add("tch-quests");
    this.menu.el.hidden = true;
    const bar = new TouchHudBar(this.root, {
      bag: () => this.pressShortcut("bag"),
      character: () => this.pressShortcut("character"),
      patchNotes: () => this.openNews(),
      discord: openDiscord,
      battlePass: () => this.battlePass?.open(),
      mailbox: () => this.mailbox?.open(),
      market: () => this.menuHandler?.("market"),
      auto: (settings) => this.autoHandler?.(settings),
      showMenu: (open) => {
        this.menu.el.hidden = !open;
        holdWindow("menu", open);
      },
      folded: (f) => {
        this.root.classList.toggle("fold-quests", f.quests);
        if (!f.quests) this.fitQuests();
        this.root.classList.toggle("fold-mini", f.mini);
        this.placeNotices();
      },
    });
    this.touchBar = bar;
    // (G15.68) ชุดบัฟเปลี่ยนความกว้าง (รับแล้ว ใช้บัฟ หมดเวลา): ข้อความแจ้งขยับตาม
    this.boostSize = new ResizeObserver(() => this.placeNotices());
    this.boostSize.observe(this.boosts.row);
    bar.setFriendRequests(this.friendRequests);
    bar.setGuildRequests(this.guildRequests);
    if (this.mailbox) bar.setMailPending(this.mailPending);
    bar.setMarketAvailable(!!this.market);
    bar.setBattlePassAvailable(!!this.battlePass);
    this.refreshNotices();
    // เมนูอยู่เหนือฉากมืดของเมนู · บัฟออกจากแถบลัดที่ซ่อน
    this.root.append(this.menu.el);
    bar.buffs.append(this.guardStatus, this.wingStatus, this.burstStatus, this.rootsStatus);
    this.touchChat = new TouchChat(this.chat.box, this.chatAnchor);
    this.chat.beforeFocus = () => this.touchChat?.set(true);
    window.addEventListener("touch-layout", this.onTouchLayout);
  }

  private readonly onTouchLayout = (): void => {
    this.lastW = 0;
  };

  private layoutTouch(L: HudLayout, dpr: number): void {
    const T = this.touchLayout();
    this.root.style.setProperty("--t", String(L.css));
    this.root.style.setProperty("--u", String(T.u));
    this.noticeLayer.style.setProperty("--t", String(L.css));
    if (this.status.place(T.status.x, T.status.y, T.statusScale, dpr)) this.statusDirty = true;
    const right = T.minimap.x + T.minimap.w;
    this.rail.style.transform = `translate(${Math.round(right - this.lastW)}px,${Math.round(T.minimap.y)}px) scale(${T.miniScale})`;
    const miniPx = T.miniScale * dpr;
    if (miniPx > 0 && Math.abs(miniPx - this.miniPx) > 1e-6) {
      this.miniPx = miniPx;
      this.miniCanvas.width = Math.ceil(MINI_PORT.width * miniPx);
      this.miniCanvas.height = Math.ceil(MINI_PORT.height * miniPx);
      this.miniDirty = true;
    }
    // (G15.59) จอเล็กมาก: ชิ้นรองที่ที่ไม่พอซ่อนไว้ก่อน
    this.root.classList.toggle("no-mini", T.minimap.w === 0);
    this.root.classList.toggle("no-quests", T.quests.h === 0);
    this.root.classList.toggle("hud-short", T.short);
    // เมนู 4 × 2 เดิม ขยายเท่าที่จอพอ ชิดขวาใต้แถวปุ่ม
    const w = V34.menu.anchor.x - menuCell(0).x, h = V34.menu.anchor.y - menuCell(0).y;
    const { scale, menu, extras } = menuPlace(this.lastW, this.lastH, touchInsets() ?? NO_INSETS, T, w, h);
    if (this.menu.place(right, menu.y + menu.h, scale, dpr)) this.staticDirty = true;
    this.touchBar?.place(T, extras);
    this.touchChat?.place(T.chat);
    this.boosts.touch(T);
    this.shareTouch(T);
    Object.assign(this.questList.style, { left: `${Math.round(T.quests.x)}px`, top: `${Math.round(T.quests.y)}px`, width: `${Math.floor(T.quests.w)}px` });
    this.questSpace = Infinity;
    this.fitQuests();
    this.placeLoot();
    this.placeNotices();
    this.help.hidden = this.perf.hidden = true;
    this.staticDirty = true;
    this.v88.relayout();
  }

  /** (G15.56) ขนาดของชิ้นที่อยู่นอก HUD (แถบมอน ผลหุ่น ข้อความแจ้ง) และป้าย BETA: ส่งเป็นตัวแปร CSS ให้ ui/mobile.css */
  private shareTouch(T: TouchHud): void {
    const px = (v: number) => `${Math.floor(v)}px`;
    const set = (to: HTMLElement, vars: Record<string, string>) => {
      for (const [k, v] of Object.entries(vars)) to.style.setProperty(k, v);
    };
    set(this.host, {
      "--tk": T.k.toFixed(3), "--mpw": px(T.monster.w), "--mph": px(T.monster.h), "--qh": px(T.quests.h + 0.5), "--qf": px(T.questsFight + 0.5),
      "--nfx": px(T.notesFight.x), "--nfy": px(T.notesFight.y), "--nfw": px(T.notesFight.w), "--nfh": px(T.notesFight.h),
      "--spx": px(T.spar.x), "--spy": px(T.spar.y), "--spw": px(T.spar.w), "--sph": px(T.spar.h),
      "--nsx": px(T.notesSpar.x), "--nsy": px(T.notesSpar.y), "--nsw": px(T.notesSpar.w), "--nsh": px(T.notesSpar.h),
    });
    const R = sparResult(T, this.lastW, this.lastH, touchInsets()!);
    set(this.host, { "--srx": px(R.x), "--sry": px(R.y), "--srw": px(R.w), "--srh": px(R.h) });
    set(document.documentElement, { "--beta-x": T.beta.w ? px(T.beta.x) : "-99px", "--beta-y": px(T.beta.y) });
    document.documentElement.dataset.touchHud = "";
  }

  /** (G15.56) มือถือ: ข้อความแจ้งอยู่ใต้กล่องเควสที่เห็นจริง (กล่องเดียว = สูงขึ้นไปอีก) จบเหนือกลางจอเสมอ */
  private placeNotices(): void {
    if (!this.touchBar || !this.lastW) return;
    const T = this.touchLayout();
    let y = T.notes.y;
    if (!T.partyRow && !T.short) {
      const shown = this.questList.hidden || this.touchBar.questsFolded ? 0 : Math.min(this.questList.childElementCount * (44 * T.k + 3), T.quests.h + 3);
      y = Math.min(y, Math.max(T.quests.y + shown, T.buttons.y + T.buttons.h + 2));
    }
    y = Math.ceil(y);
    const s = this.noticeBox.style;
    s.setProperty("--nx", `${Math.floor(T.notes.x)}px`);
    s.setProperty("--ny", `${y}px`);
    s.setProperty("--nh", `${Math.floor(T.notes.y + T.notes.h - y)}px`);
    // (G15.68) ไม่พาดปุ่มรับชุดบัฟหรือไอคอนบัฟ ทั้งตอนปกติ สู้ และประลอง
    const strip = this.boosts.row.getBoundingClientRect();
    const right = this.root.getBoundingClientRect().left + (T.boosts?.right ?? 0);
    const taken = strip.width > 0 ? right - strip.left : 0;
    for (const [name, box] of [["n", { ...T.notes, y, h: T.notes.y + T.notes.h - y }], ["nf", T.notesFight], ["ns", T.notesSpar]] as const) {
      const { w, lines } = noteBeside(T, box, taken);
      s.setProperty(`--${name}w`, `${Math.floor(w)}px`);
      s.setProperty(`--${name}l`, String(lines));
    }
  }

  private questSpeaks(text: string): boolean {
    if (this.questList.hidden || this.touchBar?.questsFolded) return false;
    return [...this.questList.children].some((b) => questSays(b.textContent ?? "", text));
  }

  /** กรอบตัวละครย่อ: รูป ชื่อ Lv HP MP มีเลข · EXP เป็นเส้นบาง · เงินและน้ำหนักดูในกระเป๋า */
  private drawTouchStatus(): void {
    const c = this.status.begin();
    const s = this.stats;
    if (!s) return;
    const P = makePaint(c, this.images.icons);
    const { x, y, w, h } = COMPACT_STATUS;
    P.shell(x, y, w, h, P.grad(y, h, "#275752", "#122e36"), 24);
    P.oval(80, 83, 48, 48, BRASS, DARK, 3);
    P.oval(80, 83, 43, 43, "#658c74", DARK, 2);
    const picture = s.outfitPortrait?.canvas ?? s.rangedPortrait?.canvas;
    if (picture) P.clip(39, 42, 82, 82, 41, () => c.drawImage(picture, 11, 27, 124, 168));
    else if (this.images.hero) { const hero = this.images.hero; P.clip(39, 42, 82, 82, 41, () => c.drawImage(hero, 31, 37, 104, 152)); }
    const lv = `Lv. ${s.level}`;
    P.num(lv, 362, 48, 24, GOLD, "right");
    P.num(P.fit(s.name, 24, 362 - P.measure(lv, 24) - 10 - 138), 138, 48, 24, WHITE, "left");
    const g = this.growth;
    const hp = this.health.sample(performance.now());
    vitalMeter(c, 138, 64, 224, 25, hp.fill, "health", true, hp.trail, hp.flash);
    this.statusDirty = hp.moving;
    P.num(hpText(s.hp, s.maxHp), 250, 76, 22, WHITE, "center", 4);
    const mp = (): void => {
      vitalMeter(c, 138, 92, 224, 25, g ? ratio(g.mp, g.maxMp) : 0, "mana", true);
      P.num(g ? mpText(g.mp, g.maxMp) : "—", 250, 104, 22, WHITE, "center", 4);
    };
    if (g) mp();
    else dim(c, mp);
    P.bar(138, 120, 224, 5, s.expToNext > 0 ? ratio(s.exp, s.expToNext) : 1, "#ffe080", "#e69728");
    P.bar(138, 128, 224, 5, g ? (g.jobExpToNext > 0 ? ratio(g.jobExp, g.jobExpToNext) : 1) : 0, "#e0b9ff", "#a270e8");
  }

  private graphicsRestored(): void {
    if (this.destroyed) return;
    for (const p of [this.status, this.shortcuts, this.hotbar, this.menu]) p.forgetBase();
    this.markAllDirty();
  }

  private markAllDirty(): void {
    this.statusDirty = true;
    this.hotbarDirty = true;
    this.staticDirty = true;
    this.miniDirty = true;
  }

  private imageArrived(which: keyof ArtHud["images"], img: CanvasImageSource): void {
    if (this.destroyed) return;
    this.images[which] = img;
    this.markAllDirty();
  }

  // ---------- ข้อมูลตัวละคร + เงิน (hud32.mjs มุมซ้ายบน + compact.mjs wallet) ----------

  private drawStatus(): void {
    this.statusDirty = false;
    if (this.touchBar) return this.drawTouchStatus();
    const c = this.status.begin();
    const s = this.stats;
    if (!s) return;
    const P = makePaint(c, this.images.icons);
    const { x, y, w, h } = V34.status.shell;
    P.shell(x, y, w, h, P.grad(y, h, "#275752", "#122e36"), 24);
    P.oval(76, 78, 56, 56, BRASS, DARK, 3);
    P.oval(76, 78, 51, 51, "#658c74", DARK, 2);
    const hero = this.images.hero;
    const mage = this.stats?.outfitPortrait?.canvas ?? this.stats?.rangedPortrait?.canvas;
    if (mage) P.clip(27, 29, 98, 98, 49, () => c.drawImage(mage, -6, 12, 148, 200));
    else if (hero) P.clip(27, 29, 98, 98, 49, () => c.drawImage(hero, 18, 23, 124, 182));
    P.sprig(33, 119, 1, 0.86);

    const lv = `Lv. ${s.level}`;
    P.num(lv, 353, 51, 22, GOLD, "right");
    const nameMax = 353 - P.measure(lv, 22) - 12 - 145;
    P.num(P.fit(s.name, 26, nameMax), 145, 51, 26, WHITE, "left");
    P.txt(this.stats?.jobLabel ?? this.stats?.rangedPortrait?.job ?? TH.r8.className, 145, 79, 15, "#cde6d6", "left");
    // (ค่าชั่วคราว รอเจ้าของ) Job Lv / MP / Job EXP ใช้รูปแบบเดียวกับ Lv / HP / Base EXP · ยังไม่มี growth = "—" จาง ๆ
    const g = this.growth;
    if (g) P.num(`${TH.r8.jobLv} ${g.jobLevel}`, 353, 79, 16, "#cde6d6", "right");
    else dim(c, () => P.num(`${TH.r8.jobLv} —`, 353, 79, 16, "#cde6d6", "right"));

    P.num("HP", 145, 105, 14, CREAM);
    const hp = this.health.sample(performance.now());
    vitalMeter(c, 174, 95, 180, 20, hp.fill, "health", true, hp.trail, hp.flash);
    this.statusDirty = hp.moving;
    vitalGem(c, 169, 105, false);
    P.num(hpText(s.hp, s.maxHp), 263, 104, 16, WHITE, "center", 3);
    const mpRow = (): void => {
      P.num("MP", 145, 129, 14, CREAM);
      vitalMeter(c, 174, 119, 180, 20, g ? ratio(g.mp, g.maxMp) : 0, "mana", true);
      vitalGem(c, 169, 129, true);
      P.num(g ? mpText(g.mp, g.maxMp) : "—", 263, 128, 16, WHITE, "center", 3);
    };
    if (g) mpRow();
    else dim(c, mpRow);

    // Base EXP จริง (เปอร์เซ็นต์ทศนิยม 1 ตำแหน่งแบบ V34) · Job EXP ยังไม่มีระบบ
    P.num(TH.r8.baseExp, 46, 157, 14, CREAM, "left");
    P.bar(121, 152, 166, 10, s.expToNext > 0 ? ratio(s.exp, s.expToNext) : 1, "#ffe080", "#e69728");
    P.num(expText(s.exp, s.expToNext), 354, 157, 15, WHITE, "right");
    const jobRow = (): void => {
      P.num(TH.r8.jobExp, 46, 177, 14, CREAM, "left");
      P.bar(121, 172, 166, 10, g ? (g.jobExpToNext > 0 ? ratio(g.jobExp, g.jobExpToNext) : 1) : 0, "#e0b9ff", "#a270e8");
      P.num(g ? expText(g.jobExp, g.jobExpToNext) : "—", 354, 177, 15, WHITE, "right");
    };
    if (g) jobRow();
    else dim(c, jobRow);

    const coins = this.coins();
    if (coins !== undefined) this.drawWallet(P, coins);
  }

  /** แถบเงินรอบ 34: สีเข้ม เหรียญ คำว่าเงิน และยอดสีอ่อน (compact.mjs wallet) */
  private drawWallet(P: Paint, coins: number): void {
    const label = TH.hud.wallet;
    const value = formatCount(coins);
    const { x, y, h } = V34.status.wallet;
    const cy = y + h / 2;
    const w = Math.max(V34.status.wallet.w, 70 + P.measure(label, 16) + 14 + P.measure(value, 20) + 16 - x);
    P.box(x, y, w, h, 12, "#132f32f2", "#6e8274", 1.4);
    P.icon(ICON.coin, 50, cy, 24);
    P.txt(label, 70, cy, 16, "#cde0d6", "left");
    P.num(value, x + w - 16, cy, 20, "#fff5d8", "right");
    // (G7.3 เจ้าของสั่ง) น้ำหนักกระเป๋าข้างเงิน: ถึง 90% สีส้ม เกินความจุสีแดง
    if (this.load === undefined) return;
    const text = loadText(this.load, this.loadMax);
    const lx = x + w + 8;
    const color = { ok: "#fff5d8", near: "#ffc869", over: "#ff9c8f" }[loadTone(this.load, this.loadMax)];
    P.box(lx, y, 40 + P.measure(text, 17) + 14, h, 12, "#132f32f2", "#6e8274", 1.4);
    P.icon(ICON.bag, lx + 21, cy, 24);
    P.num(text, lx + 40, cy, 17, color, "left");
  }

  // ---------- ปุ่มลัดบน + เมนูขวาล่าง (ไม่เปลี่ยนตามเกม วาดใหม่เมื่อขนาดเปลี่ยน) ----------

  private drawStatic(): void {
    this.staticDirty = false;
    const icons = this.images.icons;
    // hud32.mjs: แถวปุ่มลัด กรอบครีมขอบทอง ชื่อสีขาวขอบเข้ม
    {
      const c = this.shortcuts.begin();
      const P = makePaint(c, icons);
      const sc = V34.shortcuts;
      TH.r8.shortcuts.forEach((name, i) => {
        const x = shortcutCenter(i);
        P.shell(x - sc.box.w / 2, sc.box.top, sc.box.w, sc.box.h, P.grad(sc.box.top, sc.box.h, "#fff1c6", "#e4c48a"), 16);
        const id = SHORTCUT_ICONS[i];
        if (id !== undefined) P.icon(id, x, sc.box.top + 25, 37);
        else if (i === DISCORD_SHORTCUT && this.images.discord) c.drawImage(this.images.discord, x - 22, sc.box.top + (sc.box.h - 44) / 2, 44, 44);
        else if (i === SHORTCUT_ICONS.length && this.images.patchNote) c.drawImage(this.images.patchNote, x - 21, sc.box.top + 4, 42, 42);
        else P.icon(ICON.huntBook, x, sc.box.top + 25, 37);
        const pass = i === 1 && !!this.battlePass;
        P.txt(pass ? "Battle Pass" : name, x, sc.labelY, i === SHORTCUT_ICONS.length || pass ? 11 : i === DISCORD_SHORTCUT ? 13 : 15, WHITE, "center", 4);
      });
      // (G15.16) กุญแจ V95 เฉพาะปุ่มที่ยังไม่เปิด (อ่านจากปุ่มจริง data-locked) · วาดบน canvas จึงไม่บังการกด
      this.shortcuts.el.querySelectorAll<HTMLElement>(".ahud-hit").forEach((b, i) => {
        if (b.dataset.locked) this.drawLock(c, shortcutCenter(i) + 22, sc.box.top + 2);
      });
    }
    // compact.mjs: เมนู 4 × 2 ช่องครีมขอบทองบนฐานเข้ม ไม่มีป้ายตัวเลข (ตัวเลขในแบบเป็นตัวอย่าง)
    {
      const c = this.menu.begin();
      const P = makePaint(c, icons);
      MENU.forEach((m, i) => {
        const { x, y, w, h } = menuCell(i);
        P.box(x, y + 4, w, h, 13, "#102321a8");
        P.box(x, y, w, h, 13, "#153237", "#132426", 2);
        P.box(x + 3, y + 3, w - 6, h - 6, 10, P.grad(y, h, "#fff7db", "#ebce94"), "#e8b45c", 1.5);
        if (m.action === "friends" && this.images.friends) c.drawImage(this.images.friends, x + w / 2 - 21, y + 7, 42, 42);
        else P.icon(m.icon, x + w / 2, y + 28, 42);
        P.txt(m.name, x + w / 2, y + 60, w < 81 ? 15 : 17, INK);
        const key = this.touchBar ? "" : m.action === "friends" ? "O" : menuKeyHint(m.action);
        if (key) P.num(key, x + 14, y + 15, 15, "#493320");
        if (m.action === "locked") this.drawLock(c, x + w - 7, y + 7);
      });
    }
  }

  // ---------- ช่องลัด + AUTO (hud32.mjs กลางล่าง) · เฟส 2: ช่อง 1–8 + กล่อง Shift / คลิก ----------

  private faceFor(d: SlotDef): CooldownFace | undefined {
    if (d.kind === "dash") return this.dashFace;
    if (d.kind === "basic") return this.cooldowns.basic;
    return this.skillOn(d)?.cooldown;
  }

  private drawHotbar(): void {
    this.hotbarDirty = false;
    this.hotbarSlotsDirty.clear();
    this.hotbarDraws.full++;
    const c = this.hotbar.beginWithBase((bc) => this.paintBarShells(makePaint(bc, this.images.icons)));
    const P = makePaint(c, this.images.icons);
    this.paintBarTop(c, P);
    this.paintAuto(c, P);
  }

  /**
   * (G18.85) วงคูลดาวน์ขยับ: วาดเฉพาะกรอบวงของช่องนั้น · คัดลอกฐาน แล้ววาดทุกชิ้นที่ทับกรอบตามลำดับเดิม
   * (ช่อง ช่อใบไม้ AUTO) ภาพจึงเท่ากับวาดทั้งแถบ · ส่วนอื่นของแถบไม่แตะ
   */
  private drawHotbarSlots(): void {
    const base = this.hotbar.baseCanvas();
    if (!base) {
      this.drawHotbar();
      return;
    }
    for (const key of this.hotbarSlotsDirty) {
      const d = SLOTS.find((s) => (s.kind === "slot" ? s.key === key : s.kind === key));
      if (!d) continue;
      const region = ringRegion(d);
      const c = this.hotbar.beginRegion(region, base);
      const P = makePaint(c, this.images.icons);
      this.paintBarTop(c, P, region);
      if (overlaps(AUTO_REACH, region)) this.paintAuto(c, P);
      this.hotbar.endRegion();
      this.hotbarDraws.slots++;
    }
    this.hotbarSlotsDirty.clear();
    this.hotbarDraws.partial++;
  }

  /**
   * (G18.85) ตรวจภาพแถบลัด บน canvas จริงของแถบทั้งหมด (ทางวาดภาพเดียวกัน):
   * partialVsFull = ภาพตอนนี้ (หลังวาดเฉพาะช่อง) เทียบวาดทั้งแถบใหม่ · fullVsOld = วาดทั้งแถบ (ฐานที่คัดลอก) เทียบวิธีเดิม (วาดกรอบและเงาทุกครั้ง)
   * again = วาดทั้งแถบซ้ำ (ต้องได้ภาพเดิม) · ต่างเกิน tol มีภาพซูมของช่องตารางที่ต่างมากสุด · จบด้วยวาดแบบใหม่ทั้งแถบ
   * อ่านพิกเซลจาก canvas: ใช้ในเทสต์เท่านั้น
   */
  private hotbarPixelCheck(tol = 1, scale = 6): { partialVsFull: PixelDiff; fullVsOld: PixelDiff; oldVsOld: PixelDiff; again: PixelDiff; zoom: Record<string, string> } {
    const cv = this.hotbar.canvas;
    const { width, height } = cv;
    // อ่านผ่าน canvas แยก: Chrome ย้าย canvas ที่ถูก getImageData บ่อยไปวาดด้วย CPU (ขอบและเงาต่างจาก GPU)
    // แถบจริงจึงไม่ถูกอ่านตรง ๆ และวาดด้วยทางเดียวกับตอนเล่นเสมอ
    const scratch = document.createElement("canvas");
    scratch.width = width;
    scratch.height = height;
    const sc = scratch.getContext("2d", { willReadFrequently: true })!;
    const read = () => {
      sc.clearRect(0, 0, width, height);
      sc.drawImage(cv, 0, 0);
      return sc.getImageData(0, 0, width, height).data;
    };
    if (this.hotbarDirty) this.drawHotbar();
    else if (this.hotbarSlotsDirty.size) this.drawHotbarSlots();
    const now = read();
    this.drawHotbar();
    const full = read();
    const oc = this.hotbar.begin();
    this.paintAuto(oc, this.paintBar(oc));
    const old = read();
    // วิธีเดิมซ้ำอีกรอบ: ต่างจากตัวเองไหม (ถ้าต่าง = การวาดของเบราว์เซอร์เองไม่คงที่ ไม่ใช่ฐานที่คัดลอก)
    const oc2 = this.hotbar.begin();
    this.paintAuto(oc2, this.paintBar(oc2));
    const old2 = read();
    this.drawHotbar();
    const again = read();
    const result = {
      partialVsFull: diffImages(now, full, width, height, tol),
      fullVsOld: diffImages(full, old, width, height, tol),
      oldVsOld: diffImages(old2, old, width, height, tol),
      again: diffImages(again, full, width, height, tol),
      zoom: {} as Record<string, string>,
    };
    const worst = (d: PixelDiff) => d.cells[0];
    const pv = worst(result.partialVsFull), fo = worst(result.fullVsOld);
    if (pv) result.zoom.partialVsFull = zoomPair(now, full, width, height, pv, scale, 10, tol);
    if (fo) result.zoom.fullVsOld = zoomPair(old, full, width, height, fo, scale, 10, tol);
    return result;
  }

  /** กลุ่ม AUTO ขวาของแถบ (วาดหลังช่องทั้งหมด) */
  private paintAuto(c: CanvasRenderingContext2D, P: Paint): void {
    const hb = V34.hotbar;
    const a = hb.auto;
    const active = this.hunting;
    // Keep the brass edge on standby. Only actual hunting lights the bezel and lamp.
    P.shell(a.x, a.y, a.w, a.h, P.grad(a.y, a.h, active ? "#239658" : "#495464", active ? "#09402f" : "#20212e"), 25);
    c.save();
    if (active) {
      c.shadowColor = "#47ff8a";
      c.shadowBlur = 6;
      c.beginPath();
      c.roundRect(a.x + 3, a.y + 3, a.w - 6, a.h - 6, [23, 5, 23, 5]);
      c.strokeStyle = "#85ffad";
      c.lineWidth = 3;
      c.stroke();
    }
    P.icon(ICON.auto, a.x + 29, a.y + 37, 38);
    P.num(TH.r8.auto, a.x + 91, a.y + 37, 28, active ? "#f1ffcf" : "#fff2d1");
    c.restore();
    P.box(a.x + 21, a.y + 57, 111, 30, 15, active ? "#083624" : "#1a1d29");
    c.save();
    if (active) {
      c.shadowColor = "#43ff87";
      c.shadowBlur = 7;
    }
    P.oval(a.x + 38, a.y + 72, 6, 6, active ? "#7aff97" : "#a8afbd");
    c.restore();
    P.txt(active ? "กำลังล่า" : "เริ่มล่า", a.x + 86, a.y + 72, 19, active ? "#c0ffcb" : "#ece8df", "center");
    P.oval(hb.autoGear.x, hb.autoGear.y, hb.autoGear.r, hb.autoGear.r, CREAM, DARK);
    P.icon(ICON.settings, hb.autoGear.x, hb.autoGear.y, 25);
    // (G2.15) ป้ายปุ่ม Z มุมซ้ายบนของ AUTO แบบเดียวกับป้ายเลขของช่องลัด
    const zw = Math.max(25, P.measure(MENU_KEYS.auto, 18) + 10);
    P.box(a.x - 2, a.y - 5, zw, 24, 6, CREAM, INK);
    P.num(MENU_KEYS.auto, a.x - 2 + zw / 2, a.y + 7, 18, INK);
  }

  /**
   * ฐานแถบลัด + กล่อง Shift / คลิก + ช่อง 1–8 ในพิกัดภาพ 1920 (ไม่รวม AUTO)
   * ใช้ทั้งแถบจริงและตัวอย่างในหน้าตั้งค่า (G15.16) ตัวอย่างวาดลง canvas ของหน้าต่างเอง ไม่มีปุ่ม ไม่รับอินพุต
   */
  paintBar(c: CanvasRenderingContext2D): Paint {
    const P = makePaint(c, this.images.icons);
    this.paintBarShells(P);
    this.paintBarTop(c, P);
    return P;
  }

  /** ฐานแถบ: กรอบใหญ่ + กล่อง Shift / คลิก (ไม่เปลี่ยนตามเกม แถบจริงวาดครั้งเดียวลงชั้นฐาน G18.85) */
  private paintBarShells(P: Paint): void {
    const hb = V34.hotbar;
    P.shell(hb.shell.x, hb.shell.y, hb.shell.w, hb.shell.h, P.grad(hb.shell.y, hb.shell.h, "#28544e", "#13292e"), 24);
    // (เฟส 2) กล่อง Shift / คลิก (V48) ฐานเดียวกับแถบลัด
    const ab = ACTION_BOX;
    P.shell(ab.x, ab.y, ab.w, ab.h, P.grad(ab.y, ab.h, "#28544e", "#13292e"), 16);
  }

  /** ช่องทั้งหมดแล้วช่อใบไม้ · (G18.85) only = วาดเฉพาะชิ้นที่อาจทับกรอบนี้ */
  private paintBarTop(c: CanvasRenderingContext2D, P: Paint, only?: Box): void {
    for (const d of SLOTS) {
      if (only && !overlaps(slotReach(d), only)) continue;
      if (d.kind === "slot") this.drawBarSlot(c, P, d);
      else this.drawActionCell(c, P, d);
    }
    for (const page of BAR_PAGES) if (!only || overlaps(grow(pageBox(page), 4), only)) this.drawPageTab(c, P, page);
    if (!only || overlaps(SPRIG_REACH, only)) P.sprig(454, 1048, 1, 0.87);
  }

  /** (G2.27) ปุ่มหน้า: หน้าที่เปิดอยู่เป็นสีทองตัวเลขเข้ม อีกหน้าเป็นสีเดียวกับกรอบ */
  private drawPageTab(c: CanvasRenderingContext2D, P: Paint, page: BarPage): void {
    const { x, y, w, h } = pageBox(page);
    const on = page === this.barPage;
    c.globalAlpha = 1;
    P.box(x, y, w, h, 8, on ? P.grad(y, h, "#ffe9a6", "#d99f3c") : P.grad(y, h, "#2f5a54", "#152c31"), on ? CREAM : "#a68e69", on ? 2 : 1.4);
    P.num(String(page + 1), x + w / 2, y + h / 2 + 1, 19, on ? INK : "#e6dcc2", "center", on ? 0 : 3);
  }

  /** กุญแจ V95 กึ่งกลางที่ (x, y) ในพิกัดของกลุ่ม · ยังโหลดไม่เสร็จก็ข้าม (โหลดเสร็จวาดใหม่ทั้งหมด) */
  private drawLock(c: CanvasRenderingContext2D, x: number, y: number): void {
    const img = this.images.lock;
    if (!img) return;
    const a = c.globalAlpha;
    c.globalAlpha = 1;
    c.drawImage(img, x - LOCK_SIZE / 2, y - LOCK_SIZE / 2, LOCK_SIZE, LOCK_SIZE);
    c.globalAlpha = a;
  }

  /** สถานะช่องตามแบบ G15.2: ready พร้อมใช้ · cooldown รอคูลดาวน์ · empty ช่องว่าง · town ใช้ในเมืองไม่ได้ */
  private slotState(d: SlotDef): "ready" | "cooldown" | "empty" | "town" {
    if (d.kind === "dash") return this.dashFace.active ? "cooldown" : "ready";
    if (d.kind === "basic") return !this.combat ? "town" : this.cooldowns.basic.active ? "cooldown" : "ready";
    const skill = this.skillOn(d);
    const item = skill ? undefined : this.itemOn(d);
    if (!skill && !item) return "empty";
    if (skill && !this.combat) return "town";
    return (skill ?? item)?.cooldown?.active ? "cooldown" : "ready";
  }

  /** เงาคูลดาวน์แบบเดียวกับช่องลัด (วงกวาดตามเวลาที่เหลือ + ตัวเลข) */
  private drawCooldown(c: CanvasRenderingContext2D, P: Paint, b: Box, face: CooldownFace | undefined, r: number, labelSize: number): void {
    if (!face?.active) return;
    const cx = b.x + b.w / 2;
    const cy = b.y + b.h / 2;
    P.clip(b.x + 1, b.y + 1, b.w - 2, b.h - 2, r, () => {
      c.fillStyle = "#06151f68";
      c.fillRect(b.x, b.y, b.w, b.h);
      c.beginPath();
      c.moveTo(cx, cy);
      // (G18.85) วงตามขั้น (face.ring) ไม่ใช่ตามเวลาตอนวาด: ภาพเดียวกันไม่ว่าจะวาดทั้งแถบหรือเฉพาะช่อง
      c.arc(cx, cy, Math.max(b.w, b.h), -P.pi / 2, -P.pi / 2 + 2 * P.pi * (face.ring ?? face.fraction));
      c.fillStyle = "#030812ae";
      c.fill();
    });
    if (face.label) P.num(face.label, cx, cy + 1, labelSize, WHITE, "center", 5);
  }

  /** ช่อง 1–8: สกิล (ไอคอน V109) หรือยา (ไอคอน V93 + จำนวน) หรือว่าง · ป้ายปุ่มมุมซ้ายบน */
  private drawBarSlot(c: CanvasRenderingContext2D, P: Paint, d: SlotDef): void {
    const { x, y, w, h } = d.box;
    const skill = this.skillOn(d);
    // (ร้านยารอบ 2) ยาที่ผู้เล่นวางไว้: ไอคอน V93 จำนวน (หมดแล้วจาง) เงาคูลดาวน์แบบเดียวกับท่า
    const item = skill ? undefined : this.itemOn(d);
    // สกิลใช้ในเมืองไม่ได้ (เหมือนช่อง Q เดิม) · ยายังกดได้ (ฉากบอกว่าใช้ได้ในทุ่ง)
    const off = skill !== undefined && !this.combat;
    const base = off ? OFF_ALPHA : 1;
    // (G15.16) กรอบ V95: ช่องว่างใช้ slot-empty · ใช้ในเมืองไม่ได้ใช้ slot-disabled เต็มความทึบ (ไอคอนและป้ายจาง 45% ด้านล่าง)
    const frame = !skill && !item ? this.images.slotEmpty : off ? this.images.slotDisabled : undefined;
    if (frame) {
      c.globalAlpha = 1;
      c.drawImage(frame, x, y, w, h);
    } else {
      c.globalAlpha = base;
      P.box(x, y, w, h, 13, P.grad(y, h, skill ? SKILL_TINT : d.tint, "#201e27"), "#a68e69", 1.6);
    }
    c.globalAlpha = base;
    if (skill) {
      c.globalAlpha = skill.dim ? base * 0.4 : base;
      if (classSkillSprite(skill.skillId)) this.drawSkillArt(c,P,skill.skillId,x,y);
      else if (this.stats?.rangedPortrait?.job === "Cleric") paintSun(c,x+34,y+34,62);
      else if (this.stats?.rangedPortrait?.job === "Mage") paintSpell(c,x+34,y+34,62);
      else this.drawSkillArt(c, P, skill.skillId, x, y);
      c.globalAlpha = base;
    }
    if (item) {
      const img = itemIconImage(item.itemTypeId, () => {
        this.hotbarDirty = true;
      });
      c.globalAlpha = item.dim ? 0.4 : 1;
      if (img) c.drawImage(img, x + 7, y + 7, 54, 54);
      c.globalAlpha = base;
    }
    const face = off ? undefined : skill ? (skill.dim ? undefined : skill.cooldown) : item ? (item.dim ? undefined : item.cooldown) : undefined;
    this.drawCooldown(c, P, { x, y, w: 68, h: 68 }, face, 12, 32);
    // (ร้านยารอบ 2) จำนวนยาอยู่บนเงาคูลดาวน์ เห็นตลอด · หมดแล้วจางตามช่อง
    if (item) {
      c.globalAlpha = item.dim ? 0.55 : 1;
      P.num(formatCount(item.count), x + w - 5, y + h - 11, 16, WHITE, "right", 4);
      c.globalAlpha = base;
    }
    const kw = Math.max(25, P.measure(d.key, 18) + 10);
    P.box(x - 2, y - 5, kw, 24, 6, CREAM, INK);
    P.num(d.key, x - 2 + kw / 2, y + 6, 18, INK);
    // (G2.12 เจ้าของสั่ง 25 ธ.ค.) เลิกปุ่ม Q: ไม่มีป้าย Q มุมช่อง 1 แล้วของกรอบบัง · สกิลไม่มีจำนวน มุมนี้ว่าง)
    c.globalAlpha = 1;
  }

  /** กล่อง Shift / คลิก: ไอคอนในกรอบซ้าย · ป้ายปุ่มและชื่อทางขวา (V48) */
  private drawActionCell(c: CanvasRenderingContext2D, P: Paint, d: SlotDef): void {
    const { x, y, h } = d.box;
    const off = d.combat && !this.combat;
    const s = h - 4;
    const icon: Box = { x, y: y + 2, w: s, h: s };
    // (G15.16) ใช้ในเมืองไม่ได้: กรอบ slot-disabled เต็มความทึบ ไอคอน ป้ายปุ่ม และชื่อจาง 45%
    const disabled = off ? this.images.slotDisabled : undefined;
    if (disabled) c.drawImage(disabled, icon.x, icon.y, s, s);
    c.globalAlpha = off ? OFF_ALPHA : 1;
    if (!disabled) P.box(icon.x, icon.y, s, s, 10, P.grad(icon.y, s, d.tint, "#201e27"), "#a68e69", 1.4);
    if (this.stats?.rangedPortrait && d.kind === "basic") (this.stats.rangedPortrait.job === "Archer" ? paintArrow : this.stats.rangedPortrait.job === "Cleric" ? paintSun : paintSpell)(c,x+s/2,icon.y+s/2,s);
    else if (d.icon !== undefined) P.icon(d.icon, x + s / 2, icon.y + s / 2, 36);
    this.drawCooldown(c, P, icon, off ? undefined : this.faceFor(d), 9, 22);
    const tx = x + s + 6;
    const kw = Math.max(23, P.measure(d.key, 14) + 10);
    P.box(tx, y + 2, kw, 20, 6, CREAM, INK);
    P.num(d.key, tx + kw / 2, y + 12, 14, INK);
    P.txt(d.label ?? d.name, tx + 1, y + 35, 15, WHITE, "left", 4);
    c.globalAlpha = 1;
  }

  private makeSlotButton(d: SlotDef, i: number): void {
    const b = this.hotbar.hit(d.box, `${d.name} · ${d.hint}`);
    this.slotButtons[i] = b;
    b.dataset.slot = d.kind;
    if (d.kind === "slot") {
      // ช่อง 1–8 รับของที่ลากมา · ลากออกเพื่อย้ายช่อง/เอาออก (ยา: ร้านยารอบ 2 · สกิล: เฟส 2)
      b.dataset.key = this.slotOf(d);
      b.addEventListener("pointerdown", (e) => {
        const skill = this.skillOn(d);
        if (skill) {
          this.itemDrag.begin(e, { from: "skillSlot", key: this.slotOf(d), skillId: skill.skillId });
          return;
        }
        const item = this.itemOn(d);
        if (item) this.itemDrag.begin(e, { from: "slot", key: this.slotOf(d), itemTypeId: item.itemTypeId });
      });
    }
    const show = () => this.showTip(i);
    const hide = () => this.hideTip(i);
    // (G7.113 แชมป์ 23 ธ.ค.) ช่องที่มียา: ชี้ค้าง ~100 ms = กล่องรายละเอียดชุดเดียวกับกระเป๋า (ท้ายกล่องบอกปุ่มที่กด)
    // แทนป้ายเล็กเหนือช่องตอนชี้ด้วยเมาส์ · คลิกและโฟกัสยังขึ้นป้ายเล็กเหมือนเดิม · ลากออกจากช่องแล้วกล่องปิด
    // กล่องอยู่เหนือช่อง ("above") ไม่ทับช่องอื่นในแถบ
    const itemOf = () => (d.kind === "slot" && !this.skillOn(d) ? this.itemOn(d) : undefined);
    if (d.kind === "slot") {
      bindHover(b, () => {
        const item = itemOf();
        if (!item) return;
        this.hideTip(i);
        itemTip().show(b, { itemTypeId: item.itemTypeId, name: ITEM_TYPES[item.itemTypeId]?.name ?? item.itemTypeId, qty: item.count }, TH.potion.slotItemHint(d.key), { above: this.hotbarTop() });
      }, () => itemTip().hide(b));
    }
    b.addEventListener("pointerenter", (e) => {
      if (e.pointerType !== "touch" && !itemOf()) show();
    });
    b.addEventListener("pointerleave", (e) => {
      if (e.pointerType !== "touch") hide();
    });
    b.addEventListener("focus", show);
    b.addEventListener("blur", hide);
    // (G2.14 แชมป์ 25 ธ.ค. 2026 เจ้าของสั่ง) คลิกซ้ายที่ช่อง 1–8 ที่มีของ = ใช้ทันทีเหมือนกดเลข · กล่อง Shift = พุ่ง
    // ลากเกิน 6 px = ย้าย (hotbar-drag กินคลิกที่ตามมา) · ปุ่ม HUD กันเมาส์จากเกม (keepClickFromGame) ตัวละครไม่เดินไม่ตี
    // กล่องคลิก (ตีปกติ) ไม่ใช้: ตีปกติเล็งที่เมาส์ ซึ่งอยู่บนแถบ · ช่องว่าง = ป้ายเล็กแบบเดิม
    b.addEventListener("click", () => {
      itemTip().hide(b);
      const skill = d.kind==="slot" && this.skillOn(d);
      if (this.archerTree && this.combat && skill && !skill.dim) this.archerPress?.(skill.skillId);
      else if (this.slotPress && d.kind === "slot" && (skill || this.itemOn(d))) this.slotPress(this.slotOf(d));
      else if (this.slotPress && d.kind === "dash") this.slotPress("dash");
      else show();
    });
  }

  /** (G7.113) ขอบบนของแถบลัดบนจอ (รวมปุ่มเล็ก Shift / คลิกเหนือช่อง) · กล่องรายละเอียดยาวางเหนือเส้นนี้ */
  private hotbarTop(): number {
    let top = Infinity;
    for (const n of this.hotbar.el.querySelectorAll(".ahud-hit")) {
      const r = n.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) top = Math.min(top, r.top);
    }
    return Number.isFinite(top) ? top : window.innerHeight;
  }

  /** (เฟส 2) ปล่อยของที่ลาก: ยาไปทางเดิมของร้านยา · สกิลไปทางใหม่ (from "skill" = หน้าต่างสกิล อื่น ๆ = ปุ่มช่องเดิม) */
  private dropOnHotbar(src: DragSource, to: string | undefined): void {
    if (isItemSource(src)) this.itemDropHandler?.({ from: src.from === "bag" ? "bag" : src.key, itemTypeId: src.itemTypeId, to });
    else this.skillDropHandler?.({ from: src.from === "skill" ? "skill" : src.key, skillId: src.skillId, to });
  }

  /** (G2.21) แถบนี้ให้ปุ่มบนจอมือถือใช้: หน้าช่องและภาพเดิม ไม่มีภาพใหม่ */
  readonly touch: HudTouch = {
    faces: () => ({ skills: this.skillFaces, items: this.itemFaces, dash: this.dashFace, basic: this.cooldowns.basic, version: this.hotbarDraws.full + this.skillArtLoads }),
    icon: (kind, px) => this.touchIcon(kind, px),
    skillIcon: (id, px) => this.skillGhost(id, px),
    tip: (key, anchor) => this.touchTip(key, anchor),
    drop: (src, to) => this.dropOnHotbar(src, to),
    onPick: (handler) => { this.touchPick = handler; },
  };

  private touchIcon(kind: TouchIcon, px: number): HTMLElement | undefined {
    const icons = this.images.icons;
    const cv = document.createElement("canvas");
    const c = icons && cv.getContext("2d");
    if (!icons || !c) return undefined;
    cv.width = cv.height = Math.ceil(px * Math.max(1, globalThis.devicePixelRatio || 1));
    const k = cv.width / 68;
    c.setTransform(k, 0, 0, k, 0, 0);
    const job = kind === "basic" ? this.stats?.rangedPortrait?.job : undefined;
    if (job) (job === "Archer" ? paintArrow : job === "Cleric" ? paintSun : paintSpell)(c, 34, 34, 58);
    else makePaint(c, icons).icon(kind === "basic" ? ICON.crossedSwords : ICON.boot, 34, 34, 46);
    return cv;
  }

  private touchTip(key: string, anchor: HTMLElement | undefined): void {
    this.root.querySelector(".ahud-tip.touch")?.remove();
    itemTip().hide();
    if (!anchor) return;
    const item = this.skillFaces.has(key) ? undefined : this.itemFaces.get(key);
    if (item) return itemTip().show(anchor, { itemTypeId: item.itemTypeId, name: ITEM_TYPES[item.itemTypeId]?.name ?? item.itemTypeId, qty: item.count });
    const i = SLOTS.findIndex((s) => s.kind === "slot" && s.key === key);
    this.showTip(i);
    const box = this.tip.cloneNode(true) as HTMLElement;
    this.hideTip(i);
    const r = anchor.getBoundingClientRect();
    box.classList.add("touch");
    box.hidden = false;
    const how = box.querySelector("span:not(.ahud-tip-line)");
    if (how) how.textContent = TH.touch.use;
    // ซ้ายของปุ่ม นิ้วไม่บัง
    Object.assign(box.style, { left: "auto", top: "auto", transform: "none", right: `${innerWidth - r.left + 10}px`, bottom: `${Math.max(8, innerHeight - r.bottom)}px`, maxWidth: `${Math.max(150, r.left - 20)}px` });
    this.root.append(box);
  }

  /** (เฟส 2) ภาพที่ลากของสกิล: ช่องสีเดียวกับช่องสกิล + ไอคอน V109 */
  private skillGhost(skillId: string, px: number): HTMLElement | undefined {
    const icons = this.images.icons;
    if (!icons) return undefined;
    const cv = document.createElement("canvas");
    const dpr = Math.max(1, globalThis.devicePixelRatio || 1);
    cv.width = cv.height = Math.ceil(px * dpr);
    Object.assign(cv.style, { width: "100%", height: "100%" });
    const c = cv.getContext("2d");
    if (!c) return undefined;
    const k = (px * dpr) / 70;
    c.setTransform(k, 0, 0, k, 0, 0);
    const P = makePaint(c, icons);
    P.box(1, 1, 68, 68, 13, P.grad(1, 68, SKILL_TINT, "#201e27"), "#a68e69", 1.6);
    this.drawSkillArt(c, P, skillId, 1, 1);
    return cv;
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
    if (d.kind === "slot") {
      // สกิล: ชื่อสกิลและปุ่มที่กด · ยา (ร้านยารอบ 2): ชื่อยาและวิธีใช้ · ช่องว่างบอกว่าวางอะไรได้
      const skill = this.skillOn(d);
      const item = skill ? undefined : this.itemOn(d);
      if (skill) name.textContent = skill.name;
      else if (item) name.textContent = ITEM_TYPES[item.itemTypeId]?.name ?? item.itemTypeId;
      hint.textContent = skill ? TH.hotbar.skillHint(d.key) : item ? TH.potion.slotItemHint(d.key) : TH.hotbar.emptyHint(d.key);
    }
    // ช่องที่วางสกิลอาชีพไว้ใช้ชื่อสกิลนั้น ไม่ใช่ชื่อท่าโจมตีปกติ
    const placed = d.kind === "slot" ? this.skillOn(d)?.skillId : undefined;
    const placedClass = classOfSkill(placed);
    const classSkill = !!placedClass && placedClass !== "novice" && placedClass !== "warrior";
    if (this.stats?.rangedPortrait && (d.kind === "basic" || (placed && !classSkill))) {
      name.textContent = this.stats.rangedPortrait.job === "Archer" ? "ลูกศรแสงขาว" : this.stats.rangedPortrait.job === "Cleric" ? "ลูกแสงสุริยัน" : "ลูกพลังเวท";
      hint.textContent = this.archerTree && d.kind === "basic"
        ? `ระยะยิงก่อนบัฟ ${archerRange({sightRank:this.archerRanks[SIGHT.id] ?? 0},0)} · คลิกล็อกเป้า · Esc เลิกล็อก`
        : "คลิกมอนสเตอร์เพื่อล็อกยิง · Esc เลิกล็อก";
    }
    if(placed && KNIFE_MOVES.has(placed)){
      const move=KNIFE_MOVES.get(placed)!;
      name.textContent=move.name;
      hint.textContent=(move.cap ? "สูงสุด "+move.cap+" ตัว" : "เพิ่มความเร็วเดินและโจมตี 12 วิ")+" · "+skillMpCost(placed,this.skillRanks[placed] ?? 1)+" MP · คูลดาวน์ "+move.cooldownMs/1000+" วิ";
    }
    if (this.archerTree && d.kind === "slot") {
      const skill = this.skillOn(d);
      const def = archerSkills.find(s=>s.id===skill?.skillId);
      if (def) {
        const rank = this.archerRanks[def.id] ?? 0;
        const info = def.id===WING.id ? `ระยะยิงและความเร็วเดิน +${wingPercent(rank)}% นาน ${WING_TIME.durationMs/1000} วิ`
          : def.id===BURST.id ? `ยิงปกติ +${FIRE_BURST.basicBonusPct}% · ยิงมอนตาย ระเบิด ${burstPercent(rank)}% · ${burstDurationMs(rank)/1000} วิ`
          : def.id===ROOTS.id ? `ตรึง ${ROOT_GUARD.targets} ตัว ${ROOT_GUARD.holdMs/1000} วิ · โล่ ${rootShieldPct(rank)}% นาน ${ROOT_GUARD.shieldMs/1000} วิ · รอ ${ROOT_GUARD.cooldownMs/1000} วิ`
          : def.id===THORNS.id ? `สูงสุด ${THORN_BLOOM.targets} ตัว · ปกติ ${thornPercent(rank,false)}% · ใช้เมล็ด ${thornPercent(rank,true)}% · รอ ${ARCHER_THORNS.cooldownMs/1000} วิ`
          : def.id===SEED.id ? `ฝังเมล็ด ${SEED_POD.markMs/1000} วิ · สูงสุด ${SEED_POD.targets} ตัว · กดค้างยิงซ้ำ`
          : def.id===TEMPEST.id ? `พายุสูงสุด ${STORM.targets} ตัว · รอ ${ARCHER_TEMPEST.cooldownMs/1000} วิ`
          : def.id===PIERCE.id ? `ทะลุ ${PIERCE_PATH.targets} ตัว · รอ ${ARCHER_PIERCE.cooldownMs/1000} วิ`
          : def.id===RAIN.id ? `ฝนศร ${FIRE_RAIN.waves} ระลอก · รอ ${ARCHER_RAIN.cooldownMs/1000} วิ`
          : def.id===BRAND.id ? `ระเบิดสูงสุด ${FIRE_BRAND.targets} ตัว · รอ ${ARCHER_BRAND.cooldownMs/1000} วิ` : "กดค้างเพื่อยิงต่อเนื่อง";
        name.textContent = def.name + " · Lv. " + rank;
        hint.textContent = `${d.key} · ${info} · ${skillMpCost(def.id, rank)} MP`;
      }
    }
    this.tip.replaceChildren(name, hint);
    // (G5.86) สกิลมือใหม่: ชื่อกับระดับ ท่าทำอะไร ดาเมจ มานา คูลดาวน์ แล้วค่อยบอกปุ่ม
    // (G5.128) Mage Cleric: คำอธิบาย มานา เวลาร่าย คูลดาวน์ จากตารางกลางของสกิล
    const novice = d.kind === "slot" ? noviceTip(this.skillOn(d)?.skillId ?? "", this.noviceRanks[this.skillOn(d)?.skillId ?? ""] ?? 0) ?? classSkillTip(placed, this.skillRanks) : undefined;
    if (novice) {
      name.textContent = novice.name;
      hint.before(...novice.lines.map((text) => {
        const line = document.createElement("span");
        line.className = "ahud-tip-line";
        line.textContent = text;
        return line;
      }));
    }
    const box = d.box;
    this.tip.hidden = false;
    // (G5.128) ป้ายกว้างของช่องแรก ๆ ไม่เลยขอบซ้ายของแถบ (เดิมมุดใต้กล่องแชท)
    const middle = Math.max(box.x + box.w / 2, HOTBAR_FRAME.x + this.tip.offsetWidth / 2);
    this.tip.style.left = `${middle - V34.hotbar.anchor.x}px`;
    this.tip.style.top = `${box.y - 12 - V34.hotbar.anchor.y}px`;
  }

  /** ช่องลัด 1–8 ใต้จุดนี้บนจอ (ร้านยารอบ 2 ใช้ 3–7 · เฟส 2 ทั้ง 8 ช่อง ฉากตัดสินว่าวางได้ไหม) */
  private itemSlotAt(x: number, y: number): string | undefined {
    for (const b of this.hotbar.el.querySelectorAll<HTMLElement>(".ahud-hit[data-key]")) {
      const r = b.getBoundingClientRect();
      if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return b.dataset.key;
    }
    return undefined;
  }

  /** (G7.161) ปล่อยพลาดช่องลัดไปนิดเดียว = ยกเลิก ไม่ถามว่าจะทิ้งของ */
  private nearHotbar(x: number, y: number): boolean {
    const r = this.hotbar.canvas.getBoundingClientRect();
    return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
  }

  /** (G2.27) ลากของค้างบนปุ่มหน้า = เปิดหน้านั้น แล้วลากต่อไปวางได้ · ใช้พิกัด: หน้าต่างที่เปิดอยู่อาจบังปุ่ม */
  private dragOverPage(x: number, y: number): boolean {
    const page = BAR_PAGES.find((p) => {
      const r = this.pageButtons[p]!.getBoundingClientRect();
      return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
    });
    if (page !== undefined && page !== this.barPage) this.pagePress?.(page);
    return page !== undefined;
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

    // กรอบมุมกล้อง (V80): ส่วนที่กล้องเห็นจริงจาก MinimapView.view (ทีม ก) ตามซูม 100–150% และปุ่ม +/− ของมินิแมป
    // นอกกรอบทึบลง เส้นสีครีม แบบ radar() ของ Codex (MINI_VIEW_FRAME) · ตัดที่ขอบช่อง
    const frame = miniViewRect(v.view, pr);
    this.miniFrameNow = { pr, ...(v.view ? { view: { ...v.view } } : {}), ...(frame ? { rect: frame } : {}) };
    if (frame) {
      c.save();
      c.beginPath();
      c.rect(0, 0, W, H);
      c.clip();
      c.beginPath();
      c.rect(0, 0, W, H);
      c.rect(frame.x, frame.y, frame.w, frame.h);
      c.fillStyle = MINI_VIEW_FRAME.dim;
      c.fill("evenodd");
      c.lineWidth = MINI_VIEW_FRAME.width;
      c.strokeStyle = MINI_VIEW_FRAME.line;
      c.strokeRect(frame.x, frame.y, frame.w, frame.h);
      c.restore();
    }

    // (G12.21) วงระยะล่าของ AUTO: เห็นครบวงแม้วงกว้างกว่าจอ · กำลังปรับ = ชัด กำลังล่า = จาง
    if (v.ring) {
      const o = miniPoint(v.ring, pr);
      c.save();
      c.beginPath();
      c.rect(0, 0, W, H);
      c.clip();
      c.beginPath();
      c.arc(o.x, o.y, v.ring.r * pr.scale, 0, Math.PI * 2);
      if (v.ring.strong) {
        c.fillStyle = "#ffe48a2e";
        c.fill();
      }
      c.globalAlpha = v.ring.strong ? 1 : 0.6;
      c.lineWidth = 3.4;
      c.strokeStyle = "#16392f";
      c.stroke();
      c.lineWidth = 1.8;
      c.strokeStyle = "#ffe48a";
      c.stroke();
      c.restore();
    }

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
    // G6.34 ใช้ตราเดียวกับป้ายเหนือมอน รอโหลดภาพให้วาดจุดเดิมไปก่อน
    for (const m of v.monsters) {
      const p = miniPoint(m, pr);
      if (m.typeId && drawElement(c, m.typeId, p.x, p.y, 14)) continue;
      circle(p.x, p.y, 5, "#411e1c", "#fbe5b2", 1);
      circle(p.x, p.y, 3.2, "#ff735d");
    }
    // (G9.105) NPC สำคัญของเมือง: หน้าเดียวกับแผนที่ใหญ่
    for (const n of v.npcs ?? []) {
      const p = miniPoint(n, pr);
      if (p.x < -12 || p.y < -12 || p.x > W + 12 || p.y > H + 12) continue;
      if (!drawMiniNpc(c, n.face, p.x, p.y, () => { this.miniDirty = true; })) circle(p.x, p.y, 4.5, "#ffe39c", "#1a2f28", 1.5);
    }
    // Compact quest chips sit above the contact's portrait and remain readable in the minimap.
    for(const q of v.questPins??[]){
      const p=miniPoint(q,pr),x=p.x,y=p.y-17;
      if(x< -10||y< -10||x>W+10||y>H+10)continue;
      paintQuestMapSign(c,q.kind,x,y,QUEST_MINI_MARK_SIZE);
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
      // A stationary person glyph keeps the exact feet position readable in all directions.
      c.translate(a.x, a.y);
      circle(0, 0, 13, "#062824", "#051913", 2);
      circle(0, 0, 11.5, "#067671", "#ffe39c", 2.2);
      circle(0, -3.2, 3.8, "#fff9e0");
      glyph("M-7 6C-7 -1 7 -1 7 6Q0 9 -7 6Z", "#fff9e0", null);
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

  // ---------- ตรวจ (e2e) ----------

  /**
   * กรอบมุมกล้องที่วาดอยู่: ส่วนที่กล้องเห็น การวางแผนที่ในช่อง (scale ox oy) สี่เหลี่ยมในช่อง ส่วนที่อยู่ในช่อง
   * และสีจริงบนแคนวาสตรงกลางขอบบนและขอบซ้าย (ขอบที่ไม่ทับขอบช่อง) ไว้ยืนยันว่าเส้นถูกวาดจริง
   */
  private readMiniFrame() {
    const f = this.miniFrameNow;
    if (!f) return null;
    const r2 = (n: number) => Math.round(n * 100) / 100;
    const box = (r: MiniRect | undefined) => (r ? { x: r2(r.x), y: r2(r.y), w: r2(r.w), h: r2(r.h) } : null);
    const clipped = f.rect ? clipToPort(f.rect) : undefined;
    const px = this.miniPx;
    // สีที่สว่างที่สุดในแถบ 7 พิกเซลขวางเส้น (เส้นบางลบรอยหยักแล้วอาจไม่ตรงพิกเซลเดียว)
    const sample = (x: number, y: number, across: "x" | "y") => {
      if (!px || x <= 1 || y <= 1 || x >= MINI_PORT.width - 1 || y >= MINI_PORT.height - 1) return null;
      const cx = Math.round(x * px);
      const cy = Math.round(y * px);
      const d = this.miniCtx.getImageData(across === "x" ? cx - 3 : cx, across === "y" ? cy - 3 : cy, across === "x" ? 7 : 1, across === "y" ? 7 : 1).data;
      let best = [0, 0, 0];
      for (let i = 0; i < d.length; i += 4) if (d[i]! + d[i + 1]! + d[i + 2]! > best[0]! + best[1]! + best[2]!) best = [d[i]!, d[i + 1]!, d[i + 2]!];
      return best;
    };
    const r = f.rect;
    return {
      zoom: this.zoom,
      port: { ...MINI_PORT },
      style: { ...MINI_VIEW_FRAME },
      view: f.view ?? null,
      projection: { scale: f.pr.scale, ox: r2(f.pr.ox), oy: r2(f.pr.oy) },
      rect: box(r),
      clipped: box(clipped),
      edgeColor: r ? { top: sample(r.x + r.w / 2, r.y, "y"), left: sample(r.x, r.y + r.h / 2, "x") } : null,
    };
  }

  private debug() {
    const rect = (node: Element | null | undefined) => {
      if (!node || (node as HTMLElement).offsetParent === null) return null;
      const r = node.getBoundingClientRect();
      return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) };
    };
    const union = (nodes: Element[]) => {
      const rs = nodes.map((n) => n.getBoundingClientRect()).filter((r) => r.width > 0);
      if (rs.length === 0) return null;
      const x = Math.min(...rs.map((r) => r.left));
      const y = Math.min(...rs.map((r) => r.top));
      return { x: Math.round(x), y: Math.round(y), w: Math.round(Math.max(...rs.map((r) => r.right)) - x), h: Math.round(Math.max(...rs.map((r) => r.bottom)) - y) };
    };
    const painted = (p: CanvasPanel) => {
      const c = p.canvas.getContext("2d");
      if (!c || p.canvas.width === 0) return 0;
      const d = c.getImageData(0, 0, p.canvas.width, p.canvas.height).data;
      let n = 0;
      for (let i = 3; i < d.length; i += 16) if (d[i]! > 0) n++;
      return Math.round((n / (d.length / 16)) * 1000) / 10;
    };
    const roundBox = (b: Box) => ({ x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.w), h: Math.round(b.h) });
    return {
      owner: this,
      /** กล่องบนจอของแต่ละกลุ่ม (กลุ่มที่วาดด้วย canvas ใช้กล่องที่วาดจริงตามแบบ กลุ่ม DOM วัดจากหน้าเว็บ) */
      blocks: () => {
        const sh = V34.status.shell;
        const w = V34.status.wallet;
        return {
          status: roundBox(this.status.screen({ x: sh.x, y: sh.y, w: sh.w, h: w.y + w.h - sh.y })),
          shortcuts: union([...this.shortcuts.el.querySelectorAll(".ahud-hit")]),
          minimap: rect(this.mini),
          tracker: rect(this.questList),
          chat: rect(this.chat.box),
          hotbar: union([...this.hotbar.el.querySelectorAll(".ahud-hit")]),
          menu: union([...this.menu.el.querySelectorAll(".ahud-hit")]),
        };
      },
      painted: () => ({ status: painted(this.status), shortcuts: painted(this.shortcuts), hotbar: painted(this.hotbar), menu: painted(this.menu) }),
      layout: () => ({ percent: this.percent, ...(this.layoutNow ?? {}) }),
      chat: () => this.chat.read(),
      locked: () => [...this.root.querySelectorAll<HTMLElement>("[data-locked]")].map((n) => ({ name: n.dataset.locked ?? "", box: rect(n) })),
      menuButtons: () => [...this.menu.el.querySelectorAll<HTMLElement>(".ahud-hit")].map((n) => ({ action: n.dataset.menu ?? "", name: n.getAttribute("aria-label") ?? "", box: rect(n) })),
      /** (เฟส 2) กล่อง Shift / คลิก ก่อน (ช่อง 0 = Shift ตามเดิม) แล้วช่อง 1–8 · ช่องมี item (ยา) และ skill (สกิล) */
      slots: () =>
        SLOTS.map((d, i) => ({
          kind: d.kind,
          key: d.key,
          face: this.faceFor(d) ?? null,
          /** (G15.16) ready / cooldown / empty / town ตามแบบ G15.2 */
          state: this.slotState(d),
          box: rect(this.slotButtons[i]),
          ...(d.kind === "slot" ? { item: this.itemOn(d) ?? null, skill: this.skillOn(d) ?? null } : {}),
        })),
      /** (G2.27) หน้าของแถบที่เปิดอยู่และปุ่มเลือกหน้า */
      barPage: () => ({ page: this.barPage, buttons: this.pageButtons.map((b) => rect(b)) }),
      /** (G18.85) นับการวาดแถบลัด (ทั้งแถบ / รอบที่วาดเฉพาะช่อง / จำนวนช่อง) */
      hotbarDraws: () => ({ ...this.hotbarDraws }),
      /** (G18.85) ภาพหลังวาดเฉพาะช่องเทียบวาดทั้งแถบ และเทียบวิธีเดิม บน canvas เดียวกัน · tol = ต่างที่ยอม (จาก 255) · อ่านพิกเซล (ใช้ในเทสต์เท่านั้น) */
      hotbarPixelCheck: (tol = 1) => this.hotbarPixelCheck(tol),
      notices: () => this.notices.map((n) => n.text),
      miniFrame: () => this.readMiniFrame(),
      bag: () => this.shopD2.read(),
      /** (รอบ 12) ตัวละคร + กระเป๋า V88 จากเมนู */
      v88: () => this.v88.read(),
      /** (G15.25 G15.26) ป้ายแต้มและรูปโปรไฟล์ */
      badges: () => this.badges.read(),
      /** (G15.73) ตัวเลขบนปุ่มแถวบน */
      buttonBadges: () => this.buttonBadges.read(),
      /** (G4.6) ผังสกิล */
      skills: () => this.skillWindow.read(),
      shop: () => this.shopD2.read(),
      d2: () => this.shopD2.read(),
      settings: () => this.settingsWindow.read(),
      press: (name: string) => {
        const node = [...this.root.querySelectorAll<HTMLElement>("button")].find((b) => b.getAttribute("aria-label") === name || b.textContent === name || b.dataset.locked === name);
        node?.click();
        return Boolean(node);
      },
    };
  }
}

/** วาดส่วนของระบบที่ยังไม่มีแบบจาง */
function dim(c: CanvasRenderingContext2D, fn: () => void): void {
  const a = c.globalAlpha;
  c.globalAlpha = a * DIM;
  fn();
  c.globalAlpha = a;
}

type MapImage = HTMLImageElement | HTMLCanvasElement | ImageBitmap;

function asMapImage(img: CanvasImageSource | undefined): MapImage | undefined {
  return img instanceof HTMLImageElement || img instanceof HTMLCanvasElement || img instanceof ImageBitmap ? img : undefined;
}

import { isExpansionItem } from "@upclass/shared/data/capacity.ts";
import { BAG_MAX_STACKS } from "@upclass/shared/data/bag-cap.ts";
import { STAT_RESET_CARDS } from "@upclass/shared/data/items.ts";
import { FashionPanel } from "./fashion-panel.ts";
import { fashionItem, type FashionSettings } from "@upclass/shared/fashion.ts";
import { ITEM, isCharacterBound, isSkillResetCard, isStatResetCard } from "@upclass/shared/data/items.ts";
import { boostOf } from "@upclass/shared/boosts.ts";
import { isGiftChest } from "@upclass/shared/data/gift-chest.ts";
import { canDiscardType } from "@upclass/shared/bag-layout.ts";
import { smoothPanels } from "./panel-surface.ts";
import { touchMode } from "../logic/touch-mode.ts";
import { touchFlow } from "./touch-flow.ts";
import { paintQuality } from "./gear-quality.ts";
import { optionText } from "@upclass/shared/data/meadow-quality.ts";
import { itemCardData } from "../logic/item-card.ts";
import { itemCompareSummary } from "./item-compare-view.ts";
import { hoverDelay, isDoubleClick } from "../logic/hover-gate.ts";
import { whenIdle } from "../logic/idle.ts";
import { itemCardBody } from "./item-card-view.ts";
import { paintEquipSlot } from "./equip-slot.ts";
import { bindHover, itemTip, setGearComparer, setItemCardContext } from "./item-hover.ts";
// หน้าต่างตัวละคร + กระเป๋า V88 ที่เปิดจากเมนู (ลูกทีม ค รอบ 12)
// ผังตาม coord/screens-v93/V88-shield.png (ผังเท่านั้น) · วาดด้วยชิ้น V86/V71 ที่คัดไว้แล้ว ไม่มีภาพใหม่
// ข้อมูลจริงเท่านั้น: ของ เงิน และสถานะล็อกมาจากเซิร์ฟเวอร์ · ชื่อ ราคา ที่มา มาจาก packages/shared (logic/bag-v88.ts)
// ซ่อนสิ่งที่ยังไม่มีระบบ: UP Coin ความหายาก สูตรพลังต่อสู้ G4.5 โบนัสเซ็ต จำนวนช่องอุปกรณ์
// ในร้านยังใช้กระเป๋า D2 (shop-d2.ts) · คลิก ลาก ล้อ คลิกขวาในหน้าต่างไม่ส่งต่อให้เกม (keepInside)
// (V97 · 14 ธ.ค.) ภาพของ Codex: ฉากหลังตัวละคร glade · พื้นช่องอุปกรณ์ว่างตามรหัสช่อง · ไอคอนหมวด 7 ชิ้น · ช่องเหรียญยืดได้
// (G4.4 · แชมป์ 15 ธ.ค.) ครึ่งขวาค่าสเตตัส +/− คืนแต้ม ยืนยันการปรับ (ส่ง C2S.allocateStats ครั้งเดียว) · MP และ Job Lv ฝั่งซ้าย
//   ค่าจริงมาจาก S2C.growth เท่านั้น · พลังต่อสู้ยังซ่อน (ยังไม่มีสูตร)
//   ลูกศรกล่องรายละเอียด · ป้ายไอเทมที่ยังไม่มีภาพ (item-icon.ts) · หน้าต่างเลื่อนเข้าหากึ่งกลาง (logic V88_PANELS)
// (G15.26 G15.27 · แชมป์ 19 ธ.ค. ทีม G) สองหน้าต่างเปิดปิดแยกกัน: รูปโปรไฟล์ซ้ายบน = ตัวละคร · ปุ่มกระเป๋า (I) = กระเป๋า
//   ย่อ 20% ทั้งชุด ตัวละครชิดซ้าย กระเป๋าชิดขวา ขอบล่างอยู่เหนือแถบลัด (logic v88Fit)

import { formatCount } from "../art/hud/hud-math.ts";
import { renderDetails } from "./combat-details.ts";
import { basicCycle } from "@upclass/shared/rules/class-opening.ts";
import { COMBAT_ROW_LABELS, combatRows, type CombatRowId } from "../logic/combat-stats-view.ts";
import { HUD_ASSETS } from "../art/hud/assets.ts";
import { ICON } from "../art/hud/paint.ts";
import { combatIcons, statChrome, v109Art } from "../art/ui/v109-art.ts";
import { D2_BOARD_IMAGE, D2_CLOSE, D2_COLORS as C, D2_CREST, D2_TYPE as T, d2Art, d2ArtUrls, d2BoardImageScaled, d2BorderImage } from "../art/ui/v86-art.ts";
import { afterWindowPictures, laterPicture, needWindowPictures, onPicturesPaused, picturesFree, whenPicturesFree, windowPicture } from "../art/ui/board-picture.ts";
import { V97_BAG_ICON, V97_EMPTY_SLOT, V97_GLADE, V97_POINTER, V97_SHADOW, V97_STEP_ICON, loadV97Art, pauseV97Art, v97Art, v97EmptySlotUrls } from "../art/ui/v97-art.ts";
import { wornIconUrls } from "../art/ui/item-art.ts";
import {
  barFraction,
  placePopup,
  V88_CATEGORIES,
  V88_EQUIP_SLOTS,
  V88_GRID,
  V88_PANELS,
  V88_POPUP,
  V88_STAT,
  v88BagKey,
  v88Fit,
  v88UsedSlots,
  v88Filtering,
  v88Grid,
  type PopupPlace,
  type V88Fit,
  type Rect,
  type V88Category,
} from "../logic/bag-v88.ts";
import { STAT_IDS } from "@upclass/shared/data/growth.ts";
import type { StatId } from "@upclass/shared";
import { equipStateOf } from "../logic/equip.ts";
import { GearComparer, compareKey, type CompareContext } from "../logic/gear-compare.ts";
import { addPoint, canAdd, canRemove, capStats, sightDexOf, emptyPlan, fitPlan, nextStep, planCost, planLeft, planToAdd, planTotal, removePoint, type StatPlan, type StatSource } from "../logic/stat-plan.ts";
import { plusView, type PlusView } from "../logic/stat-cost-view.ts";
import { fromGearText, PREVIEW_ROW, previewShort, previewText, signed, statPreview, type PreviewSource } from "../logic/stat-preview.ts";
import { equipmentOf, fitsSlot, isAccessorySlot } from "@upclass/shared/data/equipment.ts";
import { activeGearTotals, gearCombat, type GearTotals } from "@upclass/shared/rules/gear-stats.ts";
import { novicePlanCost } from "@upclass/shared/rules/novice.ts";
import { SKILL_RESET } from "@upclass/shared/data/novice-skills.ts";
import { skillResetNeedsTicket } from "@upclass/shared/rules/novice-skills.ts";
import { bagLoad, loadText, loadTone } from "../logic/bag-room.ts";
import { TH } from "../logic/text-th.ts";
import type { BagLine, EquippedLine, GrowthOutcome, GrowthView, NoticeTone, PlayerStats, ShopActions, ShopOutcome } from "../view/renderer.ts";
import { itemIcon } from "./item-icon.ts";
import { BagGridDrag, topAt } from "./bag-drag.ts";
import { DiscardBox } from "./discard-box.ts";
import { upgradeMark } from "./upgrade-mark.ts";
import { bagNews } from "../logic/bag-new.ts";
import { boxOf, ensureStyle as ensureD2Style, hudIcon, infoDot, keepInside, place, setWallet, skin, sprite, tabButton, walletPill } from "./shop-d2.ts";
import { el, img } from "./town-panels.ts";

const STYLE_ID = "upclass-v88-style";
/** (G4.66) ปุ่มรีเซ็ตสเตตัสในหน้าตัวละครช่วงที่ยังฟรี */
const FREE_STATS = {
  rule: (level: number) => `คืนแต้มสเตตัสฟรีถึงเลเวล ${level} หลังจากนั้นใช้การ์ดรีเซ็ตสเตตัส 1 ใบ`,
  ask: (n: number) => [`ได้คืน ${n} แต้ม ฟรี · กดอีกครั้งเพื่อยืนยัน`, `คืน ${n} แต้ม ฟรี`],
  yes: "กดอีกครั้ง",
  card: (level: number) => `ฟรีถึงเลเวล ${level} ไม่เสียการ์ด · กดอีกครั้ง`,
};
type PanelKey = "character" | "bag";
const PANEL_KEYS: readonly PanelKey[] = ["character", "bag"];

/** สิ่งในภาพ V88 ที่ยังไม่มีระบบ จึงไม่แสดง (รายงานเจ้าของ · read().hidden) */
export const V88_HIDDEN = ["up-coin", "rarity-filter", "equip-button", "compare", "combat-power", "set-bonus", "equip-count"] as const;

export interface V88Deps {
  notice(text: string, tone: NoticeTone): void;
  /** (หัวหน้าเพิ่ม 14 ธ.ค. ร้านยารอบ 2) กดค้างที่ช่องที่มีของ: เริ่มลากไปแถบลัดได้ (ui/hotbar-drag.ts) */
  onItemPointerDown?(e: PointerEvent, itemTypeId: string, stackId: string): void;
  /** (G7.159) กำลังลากของอยู่ (มีภาพตามเมาส์หรือนิ้ว) */
  dragging?(): boolean;
  /** (G15.27) ขอบบนของกลุ่มแถบลัดบนจอ (พิกเซลเทียบ host) · หน้าต่างย่อให้ขอบล่างอยู่เหนือค่านี้ */
  hotbarTop?(): number | undefined;
}

interface BagUi {
  wallet: HTMLDivElement;
  walletText: HTMLSpanElement;
  capacity: HTMLSpanElement;
  search: HTMLInputElement;
  /** (G7.159) บรรทัดสั้น: ลากย้ายช่องได้ หรือกรองอยู่ลากไม่ได้ */
  hint: HTMLElement;
  arrangeBtn: HTMLButtonElement;
  lockBtn: HTMLButtonElement;
  cats: Record<V88Category, HTMLButtonElement>;
  grid: HTMLDivElement;
}

interface PopUi {
  pop: HTMLDivElement;
  arrow: HTMLImageElement;
  ico: HTMLDivElement;
  name: HTMLElement;
  sub: HTMLElement;
  /** (G7.126) ใต้หัวกล่อง: เนื้อ (item-card-view) ปุ่ม และข้อความ · สูงตามเนื้อหาจริง */
  body: HTMLElement;
  card: HTMLElement;
  lockBtn: HTMLButtonElement;
  lockNote: HTMLElement;
  /** (อุปกรณ์ขั้น B) ปุ่มสวมใส่ / ถอด และข้อความข้างปุ่ม · ซ่อนเมื่อของชิ้นนี้ไม่ใช่อุปกรณ์ */
  equipBtn: HTMLButtonElement;
  equipNote: HTMLElement;
  /** (G7.161) */
  discardBtn: HTMLButtonElement;
}

/** โหลดภาพไว้ก่อน (ถือ Image ไว้ ภาพอยู่ในหน่วยความจำ ช่องที่ใช้ url เดียวกันวาดได้ทันที) */
function preloadImage(url: string): HTMLImageElement {
  // (G9.80 ต่อ 2) ภาพของหน้าต่างที่ยังปิด: รอภาพในจอแรกครบ · เปิดหน้าต่าง = เริ่มทันที (board-picture.ts)
  return windowPicture(url);
}

interface CharUi {
  name: HTMLElement;
  cls: HTMLElement;
  hero: HTMLImageElement;
  equip: HTMLElement[];
  hpFill: HTMLElement;
  hpText: HTMLElement;
  lv: HTMLElement;
  lvPct: HTMLElement;
  expFill: HTMLElement;
  /** (G4.4) มานา และ Job Lv จาก S2C.growth */
  mpFill: HTMLElement;
  mpText: HTMLElement;
  jobLv: HTMLElement;
  jobPct: HTMLElement;
  jobFill: HTMLElement;
  stat: StatUi;
}

/** (G4.4) ครึ่งขวาค่าสเตตัส */
interface StatUi {
  /** (G4.20) ค่าในแถวพลังต่อสู้ ตามไอคอน V109 */
  combat: Record<CombatRowId, HTMLElement>;
  /** (G4.22) ค่าที่จะเปลี่ยนจากแต้มที่จัดไว้หรือแต้มที่กำลังชี้ + · (G7.77) ส่วนจากอุปกรณ์ */
  combatGain: Record<CombatRowId, HTMLElement>;
  combatGear: Record<CombatRowId, HTMLElement>;
  combatHead: HTMLElement;
  toggle: HTMLButtonElement;
  sheet: HTMLElement;
  body: HTMLElement;
  left: HTMLElement;
  rows: Array<{ id: StatId; value: HTMLElement; gain: HTMLElement; gear: HTMLElement; minus: HTMLButtonElement; plus: HTMLButtonElement; cost: HTMLElement }>;
  /** (G4.29) บรรทัดใต้แถวค่า: + ที่ชี้หรือโฟกัสใช้กี่แต้ม ได้อะไร ขาดกี่แต้ม · ไม่ได้ชี้ = กติกาแต้ม (ทาง Novice เท่านั้น) */
  hint: HTMLElement;
  reset: HTMLButtonElement;
  confirm: HTMLButtonElement;
  confirmText: HTMLElement;
}

export class V88Windows {
  private readonly root: HTMLDivElement;
  private readonly stage: HTMLDivElement;
  private readonly stopSmoothing: () => void;
  private readonly panels: Record<PanelKey, HTMLElement>;
  /** ภาพที่หน้าต่างใช้ (โหลดไว้ตั้งแต่เริ่ม) · ภาพ V97 โหลดตอนเปิดครั้งแรก (loadV97Art) · read().artReady */
  // (G7.115) + ภาพช่องว่าง 7 ช่องของหน้าตัวละคร (~60 KB) ไม่รอ loadV97Art ตอนเปิดครั้งแรก
  // (G9.80 ต่อ) กรอบกระดาน (1.1 MB) ไม่โหลดตอนสร้าง: รอหลังจอเปิด หรือเปิดหน้าต่างแล้วโหลดทันที (board-picture.ts)
  private readonly preload: HTMLImageElement[] = [...d2ArtUrls().filter((u) => !laterPicture(u)), ...statChrome.map(v109Art), HUD_ASSETS.hero.url, HUD_ASSETS.icons.url, ...v97EmptySlotUrls()].map(preloadImage);
  /** (G7.115) ไอคอนของที่สวมอยู่ โหลดตั้งแต่ setEquipped ครั้งแรก (ตอนเข้าเกม) ถือไว้ให้ภาพอยู่ในหน่วยความจำ · คีย์ = url */
  private readonly wornArt = new Map<string, HTMLImageElement>();
  private opened = false;
  /** (G15.26) หน้าต่างที่แสดงอยู่ · opened = มีอย่างน้อยหนึ่งหน้าต่าง */
  private readonly shown: Record<PanelKey, boolean> = { character: false, bag: false };
  private v97Art: readonly HTMLImageElement[] = [];
  /** (G9.80 ต่อ 4) warmArt ลงทะเบียนครั้งเดียว (ตัวหยุดตอนจอเปลี่ยนแมพไม่ซ้อน) */
  private warmed = false;
  /** (G9.85) ฉากหลัง glade ตั้งแล้ว */
  private gladeSet = false;
  private bag: BagLine[] = [];
  private maxSlots = BAG_MAX_STACKS;
  private wallet: number | undefined;
  private stats: PlayerStats | undefined;
  /** (G4.4) ข้อมูลเติบโตล่าสุดจากเซิร์ฟเวอร์ · ยังไม่มี = ค่าสเตตัสขึ้น "—" ปุ่มกดไม่ได้ */
  private growth: GrowthView | undefined;
  /** (G4.4) แต้มที่จัดไว้ในเครื่อง ยังไม่ส่ง */
  private plan: StatPlan = emptyPlan();
  /** (G4.4) ส่งยืนยันแล้ว รอผล (ปุ่มทั้งหมดในครึ่งขวากดไม่ได้) */
  private statPending = false;
  /** (G4.66) กดรีเซ็ตฟรีไปแล้ว 1 ครั้ง รอกดยืนยัน (ตัวจับเวลาเลิกถาม) */
  private statsArmed: number | undefined;
  private cardResetBtn: HTMLButtonElement | undefined;
  /** (G4.22) ปุ่ม + ที่เมาส์ชี้หรือโฟกัสอยู่ (ยังไม่กด) · กดแล้วล้าง จนชี้ใหม่ */
  private hoverStat: StatId | undefined;
  /** (G4.29) ปุ่ม + ที่ชี้หรือโฟกัสอยู่ (รวมปุ่มที่กดไม่ได้) สำหรับบรรทัดคำแนะนำ · กดแล้วยังอยู่ ออกจากปุ่มจึงล้าง */
  private hintStat: StatId | undefined;
  private category: V88Category = "all";
  private query = "";
  private lockMode = false;
  private lockAvailable = false;
  private actions: ShopActions | undefined;
  /** กองที่ขอล็อก/ปลดล็อกแล้วรอผล → ค่าที่ขอ */
  private readonly lockPending = new Map<string, boolean>();
  /** (G7.178) ของใหม่ที่โผล่บนจอแล้วตั้งแต่เปิดกระเป๋ารอบนี้ */
  private readonly shownNew = new Set<string>();
  private newFrame = 0;
  /** กล่องรายละเอียดที่เปิดอยู่ (ชี้ช่องไหน) */
  private detail: { stackId: string; rect: Rect; bounds: { x: number; w: number }; at: PopupPlace; scrollTop: number; equippedSlot?: string; h: number; peek?: boolean; confirmStatReset?: boolean } | undefined;
  /** (อุปกรณ์ขั้น B) ของที่สวมอยู่ตามที่เซิร์ฟเวอร์ยืนยัน */
  private equipped: EquippedLine[] = [];
  /** (G7.129) ตัวเทียบของชุดที่ใส่อยู่ · สร้างใหม่เฉพาะเมื่อ comparerKey เปลี่ยน */
  private comparer = new GearComparer({ equipped: [] });
  private comparerKey = "";
  /** (G7.129) ช่องที่กล่องเทียบกำลังชี้ */
  private compared: { slot: HTMLElement; stackId: string } | undefined;
  private fit: V88Fit = v88Fit(1440, 810);
  private readonly offset: Record<PanelKey, { x: number; y: number }> = { character: { x: 0, y: 0 }, bag: { x: 0, y: 0 } };
  private readonly ui: BagUi;
  private readonly pu: PopUi;
  private readonly gridDrag: BagGridDrag;
  private readonly discardBox: DiscardBox;
  private readonly cu: CharUi;
  private fashionView!: FashionPanel;
  private fashionTabs?: [HTMLButtonElement,HTMLButtonElement];
  /** ข้อความคำแนะนำใต้ช่องอุปกรณ์ (ทดสอบ) */
  private cuTip!: HTMLElement;
  /** (G15.32) ปุ่ม "เลือกอาชีพ" (Novice Lv.10 ขึ้นไป) แทนแถวคำแนะนำ · กดแล้วเปิดหน้าต่างเลือกอาชีพ (ui/class-choice.ts) */
  private classBtn!: HTMLButtonElement;
  private classChoice: (() => void) | undefined;

  constructor(
    host: HTMLElement,
    private readonly deps: V88Deps,
  ) {
    ensureD2Style();
    ensureStyle();
    this.root = el("div", "d2 v88", host);
    this.root.hidden = true;
    this.stage = el("div", "d2-stage", this.root);
    this.stopSmoothing = smoothPanels(this.stage);
    const mk = (key: PanelKey, label: string) => {
      const p = el("section", `d2-panel v88-${key}`, this.stage);
      const [x, y, w, h] = V88_PANELS[key];
      place(p, x, y, w, h);
      p.style.setProperty("--d2-board", D2_BOARD_IMAGE());
      p.setAttribute("role", "dialog");
      p.setAttribute("aria-label", label);
      keepInside(p);
      p.hidden = true;
      return p;
    };
    this.panels = { character: mk("character", TH.v88.charTitle), bag: mk("bag", TH.v88.bagTitle) };
    this.cu = this.buildCharacter(this.panels.character);
    this.ui = this.buildBag(this.panels.bag);
    this.pu = this.buildPopup();
    this.gridDrag = new BagGridDrag(this.ui.grid);
    this.discardBox = new DiscardBox(this.root, (stackId, qty, sure) => this.actions?.discard?.(stackId, qty, sure) ?? false);
    if (touchMode()) this.touchLayout();
    this.fashionView=new FashionPanel(this.panels.character,{
      save:settings=>!!this.actions?.setFashion?.(settings),
      inspect:(slot,anchor)=>{const item=this.equipped.find(e=>e.slot===slot);if(item)this.placeDetail(anchor,this.panels.character,{stackId:item.stackId,equippedSlot:slot});},
      close:()=>this.openFashion(false),
      notice:text=>this.deps.notice(text,"info"),
    });
    // (G7.113) กล่องลอยในร้านและคลังนับชิ้นเซ็ตจากของที่สวมอยู่จริงเหมือนกล่องในกระเป๋า
    setItemCardContext(() => ({ equipped: this.equipped, equipmentClass: this.stats?.equipmentClass, level: this.stats?.level }));
    // (G7.129) ตัวเทียบชิ้นที่ชี้กับที่ใส่อยู่: กระเป๋า คลัง ร้าน และรางวัลเควสใช้ตัวเดียวกัน
    setGearComparer(() => this.comparer);
  }

  /** (G15.51) จอสัมผัส: เรียงชิ้นเดิมใหม่ให้เต็มจอ ไม่ย่อตัวหนังสือ */
  private touchLayout(): void {
    for (const k of PANEL_KEYS) this.panels[k].style.setProperty("--d2-board", d2BoardImageScaled(0.5));
    const head = (k: PanelKey) => this.panels[k].querySelector<HTMLElement>(".d2-head");
    touchFlow(this.panels.character, head("character"), { cols: [[0, 417, 340], [417, 800, 330]], hide: ".v88-divider,.v88-rule", fixed: ".v88-hero-panel" });
    touchFlow(this.panels.bag, head("bag"), { cols: [[0, 600, 340]], strips: [".v88-cat"], lists: ".v88-slots" });
  }

  // ---------- เปิด ปิด ----------

  get isOpen(): boolean {
    return this.opened;
  }

  /** หน้าต่างที่แสดงอยู่ (ทดสอบและ HUD) */
  isShown(key: PanelKey): boolean {
    return this.opened && this.shown[key];
  }

  /** (G7.112) ปุ่มกระเป๋าในเมนูและปุ่ม I: เปิดกระเป๋าคู่หน้าตัวละคร · ครบสองบานแล้วกดซ้ำ = ปิดทั้งคู่ (logic v88BagKey) */
  toggle(): void {
    const next = v88BagKey({ character: this.isShown("character"), bag: this.isShown("bag") });
    if (touchMode()) return this.toggleBag();
    if (!next.character && !next.bag) return this.close();
    for (const k of PANEL_KEYS) if (next[k]) this.open(k);
  }

  toggleBag(): void {
    if (this.isShown("bag")) this.hide("bag");
    else this.open("bag");
  }

  /** (G15.26) รูปโปรไฟล์ซ้ายบน: เปิด/ปิดเฉพาะหน้าตัวละคร (สเตตัส ลงแต้ม ของที่สวม) ไม่เปิดกระเป๋า */
  toggleCharacter(): void {
    if (this.isShown("character")) this.hide("character");
    else this.open("character");
  }

  open(key: PanelKey = "bag"): void {
    if (this.isShown(key)) return;
    needWindowPictures();
    // (G15.51) จอสัมผัสเปิดทีละหน้าต่าง
    if (touchMode()) for (const k of PANEL_KEYS) if (k !== key && this.isShown(k)) this.hide(k);
    if (!this.opened) {
      this.opened = true;
      // (G9.80 ต่อ 5 แก้ 2) ชุด V97 ที่ถือไว้ (ภาพร้าน ภาพหน้าต่างอื่น) เข้าคิว · ภาพของกระเป๋าบนจอมาจาก CSS/รูปบนจอเอง
      this.v97Art = loadV97Art(true);
      this.root.hidden = false;
      this.showGlade();
      document.addEventListener("keydown", this.onKey);
      document.addEventListener("pointerdown", this.onDocPointer, true);
      window.addEventListener("resize", this.onResize);
    }
    this.shown[key] = true;
    this.panels[key].hidden = false;
    if (key === "bag") {
      this.closeSheet();
      // เปิดกระเป๋าใหม่ทุกครั้ง: หมวดทั้งหมด ไม่มีคำค้นค้าง ไม่อยู่ในโหมดล็อก เริ่มที่แถวบนสุด
      this.category = "all";
      this.query = "";
      this.ui.search.value = "";
      this.lockMode = false;
    }
    this.layout();
    this.render();
    if (key === "bag") this.ui.grid.scrollTop = 0;
  }

  /**
   * (G9.85 · หัวหน้าสั่ง) ฉากหลังหน้าตัวละคร: โหลดไว้แล้ว (ชุด V97 ตอนว่าง) = ตั้งทันที · ยังไม่มา = รอรูปบนจอของหน้าต่างมาครบ (สูงสุด 6 วินาที)
   * วัดที่ 1.6 Mbps (ff6a282b): glade 700 kB เริ่มพร้อมไอคอนไอเทมตอนคลิก แบ่งเน็ตกัน ไอคอนครบ 11.1 วินาที
   */
  private showGlade(): void {
    if (this.gladeSet) return;
    const url = v97Art("glade");
    const set = (): void => {
      if (this.gladeSet) return;
      this.gladeSet = true;
      const panel = this.cu.hero.parentElement;
      if (panel) panel.style.backgroundImage = `url("${url}")`;
    };
    if (this.v97Art.some((i) => i.complete && i.naturalWidth > 0 && i.getAttribute("src") === url)) return set();
    afterWindowPictures(set);
  }

  /** ปิดหน้าต่างเดียว · ไม่เหลือหน้าต่างไหน = ปิดทั้งหมด */
  private hide(key: PanelKey): void {
    if (!this.opened) return;
    const d = this.detail;
    if (d && (key === "character") === (d.equippedSlot !== undefined)) this.closeDetail();
    if (key === "bag") {
      this.seeShown();
      this.discardBox.close();
      this.lockMode = false;
      this.hideCompare();
    }
    if (key === "character") this.hoverStat = this.hintStat = undefined;
    if (key === "character") this.closeSheet();
    this.shown[key] = false;
    this.panels[key].hidden = true;
    if (!PANEL_KEYS.some((k) => this.shown[k])) return this.close();
    this.render();
  }

  close(): void {
    if (!this.opened) return;
    this.seeShown();
    this.closeDetail();
    this.closeSheet();
    this.discardBox.close();
    this.opened = false;
    this.lockMode = false;
    // (G4.22) ปิดตอนเมาส์ยังชี้ + อยู่ ไม่มี pointerleave: ล้างที่ชี้ไว้ เปิดใหม่ไม่ค้างผลดูก่อนกด
    this.hoverStat = this.hintStat = undefined;
    for (const k of PANEL_KEYS) {
      this.shown[k] = false;
      this.panels[k].hidden = true;
    }
    this.root.hidden = true;
    this.removeListeners();
  }

  /**
   * (G7.115) หลังจอแรกปิด: โหลดภาพ V97 ทั้งชุด (glade 700 KB) ตอนเบราว์เซอร์ว่าง ไม่แย่งภาพแผนที่ตอนเข้าเกม
   * เปิดหน้าต่างก่อนนั้น = open() โหลดทันทีเหมือนเดิม (loadV97Art โหลดครั้งเดียว เรียกซ้ำไม่โหลดใหม่)
   */
  warmArt(): void {
    if (this.warmed) return;
    this.warmed = true;
    // (G9.80 ต่อ 2) และรอภาพในจอแรกกับรอบจอครบก่อน (ภาพรอบจอยังมาหลังจอเปิด)
    // (G9.80 ต่อ 4) จอเปลี่ยนแมพขึ้นก่อนเบราว์เซอร์ว่าง = รอปล่อยครั้งถัดไป
    const warm = (): void =>
      whenPicturesFree(() => whenIdle(() => {
        if (!picturesFree()) return warm();
        this.v97Art = loadV97Art(true);
      }));
    warm();
    // (G9.80 ต่อ 4 · หัวหน้าสั่ง) จอเปลี่ยนแมพขึ้นตอนชุดนี้ยังโหลด: หยุดรูปที่ยังไม่เสร็จ แล้วโหลดต่อหลังจอใหม่เปิดและรอบจอครบ
    onPicturesPaused(() => {
      if (pauseV97Art()) warm();
    });
  }

  /** (G15.32) ปุ่ม "เลือกอาชีพ" ในหน้าตัวละคร · open ไม่ใส่ = ซ่อนปุ่ม (ไม่ใช่ Novice หรือยังไม่ถึง Lv.10) */
  setClassChoice(open: (() => void) | undefined): void {
    this.classChoice = open;
    this.classBtn.hidden = !open;
    const tip = this.cuTip.parentElement;
    if (tip) tip.hidden = !!open;
  }

  /** (G15.27) HUD เปลี่ยนขนาด (แถบลัดย้าย) ขณะหน้าต่างเปิด: จัดใหม่ */
  relayout(): void {
    if (!this.opened) return;
    this.closeDetail();
    this.layout();
  }

  destroy(): void {
    this.stopSmoothing();
    this.removeListeners();
    this.root.remove();
  }

  private removeListeners(): void {
    document.removeEventListener("keydown", this.onKey);
    document.removeEventListener("pointerdown", this.onDocPointer, true);
    window.removeEventListener("resize", this.onResize);
  }

  // ---------- ข้อมูลจากฉาก ----------

  setBag(lines: readonly BagLine[], wallet: number | undefined, maxSlots?:number): void {
    if(maxSlots!==undefined)this.maxSlots=maxSlots;
    this.bag = lines.map((l) => ({ ...l }));
    this.wallet = wallet;
    for (const l of this.bag) if (this.lockPending.get(l.stackId) === (l.locked === true)) this.lockPending.delete(l.stackId);
    for (const id of [...this.lockPending.keys()]) if (!this.bag.some((l) => l.stackId === id)) this.lockPending.delete(id);
    if (this.detail && !this.detail.equippedSlot && !this.bag.some((l) => l.stackId === this.detail?.stackId)) this.closeDetail();
    this.discardBox.setBag(this.bag);
    if (this.opened) this.render();
  }

  /** (อุปกรณ์ขั้น B) ของที่สวมอยู่ทั้งชุด (แทนที่ของเดิม) */
  setFashion(settings:FashionSettings):void { this.fashionView.setSettings(settings); }
  private openFashion(open:boolean):void {
    this.closeDetail();
    this.panels.character.classList.toggle("fashion-open",open);
    this.fashionTabs?.forEach((button,i)=>{button.classList.toggle("on",i===Number(open));button.setAttribute("aria-pressed",String(i===Number(open)));});
    if(open){this.fashionView.setEquipped(this.equipped);this.fashionView.setStats(this.stats);this.fashionView.show();}
    else this.fashionView.hide();
  }
  setEquipped(lines: readonly EquippedLine[]): void {
    this.equipped = lines.map((l) => ({ ...l }));
    for (const url of wornIconUrls(lines.map((l) => l.itemTypeId))) if (!this.wornArt.has(url)) this.wornArt.set(url, preloadImage(url));
    this.fashionView.setEquipped(this.equipped);
    const d = this.detail;
    if (d?.equippedSlot && !this.equipped.some((e) => e.slot === d.equippedSlot && e.stackId === d.stackId)) this.closeDetail();
    this.refreshComparer();
    if (this.opened) this.render();
  }

  setStats(s: PlayerStats): void {
    const before = this.stats;
    this.stats = { ...s };
    this.fashionView.setStats(this.stats);
    if (this.opened) this.renderCharacter();
    // HP เปลี่ยนบ่อย: ผลเทียบเปลี่ยนเฉพาะเมื่อเลเวลหรืออาชีพเปลี่ยน
    if ((before?.level !== s.level || before?.equipmentClass !== s.equipmentClass) && this.refreshComparer() && this.opened) this.renderBag();
  }

  /** (G7.129) ตัวเทียบของชุดและสเตตัสตอนนี้ · true = ข้อมูลเปลี่ยน ผลเดิมใช้ไม่ได้แล้ว */
  private refreshComparer(): boolean {
    const g = this.growth, s = this.stats;
    const ctx: CompareContext = { equipped: this.equipped, equipmentClass: s?.equipmentClass, level: s?.level };
    if (g?.combat && g.stats && g.jobId && s) {
      ctx.source = { level: s.level, jobId: g.jobId, stats: g.stats, skillRanks: g.skillRanks ?? {}, combat: g.combat, sightDex: g.sightDex };
    }
    const key = compareKey(ctx);
    if (key === this.comparerKey) return false;
    this.comparerKey = key;
    this.comparer = new GearComparer(ctx);
    return true;
  }

  /** (G4.4) ข้อมูลเติบโตทั้งก้อน (แทนที่ของเดิม) · ตัดแต้มที่จัดไว้ให้ไม่เกินที่เหลือ */
  setGrowth(g: GrowthView): void {
    this.growth = { ...g, ...(g.stats ? { stats: { ...g.stats } } : {}), ...(g.statsAdded ? { statsAdded: { ...g.statsAdded } } : {}) };
    this.plan = fitPlan(this.statSource(), this.plan);
    if (this.opened) this.renderCharacter();
    if (this.refreshComparer() && this.opened) this.renderBag();
  }

  /** (G4.4) ผลคำขอลงแต้ม: เลิกรอ · สำเร็จ = ล้างที่จัดไว้ (ค่าใหม่มากับข้อมูลเติบโตแล้ว) */
  growthOutcome(o: GrowthOutcome): void {
    if (o.kind !== "stats") return;
    this.statPending = false;
    if (o.ok) this.plan = emptyPlan();
    if (this.opened) this.renderCharacter();
  }

  /** (G7.75 ทีม H) ค่าจากของที่สวมและใช้ได้จริง (ตรงกับเซิร์ฟเวอร์) */
  private wornGear(): GearTotals {
    return activeGearTotals(this.equipped, this.stats?.equipmentClass ?? "warrior");
  }

  /** (G4.22) ข้อมูลที่การดูผลก่อนกด + ใช้ · ไม่ครบ = ไม่แสดง */
  private previewSource(gear: GearTotals): PreviewSource | undefined {
    const g = this.growth;
    const s = this.stats;
    if (!g?.combat || !g.stats || !g.jobId || !s) return undefined;
    return { level: s.level, jobId: g.jobId, stats: g.stats, skillRanks: g.skillRanks ?? {}, combat: g.combat, gear: gearCombat(gear) };
  }

  /** (G4.66) ยังอยู่ในช่วงเลเวลที่คืนแต้มสเตตัสฟรี (เซิร์ฟเวอร์ตัดสินอีกครั้ง) */
  private get statResetFree(): boolean {
    return !!this.stats && !skillResetNeedsTicket(this.stats.level) && !!this.actions?.resetStatsFree;
  }

  /** แต้มสเตตัสที่ลงไว้เอง = ที่จะได้คืน */
  private statsSpent(): number {
    const added = this.growth?.statsAdded;
    return !added ? 0 : this.growth?.combat?.profile === "novice" ? novicePlanCost(added) : Object.values(added).reduce((n, v) => n + v, 0);
  }

  private askFreeStats(): void {
    if (this.statsSpent() <= 0) {
      this.disarmStats();
      this.deps.notice(TH.skills.resetPoints.nothing, "warn");
      return;
    }
    if (this.statsArmed === undefined) {
      this.statsArmed = window.setTimeout(() => this.disarmStats(), 6000);
      this.renderStats();
      return;
    }
    this.disarmStats();
    this.actions?.resetStatsFree?.();
  }

  private disarmStats(): void {
    window.clearTimeout(this.statsArmed);
    this.statsArmed = undefined;
    if (this.opened) this.renderStats();
  }

  private statSource(): StatSource | undefined {
    const g = this.growth;
    if (!g?.stats || typeof g.statPoints !== "number") return;
    // Stat allocation caps exclude passive bonuses.
    // (G7.108) Novice: g.stats includes worn gear, but the server cap (allocateNovice) counts only points, base and job.
    const novice = g.combat?.profile === "novice";
    const worn = novice ? this.wornGear().stats : undefined;
    // (G4.29) ทาง Novice: ค่ายิ่งสูงยิ่งใช้แต้มมาก คิดจาก 5 + แต้มที่ลงเอง (statsAdded) · แบบเดิม 1 แต้มต่อ +1
    return { stats: capStats(g.stats, sightDexOf(g), worn), statPoints: g.statPoints, ...(novice && g.statsAdded ? { added: g.statsAdded } : {}) };
  }

  setActions(a: ShopActions): void {
    this.actions = a;
  }

  setLockAvailable(available: boolean): void {
    this.lockAvailable = available;
    if (!available) this.lockMode = false;
    if (this.opened) this.render();
  }

  outcome(o: ShopOutcome): void {
    if (o.kind !== "lock") return;
    if (o.stackId) this.lockPending.delete(o.stackId);
    if (this.opened) this.render();
  }

  // ---------- จัดวาง ----------

  private layout(): void {
    const host = this.root.parentElement;
    if (!host) return;
    if (touchMode()) return void (this.fit = { ...this.fit, scale: 1, x: 0, y: 0 });
    const r = host.getBoundingClientRect();
    this.fit = v88Fit(r.width || window.innerWidth, r.height || window.innerHeight, this.deps.hotbarTop?.());
    this.stage.style.transform = `translate(${this.fit.x}px, ${this.fit.y}px) scale(${this.fit.scale})`;
    // (G15.26) กระเป๋าชิดขวาจอ ตัวละครชิดซ้าย
    this.panels.bag.style.left = `${this.panelX("bag")}px`;
    this.clampOffsets();
  }

  /** ขอบซ้ายของหน้าต่าง (หน่วยผัง) ก่อนผู้เล่นลากย้าย */
  private panelX(key: PanelKey): number {
    return V88_PANELS[key][0] + (key === "bag" ? this.fit.bagShift : 0);
  }

  /** ส่วนของผังที่อยู่บนจอ (หน่วยผัง) */
  private viewBounds(): Rect {
    const host = this.root.parentElement?.getBoundingClientRect();
    const s = this.fit.scale;
    return { x: -this.fit.x / s, y: -this.fit.y / s, w: (host?.width ?? window.innerWidth) / s, h: (host?.height ?? window.innerHeight) / s };
  }

  /** หน้าต่างที่ลากไว้ต้องเหลือหัวบนจอเสมอ */
  private closeSheet(focus = false): void {
    const {toggle,sheet}=this.cu.stat;
    sheet.hidden=true;
    toggle.setAttribute("aria-expanded","false");
    if (focus) toggle.focus({preventScroll:true});
  }

  private positionSheet(): void {
    const sheet=this.cu.stat.sheet;
    if(sheet.hidden) return;
    const view=this.viewBounds();
    const [x,y,w]=V88_PANELS.character;
    const pos=this.offset.character;
    const width=Math.min(426,view.w-16), height=Math.min(764,view.h-16);
    const right=x+pos.x+w+12, left=x+pos.x-width-12;
    const target=right+width>view.x+view.w && left>=view.x ? left : right;
    place(sheet, Math.max(view.x+8,Math.min(target,view.x+view.w-width-8)),
      Math.max(view.y+8,Math.min(y+pos.y,view.y+view.h-height-8)),width,height);
  }

  private clampOffsets(): void {
    this.positionSheet();
    const v = this.viewBounds();
    for (const key of ["character", "bag"] as const) {
      const o = this.offset[key];
      const [, y, w] = V88_PANELS[key];
      const x = this.panelX(key);
      o.x = Math.min(v.x + v.w - 80 - x, Math.max(v.x - w + 80 - x, o.x));
      o.y = Math.min(v.y + v.h - 60 - y, Math.max(v.y - y, o.y));
      this.panels[key].style.translate = `${o.x}px ${o.y}px`;
    }
  }

  /** ลากหัวหน้าต่างเพื่อย้าย (ปุ่มในหัวยังกดได้ตามปกติ) */
  private mover(head: HTMLElement, key: PanelKey): void {
    head.addEventListener("pointerdown", (e) => {
      if (touchMode() || e.button !== 0 || (e.target as HTMLElement).closest("button")) return;
      e.preventDefault();
      this.closeDetail();
      const start = { x: e.clientX, y: e.clientY, ox: this.offset[key].x, oy: this.offset[key].y };
      head.setPointerCapture(e.pointerId);
      head.classList.add("dragging");
      const move = (m: PointerEvent) => {
        this.offset[key].x = start.ox + (m.clientX - start.x) / this.fit.scale;
        this.offset[key].y = start.oy + (m.clientY - start.y) / this.fit.scale;
        this.clampOffsets();
      };
      const up = () => {
        head.classList.remove("dragging");
        head.removeEventListener("pointermove", move);
        head.removeEventListener("pointerup", up);
        head.removeEventListener("pointercancel", up);
      };
      head.addEventListener("pointermove", move);
      head.addEventListener("pointerup", up);
      head.addEventListener("pointercancel", up);
    });
  }

  private closeButton(parent: HTMLElement, label: string, onClick: () => void): HTMLButtonElement {
    const b = el("button", "d2-close d2-abs", parent);
    b.type = "button";
    b.setAttribute("aria-label", label);
    img(D2_CLOSE, "", b);
    b.addEventListener("click", onClick);
    return b;
  }

  // ---------- สร้างหน้าต่างตัวละคร ----------

  private buildCharacter(p: HTMLElement): CharUi {
    const [, , w] = V88_PANELS.character;
    const head = el("div", "d2-head", p);
    place(head, 0, 0, w, 80);
    const crest = img(D2_CREST, "d2-abs", head);
    place(crest, 26, 22, 46, 46);
    const title = el("span", "d2-title d2-abs", head);
    place(title, 86, 26, 170, 36);
    title.textContent = TH.v88.charTitle;
    // (G4.4) หน้าต่างกว้างตาม V88: จุดลาก 381 · ปุ่มปิดห่างขอบขวา 54 เท่าเดิม
    sprite("move", head, 381, 38, "d2-move").title = TH.d2.move;
    place(this.closeButton(head, TH.d2.close, () => this.hide("character")), w - 54, 30);
    this.mover(head, "character");

    const sec = el("div", "v88-section d2-abs", p);
    place(sec, 26, 100, 370, 32);
    sec.classList.add("v88-equipment-tabs");
    const gearTab=el("button","on",sec);gearTab.textContent="อุปกรณ์";gearTab.type="button";gearTab.onclick=()=>this.openFashion(false);
    const fashionTab=el("button","",sec);fashionTab.type="button";fashionTab.textContent="แฟชั่น";fashionTab.prepend(img("/art/fashion/hanger.webp","vf-tab-icon",fashionTab));fashionTab.onclick=()=>this.openFashion(true);
    this.fashionTabs=[gearTab,fashionTab];

    // แผงกลาง: ฉากหลัง glade ของ V97 (ไม่มีตัวละครในภาพ) ชื่อ อาชีพ เลเวล ตัวละคร (ภาพยืน warrior/idle.png ที่ใช้ในเกมอยู่แล้ว)
    // เงาย้ายไปกลางแท่น (footAnchor) · ช่องอุปกรณ์ว่างใช้ภาพพื้นตามรหัสช่อง (empty-*) เป็นพื้นหลัง ไม่เพิ่มลูก DOM
    const panel = el("div", "v88-hero-panel d2-abs", p);
    const [gx, gy] = V97_GLADE.at;
    place(panel, gx, gy, V97_GLADE.size[0], V97_GLADE.size[1]);
    // (G9.85) ฉากหลัง (700 kB) ตั้งตอนเปิดหน้าต่าง หลังภาพเล็กกับไอคอนของหน้าต่างมาครบ (showGlade) · ระหว่างรอเป็นสีพื้น (C.grass)
    const name = el("b", "v88-hero-name d2-abs", panel);
    place(name, 81, 12, 208, 34);
    const cls = el("span", "v88-hero-cls d2-abs", panel);
    place(cls, 75, 46, 220, 24);
    const [fx, fy] = V97_GLADE.foot;
    const [sw, sh] = V97_SHADOW;
    const shadow = el("i", "v88-hero-shadow d2-abs", panel);
    place(shadow, fx - sw / 2, fy - sh / 2, sw, sh);
    const hero = img(HUD_ASSETS.hero.url, "v88-hero d2-abs", panel);
    const [hx, hy, hw, hh] = V97_GLADE.hero;
    place(hero, hx, hy, hw, hh);
    const equip = V88_EQUIP_SLOTS.map((s) => {
      const e = V97_EMPTY_SLOT[s.id];
      const [x, y] = e.at;
      const slot = el("div", "v88-equip d2-abs", panel);
      slot.style.backgroundImage = `url("${v97Art(e.id)}")`;
      place(slot, x, y, 58, 58);
      slot.dataset.slot = s.id;
      slot.setAttribute("aria-label", `${TH.v88.equip[s.id]} ${TH.v88.emptySlot}`);
      // (อุปกรณ์ขั้น B) คลิกช่องที่มีของ = ดูรายละเอียด + ปุ่มถอด · (G7.113) ชี้ค้าง = กล่องขึ้นเอง · (G7.114) ดับเบิลคลิก = ถอด
      slot.addEventListener("click", (e) => this.pressEquipSlot(slot, e));
      // (G7.205) ลากเครื่องประดับที่สวมอยู่: ไปอีกช่อง = ย้ายหรือสลับ · ลงกระเป๋า = ถอด
      if (isAccessorySlot(s.id)) slot.addEventListener("pointerdown", (e) => {
        const item = this.equipped.find((w) => w.slot === s.id);
        if (item && e.pointerType !== "touch") this.deps.onItemPointerDown?.(e, item.itemTypeId, item.stackId);
      });
      bindHover(slot, () => this.peekEquip(slot), () => this.unpeek(), () => hoverDelay(this.pinned));
      const label = el("span", "v88-equip-label d2-abs", panel);
      place(label, x - 14, y + 60, 86, 20);
      label.textContent = TH.v88.equip[s.id] ?? s.id;
      return slot;
    });

    // HP · (G4.4) MP จาก S2C.growth ใต้ HP ตาม V88
    const hpLabel = el("span", "v88-stat-label d2-abs", p);
    place(hpLabel, 31.5, 556, 40, 26);
    hpLabel.textContent = TH.v88.hp;
    const hpBar = el("div", "v88-bar d2-abs", p);
    place(hpBar, 75.5, 556, 317, 26);
    const hpFill = el("i", "v88-bar-fill", hpBar);
    const hpText = el("span", "v88-bar-text", hpBar);
    const mpLabel = el("span", "v88-stat-label d2-abs", p);
    place(mpLabel, 31.5, 597, 40, 26);
    mpLabel.textContent = TH.v88.mp;
    const mpBar = el("div", "v88-bar d2-abs", p);
    place(mpBar, 75.5, 597, 317, 26);
    const mpFill = el("i", "v88-bar-fill mp", mpBar);
    const mpText = el("span", "v88-bar-text mp", mpBar);

    // Base Lv (ซ้าย) และ Job Lv (ขวา) คนละครึ่งตาม V88
    const lv = el("span", "v88-lv d2-abs", p);
    place(lv, 31.5, 640, 110, 24);
    const lvPct = el("span", "v88-lv-pct d2-abs", p);
    place(lvPct, 141.5, 640, 60, 24);
    const exp = el("div", "v88-exp d2-abs", p);
    place(exp, 31.5, 668, 170, 9);
    const expFill = el("i", "v88-exp-fill", exp);
    const jobLv = el("span", "v88-lv d2-abs", p);
    place(jobLv, 221.5, 640, 110, 24);
    const jobPct = el("span", "v88-lv-pct d2-abs", p);
    place(jobPct, 331.5, 640, 60, 24);
    const jobExp = el("div", "v88-exp d2-abs", p);
    place(jobExp, 221.5, 668, 170, 9);
    const jobFill = el("i", "v88-exp-fill job", jobExp);

    const tip = el("div", "v88-tip d2-abs", p);
    place(tip, 31.5, 700, 361, 24);
    infoDot(tip);
    const tipText = el("span", "", tip);
    tipText.textContent = TH.v88.equipTip;
    this.cuTip = tipText;
    // (G15.32) แทนแถบเขียว Novice ซ้ายจอ: ปุ่มอยู่แถวคำแนะนำ ขึ้นเฉพาะ Novice ที่ Lv.10 ขึ้นไป (ฉากบอกผ่าน setClassChoice)
    const classBtn = tabButton(p, "d2-abs v88-class-btn", "เลือกอาชีพ");
    place(classBtn, 31.5, 692, 361, 40);
    classBtn.dataset.novice = "open";
    classBtn.hidden = true;
    classBtn.addEventListener("click", () => this.classChoice?.());
    this.classBtn = classBtn;
    const stat = this.buildStats(p);
    return { name, cls, hero, equip, hpFill, hpText, lv, lvPct, expFill, mpFill, mpText, jobLv, jobPct, jobFill, stat };
  }

  /** (G4.4) ครึ่งขวา "ค่าสเตตัส" ตาม V88: หัว + แต้มเหลือ · 6 แถว − + · คืนแต้ม · ยืนยันการปรับ */
  private buildStats(p: HTMLElement): StatUi {
    const S = V88_STAT;
    const divider = el("i", "v88-divider d2-abs", p);
    place(divider, S.divider, 100, 2, 640);
    const head = el("div", "v88-section v88-stat-head d2-abs", p);
    place(head, S.head.x, S.head.y, S.head.w, S.head.h);
    el("span", "", head).textContent = TH.v88.statTitle;
    const left = el("span", "v88-stat-left", head);
    const rule = el("i", "v88-rule d2-abs", p);
    place(rule, S.rule.x, S.rule.y, S.rule.w, 2);
    const R = S.rows;
    const rows = STAT_IDS.map((id, i) => {
      const top = R.y + i * R.gap - R.h / 2;
      const key = id.toUpperCase();
      const k = el("b", "v88-stat-key d2-abs", p);
      place(k, R.key, top, 60, R.h);
      k.textContent = key;
      const n = el("span", "v88-stat-name d2-abs", p);
      place(n, R.name, top, 90, R.h);
      n.textContent = TH.v88.statNames[id] ?? id;
      const v = el("span", "v88-stat-value d2-abs", p);
      // (G7.77) กว้างขึ้นทางซ้ายเผื่อส่วนจากอุปกรณ์ ขอบขวาเท่าเดิม
      place(v, R.valueRight - 92, top, 92, R.h);
      const value = el("span", "", v);
      const gain = el("span", "v88-gain", v);
      const gear = el("span", "v88-gear", v);
      const minus = this.statButton(p, "less", R.minus, top, TH.v88.statLess(key), () => this.changePlan(removePoint(this.plan, id)));
      const plus = this.statButton(p, "more", R.plus, top, TH.v88.statMore(key), () => this.changePlan(addPoint(this.statSource(), this.plan, id)));
      minus.dataset.stat = plus.dataset.stat = id;
      // (G4.29) ป้ายแต้มที่ +1 ครั้งถัดไปใช้ มุมขวาบนของปุ่ม + (ทาง Novice) · ไม่รับการกด
      // สูง 16 เริ่มเหนือปุ่ม 6 = ช่องว่างระหว่างแถวพอดี ไม่ทับปุ่มแถวบน
      const cost = el("span", "v88-stat-cost d2-abs", p);
      cost.setAttribute("aria-hidden", "true");
      place(cost, R.plus + R.button - 12, top - (R.gap - R.h), 20, 16);
      // (G4.22) ชี้หรือโฟกัส + = ดูผลก่อนกด · กดแล้วเลิกดู (แสดงเป็นแต้มที่จัดไว้แทน)
      // (G4.29) บรรทัดคำแนะนำตามปุ่มที่ชี้อยู่ รวมปุ่มที่แต้มไม่พอ (aria-disabled จึงยังชี้และโฟกัสได้) · กดแล้วยังบอกขั้นถัดไป
      const hover = (on: boolean) => {
        const next = on ? id : this.hoverStat === id ? undefined : this.hoverStat;
        const hint = on ? id : this.hintStat === id ? undefined : this.hintStat;
        if (next !== this.hoverStat || hint !== this.hintStat) (this.hoverStat = next), (this.hintStat = hint), this.renderStats();
      };
      plus.addEventListener("pointerenter", () => hover(true));
      plus.addEventListener("pointerleave", () => hover(false));
      plus.addEventListener("focus", () => hover(true));
      plus.addEventListener("blur", () => hover(false));
      plus.addEventListener("click", () => {
        if (this.hoverStat === id) (this.hoverStat = undefined), this.renderStats();
      });
      return { id, value, gain, gear, minus, plus, cost };
    });
    // (G4.29) ใต้แถว LUK กว้างถึงขอบขวาของปุ่ม + (เลยไปคือกรอบไม้ของหน้าต่าง) · ปุ่มคืนแต้มอยู่ต่ำลงไป
    const hint = el("div", "v88-stat-hint d2-abs", p);
    place(hint, R.key, R.y + (STAT_IDS.length - 1) * R.gap + R.h / 2 + 1, R.plus + R.button - R.key, 20);
    const cardReset = el("button","d2-abs v88-stat-reset v88-card-reset",p);
    cardReset.type="button";
    cardReset.textContent="รีเซ็ต";
    place(cardReset,S.cardReset[0],S.cardReset[1],S.cardReset[2],40);
    // (G4.66 เจ้าของสั่ง 2 ม.ค. 2027) ถึงเลเวล 30 กดคืนแต้มสเตตัสได้ฟรีที่นี่ ไม่ใช้การ์ด · กดครั้งแรกถาม กดซ้ำยืนยัน
    const tip=()=>this.statResetFree ? itemTip().showRequirement(cardReset,undefined,FREE_STATS.rule(SKILL_RESET.freeUntilLevel))
      : itemTip().showRequirement(cardReset,ITEM.statResetCard,"ต้องใช้การ์ดรีเซ็ตสเตตัส 1 ใบ");
    bindHover(cardReset,tip,()=>itemTip().hide(cardReset));
    cardReset.addEventListener("focus",tip);
    cardReset.addEventListener("blur",()=>itemTip().hide(cardReset));
    cardReset.onclick=()=>{
      itemTip().hide(cardReset);
      if(this.statResetFree){this.askFreeStats();return;}
      const card=STAT_RESET_CARDS.flatMap(id=>this.bag.filter(l=>l.itemTypeId===id && !l.locked && l.qty>0))[0];
      if(!card){this.deps.notice("ต้องใช้การ์ดรีเซ็ตสเตตัส 1 ใบ","warn");return;}
      this.placeDetail(cardReset,p,{stackId:card.stackId});
      if(this.detail){this.detail.confirmStatReset=true;this.render();this.fitDetail();}
    };
    this.cardResetBtn=cardReset;
    // คืนแต้ม = ล้างที่จัดไว้ (ยังไม่ส่ง)
    const reset = el("button", "d2-abs v88-stat-reset", p);
    reset.type = "button";
    reset.textContent = TH.v88.statReset;
    place(reset, S.reset[0], S.reset[1], S.reset[2], 40);
    reset.addEventListener("click", () => this.changePlan(emptyPlan()));
    const confirm = el("button", "d2-abs v88-stat-confirm", p);
    confirm.type = "button";
    place(confirm, S.confirm[0], S.confirm[1], S.confirm[2], 40);
    const confirmText = el("span", "", confirm);
    confirm.addEventListener("click", () => this.confirmStats());
    const combat = el("section", "v88-combat d2-abs", p);
    place(combat, S.head.x, 467, S.head.w, 270);
    const combatHead = el("div", "v88-section", combat);
    combatHead.textContent = "พลังต่อสู้";
    const toggle = el("button", "v88-more", combatHead);
    toggle.textContent = "รายละเอียด  ›";
    toggle.setAttribute("aria-expanded","false");
    const sheet = el("section","v88-sheet",this.stage);
    sheet.setAttribute("role","region");
    sheet.setAttribute("aria-label","รายละเอียดพลังต่อสู้");
    sheet.hidden = true;
    keepInside(sheet);
    const title = el("div","v88-sheet-title",sheet);
    title.textContent = "รายละเอียดพลังต่อสู้";
    const back = el("button","",title);
    back.textContent = "×";
    back.setAttribute("aria-label","ปิดรายละเอียดพลังต่อสู้");
    const body = el("div","v88-sheet-body",sheet);
    back.onclick=()=>this.closeSheet(true);
    toggle.onclick=()=>{
      if(!sheet.hidden) return this.closeSheet(true);
      this.closeDetail();
      sheet.hidden=false;
      toggle.setAttribute("aria-expanded","true");
      this.positionSheet();
      this.renderStats();
      back.focus({preventScroll:true});
    };
    // (G4.20) ค่าจาก S2C.growth.combat ผ่าน combatRows · HP สูงสุดจากแถบตัวละคร
    const values = {} as StatUi["combat"];
    const gains = {} as StatUi["combatGain"];
    const gears = {} as StatUi["combatGear"];
    for (const key of combatIcons) {
      const row = el("div", "v88-combat-row", combat);
      row.dataset.combat = key;
      windowPicture(v109Art(key), img("", "", row, true));
      el("span", "", row).textContent = COMBAT_ROW_LABELS[key];
      values[key] = el("b", "", row);
      values[key].textContent = "—";
      gains[key] = el("span", "v88-gain", row);
      gears[key] = el("span", "v88-gear", row);
    }
    return { left, rows, hint, reset, confirm, confirmText, combat: values, combatGain: gains, combatGear: gears, combatHead, toggle, sheet, body };
  }

  /** ปุ่ม − / + ของแถวสเตตัส: พื้น V109 กับภาพ V97 minus/plus 14 × 14 (เหมือนตะกร้าร้าน) */
  private statButton(p: HTMLElement, cls: "less" | "more", x: number, y: number, aria: string, onClick: () => void): HTMLButtonElement {
    const b = el("button", `v88-stat-btn ${cls} d2-abs`, p);
    b.type = "button";
    place(b, x, y, V88_STAT.rows.button, V88_STAT.rows.h);
    // (G9.80 ต่อ 2) ไอคอนในหน้าต่างที่ยังปิด: รอภาพในจอแรกครบ · เปิดหน้าต่าง = เริ่มทันที
    const icon = windowPicture(v97Art(cls === "less" ? "minus" : "plus"), img("", "d2-step-ico", b, true));
    icon.setAttribute("aria-hidden", "true");
    icon.width = icon.height = V97_STEP_ICON;
    b.setAttribute("aria-label", aria);
    b.addEventListener("click", onClick);
    return b;
  }

  private changePlan(next: StatPlan): void {
    if (this.statPending) return;
    this.plan = next;
    this.renderStats();
  }

  /** ยืนยันการปรับ: ส่งครั้งเดียว ระหว่างรอผลกดอะไรในครึ่งขวาไม่ได้ */
  private confirmStats(): void {
    if (this.statPending || planTotal(this.plan) === 0 || !this.statSource()) return;
    if (this.actions?.allocateStats?.(planToAdd(this.plan))) this.statPending = true;
    this.renderStats();
  }

  // ---------- สร้างหน้าต่างกระเป๋า ----------

  private buildBag(p: HTMLElement): BagUi {
    const [, , w] = V88_PANELS.bag;
    const head = el("div", "d2-head", p);
    place(head, 0, 0, w, 80);
    const ico = hudIcon(ICON.bag, head, 40, "d2-abs");
    place(ico, 28, 22);
    const title = el("span", "d2-title d2-abs", head);
    place(title, 82, 26, 130, 36);
    title.textContent = TH.v88.bagTitle;
    sprite("move", head, 228, 38, "d2-move").title = TH.d2.move;
    // ช่องเหรียญ V97: เหรียญ HUD 26 + ยอดจากเกม · ยึดขอบขวา ยอดยาวขยายไปทางซ้าย (renderBag)
    const pill = walletPill(head, "bag");
    const walletText = pill.querySelector("span")!;
    pill.title = TH.v88.coins;
    place(this.closeButton(head, TH.d2.close, () => this.hide("bag")), 538, 30);
    this.mover(head, "bag");

    const hint = el("span", "v88-hint d2-abs", p);
    place(hint, 27, 101, 270, 30);
    const capacity = el("span", "v88-capacity d2-abs", p);
    place(capacity, 300, 101, 266, 30);

    const searchBox = el("label", "d2-field d2-abs", p);
    skin(searchBox, "search");
    place(searchBox, 25.5, 142, 540, 43);
    const search = el("input", "d2-input", searchBox);
    search.type = "search";
    search.placeholder = TH.v88.search;
    search.setAttribute("aria-label", TH.v88.search);
    search.addEventListener("input", () => {
      this.query = search.value;
      this.closeDetail();
      this.ui.grid.scrollTop = 0;
      this.renderBag();
    });

    // (G7.160 เจ้าของสั่ง 31 ธ.ค.) กดครั้งเดียวจัดทั้งใบ กลายเป็นตำแหน่งปัจจุบันเลย
    const arrangeBtn = tabButton(p, "d2-abs v88-arrange", TH.v88.arrange);
    arrangeBtn.title = TH.v88.arrangeTip;
    place(arrangeBtn, 25.5, 196, 371, 41);
    arrangeBtn.addEventListener("click", () => {
      this.closeDetail();
      this.ui.grid.scrollTop = 0;
      this.actions?.arrangeBag?.();
    });

    const lockBtn = tabButton(p, "d2-abs d2-lock", "");
    place(lockBtn, 408.5, 196, 157, 41);
    lockBtn.addEventListener("click", () => this.toggleLockMode());

    const cats = {} as Record<V88Category, HTMLButtonElement>;
    V88_CATEGORIES.forEach((c, i) => {
      const b = el("button", "d2-btn d2-abs v88-cat", p);
      b.type = "button";
      skin(b, "tab");
      place(b, 25.5, 252 + i * 57.5, 137, 49);
      windowPicture(c==="fashion"?"/art/fashion/hanger.webp":v97Art(V97_BAG_ICON[c]), img("", "v88-cat-img", b, true)).setAttribute("aria-hidden", "true");
      el("span", "", b).textContent = TH.v88.categories[c] ?? c;
      b.dataset.cat = c;
      b.addEventListener("click", () => {
        if (this.category === c) return;
        this.category = c;
        if(c==="fashion" && this.isShown("character") && !this.fashionView.open) this.openFashion(true);
        this.closeDetail();
        this.ui.grid.scrollTop = 0;
        this.renderBag();
      });
      cats[c] = b;
    });

    const grid = el("div", "v88-slots d2-abs", p);
    place(grid, 181, 251, 394, 2 * 4 + V88_GRID.rows * V88_GRID.slot + (V88_GRID.rows - 1) * V88_GRID.gap);
    grid.setAttribute("role", "grid");
    grid.setAttribute("aria-label", TH.v88.bagTitle);
    // เลื่อนรายการ = กล่องรายละเอียดไม่ชี้ช่องเดิมแล้ว ปิดทิ้ง (ยกเว้นเลื่อนที่เกมทำเองตอนเปิดกล่อง)
    grid.addEventListener(
      "scroll",
      () => {
        if (this.detail && Math.abs(grid.scrollTop - this.detail.scrollTop) > 2) this.closeDetail();
      },
      { passive: true },
    );
    // (G7.178) คอมเลื่อนที่ตาราง มือถือเลื่อนทั้งหน้า (.tf-body): ฟังจากหน้าต่าง
    p.addEventListener("scroll", () => this.queueShownNew(), { passive: true, capture: true });
    // (G7.159) หยิบของด้วยนิ้วอยู่: หน้าต่างไม่เลื่อนตาม · ต้องฟังไว้ก่อนนิ้วแตะ (Safari)
    grid.addEventListener("touchmove", (e) => { if (this.deps.dragging?.()) e.preventDefault(); }, { passive: false });
    return { wallet: pill, walletText, capacity, hint, search, arrangeBtn, lockBtn, cats, grid };
  }

  // ---------- กล่องรายละเอียด (ชี้ที่ช่อง) ----------

  private buildPopup(): PopUi {
    const pop = el("div", "v88-pop", this.stage);
    pop.hidden = true;
    pop.setAttribute("role", "dialog");
    pop.style.setProperty("--v88-board", d2BoardImageScaled(0.84));
    keepInside(pop);
    // ลูกศร V97 (24 × 12) วางที่ arrowX − 12 · ขึ้น = ซ้อนขอบบนกรอบ 2 หน่วย · ลง = ซ้อนขอบล่าง (openDetail)
    const arrow = windowPicture(v97Art("pointer-up"), img("", "v88-arrow", pop, true));
    arrow.setAttribute("aria-hidden", "true");
    const ico = el("div", "v88-pop-ico d2-abs", pop);
    skin(ico, "slot-item");
    place(ico, 22, 12, 52, 52);
    const name = el("b", "v88-pop-name d2-abs", pop);
    place(name, 88, 12, 216, 28);
    const sub = el("span", "v88-pop-sub d2-abs", pop);
    place(sub, 88, 40, 216, 22);
    place(this.closeButton(pop, TH.v88.detailClose, () => this.closeDetail()), 312, 20);
    const body = el("div", "v88-pop-body", pop);
    const card = el("div", "", body);
    const acts = el("div", "v88-pop-acts", body);
    const lockBtn = tabButton(acts, "d2-lock v88-pop-lock", "");
    lockBtn.addEventListener("click", () => {
      if (this.detail) this.requestLock(this.detail.stackId);
    });
    const equipBtn = tabButton(acts, "v88-pop-equip", "");
    equipBtn.hidden = true;
    equipBtn.addEventListener("click", () => this.pressEquipButton());
    // (G7.161) ทิ้งของ: เปิดกล่องยืนยันเสมอ
    const discardBtn = tabButton(acts, "v88-pop-discard", TH.discard.go);
    discardBtn.addEventListener("click", () => {
      if (this.detail) this.askDiscard(this.detail.stackId);
    });
    const equipNote = el("span", "v88-pop-note", body);
    const lockNote = el("span", "v88-pop-note", body);
    return { pop, arrow, ico, name, sub, body, card, lockBtn, lockNote, equipBtn, equipNote, discardBtn };
  }

  private slotOf(stackId: string): HTMLElement | undefined {
    return [...this.ui.grid.children].find((n) => (n as HTMLElement).dataset.stack === stackId) as HTMLElement | undefined;
  }

  private openDetail(stackId: string, peek = false): void {
    const slot = this.slotOf(stackId);
    if (!slot) return;
    // (G7.113) ชี้เฉย ๆ ไม่เลื่อนรายการ (ของใต้เมาส์จะเลื่อนหนี) · วางกล่องตามที่ช่องโผล่อยู่
    if (peek) {
      if (this.peekCompare(slot, stackId)) return;
      return this.placeDetail(slot, this.panels.bag, { stackId, peek });
    }
    // ช่องที่โผล่ไม่เต็ม (เลื่อนค้างครึ่งแถว) เลื่อนรายการให้เห็นทั้งช่องก่อน กล่องจะได้ชี้ตรงช่อง
    // เลื่อนเฉพาะรายการเอง ไม่ใช้ scrollIntoView (มันเลื่อนทั้งหน้าเว็บไปด้วย 4 px ทำให้ฉากเกมขยับ)
    const s = this.fit.scale;
    const grid = this.ui.grid;
    const g = grid.getBoundingClientRect();
    const sr = slot.getBoundingClientRect();
    const pad = 4 * s;
    if (sr.top < g.top + pad) grid.scrollTop -= (g.top + pad - sr.top) / s;
    else if (sr.bottom > g.bottom - pad) grid.scrollTop += (sr.bottom - g.bottom + pad) / s;
    this.placeDetail(slot, this.panels.bag, { stackId });
  }

  /**
   * (G7.129) ชี้อุปกรณ์ที่อาชีพเราใส่ได้: สองกล่องเทียบกับชิ้นที่ใส่อยู่ (กล่องลอยตัวเดียวกับร้านและคลัง)
   * คลิก = กล่องปักหมุดแบบเดิม · false = ของชิ้นนี้ไม่มีอะไรให้เทียบ ใช้กล่องเดียวแบบเดิม
   */
  private peekCompare(slot: HTMLElement, stackId: string): boolean {
    const line = this.bag.find((l) => l.stackId === stackId);
    if (!line || !this.comparer.compare(line)) return false;
    this.closeDetail();
    this.compared = { slot, stackId };
    itemTip().show(slot, line);
    return true;
  }

  private hideCompare(): void {
    if (!this.compared) return;
    itemTip().hide(this.compared.slot);
    this.compared = undefined;
  }

  /** (อุปกรณ์ขั้น B) คลิกช่องในหน้าต่างตัวละครที่มีของ: รายละเอียด + ปุ่มถอด */
  private openEquippedDetail(slotId: string, peek = false): void {
    const slot = this.cu.equip.find((e) => e.dataset.slot === slotId);
    const item = this.equipped.find((e) => e.slot === slotId);
    if (!slot || !item) return;
    this.placeDetail(slot, this.panels.character, { stackId: item.stackId, equippedSlot: slotId, ...(peek ? { peek } : {}) });
  }

  /** วางกล่องรายละเอียดชี้ที่ช่อง (ช่องกระเป๋าหรือช่องอุปกรณ์) แล้ววาดใหม่ */
  private placeDetail(slot: HTMLElement, within: HTMLElement, who: { stackId: string; equippedSlot?: string; peek?: boolean }): void {
    this.hideCompare();
    // (G7.113) กล่องที่ขึ้นตอนชี้ไม่ปิดแผ่นค่าพลังที่เปิดอยู่ · คลิกปักหมุดแล้วค่อยปิดเหมือนเดิม
    if (!who.peek) this.closeSheet();
    const s = this.fit.scale;
    const r = slot.getBoundingClientRect();
    const root = this.root.getBoundingClientRect();
    const rect: Rect = { x: (r.left - root.left - this.fit.x) / s, y: (r.top - root.top - this.fit.y) / s, w: r.width / s, h: r.height / s };
    // ขอบหน้าต่างที่ช่องอยู่ (เว้นกรอบ 14 หน่วย) ใช้บีบกล่องแนวนอน
    const panel = within.getBoundingClientRect();
    const bounds = { x: (panel.left - root.left - this.fit.x) / s + 14, w: panel.width / s - 28 };
    delete this.pu.pop.dataset.key;
    // (G7.126) วาดก่อนแล้ววัดความสูงจริง ไม่จองด้วยตัวเลข
    this.detail = { ...who, rect, bounds, at: { x: 0, y: 0, side: "below", arrowX: 0 }, scrollTop: this.ui.grid.scrollTop, h: 0 };
    this.pu.pop.hidden = false;
    this.render();
    if (this.opened && this.detail) this.fitDetail();
  }

  /** (G7.126) กล่องสูงตามเนื้อหาที่วาดจริง แล้วชี้ที่ช่องเดิม (เรียกซ้ำเมื่อเนื้อหาเปลี่ยน เช่น ข้อความใต้ปุ่ม) */
  private fitDetail(): void {
    const d = this.detail;
    if (!d) return;
    const { pop, arrow, body } = this.pu;
    pop.style.width = `${V88_POPUP.w}px`;
    const h = Math.ceil(body.offsetHeight);
    const at = placePopup(d.rect, { w: V88_POPUP.w, h }, this.viewBounds(), V88_POPUP, d.bounds);
    d.at = at;
    d.h = h;
    place(pop, at.x, at.y, V88_POPUP.w, h);
    pop.dataset.side = at.side;
    // (G7.113) กล่องตอนชี้ไม่รับคลิก (คลิกทะลุถึงช่องใต้กล่อง) · ปักหมุดแล้วกดปุ่มในกล่องได้
    pop.classList.toggle("peek", d.peek === true);
    const up = at.side === "below";
    const src = v97Art(up ? "pointer-up" : "pointer-down");
    if (!arrow.src.endsWith(src)) arrow.src = src;
    arrow.className = `v88-arrow ${up ? "up" : "down"}`;
    arrow.style.visibility = at.shifted ? "hidden" : "";
    const P = V97_POINTER;
    place(arrow, at.arrowX - P.half, up ? -(P.h - P.overlap) : h - P.overlap, P.w, P.h);
  }

  private closeDetail(): void {
    this.hideCompare();
    if (!this.detail) return;
    this.detail = undefined;
    this.pu.pop.hidden = true;
    if (this.opened) this.render();
  }

  private renderDetail(): void {
    const d = this.detail;
    if (!d) return;
    const worn = d.equippedSlot ? this.equipped.find((e) => e.slot === d.equippedSlot) : undefined;
    if (d.equippedSlot && !worn) return this.closeDetail();
    const line: BagLine | undefined = worn ? { ...worn, qty: 1 } : this.bag.find((l) => l.stackId === d.stackId);
    if (!line) return this.closeDetail();
    const card = itemCardData(line, { equipped: this.equipped, equipmentClass: this.stats?.equipmentClass, level: this.stats?.level });
    const pu = this.pu;
    const eq = equipStateOf(line.itemTypeId, this.stats?.level, this.stats?.equipmentClass, !!line.quality);
    const key = `${line.stackId}|${line.qty}|${line.forgeLevel ?? 0}|${line.locked ? 1 : 0}|${this.lockPending.has(line.stackId) ? 1 : 0}|${this.lockAvailable ? 1 : 0}|${d.equippedSlot ?? ""}|${eq.kind}|${this.actions?.equip ? 1 : 0}|${d.confirmStatReset ? 1 : 0}|${this.actions?.canDiscard?.() ? 1 : 0}|${this.equipped.map((e) => e.itemTypeId).join()}`; // (G7.195) ช่องเซตบอกจำนวนที่ใส่อยู่ตอนนี้
    const shown = touchMode() ? `${key}|${this.comparerKey}` : key;
    if (pu.pop.dataset.key === shown) return;
    pu.pop.dataset.key = shown;
    pu.pop.dataset.stack = line.stackId;
    pu.pop.setAttribute("aria-label", card.name);
    pu.ico.replaceChildren();
    paintQuality(pu.ico,line);
    itemIcon(line.itemTypeId, pu.ico, 44, "v88-pop-item", 48);
    // (G7.113) ข้อความทุกบรรทัดมาจาก logic/item-card.ts ตัวเดียวกับกล่องลอยในร้านและคลัง (ย้ายมาจากตรงนี้ ข้อความเหมือนเดิม)
    pu.name.textContent = card.name;
    pu.sub.textContent = card.sub;
    pu.sub.style.color = card.subColor ?? "";
    pu.card.replaceChildren(itemCardBody(card));
    // (G15.51) จอสัมผัสไม่มีการชี้: ผลเทียบกับชิ้นที่สวมอยู่ขึ้นบนสุดของกล่องที่แตะ
    if (touchMode() && !worn) {
      const cmp = this.comparer.compare(line);
      if (cmp) pu.card.prepend(itemCompareSummary(cmp));
    }
    const pending = this.lockPending.has(line.stackId);
    pu.lockBtn.replaceChildren();
    img(d2Art("badge-locked"), "d2-lock-ico", pu.lockBtn);
    el("span", "", pu.lockBtn).textContent = line.locked ? TH.v88.unlock : TH.v88.lock;
    pu.lockBtn.disabled = !this.lockAvailable || pending;
    pu.lockBtn.title = this.lockAvailable ? "" : TH.v88.lockTownOnly;
    pu.lockBtn.dataset.locked = String(line.locked === true);
    pu.lockNote.textContent = pending ? TH.v88.lockPending : !this.lockAvailable ? TH.v88.lockTownOnly : line.locked ? TH.v88.lockedTag : "";
    // (อุปกรณ์ขั้น B) ของที่สวมอยู่ล็อกไม่ได้ · ปุ่มสวมใส่/ถอดเฉพาะอุปกรณ์
    const boost = boostOf(line.itemTypeId);
    const remake = line.itemTypeId === ITEM.renameCard; // (G1.41)
    const statReset = isStatResetCard(line.itemTypeId);
    const skillReset = isSkillResetCard(line.itemTypeId);
    const scroll = line.itemTypeId === ITEM.townScroll; // (G7.175)
    const expansion = isExpansionItem(line.itemTypeId);
    const chest = isGiftChest(line.itemTypeId); // (G7.204)
    const showEquip = chest || expansion || scroll || statReset || skillReset || remake || !!boost || worn !== undefined || eq.kind !== "none";
    pu.lockBtn.style.display = worn ? "none" : "";
    pu.discardBtn.hidden = !!worn || !this.actions?.canDiscard?.() || !canDiscardType(line.itemTypeId ?? "");
    pu.discardBtn.disabled = !!line.locked;
    pu.discardBtn.title = line.locked ? TH.discard.lockedFirst : "";
    if (worn) pu.lockNote.textContent = "";
    pu.equipBtn.hidden = !showEquip;
    pu.equipNote.hidden = !showEquip;
    if (chest) {
      pu.equipBtn.textContent = "เปิดหีบ";
      pu.equipBtn.disabled = !!line.locked || !this.actions?.useBoost;
      pu.equipBtn.title = "";
      pu.equipNote.textContent = "ติดตัวละคร · ขาย แลก หรือฝากไม่ได้";
    } else if (expansion) {
      pu.equipBtn.textContent = "ใช้ใบขยาย";
      pu.equipBtn.disabled = !!line.locked || !this.actions?.useExpansion;
      pu.equipNote.textContent = "เพิ่มถาวร +5 ช่อง · ใช้ 1 ใบ";
    } else if (scroll) {
      pu.equipBtn.textContent = TH.potion.scroll.use;
      pu.equipBtn.disabled = !this.actions?.useTownScroll;
      pu.equipBtn.title = "";
      pu.equipNote.textContent = TH.potion.scroll.bound;
    } else if (remake) {
      pu.equipBtn.textContent = "ใช้การ์ด";
      pu.equipBtn.disabled = !!line.locked || !this.actions?.openRemake;
      pu.equipBtn.title = "";
      pu.equipNote.textContent = "ติดตัวละคร · ขาย แลก หรือฝากไม่ได้";
    } else if (statReset || skillReset) {
      pu.equipBtn.textContent = statReset && d.confirmStatReset ? "ยืนยันคืนแต้มทั้งหมด" : "ใช้การ์ด";
      pu.equipBtn.disabled = !!line.locked || !(statReset ? this.actions?.useStatResetCard : this.actions?.openSkillResetCard);
      pu.equipBtn.title = "";
      pu.equipNote.textContent = statReset ? (d.confirmStatReset ? this.statResetFree ? FREE_STATS.card(SKILL_RESET.freeUntilLevel) : "ใช้ 1 ใบ · กดอีกครั้งเพื่อยืนยัน" : "คืนแต้มสเตตัสทั้งหมด · ใช้ 1 ใบ") : "คืนแต้มสกิลที่ครูนาเดีย";
      if (line.itemTypeId && isCharacterBound(line.itemTypeId) && !d.confirmStatReset) pu.equipNote.textContent = "ติดตัวละคร · ขาย แลก หรือฝากไม่ได้"; // (G7.158)
    } else if (boost) {
      pu.equipBtn.textContent = "ใช้งาน";
      pu.equipBtn.disabled = !!line.locked || !this.actions?.useBoost;
      pu.equipBtn.title = boost.effect;
      pu.equipNote.textContent = boost.bound ? "ติดตัวละคร · ขายหรือเทรดไม่ได้" : "แลกเปลี่ยนกับผู้เล่นได้";
    } else if (showEquip) {
      const act = worn ? this.actions?.unequip : this.actions?.equip;
      pu.equipBtn.textContent = worn ? TH.equip.takeOff : TH.equip.wear;
      const blocked = this.equipBlock(eq);
      pu.equipBtn.disabled = !act || (!worn && !!blocked);
      pu.equipBtn.title = worn ? "" : blocked;
      pu.equipNote.textContent = worn
        ? (eq.kind === "restricted" ? TH.equip.inactiveGear : TH.equip.wornTag)
        : blocked;
    }
    if (d.h) this.fitDetail();
  }

  // ---------- จัดช่องและทิ้งของ (G7.159–G7.161) ----------

  /** หน้าต่างกระเป๋าหรือตัวละครอยู่บนสุดตรงจุดนี้ */
  covers(x: number, y: number): boolean {
    return this.opened && this.root.contains(topAt(x, y));
  }

  dragOver(x: number, y: number): void {
    this.closeDetail();
    this.gridDrag.over(x, y, !v88Filtering(this.category, this.query));
    this.lightEquip(this.equipSlotAt(x, y));
  }

  dragEnd(): void {
    this.gridDrag.end();
    this.lightEquip(undefined);
  }

  /** (G7.205) ช่องอุปกรณ์ในหน้าต่างตัวละครตรงจุดนี้ */
  private equipSlotAt(x: number, y: number): HTMLElement | undefined {
    const top = topAt(x, y);
    return this.cu.equip.find((slot) => slot.contains(top));
  }

  private lightEquip(at: HTMLElement | undefined): void {
    for (const slot of this.cu.equip) slot.classList.toggle("drop-to", slot === at);
  }

  /** นิ้วกดค้างแล้วปล่อยที่เดิม = ดูรายละเอียด */
  openHeld(stackId: string): void {
    this.openDetail(stackId);
  }

  /** (G7.205) ปล่อยของบนช่องอุปกรณ์: สวมลงช่องนั้น */
  private dropOnEquip(stackId: string, slot: string): void {
    if (!fitsSlot(equipmentOf(this.bag.find((l) => l.stackId === stackId)?.itemTypeId ?? ""), slot)) return this.deps.notice(TH.equip.wrongSlot, "warn");
    this.quickEquip(stackId, slot);
  }

  /** ปล่อยกองที่ลาก: ลงช่อง = ย้ายหรือสลับ · ลงโลกเกม = ถามทิ้ง · ลงหน้าต่างหรือปุ่มอื่น = ไม่มีอะไรเปลี่ยน */
  dropStack(stackId: string, x: number, y: number): void {
    const cell = this.gridDrag.cellAt(x, y), to = this.equipSlotAt(x, y)?.dataset.slot;
    const worn = this.equipped.find((e) => e.stackId === stackId);
    if (worn) {
      if (isAccessorySlot(to) && to !== worn.slot) this.actions?.equip?.(stackId, to);
      else if (cell !== undefined) this.quickUnequip(worn.slot);
      return;
    }
    if (to) return this.dropOnEquip(stackId, to);
    if (cell !== undefined) {
      if (v88Filtering(this.category, this.query)) this.deps.notice(TH.v88.dragOff, "info");
      else this.actions?.moveStack?.(stackId, cell);
      return;
    }
    const top = topAt(x, y);
    if (top instanceof HTMLCanvasElement && !top.closest(".ahud")) this.askDiscard(stackId);
  }

  private askDiscard(stackId: string): void {
    const line = this.bag.find((l) => l.stackId === stackId);
    if (!line || !this.actions?.canDiscard?.()) return;
    const no = !canDiscardType(line.itemTypeId ?? "") ? TH.discard.reasons["quest-item"] : line.locked ? TH.discard.reasons.locked : undefined;
    if (no) return this.deps.notice(no, "warn");
    this.closeDetail();
    this.discardBox.open(line);
  }

  // ---------- คำสั่งของผู้เล่น ----------

  private pressSlot(slot: HTMLElement, e?: MouseEvent): void {
    const id = slot.dataset.stack;
    if (!id) return this.closeDetail();
    this.seeItem(id);
    if (this.lockMode) return this.requestLock(id);
    // (G7.114) ดับเบิลคลิกอุปกรณ์ = สวม (คลิกแรกปักหมุดกล่องไปแล้ว)
    if (e && isDoubleClick(e)) return this.quickEquip(id);
    // (G7.113) กล่องที่ขึ้นตอนชี้อยู่แล้ว: คลิก = ปักหมุด (ไม่ปิด)
    if (this.detail?.stackId === id && !this.detail.equippedSlot) return this.detail.peek ? this.pinDetail() : this.closeDetail();
    this.openDetail(id);
  }

  private pressEquipSlot(slot: HTMLElement, e?: MouseEvent): void {
    const id = slot.dataset.slot;
    if (!id || !slot.dataset.stack) return this.closeDetail();
    if (e && isDoubleClick(e)) return this.quickUnequip(id);
    if (this.detail?.equippedSlot === id) return this.detail.peek ? this.pinDetail() : this.closeDetail();
    this.openEquippedDetail(id);
  }

  /** (G7.113) มีกล่องที่คลิกปักหมุดเปิดอยู่ (ชี้ของชิ้นอื่นต้องค้าง HOVER_PINNED_DELAY_MS ถึงแทนที่) */
  private get pinned(): boolean {
    return !!this.detail && !this.detail.peek && !this.pu.pop.hidden;
  }

  /**
   * (G7.113) ชี้ค้างที่ช่องกระเป๋า: กล่องขึ้นแบบยังไม่ปักหมุด
   * มีกล่องปักหมุดของชิ้นอื่นอยู่: แทนที่ด้วยกล่องของชิ้นนี้ (หลังค้าง 350 ms ดู bindHover) · ชิ้นเดียวกัน = คงไว้
   */
  private peekSlot(slot: HTMLElement): void {
    if (this.deps.dragging?.()) return;
    const id = slot.dataset.stack;
    if (id && this.isShown("bag")) this.seeItem(id);
    if (!id || !this.isShown("bag") || this.lockMode) return;
    if (this.detail?.stackId === id && !this.detail.equippedSlot) return;
    this.openDetail(id, true);
  }

  /** (G7.113) ชี้ค้างที่ช่องอุปกรณ์ที่สวมอยู่ */
  private peekEquip(slot: HTMLElement): void {
    const id = slot.dataset.slot;
    if (!id || !slot.dataset.stack || !this.isShown("character")) return;
    if (this.detail?.equippedSlot === id) return;
    this.openEquippedDetail(id, true);
  }

  /** (G7.113) เมาส์ออกจากช่อง: ปิดเฉพาะกล่องที่ขึ้นตอนชี้ (กล่องที่คลิกปักหมุดไว้อยู่ต่อ) */
  private unpeek(): void {
    this.hideCompare();
    if (this.detail?.peek) this.closeDetail();
  }

  /** (G7.113) คลิกช่องที่กล่องขึ้นตอนชี้อยู่: กล่องเดิมกดปุ่มได้แล้ว */
  private pinDetail(): void {
    const d = this.detail;
    if (!d) return;
    this.detail = { ...d, peek: false };
    this.pu.pop.classList.remove("peek");
    this.closeSheet();
  }

  /** (G7.114) ข้อความที่ปุ่มสวมใส่ขึ้นแทนการส่ง (อาชีพไม่ตรง เลเวลไม่ถึง) · ว่าง = สวมได้ */
  private equipBlock(eq: ReturnType<typeof equipStateOf>): string {
    return eq.kind === "restricted"
      ? (eq.shield ? TH.equip.shieldOnly : TH.equip.wrongClass)
      : eq.kind === "low" ? TH.equip.levelTooLow(eq.minLevel) : "";
  }

  /** (G7.114) ดับเบิลคลิกของในกระเป๋า: อุปกรณ์ = ส่งคำขอสวมเดียวกับปุ่ม "สวมใส่" ครั้งเดียว · ของอื่นไม่ทำอะไร */
  private quickEquip(stackId: string, slot?: string): void {
    const line = this.bag.find((l) => l.stackId === stackId);
    if (!line) return;
    // (G7.175) ใบวาปกลับเมือง: ดับเบิลคลิกเปิดกล่องก่อน กันออกจากที่ล่าเพราะคลิกพลาด
    if (isExpansionItem(line.itemTypeId) || isStatResetCard(line.itemTypeId) || line.itemTypeId === ITEM.townScroll) {
      this.openDetail(stackId);
      return;
    }
    if (isSkillResetCard(line.itemTypeId)) {
      if (!line.locked && this.actions?.openSkillResetCard?.()) this.closeDetail();
      return;
    }
    if (line.itemTypeId === ITEM.renameCard) {
      if (!line.locked && this.actions?.openRemake?.()) this.closeDetail();
      return;
    }
    if (boostOf(line.itemTypeId) || isGiftChest(line.itemTypeId)) {
      if (!line.locked && this.actions?.useBoost?.(stackId)) this.closeDetail();
      return;
    }
    const eq = equipStateOf(line.itemTypeId, this.stats?.level, this.stats?.equipmentClass, !!line.quality);
    if (eq.kind === "none" || !this.actions?.equip) return;
    const blocked = this.equipBlock(eq);
    if (blocked) return this.deps.notice(blocked, "warn");
    if (this.actions.equip(stackId, isAccessorySlot(slot) ? slot : this.comparer.accessorySlot(line))) this.closeDetail();
  }

  /** (G7.114) ดับเบิลคลิกช่องที่สวมอยู่: ส่งคำขอถอดเดียวกับปุ่ม "ถอด" */
  private quickUnequip(slotId: string): void {
    if (!this.equipped.some((e) => e.slot === slotId) || !this.actions?.unequip) return;
    if (this.actions.unequip(slotId)) this.closeDetail();
  }

  /** ปุ่มสวมใส่/ถอดในกล่องรายละเอียด: ส่งคำขอแล้วปิดกล่อง (ผลมาจากเซิร์ฟเวอร์ ไม่เดาเอง) · ส่งไม่ได้ (มีคำขอค้าง) = กล่องค้างไว้ */
  private pressEquipButton(): void {
    const d = this.detail;
    if (!d || !this.actions) return;
    const line = d.equippedSlot ? undefined : this.bag.find((l) => l.stackId === d.stackId);
    const used = line?.itemTypeId;
    if (isStatResetCard(used)) {
      if (this.bag.find((line) => line.stackId === d.stackId)?.locked) return;
      if (!d.confirmStatReset) {
        d.confirmStatReset = true;
        this.renderDetail();
        return;
      }
      if (this.actions.useStatResetCard?.(d.stackId)) this.closeDetail();
      return;
    }
    if (isExpansionItem(used)) {
      if(this.actions.useExpansion?.(used))this.closeDetail();
      return;
    }
    if (used === ITEM.townScroll) {
      if (this.actions.useTownScroll?.()) this.close(); // ถึงเมืองแล้วกระเป๋าไม่บังจอ (มือถือบังทั้งจอ)
      return;
    }
    if (isSkillResetCard(used) || used === ITEM.renameCard || boostOf(used) || isGiftChest(used)) return this.quickEquip(d.stackId);
    const sent = d.equippedSlot ? this.actions.unequip?.(d.equippedSlot) : this.actions.equip?.(d.stackId, line && this.comparer.accessorySlot(line));
    if (sent) this.closeDetail();
  }

  private toggleLockMode(): void {
    if (!this.lockAvailable) {
      this.deps.notice(TH.v88.lockTownOnly, "info");
      return;
    }
    this.lockMode = !this.lockMode;
    this.closeDetail();
    this.render();
  }

  private requestLock(stackId: string): void {
    const line = this.bag.find((l) => l.stackId === stackId);
    if (!line || this.lockPending.has(stackId)) return;
    if (!this.lockAvailable || !this.actions) {
      this.deps.notice(TH.v88.lockTownOnly, "info");
      return;
    }
    const want = !(line.locked === true);
    if (this.actions.lock(stackId, want)) this.lockPending.set(stackId, want);
    this.render();
  }

  private readonly onKey = (e: KeyboardEvent) => {
    if (e.key !== "Escape" || !this.opened) return;
    e.stopPropagation();
    if (this.discardBox.isOpen) return this.discardBox.close();
    if (!this.cu.stat.sheet.hidden) return this.closeSheet(true);
    if (this.detail) return this.closeDetail();
    if (this.lockMode) {
      this.lockMode = false;
      return this.render();
    }
    this.close();
  };

  /** กดที่อื่นนอกกล่องรายละเอียด (รวมแผนที่) = ปิดกล่อง · กดช่องอื่นเปิดกล่องของช่องนั้นแทน */
  private readonly onDocPointer = (e: PointerEvent) => {
    if (!this.detail) return;
    const t = e.target as Element | null;
    if (t && (this.pu.pop.contains(t) || t.closest?.(".v88-slot[data-stack]") || t.closest?.(".v88-equip[data-stack], .vf-icon[data-stack]"))) return;
    this.closeDetail();
  };

  private readonly onResize = () => {
    this.closeDetail();
    this.layout();
  };

  // ---------- วาด ----------

  private render(): void {
    if (!this.opened) return;
    this.renderCharacter();
    this.renderBag();
  }

  private renderCharacter(): void {
    const s = this.stats;
    const cu = this.cu;
    cu.name.textContent = s?.name ?? "—";
    const portrait = s?.outfitPortrait?.url ?? s?.rangedPortrait?.url ?? HUD_ASSETS.hero.url;
    if (cu.hero.getAttribute("src") !== portrait) cu.hero.src = portrait;
    cu.cls.textContent = s ? `${s.jobLabel ?? s.rangedPortrait?.job ?? TH.v88.className} · ${TH.v88.level(s.level)}` : TH.v88.className;
    const hp = barFraction(s?.hp ?? 0, s?.maxHp ?? 0);
    cu.hpFill.style.width = `${hp * 100}%`;
    cu.hpText.textContent = s ? `${formatCount(Math.max(0, Math.round(s.hp)))} / ${formatCount(s.maxHp)}` : "—";
    const exp = barFraction(s?.exp ?? 0, s?.expToNext ?? 0);
    cu.lv.textContent = s ? TH.v88.baseLv(s.level) : "";
    cu.lvPct.textContent = !s ? "" : s.expToNext > 0 ? `${(Math.floor(exp * 1000) / 10).toFixed(1)}%` : TH.v88.maxLevel;
    cu.expFill.style.width = `${(s && s.expToNext <= 0 ? 1 : exp) * 100}%`;
    // (G4.4) MP และ Job Lv จาก S2C.growth · ยังไม่มี = "—"
    const g = this.growth;
    cu.mpFill.style.width = `${barFraction(g?.mp ?? 0, g?.maxMp ?? 0) * 100}%`;
    cu.mpText.textContent = g ? `${formatCount(Math.max(0, Math.round(g.mp)))} / ${formatCount(g.maxMp)}` : "—";
    const mpGear = this.wornGear().mp;
    if (mpGear) cu.mpText.title = fromGearText(signed(mpGear));
    else cu.mpText.removeAttribute("title");
    const job = barFraction(g?.jobExp ?? 0, g?.jobExpToNext ?? 0);
    cu.jobLv.textContent = g ? TH.v88.jobLv(g.jobLevel) : TH.v88.jobLvUnknown;
    cu.jobPct.textContent = !g ? "" : g.jobExpToNext > 0 ? `${(Math.floor(job * 1000) / 10).toFixed(1)}%` : TH.v88.maxLevel;
    cu.jobFill.style.width = `${(g && g.jobExpToNext <= 0 ? 1 : job) * 100}%`;
    this.renderStats();
    this.renderEquipSlots();
  }

  /** (G4.4) ครึ่งขวาค่าสเตตัส: ค่าจริง + ที่จัดไว้ (สีเขียว) · ปุ่มตามกติกาเดียวกับเซิร์ฟเวอร์ */
  private renderStats(): void {
    const st = this.cu.stat;
    const src = this.statSource();
    const busy = this.statPending || !src;
    // (G7.77 · G7.75) ส่วนจากอุปกรณ์ที่สวม: ตารางเดียวกับเซิร์ฟเวอร์ เฉพาะของที่ใช้ได้กับอาชีพนี้ · 0 = ซ่อน
    const gear = this.wornGear();
    // (G4.22) แต้มที่จัดไว้ + แต้มที่กำลังชี้ + (ยังไม่กด) → ค่าพลังที่จะเปลี่ยน · คิดด้วยสูตรเดียวกับเซิร์ฟเวอร์
    const preview = this.previewSource(gear);
    const hover = !Object.values(this.plan).some(Boolean) && this.hoverStat && !busy && canAdd(src, this.plan, this.hoverStat) ? this.hoverStat : undefined;
    const planned = planToAdd(this.plan);
    const lines = statPreview(preview, hover ? { ...planned, [hover]: (planned[hover] ?? 0) + 1 } : planned);
    const role = this.growth?.combat?.openingClass ?? (this.stats?.equipmentClass === "mage" ? "mage" : this.stats?.equipmentClass === "archer" ? "archer" : "warrior");
    st.toggle.disabled=!preview;
    if (!st.sheet.hidden && preview) {
      const add = {...this.plan};
      if (hover) add[hover]++;
      renderDetails(st.body,preview,add,role,this.growth?.maxMp ?? 0,gear.stats);
    }
    const GEAR_ROW: Partial<Record<CombatRowId, number>> = { "stat-atk": gear.atk, "stat-def": gear.def, "stat-matk": gear.matk, "stat-maxhp": gear.hp, "stat-crit": (gear.bonus?.crit ?? 0) / 100 };
    for (const r of combatRows(this.growth?.combat, this.stats?.maxHp, this.growth?.jobId)) {
      const b = st.combat[r.id];
      // (G4.32) ชื่อแถวตามค่าที่แสดง: ทาง Novice ช่อง "ความแม่นยำ" (ยังไม่มีระบบ) เป็นเจาะเกราะ
      const name = b.previousElementSibling;
      if (name && name.textContent !== r.label) name.textContent = r.label;
      // (G4.29) ทาง Novice แสดงความเร็วโจมตีเป็น % จากเซิร์ฟเวอร์ (AGI เพิ่ม) · แบบเดิมแสดงครั้งต่อวินาทีเหมือนเดิม
      const noviceRow = this.growth?.combat?.profile === "novice";
      b.textContent = r.id === "stat-aspd" && preview && !noviceRow ? basicCycle(role).perSecond.toFixed(2)+" /วิ" : r.value;
      const at = lines.filter((l) => PREVIEW_ROW[l.key] === r.id), line = at.find((l) => !l.unused) ?? (r.id === "stat-hit" ? undefined : at[0]);
      st.combatGain[r.id].textContent = line ? ` ${signed(line.delta)}${line.unit ?? ""}` : "";
      st.combatGain[r.id].classList.toggle("preview", !!line && !!hover);
      const fromGear = GEAR_ROW[r.id] ?? 0;
      st.combatGear[r.id].textContent = fromGear ? `(${signed(fromGear)})` : "";
      const hint = [r.id === "stat-aspd" && !noviceRow ? "จำนวนครั้งต่อวินาทีเมื่อโจมตีต่อเนื่อง" : r.hint, fromGear ? fromGearText(signed(fromGear)) : ""].filter(Boolean).join(" · ");
      if (hint) b.parentElement!.title = hint;
      else b.parentElement!.removeAttribute("title");
    }
    // พลังป้องกันเวทและ MP ยังไม่มีแถวของตัวเอง: ส่วนจากอุปกรณ์บอกในคำแนะนำของหัวข้อ
    const extra = [...(["damage","guard","break"] as const).map(id=>gear.bonus?.[id]?optionText({id,value:gear.bonus[id]}):""),gear.mdef ? `พลังป้องกันเวท ${signed(gear.mdef)}` : "", gear.mp ? `MP ${signed(gear.mp)}` : ""].filter(Boolean).join(" · ");
    if (extra) st.combatHead.title = fromGearText(extra);
    else st.combatHead.removeAttribute("title");
    // (G4.29) ทาง Novice: หัวบอกแต้มที่เหลือหลังแผนและแต้มที่แผนใช้ · แบบเดิมคงข้อความเดิม
    const rising = !!src?.added;
    const use = rising ? planCost(src, this.plan) : 0;
    st.left.textContent = !src ? "" : use > 0 ? TH.v88.statLeftPlan(planLeft(src, this.plan), use) : TH.v88.statLeft(planLeft(src, this.plan));
    const views = {} as Record<StatId, PlusView>;
    for (const r of st.rows) {
      const n = this.plan[r.id] + (hover === r.id ? 1 : 0);
      r.value.textContent = src ? String(this.growth?.stats?.[r.id] ?? src.stats[r.id]) : "—";
      r.gain.textContent = n > 0 ? ` +${n}` : "";
      r.gain.classList.toggle("preview", hover === r.id);
      const fromGear = gear.stats[r.id];
      r.gear.textContent = fromGear ? ` (${signed(fromGear)})` : "";
      const sight = r.id === "dex" && sightDexOf(this.growth);
      if (sight) r.value.parentElement!.title = `DEX ${src?.stats.dex} + ${sight} จากเนตรเวหา`
        + (fromGear ? " · " + fromGearText(signed(fromGear)) : "");
      else if (fromGear) r.value.parentElement!.title = fromGearText(signed(fromGear));
      else r.value.parentElement!.removeAttribute("title");
      r.minus.disabled = busy || !canRemove(this.plan, r.id);
      // + ชี้แล้วบอกผลของแต้มถัดไป (ไม่มีอะไรเปลี่ยน = ไม่มีคำแนะนำ)
      // (G4.29) ทาง Novice บอกแต้มที่ใช้ด้วย: "ใช้ 2 แต้ม · STR +1 → พลังโจมตี +1" · ไม่พอ "ขาดอีก 1 แต้ม" · ค่าสูงสุดบอกว่าสูงสุดแล้ว
      const step = busy || !canAdd(src, this.plan, r.id) ? [] : statPreview(preview, { [r.id]: 1 }, planned);
      // ค่าที่หน้าต่างแสดง (รวมโบนัสอาชีพและอุปกรณ์) + ที่จัดไว้: ถ้าอยู่คนละขั้นแต้มกับค่าที่นับ คำแนะนำบอกค่าที่นับ
      const shown = (this.growth?.stats?.[r.id] ?? src?.stats[r.id] ?? 0) + this.plan[r.id];
      const v = views[r.id] = plusView(r.id.toUpperCase(), nextStep(src, this.plan, r.id), { effect: previewText(r.id, step), short: previewShort(step), shown }, rising);
      if (rising) {
        // ปุ่มที่แต้มไม่พอยังชี้และโฟกัสได้ เพื่อบอกว่าขาดกี่แต้ม (addPoint ไม่ลงแต้มให้อยู่แล้ว)
        r.plus.disabled = busy;
        r.plus.setAttribute("aria-disabled", String(v.off));
      } else {
        r.plus.disabled = busy || v.off;
        r.plus.removeAttribute("aria-disabled");
      }
      r.plus.setAttribute("aria-label", v.aria);
      if (v.title) r.plus.title = v.title;
      else r.plus.removeAttribute("title");
      r.cost.textContent = busy ? "" : v.badge;
      r.cost.dataset.tone = v.tone;
    }
    // (G4.29) บรรทัดเดียวไม่ล้น: ข้อความเต็มยาวเกิน = ใช้แบบสั้นลง (ข้อความเต็มอยู่ในคำแนะนำของปุ่ม) · หน้าต่างย่อด้วย scale จึงพอดีทุกขนาด
    const asking = this.statsArmed !== undefined && this.statResetFree;
    if (this.cardResetBtn) this.cardResetBtn.textContent = asking ? FREE_STATS.yes : "รีเซ็ต";
    const listed = asking ? FREE_STATS.ask(this.statsSpent()) : !rising ? [] : this.hintStat ? views[this.hintStat].hints : [TH.v88.statCostRule];
    const hints = listed.length ? listed : [""];
    for (const [i, text] of hints.entries()) {
      st.hint.textContent = text;
      if (i === hints.length - 1 || st.hint.scrollWidth <= st.hint.clientWidth + 1) break;
    }
    const none = planTotal(this.plan) === 0;
    st.reset.disabled = busy || none;
    st.confirm.disabled = busy || none || !this.actions?.allocateStats;
    st.confirm.classList.toggle("busy", this.statPending);
    st.confirmText.textContent = this.statPending ? TH.v88.statSending : TH.v88.statConfirm;
  }

  /** (อุปกรณ์ขั้น B) ช่องอุปกรณ์: ไอคอนของที่สวมอยู่ (EXTRA_ITEM_ICONS) · ไม่มี = ช่องว่างเหมือนเดิม */
  private renderEquipSlots(): void {
    for (const slot of this.cu.equip) {
      const id = slot.dataset.slot ?? "";
      const item = this.equipped.find((e) => e.slot === id);
      const open = item !== undefined && this.detail?.equippedSlot === id;
      const key = item ? `${item.stackId}|${item.itemTypeId}|${item.forgeLevel ?? 0}|${open ? 1 : 0}` : "";
      if (slot.dataset.key === key) continue;
      slot.dataset.key = key;
      paintEquipSlot(slot, id, item, open);
      if (item) slot.dataset.stack = item.stackId;
      else delete slot.dataset.stack;
    }
  }

  private renderBag(): void {
    const ui = this.ui;
    setWallet(ui.wallet, "bag", this.wallet === undefined ? "—" : formatCount(this.wallet));
    const used = v88UsedSlots(this.bag);
    const load = bagLoad(this.bag);
    ui.capacity.textContent = `${used}/${this.maxSlots} ช่อง · ${loadText(load)}`;
    ui.capacity.dataset.load = loadTone(load);
    for (const c of V88_CATEGORIES) {
      const b = ui.cats[c];
      const on = c === this.category;
      b.classList.toggle("on", on);
      b.style.setProperty("--d2-skin", d2BorderImage(on ? "tab-active" : "tab"));
      b.setAttribute("aria-pressed", String(on));
    }
    const filtering = v88Filtering(this.category, this.query);
    ui.hint.textContent = filtering ? TH.v88.dragOff : touchMode() ? TH.v88.dragHintTouch : TH.v88.dragHint;
    const lb = ui.lockBtn;
    lb.replaceChildren();
    img(d2Art("badge-locked"), "d2-lock-ico", lb);
    el("span", "", lb).textContent = this.lockMode ? TH.v88.lockOn : TH.v88.lock;
    lb.classList.toggle("on", this.lockMode);
    lb.style.setProperty("--d2-skin", d2BorderImage(this.lockMode ? "tab-active" : "tab"));
    lb.classList.toggle("off", !this.lockAvailable);
    lb.title = this.lockAvailable ? "" : TH.v88.lockTownOnly;
    lb.setAttribute("aria-pressed", String(this.lockMode));

    const shown = v88Grid(this.bag, this.category, this.query);
    const grid = ui.grid;
    // (G7.159) เว้นช่องว่างได้: ต้องเห็นถึงช่องไกลสุดที่มีของ และเหลือแถวว่างให้วาง
    const count = Math.max(this.maxSlots, used, ...[...shown.keys()].map((cell) => cell + 1));
    while (grid.childElementCount < count) this.makeSlot(grid);
    while (grid.childElementCount > count) grid.lastElementChild?.remove();
    [...grid.children].forEach((node, i) => {
      this.fillSlot(node as HTMLElement, shown.get(i));
      this.paintNew(node as HTMLElement, shown.get(i));
    });
    this.queueShownNew();
    // (G7.129) ของในช่องที่กล่องเทียบชี้อยู่เปลี่ยนแล้ว (สวม ขาย เรียงใหม่): ปิดกล่อง
    if (this.compared && this.compared.slot.dataset.stack !== this.compared.stackId) this.hideCompare();
    grid.classList.toggle("lock-mode", this.lockMode);
    this.renderDetail();
  }

  // ---------- (G7.178) ป้าย NEW ของที่เพิ่งเข้ากระเป๋า ----------

  private paintNew(slot: HTMLElement, line: BagLine | undefined): void {
    const fresh = line !== undefined && bagNews.isNew(line);
    const badge = slot.querySelector(".v88-new");
    slot.classList.toggle("is-new", fresh);
    if (!fresh) {
      badge?.remove();
      slot.removeAttribute("aria-description");
    } else if (!badge) {
      el("span", "v88-new", slot).textContent = TH.town.questNew;
      slot.setAttribute("aria-description", TH.v88.newTag);
    }
  }

  /** ชี้หรือกดดูของชิ้นนี้แล้ว: เอาป้ายออกเลย (ของซ้อนชนิดเดียวกันทุกกอง) */
  private seeItem(stackId: string): void {
    const line = this.bag.find((l) => l.stackId === stackId);
    if (!line || !bagNews.see([line])) return;
    for (const slot of this.ui.grid.querySelectorAll<HTMLElement>(".is-new")) this.paintNew(slot, this.bag.find((l) => l.stackId === slot.dataset.stack));
  }

  /** ของใหม่ที่โผล่บนจอตอนนี้ · จดหลังวาดเฟรมจริง (เลื่อนรายการหรือเปลี่ยนหมวดก็จดเพิ่ม) */
  private queueShownNew(): void {
    if (this.newFrame || !this.isShown("bag") || !this.ui.grid.querySelector(".is-new")) return;
    this.newFrame = requestAnimationFrame(() => {
      this.newFrame = 0;
      this.noteShownNew();
    });
  }

  /** ต้องไม่มีอะไรบังกลางช่อง: ใต้จอโหลดเกมเปิดแล้วปิดกระเป๋าเองเพื่ออุ่นเครื่อง (window-warm) ผู้เล่นยังไม่เห็น */
  private noteShownNew(): void {
    if (!this.isShown("bag")) return;
    for (const slot of this.ui.grid.querySelectorAll<HTMLElement>(".is-new")) {
      const r = slot.getBoundingClientRect();
      if (r.height > 0 && slot.contains(topAt(r.left + r.width / 2, r.top + r.height / 2))) this.shownNew.add(slot.dataset.stack!);
    }
  }

  /** ปิดกระเป๋า: ของใหม่ที่โผล่บนจอแล้วถือว่าเห็น · ที่อยู่หมวดอื่นหรือเลื่อนไม่ถึงยังเป็น NEW */
  private seeShown(): void {
    if (this.newFrame) cancelAnimationFrame(this.newFrame);
    this.newFrame = 0;
    bagNews.see(this.bag.filter((l) => this.shownNew.has(l.stackId)));
    this.shownNew.clear();
  }

  private makeSlot(grid: HTMLElement): void {
    const slot = el("div", "v88-slot", grid);
    skin(slot, "slot-empty");
    slot.setAttribute("role", "gridcell");
    slot.addEventListener("click", (e) => this.pressSlot(slot, e));
    // (G7.113) ชี้ค้าง ~100 ms = กล่องรายละเอียดขึ้นเอง (ยังไม่ปักหมุด) · ออก = ปิด · คลิก = ปักหมุดเหมือนเดิม
    bindHover(slot, () => this.peekSlot(slot), () => this.unpeek(), () => hoverDelay(this.pinned));
    // (ร้านยารอบ 2) ลากยาไปแถบลัด: ขยับเกินระยะสั้น ๆ ก่อนถึงนับเป็นลาก คลิกเฉย ๆ ยังเปิดรายละเอียด
    slot.addEventListener("pointerdown", (e) => {
      const { item, stack } = slot.dataset;
      if (item && stack && !this.lockMode) this.deps.onItemPointerDown?.(e, item, stack);
    });
    // คลิกขวา = ดูรายละเอียดเหมือนคลิกซ้าย (ไม่เปิดเมนูของเบราว์เซอร์ ไม่ส่งให้เกม)
    slot.addEventListener("contextmenu", (e) => {
      e.preventDefault();
      if (!this.deps.dragging?.()) this.pressSlot(slot);
    });
  }

  private fillSlot(slot: HTMLElement, line: BagLine | undefined): void {
    const open = line !== undefined && this.detail?.stackId === line.stackId;
    const pending = line !== undefined && this.lockPending.has(line.stackId);
    const better = this.comparer.upgrade(line);
    const key = line ? `${line.stackId}|${line.itemTypeId}|${line.qty}|${line.forgeLevel ?? 0}|${line.locked ? 1 : 0}|${pending ? 1 : 0}|${open ? 1 : 0}|${better ? 1 : 0}` : "";
    if (slot.dataset.key === key) return;
    slot.dataset.key = key;
    slot.replaceChildren();
    paintQuality(slot, line);
    // (G7.113) ระดับและออปชันอยู่ในกล่องที่ขึ้นตอนชี้แล้ว ไม่ให้ป้ายของเบราว์เซอร์ขึ้นซ้อน
    slot.removeAttribute("title");
    if (!line) {
      delete slot.dataset.stack;
      delete slot.dataset.item;
      slot.className = "v88-slot d2-skin empty";
      slot.style.setProperty("--d2-skin", d2BorderImage("slot-empty"));
      slot.removeAttribute("aria-label");
      return;
    }
    slot.dataset.stack = line.stackId;
    slot.dataset.item = line.itemTypeId ?? "";
    slot.className = `v88-slot d2-skin${fashionItem(line.itemTypeId)?" fashion-item":""}${line.locked ? " locked" : ""}${pending ? " pending" : ""}${open ? " open" : ""}`;
    slot.style.setProperty("--d2-skin", d2BorderImage(open ? "slot-selected" : "slot-item"));
    itemIcon(line.itemTypeId, slot, 52, "v88-ico", 64);
    if (line.forgeLevel) el("span", "v88-qty", slot).textContent = "+" + line.forgeLevel;
    else if (!slot.dataset.grade) el("span", "v88-qty", slot).textContent = formatCount(line.qty);
    // (G7.126 เจ้าของสั่ง 27 ธ.ค.) ไม่มีเลขน้ำหนักบนไอคอนแล้ว อยู่ในกล่องรายละเอียด
    if (line.locked) sprite("badge-locked", slot, 49, -4, "d2-badge");
    if (better) upgradeMark(slot);
    slot.setAttribute("aria-label", `${line.name} ${formatCount(line.qty)}${line.locked ? ` ${TH.v88.lockedTag}` : ""}${better ? ` ${TH.compare.mark}` : ""}`);
  }

  // ---------- สำหรับสคริปต์ทดสอบ ----------

  read() {
    const grid = this.ui.grid;
    const slots = [...grid.children] as HTMLElement[];
    const gridBox = boxOf(grid);
    const filled = slots
      .map((s, index) => ({ s, index }))
      .filter(({ s }) => s.dataset.stack)
      .map(({ s, index }) => {
        const ico = s.querySelector<HTMLElement>(".v88-ico");
        const box = boxOf(s);
        return {
          index,
          row: Math.floor(index / V88_GRID.cols),
          col: index % V88_GRID.cols,
          stackId: s.dataset.stack!,
          itemTypeId: s.dataset.item,
          qty: s.querySelector(".v88-qty")?.textContent ?? "",
          locked: s.classList.contains("locked"),
          fresh: s.classList.contains("is-new"),
          pending: s.classList.contains("pending"),
          open: s.classList.contains("open"),
          icon: ico?.dataset.icon,
          iconSrc: ico instanceof HTMLImageElement ? ico.currentSrc || ico.src : undefined,
          iconLoaded: ico instanceof HTMLImageElement ? ico.complete && ico.naturalWidth > 0 : undefined,
          box,
          /** ช่องโผล่ในกรอบรายการทั้งช่อง (ไม่ถูกเลื่อนบัง) */
          visible: !!box && !!gridBox && box.y >= gridBox.y - 1 && box.y + box.h <= gridBox.y + gridBox.h + 1,
        };
      });
    const pu = this.pu;
    const arrowBox = boxOf(pu.arrow);
    const d = this.detail;
    return {
      open: this.opened,
      /** (G15.26) หน้าต่างที่แสดงอยู่ */
      shown: { character: this.isShown("character"), bag: this.isShown("bag") },
      artReady: [...this.preload, ...this.v97Art].every((i) => i.complete && i.naturalWidth > 0),
      artMissing: [...this.preload, ...this.v97Art].filter((i) => i.src && i.complete && i.naturalWidth === 0).map((i) => i.src),
      fit: { ...this.fit },
      panels: { character: this.isShown("character") ? boxOf(this.panels.character) : null, bag: this.isShown("bag") ? boxOf(this.panels.bag) : null },
      hidden: [...V88_HIDDEN],
      category: this.category,
      query: this.query,
      lockMode: this.lockMode,
      lockAvailable: this.lockAvailable,
      lockButton: { text: this.ui.lockBtn.textContent ?? "", off: this.ui.lockBtn.classList.contains("off"), box: boxOf(this.ui.lockBtn) },
      wallet: this.ui.walletText.textContent ?? "",
      walletBox: boxOf(this.ui.wallet),
      capacity: this.ui.capacity.textContent ?? "",
      categories: V88_CATEGORIES.map((c) => {
        const icon = this.ui.cats[c].querySelector<HTMLImageElement>(".v88-cat-img");
        return {
          id: c,
          label: this.ui.cats[c].textContent ?? "",
          on: this.ui.cats[c].classList.contains("on"),
          box: boxOf(this.ui.cats[c]),
          icon: icon ? { src: icon.currentSrc || icon.src, loaded: icon.complete && icon.naturalWidth > 0, box: boxOf(icon) } : null,
        };
      }),
      search: boxOf(this.ui.search.parentElement),
      arrangeBox: boxOf(this.ui.arrangeBtn),
      hint: this.ui.hint.textContent ?? "",
      discard: this.discardBox.read(),
      grid: { box: gridBox, scrollTop: grid.scrollTop, scrollHeight: grid.scrollHeight, clientHeight: grid.clientHeight, slots: slots.length },
      slots: filled,
      popup: {
        // (G7.113) open = กล่องที่คลิกปักหมุด (ความหมายเดิมก่อนมีการชี้) · peek = กล่องที่ขึ้นตอนชี้ ยังไม่ปักหมุด
        open: !!d && !pu.pop.hidden && !d.peek,
        peek: !!d?.peek && !pu.pop.hidden,
        stackId: d?.stackId,
        side: d?.at.side,
        box: pu.pop.hidden ? null : boxOf(pu.pop),
        arrow: arrowBox,
        arrowSrc: pu.arrow.currentSrc || pu.arrow.src,
        /** ปลายลูกศร (พิกัดจอ): ขึ้น = ขอบบนของภาพ pointer-up · ลง = ขอบล่างของ pointer-down (manifest tip) */
        tip: arrowBox && d ? { x: arrowBox.x + arrowBox.w / 2, y: d.at.side === "below" ? arrowBox.y : arrowBox.y + arrowBox.h } : null,
        name: pu.name.textContent ?? "",
        sub: pu.sub.textContent ?? "",
        /** (G7.126) ข้อความทั้งเนื้อกล่อง และข้อความแยกช่อง (คลาส → ข้อความ) */
        desc: pu.card.textContent ?? "",
        parts: Object.fromEntries([...pu.card.querySelectorAll<HTMLElement>(".icb > *")].map((n) => [n.className, n.textContent ?? ""])),
        sell: pu.card.querySelector(".icb-foot")?.textContent ?? "",
        icon: pu.ico.querySelector<HTMLElement>(".ui-item")?.dataset.icon,
        lock: { text: pu.lockBtn.textContent ?? "", disabled: pu.lockBtn.disabled, locked: pu.lockBtn.dataset.locked === "true", note: pu.lockNote.textContent ?? "", box: boxOf(pu.lockBtn) },
        close: boxOf(pu.pop.querySelector(".d2-close")),
        equip: { shown: !pu.equipBtn.hidden, text: pu.equipBtn.textContent ?? "", disabled: pu.equipBtn.disabled, note: pu.equipNote.textContent ?? "", box: pu.equipBtn.hidden ? null : boxOf(pu.equipBtn) },
        equippedSlot: d?.equippedSlot,
      },
      character: {
        name: this.cu.name.textContent ?? "",
        cls: this.cu.cls.textContent ?? "",
        hp: this.cu.hpText.textContent ?? "",
        hpFill: this.cu.hpFill.style.width,
        lv: this.cu.lv.textContent ?? "",
        lvPct: this.cu.lvPct.textContent ?? "",
        expFill: this.cu.expFill.style.width,
        hero: { box: boxOf(this.cu.hero), loaded: this.cu.hero.complete && this.cu.hero.naturalWidth > 0 },
        glade: { box: boxOf(this.cu.hero.parentElement), image: this.cu.hero.parentElement?.style.backgroundImage ?? "" },
        shadow: boxOf(this.cu.hero.parentElement?.querySelector(".v88-hero-shadow")),
        equip: this.cu.equip.map((e) => {
          const ico = e.querySelector<HTMLElement>(".v88-ico");
          return {
            id: e.dataset.slot,
            empty: e.childElementCount === 0,
            // V97: ช่องว่าง = ภาพ empty-<ช่อง> · ช่องที่สวมของ = ไม่มีภาพช่องว่าง ใช้กรอบ D2 (d2-skin) แทน
            image: e.style.backgroundImage,
            frame: e.classList.contains("d2-skin") ? e.style.getPropertyValue("--d2-skin") : "",
            box: boxOf(e),
            stackId: e.dataset.stack,
            itemTypeId: e.dataset.item,
            iconSrc: ico instanceof HTMLImageElement ? ico.currentSrc || ico.src : undefined,
            iconLoaded: ico instanceof HTMLImageElement ? ico.complete && ico.naturalWidth > 0 : undefined,
          };
        }),
        tip: this.cuTip.textContent ?? "",
        classButton: this.classBtn.hidden ? null : boxOf(this.classBtn),
        // (G4.4) MP Job Lv และครึ่งขวาค่าสเตตัส
        mp: this.cu.mpText.textContent ?? "",
        mpFill: this.cu.mpFill.style.width,
        jobLv: this.cu.jobLv.textContent ?? "",
        jobPct: this.cu.jobPct.textContent ?? "",
        jobFill: this.cu.jobFill.style.width,
        stat: {
          left: this.cu.stat.left.textContent ?? "",
          pending: this.statPending,
          plan: { ...this.plan },
          rows: this.cu.stat.rows.map((r) => ({
            id: r.id,
            value: r.value.textContent ?? "",
            gain: r.gain.textContent ?? "",
            gainPreview: r.gain.classList.contains("preview"),
            gear: r.gear.textContent ?? "",
            plusTitle: r.plus.title,
            minus: { disabled: r.minus.disabled, box: boxOf(r.minus) },
            plus: { disabled: r.plus.disabled, off: r.plus.getAttribute("aria-disabled") === "true", label: r.plus.getAttribute("aria-label") ?? "", box: boxOf(r.plus) },
            cost: { text: r.cost.textContent ?? "", tone: r.cost.dataset.tone ?? "", box: boxOf(r.cost) },
            icons: [...r.minus.querySelectorAll("img"), ...r.plus.querySelectorAll("img")].every((i) => i.complete && i.naturalWidth > 0),
          })),
          hover: this.hoverStat ?? null,
          // (G4.29) บรรทัดคำแนะนำแต้มใต้แถวค่า
          hint: { text: this.cu.stat.hint.textContent ?? "", box: boxOf(this.cu.stat.hint), clipped: this.cu.stat.hint.scrollWidth > this.cu.stat.hint.clientWidth + 1 },
          // (G4.22 G7.77) ค่าพลังต่อสู้ต่อแถว: ค่า ส่วนที่จะเปลี่ยน ส่วนจากอุปกรณ์
          combat: Object.fromEntries((Object.keys(this.cu.stat.combat) as CombatRowId[]).map((id) => [id, {
            value: this.cu.stat.combat[id].textContent ?? "",
            gain: this.cu.stat.combatGain[id].textContent ?? "",
            preview: this.cu.stat.combatGain[id].classList.contains("preview"),
            gear: this.cu.stat.combatGear[id].textContent ?? "",
          }])),
          reset: { disabled: this.cu.stat.reset.disabled, text: this.cu.stat.reset.textContent ?? "", box: boxOf(this.cu.stat.reset) },
          confirm: { disabled: this.cu.stat.confirm.disabled, text: this.cu.stat.confirmText.textContent ?? "", box: boxOf(this.cu.stat.confirm) },
        },
      },
    };
  }
}

export function ensureStyle(): void {
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement("style");
  style.id = STYLE_ID;
  const font = `${T.font},Tahoma,sans-serif`;
  style.textContent = `
.v88 .d2-panel[hidden]{display:none}
.v88-capacity{font:${T.emphasis} ${T.qty}px/30px ${font};color:${C.sub};text-align:right}
.v88-coins span{font-variant-numeric:tabular-nums}
.v88-hint{font:${T.regular} 14.5px/30px ${font};color:${C.sub};white-space:nowrap}
.v88-arrange{font-size:17px}
.v88-cat{justify-content:flex-start;padding:0 12px;gap:10px;font-size:17px}
.v88-cat.on{color:${C.text}}
.v88-cat-img{width:30px;height:30px;flex:none;pointer-events:none}
.v88-slots{display:grid;grid-template-columns:repeat(${V88_GRID.cols},${V88_GRID.slot}px);grid-auto-rows:${V88_GRID.slot}px;gap:${V88_GRID.gap}px;padding:4px;align-content:start;scrollbar-gutter:stable;overflow-y:auto;overflow-x:hidden;scrollbar-width:thin;scrollbar-color:${C.thin} transparent;overscroll-behavior:contain}
.v88-slot{position:relative;width:${V88_GRID.slot}px;height:${V88_GRID.slot}px;display:grid;place-items:center;cursor:pointer}
.v88-slot.empty{cursor:default}
.v88-slot{-webkit-touch-callout:none;user-select:none;-webkit-user-select:none}
:is(.v88-slot,.v88-equip).drop-to{outline:3px solid ${C.focus};outline-offset:-4px;border-radius:10px}
.v88-slot.locked .v88-ico{filter:saturate(.55) brightness(.9)}
.v88-slot.pending{opacity:.65}
.v88-slot.fashion-item:not(.open){background:#dccbe3;border:2px solid #9774ad;border-radius:8px;box-shadow:inset 0 0 0 1px #f3e4f4}
.v88-slots.lock-mode .v88-slot[data-stack]{cursor:pointer;outline:2px dashed ${C.thin};outline-offset:-6px}
.v88-qty{position:absolute;right:7px;bottom:3px;font:${T.emphasis} ${T.qty}px/1 ${font};color:${C.ink};text-shadow:0 0 3px ${C.card},0 0 3px ${C.card},0 0 2px ${C.card};pointer-events:none}
.v88-slot>.v88-qty{right:auto;left:7px;bottom:auto;top:5px;z-index:3}
.v88-new{position:absolute;right:-4px;top:-4px;z-index:5;box-sizing:border-box;padding:0 5px;height:20px;border:2px solid #5c1d10;border-radius:9px;background:linear-gradient(#f0773f,#bf3b1d);box-shadow:inset 0 0 0 1px #ffc58f,0 1px 2px #0006;color:#fff3cf;font:600 13px/16px Prompt,Tahoma,sans-serif;letter-spacing:.03em;text-shadow:0 1px 0 #5c1d10;pointer-events:none}
.v88-slot.is-new>.gear-frame::before{top:16px;border-radius:6px 0 0 6px}
.v88-equip[data-grade]>.v88-qty{right:auto;bottom:auto;left:5px;top:4px;z-index:3}
:is(.v88-slot,.v88-equip)[data-grade]>.v88-qty{color:#fff;text-shadow:0 0 3px #08101c,0 0 3px #08101c}
.v88-pop{position:absolute;pointer-events:auto;isolation:isolate;z-index:2}
.v88-pop.peek,.v88-pop.peek *{pointer-events:none}
.v88-pop::before{content:"";position:absolute;inset:0;z-index:-1;pointer-events:none;border:1px solid transparent;border-image:var(--v88-board);filter:drop-shadow(0 6px 10px #1e120a80)}
.v88-arrow{position:absolute;display:block;z-index:1;pointer-events:none}
.v88-pop-ico{display:grid;place-items:center}
.v88-pop-name{font:${T.emphasis} 20px/28px ${font};color:${C.text};white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.v88-pop-sub{font:${T.regular} 15px/22px ${font};color:#e9dcae;white-space:nowrap}
/* (G7.126) หัวกล่อง 70 · เนื้อเริ่ม 80 · ปุ่มล่างสุดถึงขอบล่าง 34 (กรอบเข้ม ~21 + ช่องว่าง 13 · G7.115) */
.v88-pop-body{box-sizing:border-box;width:100%;padding:80px 22px 34px}
.v88-pop-acts{display:flex;gap:10px;margin-top:9px}
.v88-pop-acts .d2-btn{flex:1 1 0;width:auto;height:34px}
.v88-pop-lock{font-size:15px}
.v88-pop-equip{font-size:15px}
.v88-pop-discard{font-size:15px;color:#9b2f1c}
.v88-pop-discard:disabled{opacity:.55;cursor:not-allowed}
.v88-pop-discard[hidden]{display:none}
.v88-pop-equip:disabled{opacity:.55;cursor:not-allowed}
.v88-pop-equip[hidden],.v88-pop-note[hidden]{display:none}
.v88-equip[data-stack]{cursor:pointer}
.v88-pop-note{display:block;margin-top:5px;font:${T.regular} 13.5px/18px ${font};color:${C.sub};text-align:center}
.v88-pop-note:empty{display:none}
.v88-section{font:${T.emphasis} ${T.section}px/32px ${font};color:${C.ink}}
.v88-hero-panel{border-radius:12px;background:${C.grass} 0 0/100% 100% no-repeat;box-shadow:inset 0 0 0 2px #9f7536;overflow:hidden}
/* (G15.34) ตัดเฉพาะแนวนอน: ตัวอักษร 26px สูงเกินบรรทัด 34px 2–3 px (ชื่อไทยมีสระบน/ล่างโดนตัด) */
.v88-hero-name{font:${T.emphasis} 26px/34px ${font};color:${C.text};text-align:center;white-space:nowrap;overflow-x:clip;overflow-y:visible;text-overflow:ellipsis;text-shadow:0 2px 0 #0b241c88}
.v88-hero-cls{font:${T.emphasis} 17px/24px ${font};color:#f2c66d;text-align:center;white-space:nowrap}
.v88-hero{object-fit:contain;pointer-events:none}
.v88-hero-shadow{border-radius:50%;background:radial-gradient(closest-side,#0b241c99,#0b241c00)}
.v88-equip{display:grid;place-items:center;background:0 0/100% 100% no-repeat}
.v88-equip-label{font:${T.emphasis} 15px/20px ${font};color:#fff8e6;text-align:center;white-space:nowrap;text-shadow:0 1px 2px #0b241c,0 0 3px #0b241c}
.v88-stat-label{font:${T.emphasis} 18px/26px ${font};color:${C.ink}}
.v88-bar{border-radius:13px;background:#3b2a1c;overflow:hidden;box-shadow:inset 0 0 0 2px #2a1d12}
.v88-bar-fill{position:absolute;left:0;top:0;bottom:0;border-radius:13px;background:linear-gradient(#f0796b,#c63c37)}
.v88-bar-text{position:absolute;inset:0;font:${T.emphasis} 16px/26px ${font};color:#fff;text-align:center;text-shadow:0 1px 1px #5a1a14}
.v88-lv{font:${T.emphasis} 16px/24px ${font};color:${C.ink}}
.v88-lv-pct{font:${T.emphasis} 16px/24px ${font};color:${C.sub};text-align:right}
.v88-exp{border-radius:5px;background:#e3d2ac;overflow:hidden}
.v88-exp-fill{position:absolute;left:0;top:0;bottom:0;border-radius:5px;background:#c98636}
.v88-bar-fill.mp{background:linear-gradient(#6db7f2,#2f74c8)}
.v88-bar-text.mp{text-shadow:0 1px 1px #123e6e}
.v88-exp-fill.job{background:#3f8f7f}
.v88-divider{border-left:2px dotted #c9a66b}
.v88-rule{border-top:2px dotted #c9a66b}
.v88-stat-head{display:flex;justify-content:space-between;align-items:center}
.v88-stat-left{font:${T.emphasis} 16px/32px ${font};color:${C.sub}}
.v88-stat-key{font:${T.emphasis} 17px/34px ${font};color:#2d6b52}
.v88-stat-name{font:${T.regular} 16px/34px ${font};color:${C.ink}}
.v88-stat-value:has(.v88-gear:not(:empty)):has(.v88-gain:not(:empty)){font-size:15px}
.v88-stat-value{font:${T.emphasis} 17px/34px ${font};color:${C.ink};text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}
.v88-gain{color:#2f8a3e}
.v88-gain.preview{opacity:.62}
.v88-gear{color:#3f6f9a;font-size:.86em}
.v88-combat-row .v88-gain:empty,.v88-combat-row .v88-gear:empty{display:none}
.v88-combat-row .v88-gain{margin-left:-5px;font-weight:600}
.v88-stat-btn,.v88-stat-reset,.v88-stat-confirm{display:grid;place-items:center;cursor:pointer;border:0;padding:0;background:transparent center/100% 100% no-repeat;font:${T.emphasis} 16px/1.25 ${font};color:${C.ink}}
.v88-stat-btn{background-image:url("${v109Art("stat-btn")}");background-size:34px 34px}
.v88-stat-btn:is(:disabled,[aria-disabled=true]){cursor:default;background-image:url("${v109Art("stat-btn-off")}")}
.v88-stat-btn:is(:disabled,[aria-disabled=true]) img{opacity:.55}
.v88-stat-cost{display:grid;place-items:center;box-sizing:border-box;pointer-events:none;border-radius:9px;border:1px solid #b88743;background:#f6e7bf;color:#6a4720;font:${T.emphasis} 13px/1 ${font};font-variant-numeric:tabular-nums;box-shadow:0 1px 0 #5a3d1c55}
.v88-stat-cost:empty{display:none}
.v88-stat-cost[data-tone=dear]{background:#e8b04a;border-color:#8a5a1c;color:#3b2310}
.v88-stat-cost[data-tone=short]{background:#eadfd2;border-color:#b0806b;color:#9b3f2a}
.v88-stat-hint{font:${T.regular} 14px/20px ${font};color:${C.sub};white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.v88-stat-reset{background-image:url("${v109Art("btn-secondary")}")}
.v88-stat-confirm{background-image:url("${v109Art("btn-primary")}");color:#fff1be}
:is(.v88-stat-reset,.v88-stat-confirm):disabled{cursor:default;filter:saturate(.6);opacity:.72}
:is(.v88-stat-btn,.v88-stat-reset,.v88-stat-confirm):enabled:not([aria-disabled=true]):hover{filter:brightness(1.1)}
:is(.v88-stat-btn,.v88-stat-reset,.v88-stat-confirm):enabled:not([aria-disabled=true]):active{transform:translateY(1px)}
.v88-more,.v88-sheet button{cursor:pointer;pointer-events:auto}
.v88-more{float:right;background:#245747;color:#fff2c1;border:1px solid #b88743;border-radius:8px;font:inherit;font-size:15px;line-height:28px;padding:0 13px}
.v88-more:hover,.v88-more[aria-expanded=true]{background:#163e35;color:#ffdd82}
.v88-sheet{position:absolute;z-index:5;pointer-events:auto;box-sizing:border-box;overflow:auto;background:#fff1ce;color:#402b1e;border:3px solid #b48339;border-radius:15px;box-shadow:0 0 0 2px #3a291e,0 10px 25px #21190d70;font:500 18px/1.45 ${font};overscroll-behavior:contain}
.v88-sheet[hidden]{display:none}
.v88-sheet-title{position:sticky;top:0;display:flex;align-items:center;justify-content:space-between;padding:15px 20px;background:linear-gradient(#245443,#133c32);color:#ffe9ab;border-bottom:3px solid #be9146;font-size:23px;font-weight:700}
.v88-sheet-title button{background:#204434;color:#ffdf8c;border:2px solid #e0ab53;border-radius:50%;font:600 26px/26px Arial;width:32px;height:32px;padding:0}
.v88-sheet button:focus-visible,.v88-more:focus-visible{outline:3px solid #ffe292;outline-offset:2px}
.v88-sheet-body{padding:16px 22px}
.v88-sheet-body header{display:flex;align-items:center;justify-content:space-between;color:#175445;font-weight:700;font-size:20px}
.v88-sheet-body small{color:#81552d;font-size:14px;font-weight:500}
.v88-sheet-body h4{margin:14px -7px 6px;padding:5px 10px;border-radius:6px;background:#ebd4a2;color:#65431e;font-size:18px}
.v88-sheet-body>div{display:flex;align-items:center;min-height:34px;gap:7px;font-size:17px;letter-spacing:-.15px}
.v88-sheet-body b{margin-left:auto;color:#1d5346;font-variant-numeric:tabular-nums}
.v88-sheet-body strong{color:#04723c;background:#d2efc2;padding:1px 6px;border-radius:6px}
.v88-sheet-body>p{margin:-5px 0 5px;color:#81552d;font-size:14px;line-height:1.35}
.v88-sheet-body footer{white-space:pre-line;margin:15px 0 0;padding:10px 12px;background:#f5e3b9;border-radius:7px;color:#704a2a;font-size:15px;line-height:1.55}
.v88-combat{border-top:1px solid #c9a66b;padding-top:10px;color:${C.ink}}
.v88-combat-row{display:flex;gap:9px;height:31px;align-items:center;font:${T.regular} 15px/1.3 ${font};border-bottom:1px dotted #c9a66b99}
.v88-combat-row img{width:22px;height:22px}
.v88-combat-row b{margin-left:auto;color:#205c47}
/* (G15.27) ย่อทั้งชุด 20%: บรรทัดคำแนะนำเล็กสุดในหน้าต่าง ขยาย 14 → 15 ให้ยังอ่านได้ที่ 1366 */
.v88-class-btn{font-size:18px;font-weight:600}
.v88-class-btn[hidden],.v88-tip[hidden]{display:none}
.v88-tip{display:flex;align-items:center;gap:8px;font:${T.regular} 15px/24px ${font};color:${C.sub};white-space:nowrap}
`;
  document.head.appendChild(style);
}

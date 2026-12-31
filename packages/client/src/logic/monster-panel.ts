// (G15.35 แชมป์ 25 ธ.ค.) กรอบข้อมูลมอนบนกลางจอ: มอนที่เราตีล่าสุดหรือเล็งอยู่ · ชื่อ เลเวล ธาตุ เลือด โล่ และผลธาตุบรรทัดเดียว
// ฟังก์ชันล้วน: อ่านสถานะห้อง ฮิตจากเซิร์ฟเวอร์ และตารางธาตุ shared เดียวกับเซิร์ฟเวอร์ ไม่คิดดาเมจเอง
import type { HitEvent } from "@upclass/shared";
import { MONSTER_TYPES } from "@upclass/shared/data/slime.ts";
import { levelGap } from "@upclass/shared/data/progression.ts";
import { ELEMENTS, ELEMENT_EDGE_MULTIPLIER, ELEMENT_NAME, elementMultiplier, weakTo, type AttackElement, type Element } from "@upclass/shared/rules/elements.ts";
import { V34, blockRects, hudLayout, type Box } from "../art/hud/v34-layout.ts";
import { touchHud, touchInsets, touchZones } from "./touch-hud.ts";
import { levelGapColor } from "./level-color.ts";
import { PARTY_GIFT_BOTTOM } from "./party.ts";

/** หายไปเมื่อไม่ได้สู้นานเท่านี้ */
export const MONSTER_PANEL_IDLE_MS = 5000;
/** หายไปเมื่อมอนอยู่ห่างตัวเราเกินนี้ (พิกเซลโลก) */
export const MONSTER_PANEL_RANGE = 900;
/** ผลธาตุของสกิลค้างไว้นานเท่านี้ ลูกธนู/ตีปกติที่ตามมาไม่ลบผลนั้นทันที */
const EDGE_HOLD_MS = 4000;
/** (G12.35) สู้บอสอยู่: ท่าวงกว้างที่โดนมอนเล็กข้าง ๆ ไม่แย่งกรอบเลือดบอส จนกว่าจะไม่ได้ตีบอสนานเท่านี้ */
export const BOSS_PANEL_HOLD_MS = 3000;
/**
 * ขนาดกรอบในหน่วยแบบ (คูณ --t ของ HUD)
 * (G15.37 แชมป์ 25 ธ.ค. 2026 เจ้าของสั่ง) เล็กลงเพราะบังตอนเล่น: 300×80 = 60% ของพื้นที่เดิม 420×96
 */
export const MONSTER_PANEL_SIZE = { w: 300, h: 80 } as const;
const GAP = 8;
/** แถวข้อความแจ้งมากสุด เท่า MAX_NOTICES ใน art-hud.ts */
export const NOTICE_ROWS_MAX = 5;
/** (G15.37 ตรวจจอ 1366×768 แชมป์ 25 ธ.ค. 2026) แถวข้อความแจ้ง: สูง 35.5·t + เส้นกรอบ 4 ห่างกัน 7·t (.ahud-notice ใน assets.ts) */
export const noticeRow = (css: number) => ({ h: 35.5 * css + 4, gap: 7 * css });
/** ชื่อและหัวตัวเราอยู่สูงจากเท้าราวนี้ที่กล้อง 100% · กล้องตามตัวเรา เท้าจึงอยู่กลางจอ */
export const HERO_TOP_PX = 150;

export interface PanelMonster {
  id: string;
  typeId: string;
  level?: number;
  hp: number;
  maxHp: number;
  shield?: number;
  shieldMax?: number;
  mode: string;
  x: number;
  y: number;
}

export interface MonsterPanelView {
  id: string;
  name: string;
  level: number;
  element: Element;
  hp: number;
  maxHp: number;
  /** 0–1 */
  hpPct: number;
  shield?: { now: number; max: number; pct: number };
  /** (G15.37) แถวสัญลักษณ์ธาตุ: [ธาตุมอน] แพ้ [..] ×1.5 · ต้าน [..] ×0.75 */
  row: ElementRow;
  /** (G15.37) คำอธิบายเต็มเมื่อชี้เมาส์ที่แถวธาตุ */
  tip: string;
  edge: "strong" | "weak" | "normal" | "none";
  /** (G15.38) สีชื่อตามเลเวลที่ห่างจากเรา */
  nameColor: string;
  /** (G4.45) EXP และของที่จะได้เมื่อเลเวลห่าง (ตารางเดียวกับเซิร์ฟเวอร์) · ไม่มี = เต็ม */
  gap?: { exp: number; drop: number };
}

/** (G15.37) ธาตุที่มอนแพ้ (ตีแล้ว ×strong) และต้าน (ตีแล้ว ×weak) จากตารางเดียวกับเซิร์ฟเวอร์ */
export interface ElementRow {
  monster: Element;
  weak: Element[];
  resist: Element[];
  strongX: number;
  weakX: number;
}

/** ธาตุที่ตีมอนธาตุนี้แล้วได้ดาเมจน้อยลง (×0.75) */
export function resistOf(defender: Element): Element[] {
  return ELEMENTS.filter((a) => elementMultiplier(a, defender) < 1);
}

export function elementRow(monster: Element): ElementRow {
  return { monster, weak: weakTo(monster), resist: resistOf(monster), strongX: ELEMENT_EDGE_MULTIPLIER.strong, weakX: ELEMENT_EDGE_MULTIPLIER.weak };
}

/** ตัวคูณแบบที่ผู้เล่นอ่าน: 1.5 → "×1.5" */
export const timesText = (n: number) => `×${n}`;

type JobKind = "plain" | "element";
/** Novice และ Warrior ตีธรรมดาทุกท่า · Archer และ Mage ตีตามธาตุสกิล */
export const jobKind = (jobId: string | undefined): JobKind => (jobId === "archer" || jobId === "mage" ? "element" : "plain");

const pct = (n: number, d: number) => (d > 0 ? Math.max(0, Math.min(1, n / d)) : 0);

/**
 * (G15.37) คำอธิบายเมื่อชี้เมาส์ที่แถวธาตุ (คำไทยเต็ม) · ตัวคูณจาก ELEMENT_EDGE_MULTIPLIER เท่านั้น
 * Novice/Warrior ไม่มีธาตุ: บอกว่าดาเมจปกติ แต่ยังบอกว่ามอนแพ้และต้านอะไร (ไว้เลือกอาชีพ/สกิลทีหลัง)
 */
export function elementTip(job: JobKind, monster: Element, result?: { edge: "strong" | "weak" | "normal"; attack?: AttackElement }): string {
  const row = elementRow(monster);
  const names = (list: readonly Element[]) => list.map((e) => ELEMENT_NAME[e]).join(" ");
  const parts = [`มอนธาตุ${ELEMENT_NAME[monster]}`];
  if (row.weak.length) parts.push(`แพ้ธาตุ${names(row.weak)} ดาเมจ ${timesText(row.strongX)}`);
  if (row.resist.length) parts.push(`ต้านธาตุ${names(row.resist)} ดาเมจ ${timesText(row.weakX)}`);
  if (!row.weak.length && !row.resist.length) parts.push("ไม่แพ้และไม่ต้านธาตุใด");
  if (job === "plain") parts.push("การตีของคุณไม่มีธาตุ ดาเมจปกติ");
  else if (result?.edge === "strong" || result?.edge === "weak")
    parts.push(`สกิล${ELEMENT_NAME[result.attack ?? "normal"]}ของคุณ${result.edge === "strong" ? "ได้เปรียบ" : "เสียเปรียบ"} ดาเมจ ${timesText(ELEMENT_EDGE_MULTIPLIER[result.edge])}`);
  else if (result) parts.push("การตีของคุณได้ดาเมจปกติ");
  return parts.join(" · ");
}

/** จำว่ากำลังสู้กับตัวไหน: ฮิตจากการกระทำของเรา หรือเป้าที่เล็ง */
export class MonsterPanelTracker {
  private focus: string | undefined;
  private lastFight = -Infinity;
  private result: { id: string; edge: "strong" | "weak" | "normal"; attack?: AttackElement; at: number } | undefined;

  private boss: { id: string; at: number } | undefined;

  /** own = ฮิตนี้มาจากการกระทำของเรา (ActionEvent ที่ actorId = เรา) · boss = ตัวที่โดนเป็นบอส */
  hit(e: Pick<HitEvent, "targetId" | "targetKind" | "element">, now: number, own: boolean, boss = false): void {
    if (e.targetKind !== "monster" || !own) return;
    if (boss) this.boss = { id: e.targetId, at: now };
    else if (this.boss && this.focus === this.boss.id && now - this.boss.at < BOSS_PANEL_HOLD_MS) return;
    this.focus = e.targetId;
    this.lastFight = now;
    if (e.element) this.result = { id: e.targetId, edge: e.element.edge, attack: e.element.attack, at: now };
    else if (!this.result || this.result.id !== e.targetId || now - this.result.at > EDGE_HOLD_MS) this.result = { id: e.targetId, edge: "normal", at: now };
  }

  /**
   * เป้าที่เล็งอยู่ (ล็อกยิง/ตี)
   * (G15.37 เจ้าของสั่ง) เล็งเฉย ๆ ไม่เปิดกรอบ: กรอบขึ้นหลังการตีของเราโดนแล้วเท่านั้น (hit own)
   * เล็งตัวที่กรอบโชว์อยู่ = ยังสู้ (ยิงช้าหรือรอคูลดาวน์ กรอบไม่หาย) · เล็งตัวอื่นไม่เปลี่ยนกรอบ
   */
  aim(id: string | undefined, now: number): void {
    if (!id || id !== this.focus) return;
    this.lastFight = now;
  }

  clear(): void {
    this.focus = undefined;
    this.result = undefined;
  }

  view(now: number, get: (id: string) => PanelMonster | undefined, me: { x: number; y: number } | undefined, jobId: string | undefined, myLevel?: number): MonsterPanelView | undefined {
    const id = this.focus;
    if (!id) return undefined;
    const m = get(id);
    const far = !!m && !!me && Math.hypot(m.x - me.x, m.y - me.y) > MONSTER_PANEL_RANGE;
    if (!m || m.mode === "dead" || m.hp <= 0 || far || now - this.lastFight > MONSTER_PANEL_IDLE_MS) {
      this.clear();
      return undefined;
    }
    const def = MONSTER_TYPES[m.typeId];
    const element = (def?.element ?? "normal") as Element;
    const job = jobKind(jobId);
    const r = this.result?.id === id ? this.result : undefined;
    const sm = m.shieldMax ?? 0;
    const level = m.level ?? def?.level ?? 1;
    const gap = myLevel === undefined ? undefined : levelGap(myLevel, level);
    return {
      id,
      name: def?.name ?? m.typeId,
      level,
      element,
      hp: Math.max(0, Math.round(m.hp)),
      maxHp: Math.round(m.maxHp),
      hpPct: pct(m.hp, m.maxHp),
      ...(sm > 0 ? { shield: { now: Math.max(0, Math.round(m.shield ?? 0)), max: sm, pct: pct(m.shield ?? 0, sm) } } : {}),
      row: elementRow(element),
      tip: elementTip(job, element, r),
      edge: job === "plain" ? "normal" : r?.edge ?? "none",
      nameColor: levelGapColor(level, myLevel),
      ...(gap && (gap.exp < 100 || gap.drop < 100) ? { gap } : {}),
    };
  }
}

/**
 * ที่วางบนจอ: กลางจอ ใต้แถวปุ่มลัดบน · ไม่ทับกรอบตัวละคร แผนที่ย่อ แถวปุ่มลัด และแถบล่าง
 * scale = --t ของ HUD (ย่อลงเองถ้าช่องระหว่างกรอบตัวละครกับแผนที่ย่อแคบ)
 */
export function monsterPanelPlace(width: number, height: number, percent: number): { x: number; y: number; scale: number; box: Box; noticePush: number; noticeRows: number } {
  const inset = touchInsets();
  if (inset) {
    // (G15.51 · G15.56) จอสัมผัส: แถบบางบนจอตามผัง touch-hud · ขนาดจริงไม่ย่อ (แถวและตัวหนังสืออยู่ใน ui/mobile.css) · ข้อความแจ้งมีที่ของตัวเองใต้แถบ จึงไม่ดันลง
    const box = touchHud(width, height, percent, inset).monster;
    return { x: Math.round(box.x), y: Math.round(box.y), scale: 1, box, noticePush: 0, noticeRows: 2 };
  }
  const L = hudLayout(width, height, percent);
  const b = blockRects(width, height, percent);
  const top = b.shortcuts.y + b.shortcuts.h + GAP;
  // ช่องว่างแนวนอนที่ใช้ได้: ระหว่างกรอบตัวละครกับแผนที่ย่อ ถ้ากรอบอยู่ต่ำกว่าสองกล่องนั้นก็ใช้ทั้งจอ
  const left = b.status.y + b.status.h > top ? b.status.x + b.status.w + GAP : L.margin;
  const right = b.minimap.y + b.minimap.h > top ? b.minimap.x - GAP : width - L.margin;
  const room = Math.max(1, right - left);
  const scale = Math.min(L.css, room / MONSTER_PANEL_SIZE.w);
  const w = MONSTER_PANEL_SIZE.w * scale;
  const h = MONSTER_PANEL_SIZE.h * scale;
  const x = Math.round(Math.min(Math.max(width / 2 - w / 2, left), right - w));
  const y = Math.round(top);
  const notice = noticeTop(width, height, percent);
  const noticePush = Math.max(0, Math.ceil(y + h + GAP - notice));
  // (ตรวจจอ 1366×768) ข้อความที่ถูกดันลงใต้กรอบเคยลงไปทับตัวเราและการต่อสู้กลางจอ: แสดงเฉพาะแถวใหม่สุดที่พอดีเหนือชื่อตัวเรา (อย่างน้อย 1)
  const row = noticeRow(L.css);
  const below = height / 2 - HERO_TOP_PX - (notice + noticePush);
  const noticeRows = Math.max(1, Math.min(NOTICE_ROWS_MAX, Math.floor((below + row.gap) / (row.h + row.gap))));
  return { x, y, scale, box: { x, y, w, h }, noticePush, noticeRows };
}

/**
 * (G15.44 แชมป์ 25 ธ.ค. 2026) กรอบ HUD ที่เลขดาเมจห้ามเริ่มหรือลอยเข้าไป (CSS px จากมุมซ้ายบนของจอเกม):
 * ช่องกรอบมอน (นับแม้ยังไม่ขึ้น เพราะกรอบเปิดตอนการตีแรกโดน) แถบตัวละคร ปุ่มลัดบน แผนที่ย่อกับกรอบเควสใต้มัน แชต ฮอตบาร์ เมนูล่างขวา
 * คิดจากเลย์เอาต์ล้วน ไม่อ่าน DOM · ฉาก (FieldScene) ส่งให้ตัววาดโลกผ่าน setNumberKeepOut
 */
export function numberKeepOut(width: number, height: number, percent: number): Box[] {
  const inset = touchInsets();
  if (inset) {
    const T = touchHud(width, height, percent, inset);
    return [T.monster, T.status, T.minimap, T.buttons, T.quests, T.toggle, T.chat, T.notes].filter((b) => b.w > 0);
  }
  const b = blockRects(width, height, percent);
  const L = hudLayout(width, height, percent);
  // แผนที่ย่อ + ช่องว่าง 13 + กรอบสองเควส 105 + ช่องว่าง 13 + ปุ่มนำทาง 32 (ขนาดตาม G15.41 ก่อนย่อ)
  const rail = { ...b.minimap, h: b.minimap.h + QUEST_RAIL_PX * L.css };
  return [monsterPanelPlace(width, height, percent).box, b.status, b.shortcuts, rail, b.chat, b.hotbar, b.menu];
}
/** (G15.66) ส่วนที่กล่องเควสสองกล่องยาวเกิน QUEST_RAIL_PX · ปุ่มพุ่ง/โจมตี (ACTION_BOX ใน art-hud) · ปุ่มรับชุดบัฟ (หน่วยกรอบตัวละคร) */
const LABEL_RAIL_PX = 60;
const ACTION_ROW = { w: 242, h: 54 } as const;
const GIFT_W = 180;
/** ปุ่มรับชุดบัฟ (106 × 38) กับกล่องของขวัญรายวันบนจอสัมผัส: จอตั้ง = ใต้ปุ่มกระเป๋าเรียงลง · จอนอน = ใต้แผนที่ย่อเรียงขวา */
function touchGifts(T: ReturnType<typeof touchHud>): Box[] {
  if (!T.boosts) return [];
  const { right, down } = T.boosts;
  const y = T.boosts.y - 5;
  if (!down) return [{ x: right - 143, y, w: 143, h: 46 }];
  return [{ x: right - 108, y, w: 108, h: 45 }, { x: right - 108, y: y + 45, w: 44, h: 44 }];
}
/**
 * (G15.66 แชมป์ 31 ธ.ค. 2026) กรอบ HUD ที่ป้ายชื่อเหนือหัวห้ามทับ: แบบเดียวกับเลขดาเมจ แต่นับช่องกรอบมอนเฉพาะตอนกรอบขึ้น
 * จอสัมผัสเพิ่มแป้นเดินและปุ่มตี/สกิล · ไม่นับช่องข้อความแจ้ง (ว่างเกือบตลอด)
 */
export function labelKeepOut(width: number, height: number, percent: number, panel: boolean, duel = false): Box[] {
  const inset = touchInsets();
  if (inset) {
    const T = touchHud(width, height, percent, inset);
    // (G15.60) ระหว่างประลอง แถบประลองอยู่แทนแถบมอน
    return [...(duel ? [T.spar] : panel ? [T.monster] : []), T.status, T.minimap, T.buttons, T.quests, T.toggle, T.chat, ...touchGifts(T), ...touchZones(width, height, inset)].filter((b) => b.w > 0);
  }
  const L = hudLayout(width, height, percent);
  const b = blockRects(width, height, percent);
  const [mob, status, shortcuts, rail, ...rest] = numberKeepOut(width, height, percent) as [Box, Box, Box, Box, ...Box[]];
  return [
    ...(panel ? [mob] : []), status, shortcuts,
    // กล่องเควสสามบรรทัดสองกล่องยาวกว่าที่เผื่อให้เลขดาเมจ
    { ...rail, h: rail.h + LABEL_RAIL_PX * L.css },
    ...rest,
    // ปุ่มพุ่งกับโจมตีเหนือซ้ายของช่องลัด และปุ่มรับชุดบัฟใต้กรอบตัวละคร
    { x: b.hotbar.x, y: b.hotbar.y - ACTION_ROW.h * L.combat, w: ACTION_ROW.w * L.combat, h: ACTION_ROW.h * L.combat },
    { x: b.status.x, y: b.status.y + b.status.h, w: GIFT_W * L.canvas, h: PARTY_GIFT_BOTTOM * L.canvas - b.status.h },
  ];
}
/** ความสูงใต้แผนที่ย่อที่กรอบเควสใช้ได้มากสุด (สองเควส + ปุ่มนำทาง) px ก่อนย่อ */
export const QUEST_RAIL_PX = 13 + 105 + 13 + 32;

/** ขอบบนของแถวข้อความแจ้งกลางจอ · สูตรเดียวกับ ArtHud.layout (เทสต์ตรวจว่าตรงกัน) */
export function noticeTop(width: number, height: number, percent: number): number {
  const inset = touchInsets();
  if (inset) return touchHud(width, height, percent, inset).noticeTop;
  const L = hudLayout(width, height, percent);
  return Math.round(L.stacked ? L.topY + 340 * L.css : L.margin + (V34.shortcuts.labelY + 14 - V34.shortcuts.anchor.y) * L.canvas);
}


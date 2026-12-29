// (G15.51 แชมป์ ทีม C 28 ธ.ค. 2026 · เจ้าของสั่ง) ผัง HUD ของจอสัมผัส: คำนวณอย่างเดียว ไม่แตะหน้าเว็บ
// (G15.55 G15.56 G15.58 · เจ้าของสั่งหลังเล่นจริงบนมือถือ) กลางจอต้องโล่ง: ทุกกลุ่มอยู่นอก clearPlay
// มุมซ้ายล่าง 150 × 160 (แป้นเดิน) และขวาล่าง 212 × 212 (ปุ่มตีและสกิล) เป็นของทีม D: ไม่มีกลุ่มใดลงไป
// ปิดโหมดสัมผัส (setTouchHud ไม่ถูกเรียก) = ผัง V34 เดิมทุกค่า
import type { Box } from "../art/hud/v34-layout.ts";

export interface Insets {
  t: number;
  r: number;
  b: number;
  l: number;
}

export const NO_INSETS: Insets = { t: 0, r: 0, b: 0, l: 0 };

/** พื้นที่ของแป้นเดิน (px จอ วัดจากขอบปลอดภัย) */
export const STICK_ZONE = { w: 150, h: 160 } as const;
/** ปุ่มตี สกิล พุ่ง ยา AUTO ของ G2.24 (logic/touch-layout.ts): มุมเดียวกันทั้งแนวตั้งและแนวนอน */
export const ACTION_ZONE = { w: 212, h: 212 } as const;
/** ปุ่มเต็มจอของ G2.21: ชิดซ้ายเหนือแป้นเดิน */
const FULL = { w: 56, h: 52 } as const;

/** iPhone ไม่มีปุ่มเต็มจอ (ui/touch-controls.ts ซ่อนไว้) จึงไม่ต้องเว้นที่ */
export function fullButton(): boolean {
  const page = (globalThis as { document?: { fullscreenEnabled?: boolean } }).document;
  return !page || !!page.fullscreenEnabled;
}

/** กรอบที่ปุ่มของทีม D ใช้: แป้นเดิน มุมปุ่ม ปุ่มเต็มจอ · HUD ต้องไม่ลงไปทับ */
export function touchZones(width: number, height: number, inset: Insets = NO_INSETS, full = fullButton()): Box[] {
  const bottom = height - inset.b;
  const zones: Box[] = [
    { x: inset.l, y: bottom - STICK_ZONE.h, ...STICK_ZONE },
    { x: width - inset.r - ACTION_ZONE.w, y: bottom - ACTION_ZONE.h, ...ACTION_ZONE },
  ];
  if (full) zones.push({ x: inset.l, y: bottom - STICK_ZONE.h - FULL.h, ...FULL });
  return zones;
}

/** (G15.56) กลางจอที่ห้ามมีชิ้นของ HUD ตอนเล่นปกติ (ของที่วาดในโลกไม่นับ) */
export function clearPlay(width: number, height: number, inset: Insets = NO_INSETS): Box {
  if (width >= height) return { x: width * 0.3, y: height * 0.25, w: width * 0.4, h: height * 0.5 };
  const y = height * 0.32;
  return { x: 56, y, w: width - 112, h: height - inset.b - ACTION_ZONE.h - y };
}

/** กรอบตัวละครแบบย่อ (พิกัดภาพ V34: ซ้ายบน 28,27) */
export const COMPACT_STATUS = { x: 28, y: 27, w: 346, h: 112 } as const;
const STATUS_SCALE = 0.62;
const MINI = { w: 294, h: 232, scale: 0.44 } as const;
/** ปุ่มแถวบน: กระเป๋า เมนู (AUTO อยู่กับปุ่มสกิลของ G2.21) */
export const TOUCH_BUTTON = { size: 48, gap: 6, count: 2 } as const;
/** ปุ่มพับเควสและปุ่มแชต (px) */
export const TOUCH_SMALL = 44;
/** กล่องเควสหนึ่งกล่อง · แถบมอน · ข้อความแจ้งหนึ่งและสองบรรทัด (px ที่ k = 1 · สไตล์อยู่ใน ui/mobile.css) */
export const TOUCH_ROW = { quest: 44, questGap: 3, strip: 34, note1: 17, note2: 32, noteGap: 2 } as const;
/** แถบมอนกว้างเท่านี้ (px) ถ้าที่พอ */
const STRIP = { min: 200, max: 230 } as const;
/** แถวเก็บของ */
export const TOUCH_LOOT = { rows: 3, row: 17, w: 130 } as const;
/** กรอบเพื่อนในปาร์ตี้: จอตั้ง = คอลัมน์ชิดซ้าย · จอนอน = แถวล่างระหว่างแป้นเดินกับปุ่ม */
export const TOUCH_PARTY = { col: 46, row: 44, others: 4 } as const;
const BETA = { w: 44, h: 14 } as const;
const EDGE = 8;
const TOP = 3;
const GAP = 6;

export interface TouchHud {
  /** ตัวคูณตามขนาดจอและขนาด HUD ที่ผู้เล่นตั้ง */
  u: number;
  /** ตัวคูณตัวหนังสือและความสูงแถว: มือถือ 1 แท็บเล็ตใหญ่ขึ้น */
  k: number;
  statusScale: number;
  miniScale: number;
  status: Box;
  minimap: Box;
  buttons: Box;
  /** ปุ่มพับกล่องเควส และปุ่มแชต */
  toggle: Box;
  chat: Box;
  /** กล่องเควสตอนปกติ: ความสูง = ที่ว่างมากสุด (เกินแล้วเลื่อนในกล่อง) */
  quests: Box;
  /** ตอนแถบมอนขึ้น กล่องเควสสูงได้เท่านี้ · 0 = ที่ไม่พอ ซ่อนกล่องเควสระหว่างสู้ */
  questsFight: number;
  /** แถบมอนที่กำลังสู้ */
  monster: Box;
  /** ข้อความแจ้ง: ที่ว่างตอนปกติและตอนสู้ (ล่างสุดไม่ลงกลางจอ) */
  notes: Box;
  notesFight: Box;
  noticeTop: number;
  party: Box;
  /** ปาร์ตี้เรียงเป็นแถวนอน (จอนอน) */
  partyRow: boolean;
  buffs: Box;
  /** ไอคอนบัฟเรียงลง (จอตั้ง) หรือเรียงขวา (จอนอน) · ขนาด px */
  buffDown: boolean;
  buffSize: number;
  loot: Box;
  beta: Box;
}

const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

export function touchUnit(width: number, height: number, percent = 85): number {
  const screen = clamp(Math.min(width, height) / 390, 0.92, 1.35);
  return screen * clamp(percent / 85, 0.92, 1.2);
}

const STATUS_W = COMPACT_STATUS.w * STATUS_SCALE;
const MINI_W = MINI.w * MINI.scale;
const MINI_H = MINI.h * MINI.scale;

export function touchHud(width: number, height: number, percent = 85, inset: Insets = NO_INSETS, full = fullButton()): TouchHud {
  return width >= height ? wideHud(width, height, percent, inset, full) : tallHud(width, height, percent, inset, full);
}

/** ชิ้นแถวบนที่ใช้สูตรเดียวกันทั้งสองแนว */
function topRow(u: number, left: number, right: number, top: number) {
  const statusScale = STATUS_SCALE * u;
  const miniScale = MINI.scale * u;
  return {
    statusScale, miniScale,
    status: { x: left, y: top, w: COMPACT_STATUS.w * statusScale, h: COMPACT_STATUS.h * statusScale } as Box,
    minimap: { x: right - MINI.w * miniScale, y: top, w: MINI.w * miniScale, h: MINI.h * miniScale } as Box,
  };
}
const buttonSize = (u: number): number => Math.round(clamp(TOUCH_BUTTON.size * u, 46, 60));
const buttonRow = (size: number): number => TOUCH_BUTTON.count * size + (TOUCH_BUTTON.count - 1) * TOUCH_BUTTON.gap;

/**
 * จอตั้ง · บนลงล่าง: กรอบตัวละครกับแผนที่ย่อ → กล่องเควส → แถบมอน → ข้อความแจ้ง (จบเหนือกลางจอ)
 * ชิดซ้าย: พับเควส แชต ป้าย BETA ปาร์ตี้ · ชิดขวา: กระเป๋า เมนู บัฟ · เหนือแป้นเดิน: ของที่เก็บได้
 */
function tallHud(width: number, height: number, percent: number, inset: Insets, full: boolean): TouchHud {
  const left = inset.l + EDGE;
  const right = width - inset.r - EDGE;
  const top = inset.t + TOP;
  const clear = clearPlay(width, height, inset);
  const floor = Math.floor(clear.y);
  // กรอบตัวละครกับแผนที่ย่อพอดีความกว้าง และปุ่มใต้แผนที่ย่อจบเหนือกลางจอ (จอเตี้ยมีรอยบาก)
  const room = floor - top - 3;
  const u = Math.min(touchUnit(width, height, percent), (right - left - EDGE) / (STATUS_W + MINI_W), Math.max(0.75, room / (MINI_H + TOUCH_BUTTON.size), Math.min(0.95, (room - 46) / MINI_H)));
  const k = clamp(u, 1, 1.3);
  const row = topRow(u, left, right, top);
  const { status, minimap } = row;
  const size = buttonSize(u);
  const buttons: Box = { x: right - buttonRow(size), y: minimap.y + minimap.h + 3, w: buttonRow(size), h: size };

  const y0 = status.y + status.h + 2;
  // คอลัมน์ซ้ายไม่ล้ำกลางจอ
  const wanted = Math.round(TOUCH_SMALL * k);
  const small = y0 + 2 * wanted + 3 <= floor ? wanted : Math.min(wanted, clear.x - left - 1);
  const mid = left + small + 4;
  const midW = Math.min(minimap.x, buttons.x) - GAP - mid;
  const quest = TOUCH_ROW.quest * k;
  const strip = Math.round(TOUCH_ROW.strip * k);
  // จอเตี้ยที่มีรอยบาก: กล่องเควส แถบมอน และข้อความสองบรรทัดเรียงกันไม่พอ = ตอนสู้แถบมอนใช้ที่ของกล่องเควส
  const roomy = y0 + quest + 2 + strip + 2 + TOUCH_ROW.note2 * k <= floor;
  const my = roomy ? y0 + quest + 2 : y0;
  // ต่ำกว่าแผนที่ย่อแล้ว: กว้างได้ถึงปุ่มกระเป๋า
  const monster: Box = { x: mid, y: my, w: Math.min(my >= minimap.y + minimap.h ? buttons.x - GAP - mid : midW, STRIP.max * k), h: strip };
  const note = (from: number): Box => {
    // ใต้ปุ่มกระเป๋าใช้ได้ทั้งความกว้างจอ · สูงกว่านั้นอยู่ซ้ายมือของปุ่ม
    const under = buttons.y + buttons.h + 2;
    const wide = floor - Math.max(from, under) >= TOUCH_ROW.note2 * k;
    const y = wide ? Math.max(from, under) : from;
    return { x: mid, y, w: (wide ? right : mid + midW) - mid, h: Math.max(0, floor - y) };
  };
  const two = 2 * quest + TOUCH_ROW.questGap;
  const questsH = y0 + two + 2 + TOUCH_ROW.note2 * k <= floor ? two : quest;
  const quests: Box = { x: mid, y: y0, w: midW, h: questsH };
  const notes = note(y0 + questsH + 2);
  const notesFight = note(monster.y + monster.h + 2);

  const toggle: Box = { x: left, y: y0, w: small, h: small };
  const chat: Box = { x: left, y: y0 + small + 3, w: small, h: small };
  const beta: Box = { x: left, y: chat.y + chat.h + 3, ...BETA };

  const zoneTop = height - inset.b - ACTION_ZONE.h;
  const partyY = beta.y + beta.h + 4;
  const party: Box = { x: left, y: partyY, w: TOUCH_PARTY.col, h: Math.max(0, zoneTop - 4 - partyY) };
  const buffSize = 42;
  const buffsY = Math.max(floor, buttons.y + buttons.h + 4) + 2;
  const buffs: Box = { x: right - buffSize, y: buffsY, w: buffSize, h: Math.max(0, zoneTop - 4 - buffsY) };
  const lootX = inset.l + (full ? FULL.w + 2 : EDGE);
  const lootW = Math.min(TOUCH_LOOT.w, width - inset.r - ACTION_ZONE.w - 4 - lootX);
  const loot: Box = { x: lootX, y: height - inset.b - STICK_ZONE.h - 1 - TOUCH_LOOT.rows * TOUCH_LOOT.row, w: lootW, h: TOUCH_LOOT.rows * TOUCH_LOOT.row };
  return {
    u, k, ...row, buttons, toggle, chat, quests, questsFight: roomy ? quest : 0, monster, notes, notesFight, noticeTop: Math.round(notes.y),
    party, partyRow: false, buffs, buffDown: true, buffSize, loot, beta,
  };
}

/**
 * จอนอน · แถวบน: กรอบตัวละคร | แถบมอนและข้อความแจ้ง | กระเป๋า เมนู (พับเควส แชต อยู่ใต้) | แผนที่ย่อ
 * ซ้ายใต้กรอบตัวละคร: กล่องเควส · ล่างระหว่างแป้นเดินกับปุ่ม: ของที่เก็บได้ บัฟ ปาร์ตี้
 */
function wideHud(width: number, height: number, percent: number, inset: Insets, full: boolean): TouchHud {
  const left = inset.l + EDGE;
  const right = width - inset.r - EDGE;
  const top = inset.t + TOP;
  const bottom = height - inset.b;
  const clear = clearPlay(width, height, inset);
  const clearR = clear.x + clear.w;
  const want = touchUnit(width, height, percent);
  // ปุ่มสองแถวต้องจบเหนือกลางจอ หรืออยู่ขวาของกลางจอ (จอเตี้ย: แผนที่ย่อเล็กลงได้นิดเดียว)
  const small = height < 440 ? TOUCH_SMALL : Math.round(TOUCH_SMALL * clamp(want, 1, 1.3));
  const pair = 2 * small + 4;
  const size = height < 440 ? 46 : buttonSize(want);
  const rowW = buttonRow(size);
  const secondY = top + size + 3;
  const cornerTop = bottom - ACTION_ZONE.h;
  // แถวบนเหลือที่ให้แถบมอน และแผนที่ย่อกับป้าย BETA จบเหนือมุมปุ่ม
  let u = Math.max(0.7, Math.min(want, (right - left - rowW - 3 * GAP - STRIP.min) / (STATUS_W + MINI_W), (cornerTop - top - 2 - BETA.h) / MINI_H));
  const beside = (right - GAP - pair - clearR) / MINI_W;
  const fits = secondY + small <= clear.y;
  const block = secondY + small <= cornerTop && (fits || beside >= 0.8);
  if (block && !fits) u = Math.min(u, beside);
  const k = clamp(u, 1, 1.3);
  const row = topRow(u, left, right, top);
  const { status, minimap } = row;
  const buttons: Box = { x: minimap.x - GAP - rowW, y: top, w: rowW, h: size };

  const y0 = status.y + status.h + 3;
  const quest = TOUCH_ROW.quest * k;
  const two = 2 * quest + TOUCH_ROW.questGap;
  const stickTop = bottom - STICK_ZONE.h - 4;
  const fullTop = full ? stickTop - FULL.h : stickTop;
  const chatLow: Box = { x: inset.l + STICK_ZONE.w + EDGE, y: bottom - TOP - small, w: small, h: small };
  const second = (x: number): Box => ({ x, y: secondY, w: small, h: small });
  const blockR = minimap.x - GAP;
  // ที่ใต้กรอบตัวละครไม่พอเหนือปุ่มเต็มจอ (จอเตี้ยมีรอยบาก) = ปุ่มพับเควสอยู่ข้างไอคอนแชตแถวล่าง
  const low = !block && y0 + small > fullTop;
  const toggle: Box = block ? second(blockR - pair) : low ? { ...chatLow, x: chatLow.x + small + 4 } : { x: left, y: y0, w: small, h: small };
  const chat: Box = block ? second(blockR - small) : chatLow;

  // กล่องเควสชิดซ้ายถ้าสองกล่องพอเหนือปุ่มเต็มจอ · ไม่พอ = ขวาของปุ่มเต็มจอ ลงได้ถึงแป้นเดิน
  const inner = left + small + 4;
  const atEdge = block && fullTop - y0 >= two;
  const qx = atEdge ? left : inner;
  const quests: Box = { x: qx, y: y0, w: Math.min(264 * u, clear.x - 4 - qx), h: Math.max(0, Math.min((atEdge ? fullTop : stickTop) - y0, 3 * quest + 2 * TOUCH_ROW.questGap)) };

  // กลางแถวบน: แถบมอน แล้วข้อความแจ้งใต้แถบ จบเหนือกลางจอ
  const strip = Math.round(TOUCH_ROW.strip * k);
  const gapL = status.x + status.w + GAP;
  const gapR = Math.min(buttons.x, block ? toggle.x : buttons.x) - GAP;
  const mw = Math.min(gapR - gapL, STRIP.max * k);
  const monster: Box = { x: gapL + (gapR - gapL - mw) / 2, y: top, w: mw, h: strip };
  const floor = Math.floor(clear.y);
  const noteL = Math.max(gapL, quests.x + quests.w + GAP);
  const note = (y: number): Box => ({ x: noteL, y, w: gapR - noteL, h: Math.max(0, floor - y) });
  const notes = note(top);
  const notesFight = note(monster.y + monster.h + 2);
  const beta: Box = { x: minimap.x + minimap.w - BETA.w, y: minimap.y + minimap.h + 2, ...BETA };

  // แถวล่าง: ของที่เก็บได้ แล้วปาร์ตี้ · บัฟอยู่เหนือปาร์ตี้ถ้าสูงพอ ไม่พอ = นำหน้าปาร์ตี้
  const bandTop = clear.y + clear.h;
  const bandBottom = bottom - TOP;
  const lootX = (block ? inset.l + STICK_ZONE.w : (low ? toggle : chatLow).x + small) + EDGE;
  const lowR = width - inset.r - ACTION_ZONE.w - EDGE;
  const loot: Box = { x: lootX, y: bandBottom - TOUCH_LOOT.rows * TOUCH_LOOT.row, w: Math.min(TOUCH_LOOT.w, (lowR - lootX) * 0.45), h: TOUCH_LOOT.rows * TOUCH_LOOT.row };
  const lowL = loot.x + loot.w + EDGE;
  const over = bandBottom - TOUCH_PARTY.row - 2 - bandTop;
  const stacked = over >= 24;
  const buffSize = Math.floor(stacked ? Math.min(42, over) : Math.min(36, bandBottom - bandTop));
  const buffs: Box = { x: lowL, y: stacked ? bandBottom - TOUCH_PARTY.row - 2 - buffSize : bandBottom - buffSize, w: stacked ? lowR - lowL : buffSize, h: buffSize };
  const partyX = stacked ? lowL : buffs.x + buffs.w + 4;
  const party: Box = { x: partyX, y: bandBottom - TOUCH_PARTY.row, w: Math.max(0, lowR - partyX), h: TOUCH_PARTY.row };
  return {
    u, k, ...row, buttons, toggle, chat, quests, questsFight: quests.h, monster, notes, notesFight, noticeTop: Math.round(notes.y),
    party, partyRow: true, buffs, buffDown: false, buffSize, loot, beta,
  };
}

let insets: Insets | undefined;

/** เปิดผังจอสัมผัส (ui/touch-ui.ts เรียกครั้งแรกก่อนสร้าง HUD และทุกครั้งที่ขอบปลอดภัยเปลี่ยน) */
export function setTouchHud(next: Insets | undefined): void {
  insets = next && { ...next };
}

/** ขอบปลอดภัยตอนนี้ · undefined = ไม่ใช่จอสัมผัส */
export function touchInsets(): Insets | undefined {
  return insets;
}

// (G15.51 แชมป์ ทีม C 28 ธ.ค. 2026 · เจ้าของสั่ง) ผัง HUD ของจอสัมผัส: คำนวณอย่างเดียว ไม่แตะหน้าเว็บ
// มุมซ้ายล่าง 180 × 180 (แป้นเดิน) และขวาล่าง 240 × 200 (ปุ่มตีและสกิล) เป็นของทีม D: ไม่มีกลุ่มใดลงไป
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
export const STICK_ZONE = { w: 180, h: 180 } as const;
/** ปุ่มตีและสกิลของ G2.21 (logic/touch-layout.ts): จอนอนมีแถวยาวล่างสุด จอตั้งสูงกว่าและมีปุ่มคุยบนสุด */
export const ACTION_WIDE = { w: 272, h: 212, rowW: 435, rowH: 66 } as const;
export const ACTION_TALL = { w: 270, h: 280, talkW: 76, talkH: 334 } as const;
/** ปุ่มเต็มจอของ G2.21: จอนอนข้างแป้นเดิน จอตั้งเหนือแป้นเดิน */
const FULL = { wideRight: 224, tallH: 226 } as const;

/** กรอบที่ปุ่มของ G2.21 ใช้ทั้งหมด · HUD ต้องไม่ลงไปทับ */
export function touchZones(width: number, height: number, inset: Insets = NO_INSETS): Box[] {
  const right = width - inset.r;
  const bottom = height - inset.b;
  const corner = (w: number, h: number): Box => ({ x: right - w, y: bottom - h, w, h });
  const stick: Box = { x: inset.l, y: bottom - STICK_ZONE.h, ...STICK_ZONE };
  return width >= height
    ? [stick, corner(ACTION_WIDE.w, ACTION_WIDE.h), corner(ACTION_WIDE.rowW, ACTION_WIDE.rowH), { x: inset.l + STICK_ZONE.w, y: bottom - 60, w: FULL.wideRight - STICK_ZONE.w, h: 60 }]
    : [stick, corner(ACTION_TALL.w, ACTION_TALL.h), corner(ACTION_TALL.talkW, ACTION_TALL.talkH), { x: inset.l, y: bottom - FULL.tallH, w: 60, h: FULL.tallH - STICK_ZONE.h }];
}

/** กรอบตัวละครแบบย่อ (พิกัดภาพ V34: ซ้ายบน 28,27) */
export const COMPACT_STATUS = { x: 28, y: 27, w: 346, h: 112 } as const;
const STATUS_SCALE = 0.62;
const MINI = { w: 294, h: 232, scale: 0.44 } as const;
/** ปุ่มแถวบน: กระเป๋า เมนู (AUTO อยู่กับปุ่มสกิลของ G2.21) */
export const TOUCH_BUTTON = { size: 48, gap: 6, count: 2 } as const;
const EDGE = 8;

export interface TouchHud {
  /** ตัวคูณตามขนาดจอและขนาด HUD ที่ผู้เล่นตั้ง */
  u: number;
  statusScale: number;
  miniScale: number;
  status: Box;
  minimap: Box;
  buttons: Box;
  /** กล่องเควส: ความสูง = ที่ว่างมากสุด (เกินแล้วเลื่อนในกล่อง) */
  quests: Box;
  party: Box;
  /** แถวบนกลางที่ว่างให้กรอบมอน */
  monster: Box;
  buffs: { x: number; y: number };
  chat: Box;
  noticeTop: number;
}

const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

export function touchUnit(width: number, height: number, percent = 85): number {
  const screen = clamp(Math.min(width, height) / 390, 0.92, 1.35);
  return screen * clamp(percent / 85, 0.92, 1.2);
}

export function touchHud(width: number, height: number, percent = 85, inset: Insets = NO_INSETS): TouchHud {
  const left = inset.l + EDGE;
  const top = inset.t + EDGE;
  const right = width - inset.r - EDGE;
  const bottom = height - inset.b - EDGE;
  // แถวบนต้องพอ: กรอบตัวละคร + มินิแมป เสมอ
  const base = COMPACT_STATUS.w * STATUS_SCALE + MINI.w * MINI.scale;
  const u = Math.min(touchUnit(width, height, percent), (right - left - EDGE) / base);
  const statusScale = STATUS_SCALE * u;
  const miniScale = MINI.scale * u;
  const status: Box = { x: left, y: top, w: COMPACT_STATUS.w * statusScale, h: COMPACT_STATUS.h * statusScale };
  const minimap: Box = { x: right - MINI.w * miniScale, y: top, w: MINI.w * miniScale, h: MINI.h * miniScale };

  const size = Math.max(46, TOUCH_BUTTON.size * u);
  const rowW = TOUCH_BUTTON.count * size + (TOUCH_BUTTON.count - 1) * TOUCH_BUTTON.gap;
  // จอกว้างพอ: ปุ่มอยู่ซ้ายมือของมินิแมปแถวเดียวกัน · จอตั้ง: อยู่ใต้มินิแมป
  const wide = minimap.x - EDGE - rowW - (status.x + status.w) >= EDGE;
  const buttons: Box = wide
    ? { x: minimap.x - EDGE - rowW, y: top, w: rowW, h: size }
    : { x: right - rowW, y: minimap.y + minimap.h + EDGE, w: rowW, h: size };

  // แชตบรรทัดย่อ · จอนอน: ล่างสุดระหว่างแป้นเดินกับแถวปุ่มยา แคบไป = เหนือแถวนั้น · จอตั้ง: เหนือปุ่มทั้งหมด
  const chatH = Math.max(44, Math.round(48 * u));
  const between = width >= height;
  const lowL = inset.l + FULL.wideRight + EDGE;
  const lowW = width - inset.r - ACTION_WIDE.rowW - EDGE - lowL;
  const midL = inset.l + STICK_ZONE.w + EDGE;
  const midW = width - inset.r - ACTION_WIDE.w - EDGE - midL;
  const chat: Box = !between
    ? { x: left, y: height - inset.b - ACTION_TALL.h - EDGE - chatH, w: Math.min(right - left - ACTION_TALL.talkW, 460), h: chatH }
    : lowW >= 170
      ? { x: lowL, y: bottom - chatH, w: Math.min(lowW, 460), h: chatH }
      : { x: midL, y: height - inset.b - ACTION_WIDE.rowH - 4 - chatH, w: Math.min(midW, 460), h: chatH };

  const actionH = between ? ACTION_WIDE.h : ACTION_TALL.talkH;
  // กล่องเควสใต้กรอบตัวละคร (มีปุ่มพับนำหน้า)
  const stickTop = height - inset.b - STICK_ZONE.h;
  const questY = status.y + status.h + EDGE;
  const questFloor = between && height < 700 ? stickTop - 4 : questY + (between ? 190 : 108) * u;
  const quests: Box = { x: left, y: questY, w: Math.min(264 * u, Math.min(minimap.x, wide ? minimap.x : buttons.x) - left - EDGE), h: Math.max(0, questFloor - questY) };

  // กรอบมอน: ช่องว่างแถวบนถ้ากว้างพอ · ไม่พอ = ใต้กลุ่มบน
  const gapL = status.x + status.w + EDGE;
  const gapR = buttons.x - EDGE;
  const topGap = wide && gapR - gapL >= 230;
  // กรอบมอนอยู่แถวบน: กล่องเควสกว้างเท่ากรอบตัวละคร ไม่ยื่นไปใต้กรอบมอน
  if (wide) quests.w = Math.min(quests.w, status.w);
  // ช่องระหว่างกล่องเควสกับมินิแมปแคบไป (แท็บเล็ตตั้ง ขนาด HUD ใหญ่) = ใต้ทั้งแถว
  const beside = wide && minimap.x - EDGE - (quests.x + quests.w + EDGE) >= 200;
  const under = Math.max(buttons.y + buttons.h, minimap.y + minimap.h, quests.y + quests.h) + EDGE;
  const monster: Box = topGap
    ? { x: gapL, y: top, w: gapR - gapL, h: 88 * u }
    : beside
      ? { x: quests.x + quests.w + EDGE, y: buttons.y + buttons.h + EDGE, w: Math.max(120, minimap.x - EDGE - (quests.x + quests.w + EDGE)), h: Math.min(88 * u, height - inset.b - actionH - 4 - (buttons.y + buttons.h + EDGE)) }
      : { x: left, y: under, w: right - left, h: 80 * u };

  // ปาร์ตี้: จอนอน = ใต้แถวปุ่ม · จอตั้ง = ซ้าย ใต้กรอบมอน
  const actionTop = height - inset.b - actionH;
  let party: Box;
  if (topGap) {
    const y = Math.max(buttons.y + buttons.h, monster.y + monster.h) + EDGE;
    party = { x: buttons.x + buttons.w - 156 * u, y, w: 156 * u, h: Math.max(0, Math.min(actionTop - 4, y + 230 * u) - y) };
  } else if (beside) {
    const y = minimap.y + minimap.h + EDGE;
    // กรอบมอนอยู่ข้างซ้าย: แถบปาร์ตี้ไม่กว้างกว่ามินิแมป
    party = { x: minimap.x, y, w: minimap.w, h: Math.max(0, actionTop - 4 - y) };
  } else {
    const y = monster.y + monster.h + EDGE;
    party = { x: left, y, w: 156 * u, h: Math.max(0, Math.min(chat.y - 60, height - inset.b - FULL.tallH - 4, y + 230 * u) - y) };
  }

  return {
    u, statusScale, miniScale, status, minimap, buttons, quests, party, monster, chat,
    buffs: { x: chat.x, y: chat.y - 48 },
    noticeTop: Math.round(wide ? buttons.y + buttons.h + 6 : monster.y),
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

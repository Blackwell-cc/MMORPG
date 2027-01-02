// ผัง HUD V34 ของ Codex (previews/field-hud/hud32.mjs + compact.mjs ที่ codex/visual-team-v71) · เจ้าของไฟล์: ลูกทีม ค
// พิกัดทุกตัวเป็นพิกัดภาพ 1920 × 1080 ของแบบ แต่ละกลุ่มยึดมุมของตัวเองแล้วขยายรอบจุดยึด (anchor ใน hud32.mjs)
// ไฟล์นี้คำนวณอย่างเดียว ไม่แตะหน้าเว็บ จึงทดสอบได้ว่ากลุ่มไม่ทับกันทุกขนาดจอและทุกขนาด HUD
import { hudScale, type HudScale } from "./hud-math.ts";
import { touchHud, touchInsets, touchZones } from "../../logic/touch-hud.ts";

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Anchor {
  x: number;
  y: number;
}

/** ความกว้างกรอบมินิแมป A (ชั้น rail) เป็นพิกเซลตอน HUD 85% · ภาพ 1920 ใช้ 294 × 100/85 */
export const RAIL_WIDTH = 294;
export const SHORTCUT_LAST = 7;

/** กลุ่ม HUD ทั้งแปดตามแบบ V34 */
export const V34 = {
  /** ซ้ายบน: กรอบข้อมูลตัวละคร (shell 28,27,346,170) + แถบเงินรอบ 34 (29,205,158,37) · (G7.3) น้ำหนักกระเป๋าต่อท้ายแถบเงิน กรอบวาดจึงกว้าง 470 */
  status: { anchor: { x: 24, y: 24 }, frame: { x: 14, y: 14, w: 470, h: 236 }, shell: { x: 28, y: 27, w: 346, h: 170 }, wallet: { x: 29, y: 205, w: 158, h: 37 } },
  /**
   * ขวาบนค่อนกลาง: ปุ่มลัด 8 ปุ่ม ห่างกันพอดีในพื้นที่เดิม กรอบ 52 × 51 ป้ายชื่อที่ y 94
   * V34 วางขวาสุดห่างมินิแมป 39 หน่วย (1543 กับ 1582) · มินิแมปในเกมคือแบบ A กว้าง 346 หน่วย จึงเลื่อนแถวตามให้ห่าง 39 เท่าเดิม
   */
  shortcuts: { anchor: { x: 1896, y: 24 }, frame: { x: 998, y: 20, w: 520, h: 90 }, pitch: 65, box: { w: 52, h: 51, top: 26 }, labelY: 94, gap: 39 },
  /** ซ้ายล่าง: กล่องแชท 24,857,385,198 แท็บที่ y 880 บรรทัดละ 25 ช่องพิมพ์ 35,1011,363,33 */
  chat: { anchor: { x: 24, y: 1056 }, box: { x: 24, y: 857, w: 385, h: 198 } },
  /**
   * กลางล่าง: บัฟ (y 894) ช่องลัด และ AUTO (กว้าง 153 + ปุ่มฟันเฟือง r18)
   * (G2.27 เจ้าของสั่ง 30 ธ.ค. 2026) เดิม 8 ช่องกว้าง 660 จาก x 548 · ตอนนี้ปุ่มเลือกหน้า 1 / 2 ซ้ายสุด + 10 ช่อง กว้าง 860 จาก x 448
   */
  hotbar: {
    anchor: { x: 960, y: 1056 },
    frame: { x: 440, y: 935, w: 1050, h: 130 },
    shell: { x: 448, y: 953, w: 860, h: 102 },
    slot: { x: 504, y: 970, w: 68, h: 69, pitch: 80 },
    page: { x: 462, y: 970, w: 30, h: 32, pitch: 37 },
    auto: { x: 1319, y: 953, w: 153, h: 102 },
    autoGear: { x: 1465, y: 959, r: 18 },
    buffs: { x: 701, y: 894, size: 46, pitch: 54 },
    /** ขอบซ้ายสุดและขวาสุดของกลุ่ม (รวมปุ่มฟันเฟือง) ใช้ตรวจชนกับแชทและเมนู */
    left: 448,
    right: 1483,
    /**
     * ที่ที่แถวล่างกันให้ช่องลัดตอนคิดสเกลแชทกับเมนู (หน่วยแบบจากกลางจอ และกว้างรวมตอนแยกแถว)
     * ช่องลัดวาดที่ 0.7 ของสเกลนั้น 10 ช่องจึงยังอยู่ในที่เดิมของ 8 ช่อง แชทและเมนูไม่เล็กลง
     */
    reserve: { left: 412, right: 423, w: 850 },
  },
  /** ขวาล่าง: เมนู 4 ช่องบนและ 5 ช่องล่าง (G11.38) · ช่องบน 81 × 79 ห่าง 90 / 89 (compact.mjs menu) */
  menu: { anchor: { x: 1896, y: 1056 }, frame: { x: 1540, y: 884, w: 360, h: 180 }, cell: { w: 81, h: 79 }, pitchX: 90, pitchY: 89, cols: 4, rows: 2, lowerCols: 5 },
} as const;

/** มุมซ้ายบนของช่องเมนูที่ i (เรียงซ้ายไปขวา บนลงล่าง) */
export function menuCell(i: number): Box {
  const m = V34.menu;
  const x0 = m.anchor.x - m.cols * m.cell.w - (m.cols - 1) * 9;
  const y0 = m.anchor.y - m.rows * m.cell.h - 10;
  if (i < m.cols) return { x: x0 + i * m.pitchX, y: y0, w: m.cell.w, h: m.cell.h };
  // Keep the group width fixed: Party, Friends, Guild, Storage, Settings.
  // Existing menu IDs retain their indices; Friends is appended as index 8.
  const gap = m.pitchX - m.cell.w;
  const width = (m.anchor.x - x0 - (m.lowerCols - 1) * gap) / m.lowerCols;
  const column = i === 8 ? 1 : i === 4 ? 0 : i - 3;
  return { x: x0 + column * (width + gap), y: y0 + m.pitchY, w: width, h: m.cell.h };
}

/** ซ้ายสุดของมินิแมป A ในพิกัดภาพ 1920 (rail ขยายตาม css แผงอื่นตาม canvas อัตราส่วนคงที่ 100/85) */
export const RAIL_LEFT = V34.shortcuts.anchor.x - (RAIL_WIDTH * 100) / 85;

/** จุดกลางปุ่มลัดบนที่ i (0 = รางวัล … 7 = Discord) */
export function shortcutCenter(i: number): number {
  const s = V34.shortcuts;
  const right = RAIL_LEFT - s.gap - s.box.w / 2;
  return right - (SHORTCUT_LAST - i) * s.pitch;
}

export function slotBox(i: number): Box {
  const s = V34.hotbar.slot;
  return { x: s.x + i * s.pitch, y: s.y, w: s.w, h: s.h };
}

/** (G2.27) ปุ่มสี่เหลี่ยมเลือกหน้า: หน้า 1 บน หน้า 2 ล่าง ซ้ายสุดในกรอบแถบ */
export function pageBox(page: number): Box {
  const p = V34.hotbar.page;
  return { x: p.x, y: p.y + page * p.pitch, w: p.w, h: p.h };
}

/** ระยะห่างขั้นต่ำระหว่างกลุ่มล่าง (พิกเซลจอ) */
export const BOTTOM_GAP = 12;

export interface HudLayout extends HudScale {
  /**
   * สเกลของแถวล่าง (แชท ช่องลัด เมนู) ปกติเท่า canvas
   * จอแคบที่แถวล่างไม่พอ (เช่น 1366 × 768 ที่ HUD 85%) ย่อแถวล่างลงจนไม่ทับกัน แถวบนยังใช้ขนาดที่เลือก
   */
  bottom: number;
  /** G15.23 แถบต่อสู้มีสเกลของตัวเอง ไม่ย่อแชตหรือเมนูตาม */
  combat: number;
  /** จอแคบแยกปุ่มบนและแถบลัดล่างออกเป็นแถวของตนเอง */
  stacked: boolean;
  topY: number;
  shortcutsX: number;
  dockY: number;
}

/**
 * สเกลสูงสุดที่แถวล่างยังไม่ทับกัน: ช่องลัดอยู่กลางจอ แชทชิดซ้าย เมนูชิดขวา
 * ซ้าย: margin + (409 − 24)s + gap ≤ W/2 − (960 − 548)s · ขวา: W/2 + (1383 − 960)s + gap ≤ W − margin − (1896 − 1545)s
 */
export function bottomFit(width: number, margin: number): number {
  const half = width / 2 - margin - BOTTOM_GAP;
  const chat = V34.chat.box.x + V34.chat.box.w - V34.chat.anchor.x;
  const { left: hotLeft, right: hotRight } = V34.hotbar.reserve;
  const menu = V34.menu.anchor.x - menuCell(0).x;
  return Math.min(half / (chat + hotLeft), half / (hotRight + menu));
}

/**
 * (แชมป์ G11.4) แชต A ตามภาพ G11.13: 416 × 228 ที่ 1920 × 1080 HUD 85% = 489 × 266 หน่วยแบบ (÷ 0.85)
 * กว้างลดได้ถึงกรอบเดิม 385 (V34.chat.box.w ที่ bottomFit ใช้) เมื่อจอแคบ สเกลแถวล่างจึงเท่าเดิม ช่องลัดไม่เล็กลง
 */
export const CHAT_A = { w: 489, h: 266 } as const;

/** ความกว้างแชต (หน่วยแบบ) ที่ไม่ชนช่องลัด ณ สเกลแถวล่างนี้ */
export function chatWidth(width: number, L: Pick<HudLayout, "margin" | "bottom" | "stacked">): number {
  if (L.stacked) {
    const gap = 2 * L.margin + BOTTOM_GAP;
    const menu = V34.menu.anchor.x - menuCell(0).x;
    return Math.max(V34.chat.box.w, Math.min(CHAT_A.w, Math.floor((width - gap) / L.bottom - menu)));
  }
  const room = (width / 2 - L.margin - BOTTOM_GAP - V34.hotbar.reserve.left * L.bottom) / L.bottom;
  return Math.max(V34.chat.box.w, Math.min(CHAT_A.w, Math.floor(room)));
}

export function hudLayout(width: number, height: number, percent: number): HudLayout {
  // (G15.51) จอสัมผัสใช้ผังของตัวเอง (logic/touch-hud.ts)
  const inset = touchInsets();
  if (inset) {
    const T = touchHud(width, height, percent, inset);
    return { canvas: T.statusScale, css: 0.85 * T.u, margin: T.status.x, bottom: 0.9 * T.u, combat: 0.6 * T.u, stacked: false, topY: T.status.y, shortcutsX: width, dockY: height - inset.b - 4 };
  }
  const s = hudScale(width, height, percent);
  const stacked = width < 980 && height >= 540 && height > width * 0.78;
  const margin = Math.min(s.margin, Math.round(width * 0.025));
  const usable = width - 2 * margin;
  const statusRight = V34.status.shell.x + V34.status.shell.w - V34.status.anchor.x;
  const topRight = V34.shortcuts.anchor.x - (stacked ? RAIL_LEFT : shortcutCenter(0) - V34.shortcuts.box.w / 2);
  const topFit = (usable - BOTTOM_GAP) / (statusRight + topRight);
  // กันที่ให้หัวเควส แถวแชต และช่องเล่นตรงกลาง เมื่อหน้าต่างใกล้สี่เหลี่ยม
  const canvas = Math.max(0.01, Math.min(s.canvas, topFit, stacked ? height / 1180 : height / 690));
  const css = canvas === s.canvas ? s.css : canvas / 0.85;
  const bottom = Math.max(0.01, Math.min(canvas, stacked ? usable / V34.hotbar.reserve.w : bottomFit(width, margin)));
  const topY = stacked ? Math.round(margin + V34.shortcuts.frame.h * canvas + 6) : margin;
  const mid = (shortcutCenter(0) + shortcutCenter(SHORTCUT_LAST)) / 2;
  const shortcutsX = stacked ? Math.round(width / 2 + (V34.shortcuts.anchor.x - mid) * canvas) : width - margin;
  const combat = bottom * 0.7;
  const dockY = height - margin - (stacked ? Math.ceil((V34.hotbar.anchor.y - V34.hotbar.buffs.y) * combat + 10) : 0);
  return { canvas, css, margin, bottom, combat, stacked, topY, shortcutsX, dockY };
}

/** กล่องในพิกัดภาพ 1920 ของกลุ่มที่ยึด anchor → กล่องบนจอ (จุดยึดอยู่ที่ (ax, ay) บนจอ) */
export function toScreen(b: Box, anchor: Anchor, ax: number, ay: number, scale: number): Box {
  return { x: ax + (b.x - anchor.x) * scale, y: ay + (b.y - anchor.y) * scale, w: b.w * scale, h: b.h * scale };
}

/** กล่องบนจอของทั้งแปดกลุ่ม ใช้ทั้งในเทสต์และตอนจัดตำแหน่งข้อความช่วยเหลือ */
export function blockRects(width: number, height: number, percent: number): Record<"status" | "shortcuts" | "minimap" | "chat" | "hotbar" | "menu", Box> {
  const inset = touchInsets();
  if (inset) {
    const T = touchHud(width, height, percent, inset);
    // แถบลัดเดิมและปุ่มลัดบนซ่อน · hotbar = มุมปุ่มตีและสกิลของทีม D
    return {
      status: T.status, shortcuts: { x: T.monster.x, y: T.monster.y, w: 0, h: 0 }, minimap: T.minimap, chat: T.chat, menu: T.buttons,
      hotbar: touchZones(width, height, inset)[1]!,
    };
  }
  const L = hudLayout(width, height, percent);
  const m = L.margin;
  const sc = V34.shortcuts;
  const first = shortcutCenter(0) - sc.box.w / 2;
  const last = shortcutCenter(SHORTCUT_LAST) + sc.box.w / 2;
  const hb = V34.hotbar;
  const menuTop = menuCell(0);
  const menuLast = menuCell(7);
  return {
    status: toScreen({ x: 28, y: 27, w: 346, h: 242 - 27 }, V34.status.anchor, m, L.topY, L.canvas),
    shortcuts: toScreen({ x: first, y: sc.box.top, w: last - first, h: sc.labelY + 10 - sc.box.top }, sc.anchor, L.shortcutsX, m, L.canvas),
    /** มินิแมป A สูงราว 232 พิกเซลที่ HUD 85% (หัว 41 + ช่องแผนที่ 182 + ขอบ) */
    minimap: { x: width - m - RAIL_WIDTH * L.css, y: L.topY, w: RAIL_WIDTH * L.css, h: 232 * L.css },
    chat: toScreen({ x: V34.chat.anchor.x, y: V34.chat.anchor.y - CHAT_A.h, w: chatWidth(width, L), h: CHAT_A.h }, V34.chat.anchor, m, L.dockY, L.bottom),
    hotbar: toScreen({ x: hb.left, y: hb.autoGear.y - hb.autoGear.r, w: hb.right - hb.left, h: hb.shell.y + hb.shell.h - (hb.autoGear.y - hb.autoGear.r) }, hb.anchor, width / 2, height - m, L.combat),
    menu: toScreen({ x: menuTop.x, y: menuTop.y, w: menuLast.x + menuLast.w - menuTop.x, h: menuLast.y + menuLast.h - menuTop.y }, V34.menu.anchor, width - m, L.dockY, L.bottom),
  };
}

export function overlaps(a: Box, b: Box): boolean {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}

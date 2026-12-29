// (แชมป์ G10.50) ตำแหน่งธงจบบทสอน A เทียบกับป้ายในโลก · ไม่แตะภาพ ฟอนต์ หรือแบบธงของ Codex
//
// ภาพจริง coord/quest-trip/reward.jpg (1366×768): ข้อความรอง "ออกผจญภัยได้อย่างอิสระ" ทับป้ายมีนาเหนือหัว NPC
// และเกือบชน "LEVEL UP!" เหนือหัวเรา กติกา:
// 1. ธงอยู่บนกลางจอตามแบบ (บน 22·s) · ถ้าชนช่อง LEVEL UP ของเรา ยกธงขึ้นได้ถึงขอบจอ (ตราไม่ล้นจอ)
//    ยังไม่พอจึงย่อทั้งธงเท่ากันทุกส่วน แต่ไม่ต่ำกว่า FLAG_MIN_SCALE (ขั้นต่ำเดิมของ tutorialScale)
// 2. ป้ายในโลก (ป้าย NPC เครื่องหมายเควส ปุ่ม E) ที่ยังแตะกรอบธง + ช่องห่าง ไม่วาดจนธงหาย
//    ป้ายประตูก็เช่นกัน (G9.91 ป้ายปักอยู่กับที่ ไม่เลื่อนหลบ)
// หน่วยทั้งหมดเป็น CSS px บนจอ

export type FlagBox = { readonly x: number; readonly y: number; readonly w: number; readonly h: number };

/** ขนาดธง A ที่สเกล 1 ตาม CSS ใน ui/tutorial-flag.ts (.tut-flag กว้าง 760 สูง 251 ห่างขอบบน 22) */
export const FLAG_DESIGN = { width: 760, height: 251, top: 22 } as const;
/** ช่องห่างขั้นต่ำระหว่างกรอบธงกับป้ายหรือ LEVEL UP */
export const FLAG_GAP = 8;
export const FLAG_MIN_SCALE = 0.62;
export const FLAG_MAX_SCALE = 1.25;

/** (G15.51) มือถือแนวตั้งแคบกว่าธงที่ขั้นต่ำเดิม (471 px): ย่อต่อจนพอดีความกว้างจอ */
export function flagMinScale(w: number): number {
  return Math.min(FLAG_MIN_SCALE, (w - 8) / FLAG_DESIGN.width);
}

/** ขนาดตามจอ: ออกแบบที่ 1600×900 เหมือน G10.8 จอเล็กลดลงแต่ไม่ต่ำกว่า 0.62 */
export function tutorialScale(w: number, h: number): number {
  return Math.max(flagMinScale(w), Math.min(FLAG_MAX_SCALE, Math.min(w / 1600, h / 900)));
}

export interface FlagPlacement {
  scale: number;
  /** ขอบบนของธง (CSS px จากบนจอ) */
  top: number;
  box: FlagBox;
  /** design = ตามแบบ · lifted = ยกขึ้น · shrunk = ยกถึงขอบจอแล้วย่อ · floor = ย่อถึงขั้นต่ำแล้วยังชน */
  how: "design" | "lifted" | "shrunk" | "floor";
}

function flagBox(w: number, scale: number, top: number): FlagBox {
  const width = FLAG_DESIGN.width * scale;
  return { x: w / 2 - width / 2, y: top, w: width, h: FLAG_DESIGN.height * scale };
}

function sideBySide(a: FlagBox, b: FlagBox): boolean {
  return a.x + a.w <= b.x || b.x + b.w <= a.x;
}

/**
 * วางธงบนกลางจอ w×h ให้ขอบล่าง + FLAG_GAP อยู่เหนือทุกกล่องใน keep (ช่อง LEVEL UP ของเรา)
 * กล่องที่อยู่ข้างธง (ไม่ซ้อนแนวนอน) ไม่นับ · floor = ย่อถึงขั้นต่ำที่ขอบจอแล้ว ทับน้อยที่สุดที่ทำได้
 */
export function placeTutorialFlag(w: number, h: number, keep: readonly FlagBox[] = []): FlagPlacement {
  const scale = tutorialScale(w, h);
  const top = FLAG_DESIGN.top * scale;
  const design = flagBox(w, scale, top);
  let limit = Infinity;
  for (const k of keep) {
    if (!(k.w > 0 && k.h > 0) || sideBySide(k, design)) continue;
    limit = Math.min(limit, k.y - FLAG_GAP);
  }
  if (design.y + design.h <= limit) return { scale, top, box: design, how: "design" };
  const lifted = limit - design.h;
  if (lifted >= 0) return { scale, top: lifted, box: flagBox(w, scale, lifted), how: "lifted" };
  const fit = limit / FLAG_DESIGN.height;
  const min = flagMinScale(w);
  if (fit >= min) return { scale: fit, top: 0, box: flagBox(w, fit, 0), how: "shrunk" };
  return { scale: min, top: 0, box: flagBox(w, min, 0), how: "floor" };
}

/** ป้ายในโลกที่แตะกรอบธง + ช่องห่าง ต้องหลบ (ไม่วาด) ระหว่างธงแสดง */
export function underFlag(label: FlagBox, flag: FlagBox, gap = FLAG_GAP): boolean {
  return label.x < flag.x + flag.w + gap && label.x + label.w > flag.x - gap &&
    label.y < flag.y + flag.h + gap && label.y + label.h > flag.y - gap;
}

/**
 * กล่อง "LEVEL UP!" ของ Codex (painters.js paintAscension: ป้ายที่ y −120 หน่วยเดโมเหนือเท้า ตัวอักษร 25
 * ขอบ 0.19 เด้งได้ถึง ×1.09 และเลื่อนลง 10 ตอนเริ่ม ดาวข้างที่ ±78) เผื่อขอบไว้เล็กน้อย
 * feet = เท้าบนจอ · pxPerDemo = ซูมกล้อง × UNIT
 */
export const LEVEL_UP_LABEL = { left: -86, top: -146, width: 172, height: 40 } as const;

export function levelUpLabelBox(feet: { x: number; y: number }, pxPerDemo: number): FlagBox {
  const L = LEVEL_UP_LABEL;
  return { x: feet.x + L.left * pxPerDemo, y: feet.y + L.top * pxPerDemo, w: L.width * pxPerDemo, h: L.height * pxPerDemo };
}

/** กล่องป้ายเมือง (art/town/town-tags.ts drawTownTag: สูง 36 กลางที่ y · ปุ่ม E ห่าง 8 กว้าง 30 · เครื่องหมายเควสบนสุดที่ y − 58) */
export function townTagBox(center: { x: number; y: number }, width: number, withKey: boolean, withMark: boolean): FlagBox {
  const top = center.y - (withMark ? 58 : 18);
  return { x: center.x - width / 2, y: top, w: width + (withKey ? 38 : 0), h: center.y + 18 - top };
}

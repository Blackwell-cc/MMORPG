// (G11.41 แชมป์ 26 ธ.ค. 2026) วาดข้อความแชตเหนือหัวผู้เล่น: กล่องครีมขอบน้ำตาลทองสีเดียวกับหน้าต่างเกม มีหางชี้ลงหาคนพูด
// อยู่เหนือป้ายชื่อและหลอดเลือดเสมอ หลบป้ายชื่อคนอื่น ป้าย NPC เครื่องหมายเควส และกล่องข้อความด้วยกัน (logic/chat-bubble.ts placeBubble)
// ตัดบรรทัดครั้งเดียวต่อข้อความ · ไม่ใช้เงาของ canvas (ช้า) · ขนาดคงที่บนจอเหมือนป้ายชื่อ
import { placeBubble, speechAlpha, wrapBubble, type BubbleSide, type Speech, type SpeechBoard } from "../../logic/chat-bubble.ts";
import type { PlateBounds } from "../../logic/nameplates.ts";

const FONT = `600 16px Prompt, Tahoma, sans-serif`;
const LINE_H = 23;
const PAD_X = 13;
const PAD_Y = 8;
const MAX_TEXT_W = 236;
const TAIL = 9;
const GAP = 3;

export interface SpeechAnchor {
  id: string;
  /** ป้ายชื่อของคนนี้ที่วาดจริง (หลังยกหนีกันแล้ว) */
  plate: PlateBounds;
  depth: number;
  self: boolean;
}

export interface SpeechBox extends PlateBounds {
  id: string;
  side: BubbleSide;
  lines: readonly string[];
}

/** กรอบรอบ ๆ ตอนวาด */
export interface SpeechRoom {
  /** ห้ามทับ: ป้ายชื่อทุกคน ป้าย NPC เครื่องหมายเควส */
  fixed: readonly PlateBounds[];
  /** ไม่ควรทับ: แผง HUD และนอกขอบจอ */
  avoid: readonly PlateBounds[];
  /** ขนาด 1 พิกเซลจอในหน่วยของ ctx ตอนนี้ */
  unit: number;
  outside(box: PlateBounds): boolean;
}

/** วาดกล่องของทุกคนที่กำลังพูด · คืนกรอบที่วาด (ไว้ตรวจ) */
export function paintSpeech(ctx: CanvasRenderingContext2D, board: SpeechBoard, anchors: readonly SpeechAnchor[], room: SpeechRoom, now: number, dt: number): SpeechBox[] {
  const { unit } = room;
  const placed = [...room.fixed];
  const drawn: { s: Speech; h: number; box: SpeechBox }[] = [];
  ctx.save();
  ctx.font = FONT;
  // ตัวเราได้ที่ก่อน แล้วคนที่อยู่หน้ากว่า · วาดกลับลำดับ (ตัวเราอยู่บนสุด)
  const order = anchors.filter((a) => board.get(a.id)).sort((p, q) => Number(q.self) - Number(p.self) || q.depth - p.depth);
  for (const a of order) {
    const s = board.get(a.id)!;
    if (!s.lines) {
      s.lines = wrapBubble(s.text, (t) => ctx.measureText(t).width, MAX_TEXT_W);
      s.width = Math.max(26, ...s.lines.map((l) => ctx.measureText(l).width)) + PAD_X * 2;
    }
    const h = s.lines.length * LINE_H + PAD_Y * 2;
    const spot = placeBubble({ plate: a.plate, width: s.width! * unit, height: h * unit, tail: TAIL * unit, before: s.side }, placed, room.avoid, GAP * unit);
    placed.push(spot.box);
    const x = (a.plate.left + a.plate.right) / 2;
    const dx = spot.box.left - x;
    const dy = spot.box.top - a.plate.bottom;
    const ease = s.dx === undefined ? 1 : 1 - Math.exp(-dt * 14);
    s.dx = Math.abs(dx - (s.dx ?? 0)) < unit ? dx : (s.dx ?? 0) + (dx - (s.dx ?? 0)) * ease;
    s.dy = Math.abs(dy - (s.dy ?? 0)) < unit ? dy : (s.dy ?? 0) + (dy - (s.dy ?? 0)) * ease;
    s.side = spot.side;
    const left = x + s.dx;
    const top = a.plate.bottom + s.dy;
    const box: SpeechBox = { id: a.id, side: spot.side, lines: s.lines, left, right: left + spot.box.right - spot.box.left, top, bottom: top + spot.box.bottom - spot.box.top };
    if (!room.outside(box)) drawn.push({ s, h, box });
  }
  for (const { s, h, box } of drawn.reverse()) {
    ctx.save();
    ctx.globalAlpha = speechAlpha(s, now);
    ctx.translate(box.left + ((box.side === "right" ? TAIL : 0) + s.width! / 2) * unit, box.top);
    ctx.scale(unit, unit);
    paintBox(ctx, s.lines!, s.width!, h, box.side);
    ctx.restore();
  }
  ctx.restore();
  return drawn.map((d) => d.box);
}

/** กล่องหนึ่งใบ: (0, 0) = กลางขอบบน · หน่วยพิกเซลจอ */
function paintBox(ctx: CanvasRenderingContext2D, lines: readonly string[], w: number, h: number, side: BubbleSide): void {
  const shape = (dy: number): void => {
    const r = 10;
    const l = -w / 2;
    ctx.beginPath();
    ctx.moveTo(l + r, dy);
    ctx.arcTo(l + w, dy, l + w, dy + h, r);
    // หาง: กล่องอยู่เหนือชื่อ = ชี้ลง · อยู่ข้างชื่อ = ชี้เข้าหาชื่อ
    const low = dy + h - 17;
    if (side === "left") {
      ctx.lineTo(l + w, low - 7);
      ctx.lineTo(l + w + TAIL - 1, low);
      ctx.lineTo(l + w, low + 6);
    }
    ctx.arcTo(l + w, dy + h, l, dy + h, r);
    if (side === "above") {
      ctx.lineTo(8, dy + h);
      ctx.lineTo(0, dy + h + TAIL - 1);
      ctx.lineTo(-8, dy + h);
    }
    ctx.arcTo(l, dy + h, l, dy, r);
    if (side === "right") {
      ctx.lineTo(l, low + 6);
      ctx.lineTo(l - TAIL + 1, low);
      ctx.lineTo(l, low - 7);
    }
    ctx.arcTo(l, dy, l + w, dy, r);
    ctx.closePath();
  };
  ctx.lineJoin = "round";
  shape(2);
  ctx.fillStyle = "rgba(40,24,12,.35)";
  ctx.fill();
  shape(0);
  ctx.fillStyle = "#fff6df";
  ctx.fill();
  ctx.lineWidth = 3.4;
  ctx.strokeStyle = "#75461e";
  ctx.stroke();
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = "#e6b85e";
  ctx.stroke();
  ctx.font = FONT;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#352e21";
  lines.forEach((t, i) => ctx.fillText(t, 0, PAD_Y + LINE_H * (i + 0.5) + 1));
}

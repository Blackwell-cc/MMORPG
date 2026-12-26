// (G11.41 แชมป์ 26 ธ.ค. 2026) ข้อความแชตเด้งบนหัวผู้เล่น: ตัดบรรทัด เวลาแสดง และรายการที่ยังแสดงอยู่ · ไม่แตะ DOM
// ใช้กับแชตโลกเท่านั้น (ผู้เรียก: scenes/chat-control.ts) · วาดที่ art/world/chat-bubble.ts · ข้อความเป็นตัวอักษรล้วน ไม่อ่านเป็น HTML

import { stackPlates, type PlateBounds } from "./nameplates.ts";

export const BUBBLE_LINES = 3;
/** เวลาแสดงข้อความสั้น (ms) · ยาวกว่า BUBBLE_SHORT ตัวอักษร เพิ่มตัวละ BUBBLE_PER_CHAR ไม่เกิน BUBBLE_MAX_MS */
export const BUBBLE_MS = 5000;
export const BUBBLE_SHORT = 30;
export const BUBBLE_PER_CHAR = 60;
export const BUBBLE_MAX_MS = 9000;
const FADE_IN = 120;
const FADE_OUT = 350;

type Segments = Iterable<{ segment: string }>;
const split = (granularity: "word" | "grapheme"): ((t: string) => string[]) => {
  const Seg = (Intl as { Segmenter?: new (l: string, o: { granularity: string }) => { segment(t: string): Segments } }).Segmenter;
  const seg = Seg ? new Seg("th", { granularity }) : undefined;
  return (t) => (seg ? Array.from(seg.segment(t), (s) => s.segment) : Array.from(t));
};
const words = split("word");
const letters = split("grapheme");

/** ตัดข้อความเป็นบรรทัดกว้างไม่เกิน maxWidth (คำไทยไม่ขาดกลางคำ คำยาวเกินบรรทัดตัดตามตัวอักษร) · เกิน maxLines = จบด้วย "…" */
export function wrapBubble(text: string, width: (t: string) => number, maxWidth: number, maxLines = BUBBLE_LINES): string[] {
  const lines: string[] = [];
  let line = "";
  const push = (part: string): void => {
    if (width((line + part).trimEnd()) <= maxWidth) {
      line += part;
      return;
    }
    if (line.trim()) lines.push(line.trim());
    line = part.trimStart();
  };
  for (const word of words(text.replace(/\s+/g, " ").trim())) {
    if (width(word.trim()) > maxWidth) for (const c of letters(word)) push(c);
    else push(word);
  }
  if (line.trim()) lines.push(line.trim());
  if (lines.length <= maxLines) return lines;
  const cut = lines.slice(0, maxLines);
  const last = letters(cut[maxLines - 1]!);
  while (last.length > 0 && width(`${last.join("").trimEnd()}…`) > maxWidth) last.pop();
  cut[maxLines - 1] = `${last.join("").trimEnd()}…`;
  return cut;
}

export function bubbleMs(text: string): number {
  return Math.min(BUBBLE_MAX_MS, BUBBLE_MS + Math.max(0, letters(text).length - BUBBLE_SHORT) * BUBBLE_PER_CHAR);
}

export interface Speech {
  text: string;
  startAt: number;
  endAt: number;
  /** ตัดบรรทัดแล้ว (ตัววาดเก็บไว้ ไม่วัดซ้ำทุกเฟรม) */
  lines?: string[];
  width?: number;
  /** ข้างที่กล่องอยู่ และระยะจากกลางล่างของป้ายชื่อที่วาดอยู่ (เลื่อนนุ่ม ๆ ไปหาที่ใหม่) */
  side?: BubbleSide;
  dx?: number;
  dy?: number;
}

/** ข้อความที่แสดงอยู่ คนละหนึ่งข้อความ (ข้อความใหม่แทนข้อความเก่า) */
export class SpeechBoard {
  private readonly byActor = new Map<string, Speech>();

  get size(): number {
    return this.byActor.size;
  }

  /** text ว่างหรือ undefined = เอาออก (เช่น เพิ่งบล็อกคนนี้) */
  say(actorId: string, text: string | undefined, now: number): void {
    const t = text?.trim();
    if (!t) this.byActor.delete(actorId);
    else this.byActor.set(actorId, { text: t, startAt: now, endAt: now + bubbleMs(t) });
  }

  get(actorId: string): Speech | undefined {
    return this.byActor.get(actorId);
  }

  /** ลบข้อความที่หมดเวลา และของคนที่ไม่อยู่ในฉากแล้ว */
  prune(now: number, present: (actorId: string) => boolean): void {
    for (const [id, s] of this.byActor) if (now >= s.endAt || !present(id)) this.byActor.delete(id);
  }

  clear(): void {
    this.byActor.clear();
  }
}

export function speechAlpha(s: Speech, now: number): number {
  return Math.max(0, Math.min(1, (now - s.startAt) / FADE_IN + 0.25, (s.endAt - now) / FADE_OUT));
}

// ---------- ที่วางกล่อง ----------

export type BubbleSide = "above" | "left" | "right";
export interface BubbleSpot {
  side: BubbleSide;
  /** กรอบกล่อง (รวมหาง) */
  box: PlateBounds;
}
export interface BubbleWant {
  /** ป้ายชื่อของคนพูดที่วาดจริง */
  plate: PlateBounds;
  width: number;
  height: number;
  tail: number;
  /** ข้างที่ใช้อยู่ (อยู่ต่อถ้ายังดีพอ กล่องไม่สลับข้างไปมา) */
  before?: BubbleSide | undefined;
}

/**
 * วางกล่องเหนือชื่อคนพูด · ถ้าตรงนั้นมีชื่อคนอื่น ป้าย หรือกล่องอื่นอยู่ ให้ไปอยู่ข้างชื่อแทนการลอยไปเหนือชื่อคนอื่น (อ่านแล้วรู้ว่าใครพูด)
 * placed = กรอบที่ห้ามทับ · avoid = กรอบที่ไม่ควรทับ (แผง HUD และนอกขอบจอ)
 */
export function placeBubble(w: BubbleWant, placed: readonly PlateBounds[], avoid: readonly PlateBounds[], gap: number): BubbleSpot {
  const mid = (w.plate.left + w.plate.right) / 2;
  let best: BubbleSpot | undefined;
  let bestCost = Infinity;
  for (const side of ["above", "right", "left"] as const) {
    const above = side === "above";
    const width = w.width + (above ? 0 : w.tail);
    const height = w.height + (above ? w.tail : 0);
    const x = above ? mid : side === "right" ? w.plate.right + gap + width / 2 : w.plate.left - gap - width / 2;
    const top = (above ? w.plate.top - gap : w.plate.bottom) - height;
    const lift = stackPlates([{ id: "", x, top, width, height, depth: 0 }], gap, placed).get("") ?? 0;
    const box = { left: x - width / 2, right: x + width / 2, top: top - lift, bottom: top - lift + height };
    // ส่วนของกล่องที่ HUD หรือขอบจอบัง (0..1)
    const hidden = Math.max(0, ...avoid.map((a) => Math.max(0, Math.min(box.right, a.right) - Math.max(box.left, a.left)) * Math.max(0, Math.min(box.bottom, a.bottom) - Math.max(box.top, a.top)))) / (width * height);
    const cost = lift / (w.plate.bottom - w.plate.top) + (above ? 0 : 0.4) + hidden * 4 - (side === w.before ? 0.3 : 0);
    if (cost < bestCost) {
      bestCost = cost;
      best = { side, box };
    }
  }
  return best!;
}

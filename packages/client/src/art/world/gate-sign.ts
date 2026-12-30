import type { MapLayout } from "@upclass/shared/data/maps.ts";

// (G9.91 แชมป์) ป้ายประตูวาร์ป: ปักอยู่กับพื้นโลกเหนือวง กฎเดียวทุกประตูทุกแมพ
// ตำแหน่งขึ้นกับข้อมูลประตูเท่านั้น ไม่ขึ้นกับกล้อง ตัวเรา หรือกรอบ HUD จึงไม่ขยับตอนเดิน (แทนการหลบกรอบของ G9.25)
// ป้ายบังตัวเราไม่ได้: ตัวเราเข้าใกล้ป้ายเมื่อไร ป้ายจางลง

type Ctx = CanvasRenderingContext2D;
type Point = { readonly x: number; readonly y: number };
export type SignBox = { readonly x: number; readonly y: number; readonly w: number; readonly h: number };

/** ขนาดป้ายบนจอเทียบกับแบบเดิม (เล็กลง 25%) */
export const SIGN_SCALE = 0.75;
/** ระยะจากกลางวงถึงขอบป้ายด้านใกล้วง (พิกเซลโลก) */
export const SIGN_GAP = 80;
/**
 * วงที่ชิดขอบบนของแมพกว่านี้ไม่มีที่เหนือวง (ป้ายจะอยู่ใต้แถบปุ่มบนจอ): ปักใต้วงด้วยระยะเท่ากัน
 * (G15.65) 240 → 310: แถวไอคอนมี 7 ปุ่ม · 2560×1440 HUD 110% แถวลงมาถึง 150 px = 186 หน่วยโลก + ป้ายสูง 41 + ระยะ 80 = 307
 */
export const SIGN_TOP_ROOM = 310;
/** ความทึบตอนทับตัวเรา และระยะที่ค่อย ๆ กลับมาทึบ (พิกเซลโลก) */
export const SIGN_FADED = 0.4;
export const SIGN_FADE_ROOM = 40;
/** ตัวเรารวมป้ายชื่อ รอบจุดเท้า (พิกเซลโลก) */
const HERO = { half: 48, up: 190, down: 10 };

/** หน้าป้ายหนึ่งแบบ หน่วยเป็นพิกเซลของแบบเดิม จุด (0,0) อยู่กลางกรอบ */
export type SignFace = {
  /** ทุกอย่างที่ทำให้ภาพต่างกัน (ภาพที่วาดแล้วเก็บตามคีย์นี้) */
  readonly key: string;
  readonly half: number;
  readonly tall: number;
  /** ขอบล่างรวมแถบเล็กใต้กรอบ (ไม่มี = เท่ากรอบ) */
  readonly bottom?: number;
  readonly draw: (ctx: Ctx) => void;
};

export type SignHooks = {
  /** true = ไม่วาด (เช่นอยู่ใต้ธงจบบทสอน) · กล่องเป็น CSS px บนจอ */
  readonly hide?: (box: SignBox) => boolean;
  readonly onPlaced?: (id: string, box: SignBox, alpha: number) => void;
};

/** จุดกลางป้ายและกล่องป้ายในโลก */
export function signPlace(gate: Point, face: Pick<SignFace, "half" | "tall" | "bottom">, zoom: number): Point & { box: SignBox } {
  const s = SIGN_SCALE / zoom;
  const away = SIGN_GAP + face.tall * s;
  const y = gate.y < SIGN_TOP_ROOM ? gate.y + away : gate.y - away;
  return { x: gate.x, y, box: { x: gate.x - face.half * s, y: y - face.tall * s, w: face.half * 2 * s, h: (face.tall + (face.bottom ?? face.tall)) * s } };
}

/** 1 = ห่างจากตัวเรา · ลดลงจนถึง SIGN_FADED เมื่อกล่องทับกัน */
export function signAlpha(box: SignBox, hero: Point): number {
  const dx = Math.max(0, box.x - (hero.x + HERO.half), hero.x - HERO.half - (box.x + box.w));
  const dy = Math.max(0, box.y - (hero.y + HERO.down), hero.y - HERO.up - (box.y + box.h));
  return SIGN_FADED + (1 - SIGN_FADED) * Math.min(1, Math.hypot(dx, dy) / SIGN_FADE_ROOM);
}

/** แถบมินิแมปจางลงเมื่อเราอยู่ใกล้ประตูที่ชิดขอบขวาของแมพ (กล้องหยุดที่ขอบ วงและป้ายจึงไปอยู่ใต้แถบ) */
export function railCoversGate(layout: Pick<MapLayout, "width" | "links"> | undefined, self: Point | undefined): boolean {
  return !!self && !!layout?.links?.some((g) => layout.width - g.x < 700 && Math.hypot(self.x - g.x, self.y - g.y) < 520);
}

// ภาพป้ายที่วาดแล้ว: ตัวหนังสือบนแคนวาสถูกปัดเข้าพิกเซลแยกจากกรอบ วาดสดทุกเฟรมจึงสั่นตอนกล้องเลื่อน
// เก็บเป็นภาพเดียวแล้ววางตามพิกัดจริง ทั้งป้ายเลื่อนพร้อมพื้น · วาดละเอียดสองเท่าให้อ่านชัด
const PAD = 14;
const SHARP = 2;
const MAX_IMAGES = 24;
const images = new Map<string, HTMLCanvasElement>();
let fontReady = false;

function signImage(face: SignFace, px: number): HTMLCanvasElement | undefined {
  if (typeof document === "undefined") return;
  // ฟอนต์มาทีหลัง: ภาพที่วาดด้วยฟอนต์สำรองไม่ถูกใช้ต่อ
  fontReady ||= document.fonts?.check('600 20px "Prompt"', "ก") ?? true;
  const key = `${face.key}|${px}|${fontReady}`;
  const made = images.get(key);
  if (made) return made;
  const image = document.createElement("canvas");
  image.width = Math.ceil((face.half + PAD) * 2 * px);
  image.height = Math.ceil((face.tall + (face.bottom ?? face.tall) + PAD * 2) * px);
  const ctx = image.getContext("2d");
  if (!ctx) return;
  ctx.scale(px, px);
  ctx.translate(face.half + PAD, face.tall + PAD);
  face.draw(ctx);
  if (images.size >= MAX_IMAGES) images.clear();
  images.set(key, image);
  return image;
}

/** วาดป้ายของประตูหนึ่งบาน · ctx อยู่ในพิกเซลโลก (การแปลงเดียวกับพื้น) */
export function drawGateSign(ctx: Ctx, gate: Point & { readonly id: string }, face: SignFace, view: SignBox, hero: Point, zoom: number, hooks?: SignHooks): void {
  const at = signPlace(gate, face, zoom);
  const b = at.box;
  const edge = PAD / zoom;
  if (b.x + b.w < view.x - edge || b.x > view.x + view.w + edge || b.y + b.h < view.y - edge || b.y > view.y + view.h + edge) return;
  const screen = { x: (b.x - view.x) * zoom, y: (b.y - view.y) * zoom, w: b.w * zoom, h: b.h * zoom };
  if (hooks?.hide?.(screen)) return;
  const alpha = signAlpha(b, hero);
  hooks?.onPlaced?.(gate.id, screen, alpha);
  const s = SIGN_SCALE / zoom;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(at.x, at.y);
  ctx.scale(s, s);
  const px = Number(((ctx.getTransform?.().a ?? 1) * SHARP).toFixed(2));
  const image = signImage(face, px);
  if (image) {
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(image, -face.half - PAD, -face.tall - PAD, image.width / px, image.height / px);
  } else face.draw(ctx);
  ctx.restore();
}

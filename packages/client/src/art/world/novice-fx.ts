// (G5.85 · แชมป์ 25 ธ.ค. 2026) เอฟเฟกต์สามท่าของมือใหม่: ฟันฉับ โล่ผลัก พักหายใจลึก · ภาพอย่างเดียว ไม่เปลี่ยนตัวเลขเกม
// มือใหม่ใช้ท่าตัวละครเดียวกับ Warrior (warrior.skill1 / warrior.bash) แต่แสงเป็นไม้ ใบไม้อ่อน ครีม ทองอ่อน ไม่ใช่ไฟส้มกับโล่ฟ้า
// เลือกภาพจากอาชีพของคนร่าย (PlayerView.novice ที่เซิร์ฟเวอร์ส่งให้ทุกคน) ไม่ใช่จากรหัสท่า · Warrior จึงได้ภาพเดิมเสมอ
// แผ่นภาพสร้างด้วย tools/novice-fx (ดัดแปลงจาก pixelfx · MIT · public/art/novice-fx/NOTICE.txt)
// วาดด้วย drawImage จากแผ่นที่โหลดก่อนเข้าฉาก ไม่สร้างออบเจกต์ต่อเฟรม
import { NOVICE_SLASH_AREA } from "@upclass/shared/data/novice-skills.ts";
import { WARRIOR_BASH, WARRIOR_SKILL1, SHIELD_ADVANCE } from "@upclass/shared/data/warrior.ts";
import { thrustProgress } from "@upclass/shared/rules/skill-area.ts";
import type { NoviceFxArtName } from "./assets.ts";

type Ctx = CanvasRenderingContext2D;
/** ภาพแผ่นที่ต้องใช้ (จาก WorldImages) · ยังไม่มีภาพ = ไม่วาดอะไร */
export type NoviceFxArt = Partial<Record<NoviceFxArtName, CanvasImageSource>>;

/** แผ่นภาพ: กรอบในหน่วยพิกเซลโลก [ซ้าย บน ขวา ล่าง] รอบจุดอ้างอิง · ช่องละ cw × ch พิกเซลภาพ (ตรงกับ SHEETS ใน tools/novice-fx/render.mjs) */
export interface FxSheet {
  art: NoviceFxArtName;
  box: readonly [number, number, number, number];
  cw: number;
  ch: number;
  cols: number;
  frames: number;
  /** วินาทีต่อภาพ */
  step: number;
}
const sheet = (art: NoviceFxArtName, box: FxSheet["box"], scale: number, cols: number, frames: number, step: number): FxSheet => ({
  art, box, cw: Math.round((box[2] - box[0]) * scale), ch: Math.round((box[3] - box[1]) * scale), cols, frames, step,
});
export const NOVICE_SHEETS = {
  slash: sheet("noviceSlash", [0, -250, 300, 250], 0.75, 7, 14, 0.03),
  shield: sheet("noviceShield", [-72, -72, 72, 72], 0.72, 9, 9, 0.045),
  shove: sheet("noviceShove", [-20, -104, 124, 104], 0.6, 9, 9, 0.045),
  breathBack: sheet("noviceBreathBack", [-62, -144, 62, 28], 0.72, 9, 18, 0.07),
  breathFront: sheet("noviceBreathFront", [-62, -144, 62, 28], 0.72, 9, 18, 0.07),
  hit: sheet("noviceHit", [-46, -46, 46, 46], 0.8, 9, 8, 0.04),
  gleam: sheet("noviceGleam", [-8, -20, 116, 20], 0.8, 1, 1, 1),
} as const;

/** ฟันฉับ: ภาพเริ่มก่อนจังหวะโดนเท่านี้ (วินาที) = ช่วงที่ดาบเหวี่ยงลง หัวเสี้ยวถึงสุดพัดตรงจังหวะโดนของเซิร์ฟเวอร์ */
export const NOVICE_SLASH_LEAD_S = 0.06;
/** ฟันฉับ: เสี้ยวและใบไม้หายหมดหลังจังหวะโดนเท่านี้ */
export const NOVICE_SLASH_S = NOVICE_SHEETS.slash.frames * NOVICE_SHEETS.slash.step - NOVICE_SLASH_LEAD_S;
/** พักหายใจลึก: นานทั้งหมด */
export const NOVICE_BREATH_S = NOVICE_SHEETS.breathBack.frames * NOVICE_SHEETS.breathBack.step;
/** โดนมอน: ดาวครีมกับใบไม้ */
export const NOVICE_HIT_S = NOVICE_SHEETS.hit.frames * NOVICE_SHEETS.hit.step;

const clamp = (n: number): number => (n < 0 ? 0 : n > 1 ? 1 : n);

/** แผ่นภาพวาดที่ระยะ 210 กว้าง 110 องศา (tools/novice-fx SLASH) */
const SLASH_SCALE = NOVICE_SLASH_AREA.reach / 210;

/** วาดช่องที่ i ของแผ่น รอบจุด (0, 0) ของ ctx (พิกเซลโลก) */
export function paintCell(c: Ctx, art: NoviceFxArt | undefined, s: FxSheet, i: number): void {
  const img = art?.[s.art];
  if (!img || i < 0 || i >= s.frames) return;
  c.drawImage(img, (i % s.cols) * s.cw, Math.floor(i / s.cols) * s.ch, s.cw, s.ch, s.box[0], s.box[1], s.box[2] - s.box[0], s.box[3] - s.box[1]);
}

/**
 * ฟันฉับ (พิกเซลโลก) · age = วินาทีหลังจังหวะโดน (ติดลบ = กำลังเหวี่ยงลง) · x, y = เท้าคนฟัน
 * พัดเดียวกับที่เซิร์ฟเวอร์ตรวจ (แผ่นภาพวาดที่ระยะ 210 กว้าง 110 องศา ขยายตามระยะในตารางท่า) หมุนตามมุมท่า · หันซ้ายพลิกบนล่างให้ดาบยังปาดจากบนลงล่าง
 */
export function paintNoviceSlash(c: Ctx, art: NoviceFxArt | undefined, age: number, x: number, y: number, angle: number, calm: boolean): void {
  const s = NOVICE_SHEETS.slash;
  if (age < -NOVICE_SLASH_LEAD_S || age >= NOVICE_SLASH_S) return;
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.scale(SLASH_SCALE, Math.cos(angle) < 0 ? -SLASH_SCALE : SLASH_SCALE);
  if (calm) {
    // ลดการเคลื่อนไหว: เสี้ยวเต็มนิ่ง ๆ แล้วจาง
    c.globalAlpha *= 0.75 * (1 - clamp(age / NOVICE_SLASH_S));
    paintCell(c, art, s, 2);
  } else paintCell(c, art, s, Math.floor((age + NOVICE_SLASH_LEAD_S) / s.step));
  c.restore();
}

/** แสงครีมบนใบดาบระหว่างฟันฉับ (พื้นที่โครง) · power 0..1 */
export function paintNoviceGleam(c: Ctx, art: NoviceFxArt | undefined, root: readonly [number, number], tip: readonly [number, number], power: number, calm: boolean): void {
  if (!(power > 0)) return;
  const dx = tip[0] - root[0];
  const dy = tip[1] - root[1];
  const k = Math.hypot(dx, dy) / 100;
  c.save();
  c.globalAlpha *= power * (calm ? 0.55 : 1);
  c.translate(root[0], root[1]);
  c.rotate(Math.atan2(dy, dx));
  c.scale(k, k * 1.15);
  paintCell(c, art, NOVICE_SHEETS.gleam, 0);
  c.restore();
}
const SWING_S = WARRIOR_SKILL1.beats[0]!.swingAtMs! / 1000;
const HIT_S = WARRIOR_SKILL1.beats[0]!.atMs / 1000;
/** แสงบนใบดาบ ณ เวลาในท่า (วินาที): ค่อย ๆ สว่างตอนเงื้อ เต็มตอนเหวี่ยง จางหลังโดน */
export function noviceGleamAt(t: number): number {
  return clamp(t / SWING_S) ** 2 * (1 - clamp((t - HIT_S - 0.02) / 0.12));
}

// ---------- โล่ผลัก ----------

const BASH_HIT_S = WARRIOR_BASH.beats[0]!.atMs / 1000;

/** รอยไถตามทางที่พุ่ง: ฝุ่นครีมกับเส้นดินสองข้าง (แทนวงเวทกับเส้นฟ้าทองของ Warrior) */
export function paintNoviceSlide(c: Ctx, t: number, cast: { x: number; y: number; dx: number; dy: number; limit: number }, calm: boolean): void {
  if (calm || t < SHIELD_ADVANCE.fromMs / 1000 || t > BASH_HIT_S + 0.12) return;
  const u = thrustProgress((t * 1000 - SHIELD_ADVANCE.fromMs) / (SHIELD_ADVANCE.toMs - SHIELD_ADVANCE.fromMs));
  const d = cast.limit * u;
  if (d < 1) return;
  c.save();
  c.globalAlpha *= 1 - clamp((t - BASH_HIT_S) / 0.12);
  c.lineCap = "round";
  for (let side = -1; side <= 1; side += 2) {
    const x = cast.x - cast.dy * side * 15;
    const y = cast.y + cast.dx * side * 9;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + cast.dx * d, y + cast.dy * d);
    c.strokeStyle = "#8a5a2d70";
    c.lineWidth = 6;
    c.stroke();
    c.strokeStyle = "#f8e7b4d0";
    c.lineWidth = 2;
    c.stroke();
  }
  c.restore();
}

/** แสงโล่ไม้ทับโล่ในมือระหว่างดัน (พื้นที่โครง) · hand = มือซ้ายของโครง */
export function paintNoviceGuard(c: Ctx, art: NoviceFxArt | undefined, t: number, hand: { x: number; y: number; a: number }, calm: boolean): void {
  const k = clamp((t - 0.12) / 0.14) * (1 - clamp((t - 0.3) / 0.14));
  if (!(k > 0)) return;
  c.save();
  c.translate(hand.x, hand.y);
  c.rotate((hand.a * Math.PI) / 180);
  c.scale(1.7, 1.8);
  c.globalAlpha *= k * (calm ? 0.35 : 0.6);
  paintCell(c, art, NOVICE_SHEETS.shield, 2);
  c.restore();
}

/**
 * จังหวะผลัก (พิกเซลโลก หน้าตัวละคร) · age = วินาทีหลังจังหวะโดน · point = จุดชนของท่า
 * หน้าโล่ไม้ตั้งฉากกับทิศดัน (โผล่ทุกครั้งที่ผลัก) · คลื่น ฝุ่น เศษไม้ ขึ้นเมื่อโดนใครจริง
 */
export function paintNovicePush(c: Ctx, art: NoviceFxArt | undefined, age: number, x: number, y: number, dx: number, dy: number, landed: boolean, calm: boolean): void {
  const s = NOVICE_SHEETS.shield;
  if (age < 0 || age >= s.frames * s.step) return;
  const i = Math.floor(age / s.step);
  const slide = calm ? 0 : 14 * (1 - (1 - clamp(age / 0.3)) ** 3);
  c.save();
  c.translate(x + dx * slide, y + dy * slide);
  if (calm) c.globalAlpha *= 0.75;
  c.save();
  c.transform(Math.sign(-dy || dx || 1) * (0.52 + 0.48 * Math.abs(dy)), 0.22 * dx, 0, 1, 0, 0);
  c.scale(0.86, 0.86); // ไม่ใหญ่กว่าโล่แสงของ Warrior
  paintCell(c, art, s, calm ? Math.max(5, i) : i);
  c.restore();
  if (landed && !calm) {
    c.scale(1, 0.72);
    c.rotate(Math.atan2(dy / 0.72, dx));
    paintCell(c, art, NOVICE_SHEETS.shove, i);
  }
  c.restore();
}

// ---------- พักหายใจลึก และตอนโดน ----------

/** พักหายใจลึก (พิกเซลโลก) · x, y = เท้า ตามตัวละครตลอด · front = ครึ่งหน้า (วาดหลังตัวละคร) */
export function paintNoviceBreath(c: Ctx, art: NoviceFxArt | undefined, age: number, front: boolean, calm: boolean): void {
  const s = front ? NOVICE_SHEETS.breathFront : NOVICE_SHEETS.breathBack;
  if (age < 0 || age >= NOVICE_BREATH_S) return;
  if (!calm) return paintCell(c, art, s, Math.floor(age / s.step));
  const alpha = c.globalAlpha;
  c.globalAlpha = alpha * 0.8 * Math.sin(Math.PI * clamp(age / NOVICE_BREATH_S));
  paintCell(c, art, s, 6);
  c.globalAlpha = alpha;
}

/** มอนที่โดนสกิลของมือใหม่ (พิกเซลโลก) · x, y = เท้ามอน */
export function paintNoviceHit(c: Ctx, art: NoviceFxArt | undefined, age: number, x: number, y: number, critical: boolean, calm: boolean): void {
  const s = NOVICE_SHEETS.hit;
  if (age < 0 || age >= NOVICE_HIT_S) return;
  const k = critical ? 1.45 : 1.12;
  c.save();
  c.translate(x, y - 34);
  c.scale(k, k);
  if (calm) c.globalAlpha *= 0.6;
  paintCell(c, art, s, Math.floor(age / s.step));
  c.restore();
}

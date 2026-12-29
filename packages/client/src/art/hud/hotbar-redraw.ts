// (G18.85 แชมป์ ทีม H 25 ธ.ค. 2026) แถบลัดวาดใหม่เฉพาะช่องที่เปลี่ยน
// เดิม: หน้าช่องสกิลและยามาทุกเฟรม และวงคูลดาวน์ขยับทีละ 2 องศา → วาดใหม่ทั้งแถบเกือบทุกเฟรมตอนสู้ (G18.83 วัด 1.3–2.7 ms ต่อเฟรมที่ CPU ช้า 4 เท่า)
// ตอนนี้: แยก "หน้าตา" (สกิลไหน ยาไหน จำนวน จาง ระดับ) ออกจาก "วงคูลดาวน์" ของแต่ละช่อง
//   หน้าตาเปลี่ยน = วาดทั้งแถบแบบเดิม · วงเปลี่ยนอย่างเดียว = วาดเฉพาะช่องนั้น (art-hud ล้างและวาดในกรอบของช่อง ตรงพิกเซลจริง)
//   วงขยับราว 15 ครั้งต่อวินาที (hud-math cooldownKey) · ตัวเลขและ "พร้อม" เปลี่ยนตรงเฟรม
import { cooldownKey, type CooldownFace } from "./hud-math.ts";

/** กุญแจของหน้าช่องชุดหนึ่ง: หน้าตารวมทั้งแถว + วงคูลดาวน์แยกช่อง */
export interface FaceKeys {
  look: string;
  rings: ReadonlyMap<string, string>;
}

/** หน้าช่องที่มีคูลดาวน์ (สกิลหรือยา) · จาง = ไม่วาดวง (drawBarSlot) จึงไม่นับวง */
export interface RingFace {
  key: string;
  dim?: boolean;
  cooldown?: CooldownFace;
}

export function slotFaceKeys<T extends RingFace>(faces: readonly T[], look: (f: T) => string): FaceKeys {
  const rings = new Map<string, string>();
  for (const f of faces) rings.set(f.key, f.dim || !f.cooldown ? "" : cooldownKey(f.cooldown));
  return { look: faces.map(look).join(";"), rings };
}

/**
 * เทียบกับที่วาดไปแล้ว: "same" ไม่ต้องวาด · "full" หน้าตาเปลี่ยน วาดทั้งแถบ · รายชื่อช่อง = วงของช่องเหล่านี้เปลี่ยนอย่างเดียว
 * ช่องที่เพิ่งมีหรือเพิ่งหายไปเปลี่ยนหน้าตาด้วยเสมอ (look มีชื่อช่อง) จึงไม่หลุดเป็นวาดเฉพาะช่อง
 */
export function hotbarChange(prev: FaceKeys | undefined, next: FaceKeys): "same" | "full" | string[] {
  if (!prev || prev.look !== next.look) return "full";
  const changed: string[] = [];
  for (const [key, ring] of next.rings) if (prev.rings.get(key) !== ring) changed.push(key);
  return changed.length ? changed : "same";
}

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export function grow(b: Box, n: number): Box {
  return { x: b.x - n, y: b.y - n, w: b.w + 2 * n, h: b.h + 2 * n };
}

/** ช่องบนแถบ: วิ่ง คลิก (กล่อง Shift / คลิก) หรือช่องเลข */
export interface SlotShape {
  kind: "dash" | "basic" | "slot";
  box: Box;
}

/**
 * กรอบที่วงคูลดาวน์ของช่องเปลี่ยนได้: เงาและตัวเลขอยู่ในกรอบไอคอน (ช่อง 1–8 = 68×68 · กล่อง Shift / คลิก = ไอคอนซ้าย)
 * เผื่อ 2 px ให้ขอบนุ่มของวงและเส้น
 */
export function ringRegion(d: SlotShape): Box {
  const b = d.kind === "slot" ? { x: d.box.x, y: d.box.y, w: 68, h: 68 } : { x: d.box.x, y: d.box.y + 2, w: d.box.h - 4, h: d.box.h - 4 };
  return grow(b, 2);
}

/**
 * ทุกที่ที่ช่องหนึ่งอาจวาดถึง: ป้ายปุ่มยื่นออก (x − 2, y − 5) ภาพสกิลเกินขอบเล็กน้อย (วงแสงลูกไฟเมจ) · ใช้ตัดสินว่าต้องวาดซ้ำไหม
 * ช่อง 1–8 ห่างกัน 12 px · เผื่อ 8 จึงไม่ต้องวาดช่องข้าง ๆ ซ้ำเมื่อวงของช่องหนึ่งขยับ
 */
export function slotReach(d: SlotShape): Box {
  return grow(d.box, d.kind === "slot" ? 8 : 4);
}

/** ช่อใบไม้มุมซ้ายล่าง P.sprig(454, 1048, 1, 0.87): ใบยาวสุดราว 30 px · ทับมุมปุ่มหน้า 2 */
export const SPRIG_REACH: Box = { x: 422, y: 1014, w: 72, h: 50 };
/** กลุ่ม AUTO (1319, 953, 153 × 102) + เงากรอบ แสงขอบ ป้าย Z และเฟือง */
export const AUTO_REACH: Box = { x: 1299, y: 933, w: 193, h: 142 };

export function overlaps(a: Box, b: Box): boolean {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}

/** กรอบในพิกัดภาพ → พิกเซลจริงของ canvas (ขยายออกให้ขอบตรงพิกเซล ไม่มีพิกเซลครึ่ง ๆ ที่ขอบ) */
export function devicePixels(b: Box, frame: Box, px: number, size: { width: number; height: number }): Box {
  const x0 = Math.max(0, Math.floor((b.x - frame.x) * px));
  const y0 = Math.max(0, Math.floor((b.y - frame.y) * px));
  const x1 = Math.min(size.width, Math.ceil((b.x + b.w - frame.x) * px));
  const y1 = Math.min(size.height, Math.ceil((b.y + b.h - frame.y) * px));
  return { x: x0, y: y0, w: Math.max(0, x1 - x0), h: Math.max(0, y1 - y0) };
}

// (G2.21) ตำแหน่งปุ่มมือถือ: ระยะจากขวาและล่างถึงกลางปุ่ม (px) · ไม่มี DOM · เจ้าของไฟล์: แชมป์
// (G2.24 เจ้าของสั่ง 29 ธ.ค. 2026) ปุ่มเล็กลงและชิดมุมขวาล่าง แนวตั้งกับแนวนอนวางเหมือนกัน
export type TouchButtonId = "attack" | "skill1" | "skill2" | "skill3" | "skill4" | "dash" | "swap" | "potion1" | "potion2" | "auto" | "talk" | "go";
export interface TouchSpot { right: number; bottom: number; size: number }

/** นิ้วแตะได้ไม่พลาด */
export const TOUCH_MIN = 44;
/** มุมขวาล่างที่ปุ่มทั้งหมดอยู่ (px จากขอบปลอดภัย) */
export const TOUCH_SPACE = { width: 212, height: 212 } as const;
/** กรอบแป้นเดินซ้ายล่าง (px) · จอแคบแคบลงไม่ให้ทับปุ่ม */
export const STICK_ZONE = { width: 150, height: 160 } as const;
export const stickWidth = (screen: number): number => Math.min(STICK_ZONE.width, screen - TOUCH_SPACE.width);
/** วงฐานแป้นเดิน และจุดพักตอนไม่ได้จับ (จากซ้ายและล่างของกรอบ) */
export const STICK_BASE = { size: 104, left: 66, bottom: 66 } as const;

const ATTACK: TouchSpot = { right: 42, bottom: 42, size: 68 };

/** วางบนโค้งรอบปุ่มตี · 180° = ซ้ายมือ 90° = เหนือปุ่มตี */
const onArc = (deg: number, radius: number, size: number): TouchSpot => ({
  right: Math.round(ATTACK.right - radius * Math.cos((deg * Math.PI) / 180)),
  bottom: Math.round(ATTACK.bottom + radius * Math.sin((deg * Math.PI) / 180)),
  size,
});

/**
 * โค้งใน = สกิล 4 ช่อง · โค้งนอก = พุ่ง ยา (คุย/สลับชุด) ยา AUTO · พุ่งต่ำสุด นิ้วโป้งกวาดถึงโดยไม่ต้องเหยียด
 * ช่องเฉียงกลางโค้งนอกอยู่ใกล้เท้าตัวละครที่สุด: ให้ปุ่มที่ขึ้นเฉพาะตอนใช้ ตอนสู้จึงว่าง เห็นมอนรอบเท้า
 */
const LAYOUT: Record<TouchButtonId, TouchSpot> = {
  attack: ATTACK,
  skill1: onArc(180, 87, 44),
  skill2: onArc(148, 87, 44),
  skill3: onArc(116, 87, 44),
  skill4: onArc(84, 87, 44),
  dash: onArc(183, 138, 48),
  potion1: onArc(158, 135, 44),
  // ที่เดียวกัน: ใกล้ NPC หรือจุดเควส ปุ่มสลับชุดหลบให้ปุ่มคุย
  swap: onArc(133, 135, 44),
  talk: onArc(133, 135, 52),
  // (G10.79) ไปต่อ (แทน E ตอนเควสอยู่ที่อื่น): ช่องของตัวเอง ขึ้นในทุ่งได้โดยไม่บังปุ่มสลับชุดสกิล
  go: onArc(134, 198, 48),
  potion2: onArc(108, 135, 44),
  auto: onArc(84, 138, 44),
};

/** ทุกจอวางเหมือนกัน (G2.24) */
export function touchLayout(_width: number, _height: number): Record<TouchButtonId, TouchSpot> {
  return LAYOUT;
}

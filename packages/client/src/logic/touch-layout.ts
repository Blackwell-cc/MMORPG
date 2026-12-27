// (G2.21) ตำแหน่งปุ่มมือถือ: ระยะจากขวาและล่างถึงกลางปุ่ม (px) · ไม่มี DOM · เจ้าของไฟล์: แชมป์
export type TouchButtonId = "attack" | "skill1" | "skill2" | "skill3" | "skill4" | "dash" | "swap" | "potion1" | "potion2" | "auto" | "talk";
export interface TouchSpot { right: number; bottom: number; size: number }

/** นิ้วแตะได้ไม่พลาด */
export const TOUCH_MIN = 44;
/** กรอบแป้นเดินซ้ายล่าง (px) · จอแคบแคบลงไม่ให้ทับปุ่มสกิล */
export const STICK_ZONE = { width: 170, height: 170 } as const;
export const stickWidth = (screen: number): number => Math.min(STICK_ZONE.width, screen - 210);

const ATTACK = { right: 62, bottom: 62, size: 80 };
const ARC = 112;

const onArc = (deg: number): TouchSpot => ({
  right: Math.round(ATTACK.right - ARC * Math.cos((deg * Math.PI) / 180)),
  bottom: Math.round(ATTACK.bottom + ARC * Math.sin((deg * Math.PI) / 180)),
  size: 52,
});

/**
 * พื้นที่ขวาล่างที่ HUD อื่นเว้นให้ (ตกลงกับ G15.51) · แนวนอนมีแถวล่างเพิ่ม
 * talk อยู่ที่เดียวกับ swap: ใกล้ NPC หรือจุดเควส ปุ่มสลับชุดหลบให้
 */
export const TOUCH_SPACE = {
  landscape: { width: 240, height: 210, rowWidth: 430, rowHeight: 66 },
  portrait: { width: 240, height: 280, rowWidth: 0, rowHeight: 0 },
} as const;

/** สกิล 4 ช่องโค้งรอบปุ่มตี · แนวนอน: พุ่ง ยา AUTO ต่อเป็นแถวล่าง · แนวตั้ง: จอแคบ อยู่แถวเหนือสกิล */
export function touchLayout(width: number, height: number): Record<TouchButtonId, TouchSpot> {
  const skills = { attack: ATTACK, skill1: onArc(175), skill2: onArc(145), skill3: onArc(115), skill4: onArc(85) };
  if (width >= height) {
    return {
      ...skills,
      dash: { right: 236, bottom: 38, size: 54 },
      potion1: { right: 294, bottom: 36, size: 48 },
      potion2: { right: 348, bottom: 36, size: 48 },
      auto: { right: 402, bottom: 36, size: 48 },
      swap: { right: 184, bottom: 184, size: 46 },
      talk: { right: 184, bottom: 184, size: 52 },
    };
  }
  return {
    ...skills,
    dash: { right: 188, bottom: 200, size: 54 },
    swap: { right: 40, bottom: 236, size: 46 },
    potion1: { right: 96, bottom: 240, size: 48 },
    potion2: { right: 152, bottom: 246, size: 48 },
    auto: { right: 212, bottom: 252, size: 48 },
    talk: { right: 40, bottom: 236, size: 52 },
  };
}

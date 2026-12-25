/**
 * (G18.86) ผู้เล่นนอกกล้องไม่วาด: ระยะที่ภาพของผู้เล่นหนึ่งคนเอื้อมถึงจากจุดเท้า (หน่วยเดโม)
 * ครอบ ตัว อาวุธ หมวก ท่าตี ท่าม้วน ท่าล้ม สะดุ้งตอนโดน วงโล่ ลมหายใจ แสงตีบวก และแสงของสกิลที่วาดกับตัว
 * (ภาพพื้นของสกิลอยู่ใน drawRigGround ที่คัดเองด้วยขอบ 420 พิกเซลโลก · ป้ายชื่อคัดด้วยกรอบป้ายเอง)
 * ตัวเลขมาจากการวัดกรอบที่วาดจริง (tools/e2e/player-reach.mjs) บวกเผื่อ
 */
import { toDemo } from "./units.ts";

export interface PlayerReach {
  /** ซ้ายและขวาของเท้า */
  side: number;
  /** เหนือเท้า */
  up: number;
  /** ใต้เท้า */
  down: number;
}

/** ท่าปกติทุกท่า (รวมอาวุธ หมวก ท่าล้ม ม้วน สะดุ้ง วงโล่ ลมหายใจ แสงตีบวก) */
export const BODY_REACH: PlayerReach = { side: 160, up: 260, down: 60 };

/** สถานะที่ทำให้ภาพเอื้อมไกลกว่าตัว */
export interface ReachState {
  /** ตัวเรา: วาดเสมอ */
  self: boolean;
  /** วินาทีนับจากเลเวลอัป (แสงลงจากฟ้าสูงเกินจอ: วาดเสมอช่วงนี้) */
  levelUpAge: number;
  /** สกิลที่วาดกับตัว (warrior-strikes) ยังเล่นอยู่ */
  strike: boolean;
}

/** ช่วงแสงเลเวลอัปที่ตัววาดยังวาด (drawLevelUp: t > 1.5 ไม่วาด · t = อายุ + SKY_START) */
export const LEVEL_UP_PAINT_S = 1.5;

/** ระยะเอื้อมของผู้เล่นตอนนี้ · undefined = วาดเสมอ */
export function reachOf(s: ReachState): PlayerReach | undefined {
  if (s.self || s.levelUpAge <= LEVEL_UP_PAINT_S) return undefined;
  if (s.strike) return undefined;
  return BODY_REACH;
}

export interface ViewRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** เท้าที่ (x, y) หน่วยเดโม · view = กล้องในพิกเซลโลก · กรอบภาพไม่แตะกล้องเลย = นอกจอ */
export function outsideView(x: number, y: number, reach: PlayerReach | undefined, view: ViewRect): boolean {
  if (!reach) return false;
  return (
    x + reach.side < toDemo(view.x) ||
    x - reach.side > toDemo(view.x + view.width) ||
    y + reach.down < toDemo(view.y) ||
    y - reach.up > toDemo(view.y + view.height)
  );
}

/** กรอบป้ายชื่อ (หน่วยเดโม ยกแล้ว) อยู่นอกกล้องทั้งหมดไหม · pad เผื่อเส้นขอบตัวอักษร */
export function boxOutside(box: { x: number; top: number; width: number; height: number }, pad: number, view: ViewRect): boolean {
  return (
    box.x + box.width / 2 + pad < toDemo(view.x) ||
    box.x - box.width / 2 - pad > toDemo(view.x + view.width) ||
    box.top + box.height + pad < toDemo(view.y) ||
    box.top - pad > toDemo(view.y + view.height)
  );
}

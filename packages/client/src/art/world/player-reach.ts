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
  /** วินาทีนับจากเลเวลอัป (ช่วงแสงลงจากฟ้า: ใช้ LEVEL_UP_REACH) */
  levelUpAge: number;
  /** สกิลที่วาดกับตัว (warrior-strikes) ยังเล่นอยู่ (ใช้ STRIKE_REACH) */
  strike: boolean;
}

/** ช่วงแสงเลเวลอัปที่ตัววาดยังวาด (drawLevelUp: t > 1.5 ไม่วาด · t = อายุ + SKY_START) */
export const LEVEL_UP_PAINT_S = 1.5;

/**
 * (G18.92) สกิลที่วาดกับตัว (warrior-strikes: นักรบและมือใหม่ · Archer และ Mage ไม่มีท่านี้ ภาพร่ายของสองอาชีพอยู่ใน BODY_REACH)
 * วัดกรอบที่วาดจริงทุกท่า (player-reach.mjs หมวด strike:*): ข้าง 177 (พายุดาบ) บน 213 (ฟันผ่า) ล่าง 54 (แทง) แล้วบวกเผื่อ
 */
export const STRIKE_REACH: PlayerReach = { side: 210, up: 260, down: 70 };

/**
 * (G18.92) แสงเลเวลอัปส่วนหลังตัว (drawLevelUp ใน drawWarrior · ส่วนหน้าวาดแยกให้ทุกคนเสมอ)
 * ตามรูปของ paintAscension: ลำแสงสูง 430 เศษแสงที่ร่วงลงมาเริ่มสูงสุด 673 วงที่พื้นกว้าง 110 ใต้เท้า 110 แล้วบวกเผื่อ
 */
export const LEVEL_UP_REACH: PlayerReach = { side: 130, up: 720, down: 120 };

const union = (...all: PlayerReach[]): PlayerReach => ({
  side: Math.max(...all.map((r) => r.side)),
  up: Math.max(...all.map((r) => r.up)),
  down: Math.max(...all.map((r) => r.down)),
});
/** ระยะรวมที่คิดไว้ก่อน (ไม่สร้างวัตถุใหม่ทุกเฟรม) */
const WITH_STRIKE = union(BODY_REACH, STRIKE_REACH);
const WITH_LEVEL_UP = union(BODY_REACH, LEVEL_UP_REACH);
const WITH_BOTH = union(BODY_REACH, STRIKE_REACH, LEVEL_UP_REACH);

/** ระยะเอื้อมของผู้เล่นตอนนี้ · undefined = วาดเสมอ (ตัวเราเท่านั้น) */
export function reachOf(s: ReachState): PlayerReach | undefined {
  if (s.self) return undefined;
  if (s.levelUpAge <= LEVEL_UP_PAINT_S) return s.strike ? WITH_BOTH : WITH_LEVEL_UP;
  return s.strike ? WITH_STRIKE : BODY_REACH;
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

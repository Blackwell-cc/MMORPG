// รูปร่างของตารางท่า ใช้ร่วมกันทั้งเซิร์ฟเวอร์และเครื่องผู้เล่น · เจ้าของไฟล์: ลูกทีม ก
// เซิร์ฟเวอร์ใช้ตารางนี้ตัดสินเวลาโดน ระยะ และดาเมจ ฝั่งภาพใช้เวลาเดียวกันเล่นท่าให้ตรงจังหวะ
// เวลาเป็นมิลลิวินาทีนับจากเริ่มท่า ระยะเป็นพิกเซลในโลก มุมเป็นเรเดียน

import { WARRIOR_BASIC_COMBO, WARRIOR_SKILL1 } from "./warrior.ts";
import { SLIME_BUMP, SLIME_SLAM } from "./slime.ts";
import { YOUNGLEAF_MOVES } from "./youngleaf.ts";

/** จังหวะโดน 1 ครั้งในท่า */
export interface MoveBeat {
  /** เวลาที่เซิร์ฟเวอร์ตัดสินว่าโดนหรือไม่ นับจากเริ่มท่า */
  atMs: number;
  /** ดาเมจพื้นฐานก่อนคูณเลเวลและคริติคอล */
  damage: number;
  /** ระยะเอื้อมจากตัวผู้ทำท่า */
  reach: number;
  /** ระยะที่ดันเป้าถอยหลังเมื่อโดน */
  push: number;
  /** ภาพค้างชั่วครู่ตอนโดน ฝั่งภาพเท่านั้น เซิร์ฟเวอร์ไม่หยุดเวลา */
  hitStopMs: number;
  /** ระยะพุ่งตัวไปข้างหน้า ฝั่งภาพเท่านั้นในวง 1 เซิร์ฟเวอร์ไม่ขยับตัวละคร */
  lunge: number;
  /** เวลาที่เริ่มเหวี่ยงดาบ (มอน: เวลาที่เริ่มพุ่งตัว) ฝั่งภาพใช้เล่นรอยดาบ */
  swingAtMs?: number;
  /** เวลาที่รอยดาบจบ ฝั่งภาพเท่านั้น (ภาพที่อนุมัติเรียก activeTo) */
  swingEndMs?: number;
}

/**
 * วิธีเลือกเป้า
 * - lock: ล็อกเป้าเดียว ผู้เล่นล็อกมอนที่ใกล้จุดเล็งที่สุดในระยะ (ตีปกติ) มอนล็อกผู้เล่นที่กำลังไล่ (ชน)
 * - cone: กวาดเป็นรูปพัดไปทางจุดเล็ง โดนทุกตัวในพัด
 * - circle: วงกลมรอบตัวผู้ทำท่า ประกาศวงเตือนก่อนโดน
 * - rect: (G6.3 แชมป์ 15 ธ.ค.) แนวตรงจากตัวผู้ทำท่าไปทางที่หัน ยาว reach กว้าง width ล็อกทิศตอนเริ่มง้าง (มอนทุ่งใบอ่อน)
 */
export type MoveTargeting = "lock" | "cone" | "circle" | "rect";

export interface MoveDef {
  /** รหัสท่า ตรงกับ ActionEvent.moveId */
  moveId: string;
  /** ชื่อชั่วคราว รอเจ้าของตั้งชื่อจริง */
  name: string;
  actor: "player" | "monster";
  targeting: MoveTargeting;
  /** ระยะเวลาท่าทั้งหมด ระหว่างนี้เริ่มท่าใหม่ไม่ได้ */
  durationMs: number;
  /** นับจากเริ่มท่า ต้องรอนานเท่านี้จึงใช้ท่าเดิมได้อีก */
  cooldownMs: number;
  /** ความกว้างของพัดเป็นเรเดียน ใช้เมื่อ targeting เป็น "cone" */
  spread?: number;
  /** รัศมีวงเตือน ใช้เมื่อ targeting เป็น "circle" */
  radius?: number;
  /** (G6.3) ความกว้างแนวตรง ใช้เมื่อ targeting เป็น "rect" (ความยาว = reach ของจังหวะ) */
  width?: number;
  /** ท่านี้ประกาศวงเตือนก่อนโดน */
  telegraphed: boolean;
  beats: readonly MoveBeat[];
}

/** ทุกท่าในวง 1 ค้นด้วย moveId · ตีปกติมีหลายจังหวะคอมโบ ใช้ getMove(moveId, comboIndex) */
export const MOVES: Readonly<Record<string, readonly MoveDef[]>> = {
  "warrior.basic": WARRIOR_BASIC_COMBO,
  "warrior.skill1": [WARRIOR_SKILL1],
  "slime.bump": [SLIME_BUMP],
  "slime.slam": [SLIME_SLAM],
  // ---- (G6.3 แชมป์ 15 ธ.ค. 2026) ท่ามอนทุ่งใบอ่อน 5 ชนิด data/youngleaf.ts · ทีม ก เพิ่มท่า Warrior นอกบล็อกนี้ ----
  ...Object.fromEntries(YOUNGLEAF_MOVES.map((m) => [m.moveId, [m]])),
  // ---- จบบล็อกมอนทุ่งใบอ่อน ----
};

/** หาท่าจากรหัสท่าและลำดับคอมโบ (ActionEvent.comboIndex) */
export function getMove(moveId: string, comboIndex = 0): MoveDef | undefined {
  const list = MOVES[moveId];
  return list?.[comboIndex] ?? list?.[0];
}

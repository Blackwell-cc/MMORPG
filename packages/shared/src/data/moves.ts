import { KNIFE_MOVES, KNIFE_BASIC_DAMAGE, KNIFE_BASIC_REACH } from "./assassin.ts";
import { FOREST_MOVES } from "./forest-monsters.ts";
// รูปร่างของตารางท่า ใช้ร่วมกันทั้งเซิร์ฟเวอร์และเครื่องผู้เล่น · เจ้าของไฟล์: ลูกทีม ก
// เซิร์ฟเวอร์ใช้ตารางนี้ตัดสินเวลาโดน ระยะ และดาเมจ ฝั่งภาพใช้เวลาเดียวกันเล่นท่าให้ตรงจังหวะ
// เวลาเป็นมิลลิวินาทีนับจากเริ่มท่า ระยะเป็นพิกเซลในโลก มุมเป็นเรเดียน

import { WARRIOR_STORM, WARRIOR_QUAKE, WARRIOR_VALOR, WARRIOR_BASH, WARRIOR_BASIC_COMBO, WARRIOR_CLEAVE, WARRIOR_GUARD, WARRIOR_RALLY, WARRIOR_SKILL1, WARRIOR_THRUST } from "./warrior.ts";
import { LOTUS_ATTACKS, GEODE_ATTACKS, COBRA_ATTACKS, MARSHAL_ATTACKS, BELL_ATTACKS, BASTION_ATTACKS, PINE_ATTACKS, WASP_ATTACKS, DEW_ATTACKS, BOAR_ATTACKS, QUEEN_ATTACKS, GUARDIAN_ATTACKS, OAK_ATTACKS, SLIME_BUMP, SLIME_SLAM } from "./slime.ts";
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
  /** (G5.13–G5.16 แชมป์) เป้าที่รอดถูกดันออกจากผู้ทำท่า distance พิกเซลใน ms มิลลิวินาที ชนกำแพงแล้วหยุด (กระแทกโล่) */
  knockback?: { distance: number; ms: number };
  /** (G5.14) ขัดท่าที่มอนกำลังง้าง: ท่านั้นถูกยกเลิก ไม่มีดาเมจ (กระแทกโล่) */
  interrupt?: boolean;
  /** (G5.14) สตันเป้าที่รอด นานเท่า stunMs ของโล่มอนชนิดนั้น ไม่มีโล่ใช้ SKILL_STUN_FALLBACK_MS (กระแทกโล่) */
  stun?: boolean;
  /** (G5.15) เป้ารอง (ไม่ใช่ตัวที่ใกล้ผู้ทำท่าที่สุด) รับดาเมจสัดส่วนนี้ · ไม่มี = ทุกตัวเต็ม (ผ่าหนัก 0.5) */
  sideFactor?: number;
}

/**
 * วิธีเลือกเป้า
 * - lock: ล็อกเป้าเดียว ผู้เล่นล็อกมอนที่ใกล้จุดเล็งที่สุดในระยะ (ตีปกติ) มอนล็อกผู้เล่นที่กำลังไล่ (ชน)
 * - cone: กวาดเป็นรูปพัดไปทางจุดเล็ง โดนทุกตัวในพัด
 * - circle: วงกลมรอบตัวผู้ทำท่า ประกาศวงเตือนก่อนโดน
 * - rect: (G6.3 แชมป์ 15 ธ.ค.) แนวตรงจากตัวผู้ทำท่าไปทางที่หัน ยาว reach กว้าง width ล็อกทิศตอนเริ่มง้าง (มอนทุ่งใบอ่อน)
 * - (G5.13–G5.16 แชมป์ 15 ธ.ค.) ท่า Warrior รอบทดสอบ:
 *   ellipse: วงรีรอบตัว รัศมีแนวนอน radius แนวตั้ง radius × yScale (ผ่าหนัก คำรามท้ารบ)
 *   disk: วงกลมรัศมี radius ศูนย์กลางห่างหน้าตัว offset ไปทาง angle (กระแทกโล่)
 *   corridor: ผู้ทำท่าพุ่งไปทาง angle ไกลสุด beats[0].reach ช่วง travel ชนกำแพงหยุด โดนตัวที่ทางพุ่งผ่าน กว้าง width (แทงเปิดทาง)
 *   self: ไม่มีพื้นที่โดน ผลกับตัวเอง (ตั้งโล่)
 */
export type MoveTargeting = "lock" | "cone" | "circle" | "rect" | "ellipse" | "disk" | "corridor" | "self";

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
  /** (G6.3) rect: ความกว้างแนวตรง (ความยาว = reach ของจังหวะ) · (G5.13) corridor: ความกว้างทางพุ่งทั้งหมด */
  width?: number;
  /** ท่านี้ประกาศวงเตือนก่อนโดน */
  telegraphed: boolean;
  beats: readonly MoveBeat[];
  /** (G5.15) ellipse: แนวตั้งยาว radius × yScale (มุมกล้องเฉียง) */
  yScale?: number;
  /** (G5.14) disk: ศูนย์กลางวงอยู่หน้าตัวไกลเท่านี้ */
  offset?: number;
  /** (G5.13) corridor: ช่วงเวลาที่ตัวพุ่ง นับจากเริ่มท่า */
  travel?: { fromMs: number; toMs: number };
  /** (G5.16) ตั้งโล่: ลดดาเมจจากครึ่งด้านหน้า reducePct (ตามระดับ ดู warriorGuardReducePct) นาน durationMs */
  guard?: { durationMs: number };
  /** (G5.16) คำรามท้ารบ: มอนในพื้นที่หันมาไล่ผู้ทำท่านาน durationMs */
  taunt?: { durationMs: number };
}

// G5.107 · the three contacts are one action and share a single lock.
export const ASSASSIN_BASIC: MoveDef = {
  moveId: "assassin.basic", name: "มีดคู่", actor: "player", targeting: "lock",
  durationMs: 800, cooldownMs: 0, telegraphed: false,
  beats: [170, 350, 540].map((atMs, index) => ({
    atMs, damage: KNIFE_BASIC_DAMAGE[index]!, reach: KNIFE_BASIC_REACH, push: 0, hitStopMs: 0, lunge: 0,
  })),
};

/** ทุกท่าในวง 1 ค้นด้วย moveId · ตีปกติมีหลายจังหวะคอมโบ ใช้ getMove(moveId, comboIndex) */
export const MOVES: Readonly<Record<string, readonly MoveDef[]>> = {
  "warrior.basic": WARRIOR_BASIC_COMBO,
  "assassin.basic": [ASSASSIN_BASIC],
  ...Object.fromEntries([...KNIFE_MOVES].map(([id,m])=>[id,[m]])),
  "warrior.skill1": [WARRIOR_SKILL1],
  "warrior.thrust": [WARRIOR_THRUST],
  "warrior.bash": [WARRIOR_BASH],
  "warrior.cleave": [WARRIOR_CLEAVE],
  "warrior.guard": [WARRIOR_GUARD],
  "warrior.rally": [WARRIOR_RALLY],
  "warrior.storm": [WARRIOR_STORM],
  "warrior.quake": [WARRIOR_QUAKE],
  "warrior.valor": [WARRIOR_VALOR],
  "slime.bump": [SLIME_BUMP],
  "slime.slam": [SLIME_SLAM],
  // ---- (G6.3 แชมป์ 15 ธ.ค. 2026) ท่ามอนทุ่งใบอ่อน 5 ชนิด data/youngleaf.ts · ทีม ก เพิ่มท่า Warrior นอกบล็อกนี้ ----
  ...Object.fromEntries([...LOTUS_ATTACKS,...GEODE_ATTACKS,...COBRA_ATTACKS,...MARSHAL_ATTACKS,...BELL_ATTACKS,...BASTION_ATTACKS,...PINE_ATTACKS,...WASP_ATTACKS,...DEW_ATTACKS,...BOAR_ATTACKS,...QUEEN_ATTACKS,...GUARDIAN_ATTACKS,...OAK_ATTACKS,...YOUNGLEAF_MOVES,...FOREST_MOVES].map((m) => [m.moveId, [m]])),
  // ---- จบบล็อกมอนทุ่งใบอ่อน ----
};

/** หาท่าจากรหัสท่าและลำดับคอมโบ (ActionEvent.comboIndex) */
export function getMove(moveId: string, comboIndex = 0): MoveDef | undefined {
  const list = MOVES[moveId];
  return list?.[comboIndex] ?? list?.[0];
}

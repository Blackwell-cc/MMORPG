// รูปร่างสถานะที่เซิร์ฟเวอร์ซิงก์ให้ทุกคนในห้องเห็นตรงกัน
// เซิร์ฟเวอร์สร้างจริงด้วย @colyseus/schema ใน packages/server/src/rooms/ โดยมีช่องตามนี้
// ฝั่งเกมอ่านอย่างเดียว ห้ามแก้ค่าเอง
// เจ้าของไฟล์: หัวหน้า ลูกทีมเพิ่มช่องใหม่ได้เท่านั้น ห้ามลบหรือเปลี่ยนชื่อ และต้องเขียนบอกในรายงาน
import type { EquipSlot } from "./protocol.ts";

export interface PlayerView {
  appearance?: string;

  novice?: boolean;
  starterOutfit?: boolean;

  mageTrial?: boolean;
  archerTrial?: boolean;
  assassinTrial?: boolean;
  /** (G1.40) อาชีพ Cleric (mageTrial เป็นจริงด้วย) · appearance = หน้าที่ผู้เล่นเลือกเหมือนทุกอาชีพ */
  soulBinder?: boolean;
  clericTrial?: boolean;
  /** รหัสถาวรของผู้เล่น (playerId) ไม่ใช่ playerKey · คีย์ใน players คือ sessionId */
  id: string;
  name: string;
  x: number;
  y: number;
  /** ทิศที่หัน เป็นเรเดียน */
  facing: number;
  hp: number;
  maxHp: number;
  level: number;
  exp: number;
  expToNext: number;
  /** หลุดอยู่และรอกลับภายใน 30 วินาที */
  disconnected: boolean;
  /** (G18.30) ปิดหน้าเกมแล้ว รอต่อใหม่อยู่: ไม่วาดให้คนอื่นเห็น (หลุดธรรมดายังวาดจาง) · disconnected เป็นจริงด้วยเสมอ */
  pageClosed?: boolean;
  /** (G11.62) อยู่ในปาร์ตี้: เมนูคลิกขวาเป็น "ขอเข้าร่วมปาร์ตี้" แทน "เชิญ" · ไม่บอกว่าปาร์ตี้ไหน */
  inParty?: boolean;
  /** (G11.85) ชื่อกิลด์ แสดงเป็น [ชื่อกิลด์] เหนือชื่อ · "" หรือไม่มีช่อง (เซิร์ฟเวอร์รุ่นเก่า) = ไม่มีกิลด์ */
  guild?: string;
  /**
   * เวลาเซิร์ฟเวอร์ที่ HP หมดแล้วล้มลง · 0 = ยืนอยู่ (เพิ่ม 12 ธ.ค. โดยหัวหน้า)
   * (G3.7) นอนจนเลือกลุกตรงนั้น หรือกลับไปเกิดที่เมือง (เองเมื่อครบ DEATH.autoTownMs) · ภาพใช้เล่นท่าล้มและนอนให้ตรงกันทุกเครื่อง
   */
  downAt: number;
  /**
   * (G3.7 แชมป์ 25 ธ.ค.) ล้มอยู่: เวลาเซิร์ฟเวอร์ที่จะกลับไปเกิดที่เมืองเองถ้าไม่เลือก (ใช้นับถอยหลัง) · 0 = ไม่ได้ล้ม
   * ใช้ของตัวเราเท่านั้น (คนอื่นอาจไม่ได้รับช่องนี้) · ไม่มี = เซิร์ฟเวอร์รุ่นเก่า ห้ามส่ง C2S.revive
   */
  townAt?: number;
  /** (G3.18) playerId ของเพื่อนที่กำลังดึงคนนี้ขึ้น และเวลาเซิร์ฟเวอร์ที่ครบ · "" กับ 0 = ไม่มีใครดึง */
  rescueBy?: string;
  rescueUntil?: number;
  /** (G11.128) เลือดในประลองตอนนี้ ทุกคนรอบ ๆ เห็น · 0 หรือไม่มี = ไม่ได้ประลอง (ประลองเหลือเลือดอย่างน้อย 1 เสมอ) */
  duelHp?: number;
  duelMaxHp?: number;
  /**
   * เวลาเซิร์ฟเวอร์ที่เริ่มลุกที่จุดเกิดครั้งล่าสุด · 0 = ยังไม่เคยลุก (เพิ่ม 12 ธ.ค. โดยหัวหน้า)
   * ช่วง PLAYER.getUpMs หลังจากนี้ยังเดินและตีไม่ได้ ภาพเล่นท่าลุก
   */
  upAt: number;
  /**
   * (ลูกทีม ก เพิ่ม 13 ธ.ค.) เวลาเซิร์ฟเวอร์ที่ Dash ครั้งล่าสุดพุ่งจบ · 0 = ยังไม่เคยพุ่ง
   * เริ่มพุ่งที่ dashUntil - DASH.durationMs · ภาพเล่นท่าพุ่งเมื่อ serverTime < dashUntil · ทิศพุ่ง = facing
   */
  dashUntil: number;
  /** (ลูกทีม ก เพิ่ม 13 ธ.ค.) เวลาเซิร์ฟเวอร์ที่ Dash ได้อีกครั้ง · 0 = พร้อมเสมอ · ใช้วาดคูลดาวน์ของตัวเอง */
  dashReadyAt: number;
  /** (G5.16 แชมป์ V108) บัฟตั้งโล่ถึงเวลานี้ (เวลาเซิร์ฟเวอร์) · 0 = ไม่มีบัฟ · ทุกทิศ ไม่สนทิศที่หัน */
  guardUntil?: number;
  /** (G5.16 V108) DEF ที่เพิ่มจากบัฟตั้งโล่ (เปอร์เซ็นต์ ตามระดับตอนร่าย) · 0 = ไม่มีบัฟ */
  guardDefPct?: number;
  paceUntil?: number;
  /** Archer Wing on server time, with its rank locked at activation. */
  stepUntil?: number;
  stepRank?: number;
  wingUntil?: number;
  wingReadyAt?: number;
  wingRank?: number;
  burstUntil?: number;
  burstReadyAt?: number;
  burstRank?: number;
  rootShield?: number;
  rootShieldUntil?: number;
  rootsReadyAt?: number;
  sightRank?: number;
  markTargetId?: string;
  markCount?: number;
  rallyShield?: number;
  /**
   * (ลูกทีม ข เพิ่ม 14 ธ.ค.) เลเวลอาชีพ (Job Lv) ทุกคนเห็น · ค่าอื่นของระบบเติบโต (มานา สเตตัส แต้ม Job EXP)
   * เห็นเฉพาะเจ้าของตัวละครผ่าน S2C.growth (GrowthSnapshot)
   */
  jobLevel: number;
  /**
   * (G7.16 แชมป์ 15 ธ.ค.) ของที่สวมอยู่ ทุกคนเห็น · คีย์ = ช่อง EquipSlot ค่า = itemTypeId · มีเฉพาะช่องที่สวม (ถอด = ไม่มีคีย์)
   * ฝั่ง Colyseus เป็น MapSchema<string> (get / forEach / onAdd / onRemove) · ไม่มีช่อง = เซิร์ฟเวอร์รุ่นก่อน หรือโหมดจำลองที่ยังไม่เติม
   */
  gear?: GearView;
  fashion?: string;
  forgeLevels?: { get(slot: EquipSlot): number | undefined };
}

/** (G7.16) อ่านอย่างเดียว · ใช้ได้ทั้ง MapSchema ของ Colyseus และ Map ธรรมดา (โหมดจำลอง) */
export interface GearView {
  get(slot: EquipSlot): string | undefined;
  forEach(fn: (itemTypeId: string, slot: string) => void): void;
  readonly size: number;
}

/** (G6.10) "stunned" = โล่แตกแล้วสตัน ไม่เดิน ไม่โจมตี จนถึง stunUntil */
export type MonsterMode = "idle" | "wander" | "chase" | "windup" | "stunned" | "dead";

export interface MonsterView {
  level?: number;
  id: string;
  /** รหัสชนิดมอนในตารางข้อมูล เช่น "slime.leaf" */
  typeId: string;
  x: number;
  y: number;
  facing: number;
  hp: number;
  maxHp: number;
  mode: MonsterMode;
  /** (G6.10) โล่ที่เหลือ · ไม่มี หรือ shieldMax 0 = มอนไม่มีโล่ (ห้องปิด BREAK) */
  shield?: number;
  shieldMax?: number;
  /** (G6.10) สตันถึงเวลานี้ (เวลาเซิร์ฟเวอร์) · 0 = ไม่สตัน · กลับเข้าฉากกลางสตันใช้ค่านี้เล่นท่าสตันต่อ ไม่ระเบิดซ้ำ */
  stunUntil?: number;
  /** (G5.16 แชมป์) ถูกคำรามท้ารบเรียกถึงเวลานี้ · 0 = ไม่ได้ถูกเรียก */
  tauntUntil?: number;
  /** (G5.16) รหัสในห้องของผู้เล่นที่เรียก (เครื่องหมายเหนือมอน) · "" = ไม่มี */
  tauntBy?: string;
  /** Anchored in place, still able to attack. */
  rootUntil?: number;
}

export interface DropView {
  grade?: string;
  id: string;
  itemTypeId: string;
  qty: number;
  x: number;
  y: number;
  /** รหัสถาวรของคนที่มีสิทธิ์เก็บก่อน ว่างเมื่อทุกคนเก็บได้ เทียบกับ PlayerView.id ของตัวเอง */
  priorityOwnerId: string;
  priorityUntil: number;
  /**
   * (G11.3 แชมป์ ทีม E) ปาร์ตี้ที่ใช้สิทธิ์เก็บก่อนร่วมกัน (กติกาใครเก็บก่อนได้ก่อน) ว่าง = ไม่มี
   * สมาชิกปาร์ตี้นี้นับเป็นเจ้าของระหว่าง priorityUntil · ไม่มีช่องนี้ (เครื่องรุ่นเก่า) = แบบเดิม
   */
  priorityParty?: string;
  /** (G11.3) ของใครของมัน: ของนี้สุ่มให้ priorityOwnerId คนเดียว คนอื่นไม่ต้องเห็น */
  personal?: boolean;
  /** (G6.110) เวลาเซิร์ฟเวอร์ที่ของชิ้นนี้หาย · 0 หรือไม่มี = ไม่บอกเวลา */
  expiresAt?: number;
}

export interface FieldStateView {
  mapId: string;
  /** เวลาเซิร์ฟเวอร์ล่าสุด ใช้เทียบกับ startedAt และ resolvesAt */
  serverTime: number;
  players: Map<string, PlayerView>;
  monsters: Map<string, MonsterView>;
  drops: Map<string, DropView>;
}

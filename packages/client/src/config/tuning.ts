// ค่าฝั่งเกมที่ไม่ใช่กติกา (ภาพ เน็ต ความนุ่มของการเคลื่อนที่) รวมไว้ไฟล์เดียวเพื่อเปลี่ยนทีหลังได้ง่าย
// จังหวะท่า คูลดาวน์ และความเร็วเดิน มาจากตารางของลูกทีม ก ใน @upclass/shared/data/ เท่านั้น
// (ดู GAME_RULES ด้านล่าง) ฝั่งเกมใช้ค่าเหล่านั้นแค่ "เล่นภาพไปก่อน" และกันส่งคำขอที่รู้ว่าเซิร์ฟเวอร์จะไม่รับ
import { PLAYER } from "@upclass/shared/data/player.ts";
import { WARRIOR_BASIC_COMBO, WARRIOR_COMBAT, WARRIOR_SKILL1 } from "@upclass/shared/data/warrior.ts";
import { skillReach } from "@upclass/shared/rules/combat.ts";

/** ค่าจากตารางเกม รวบไว้จุดเดียวที่ฝั่งเกมอ้างถึง */
export const GAME_RULES = {
  walkSpeed: PLAYER.walkSpeed,
  attackMoveFactor: PLAYER.attackMoveFactor,
  /** รัศมีตัวผู้เล่น ใช้ชนกับของกีดขวาง (กติกาเดียวกับเซิร์ฟเวอร์) */
  bodyRadius: PLAYER.bodyRadius,
  /** ท่าลุกยาวเท่านี้ ระหว่างนี้เดินและตีไม่ได้ */
  getUpMs: PLAYER.getUpMs,
  basicMoveId: WARRIOR_BASIC_COMBO[0]!.moveId,
  comboStages: WARRIOR_BASIC_COMBO.length,
  comboWindowMs: WARRIOR_COMBAT.comboWindowMs,
  inputBufferMs: WARRIOR_COMBAT.inputBufferMs,
  skillMoveId: WARRIOR_SKILL1.moveId,
  /** (ลูกทีม ง 14 ธ.ค.) สกิลล็อกมอนที่ใกล้ตัวที่สุดภายในระยะนี้ (ระยะสกิลจากตาราง ค่าเดียวกับเซิร์ฟเวอร์) */
  skillLockReach: skillReach(WARRIOR_SKILL1),
} as const;

export const TUNING = {
  /** ส่งคำขอโจมตีให้ไปถึงก่อนท่าเดิมจบได้ไม่เกิน (ช่วงที่เซิร์ฟเวอร์จำไว้ - ค่านี้) เผื่อเน็ตแกว่ง */
  sendSafetyMs: 50,
  /** ความกว้างรอยฟันที่วาดของตีปกติ (ภาพเท่านั้น ตีปกติล็อกเป้าเดียว ไม่มีความกว้างในตาราง) */
  basicSwingArc: Math.PI * 0.6,
  /** ภาพรอยฟันยาวไม่เกินนี้ แม้ท่าจะยาวกว่า */
  maxSwingMs: 420,
  /** ล็อกเป้าเฉพาะมอนที่อยู่ห่างตัวละครไม่เกินนี้ กันล็อกตัวที่อยู่นอกจอ */
  targetSearchRange: 420,
  /** แสดงผู้เล่นอื่นและมอนย้อนหลังเท่านี้ เพื่อให้มีข้อมูลสองจุดไว้เลื่อนนุ่ม ๆ เสมอ (2 จังหวะเซิร์ฟเวอร์) */
  interpDelayMs: 100,
  prediction: {
    /** ห่างจากเซิร์ฟเวอร์เกินนี้ให้กระโดดไปที่เดียวกันเลย */
    snapDistance: 180,
    /** ความเร็วที่ค่อย ๆ ดึงตำแหน่งเข้าหาเซิร์ฟเวอร์ ยิ่งมากยิ่งเร็ว (ต่อวินาที) */
    correctionRate: 8,
    /** เก็บประวัติตำแหน่งตัวเองย้อนหลังเท่านี้ */
    historyMs: 1500,
    /** ความคลาดเล็กกว่านี้ไม่ต้องแก้ */
    deadZone: 1.5,
  },
  /** คำขอที่ไม่ได้คำตอบภายในเวลานี้ถือว่าหมดอายุ */
  pendingTimeoutMs: 2500,
  noticeMs: 2600,
  rttFallbackMs: 100,
  pingIntervalMs: 2000,
  /** หลังวงเตือนตัดสินแล้ว ค้างภาพไว้อีกนิดให้เห็นว่าลงแล้ว */
  telegraphLingerMs: 160,
} as const;

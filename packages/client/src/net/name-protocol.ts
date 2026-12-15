// (แชมป์ G1.2) ข้อความตั้งชื่อตัวละครครั้งแรก ตามสัญญาที่ทีม ข เสนอและทีม ค ตกลงแล้ว (playtest-contract.md 16 ธ.ค.)
// สำเนาฝั่งเกมไว้ก่อน: เมื่อทีม ข เพิ่มชนิดเหล่านี้ใน @upclass/shared (protocol.ts) แล้ว ให้ไฟล์นี้ส่งต่อจาก shared แทน
// (แบบเดียวกับ shop-protocol.ts) ชื่อข้อความต้องตรงกับ C2S.chooseName / S2C.nameRequired / S2C.nameResult

/** S2C.nameRequired: ส่งถึงผู้เล่นคนนั้นหลังเข้าห้อง เมื่อตัวละครยังไม่ได้เลือกชื่อ (ไม่ส่ง = ตั้งแล้ว) ส่งอีกทุกครั้งที่ต่อใหม่จนกว่าจะบันทึก */
export interface NameRequiredEvent {
  /** ชื่อบนหัวตอนนี้ (ชื่ออัตโนมัติ) ใช้เป็นข้อความเริ่มในช่อง */
  current: string;
  /** 16 = NAME_MAX นับเป็น Unicode code point หลังจัดรูป */
  maxLength: number;
}

/** C2S.chooseName: ปุ่ม "เริ่มผจญภัย" หนึ่ง requestId ต่อการกด · ต่อใหม่แล้วส่ง requestId เดิมซ้ำ */
export interface ChooseNameMessage {
  requestId: string;
  name: string;
}

export type NameFailReason = "empty" | "too-long" | "bad-chars" | "taken" | "already-named";

/** S2C.nameResult: requestId เดิมได้คำตอบเดิม ไม่บันทึกซ้ำ · name = ชื่อที่บันทึกจริง (สำเร็จ) หรือชื่อปัจจุบัน (ไม่สำเร็จ) */
export interface NameResult {
  requestId: string;
  ok: boolean;
  reason?: NameFailReason;
  name: string;
}

export const NAME_REQUIRED_MESSAGE = "nameRequired";
export const CHOOSE_NAME_MESSAGE = "chooseName";
export const NAME_RESULT_MESSAGE = "nameResult";

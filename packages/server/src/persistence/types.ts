// ช่องต่อระหว่างระบบของ (loot) กับฐานข้อมูล เจ้าของไฟล์: ลูกทีม ข
// ตัวที่ใช้ตอนนี้คือ SQLite (sqlite-backend.ts) ราววง 4 เพิ่มตัว PostgreSQL ที่ทำตาม interface เดียวกัน
// แล้วระบบของและห้องแมพไม่ต้องแก้
import type { PickupResult, SaveStore, WorldStore } from "@upclass/shared";

/** กติกากระเป๋าที่ต้องตรวจในรายการเดียวกับการเพิ่มของ */
export interface BagRules {
  /** จำนวนกองสูงสุดในกระเป๋า เกินแล้วตอบ "bag-full" */
  maxBagStacks: number;
  /** จำนวนสูงสุดต่อกอง */
  maxStackQty: number;
  /** ของชนิดนี้รวมกองกับของชนิดเดียวกันได้ไหม */
  stackable: boolean;
}

/** ของ 1 ชิ้นที่ระบบของจองจากพื้นแล้ว รอบันทึกเข้ากระเป๋า */
export interface PickupCommit {
  requestId: string;
  playerId: string;
  dropId: string;
  itemTypeId: string;
  qty: number;
}

/** ส่วนของฐานข้อมูลที่ระบบเก็บของใช้ รหัสคำขอนับแยกต่อผู้เล่น */
export interface PickupLedger {
  /** ผลที่บันทึกไว้แล้วของคำขอนี้ (ใช้ตอบคำขอซ้ำ แม้หลังปิดเปิดเซิร์ฟเวอร์) */
  findPickupResult(playerId: string, requestId: string): Promise<PickupResult | undefined>;
  /** บันทึกผลที่ไม่สำเร็จ ถ้าคำขอนี้มีผลอยู่แล้วคืนผลเดิม */
  recordPickupResult(playerId: string, result: PickupResult): Promise<PickupResult>;
  /**
   * รายการเดียว: บันทึกคำขอ เพิ่มของเข้ากระเป๋า และจดว่าของชิ้นนี้ถูกเก็บแล้ว
   * ถ้าของชิ้นนี้เคยถูกเก็บแล้วตอบ "not-found" ถ้ากระเป๋าเต็มตอบ "bag-full"
   * ผู้เล่นที่ไม่มีในฐานข้อมูลทำให้เกิด error และไม่บันทึกอะไรเลย
   */
  commitPickup(input: PickupCommit, rules: BagRules): Promise<PickupResult>;
}

/** การบันทึกถาวรทั้งหมดของลูกทีม ข (รวมแมพล่าสุดและภารกิจตั้งแต่ฐานข้อมูลรุ่น 2) */
export interface SaveBackend extends SaveStore, PickupLedger, WorldStore {}

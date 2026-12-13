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

/** (รอบ 8) ขายของ 1 คำขอ ราคาต่อชิ้นมาจาก SELL_PRICES ฝั่งเซิร์ฟเวอร์เท่านั้น */
export interface SaleCommit {
  requestId: string;
  playerId: string;
  npcId: string;
  itemTypeId: string;
  qty: number;
  unitPrice: number;
}

/** (รอบ 8) การขายที่สำเร็จแล้ว (บันทึกถาวร) */
export interface SaleRecord {
  requestId: string;
  npcId: string;
  itemTypeId: string;
  qty: number;
  coinsGained: number;
}

/** (รอบ 8) ส่วนของฐานข้อมูลที่ร้านรับซื้อใช้ · บันทึกเฉพาะการขายที่สำเร็จ (ไม่สำเร็จไม่เปลี่ยนอะไร ไม่ต้องเขียนดิสก์) */
export interface SaleLedger {
  /** การขายที่สำเร็จแล้วของคำขอนี้ (ใช้ตอบคำขอซ้ำ แม้หลังปิดเปิดเซิร์ฟเวอร์) */
  findSale(playerId: string, requestId: string): Promise<SaleRecord | undefined>;
  /**
   * รายการเดียว: คำขอนี้ขายแล้ว = คืนผลเดิม · ของไม่พอ = "not-enough" (ไม่บันทึกอะไร)
   * ไม่งั้นหักของ เพิ่มเงินในกระเป๋าเงิน และจดคำขอ พร้อมกัน · ผู้เล่นที่ไม่มีในฐานข้อมูล = error ไม่บันทึกอะไร
   */
  commitSale(input: SaleCommit): Promise<SaleRecord | "not-enough">;
}

/** การบันทึกถาวรทั้งหมดของลูกทีม ข (รวมแมพล่าสุดและภารกิจตั้งแต่ฐานข้อมูลรุ่น 2 · กระเป๋าเงินและการขายรุ่น 3) */
export interface SaveBackend extends SaveStore, PickupLedger, WorldStore, SaleLedger {}

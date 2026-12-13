// ช่องต่อระหว่างระบบของ (loot) กับฐานข้อมูล เจ้าของไฟล์: ลูกทีม ข
// ตัวที่ใช้ตอนนี้คือ SQLite (sqlite-backend.ts) ราววง 4 เพิ่มตัว PostgreSQL ที่ทำตาม interface เดียวกัน
// แล้วระบบของและห้องแมพไม่ต้องแก้
import type { BoughtBackLine, BoughtLine, BuybackEntry, GrowthRecord, PickupResult, SaveStore, SoldLine, WorldStore } from "@upclass/shared";
import type { AllocateDecision, LearnDecision } from "@upclass/shared/rules/growth.ts";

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
  /** (รอบ 10) ใส่ = เพิ่มรายการซื้อคืนตามกติกานี้ ณ เวลา now · ไม่ใส่ = ไม่เพิ่ม */
  buyback?: BuybackWindow;
}

/** (รอบ 10) กติกาซื้อคืนที่ฐานข้อมูลใช้ตอนเพิ่ม/ตัดรายการ (ค่ามาจาก BUYBACK_RULES ผ่านบริการร้าน) */
export interface BuybackWindow {
  /** เวลานาฬิกาเซิร์ฟเวอร์ตอนนี้ (ms) */
  now: number;
  /** เก็บกี่รายการล่าสุดต่อผู้เล่น */
  maxEntries: number;
  /** รายการอยู่ได้นานเท่าไรหลังขาย (ms) */
  windowMs: number;
}

/** (รอบ 10) ขายทั้งตะกร้า · บรรทัดผ่านการตรวจรูปแล้ว (กองไม่ซ้ำ จำนวนเต็มตั้งแต่ 1 ไม่เกินเพดานบรรทัด) */
export interface CartCommit {
  requestId: string;
  playerId: string;
  npcId: string;
  lines: { stackId: string; qty: number }[];
  /** ราคาต่อชิ้นของชนิดนี้ ไม่รับซื้อ = undefined (ต้องเป็นงาน synchronous) */
  priceOf: (itemTypeId: string) => number | undefined;
  buyback: BuybackWindow;
}

/** (รอบ 10) ตะกร้าที่ขายสำเร็จแล้ว (บันทึกถาวร) */
export interface CartSaleRecord {
  requestId: string;
  npcId: string;
  sold: SoldLine[];
  coinsGained: number;
}

/** (รอบ 10) เหตุที่ตะกร้าขายไม่ได้ที่ต้องดูของในฐานข้อมูล · stackId = บรรทัดแรกที่ติด */
export interface CartFail {
  reason: "stack-not-found" | "locked" | "not-sellable" | "not-enough";
  stackId: string;
}

/** (รอบ 10) ซื้อคืน · บรรทัดผ่านการตรวจรูปแล้ว (รายการไม่ซ้ำ จำนวนเต็มตั้งแต่ 1 ไม่เกินเพดานบรรทัด) */
export interface BuybackCommit {
  requestId: string;
  playerId: string;
  npcId: string;
  lines: { entryId: string; qty: number }[];
  /** เวลานาฬิกาเซิร์ฟเวอร์ตอนนี้ (รายการที่ expiresAt <= now ถือว่าหายแล้ว) */
  now: number;
  /** กติกากระเป๋าของชนิดนี้ (ต้องเป็นงาน synchronous) */
  bagRules: (itemTypeId: string) => BagRules;
}

/** (รอบ 10) การซื้อคืนที่สำเร็จแล้ว (บันทึกถาวร) */
export interface BuybackRecord {
  requestId: string;
  npcId: string;
  bought: BoughtBackLine[];
  coinsSpent: number;
}

/** (รอบ 10) เหตุที่ซื้อคืนไม่ได้ที่ต้องดูฐานข้อมูล · entryId = บรรทัดแรกที่ติด (ไม่มีเมื่อเป็นเรื่องทั้งตะกร้า) */
export interface BuybackFail {
  reason: "entry-not-found" | "not-enough-qty" | "not-enough-coins" | "bag-full";
  entryId?: string;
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

/**
 * (รอบ 10) ส่วนของฐานข้อมูลที่ร้าน D2 ใช้ · ทุก commit ทำทั้งคำขอในรายการเดียว ไม่สำเร็จไม่เปลี่ยนอะไรและไม่บันทึก
 * คำขอที่สำเร็จแล้ว (ผู้เล่น + requestId) ส่งซ้ำได้ผลเดิม · ผู้เล่นที่ไม่มีในฐานข้อมูล = error
 */
export interface ShopLedger extends SaleLedger {
  /** ล็อก/ปลดล็อกกองของผู้เล่นนี้ · ไม่มีกองนี้ (หรือของคนอื่น) = "not-found" */
  setLocked(playerId: string, stackId: string, locked: boolean): Promise<"ok" | "not-found">;
  /** ผลขายที่สำเร็จแล้วของคำขอนี้ในรูปตะกร้า (คำขอ C2S.sell ก็ตอบได้) */
  findCartSale(playerId: string, requestId: string): Promise<CartSaleRecord | undefined>;
  commitSellCart(input: CartCommit): Promise<CartSaleRecord | CartFail>;
  findBuyback(playerId: string, requestId: string): Promise<BuybackRecord | undefined>;
  commitBuyback(input: BuybackCommit): Promise<BuybackRecord | BuybackFail>;
  /** รายการที่ซื้อคืนได้ตอนนี้ (ยังไม่หมดอายุ) ใหม่สุดก่อน ไม่เกิน maxEntries */
  listBuyback(playerId: string, now: number, maxEntries: number): Promise<BuybackEntry[]>;
  /** (14 ธ.ค. ขั้น 3) ผลซื้อที่สำเร็จแล้วของคำขอนี้ */
  findBuy(playerId: string, requestId: string): Promise<BuyRecord | undefined>;
  /** (14 ธ.ค. ขั้น 3) ซื้อทั้งตะกร้าหรือไม่ซื้อเลย · ราคามาจากร้าน (บริการร้านอ่าน SHOP_STOCK) */
  commitBuy(input: BuyCommit): Promise<BuyRecord | BuyFail>;
}

/** (14 ธ.ค. ขั้น 3) ซื้อ 1 คำขอ · บริการร้านตรวจรูปตะกร้าและสินค้าแล้ว ราคาเป็นของเซิร์ฟเวอร์ */
export interface BuyCommit {
  requestId: string;
  playerId: string;
  npcId: string;
  lines: { itemTypeId: string; qty: number; price: number }[];
  /** กติกากระเป๋าของชนิดนั้น (ชุดเดียวกับเก็บของ) */
  bagRules: (itemTypeId: string) => BagRules;
}

/** (14 ธ.ค. ขั้น 3) การซื้อที่สำเร็จแล้ว (บันทึกถาวร ส่งซ้ำได้ผลนี้) */
export interface BuyRecord {
  requestId: string;
  npcId: string;
  bought: BoughtLine[];
  coinsSpent: number;
}

/** (14 ธ.ค. ขั้น 3) เหตุที่ซื้อไม่ได้ที่ต้องดูฐานข้อมูล · itemTypeId = บรรทัดที่ติด (ไม่มีเมื่อเป็นเรื่องทั้งตะกร้า) */
export interface BuyFail {
  reason: "not-enough-coins" | "bag-full";
  itemTypeId?: string;
}

/**
 * (14 ธ.ค. ขั้น 3) ใช้ของ 1 ชิ้น · ห้องตรวจแล้วว่า itemTypeId ใช้ได้และผู้เล่นพร้อมใช้
 * ฐานข้อมูลตรวจซ้ำในรายการเดียว: กองเป็นของผู้เล่นนี้ เป็นชนิดนี้ และมีอย่างน้อย 1 ชิ้น
 */
export interface UseCommit {
  requestId: string;
  playerId: string;
  stackId: string;
  itemTypeId: string;
}

/** (14 ธ.ค. ขั้น 3) การใช้ของที่สำเร็จแล้ว (บันทึกถาวร) · qtyLeft = เหลือในกองหลังใช้ (0 = กองหายไป) */
export interface UseRecord {
  requestId: string;
  stackId: string;
  itemTypeId: string;
  qtyLeft: number;
}

/** (14 ธ.ค. ขั้น 3) ผลการหักของ · repeated = คำขอนี้ใช้ไปแล้ว (ไม่หักซ้ำ ห้องต้องไม่ฟื้นซ้ำ) */
export type UseOutcome = { record: UseRecord; repeated: boolean } | { reason: "stack-not-found" };

/**
 * (14 ธ.ค. ขั้น 3) ส่วนของฐานข้อมูลที่การใช้ของใช้ · ใช้สำเร็จ = หักของและจดคำขอในรายการเดียว
 * ไม่สำเร็จไม่เปลี่ยนอะไรและไม่จด · ผู้เล่นที่ไม่มีในฐานข้อมูล = error
 */
export interface ItemLedger {
  findUse(playerId: string, requestId: string): Promise<UseRecord | undefined>;
  commitUse(input: UseCommit): Promise<UseOutcome>;
}

/** (14 ธ.ค.) ข้อมูลเติบโตที่บันทึกถาวรของผู้เล่น 1 คน (มานาไม่บันทึก) */
export interface GrowthLoad {
  jobId: string;
  jobLevel: number;
  jobExp: number;
  record: GrowthRecord;
}

/**
 * (14 ธ.ค.) ลงแต้ม 1 คำขอ · decide ตัดสินจากค่าที่บันทึกอยู่ ภายในรายการเดียวกับการเขียน (ต้องเป็นงาน synchronous)
 * ห้องส่งเลเวล/เลเวลอาชีพปัจจุบันบนเซิร์ฟเวอร์ไปใน decide (ดู rules/growth.ts decideAllocate / decideLearn)
 */
export interface GrowthCommit<D> {
  playerId: string;
  requestId: string;
  decide: (current: GrowthRecord) => D;
}

/**
 * (14 ธ.ค.) ผลลงแต้ม · repeated = คำขอนี้ (ผู้เล่น + ชนิด + requestId) สำเร็จไปแล้ว ไม่ได้ทำอะไรเพิ่ม ไม่เรียก decide
 * applied = แต้มที่ลงจริงของคำขอเดิม (สเตตัส: {str: 2} · สกิล: ระดับใหม่) · record = ค่าปัจจุบันหลังคำขอนี้
 */
export type GrowthOutcome<D> =
  | { repeated: false; decision: D; record: GrowthRecord }
  | { repeated: true; applied: Record<string, number>; spent: number; record: GrowthRecord };

/**
 * (14 ธ.ค.) ส่วนของฐานข้อมูลที่ระบบเติบโตใช้ · ลงแต้มสำเร็จ = เขียนค่าใหม่และจดคำขอในรายการเดียว
 * ไม่สำเร็จไม่เปลี่ยนอะไรและไม่จด (ส่งซ้ำแล้วตัดสินใหม่ ไม่มีทางได้แต้มซ้ำเพราะไม่เคยลง) · ผู้เล่นที่ไม่มีในฐานข้อมูล = error
 */
export interface GrowthLedger {
  loadGrowth(playerId: string): Promise<GrowthLoad>;
  commitStats(input: GrowthCommit<AllocateDecision>): Promise<GrowthOutcome<AllocateDecision>>;
  commitSkills(input: GrowthCommit<LearnDecision>): Promise<GrowthOutcome<LearnDecision>>;
}

/** การบันทึกถาวรทั้งหมดของลูกทีม ข (รวมแมพล่าสุดและภารกิจตั้งแต่ฐานข้อมูลรุ่น 2 · กระเป๋าเงินและการขายรุ่น 3 · ล็อกและซื้อคืนรุ่น 4 · เติบโตรุ่น 5 · ใช้ของและซื้อรุ่น 6) */
export interface SaveBackend extends SaveStore, PickupLedger, WorldStore, ShopLedger, GrowthLedger, ItemLedger {}

// ช่องต่อระหว่างระบบของ (loot) กับฐานข้อมูล เจ้าของไฟล์: ลูกทีม ข
// ตัวที่ใช้ตอนนี้คือ SQLite (sqlite-backend.ts) ราววง 4 เพิ่มตัว PostgreSQL ที่ทำตาม interface เดียวกัน
// แล้วระบบของและห้องแมพไม่ต้องแก้
// (รุ่น 11 G11.17 · แชมป์ ทีม E) เพื่อนและคำขอ: social/friend-ledger.ts
import type { FriendLedger } from "../social/friend-ledger.ts";
import type { ExchangeLine } from "../social/exchange.ts";
import type { RewardPruner } from "./reward-sweeper.ts";
import type { PickupPruner } from "./pickup-sweeper.ts";
import type { CharacterDeleter } from "./deleted-character.ts";
import type { ForgeLedger } from "@upclass/shared/data/forge.ts";
import type {
  BoughtBackLine,
  BoughtLine,
  BuybackEntry,
  EquipFailReason,
  EquippedItem,
  EquipSlot,
  GrowthRecord,
  PickupResult,
  SaveStore,
  SoldLine,
  StorageFailReason,
  StoredStack,
  WorldStore,
} from "@upclass/shared";
import type { AllocateDecision, LearnDecision } from "@upclass/shared/rules/growth.ts";

/** กติกากระเป๋าที่ต้องตรวจในรายการเดียวกับการเพิ่มของ */
export interface BagRules {
  /** จำนวนกองสูงสุดในกระเป๋า เกินแล้วตอบ "bag-full" */
  maxBagStacks: number;
  /** (G7.3) น้ำหนักสูงสุด (WT) แทนค่าจาก STR ของตัวละคร · ไม่ใส่ = bagCapacity(STR รวมอุปกรณ์) · เกินแล้วตอบ "bag-full" */
  maxWeight?: number | undefined;
  /** จำนวนสูงสุดต่อกอง */
  maxStackQty: number;
  /** ของชนิดนี้รวมกองกับของชนิดเดียวกันได้ไหม */
  stackable: boolean;
}

/** ของ 1 ชิ้นที่ระบบของจองจากพื้นแล้ว รอบันทึกเข้ากระเป๋า */
export interface PickupCommit {
  quality?: import("@upclass/shared/data/meadow-quality.ts").Quality;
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
  changeFirstClass?(input: FirstClassCommit): Promise<FirstClassOutcome>;
  loadGrowth(playerId: string): Promise<GrowthLoad>;
  commitStats(input: GrowthCommit<AllocateDecision>): Promise<GrowthOutcome<AllocateDecision>>;
  commitSkills(input: GrowthCommit<LearnDecision>): Promise<GrowthOutcome<LearnDecision>>;
  /**
   * (G4.8 แชมป์ ทีม H 25 ธ.ค.) คืนแต้มสกิลทั้งหมด และหักตั๋วคืนวิชา 1 ใบเมื่อ decide บอก ในรายการเดียวกัน
   * requestId ที่สำเร็จแล้ว (ห้องไหนก็ได้ หลังต่อใหม่ก็ได้) = ผลเดิม ไม่หักตั๋วซ้ำ · ไม่มีตั๋ว = no-ticket ไม่เปลี่ยนอะไร
   * ไม่มีเมธอดนี้ (ระบบในหน่วยความจำ) = รีเซ็ตฟรีได้ แต่รีเซ็ตที่ต้องใช้ตั๋วตอบ no-ticket
   */
  resetSkills?(input: SkillResetCommit): Promise<SkillResetOutcome>;
}

export type SkillResetDecision =
  /** (G7.158) tickets = ชนิดการ์ดที่ใช้แทนกันได้ เรียงตามลำดับที่หัก (ใบติดตัวก่อน) · หัก 1 ใบ */
  | { ok: true; refunded: number; tickets?: readonly string[] }
  | { ok: false; reason: "nothing-to-reset" | "no-ticket" | "not-at-trainer" };
export interface SkillResetCommit {
  playerId: string;
  requestId: string;
  statStackId?: string;
  /** (G4.66) คืนแต้มสเตตัส · ไม่มี statStackId = ไม่หักการ์ด */
  stats?: true;
  decide: (current: GrowthRecord) => SkillResetDecision;
}
export type SkillResetOutcome =
  | { repeated: false; decision: SkillResetDecision; ticketUsed: boolean; record: GrowthRecord }
  | { repeated: true; refunded: number; ticketUsed: boolean; record: GrowthRecord };

export interface FirstClassCommit {
  playerId: string;
  jobId: import("@upclass/shared/data/novice.ts").FirstClass;
  /** Authoritative room level for the memory adapter; SQLite checks the stored level. */
  level: number;
}
export interface FirstClassOutcome {
  ok: boolean;
  /** bag-full (G7.107): the starter sword or shield the new class cannot hold has no bag room to go to. */
  reason?: "not-ready" | "not-next" | "unknown-job" | "bag-full";
  /** (G7.120) bag-full: ช่องกระเป๋าที่ต้องว่างเพื่อรับของเดิมที่ถอดออกและหมวกอาชีพ · ที่ว่างอยู่ตอนนี้ */
  bagNeed?: number;
  bagFree?: number;
  repeated?: boolean;
  /** (G4.42) สำเร็จครั้งแรก: แต้มสเตตัสที่คืนให้ในรายการเดียวกับการเปลี่ยนอาชีพ (0 = ยังไม่เคยลงแต้ม) · ส่งซ้ำไม่มีค่านี้ */
  statsRefunded?: number;
  growth: GrowthLoad;
}

/** (ร้านยา รุ่น 6) ซื้อ 1 คำขอ · ราคาต่อชิ้นมาจาก SHOP_STOCK ฝั่งเซิร์ฟเวอร์เท่านั้น */
export interface BuyCommit {
  requestId: string;
  playerId: string;
  npcId: string;
  itemTypeId: string;
  qty: number;
  unitPrice: number;
  bagRules: BagRules;
}

/** (ร้านยา รุ่น 6) การซื้อที่สำเร็จแล้ว (บันทึกถาวร) */
export interface BuyRecord {
  requestId: string;
  npcId: string;
  itemTypeId: string;
  qty: number;
  coinsSpent: number;
}

/** (ร้านยา รุ่น 6) ใช้ของ 1 ชิ้น · ห้องคำนวณผลก่อน (ฟื้นเท่าไร HP หลังใช้ ใช้ได้อีกเมื่อไร) ฐานข้อมูลจดพร้อมหักของ */
export interface UseCommit {
  requestId: string;
  playerId: string;
  itemTypeId: string;
  healed: number;
  hpAfter: number;
  readyAt: number;
}

/**
 * (ร้านยา รุ่น 6) การใช้ของที่สำเร็จแล้ว (บันทึกถาวร)
 * (ยา MP · ลูกทีม ข 14 ธ.ค.) ยา MP ใช้ช่องเดิม: healed = MP ที่ฟื้น · hpAfter = MP หลังใช้ (ดูชนิดจาก itemTypeId · ไม่แก้รุ่นไฟล์บันทึก)
 */
export interface UseRecord {
  requestId: string;
  itemTypeId: string;
  healed: number;
  hpAfter: number;
  readyAt: number;
}

/** (ร้านยารอบ 2 รุ่น 7) ซื้อทั้งตะกร้า · ราคาต่อชิ้นของแต่ละบรรทัดมาจาก SHOP_STOCK ฝั่งเซิร์ฟเวอร์เท่านั้น (ชนิดไม่ซ้ำ) */
export interface BuyCartCommit {
  requestId: string;
  playerId: string;
  npcId: string;
  lines: { itemTypeId: string; qty: number; price: number }[];
  bagRules: (itemTypeId: string) => BagRules;
}

/** (ร้านยารอบ 2 รุ่น 7) การซื้อทั้งตะกร้าที่สำเร็จแล้ว (บันทึกถาวร) */
export interface BuyCartRecord {
  requestId: string;
  npcId: string;
  bought: BoughtLine[];
  coinsSpent: number;
}

/** (ร้านยารอบ 2 รุ่น 7) เหตุที่ซื้อทั้งตะกร้าไม่ได้ที่ต้องดูฐานข้อมูล · itemTypeId = บรรทัดที่ติด (กระเป๋าเต็ม) */
export interface BuyCartFail {
  reason: "not-enough-coins" | "bag-full";
  itemTypeId?: string;
}

export interface BrewRecord {
  itemTypeId: string;
  qty: number;
}

export interface BrewCommit extends BrewRecord {
  requestId: string;
  playerId: string;
  ingredients: readonly { itemTypeId: string; qty: number }[];
  bagRules: BagRules;
}

/**
 * (ร้านยา รุ่น 6) ซื้อและใช้ของ · ทุก commit ทำในรายการเดียว ไม่สำเร็จไม่เปลี่ยนอะไรและไม่บันทึก
 * คำขอที่สำเร็จแล้ว (ผู้เล่น + requestId) ส่งซ้ำได้ผลเดิม · ผู้เล่นที่ไม่มีในฐานข้อมูล = error
 */
export interface ItemLedger {
  findBrew(playerId: string, requestId: string): Promise<BrewRecord | undefined>;
  commitBrew(input: BrewCommit): Promise<BrewRecord | "not-enough" | "bag-full">;
  findBuy(playerId: string, requestId: string): Promise<BuyRecord | undefined>;
  /** เงินไม่พอ = "not-enough-coins" · กระเป๋าไม่มีที่ = "bag-full" · ไม่งั้นหักเงิน ใส่ของ และจดคำขอพร้อมกัน */
  commitBuy(input: BuyCommit): Promise<BuyRecord | "not-enough-coins" | "bag-full">;
  findUse(playerId: string, requestId: string): Promise<UseRecord | undefined>;
  /** ไม่มีของชนิดนี้ = "none-left" · ไม่งั้นหัก 1 ชิ้น (กองที่ไม่ล็อกและเล็กก่อน) และจดคำขอพร้อมกัน */
  commitUse(input: UseCommit): Promise<UseRecord | "none-left">;
  /** (รุ่น 7) ผลซื้อทั้งตะกร้าที่สำเร็จแล้วของคำขอนี้ */
  findBuyCart(playerId: string, requestId: string): Promise<BuyCartRecord | undefined>;
  /** (รุ่น 7) เงินไม่พอทั้งตะกร้า / กระเป๋าไม่มีที่ = ไม่มีอะไรเปลี่ยน · ไม่งั้นหักเงินรวม ใส่ของทุกบรรทัด และจดคำขอพร้อมกัน */
  commitBuyCart(input: BuyCartCommit): Promise<BuyCartRecord | BuyCartFail>;
}

/**
 * (อุปกรณ์ขั้น B รุ่น 8) ห้องตัดสินว่าชนิดนี้สวมได้ไหมและลงช่องไหน (ตาราง EQUIPMENT + เลเวลผู้เล่น) · ต้องเป็นงาน synchronous
 * คืนช่อง = สวมได้ · คืนเหตุ = ไม่สวม (ไม่มีอะไรเปลี่ยน)
 */
export type EquipJudge = (itemTypeId: string, quality?: import("@upclass/shared/data/meadow-quality.ts").Quality, worn?: () => EquippedItem[]) => EquipSlot | "not-equippable" | "level-too-low";

/** (อุปกรณ์ขั้น B รุ่น 8) สวมกอง stackId จากกระเป๋า · ช่องมีของ = สลับ ของเดิมกลับกระเป๋าด้วยรหัสกองเดิม */
export interface EquipCommit {
  requestId: string;
  playerId: string;
  stackId: string;
  /** (G7.205) ช่องประดับที่ผู้เล่นเลือก · ใช้เมื่อ stackId สวมอยู่อีกช่อง (ย้ายหรือสลับ) */
  slot?: import("@upclass/shared/data/equipment.ts").AccessorySlot;
  judge: EquipJudge;
  /** เพดานกองในกระเป๋า (ใช้ตอนของที่สลับออกกลับเข้ากระเป๋า) */
  maxBagStacks: number;
}

/** (อุปกรณ์ขั้น B รุ่น 8) ถอดช่อง slot กลับเข้ากระเป๋าด้วยรหัสกองเดิม */
export interface UnequipCommit {
  requestId: string;
  playerId: string;
  slot: EquipSlot;
  maxBagStacks: number;
}

/** (อุปกรณ์ขั้น B รุ่น 8) การสวม/ถอดที่สำเร็จแล้ว (บันทึกถาวร) · item = ชิ้นที่สวม/ถอด · swappedOut = ชิ้นเดิมที่สลับกลับกระเป๋า */
export interface EquipRecord {
  requestId: string;
  kind: "equip" | "unequip";
  slot: EquipSlot;
  item: { stackId: string; itemTypeId: string };
  swappedOut?: { stackId: string; itemTypeId: string };
}

/** (อุปกรณ์ขั้น B รุ่น 8) เหตุที่สวม/ถอดไม่ได้ที่ต้องดูฐานข้อมูล (dead ห้องตอบเองก่อนถึงฐานข้อมูล) */
export interface EquipFail {
  reason: Exclude<EquipFailReason, "dead">;
}

/**
 * (อุปกรณ์ขั้น B รุ่น 8) สวมและถอด · ทุก commit ทำในรายการเดียว ไม่สำเร็จไม่เปลี่ยนอะไรและไม่บันทึก
 * คำขอที่สำเร็จแล้ว (ผู้เล่น + requestId) ส่งซ้ำได้ผลเดิม (equip/unequip ใช้ชุด requestId เดียวกัน) · ผู้เล่นที่ไม่มีในฐานข้อมูล = error
 * ของที่สวมไม่อยู่ใน getInventory จึงขาย ล็อก ใช้ ซื้อคืนไม่ได้โดยไม่ต้องตรวจเพิ่ม
 */
export interface EquipLedger {
  /** ของที่สวมอยู่ ตามลำดับ EQUIP_SLOTS */
  getEquipped(playerId: string): Promise<EquippedItem[]>;
  findEquip(playerId: string, requestId: string): Promise<EquipRecord | undefined>;
  /** ไม่มีกองนี้ในกระเป๋าของผู้เล่นนี้ = not-found · judge ไม่ผ่าน = เหตุนั้น · สลับแล้วกระเป๋าไม่มีที่ = bag-full */
  commitEquip(input: EquipCommit): Promise<EquipRecord | EquipFail>;
  /** ช่องว่าง = slot-empty · กระเป๋าไม่มีที่ = bag-full */
  commitUnequip(input: UnequipCommit): Promise<EquipRecord | EquipFail>;
}

/** (คลัง N10 รุ่น 9) ฝากของจากกอง stackId ในกระเป๋า qty ชิ้น (ผ่านการตรวจรูปแล้ว: จำนวนเต็มตั้งแต่ 1) */
export interface StorageDepositCommit {
  scope?: import("@upclass/shared/data/storage.ts").StorageScope;
  expectedRevision?: number;
  requestId: string;
  playerId: string;
  stackId: string;
  qty: number;
  /** จำนวนช่องคลังทั้งหมด (STORAGE_SLOTS) */
  maxSlots: number;
  /** จำนวนสูงสุดต่อช่องของชนิดนี้ (maxStack ในตารางของ · 1 = ซ้อนไม่ได้ ช่องละชิ้น) · ต้องเป็นงาน synchronous */
  stackCap: (itemTypeId: string) => number;
}

/** (คลัง N10 รุ่น 9) ถอนของจากช่องคลัง slot qty ชิ้นเข้ากระเป๋า (ผ่านการตรวจรูปแล้ว) */
export interface StorageWithdrawCommit {
  scope?: import("@upclass/shared/data/storage.ts").StorageScope;
  expectedRevision?: number;
  requestId: string;
  playerId: string;
  slot: number;
  qty: number;
  /** กติกากระเป๋าของชนิดนี้ (ชุดเดียวกับเก็บของ) · ต้องเป็นงาน synchronous */
  bagRules: (itemTypeId: string) => BagRules;
}

/** (คลัง N10 รุ่น 9) การฝาก/ถอนที่สำเร็จแล้ว (บันทึกถาวร) · ของที่ย้ายจริง */
export interface StorageRecord {
  requestId: string;
  kind: "deposit" | "withdraw";
  itemTypeId: string;
  qty: number;
}

/** (คลัง N10 รุ่น 9) เหตุที่ฝาก/ถอนไม่ได้ที่ต้องดูฐานข้อมูล (ระยะ NPC และรูปข้อความ บริการ/ห้องตอบเองก่อน) */
export interface StorageFail {
  reason: Exclude<StorageFailReason, "too-far" | "not-storage" | "bad-qty">;
}

/**
 * (คลัง N10 รุ่น 9) คลังของผู้เล่น · ทุก commit ย้ายของในรายการเดียว (ออกจากที่หนึ่งและเข้าอีกที่พร้อมกัน) ไม่สำเร็จไม่เปลี่ยนอะไรและไม่บันทึก
 * คำขอที่สำเร็จแล้ว (ผู้เล่น + requestId) ส่งซ้ำได้ผลเดิม (ฝาก/ถอนใช้ชุด requestId เดียวกัน) · ผู้เล่นที่ไม่มีในฐานข้อมูล = error
 * ผูกกับ playerId เท่านั้น ไม่ดูเลเวล อาชีพ แมพ
 */
export interface StorageLedger {
  capacity?(playerId: string): import("@upclass/shared/data/capacity.ts").CapacityView;
  introduceStorage?(playerId: string): Promise<boolean>;
  accountStorage?(playerId: string): Promise<import("@upclass/shared").AccountStorageSnapshot | undefined>;
  accountStorageAccess?(playerId: string, action: import("@upclass/shared/data/storage.ts").AccountStorageAction): Promise<StorageFail | undefined>;
  /** ของในคลัง เรียงตามเลขช่อง */
  getStorage(playerId: string): Promise<StoredStack[]>;
  findStorage(playerId: string, requestId: string): Promise<StorageRecord | undefined>;
  /** ไม่มีกองนี้ในกระเป๋าของผู้เล่นนี้ = not-found · ล็อก = locked · เกินจำนวนในกอง = not-enough · ช่องไม่พอ = storage-full */
  commitDeposit(input: StorageDepositCommit): Promise<StorageRecord | StorageFail>;
  /** ช่องว่าง = not-found · เกินจำนวนในช่อง = not-enough · กระเป๋าไม่มีที่ = bag-full */
  commitWithdraw(input: StorageWithdrawCommit): Promise<StorageRecord | StorageFail>;
}

/** การบันทึกถาวรทั้งหมดของลูกทีม ข (รวมแมพล่าสุดและภารกิจตั้งแต่ฐานข้อมูลรุ่น 2 · กระเป๋าเงินและการขายรุ่น 3 · ล็อกและซื้อคืนรุ่น 4 · เติบโตรุ่น 5 · ซื้อและใช้ของรุ่น 6 · ซื้อทั้งตะกร้ารุ่น 7 · สวมถอดรุ่น 8 · คลังรุ่น 9) */
/**
 * (G10.2 แชมป์ 16 ธ.ค.) บทสอนต่อกัน: เลื่อนขั้นภารกิจและให้รางวัลของขั้นในรายการเดียว (ใช้ตาราง quest_progress / quest_events / กระเป๋าเดิม)
 * - นับเฉพาะเมื่อ progress ที่บันทึกเท่ากับ expectProgress (ขั้นปัจจุบัน) และ eventId ยังไม่เคยนับ ไม่งั้นตอบ "stale" ไม่ให้ของ
 * - กระเป๋าเต็ม = "bag-full" ย้อนทั้งรายการ (ไม่เลื่อนขั้น ไม่บันทึกเหตุการณ์) แก้แล้วทำใหม่ได้
 */
export interface QuestStepCommit {
  playerId: string;
  questId: string;
  goal: number;
  expectProgress: number;
  eventId: string;
  grant?: { coins: number; baseExp?: number; jobExp?: number; items: readonly { itemTypeId: string; qty: number }[] };
  bagRules: (itemTypeId: string) => BagRules;
}
export interface TutorialJelly { dropId: string; qty: number }
export interface TutorialLedger {
  tutorialJellyClaimed(playerId:string):Promise<boolean>;
  tutorialProgress(playerId:string):Promise<{level:number;exp:number;jobLevel:number;jobExp:number}>;
  recordTutorialJelly(playerId:string, killId:string, naturalQty:number): Promise<{consumedNatural:boolean; pending?:TutorialJelly}>;
  pendingTutorialJelly(playerId:string): Promise<TutorialJelly | undefined>;
  commitQuestStep(input: QuestStepCommit): Promise<"advanced" | "stale" | "bag-full">;
}

/** (G8.18) หักเหรียญค่าวาร์ป: หักได้ต่อเมื่อมีเหรียญพอ ตรวจและหักในคำสั่งเดียว (ไม่ติดลบ ไม่หักซ้ำจากคำขอที่ชนกัน) */
export interface WarpFee {
  chargeCoins(playerId: string, coins: number): Promise<boolean>;
  /** (G9.115) คืนค่าวาร์ปที่ไม่ได้ใช้ · refundId เดิมคืนครั้งเดียว (false = คืนไปแล้วหรือค่าไม่ถูกต้อง) */
  refundCoins?(playerId: string, refundId: string, coins: number): Promise<boolean>;
}

/** (G7.175) ใบวาปกลับเมือง */
export interface TownScrollLedger {
  /**
   * หัก 1 ใบและจด requestId ในรายการเดียว (ตารางคำขอใช้ของ item_use_requests)
   * used = requestId นี้เคยจดแล้ว: ไม่หักซ้ำ และห้องต้องไม่ออกเดินทางให้
   */
  takeTownScroll(playerId: string, requestId: string): Promise<"taken" | "used" | "none-left">;
  /** ตั๋วหมดอายุโดยไม่ได้เดินทาง: คืน 1 ใบ ครั้งเดียวต่อตั๋ว (false = คืนไปแล้ว) */
  returnTownScroll(playerId: string, ticket: string): Promise<boolean>;
}

export interface SaveBackend extends ForgeLedger, WarpFee, TownScrollLedger, SaveStore, PickupLedger, WorldStore, ShopLedger, GrowthLedger, ItemLedger, EquipLedger, StorageLedger, TutorialLedger, FriendLedger, RewardPruner, PickupPruner, CharacterDeleter {
  /** (G15.87) accounts whose character was last saved at or after this time (ms) */
  playedSince(ms: number): string[];
  readonly fashion: import("./fashion-ledger.ts").FashionLedger;
  readonly guilds: import("../guild/guild-store.ts").GuildStore;
  readonly parties: import("../party/party-store.ts").PartyStore;
  selectMainQuestLane?(input:{playerId:string;lane:string;requestId:string}):Promise<{repeated:boolean}>;
  oak?: import("../rooms/oakheart.ts").OakStore;
  readonly boosts: import("./boost-ledger.ts").BoostLedger;
  readonly battlePass: import("./battle-pass-ledger.ts").BattlePassLedger;
  readonly mailbox: import("./mailbox-ledger.ts").MailboxLedger;
  readonly bag: import("../bag/bag-ledger.ts").BagLedger;
  readonly market: import("./market-ledger.ts").MarketLedger;
  commitExchange(a: string, b: string, left: readonly ExchangeLine[], right: readonly ExchangeLine[], requestId: string, rules: (id: string) => BagRules, coins?: [number, number]): Promise<boolean>;
  /** (แชมป์ 16 ธ.ค. G1.2) ตัว SQLite ตั้งชื่อได้เสมอ */
  nameChoice: NonNullable<SaveStore["nameChoice"]>;
  chooseName: NonNullable<SaveStore["chooseName"]>;
  remakeCharacter: NonNullable<SaveStore["remakeCharacter"]>;
  remakeCardWaiting: NonNullable<SaveStore["remakeCardWaiting"]>;
  /** (G1.48) ตั้งชื่อใหม่แทนชื่อที่ไม่เหมาะสม: เปลี่ยนแค่ชื่อ ไม่ใช้การ์ด · undefined = ไม่มีตัวละครนี้ (ลบไปแล้ว) */
  renameUnfit(input: { playerId: string; name: string }): Promise<{ ok: true; name: string } | { ok: false; reason: import("@upclass/shared").NameFailReason } | undefined>;
}

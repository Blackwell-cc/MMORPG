// ร้านรับซื้อ (ขายของดรอปเป็นเงิน) · เจ้าของไฟล์: ลูกทีม ข (เพิ่ม 13 ธันวาคม 2026 รอบ 8)
// ห้องเมืองตรวจร้านกับระยะ (รู้ตำแหน่งผู้เล่น) · ที่นี่ตรวจของกับจำนวน แล้วให้ฐานข้อมูลทำรายการเดียว
//
// กันขายซ้ำ 3 ชั้น (แบบเดียวกับเก็บของ):
// 1. คำขอเดิม (ผู้เล่นเดิม + requestId เดิม) ที่ยังทำอยู่ ได้ผลเดียวกันจากงานเดียวกัน
// 2. ห้องถามผลที่บันทึกไว้ก่อนตรวจอย่างอื่น: ขายสำเร็จแล้ว = ตอบผลเดิมแม้ตอนนี้ยืนไกลร้าน
// 3. ฐานข้อมูลตรวจคำขอซ้ำ ตรวจของ หักของ เพิ่มเงิน และจดคำขอ ในรายการเดียว (ผู้เล่น + requestId ไม่ซ้ำ)
// ไม่สำเร็จไม่บันทึก (ไม่มีอะไรเปลี่ยน) ส่ง requestId เดิมซ้ำหลังแก้เหตุแล้ว (เช่นเดินเข้าใกล้) ขายได้
import type { SellFailReason } from "@upclass/shared";
import { sellPriceOf } from "@upclass/shared/data/shop.ts";
import { MAX_REQUEST_ID_LENGTH } from "../loot/rules.ts";
import type { SaleLedger, SaleRecord } from "../persistence/types.ts";

export interface SellRequest {
  requestId: string;
  playerId: string;
  npcId: string;
  itemTypeId: unknown;
  qty: unknown;
}

export interface ShopService {
  /** การขายที่สำเร็จแล้วของคำขอนี้ */
  findSale(playerId: string, requestId: string): Promise<SaleRecord | undefined>;
  /** ขายตามราคาใน SELL_PRICES · ตอบเหตุที่ขายไม่ได้ หรือการขายที่บันทึกแล้ว */
  sell(input: SellRequest): Promise<SaleRecord | Exclude<SellFailReason, "too-far" | "not-shop">>;
}

export function isRequestId(v: unknown): v is string {
  return typeof v === "string" && v.length >= 1 && v.length <= MAX_REQUEST_ID_LENGTH;
}

export function createShopService(ledger: SaleLedger): ShopService {
  const inFlight = new Map<string, ReturnType<ShopService["sell"]>>();

  async function run(input: SellRequest): ReturnType<ShopService["sell"]> {
    const { requestId, playerId, npcId, itemTypeId, qty } = input;
    const price = typeof itemTypeId === "string" ? sellPriceOf(itemTypeId) : undefined;
    if (price === undefined || typeof itemTypeId !== "string") return "not-sellable";
    if (!Number.isSafeInteger(qty) || (qty as number) < 1) return "bad-qty";
    return ledger.commitSale({ requestId, playerId, npcId, itemTypeId, qty: qty as number, unitPrice: price });
  }

  return {
    findSale: (playerId, requestId) => ledger.findSale(playerId, requestId),
    sell(input) {
      if (!isRequestId(input.requestId)) return Promise.reject(new TypeError("requestId ไม่ถูกต้อง"));
      const key = `${input.playerId}\u0000${input.requestId}`;
      const running = inFlight.get(key);
      if (running) return running;
      const job = run(input).finally(() => inFlight.delete(key));
      inFlight.set(key, job);
      return job;
    },
  };
}

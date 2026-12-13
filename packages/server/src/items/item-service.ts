// ร้านยา: ซื้อจากร้านและใช้ของ · เพิ่มโดยหัวหน้า 13 ธันวาคม 2026
// ห้องเป็นคนตรวจสิ่งที่ห้องรู้ (เมือง: ร้านกับระยะ · ทุ่ง: มีชีวิต HP คูลดาวน์) ที่นี่ตรวจของ ราคา จำนวน แล้วให้ฐานข้อมูลทำรายการเดียว
// ราคา (SHOP_STOCK) เพดานต่อคำขอ (BUY_MAX_QTY) ค่าฟื้นและคูลดาวน์ (CONSUMABLES) เป็นค่าทดลอง ยังไม่อนุมัติ
//
// กันซ้ำแบบเดียวกับร้านรับซื้อ: คำขอเดิม (ผู้เล่น + requestId) ที่ยังทำอยู่ได้งานเดียวกัน
// และฐานข้อมูลตรวจคำขอซ้ำในรายการเดียวกับการหักเงิน/หักของ (สำเร็จแล้วส่งซ้ำ = ผลเดิม แม้ปิดเปิดเซิร์ฟเวอร์)
import type { BuyFailReason } from "@upclass/shared";
import { consumableOf } from "@upclass/shared/data/consumables.ts";
import { BUY_MAX_QTY, buyPriceOf } from "@upclass/shared/data/shop.ts";
import type { LootOptions } from "../loot/loot-service.ts";
import type { BuyRecord, ItemLedger, UseRecord } from "../persistence/types.ts";
import { bagRulesOf, isRequestId } from "../shop/shop-service.ts";

/** ห้องเมืองตรวจร้านกับระยะแล้ว · itemTypeId และ qty ยังไม่ตรวจ */
export interface BuyRequest {
  requestId: string;
  playerId: string;
  npcId: string;
  itemTypeId: unknown;
  qty: unknown;
}

/** ห้องทุ่งตรวจมีชีวิต HP และคูลดาวน์แล้ว และคำนวณผลไว้ (ฟื้นเท่าไร HP หลังใช้ ใช้ได้อีกเมื่อไร) */
export interface UseRequest {
  requestId: string;
  playerId: string;
  itemTypeId: string;
  healed: number;
  hpAfter: number;
  readyAt: number;
}

export interface ItemService {
  findBuy(playerId: string, requestId: string): Promise<BuyRecord | undefined>;
  buy(input: BuyRequest): Promise<BuyRecord | Exclude<BuyFailReason, "too-far" | "not-shop">>;
  findUse(playerId: string, requestId: string): Promise<UseRecord | undefined>;
  /** ไม่ใช่ของใช้ = "not-usable" · ไม่มีของ = "none-left" */
  use(input: UseRequest): Promise<UseRecord | "not-usable" | "none-left">;
}

export interface ItemOptions {
  /** กติกากระเป๋าตอนซื้อ (ชุดเดียวกับเก็บของ: createDurableServices ส่ง options.loot มาให้) */
  bag?: LootOptions;
}

export function createItemService(ledger: ItemLedger, options: ItemOptions = {}): ItemService {
  const bagRules = bagRulesOf(options.bag);
  const buys = new Map<string, ReturnType<ItemService["buy"]>>();
  const uses = new Map<string, ReturnType<ItemService["use"]>>();

  async function runBuy(input: BuyRequest): ReturnType<ItemService["buy"]> {
    const { requestId, playerId, npcId, itemTypeId, qty } = input;
    const price = typeof itemTypeId === "string" ? buyPriceOf(npcId, itemTypeId) : undefined;
    if (price === undefined || typeof itemTypeId !== "string") return "not-for-sale";
    if (typeof qty !== "number" || !Number.isSafeInteger(qty) || qty < 1 || qty > BUY_MAX_QTY) return "bad-qty";
    return ledger.commitBuy({ requestId, playerId, npcId, itemTypeId, qty, unitPrice: price, bagRules: bagRules(itemTypeId) });
  }

  async function runUse(input: UseRequest): ReturnType<ItemService["use"]> {
    if (!consumableOf(input.itemTypeId)) return "not-usable";
    return ledger.commitUse(input);
  }

  return {
    findBuy: (playerId, requestId) => ledger.findBuy(playerId, requestId),
    buy: (input) => once(buys, input, runBuy),
    findUse: (playerId, requestId) => ledger.findUse(playerId, requestId),
    use: (input) => once(uses, input, runUse),
  };
}

/** คำขอเดิม (ผู้เล่น + requestId) ที่ยังทำอยู่ได้งานเดียวกัน · requestId ผิดรูป = error (ห้องตรวจก่อนแล้ว) */
function once<I extends { requestId: string; playerId: string }, R>(running: Map<string, Promise<R>>, input: I, run: (input: I) => Promise<R>): Promise<R> {
  if (!isRequestId(input.requestId)) return Promise.reject(new TypeError("requestId ไม่ถูกต้อง"));
  const key = `${input.playerId}\u0000${input.requestId}`;
  const found = running.get(key);
  if (found) return found;
  const job = run(input).finally(() => running.delete(key));
  running.set(key, job);
  return job;
}

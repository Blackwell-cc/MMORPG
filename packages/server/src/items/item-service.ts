import { recipeKey, WORKSHOP, WORKSHOP_NPC } from "@upclass/shared/data/workshop.ts";
// ร้านยา: ซื้อจากร้านและใช้ของ · เพิ่มโดยหัวหน้า 13 ธันวาคม 2026
// ห้องเป็นคนตรวจสิ่งที่ห้องรู้ (เมือง: ร้านกับระยะ · ทุ่ง: มีชีวิต HP คูลดาวน์) ที่นี่ตรวจของ ราคา จำนวน แล้วให้ฐานข้อมูลทำรายการเดียว
// ราคา (SHOP_STOCK) เพดานต่อคำขอ (BUY_MAX_QTY) ค่าฟื้นและคูลดาวน์ (CONSUMABLES) เป็นค่าทดลอง ยังไม่อนุมัติ
//
// กันซ้ำแบบเดียวกับร้านรับซื้อ: คำขอเดิม (ผู้เล่น + requestId) ที่ยังทำอยู่ได้งานเดียวกัน
// และฐานข้อมูลตรวจคำขอซ้ำในรายการเดียวกับการหักเงิน/หักของ (สำเร็จแล้วส่งซ้ำ = ผลเดิม แม้ปิดเปิดเซิร์ฟเวอร์)
import { BREW_MAX_QTY, type BrewPotionFailReason, type BuyCartFailReason, type BuyFailReason } from "@upclass/shared";
import { isExpansionItem } from "@upclass/shared/data/capacity.ts";
import { consumableOf } from "@upclass/shared/data/consumables.ts";
import { DEATH } from "@upclass/shared/data/death.ts";
import { BUY_MAX_QTY, buyPriceOf, shopStockOf } from "@upclass/shared/data/shop.ts";
import type { LootOptions } from "../loot/loot-service.ts";
import type { BrewRecord, BuyCartRecord, BuyRecord, ItemLedger, UseRecord } from "../persistence/types.ts";
import { bagRulesOf, isRequestId } from "../shop/shop-service.ts";

/** ห้องเมืองตรวจร้านกับระยะแล้ว · itemTypeId และ qty ยังไม่ตรวจ */
export interface BuyRequest {
  requestId: string;
  playerId: string;
  npcId: string;
  itemTypeId: unknown;
  qty: unknown;
}

/** (ร้านยารอบ 2) ซื้อทั้งตะกร้า · ห้องเมืองตรวจร้านกับระยะแล้ว · lines ยังไม่ตรวจ */
export interface BuyCartRequest {
  requestId: string;
  playerId: string;
  npcId: string;
  lines: unknown;
}

/** ซื้อทั้งตะกร้าไม่ได้ · itemTypeId = บรรทัดที่ติด (ถ้ารู้) */
export interface BuyCartRefusal {
  reason: Exclude<BuyCartFailReason, "too-far" | "not-shop">;
  itemTypeId?: string;
}

/**
 * ห้องทุ่งตรวจมีชีวิต HP และคูลดาวน์แล้ว และคำนวณผลไว้ (ฟื้นเท่าไร HP หลังใช้ ใช้ได้อีกเมื่อไร)
 * (ยา MP · ลูกทีม ข 14 ธ.ค.) ยา MP: healed = MP ที่ฟื้น · hpAfter = MP หลังใช้ (บันทึกช่องเดิม)
 */
export interface UseRequest {
  requestId: string;
  playerId: string;
  itemTypeId: string;
  healed: number;
  hpAfter: number;
  readyAt: number;
}

export interface ItemService {
  findBrew(playerId: string, requestId: string): Promise<BrewRecord | undefined>;
  brew(input: BuyRequest): Promise<BrewRecord | Exclude<BrewPotionFailReason, "too-far">>;
  findBuy(playerId: string, requestId: string): Promise<BuyRecord | undefined>;
  buy(input: BuyRequest): Promise<BuyRecord | Exclude<BuyFailReason, "too-far" | "not-shop">>;
  findUse(playerId: string, requestId: string): Promise<UseRecord | undefined>;
  /** ไม่ใช่ของใช้ = "not-usable" · ไม่มีของ = "none-left" */
  use(input: UseRequest): Promise<UseRecord | "not-usable" | "none-left">;
  /** (G3.7) หักหยาดรุ่งอรุณ 1 ชิ้นตอนลุก · ตารางคำขอเดียวกับ use (requestId เดิม = ผลเดิม) · ห้องตรวจว่าล้มอยู่แล้ว */
  revive(input: Omit<UseRequest, "itemTypeId">): Promise<UseRecord | "none-left">;
  findBuyCart(playerId: string, requestId: string): Promise<BuyCartRecord | undefined>;
  /** (ร้านยารอบ 2) ทั้งตะกร้าในรายการเดียว ได้ครบหรือไม่ได้เลย */
  buyCart(input: BuyCartRequest): Promise<BuyCartRecord | BuyCartRefusal>;
}

export interface ItemOptions {
  /** กติกากระเป๋าตอนซื้อ (ชุดเดียวกับเก็บของ: createDurableServices ส่ง options.loot มาให้) */
  bag?: LootOptions;
}

export function createItemService(ledger: ItemLedger, options: ItemOptions = {}): ItemService {
  const bagRules = bagRulesOf(options.bag);
  const buys = new Map<string, ReturnType<ItemService["buy"]>>();
  const uses = new Map<string, ReturnType<ItemService["use"]>>();
  const revives = new Map<string, ReturnType<ItemService["revive"]>>();
  const carts = new Map<string, ReturnType<ItemService["buyCart"]>>();

  const brews = new Map<string, ReturnType<ItemService["brew"]>>();

  async function runBrew(input: BuyRequest): ReturnType<ItemService["brew"]> {
    const { requestId, playerId, npcId, itemTypeId, qty } = input;
    if (npcId !== WORKSHOP_NPC) return "not-shop";
    const recipe = WORKSHOP.find((entry) => recipeKey(entry) === itemTypeId);
    if (!recipe) return "unknown-recipe";
    if (typeof qty !== "number" || !Number.isSafeInteger(qty) || qty < 1 || qty > (recipe.fee!==undefined?1:BREW_MAX_QTY)) return "bad-qty";
    return ledger.commitBrew({ requestId, playerId, itemTypeId: recipe.itemTypeId,
      ingredients: recipe.ingredients, qty, bagRules: bagRules(recipe.itemTypeId) });
  }

  async function runBuy(input: BuyRequest): ReturnType<ItemService["buy"]> {
    const { requestId, playerId, npcId, itemTypeId, qty } = input;
    const price = typeof itemTypeId === "string" ? buyPriceOf(npcId, itemTypeId) : undefined;
    if (price === undefined || typeof itemTypeId !== "string") return "not-for-sale";
    if (typeof qty !== "number" || !Number.isSafeInteger(qty) || qty < 1 || qty > BUY_MAX_QTY) return "bad-qty";
    return ledger.commitBuy({ requestId, playerId, npcId, itemTypeId, qty, unitPrice: price, bagRules: bagRules(itemTypeId) });
  }

  /**
   * ตรวจรูปตะกร้าตามลำดับ: เป็นรายการ → ไม่ว่าง → ไม่เกินจำนวนสินค้าของร้าน (ร้านไม่มีสินค้า = not-for-sale ที่บรรทัดแรก)
   * → ทีละบรรทัด: เป็น object มีชนิด → ร้านขายชนิดนี้ → จำนวนเต็ม 1 ถึง BUY_MAX_QTY → ชนิดไม่ซ้ำบรรทัดก่อน
   */
  async function runCart(input: BuyCartRequest): ReturnType<ItemService["buyCart"]> {
    const { lines: raw, npcId } = input;
    const stock = shopStockOf(npcId);
    if (!Array.isArray(raw)) return { reason: "bad-cart" };
    if (raw.length === 0) return { reason: "empty-cart" };
    if (stock.length > 0 && raw.length > stock.length) return { reason: "too-many-lines" };
    const lines: { itemTypeId: string; qty: number; price: number }[] = [];
    for (const item of raw as unknown[]) {
      if (typeof item !== "object" || item === null || Array.isArray(item)) return { reason: "bad-cart" };
      const { itemTypeId, qty } = item as Record<string, unknown>;
      if (typeof itemTypeId !== "string" || !isRequestId(itemTypeId)) return { reason: "bad-cart" };
      const price = buyPriceOf(npcId, itemTypeId);
      if (price === undefined) return { reason: "not-for-sale", itemTypeId };
      if (typeof qty !== "number" || !Number.isSafeInteger(qty) || qty < 1 || qty > BUY_MAX_QTY) return { reason: "bad-qty", itemTypeId };
      if (lines.some((l) => l.itemTypeId === itemTypeId)) return { reason: "duplicate-item", itemTypeId };
      lines.push({ itemTypeId, qty, price });
    }
    const outcome = await ledger.commitBuyCart({ requestId: input.requestId, playerId: input.playerId, npcId, lines, bagRules });
    return outcome;
  }

  async function runUse(input: UseRequest): ReturnType<ItemService["use"]> {
    if (!isExpansionItem(input.itemTypeId) && !consumableOf(input.itemTypeId)) return "not-usable";
    return ledger.commitUse(input);
  }

  return {
    findBuy: (playerId, requestId) => ledger.findBuy(playerId, requestId),
    buy: (input) => once(buys, input, runBuy),
    findUse: (playerId, requestId) => ledger.findUse(playerId, requestId),
    use: (input) => once(uses, input, runUse),
    revive: (input) => once(revives, input, (i) => ledger.commitUse({ ...i, itemTypeId: DEATH.item })),
    findBuyCart: (playerId, requestId) => ledger.findBuyCart(playerId, requestId),
    buyCart: (input) => once(carts, input, runCart),
    findBrew: (playerId, requestId) => ledger.findBrew(playerId, requestId),
    brew: (input) => once(brews, input, runBrew),
  };
}

/** คำขอเดิม (ผู้เล่น + requestId) ที่ยังทำอยู่ได้งานเดียวกัน · requestId ผิดรูป = error (ห้องตรวจก่อนแล้ว) */
export function once<I extends { requestId: string; playerId: string }, R>(running: Map<string, Promise<R>>, input: I, run: (input: I) => Promise<R>): Promise<R> {
  if (!isRequestId(input.requestId)) return Promise.reject(new TypeError("requestId ไม่ถูกต้อง"));
  const key = `${input.playerId}\u0000${input.requestId}`;
  const found = running.get(key);
  if (found) return found;
  const job = run(input).finally(() => running.delete(key));
  running.set(key, job);
  return job;
}

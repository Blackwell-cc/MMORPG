// ร้านรับซื้อ (ขายของดรอปเป็นเงิน) · เจ้าของไฟล์: ลูกทีม ข (เพิ่ม 13 ธันวาคม 2026 รอบ 8)
// ห้องเมืองตรวจร้านกับระยะ (รู้ตำแหน่งผู้เล่น) · ที่นี่ตรวจของกับจำนวน แล้วให้ฐานข้อมูลทำรายการเดียว
//
// กันขายซ้ำ 3 ชั้น (แบบเดียวกับเก็บของ):
// 1. คำขอเดิม (ผู้เล่นเดิม + requestId เดิม) ที่ยังทำอยู่ ได้ผลเดียวกันจากงานเดียวกัน
// 2. ห้องถามผลที่บันทึกไว้ก่อนตรวจอย่างอื่น: ขายสำเร็จแล้ว = ตอบผลเดิมแม้ตอนนี้ยืนไกลร้าน
// 3. ฐานข้อมูลตรวจคำขอซ้ำ ตรวจของ หักของ เพิ่มเงิน และจดคำขอ ในรายการเดียว (ผู้เล่น + requestId ไม่ซ้ำ)
// ไม่สำเร็จไม่บันทึก (ไม่มีอะไรเปลี่ยน) ส่ง requestId เดิมซ้ำหลังแก้เหตุแล้ว (เช่นเดินเข้าใกล้) ขายได้
//
// (รอบ 10 ร้าน D2) ล็อกกอง · ขายทั้งตะกร้า (ระบุกอง) · ซื้อคืน · กติกาเดียวกัน: ที่นี่ตรวจรูปคำขอ (บรรทัด จำนวน ซ้ำ เพดาน)
// แล้วฐานข้อมูลตรวจของจริง (กองของใคร ล็อกไหม พอไหม เงินพอไหม กระเป๋ามีที่ไหม) และเขียนทั้งหมดในรายการเดียว
// กติกาซื้อคืน (จำนวนรายการ อายุ ราคา) มาจาก BUYBACK_RULES ใน shared/data/shop.ts (ข้อเสนอ รอเจ้าของ)
import type {
  BuybackEntry,
  BuybackFailReason,
  LockFailReason,
  SellCartFailReason,
  SellFailReason,
} from "@upclass/shared";
import { BUYBACK_MAX_LINES, BUYBACK_RULES, SELL_CART_MAX_LINES, sellPriceAt } from "@upclass/shared/data/shop.ts";
import { itemStackCap, type LootOptions } from "../loot/loot-service.ts";
import { BAG_MAX_STACKS, MAX_REQUEST_ID_LENGTH } from "../loot/rules.ts";
import { WALLET_STACK_ID } from "../persistence/sqlite-backend.ts";
import type {
  BagRules,
  BuybackRecord,
  CartSaleRecord,
  SaleRecord,
  ShopLedger,
} from "../persistence/types.ts";

export interface SellRequest {
  requestId: string;
  playerId: string;
  npcId: string;
  itemTypeId: unknown;
  qty: unknown;
}

/** (รอบ 10) ล็อก/ปลดล็อก · stackId และ locked ยังไม่ตรวจ */
export interface LockRequest {
  requestId: string;
  playerId: string;
  stackId: unknown;
  locked: unknown;
}

/** (รอบ 10) ขายทั้งตะกร้า · ห้องตรวจร้านกับระยะแล้ว · lines ยังไม่ตรวจ */
export interface SellCartRequest {
  requestId: string;
  playerId: string;
  npcId: string;
  lines: unknown;
}

/** (รอบ 10) ซื้อคืน · ห้องตรวจร้านกับระยะแล้ว · lines ยังไม่ตรวจ */
export interface BuybackRequest {
  requestId: string;
  playerId: string;
  npcId: string;
  lines: unknown;
}

/** เหตุที่ขายตะกร้าไม่ได้ (ไม่รวมร้านกับระยะที่ห้องตรวจ) · stackId = บรรทัดที่ติด */
export interface CartRefusal {
  reason: Exclude<SellCartFailReason, "too-far" | "not-shop">;
  stackId?: string;
}

/** เหตุที่ซื้อคืนไม่ได้ (ไม่รวมร้านกับระยะที่ห้องตรวจ) · entryId = บรรทัดที่ติด */
export interface BuybackRefusal {
  reason: Exclude<BuybackFailReason, "too-far" | "not-shop">;
  entryId?: string;
}

export interface ShopService {
  /** การขายที่สำเร็จแล้วของคำขอนี้ */
  findSale(playerId: string, requestId: string): Promise<SaleRecord | undefined>;
  /** ขายตามราคาใน SELL_PRICES · ตอบเหตุที่ขายไม่ได้ หรือการขายที่บันทึกแล้ว · (รอบ 10) ข้ามกองที่ล็อก และเพิ่มรายการซื้อคืน */
  sell(input: SellRequest): Promise<SaleRecord | Exclude<SellFailReason, "too-far" | "not-shop">>;
  /** (รอบ 10) ล็อก/ปลดล็อกกอง · "ok" = กองอยู่ในสถานะที่ขอแล้ว */
  lock(input: LockRequest): Promise<"ok" | LockFailReason>;
  /** (รอบ 10) ผลขายที่สำเร็จแล้วของคำขอนี้ในรูปตะกร้า (requestId ชุดเดียวกับ sell) */
  findCartSale(playerId: string, requestId: string): Promise<CartSaleRecord | undefined>;
  /** (รอบ 10) ขายทั้งตะกร้าหรือไม่ขายเลย */
  sellCart(input: SellCartRequest): Promise<CartSaleRecord | CartRefusal>;
  /** (รอบ 10) ผลซื้อคืนที่สำเร็จแล้วของคำขอนี้ */
  findBuyback(playerId: string, requestId: string): Promise<BuybackRecord | undefined>;
  /** (รอบ 10) ซื้อคืนทั้งตะกร้าหรือไม่ซื้อเลย */
  buyback(input: BuybackRequest): Promise<BuybackRecord | BuybackRefusal>;
  /** (รอบ 10) รายการที่ซื้อคืนได้ตอนนี้ ใหม่สุดก่อน */
  listBuyback(playerId: string): Promise<BuybackEntry[]>;
}

/** (รอบ 10) ตัวเลือกของร้าน · ไม่ใส่ = ค่าในเกม */
export interface ShopOptions {
  /** นาฬิกาเซิร์ฟเวอร์ (ms) ของเวลาซื้อคืน ค่าเริ่มต้น Date.now (ทดสอบใส่นาฬิกาเดินเองได้) */
  clock?: () => number;
  /** กติกาซื้อคืน ค่าเริ่มต้น BUYBACK_RULES (ข้อเสนอ) */
  buyback?: { maxEntries: number; windowMs: number };
  /** กติกากระเป๋าตอนซื้อคืน (ชุดเดียวกับเก็บของ: createDurableServices ส่ง options.loot มาให้) */
  bag?: LootOptions;
}

export function isRequestId(v: unknown): v is string {
  return typeof v === "string" && v.length >= 1 && v.length <= MAX_REQUEST_ID_LENGTH;
}

export function createShopService(ledger: ShopLedger, options: ShopOptions = {}): ShopService {
  const inFlight = new Map<string, ReturnType<ShopService["sell"]>>();
  const clock = options.clock ?? Date.now;
  const rules = options.buyback ?? { maxEntries: BUYBACK_RULES.maxEntries, windowMs: BUYBACK_RULES.windowMs };
  const window = () => ({ now: clock(), maxEntries: rules.maxEntries, windowMs: rules.windowMs });
  const bagRules = bagRulesOf(options.bag);
  const carts = new Map<string, Promise<CartSaleRecord | CartRefusal>>();
  const buybacks = new Map<string, Promise<BuybackRecord | BuybackRefusal>>();

  async function runCart(input: SellCartRequest): Promise<CartSaleRecord | CartRefusal> {
    const parsed = parseLines(input.lines, "stackId", SELL_CART_MAX_LINES);
    if ("reason" in parsed) {
      const reason = parsed.reason === "duplicate" ? "duplicate-stack" : parsed.reason;
      return parsed.id === undefined ? { reason } : { reason, stackId: parsed.id };
    }
    const outcome = await ledger.commitSellCart({
      requestId: input.requestId,
      playerId: input.playerId,
      npcId: input.npcId,
      lines: parsed.lines.map(({ id, qty }) => ({ stackId: id, qty })),
      // (ร้านยารอบ 2 · หัวหน้า) ราคาตามร้านที่ขาย: แม่ค้าน้ำยารับเฉพาะยา
      priceOf: (itemTypeId) => sellPriceAt(input.npcId, itemTypeId),
      buyback: window(),
    });
    return "sold" in outcome ? outcome : { reason: outcome.reason, stackId: outcome.stackId };
  }

  async function runBuyback(input: BuybackRequest): Promise<BuybackRecord | BuybackRefusal> {
    const parsed = parseLines(input.lines, "entryId", BUYBACK_MAX_LINES);
    if ("reason" in parsed) {
      const reason = parsed.reason === "duplicate" ? "duplicate-entry" : parsed.reason;
      return parsed.id === undefined ? { reason } : { reason, entryId: parsed.id };
    }
    const outcome = await ledger.commitBuyback({
      requestId: input.requestId,
      playerId: input.playerId,
      npcId: input.npcId,
      lines: parsed.lines.map(({ id, qty }) => ({ entryId: id, qty })),
      now: clock(),
      bagRules,
    });
    return outcome;
  }

  async function run(input: SellRequest): ReturnType<ShopService["sell"]> {
    const { requestId, playerId, npcId, itemTypeId, qty } = input;
    const price = typeof itemTypeId === "string" ? sellPriceAt(npcId, itemTypeId) : undefined;
    if (price === undefined || typeof itemTypeId !== "string") return "not-sellable";
    if (!Number.isSafeInteger(qty) || (qty as number) < 1) return "bad-qty";
    return ledger.commitSale({ requestId, playerId, npcId, itemTypeId, qty: qty as number, unitPrice: price, buyback: window() });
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
    async lock(input) {
      if (!isRequestId(input.requestId)) throw new TypeError("requestId ไม่ถูกต้อง");
      const { stackId, locked } = input;
      if (!isRequestId(stackId) || typeof locked !== "boolean") return "bad-request";
      if (stackId === WALLET_STACK_ID) return "not-lockable";
      return ledger.setLocked(input.playerId, stackId, locked);
    },
    findCartSale: (playerId, requestId) => ledger.findCartSale(playerId, requestId),
    sellCart: (input) => once(carts, input, runCart),
    findBuyback: (playerId, requestId) => ledger.findBuyback(playerId, requestId),
    buyback: (input) => once(buybacks, input, runBuyback),
    listBuyback: (playerId) => ledger.listBuyback(playerId, clock(), rules.maxEntries),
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

type LineProblem = "bad-cart" | "empty-cart" | "too-many-lines" | "bad-qty" | "duplicate";

/**
 * ตรวจรูปบรรทัดของตะกร้า (ขายหรือซื้อคืน) ตามลำดับ: เป็นรายการ → ไม่ว่าง → ไม่เกินเพดาน
 * → ทีละบรรทัด: เป็น object มีรหัส (ข้อความ 1–128 ตัว) → จำนวนเต็มตั้งแต่ 1 → รหัสไม่ซ้ำบรรทัดก่อน · id = บรรทัดที่ติด
 */
function parseLines(raw: unknown, key: "stackId" | "entryId", maxLines: number):
  | { lines: { id: string; qty: number }[] }
  | { reason: LineProblem; id?: string } {
  if (!Array.isArray(raw)) return { reason: "bad-cart" };
  if (raw.length === 0) return { reason: "empty-cart" };
  if (raw.length > maxLines) return { reason: "too-many-lines" };
  const lines: { id: string; qty: number }[] = [];
  const seen = new Set<string>();
  for (const item of raw as unknown[]) {
    if (typeof item !== "object" || item === null || Array.isArray(item)) return { reason: "bad-cart" };
    const id = (item as Record<string, unknown>)[key];
    const qty = (item as Record<string, unknown>)["qty"];
    if (!isRequestId(id)) return { reason: "bad-cart" };
    if (typeof qty !== "number" || !Number.isSafeInteger(qty) || qty < 1) return { reason: "bad-qty", id };
    if (seen.has(id)) return { reason: "duplicate", id };
    seen.add(id);
    lines.push({ id, qty });
  }
  return { lines };
}

/** กติกากระเป๋าตอนซื้อคืน (ค่าเริ่มต้นเดียวกับเก็บของ) */
export function bagRulesOf(bag: LootOptions = {}): (itemTypeId: string) => BagRules {
  const maxBagStacks = bag.maxBagStacks ?? BAG_MAX_STACKS;
  const cap = bag.maxStackQty;
  const maxStackQty = typeof cap === "number" ? () => cap : (cap ?? itemStackCap);
  const isStackable = bag.isStackable ?? (() => true);
  return (itemTypeId) => ({ maxBagStacks, maxStackQty: maxStackQty(itemTypeId), stackable: isStackable(itemTypeId), maxWeight: bag.maxBagWeight });
}

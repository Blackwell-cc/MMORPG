import { equipmentOf } from "./data/equipment.ts";
import { ITEM_TYPES, itemGrade, type ItemGrade } from "./data/items.ts";
import { boostOf } from "./boosts.ts";
import type { ItemStack } from "./services.ts";

export const MARKET_LIMIT = 5;
export const MARKET_TAX = 5;
export const MARKET_MAX_PRICE = 1_000_000_000;
export const MARKET_PAGE_SIZE = 20;
export const MARKET_CATEGORIES = ["all", "weapon", "gear", "use", "material", "special"] as const;
export type MarketCategory = typeof MARKET_CATEGORIES[number];
export const MARKET_TIERS = ["common", "uncommon", "rare", "epic", "legendary"] as const;
export type MarketFilter = {
  query: string; category: MarketCategory; tier: ItemGrade | "all";
  minLevel: number; maxLevel: number; sort: "price" | "price-desc" | "new"; page: number;
};
export const MARKET_DEFAULT_FILTER: MarketFilter = { query: "", category: "all", tier: "all", minLevel: 0, maxLevel: 0, sort: "price", page: 1 };
export type MarketItem = Pick<ItemStack, "itemTypeId" | "qty" | "quality" | "forgeLevel">;
export interface MarketListing extends MarketItem {
  id: string; sellerName: string; sellerAvatar?: string; own: boolean; unitPrice: number; createdAt: number;
}
export interface MarketHistory extends MarketItem {
  id: string; side: "buy" | "sell"; unitPrice: number; total: number; tax: number; at: number; otherName: string;
}
export type MarketAction = { action: "list"; filter: MarketFilter } | (
  { requestId: string; filter: MarketFilter } & (
    { action: "sell"; stackId: string; qty: number; unitPrice: number } |
    { action: "buy"; id: string; qty: number; unitPrice: number } |
    { action: "cancel"; id: string }
  )
);
export type MarketResult = "listed" | "bought" | "cancelled" | "limit" | "unavailable" | "invalid-item" | "invalid-price" | "not-found" | "insufficient-coins" | "bag-full" | "own-listing" | "stale";
export interface MarketState {
  filter: MarketFilter; pages: number; total: number; listings: MarketListing[]; own: MarketListing[];
  bag: (ItemStack & { sellable: boolean })[]; wallet: number; activeCount: number; history: MarketHistory[];
  result?: { requestId: string; status: MarketResult };
}

export function marketCategory(id: string): Exclude<MarketCategory, "all"> {
  const eq = equipmentOf(id);
  if (eq) return eq.slot === "right-hand" ? "weapon" : "gear";
  if (boostOf(id) || /^(ticket|service)\./.test(id)) return "special";
  if (/^(potion|use|food|revive)\./.test(id)) return "use";
  if (/^(ring|offhand|gear|armor|equip|hat|top|bottom)\./.test(id)) return "gear";
  return "material";
}
export const marketLevel = (id: string) => equipmentOf(id)?.minLevel ?? 0;
export const marketTier = (item: MarketItem): ItemGrade => item.quality?.grade ?? itemGrade(item.itemTypeId);
export const marketName = (id: string) => ITEM_TYPES[id]?.name ?? id;
export function marketTax(total: number): number { return Math.floor(total * MARKET_TAX / 100); }
/**
 * (G14.17) ภาษีของการซื้อ 1 ครั้ง เมื่อรายการนี้ขายไปแล้ว sold ชิ้น · ทุกครั้งรวมกัน = marketTax ของทั้งกอง
 * เดิมปัดลงทุกครั้ง: ซื้อทีละชิ้นของราคาไม่เกิน 19 ไม่เสียภาษีเลย และยอดสุทธิไม่ตรงกับที่ผู้ขายเห็นตอนตั้งราคา
 */
export function marketTaxPart(unitPrice: number, sold: number, qty: number): number {
  return marketTax((sold + qty) * unitPrice) - marketTax(sold * unitPrice);
}
export function normalizeMarketFilter(raw: unknown): MarketFilter {
  const v = (raw && typeof raw === "object" ? raw : {}) as Partial<MarketFilter>;
  const level = (n: unknown) => typeof n === "number" && Number.isInteger(n) ? Math.max(0, Math.min(999, n)) : 0;
  const minLevel = level(v.minLevel), maxLevel = level(v.maxLevel);
  return {
    query: typeof v.query === "string" ? v.query.trim().slice(0, 80) : "",
    category: MARKET_CATEGORIES.includes(v.category!) ? v.category! : "all",
    tier: MARKET_TIERS.includes(v.tier as ItemGrade) ? v.tier as ItemGrade : "all",
    minLevel, maxLevel: maxLevel && maxLevel < minLevel ? minLevel : maxLevel,
    sort: v.sort === "new" || v.sort === "price-desc" ? v.sort : "price",
    page: typeof v.page === "number" && Number.isSafeInteger(v.page) ? Math.max(1, Math.min(100000, v.page)) : 1,
  };
}

// ร้านค้า D2: ตะกร้า ของในแค็ตตาล็อก เลือกอัตโนมัติ ตัวกรอง · เจ้าของไฟล์: ลูกทีม ค (รอบ 11 · 13 ธ.ค.)
// คำนวณเพื่อแสดงและจัดคำขออย่างเดียว · ราคาจริง เงินจริง และของที่ขายได้จริงมาจากเซิร์ฟเวอร์เสมอ
// ตะกร้าขายเก็บตาม stackId (ไม่รวมกองตามชนิด: เซิร์ฟเวอร์ไม่เลือกกองให้ กองที่ล็อกต้องไม่ถูกตัด)
// ตะกร้าซื้อคืนเก็บตาม entryId · ตะกร้าซื้อเก็บตาม itemTypeId (ร้านยังไม่มีสินค้า = ว่างเสมอ)

import { equipmentOf } from "@upclass/shared/data/equipment.ts";
import { bagFitCount, itemWeight } from "@upclass/shared/rules/bag-weight.ts";

export type ShopTab = "buy" | "sell" | "buyback";
export type ItemCategory = "use" | "weapon" | "gear" | "material";
export type CategoryFilter = "all" | ItemCategory;
export const CATEGORIES: readonly ItemCategory[] = ["use", "weapon", "gear", "material"];

/**
 * หมวดของไอเทมจากคำนำหน้ารหัส (ITEM_TYPES ยังไม่มีหมวด) · mat. = วัตถุดิบ · use./potion./food./revive./ticket. = ของใช้
 * weapon. = อาวุธ · gear./armor./equip. = อุปกรณ์ · ไม่รู้จัก = วัตถุดิบ (ของดรอป)
 */
export function categoryOf(itemTypeId: string): ItemCategory {
  const prefix = itemTypeId.split(".")[0] ?? "";
  // (G7.119) ตั๋ว (ticket.skill-reset ตั๋วคืนวิชา) ใช้ได้ = ของใช้ ไม่ใช่วัตถุดิบ
  if (prefix === "use" || prefix === "potion" || prefix === "food" || prefix === "revive" || prefix === "ticket" || prefix === "service") return "use";
  // (G8.41) ของสวมใส่จากแมพฟาร์มใช้รหัส hw- fs- wt- … ไม่มีคำนำหน้าหมวด เดิมจึงนับเป็นวัตถุดิบ ปนกันในหน้าขาย
  // และ "เลือกอัตโนมัติ" หมวดวัตถุดิบหยิบไปขายด้วย · ถามตารางอุปกรณ์จริงก่อนดูคำนำหน้า
  const worn = equipmentOf(itemTypeId);
  if (worn) return worn.slot === "right-hand" ? "weapon" : "gear";
  if (prefix === "weapon") return "weapon";
  if (["offhand", "hat", "top", "bottom", "ring"].includes(prefix) || prefix === "gear" || prefix === "armor" || prefix === "equip") return "gear";
  return "material";
}

/** สิ่งที่หยิบใส่ตะกร้าได้ 1 อย่าง: กองในกระเป๋า (ขาย) รายการที่เพิ่งขาย (ซื้อคืน) หรือสินค้า (ซื้อ) */
export interface CartSource {
  /** stackId / entryId / itemTypeId ตามแท็บ */
  key: string;
  itemTypeId: string;
  name: string;
  /** จำนวนสูงสุดที่ใส่ตะกร้าได้ (จำนวนในกอง / จำนวนที่ยังซื้อคืนได้ / ไม่จำกัด = 99) */
  max: number;
  /** ราคาต่อชิ้นจากเซิร์ฟเวอร์ · undefined = ร้านไม่รับ */
  price: number | undefined;
  locked: boolean;
  /** ลำดับในร้าน (ลำดับที่เซิร์ฟเวอร์ส่ง) */
  order: number;
  /** ซื้อคืน: เวลาเซิร์ฟเวอร์ที่ขาย (ใหม่สุดก่อน) */
  soldAt?: number;
}

export interface BagStackLike {
  stackId: string;
  itemTypeId?: string;
  name: string;
  qty: number;
  locked?: boolean;
}

/** (G8.41) ลำดับหมวดในแท็บขาย: วัตถุดิบก่อน แล้วของใช้ · อาวุธและอุปกรณ์ท้ายสุด ไม่ให้เผลอขาย */
const SELL_FIRST: readonly ItemCategory[] = ["material", "use", "gear", "weapon"];

/** แท็บขาย: ทุกกองที่ร้านรับซื้อ (กองละการ์ด รวมกองที่ล็อกซึ่งแสดงเป็นล็อก) เรียงตามลำดับราคาที่ร้านส่ง แล้วตามลำดับในกระเป๋า */
export function sellSources(bag: readonly BagStackLike[], offers: readonly { itemTypeId: string; price: number }[], coinTypeId: string): CartSource[] {
  const rank = new Map<string, { price: number; at: number }>();
  offers.forEach((o, at) => {
    if (!rank.has(o.itemTypeId) && o.itemTypeId !== coinTypeId) rank.set(o.itemTypeId, { price: o.price, at });
  });
  const out: CartSource[] = [];
  bag.forEach((s, i) => {
    if (!s.itemTypeId || s.itemTypeId === coinTypeId || s.qty <= 0) return;
    const r = rank.get(s.itemTypeId);
    if (!r) return;
    out.push({ key: s.stackId, itemTypeId: s.itemTypeId, name: s.name, max: Math.floor(s.qty), price: r.price, locked: s.locked === true, order: SELL_FIRST.indexOf(categoryOf(s.itemTypeId)) * 100_000_000 + r.at * 10_000 + i });
  });
  return out.sort((a, b) => a.order - b.order);
}

/** แท็บซื้อคืน: รายการจากเซิร์ฟเวอร์ (ใหม่สุดก่อน) ที่ยังซื้อคืนได้และยังไม่หมดเวลา */
export function buybackSources(
  entries: readonly { forgeLevel?: number; entryId: string; itemTypeId: string; qty: number; price: number; soldAt: number; expiresAt: number }[],
  nameOf: (itemTypeId: string) => string,
  serverNow?: number,
): CartSource[] {
  return entries
    .filter((e) => e.qty > 0 && (serverNow === undefined || e.expiresAt > serverNow))
    .map((e, i) => ({ key: e.entryId, itemTypeId: e.itemTypeId, name: nameOf(e.itemTypeId) + (e.forgeLevel ? " +" + e.forgeLevel : ""), max: Math.floor(e.qty), price: e.price, locked: false, order: i, soldAt: e.soldAt }));
}

/** แท็บซื้อ: สินค้าของร้าน (ร้านยังไม่มีสินค้า = ว่าง) */
export function buySources(stock: readonly { itemTypeId: string; price: number }[], nameOf: (itemTypeId: string) => string, maxStack: (itemTypeId: string) => number): CartSource[] {
  const seen = new Set<string>();
  const out: CartSource[] = [];
  stock.forEach((s, i) => {
    if (seen.has(s.itemTypeId)) return;
    seen.add(s.itemTypeId);
    out.push({ key: s.itemTypeId, itemTypeId: s.itemTypeId, name: nameOf(s.itemTypeId), max: Math.max(1, maxStack(s.itemTypeId)), price: s.price, locked: false, order: i });
  });
  return out;
}

/**
 * จำนวนสูงสุดต่อบรรทัดในตะกร้าซื้อ: (G7.3) เท่าที่น้ำหนักกระเป๋ายังรับได้ (fits) ของซ้อนกองได้ไม่เกินกองสูงสุด และไม่เกินที่เซิร์ฟเวอร์รับต่อบรรทัด
 * เซิร์ฟเวอร์ตัดสินจริงและปฏิเสธ bag-full ทั้งตะกร้าถ้าไม่พอ
 */
export function buyLineMax(maxStack: number, fits: number, serverLineMax: number): number {
  const cap = maxStack > 1 ? Math.min(maxStack, fits) : fits;
  return Math.max(1, Math.min(Math.floor(cap), serverLineMax));
}

/** (G7.3) ซื้อชนิดนี้ได้อีกกี่ชิ้น: ความจุ − ของในกระเป๋า − ของชนิดอื่นที่อยู่ในตะกร้าซื้อแล้ว */
export function buyFits(bagUsed: number, capacity: number, cart: Cart, itemTypeId: string): number {
  let used = bagUsed;
  for (const [id, qty] of cart) if (id !== itemTypeId) used += itemWeight(id) * qty;
  return bagFitCount(used, capacity, itemTypeId);
}

/** ใส่ตะกร้าได้ไหม: ร้านบอกราคา ไม่ล็อก มีของ */
export function cartable(src: CartSource): boolean {
  return src.price !== undefined && !src.locked && src.max >= 1;
}

export type Cart = ReadonlyMap<string, number>;

/** ตั้งจำนวนของบรรทัด (บีบให้อยู่ 1..max) · ใส่ไม่ได้ = เอาออก · ลำดับบรรทัดเดิมคงที่ บรรทัดใหม่ต่อท้าย */
export function setQty(cart: Cart, src: CartSource, qty: number): Map<string, number> {
  const next = new Map(cart);
  if (!cartable(src) || !Number.isFinite(qty)) {
    next.delete(src.key);
    return next;
  }
  next.set(src.key, Math.min(src.max, Math.max(1, Math.floor(qty))));
  return next;
}

/** เพิ่มทั้งกอง (คลิกขวา ลาก หรือคลิกการ์ด) */
export function addAll(cart: Cart, src: CartSource): Map<string, number> {
  return setQty(cart, src, src.max);
}

/** มีในตะกร้า = เอาออก · ไม่มี = ใส่ทั้งกอง */
export function toggle(cart: Cart, src: CartSource): Map<string, number> {
  if (cart.has(src.key)) return remove(cart, src.key);
  return addAll(cart, src);
}

export function remove(cart: Cart, key: string): Map<string, number> {
  const next = new Map(cart);
  next.delete(key);
  return next;
}

/**
 * ตะกร้าหลังกระเป๋า/รายการเปลี่ยน (ตามที่เซิร์ฟเวอร์ยืนยัน): บรรทัดที่ไม่มีแล้ว ล็อกแล้ว หรือร้านไม่รับ = เอาออก
 * จำนวนเกินที่มี = ลดลงเท่าที่มี
 */
export function reconcile(cart: Cart, sources: readonly CartSource[]): Map<string, number> {
  const by = new Map(sources.map((s) => [s.key, s]));
  const next = new Map<string, number>();
  for (const [key, qty] of cart) {
    const s = by.get(key);
    if (!s || !cartable(s)) continue;
    next.set(key, Math.min(s.max, Math.max(1, qty)));
  }
  return next;
}

export interface CartTotals {
  /** จำนวนรายการ */
  lines: number;
  /** จำนวนชิ้นรวม */
  items: number;
  /** ยอดเงินรวม (ไม่นับบรรทัดที่ล็อกหรือไม่มีราคา) */
  total: number;
}

export function cartTotals(cart: Cart, sources: readonly CartSource[]): CartTotals {
  const by = new Map(sources.map((s) => [s.key, s]));
  let lines = 0;
  let items = 0;
  let total = 0;
  for (const [key, qty] of cart) {
    const s = by.get(key);
    if (!s || !cartable(s)) continue;
    lines += 1;
    items += qty;
    total += qty * (s.price ?? 0);
  }
  return { lines, items, total };
}

/** เงินหลังทำรายการ (แสดงเท่านั้น ยอดจริงมาจากกระเป๋าที่เซิร์ฟเวอร์ส่งกลับ) · ไม่รู้ยอดเงิน = undefined */
export function balanceAfter(tab: ShopTab, wallet: number | undefined, total: number): number | undefined {
  if (wallet === undefined) return undefined;
  return tab === "sell" ? wallet + total : wallet - total;
}

/** บรรทัดสำหรับคำขอ (ลำดับตามตะกร้า ข้ามบรรทัดที่ใส่ไม่ได้) */
export function cartRequestLines(cart: Cart, sources: readonly CartSource[]): Array<{ key: string; qty: number }> {
  const by = new Map(sources.map((s) => [s.key, s]));
  const out: Array<{ key: string; qty: number }> = [];
  for (const [key, qty] of cart) {
    const s = by.get(key);
    if (s && cartable(s) && qty >= 1) out.push({ key, qty: Math.min(qty, s.max) });
  }
  return out;
}

// ---------- เลือกอัตโนมัติ ----------

/** เงื่อนไขของผู้เล่น (เก็บในเครื่องนี้) · หมวดที่ให้เลือก และเก็บไว้ชนิดละกี่ชิ้น */
export interface AutoRule {
  categories: ItemCategory[];
  keep: number;
}

export const AUTO_RULE_KEY = "upclass.shopAuto";
export const AUTO_DEFAULT: AutoRule = { categories: ["material"], keep: 0 };
export const AUTO_KEEP_MAX = 999;

/** อ่านเงื่อนไขที่เก็บไว้ อ่านไม่ได้ = ค่าเริ่ม (วัตถุดิบ ไม่เก็บไว้) */
export function parseAutoRule(raw: string | null | undefined): AutoRule {
  if (!raw) return { ...AUTO_DEFAULT, categories: [...AUTO_DEFAULT.categories] };
  try {
    const v = JSON.parse(raw) as { categories?: unknown; keep?: unknown };
    const categories = Array.isArray(v.categories) ? CATEGORIES.filter((c) => (v.categories as unknown[]).includes(c)) : [...AUTO_DEFAULT.categories];
    const keep = typeof v.keep === "number" && Number.isFinite(v.keep) ? Math.min(AUTO_KEEP_MAX, Math.max(0, Math.floor(v.keep))) : 0;
    return { categories, keep };
  } catch {
    return { ...AUTO_DEFAULT, categories: [...AUTO_DEFAULT.categories] };
  }
}

export function formatAutoRule(rule: AutoRule): string {
  return JSON.stringify({ categories: CATEGORIES.filter((c) => rule.categories.includes(c)), keep: rule.keep });
}

/**
 * เลือกขายอัตโนมัติ: กองที่ร้านรับซื้อในหมวดที่ผู้เล่นเลือก · ข้ามกองที่ล็อกทันที (ไม่นับในยอด และไม่นับเป็นของที่เก็บไว้)
 * เก็บไว้ชนิดละ keep ชิ้น: เก็บจากกองที่ใหญ่ที่สุดก่อน (ขายกองเล็กให้หมดก่อน ช่องกระเป๋าว่างเร็ว)
 * บรรทัดอื่นที่ผู้เล่นใส่เองคงไว้ · บรรทัดของชนิดที่ตรงเงื่อนไขถูกแทนด้วยจำนวนใหม่
 */
export function autoSelect(cart: Cart, sources: readonly CartSource[], rule: AutoRule): Map<string, number> {
  const next = new Map(cart);
  const byType = new Map<string, CartSource[]>();
  for (const s of sources) {
    if (!cartable(s) || !rule.categories.includes(categoryOf(s.itemTypeId))) continue;
    const list = byType.get(s.itemTypeId) ?? [];
    list.push(s);
    byType.set(s.itemTypeId, list);
  }
  for (const list of byType.values()) {
    let keep = rule.keep;
    // กองใหญ่ก่อนสำหรับของที่เก็บไว้ · เท่ากันเรียงตามลำดับในร้าน
    const big = [...list].sort((a, b) => b.max - a.max || a.order - b.order);
    for (const s of big) {
      const kept = Math.min(keep, s.max);
      keep -= kept;
      const sell = s.max - kept;
      if (sell >= 1) next.set(s.key, sell);
      else next.delete(s.key);
    }
  }
  return next;
}

// ---------- การ์ด ตัวกรอง เรียงลำดับ ----------

export type CardState = "locked" | "full" | "selected" | "item";

/** หน้าตาการ์ด: ล็อก / อยู่ในตะกร้าครบทั้งกอง / อยู่ในตะกร้าบางส่วน / ปกติ */
export function cardState(src: CartSource, inCart: number | undefined): CardState {
  if (src.locked) return "locked";
  if (inCart === undefined || inCart <= 0) return "item";
  return inCart >= src.max ? "full" : "selected";
}

export type SortKey = "shop" | "recent" | "price" | "qty" | "name";

export function sortSources(sources: readonly CartSource[], key: SortKey): CartSource[] {
  const list = [...sources];
  switch (key) {
    case "recent":
      return list.sort((a, b) => (b.soldAt ?? 0) - (a.soldAt ?? 0) || a.order - b.order);
    case "price":
      return list.sort((a, b) => (b.price ?? -1) - (a.price ?? -1) || a.order - b.order);
    case "qty":
      return list.sort((a, b) => b.max - a.max || a.order - b.order);
    case "name":
      return list.sort((a, b) => a.name.localeCompare(b.name, "th") || a.order - b.order);
    default:
      return list.sort((a, b) => a.order - b.order);
  }
}

/** ค้นหาจากชื่อ (ไม่สนตัวพิมพ์ ตัดช่องว่างหัวท้าย) และหมวด */
export function filterSources<T extends { itemTypeId: string; name: string }>(list: readonly T[], category: CategoryFilter, query: string): T[] {
  const q = query.trim().toLocaleLowerCase("th");
  return list.filter((s) => (category === "all" || categoryOf(s.itemTypeId) === category) && (!q || s.name.toLocaleLowerCase("th").includes(q)));
}

/** จำนวนช่องที่วาดในกระเป๋า: เต็มแถวเสมอและเหลือแถวว่างอย่างน้อย 1 แถว · (G7.3) ความจุเป็นน้ำหนัก จึงไม่มีจำนวนช่องสูงสุดให้ผู้เล่นเห็น */
export function bagSlotCount(used: number, cols: number): number {
  return Math.max(30, (Math.ceil(used / cols) + 1) * cols);
}

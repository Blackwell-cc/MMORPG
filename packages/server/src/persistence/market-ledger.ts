import { randomUUID } from "node:crypto";
import type { DatabaseSync, SQLOutputValue } from "node:sqlite";
import type { ItemStack } from "@upclass/shared/services.ts";
import { MARKET_LIMIT, MARKET_MAX_PRICE, MARKET_PAGE_SIZE, marketCategory, marketLevel, marketName, marketTaxPart, marketTier, normalizeMarketFilter, type MarketAction, type MarketFilter, type MarketHistory, type MarketItem, type MarketListing, type MarketResult, type MarketState } from "@upclass/shared/market.ts";
import { tradable } from "../social/exchange.ts";
import { liveSql } from "./deleted-character.ts";
import { insertMarketSaleMail } from "./mailbox-ledger.ts";

export function ensureMarketSchema(db: DatabaseSync): void {
  db.exec(`CREATE TABLE IF NOT EXISTS market_listings (
    id TEXT PRIMARY KEY, seller_id TEXT NOT NULL REFERENCES players(player_id), account_id TEXT NOT NULL,
    item_type TEXT NOT NULL, item_name TEXT NOT NULL, category TEXT NOT NULL, tier TEXT NOT NULL, item_level INTEGER NOT NULL,
    item_json TEXT NOT NULL, remaining INTEGER NOT NULL CHECK(remaining>=0), unit_price INTEGER NOT NULL CHECK(unit_price>0),
    created_at INTEGER NOT NULL, status TEXT NOT NULL CHECK(status IN ('active','sold','cancelled'))
  ) STRICT;
  CREATE INDEX IF NOT EXISTS market_active ON market_listings(status,category,tier,item_level,unit_price);
  CREATE INDEX IF NOT EXISTS market_account ON market_listings(account_id,status);
  CREATE TABLE IF NOT EXISTS market_receipts (
    player_id TEXT NOT NULL, request_id TEXT NOT NULL, request_json TEXT NOT NULL, result TEXT NOT NULL,
    seller_id TEXT, sale_json TEXT, at INTEGER NOT NULL, PRIMARY KEY(player_id,request_id)
  ) STRICT;
  CREATE INDEX IF NOT EXISTS market_seller_history ON market_receipts(seller_id,at DESC);`);
}

type Row = Record<string, SQLOutputValue>;
type Escrow = MarketItem & { sourceStackId?: string; createdAt?: number };
type Sale = { item: MarketItem; unitPrice: number; total: number; tax: number; buyerName: string; sellerName: string };
interface InventoryAccess {
  accountOf(id: string): string;
  avatarOf(id: string): string | undefined;
  bag(id: string): ItemStack[];
  coins(id: string): number;
  remove(id: string, stackId: string, qty: number): Escrow | undefined;
  add(id: string, item: Escrow, checkWeight: boolean): boolean;
  debit(id: string, coins: number): boolean;
}
class MarketAbort extends Error { constructor(readonly result: MarketResult) { super(result); } }
const positive = (n: unknown): n is number => typeof n === "number" && Number.isSafeInteger(n) && n > 0;
const token = (v: unknown): v is string => typeof v === "string" && v.length > 0 && v.length <= 128;
function itemOf(row: Row): Escrow { return { ...JSON.parse(String(row.item_json)) as Escrow, qty: Number(row.remaining) }; }
function publicItem(item: Escrow): MarketItem {
  return { itemTypeId: item.itemTypeId, qty: item.qty, ...(item.quality && { quality: item.quality }), ...(item.forgeLevel && { forgeLevel: item.forgeLevel }) };
}

/** Inventory and money changes and the seller's mail all share one SQLite transaction. */
export class MarketLedger {
  constructor(private readonly db: DatabaseSync, private readonly atomic: <T>(fn: () => T) => T, private readonly inventory: InventoryAccess, private readonly now = Date.now) {}

  private player(id: string): Row | undefined {
    return this.db.prepare(`SELECT name FROM players WHERE player_id=? AND ${liveSql()}`).get(id);
  }

  private listing(row: Row, playerId: string): MarketListing {
    const sellerAvatar = this.inventory.avatarOf(String(row.seller_id));
    return { ...publicItem(itemOf(row)), id: String(row.id), sellerName: String(row.seller_name), ...(sellerAvatar && { sellerAvatar }), own: row.account_id === this.inventory.accountOf(playerId),
      unitPrice: Number(row.unit_price), createdAt: Number(row.created_at) };
  }

  private page(playerId: string, filter: MarketFilter): MarketState {
    const where = ["m.status='active'", "m.remaining>0", liveSql("p")];
    const params: (string | number)[] = [];
    if (filter.query) { where.push("(instr(lower(m.item_name),lower(?))>0 OR instr(lower(m.item_type),lower(?))>0)"); params.push(filter.query, filter.query); }
    if (filter.category !== "all") { where.push("m.category=?"); params.push(filter.category); }
    if (filter.tier !== "all") { where.push("m.tier=?"); params.push(filter.tier); }
    if (filter.minLevel) { where.push("m.item_level>=?"); params.push(filter.minLevel); }
    if (filter.maxLevel) { where.push("m.item_level>0 AND m.item_level<=?"); params.push(filter.maxLevel); }
    const from = `FROM market_listings m JOIN players p ON p.player_id=m.seller_id WHERE ${where.join(" AND ")}`;
    const total = Number(this.db.prepare(`SELECT count(*) n ${from}`).get(...params)?.n ?? 0);
    const pages = Math.max(1, Math.ceil(total / MARKET_PAGE_SIZE));
    filter = { ...filter, page: Math.min(filter.page, pages) };
    const order = filter.sort === "new" ? "m.created_at DESC,m.id" : filter.sort === "price-desc" ? "m.unit_price DESC,m.created_at,m.id" : "m.unit_price,m.created_at,m.id";
    const listings = this.db.prepare(`SELECT m.*,p.name seller_name ${from} ORDER BY ${order} LIMIT ? OFFSET ?`).all(...params, MARKET_PAGE_SIZE, (filter.page - 1) * MARKET_PAGE_SIZE);
    const own = this.db.prepare("SELECT m.*,p.name seller_name FROM market_listings m JOIN players p ON p.player_id=m.seller_id WHERE m.seller_id=? AND m.status='active' ORDER BY m.created_at DESC").all(playerId);
    const history = this.db.prepare("SELECT * FROM market_receipts WHERE sale_json IS NOT NULL AND (player_id=? OR seller_id=?) ORDER BY at DESC LIMIT 50").all(playerId, playerId).map((row): MarketHistory => {
      const sale = JSON.parse(String(row.sale_json)) as Sale;
      const side = row.player_id === playerId ? "buy" : "sell";
      return { ...sale.item, id: String(row.request_id), side, unitPrice: sale.unitPrice, total: sale.total, tax: sale.tax, at: Number(row.at), otherName: side === "buy" ? sale.sellerName : sale.buyerName };
    });
    const activeCount = Number(this.db.prepare(`SELECT count(*) n FROM market_listings m JOIN players p ON p.player_id=m.seller_id WHERE account_id=? AND status='active' AND ${liveSql("p")}`).get(this.inventory.accountOf(playerId))?.n ?? 0);
    return { filter, pages, total, listings: listings.map(row => this.listing(row, playerId)), own: own.map(row => this.listing(row, playerId)), activeCount,
      bag: this.inventory.bag(playerId).map(s => ({ ...s, sellable: !s.locked && tradable(s.itemTypeId) })), wallet: this.inventory.coins(playerId), history };
  }

  act(playerId: string, raw: unknown, mayMutate = true): MarketState | undefined {
    if (!raw || typeof raw !== "object" || !this.player(playerId)) return undefined;
    const input = raw as Record<string, unknown>;
    const filter = normalizeMarketFilter(input.filter);
    if (input.action === "list") return this.page(playerId, filter);
    if (!token(input.requestId) || !["sell", "buy", "cancel"].includes(String(input.action))) return undefined;
    const requestId = input.requestId;
    let status: MarketResult;
    try {
      status = mayMutate ? this.atomic(() => this.mutate(playerId, input, requestId)) : "unavailable";
    } catch (err) {
      if (!(err instanceof MarketAbort)) throw err;
      status = err.result;
    }
    return { ...this.page(playerId, filter), result: { requestId, status } };
  }

  private mutate(playerId: string, input: Record<string, unknown>, requestId: string): MarketResult {
    const action = String(input.action) as Exclude<MarketAction["action"], "list">;
    const target = action === "sell" ? input.stackId : input.id;
    if (!token(target)) return "invalid-item";
    const qty = input.qty, price = input.unitPrice;
    if (action !== "cancel" && (!positive(qty) || qty > 99_999 || !positive(price) || price > MARKET_MAX_PRICE || !Number.isSafeInteger(qty * price))) return "invalid-price";
    const encoded = JSON.stringify([action, target, ...(action === "cancel" ? [] : [qty, price])]);
    const prior = this.db.prepare("SELECT request_json,result FROM market_receipts WHERE player_id=? AND request_id=?").get(playerId,requestId);
    if (prior) return prior.request_json === encoded ? prior.result as MarketResult : "stale";
    const now = this.now();
    let sale: Sale | undefined, seller: string | undefined, result: MarketResult;
    if (action === "sell") {
      const account = this.inventory.accountOf(playerId);
      const count = Number(this.db.prepare(`SELECT count(*) n FROM market_listings m JOIN players p ON p.player_id=m.seller_id WHERE account_id=? AND status='active' AND ${liveSql("p")}`).get(account)?.n ?? 0);
      if (count >= MARKET_LIMIT) return "limit";
      const item = this.inventory.remove(playerId, target, Number(qty));
      if (!item) throw new MarketAbort("invalid-item");
      this.db.prepare("INSERT INTO market_listings VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)").run(randomUUID(), playerId, account,
        item.itemTypeId, marketName(item.itemTypeId), marketCategory(item.itemTypeId), marketTier(item), marketLevel(item.itemTypeId), JSON.stringify(item), Number(qty), Number(price), now, "active");
      result = "listed";
    } else {
      const row = this.db.prepare("SELECT * FROM market_listings WHERE id=? AND status='active'").get(target);
      if (!row) return "not-found";
      seller = String(row.seller_id);
      const owner = this.player(seller);
      if (!owner) return "not-found";
      const item = itemOf(row);
      if (action === "cancel") {
        if (seller !== playerId) return "not-found";
        if (!this.inventory.add(playerId, item, false)) throw new MarketAbort("bag-full");
        this.db.prepare("UPDATE market_listings SET remaining=0,status='cancelled' WHERE id=?").run(target);
        result = "cancelled";
      } else {
        if (seller === playerId || this.inventory.accountOf(playerId) === row.account_id) return "own-listing";
        if (Number(price) !== Number(row.unit_price) || Number(qty) > item.qty) return "stale";
        const incoming = { ...item, qty: Number(qty) };
        // (G14.17) item_json เก็บจำนวนตอนลงขาย: ภาษีคิดต่อจากที่ขายไปแล้ว ซื้อทีละชิ้นหรือทั้งกองเสียเท่ากัน
        const listed = Number((JSON.parse(String(row.item_json)) as Escrow).qty);
        const total = Number(qty) * Number(price), tax = marketTaxPart(Number(price), Math.max(0, listed - item.qty), Number(qty));
        if (!this.inventory.debit(playerId,total)) return "insufficient-coins";
        if (!this.inventory.add(playerId,incoming,true)) throw new MarketAbort("bag-full");
        const left = item.qty - incoming.qty;
        this.db.prepare("UPDATE market_listings SET remaining=?,status=? WHERE id=?").run(left,left ? "active" : "sold",target);
        insertMarketSaleMail(this.db, { saleId: randomUUID(), sellerId: seller, itemTypeId: item.itemTypeId, qty: incoming.qty, proceeds: total - tax, gross: total, tax }, now);
        sale = { item: publicItem(incoming), unitPrice: Number(price), total, tax, buyerName: String(this.player(playerId)!.name), sellerName: String(owner.name) };
        result = "bought";
      }
    }
    this.db.prepare("INSERT INTO market_receipts VALUES(?,?,?,?,?,?,?)").run(playerId,requestId,encoded,result,sale ? seller! : null,sale ? JSON.stringify(sale) : null,now);
    return result;
  }
}

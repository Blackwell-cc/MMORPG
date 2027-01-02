import type { DatabaseSync } from "node:sqlite";
import { EXTENSION, EXPIRES_AT } from "../mail/soul-crown-window.ts";
import { liveSql } from "./deleted-character.ts";
import { ITEM, ITEM_TYPES } from "@upclass/shared/data/items.ts";
import { MAIL_BODY_MAX, MAIL_MAX_ATTACHMENTS, MAIL_PAGE_SIZE, MAIL_TITLE_MAX, type MailFilter, type MailItem, type MailKind, type MailMessage, type MailResult, type MailboxState } from "@upclass/shared/mailbox.ts";

export class MailBagFull extends Error {}
export interface MailDelivery {
  playerId: string;
  deliveryId: string;
  kind: MailKind;
  title: string;
  body: string;
  items: readonly MailItem[];
  coins: number;
}

/** Additive table, same save schema version. Older servers can still open the save. */
export function ensureMailboxSchema(db: DatabaseSync): void {
  db.exec(`CREATE TABLE IF NOT EXISTS mail_messages (
    id INTEGER PRIMARY KEY,
    player_id TEXT NOT NULL REFERENCES players(player_id) ON DELETE CASCADE,
    kind TEXT NOT NULL CHECK(kind IN ('admin','market')),
    delivery_id TEXT NOT NULL,
    title TEXT NOT NULL,
    body TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    read_at INTEGER,
    claimed_at INTEGER,
    items_json TEXT NOT NULL,
    coins INTEGER NOT NULL CHECK(coins >= 0),
    has_reward INTEGER NOT NULL CHECK(has_reward IN (0,1)),
    UNIQUE(player_id, kind, delivery_id)
  ) STRICT;
  CREATE INDEX IF NOT EXISTS mail_player_page ON mail_messages(player_id,id DESC);`);
}

const positive = (n: unknown): n is number => typeof n === "number" && Number.isSafeInteger(n) && n > 0;
function text(value: unknown, max: number, nonempty = true): value is string {
  return typeof value === "string" && value.length <= max && (!nonempty || value.trim().length > 0);
}

export function validateMailDelivery(input: MailDelivery): MailDelivery {
  if (!text(input.playerId, 128) || !text(input.deliveryId, 160) || (input.kind !== "admin" && input.kind !== "market") ||
      !text(input.title, MAIL_TITLE_MAX) || !text(input.body, MAIL_BODY_MAX, false) ||
      !Number.isSafeInteger(input.coins) || input.coins < 0 || !Array.isArray(input.items) || input.items.length > MAIL_MAX_ATTACHMENTS) {
    throw new Error("Invalid mail delivery");
  }
  const unique = new Map<string, number>();
  for (const item of input.items) {
    if (!item || !text(item.itemTypeId, 128) || !Object.hasOwn(ITEM_TYPES, item.itemTypeId) || item.itemTypeId === ITEM.coin || !positive(item.qty)) throw new Error("Invalid mail item");
    const total = (unique.get(item.itemTypeId) ?? 0) + item.qty;
    if (!Number.isSafeInteger(total) || total > 99_999) throw new Error("Mail item quantity is too large");
    unique.set(item.itemTypeId, total);
  }
  return { ...input, title: input.title.trim(), body: input.body.trim(), items: [...unique].sort(([a], [b]) => a.localeCompare(b)).map(([itemTypeId, qty]) => ({ itemTypeId, qty })) };
}

/** Use inside the same SQLite transaction as a delivery or market settlement. Idempotent per recipient and source reference. */
export function insertMail(db: DatabaseSync, delivery: MailDelivery, now = Date.now()): boolean {
  const input = validateMailDelivery(delivery);
  const items = JSON.stringify(input.items);
  if (!db.prepare(`SELECT 1 FROM players WHERE player_id=? AND ${liveSql()}`).get(input.playerId)) throw new Error("Recipient is not a live character");
  const prior = db.prepare("SELECT title,body,items_json,coins FROM mail_messages WHERE player_id=? AND kind=? AND delivery_id=?").get(input.playerId, input.kind, input.deliveryId);
  if (prior) {
    if (prior.title !== input.title || prior.body !== input.body || prior.items_json !== items || prior.coins !== input.coins) throw new Error("Mail delivery ID already used with different content");
    return false;
  }
  db.prepare("INSERT INTO mail_messages(player_id,kind,delivery_id,title,body,created_at,items_json,coins,has_reward) VALUES(?,?,?,?,?,?,?,?,?)")
    .run(input.playerId,input.kind,input.deliveryId,input.title,input.body,now,items,input.coins,Number(input.coins > 0 || input.items.length > 0));
  return true;
}

/** Market integration point: call within the transaction that settles/removes a sold listing. Proceeds are held in the mail until claimed; do not also credit the wallet. */
export function insertMarketSaleMail(db: DatabaseSync, sale: { saleId: string; sellerId: string; itemTypeId: string; qty: number; proceeds: number; gross?: number; tax?: number }, now = Date.now()): boolean {
  if (!positive(sale.qty) || !Object.hasOwn(ITEM_TYPES, sale.itemTypeId) || !positive(sale.proceeds)) throw new Error("Invalid market settlement");
  let body = `ขาย ${ITEM_TYPES[sale.itemTypeId]!.name} ×${sale.qty} สำเร็จแล้ว รับเงินสุทธิจากการขายได้ที่จดหมายนี้`;
  if (sale.gross !== undefined || sale.tax !== undefined) {
    if (!positive(sale.gross) || !Number.isSafeInteger(sale.tax) || sale.tax! < 0 || sale.gross - sale.tax! !== sale.proceeds) throw new Error("Invalid market tax");
    body += `\nยอดขาย ${sale.gross.toLocaleString("en-US")} เหรียญ · ภาษี ${sale.tax!.toLocaleString("en-US")} เหรียญ · เงินสุทธิ ${sale.proceeds.toLocaleString("en-US")} เหรียญ`;
  }
  return insertMail(db, { playerId: sale.sellerId, deliveryId: sale.saleId, kind: "market", title: "ขายไอเทมสำเร็จ", body, items: [], coins: sale.proceeds }, now);
}

function message(row: Record<string, unknown>): MailMessage {
  return { id: Number(row.id), kind: row.kind as MailKind, title: String(row.title), body: String(row.body), createdAt: Number(row.created_at), read: row.read_at !== null, claimed: row.claimed_at !== null, items: JSON.parse(String(row.items_json)) as MailItem[], coins: Number(row.coins) };
}

// Keep expired rows for the delivery audit. Even a claim from a cached page must pass this check.
const visible = "(? < " + EXPIRES_AT + " OR kind <> 'admin' OR delivery_id NOT GLOB '" + EXTENSION + "*')";

export class MailboxLedger {
  constructor(private readonly db: DatabaseSync, private readonly atomic: <T>(fn: () => T) => T, private readonly grant: (playerId: string, items: readonly MailItem[], coins: number) => void, private readonly now = Date.now) {}

  summary(playerId: string): MailboxState {
    const row = this.db.prepare("SELECT COALESCE(SUM(read_at IS NULL),0) unread, COALESCE(SUM(read_at IS NULL OR (has_reward=1 AND claimed_at IS NULL)),0) pending, COALESCE(MAX(id),0) latest FROM mail_messages WHERE player_id=? AND " + visible).get(playerId,this.now())!;
    return { unread: Number(row.unread), pending: Number(row.pending), latest: Number(row.latest) };
  }

  enqueue(delivery: MailDelivery): boolean {
    return this.atomic(() => insertMail(this.db, delivery, this.now()));
  }

  private page(playerId: string, filter: MailFilter, before?: number): MailboxState {
    const rows = this.db.prepare("SELECT * FROM mail_messages WHERE player_id=? AND " + visible + " AND (?='all' OR kind=?) AND id<? ORDER BY id DESC LIMIT ?").all(playerId,this.now(),filter,filter,before ?? Number.MAX_SAFE_INTEGER,MAIL_PAGE_SIZE+1);
    const messages = rows.slice(0, MAIL_PAGE_SIZE).map(message);
    return { ...this.summary(playerId), page: { messages, filter, ...(before !== undefined ? { before } : {}), ...(rows.length > MAIL_PAGE_SIZE ? { nextBefore: messages.at(-1)!.id } : {}) } };
  }

  private claim(playerId: string, id: number): MailResult {
    try {
      return this.atomic(() => {
        const row = this.db.prepare("SELECT * FROM mail_messages WHERE player_id=? AND id=? AND " + visible).get(playerId,id,this.now());
        if (!row) return "not-found";
        const mail = message(row);
        if (mail.claimed) return "already-claimed";
        if (mail.items.length === 0 && mail.coins === 0) return "no-reward";
        this.grant(playerId,mail.items,mail.coins);
        const now = this.now();
        this.db.prepare("UPDATE mail_messages SET claimed_at=?,read_at=COALESCE(read_at,?) WHERE player_id=? AND id=?").run(now,now,playerId,id);
        return "claimed";
      });
    } catch (err) {
      if (err instanceof MailBagFull) return "bag-full";
      throw err;
    }
  }

  /** Request has no recipient or attachment fields; identity comes exclusively from the connected runtime. */
  act(playerId: string, raw: unknown, mayClaim = true): MailboxState | undefined {
    if (!raw || typeof raw !== "object") return undefined;
    const { action, id, before, filter = "all" } = raw as Record<string, unknown>;
    if (action === "summary") return this.summary(playerId);
    if ((filter !== "all" && filter !== "admin" && filter !== "market") || (before !== undefined && !positive(before))) return undefined;
    if (action === "list") return this.page(playerId,filter,before as number | undefined);
    if ((action !== "read" && action !== "claim") || !positive(id)) return undefined;
    if (action === "read") {
      this.atomic(() => this.db.prepare("UPDATE mail_messages SET read_at=? WHERE player_id=? AND id=? AND read_at IS NULL AND " + visible).run(this.now(),playerId,id,this.now()));
      return this.page(playerId,filter,before as number | undefined);
    }
    const status = mayClaim ? this.claim(playerId,id) : "unavailable";
    return { ...this.page(playerId,filter,before as number | undefined), result: { id, status } };
  }
}

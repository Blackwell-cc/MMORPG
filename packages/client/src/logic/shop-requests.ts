// คำขอร้าน D2 ที่รอคำตอบ: ขายทั้งตะกร้า ซื้อคืน และล็อกของ · เจ้าของไฟล์: ลูกทีม ค (รอบ 11 · 13 ธ.ค. 2026)
// แยกจาก FieldScene เพื่อให้ฉากแก้แค่จุดต่อสั้น ๆ (ลูกทีม ง แก้ FieldScene อยู่) และทดสอบได้โดยไม่ต้องมี Phaser
// กติกา: 1 กดยืนยัน = 1 คำขอ = 1 requestId · รอผลอยู่ไม่ส่งเพิ่ม · ต่อใหม่ส่งซ้ำด้วยรหัสเดิม (เซิร์ฟเวอร์ไม่ทำซ้ำ)
// ของและเงินเปลี่ยนตาม inventory ที่เซิร์ฟเวอร์ส่งมาเท่านั้น (ไม่บวก coinsGained เอง) · ผลซ้ำของรหัสเดิมไม่แจ้งซ้ำ
import type { BuybackEntry, BuybackResult, InventorySnapshot, ItemStack, LockResult, SellCartResult } from "@upclass/shared";
import { SeenOnce } from "./dedupe.ts";
import { PendingRequests } from "./requests.ts";
import { formatCount } from "../art/hud/hud-math.ts";
import { rejectText, QUIET_REJECTS, TH } from "./text-th.ts";
import { inventoryOf } from "../net/shop-protocol.ts";
import type { GameLink } from "../net/link.ts";
import type { ChatLine, NoticeTone, ShopOutcome } from "../view/renderer.ts";

type CartKind = "sell" | "buyback";
interface PendingCart {
  kind: CartKind;
  npcId: string;
  lines: { key: string; qty: number }[];
}
interface PendingLock {
  stackId: string;
  locked: boolean;
}

export interface ShopRequestHost {
  readonly link: Pick<GameLink, "status" | "sendSellCart" | "sendBuyback" | "sendLockItem">;
  newRequestId(): string;
  now(): number;
  /** ร้านที่เปิดอยู่ (เซิร์ฟเวอร์ยืนยันแล้ว) และรองรับตะกร้าไหม */
  shop(): { npcId: string; cart: boolean } | undefined;
  /** ล็อกได้ตอนนี้ไหม (ห้องเมืองเท่านั้น รอบนี้) */
  lockAvailable(): boolean;
  /** กระเป๋าใหม่ทั้งชุดจากเซิร์ฟเวอร์ */
  applyInventory(stacks: ItemStack[]): void;
  /** รายการซื้อคืนใหม่ของร้านที่เปิดอยู่ */
  applyBuyback(npcId: string, entries: BuybackEntry[]): void;
  /** ร้านเปลี่ยนสถานะรอ วาดใหม่ */
  refreshShop(): void;
  notice(text: string, tone: NoticeTone): void;
  chat(line: ChatLine): void;
  outcome(o: ShopOutcome): void;
  nameOf(itemTypeId: string): string;
}

export interface ShopRequestLog {
  at: number;
  kind: "sellCart" | "buyback" | "lock";
  requestId: string;
  ok: boolean;
  reason?: string;
  /** ขาย: เหรียญที่เซิร์ฟเวอร์บอกว่าได้ · ซื้อคืน: เหรียญที่จ่าย */
  coins?: number;
  lines?: number;
  failed?: string;
  /** ผลซ้ำของรหัสที่จบไปแล้ว (ไม่นับ ไม่แจ้ง) */
  duplicate: boolean;
}

export class ShopRequests {
  private readonly carts = new PendingRequests<PendingCart>();
  private readonly locks = new PendingRequests<PendingLock>();
  private readonly done = new SeenOnce(512);
  /** ทดสอบ: ผลที่ได้รับทุกครั้ง (รวมผลซ้ำ) และคำขอที่ส่งออกไป (รวมส่งซ้ำหลังต่อใหม่) */
  readonly log: ShopRequestLog[] = [];
  readonly sent: Array<{ at: number; kind: ShopRequestLog["kind"]; requestId: string; resend: boolean }> = [];

  constructor(private readonly host: ShopRequestHost) {}

  /** มีตะกร้า (ขายหรือซื้อคืน) รอผลอยู่ */
  get cartPending(): boolean {
    return this.carts.size > 0;
  }

  get lockPendingCount(): number {
    return this.locks.size;
  }

  // ---------- ส่ง ----------

  /** ขายทั้งตะกร้า: 1 คำขอ · requestId ใส่ได้เพื่อทดสอบส่งซ้ำ (รหัสที่ยังรออยู่ส่งซ้ำได้ เซิร์ฟเวอร์ต้องขายครั้งเดียว) */
  sellCart(lines: { stackId: string; qty: number }[], requestId?: string): boolean {
    return this.sendCart("sell", lines.map((l) => ({ key: l.stackId, qty: l.qty })), requestId);
  }

  buyback(lines: { entryId: string; qty: number }[], requestId?: string): boolean {
    return this.sendCart("buyback", lines.map((l) => ({ key: l.entryId, qty: l.qty })), requestId);
  }

  private sendCart(kind: CartKind, lines: { key: string; qty: number }[], requestId?: string): boolean {
    const shop = this.host.shop();
    const send = kind === "sell" ? this.host.link.sendSellCart : this.host.link.sendBuyback;
    if (!shop || !shop.cart || !send || lines.length === 0) return false;
    if (this.host.link.status !== "connected") {
      this.host.notice(TH.notConnected, "warn");
      return false;
    }
    const repeat = requestId !== undefined && this.carts.has(requestId);
    if (!repeat && this.carts.size > 0) return false;
    const id = requestId ?? this.host.newRequestId();
    const data: PendingCart = repeat ? { kind, npcId: shop.npcId, lines } : { kind, npcId: shop.npcId, lines: lines.map((l) => ({ ...l })) };
    if (!this.transmit(id, data)) return false;
    this.sent.push({ at: this.host.now(), kind: kind === "sell" ? "sellCart" : "buyback", requestId: id, resend: repeat });
    if (!repeat) this.carts.add(id, data, this.host.now());
    this.host.refreshShop();
    return true;
  }

  private transmit(requestId: string, c: PendingCart): boolean {
    const link = this.host.link;
    if (c.kind === "sell") return link.sendSellCart?.({ requestId, npcId: c.npcId, lines: c.lines.map((l) => ({ stackId: l.key, qty: l.qty })) }) ?? false;
    return link.sendBuyback?.({ requestId, npcId: c.npcId, lines: c.lines.map((l) => ({ entryId: l.key, qty: l.qty })) }) ?? false;
  }

  /** ล็อก/ปลดล็อก 1 กอง · กองเดียวกันรอผลอยู่ไม่ส่งซ้ำ */
  lock(stackId: string, locked: boolean): boolean {
    const send = this.host.link.sendLockItem;
    if (!send || !this.host.lockAvailable()) return false;
    if (this.host.link.status !== "connected") {
      this.host.notice(TH.notConnected, "warn");
      return false;
    }
    if (this.locks.find((p) => p.stackId === stackId) !== undefined) return false;
    const requestId = this.host.newRequestId();
    if (!send.call(this.host.link, { requestId, stackId, locked })) return false;
    this.sent.push({ at: this.host.now(), kind: "lock", requestId, resend: false });
    this.locks.add(requestId, { stackId, locked }, this.host.now());
    return true;
  }

  // ---------- ผล ----------

  onSellCart(r: SellCartResult): void {
    const pending = this.carts.take(r.requestId);
    const fresh = pending !== undefined && this.done.first(r.requestId);
    this.record({ kind: "sellCart", requestId: r.requestId, ok: r.ok, reason: r.reason, coins: r.coinsGained, lines: r.sold?.length, failed: r.failedStackId, duplicate: !fresh });
    if (!pending) return;
    this.applyState(r, pending.npcId);
    this.host.refreshShop();
    if (!fresh) return;
    this.host.outcome({ kind: "sell", ok: r.ok, ...(r.failedStackId ? { failedKey: r.failedStackId } : {}) });
    if (!r.ok) {
      this.host.notice((r.reason && TH.d2.cartReasons[r.reason]) || TH.d2.sellFail, "warn");
      return;
    }
    const coins = formatCount(r.coinsGained);
    this.host.notice(TH.d2.sold(coins), "good");
    this.host.chat({ kind: "trade", text: TH.d2.chatSoldCart(this.linesText(r.sold), coins) });
  }

  onBuyback(r: BuybackResult): void {
    const pending = this.carts.take(r.requestId);
    const fresh = pending !== undefined && this.done.first(r.requestId);
    this.record({ kind: "buyback", requestId: r.requestId, ok: r.ok, reason: r.reason, coins: r.coinsSpent, lines: r.bought?.length, failed: r.failedEntryId, duplicate: !fresh });
    if (!pending) return;
    this.applyState(r, pending.npcId);
    this.host.refreshShop();
    if (!fresh) return;
    this.host.outcome({ kind: "buyback", ok: r.ok, ...(r.failedEntryId ? { failedKey: r.failedEntryId } : {}) });
    if (!r.ok) {
      this.host.notice((r.reason && TH.d2.buybackReasons[r.reason]) || TH.d2.buybackFail, "warn");
      return;
    }
    const coins = formatCount(r.coinsSpent);
    this.host.notice(TH.d2.boughtBack(coins), "good");
    this.host.chat({ kind: "trade", text: TH.d2.chatBoughtBack(this.linesText(r.bought), coins) });
  }

  onLock(r: LockResult): void {
    const pending = this.locks.take(r.requestId);
    const fresh = pending !== undefined && this.done.first(r.requestId);
    this.record({ kind: "lock", requestId: r.requestId, ok: r.ok, reason: r.reason, duplicate: !fresh });
    if (!pending) return;
    const stacks = inventoryOf(r);
    if (stacks) this.host.applyInventory(stacks);
    if (!fresh) return;
    this.host.outcome({ kind: "lock", ok: r.ok, stackId: pending.stackId });
    if (!r.ok) this.host.notice((r.reason && TH.d2.lockReasons[r.reason]) || TH.d2.lockFail, "warn");
  }

  /** S2C.rejected ของคำขอเหล่านี้ (bad-request, transferring, shop-unavailable, save-error) · true = เป็นของเรา */
  onRejected(requestId: string | undefined, reason: string): boolean {
    const cart = this.carts.take(requestId);
    const lock = cart ? undefined : this.locks.take(requestId);
    if (!cart && !lock) return false;
    this.record({ kind: cart ? (cart.kind === "sell" ? "sellCart" : "buyback") : "lock", requestId: requestId!, ok: false, reason, duplicate: false });
    if (cart) {
      this.host.refreshShop();
      this.host.outcome({ kind: cart.kind, ok: false });
    } else if (lock) this.host.outcome({ kind: "lock", ok: false, stackId: lock.stackId });
    if (!QUIET_REJECTS.has(reason)) this.host.notice(reason === "too-far" ? TH.town.tooFar : rejectText(reason), "warn");
    return true;
  }

  /** รอเกินเวลา: บอกครั้งเดียว ปลดปุ่ม · ผลที่มาช้าหลังจากนี้ไม่แจ้ง (แต่กระเป๋ายังมาทาง S2C.inventory ตามปกติ) */
  expire(now: number, timeoutMs: number): void {
    const carts = this.carts.expire(now, timeoutMs);
    const locks = this.locks.expire(now, timeoutMs);
    for (const c of carts) this.host.outcome({ kind: c.data.kind, ok: false });
    for (const l of locks) this.host.outcome({ kind: "lock", ok: false, stackId: l.data.stackId });
    if (carts.length + locks.length === 0) return;
    this.host.notice(TH.requestTimeout, "warn");
    if (carts.length > 0) this.host.refreshShop();
  }

  /** กลับเข้าห้องเดิม: ส่งซ้ำด้วยรหัสเดิม */
  resend(): void {
    const now = this.host.now();
    for (const { requestId, data } of this.carts.resendAll(now)) {
      if (this.transmit(requestId, data)) this.sent.push({ at: now, kind: data.kind === "sell" ? "sellCart" : "buyback", requestId, resend: true });
    }
    for (const { requestId, data } of this.locks.resendAll(now)) {
      if (this.host.link.sendLockItem?.({ requestId, stackId: data.stackId, locked: data.locked })) this.sent.push({ at: now, kind: "lock", requestId, resend: true });
    }
  }

  private applyState(r: { inventory?: InventorySnapshot; buyback?: BuybackEntry[] }, npcId: string): void {
    const stacks = inventoryOf(r);
    if (stacks) this.host.applyInventory(stacks);
    if (Array.isArray(r.buyback)) this.host.applyBuyback(npcId, r.buyback);
  }

  private linesText(lines: readonly { itemTypeId: string; qty: number }[] | undefined): string {
    return (lines ?? []).map((l) => `${this.host.nameOf(l.itemTypeId)} ×${formatCount(l.qty)}`).join(", ");
  }

  private record(e: Omit<ShopRequestLog, "at" | "reason"> & { reason?: string }): void {
    const { reason, ...rest } = e;
    this.log.push({ at: this.host.now(), ...rest, ...(reason ? { reason } : {}) });
    if (this.log.length > 80) this.log.shift();
  }
}

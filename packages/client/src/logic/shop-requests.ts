// คำขอร้าน D2 ที่รอคำตอบ: ขายทั้งตะกร้า ซื้อคืน และล็อกของ · เจ้าของไฟล์: ลูกทีม ค (รอบ 11 · 13 ธ.ค. 2026)
// แยกจาก FieldScene เพื่อให้ฉากแก้แค่จุดต่อสั้น ๆ (ลูกทีม ง แก้ FieldScene อยู่) และทดสอบได้โดยไม่ต้องมี Phaser
// กติกา: 1 กดยืนยัน = 1 คำขอ = 1 requestId · รอผลอยู่ไม่ส่งเพิ่ม · ต่อใหม่ส่งซ้ำด้วยรหัสเดิม (เซิร์ฟเวอร์ไม่ทำซ้ำ)
// ของและเงินเปลี่ยนตาม inventory ที่เซิร์ฟเวอร์ส่งมาเท่านั้น (ไม่บวก coinsGained เอง) · ผลซ้ำของรหัสเดิมไม่แจ้งซ้ำ
import type { BuybackEntry, BuybackResult, InventorySnapshot, ItemStack, LockResult, SellCartResult } from "@upclass/shared";
import { SELL_CART_MAX_LINES } from "@upclass/shared/data/shop.ts";
import { SeenOnce } from "./dedupe.ts";
import { LATE_ANSWER_MS, PendingRequests } from "./requests.ts";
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
  /**
   * (G8.43) ขายเกิน SELL_CART_MAX_LINES รายการ: ชุดที่ยังไม่ได้ส่ง และที่ขายไปแล้วในการกดครั้งนี้
   * ส่งทีละชุดต่อกัน ผู้เล่นเห็นผลครั้งเดียว · แต่ละชุดมีรหัสของตัวเอง เซิร์ฟเวอร์ตรวจและจ่ายทีละชุด
   */
  rest?: { key: string; qty: number }[][];
  sofar?: { sold: { itemTypeId: string; qty: number }[]; coins: number };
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

/** ชื่อชนิดของที่บอกในแชต 1 บรรทัด ที่เหลือบอกเป็นจำนวนชนิด */
export const CHAT_KINDS = 10;

/** แบ่งตะกร้าเป็นชุด ชุดละไม่เกิน max รายการ (ลำดับเดิม ไม่ซ้ำไม่หาย) */
export function splitCart<T>(lines: readonly T[], max: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < lines.length; i += max) out.push(lines.slice(i, i + max));
  return out;
}

export class ShopRequests {
  /** (G14.5) คำตอบขายหรือซื้อคืนที่มาช้ายังนับ และกดซ้ำตะกร้าเดิมใช้รหัสเดิม จึงไม่ขายสองครั้ง */
  private readonly carts = new PendingRequests<PendingCart>(LATE_ANSWER_MS);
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
    const parts = kind === "sell" && !repeat ? splitCart(lines, SELL_CART_MAX_LINES) : [lines];
    const same = (c: PendingCart): boolean => c.kind === kind && c.npcId === shop.npcId && c.lines.length === parts[0]!.length &&
      c.lines.every((l, i) => l.key === parts[0]![i]!.key && l.qty === parts[0]![i]!.qty);
    const id = requestId ?? this.carts.lateId(same) ?? this.host.newRequestId();
    const data: PendingCart = { kind, npcId: shop.npcId, lines: parts[0]!.map((l) => ({ ...l })) };
    if (parts.length > 1) data.rest = parts.slice(1).map((p) => p.map((l) => ({ ...l })));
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

  /** คืน false = ยังมีชุดต่อไป (G8.43) ยังไม่ใช่ผลสุดท้ายของการกดขายครั้งนี้ */
  onSellCart(r: SellCartResult): boolean {
    const pending = this.carts.take(r.requestId);
    const fresh = pending !== undefined && this.done.first(r.requestId);
    this.record({ kind: "sellCart", requestId: r.requestId, ok: r.ok, reason: r.reason, coins: r.coinsGained, lines: r.sold?.length, failed: r.failedStackId, duplicate: !fresh });
    if (!pending) return true;
    // ส่งชุดต่อไปก่อนวาดร้าน ปุ่มขายจึงยังรออยู่ตลอดจนครบทุกชุด
    const more = fresh && r.ok && this.sendNext(pending, r);
    this.applyState(r, pending.npcId);
    this.host.refreshShop();
    if (more) return false;
    if (!fresh) return true;
    this.host.outcome({ kind: "sell", ok: r.ok, ...(r.failedStackId ? { failedKey: r.failedStackId } : {}) });
    if (!r.ok) {
      const why = (r.reason && TH.d2.cartReasons[r.reason]) || TH.d2.sellFail;
      this.host.notice(pending.sofar ? TH.d2.soldPart(formatCount(pending.sofar.coins), why) : why, "warn");
      this.chatPart(pending);
      return true;
    }
    const coins = formatCount((pending.sofar?.coins ?? 0) + r.coinsGained);
    this.host.notice(TH.d2.sold(coins), "good");
    this.host.chat({ kind: "trade", text: TH.d2.chatSoldCart(this.linesText([...(pending.sofar?.sold ?? []), ...r.sold]), coins) });
    return true;
  }

  /** (G8.43) ชุดถัดไปของตะกร้าใหญ่ · หลุดตอนนี้พอดีก็ยังรออยู่ และส่งซ้ำเมื่อกลับเข้าห้อง (resend) */
  private sendNext(done: PendingCart, r: SellCartResult): boolean {
    const [lines, ...rest] = done.rest ?? [];
    if (!lines) return false;
    const id = this.host.newRequestId();
    const data: PendingCart = {
      kind: "sell",
      npcId: done.npcId,
      lines,
      sofar: { sold: [...(done.sofar?.sold ?? []), ...r.sold], coins: (done.sofar?.coins ?? 0) + r.coinsGained },
      ...(rest.length > 0 ? { rest } : {}),
    };
    this.carts.add(id, data, this.host.now());
    if (this.transmit(id, data)) this.sent.push({ at: this.host.now(), kind: "sellCart", requestId: id, resend: false });
    return true;
  }

  /** (G8.43) หยุดกลางทาง: ลงแชตส่วนที่ขายไปแล้ว ผู้เล่นจะได้รู้ว่าอะไรหายไปจากกระเป๋า */
  private chatPart(c: PendingCart): void {
    if (c.sofar) this.host.chat({ kind: "trade", text: TH.d2.chatSoldCart(this.linesText(c.sofar.sold), formatCount(c.sofar.coins)) });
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
      this.chatPart(cart);
    } else if (lock) this.host.outcome({ kind: "lock", ok: false, stackId: lock.stackId });
    if (!QUIET_REJECTS.has(reason)) this.host.notice(reason === "too-far" ? TH.town.tooFar : rejectText(reason), "warn");
    return true;
  }

  /** รอเกินเวลา: บอกครั้งเดียว ปลดปุ่ม · (G14.5) ผลของตะกร้าที่มาช้าภายในหนึ่งนาทียังนับและแจ้ง */
  expire(now: number, timeoutMs: number): void {
    const carts = this.carts.expire(now, timeoutMs);
    const locks = this.locks.expire(now, timeoutMs);
    for (const c of carts) {
      this.host.outcome({ kind: c.data.kind, ok: false });
      this.chatPart(c.data);
      // (G14.5) บอกหมดเวลาแล้ว: คำตอบที่มาช้านับเฉพาะชุดนี้ ไม่ขายชุดต่อไปเอง
      delete c.data.rest;
      delete c.data.sofar;
    }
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
    // (G8.43) ชนิดเดียวกันรวมเป็นรายการเดียว และไม่เกิน CHAT_KINDS ชนิด ขายทีละหลายสิบชิ้นแล้วแชตไม่ล้น
    const total = new Map<string, number>();
    for (const l of lines ?? []) total.set(l.itemTypeId, (total.get(l.itemTypeId) ?? 0) + l.qty);
    const kinds = [...total];
    const text = kinds.slice(0, CHAT_KINDS).map(([id, qty]) => `${this.host.nameOf(id)} ×${formatCount(qty)}`).join(", ");
    return kinds.length > CHAT_KINDS ? TH.d2.moreKinds(text, formatCount(kinds.length - CHAT_KINDS)) : text;
  }

  private record(e: Omit<ShopRequestLog, "at" | "reason"> & { reason?: string }): void {
    const { reason, ...rest } = e;
    this.log.push({ at: this.host.now(), ...rest, ...(reason ? { reason } : {}) });
    if (this.log.length > 80) this.log.shift();
  }
}

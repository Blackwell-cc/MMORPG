import { isExpansionItem } from "@upclass/shared/data/capacity.ts";
// ร้านยา ฝั่งเครื่องผู้เล่น: ซื้อในแท็บซื้อของร้าน D2 (เมือง) และกดปุ่ม 1 ใช้ยา HP (ทุ่ง) · เพิ่มโดยหัวหน้า 13 ธันวาคม 2026
// ปุ่มยืนยันซื้อของร้าน D2 เรียก ShopActions.buy → requestBuy · ผลแจ้งหน้าต่างด้วย shopOutcome kind "buy" (ล้างตะกร้าเมื่อสำเร็จ)
// แยกจาก FieldScene เพื่อให้ฉากแก้น้อยที่สุด ฉากส่งต่อเหตุการณ์มาที่นี่
// เครื่องผู้เล่นส่งคำขอได้อย่างเดียว เงิน ยา HP และคูลดาวน์มาจากเซิร์ฟเวอร์เสมอ (กระเป๋าใน BuyResult/UseItemResult แทนที่ทั้งใบ)
// ห้องที่ไม่มีตัวรับข้อความอาจตัดการเชื่อมต่อ: ซื้อส่งเฉพาะตอนเปิดร้านในเมือง ใช้ยาส่งเฉพาะในทุ่ง
// ราคา · ค่าฟื้น · คูลดาวน์ เป็นค่าทดลอง ยังไม่อนุมัติ
// รอบ 2 (14 ธ.ค. เจ้าของเลือก): ซื้อทั้งตะกร้าหลายชนิดในคำขอเดียว (C2S.buyCart) · เลิกปุ่ม 1
//   ใช้ยาจากช่องลัด 1–8 (G2.12) ที่ผู้เล่นลากยาไปวางเอง (logic/hotbar-items.ts จำไว้ในเครื่องนี้) · คูลดาวน์ร่วมกันทุกขนาด
// (ยา MP · ลูกทีม ข 14 ธ.ค.) คูลดาวน์แยกตามกลุ่ม (ยา HP "hp" · ยา MP "mp") · มานาเต็มไม่ส่ง (รู้มานาจาก S2C.growth) · เลข +MP สีฟ้า
import type Phaser from "phaser";
import type { GrowthSnapshot, InventorySnapshot, ItemStack, RejectedEvent } from "@upclass/shared";
import { consumableOf, restoresMp } from "@upclass/shared/data/consumables.ts";
import { ITEM } from "@upclass/shared/data/items.ts";
import { TUNING } from "../config/tuning.ts";
import { SeenOnce } from "../logic/dedupe.ts";
import { countOf, useBlock } from "../logic/potion.ts";
import { HotbarItems, slotText } from "../logic/hotbar-items.ts";
import { BrewRequests } from "../logic/brew-requests.ts";
import { LATE_ANSWER_MS, PendingRequests } from "../logic/requests.ts";
import { itemName, QUIET_REJECTS, rejectText, TH } from "../logic/text-th.ts";
import { formatCount } from "../art/hud/hud-math.ts";
import type { GameLink } from "../net/link.ts";
import type { BuyCartResult, BuyResult, UseItemResult } from "../net/shop-protocol.ts";
import { FONT } from "../placeholder/world.ts";
import { DEPTH, type HudView, type Vec2 } from "../view/renderer.ts";

const TEXT_RES = Math.min(2, globalThis.devicePixelRatio || 1);

export interface PotionHost {
  readonly link: GameLink;
  readonly hud: HudView;
  readonly scene: Phaser.Scene;
  newRequestId(): string;
  /** ร้านที่เปิดอยู่ (ไม่มี = ปิด) */
  shopNpcId(): string | undefined;
  refreshShop(): void;
  applyInventory(s: InventorySnapshot): void;
  bag(): Iterable<ItemStack>;
  /** อยู่ในทุ่ง (ไม่ใช่เมือง) */
  inField(): boolean;
  serverNow(): number;
  selfPos(): Vec2 | undefined;
  /** (G7.175) ใบวาปกลับเมือง: ข้อความเวลาที่ยังต้องรอหลังสู้ (undefined = ใช้ได้) · leftMs = เวลาจากเซิร์ฟเวอร์ */
  scrollWait?(leftMs?: number): string | undefined;
  /** (G7.175) ส่งคำขอแล้ว: ผู้เล่นขอออกจากที่นี่ หยุด AUTO และนำทาง */
  scrollSent?(): void;
}

type BuyData = { npcId: string; itemTypeId: string; qty: number };
type CartData = { npcId: string; lines: { itemTypeId: string; qty: number }[] };

/** (G14.5) ตะกร้าเดียวกันไหม (ร้าน ชนิด จำนวน · ลำดับไม่สำคัญ) */
const sameCart = (a: CartData, b: CartData): boolean => {
  const key = (c: CartData) => c.npcId + "|" + c.lines.map((l) => l.itemTypeId + "x" + l.qty).sort().join(",");
  return key(a) === key(b);
};

export class PotionControl {
  // (G14.5) คำตอบซื้อที่มาหลังหมดเวลารอยังล้างตะกร้าและแจ้งผล · กดซื้อตะกร้าเดิมซ้ำใช้รหัสเดิม จึงไม่ซื้อสองครั้ง
  private readonly pendingBuys = new PendingRequests<BuyData>(LATE_ANSWER_MS);
  private readonly pendingCarts = new PendingRequests<CartData>(LATE_ANSWER_MS);
  private readonly cartsDone = new SeenOnce(256);
  /** (รอบ 2) ยาบนช่องลัด (G2.12 ทุกช่อง 1–8) */
  readonly slots = new HotbarItems();
  private readonly pendingUses = new PendingRequests<{ itemTypeId: string }>();
  private readonly buysDone = new SeenOnce(256);
  private readonly usesDone = new SeenOnce(256);
  /** ใช้ยาได้อีกเมื่อ (นาฬิกาเซิร์ฟเวอร์) จากคำตอบล่าสุด ต่อกลุ่มคูลดาวน์ */
  private readonly readyAt = new Map<string, number>();
  /** (ยา MP) มานาล่าสุดจาก S2C.growth · ยังไม่รู้ = ไม่ทาย */
  private mana: { mp: number; maxMp: number } | undefined;
  /** ทดสอบ (window.__upclass.potion) */
  readonly buyLog: Array<{ requestId: string; ok: boolean; reason?: string; qty: number; coinsSpent: number; duplicate: boolean; lines?: number }> = [];
  readonly useLog: Array<{ requestId: string; itemTypeId?: string; ok: boolean; reason?: string; healed: number; hpAfter: number; mpRestored?: number; mpAfter?: number; duplicate: boolean; blocked?: string; rejected?: boolean }> = [];

  readonly brew: BrewRequests;

  constructor(private readonly host: PotionHost) {
    this.brew = new BrewRequests(host);
    host.hud.onItemSlotDrop?.((d) => this.onSlotDrop(d));
  }

  /** มีคำขอซื้อรอผล (ShopView.buyPending) */
  get buyPending(): boolean {
    return this.pendingBuys.find(() => true) !== undefined || this.pendingCarts.find(() => true) !== undefined;
  }

  /** ปุ่มยืนยันซื้อของร้าน D2 · (รอบ 2) ทั้งตะกร้าในคำขอเดียว · เซิร์ฟเวอร์เก่าที่ไม่มี buyCart = 1 ชนิดต่อคำขอ */
  buyLines(lines: { itemTypeId: string; qty: number }[]): boolean {
    if (this.host.link.sendBuyCart) return this.requestCart(lines);
    const one = lines.length === 1 ? lines[0] : undefined;
    return one ? this.requestBuy(one.itemTypeId, one.qty) : false;
  }

  /** (รอบ 2) ขอซื้อทั้งตะกร้า 1 ครั้ง (มีคำขอซื้อค้างไม่ส่งเพิ่ม) · requestId ใส่ได้เพื่อทดสอบส่งซ้ำ */
  requestCart(lines: { itemTypeId: string; qty: number }[], requestId?: string): boolean {
    const { link, hud } = this.host;
    const npcId = this.host.shopNpcId();
    if (!npcId || !link.sendBuyCart || lines.length === 0) return false;
    if (link.status !== "connected") {
      hud.notice(TH.notConnected, "warn");
      return false;
    }
    const repeat = requestId !== undefined && this.pendingCarts.has(requestId);
    if (!repeat && this.buyPending) return false;
    const data: CartData = { npcId, lines: lines.map((l) => ({ itemTypeId: l.itemTypeId, qty: l.qty })) };
    const id = requestId ?? this.pendingCarts.lateId((d) => sameCart(d, data)) ?? this.host.newRequestId();
    if (!link.sendBuyCart({ requestId: id, ...data })) return false;
    if (!repeat) this.pendingCarts.add(id, data, performance.now());
    this.host.refreshShop();
    return true;
  }

  /** ขอซื้อ 1 ครั้ง (มีคำขอซื้อค้างไม่ส่งเพิ่ม) · requestId ใส่ได้เพื่อทดสอบส่งซ้ำ */
  requestBuy(itemTypeId: string, qty: number, requestId?: string): boolean {
    const { link, hud } = this.host;
    const npcId = this.host.shopNpcId();
    if (!npcId || !link.sendBuy) return false;
    if (link.status !== "connected") {
      hud.notice(TH.notConnected, "warn");
      return false;
    }
    const repeat = requestId !== undefined && this.pendingBuys.has(requestId);
    if (!repeat && this.pendingBuys.find(() => true) !== undefined) return false;
    const id = requestId ?? this.pendingBuys.lateId((d) => d.npcId === npcId && d.itemTypeId === itemTypeId && d.qty === qty) ?? this.host.newRequestId();
    if (!link.sendBuy({ requestId: id, npcId, itemTypeId, qty })) return false;
    if (!repeat) this.pendingBuys.add(id, { npcId, itemTypeId, qty }, performance.now());
    this.host.refreshShop();
    return true;
  }

  /** บอกหน้าต่างร้านว่าซื้อได้หรือไม่ · (G14.5) คำตอบเก่ามาช้าขณะรอตะกร้าใหม่อยู่: ไม่แตะตะกร้าใหม่ */
  private buyOutcome(o: { ok: boolean; failedKey?: string }): void {
    if (!this.buyPending) this.host.hud.shopOutcome?.({ kind: "buy", ...o });
  }

  /** (รอบ 2) กดเลขช่องลัด 1–8: ใช้ยาที่วางไว้ · ช่องว่าง = ไม่ทำอะไร */
  /** Same pending request and cooldown gates as manual potions. */
  autoUse(itemTypeId: string): void {
    if (this.pendingUses.find(() => true) || this.readyOf(itemTypeId) > this.host.serverNow()) return;
    this.useItem(itemTypeId);
  }

  useSlot(key: string): boolean {
    const itemTypeId = this.slots.get(key);
    return itemTypeId ? this.useItem(itemTypeId) : false;
  }

  /** (G7.175) ใบวาปกลับเมือง: ตรวจสิ่งที่รู้แน่ก่อน เซิร์ฟเวอร์ตัดสินและหักใบ · AUTO ไม่เรียกทางนี้ */
  private useTownScroll(requestId?: string): boolean {
    const { link, hud } = this.host;
    const T = TH.potion.scroll;
    const repeat = requestId !== undefined && this.pendingUses.has(requestId);
    if (!repeat) {
      if (this.pendingUses.find(() => true)) return false;
      const why = !this.host.inField() ? "in-town"
        : (link.state?.players?.get(link.sessionId)?.hp ?? 0) <= 0 ? "dead"
        : countOf([...this.host.bag()], ITEM.townScroll) <= 0 ? "none-left" : undefined;
      const text = why ? T.reasons[why]! : this.host.scrollWait?.();
      if (text) {
        hud.notice(text, "warn");
        this.useLog.push({ requestId: requestId ?? "", itemTypeId: ITEM.townScroll, ok: false, healed: 0, hpAfter: 0, duplicate: false, blocked: why ?? "in-combat" });
        return false;
      }
    }
    if (link.status !== "connected") {
      hud.notice(TH.notConnected, "warn");
      return false;
    }
    const id = requestId ?? this.host.newRequestId();
    if (!link.sendUseItem?.({ requestId: id, itemTypeId: ITEM.townScroll })) return false;
    if (!repeat) this.pendingUses.add(id, { itemTypeId: ITEM.townScroll }, performance.now());
    this.host.scrollSent?.();
    return true;
  }

  /** ใช้ยา: ตรวจสิ่งที่รู้แน่ก่อน (บอกทันที ไม่ส่ง) แล้วส่งคำขอ · requestId ใส่ได้เพื่อทดสอบส่งซ้ำ */
  useItem(itemTypeId: string, requestId?: string): boolean {
    if (isExpansionItem(itemTypeId)) {
      const {link}=this.host;
      if(link.status!=="connected" || this.pendingUses.find(()=>true))return false;
      const id=requestId??this.host.newRequestId();
      if(!link.sendUseItem?.({requestId:id,itemTypeId}))return false;
      this.pendingUses.add(id,{itemTypeId},performance.now());
      return true;
    }
    if (itemTypeId === ITEM.townScroll) return this.useTownScroll(requestId);
    const { link, hud } = this.host;
    const me = link.state?.players?.get(link.sessionId);
    const repeat = requestId !== undefined && this.pendingUses.has(requestId);
    const forMp = restoresMp(consumableOf(itemTypeId));
    const blocked = repeat ? undefined : useBlock({
      inField: this.host.inField(),
      hp: me?.hp ?? 0,
      maxHp: me?.maxHp ?? 0,
      owned: countOf([...this.host.bag()], itemTypeId),
      pending: this.pendingUses.find(() => true) !== undefined,
      serverNow: this.host.serverNow(),
      readyAt: this.readyOf(itemTypeId),
      ...(forMp ? { mana: this.mana ?? {} } : {}),
    });
    if (blocked) {
      if (blocked !== "pending") hud.notice(TH.potion.useReasons[blocked] ?? TH.potion.useFail, "warn");
      this.useLog.push({ requestId: requestId ?? "", itemTypeId, ok: false, healed: 0, hpAfter: me?.hp ?? 0, duplicate: false, blocked });
      return false;
    }
    if (!link.sendUseItem) return false;
    if (link.status !== "connected") {
      hud.notice(TH.notConnected, "warn");
      return false;
    }
    const id = requestId ?? this.host.newRequestId();
    if (!link.sendUseItem({ requestId: id, itemTypeId })) return false;
    if (!repeat) this.pendingUses.add(id, { itemTypeId }, performance.now());
    return true;
  }

  /** (รอบ 2) ผู้เล่นลากยาลงช่อง/ย้ายช่อง/ลากออก */
  private onSlotDrop(d: { from: string; itemTypeId: string; to: string | undefined }): void {
    const { hud } = this.host;
    if (d.to === undefined) {
      if (d.from !== "bag" && this.slots.clear(d.from)) hud.notice(TH.potion.slotCleared(slotText(d.from)), "info");
    } else if (d.from === "bag") {
      if (this.slots.assign(d.to, d.itemTypeId)) hud.notice(TH.potion.slotSet(itemName(d.itemTypeId), slotText(d.to)), "info");
      else {
        // (ลูกทีม ง เฟส 2) บอกเหตุผล: ของนี้ไม่ใช่ยา
        const why = this.slots.assignBlock(d.to, d.itemTypeId);
        hud.notice(why === "potion-keys" ? TH.hotbar.potionKeys : TH.potion.slotOnlyUsable, "warn");
      }
    } else if (!this.slots.move(d.from, d.to) && d.from !== d.to) {
      // ย้าย/สลับไม่ได้ (ช่องต้นทางว่าง)
      hud.notice(TH.hotbar.potionKeys, "warn");
    }
    this.updateSlots();
  }

  /** (รอบ 2) หน้าช่องยาบนแถบลัด · เรียกทุกเฟรม (HUD วาดใหม่เฉพาะตอนเปลี่ยน) */
  updateSlots(): void {
    const bag = [...this.host.bag()];
    // (G2.12) ยาเริ่มต้นจากเซิร์ฟเวอร์ลงช่อง 7 8 ที่ว่าง ครั้งเดียวต่อชนิด (แถบที่บันทึกไว้แล้วก็ได้)
    this.slots.fillStarterPotions(bag);
    this.host.hud.setItemSlots?.(this.slots.faces(bag, this.host.serverNow(), (id) => this.readyOf(id)));
  }

  /** (ยา MP) ฉากส่งต่อ S2C.growth มาให้ (รู้มานาไว้ทาย "full-mp") */
  onGrowth(g: GrowthSnapshot): void {
    this.mana = { mp: g.mp, maxMp: g.maxMp };
  }

  /** กลุ่มคูลดาวน์ของชนิดนี้ (ไม่ใช่ของใช้ = ชื่อชนิดเอง) */
  private groupOf(itemTypeId: string): string {
    return consumableOf(itemTypeId)?.cooldownGroup ?? itemTypeId;
  }

  private readyOf(itemTypeId: string): number {
    return this.readyAt.get(this.groupOf(itemTypeId)) ?? 0;
  }

  onBuyResult(r: BuyResult): void {
    const pending = this.pendingBuys.take(r.requestId);
    const fresh = pending !== undefined && this.buysDone.first(r.requestId);
    this.buyLog.push({ requestId: r.requestId, ok: r.ok, ...(r.reason ? { reason: r.reason } : {}), qty: r.qty, coinsSpent: r.coinsSpent, duplicate: !fresh });
    if (this.buyLog.length > 50) this.buyLog.shift();
    if (!pending) return;
    if (Array.isArray(r.inventory?.stacks)) this.host.applyInventory(r.inventory);
    this.buyOutcome({ ok: r.ok, ...(r.ok ? {} : { failedKey: r.itemTypeId }) });
    this.host.refreshShop();
    if (!fresh) return;
    const { hud } = this.host;
    if (!r.ok) {
      hud.notice((r.reason && TH.potion.buyReasons[r.reason]) || TH.potion.buyFail, "warn");
      return;
    }
    const name = itemName(r.itemTypeId);
    hud.notice(TH.potion.bought(name, r.qty, formatCount(r.coinsSpent)), "good");
    hud.addChat?.({ kind: "trade", text: TH.potion.chatBought(name, r.qty, formatCount(r.coinsSpent)) });
  }

  /** (รอบ 2) ผลซื้อทั้งตะกร้า · สำเร็จ: ตะกร้าว่าง (shopOutcome) แจ้งรายการที่ได้ · ไม่สำเร็จ: บอกเหตุและบรรทัดที่ติด */
  onBuyCartResult(r: BuyCartResult): void {
    const pending = this.pendingCarts.take(r.requestId);
    const fresh = pending !== undefined && this.cartsDone.first(r.requestId);
    const qty = r.bought.reduce((sum, l) => sum + l.qty, 0);
    this.buyLog.push({ requestId: r.requestId, ok: r.ok, ...(r.reason ? { reason: r.reason } : {}), qty, coinsSpent: r.coinsSpent, duplicate: !fresh, lines: r.bought.length });
    if (this.buyLog.length > 50) this.buyLog.shift();
    if (!pending) return;
    if (Array.isArray(r.inventory?.stacks)) this.host.applyInventory(r.inventory);
    this.buyOutcome({ ok: r.ok, ...(r.ok || !r.failedItemTypeId ? {} : { failedKey: r.failedItemTypeId }) });
    this.host.refreshShop();
    if (!fresh) return;
    const { hud } = this.host;
    if (!r.ok) {
      hud.notice((r.reason && TH.potion.buyReasons[r.reason]) || TH.potion.buyFail, "warn");
      return;
    }
    const lines = r.bought.map((l) => `${itemName(l.itemTypeId)} ×${formatCount(l.qty)}`).join(", ");
    hud.notice(TH.potion.boughtCart(lines, formatCount(r.coinsSpent)), "good");
    hud.addChat?.({ kind: "trade", text: TH.potion.boughtCart(lines, formatCount(r.coinsSpent)) });
  }

  onUseItemResult(r: UseItemResult): void {
    const pending = this.pendingUses.take(r.requestId);
    const fresh = pending !== undefined && this.usesDone.first(r.requestId);
    const mp = r.mpRestored !== undefined ? { mpRestored: r.mpRestored, mpAfter: r.mpAfter ?? 0 } : {};
    this.useLog.push({ requestId: r.requestId, itemTypeId: r.itemTypeId, ok: r.ok, ...(r.reason ? { reason: r.reason } : {}), healed: r.healed, hpAfter: r.hpAfter, ...mp, duplicate: !fresh });
    if (this.useLog.length > 50) this.useLog.shift();
    const group = this.groupOf(r.itemTypeId);
    if (r.readyAt > (this.readyAt.get(group) ?? 0)) this.readyAt.set(group, r.readyAt);
    if (!pending) return;
    if (Array.isArray(r.inventory?.stacks)) this.host.applyInventory(r.inventory);
    if (!fresh) return;
    const { hud } = this.host;
    if (isExpansionItem(r.itemTypeId)) {
      hud.notice(r.ok ? (r.itemTypeId===ITEM.bagExpansion ? "ขยายกระเป๋า +5 ช่อง" : "ขยายคลังส่วนตัว +5 ช่อง") : "ใช้ใบขยายไม่ได้ · ตรวจจำนวนและสถานะไอเทม", r.ok?"good":"warn");
      return;
    }
    if (r.itemTypeId === ITEM.townScroll) {
      const T = TH.potion.scroll;
      const wait = r.reason === "in-combat" ? this.host.scrollWait?.(r.leftMs) : undefined;
      if (r.ok) hud.addChat?.({ kind: "system", text: T.used(countOf(r.inventory?.stacks ?? [], ITEM.townScroll)) });
      else hud.notice(wait ?? (r.reason && T.reasons[r.reason]) ?? T.fail, "warn");
      return;
    }
    if (!r.ok) {
      hud.notice((r.reason && TH.potion.useReasons[r.reason]) || TH.potion.useFail, "warn");
      return;
    }
    if (r.mpRestored !== undefined) {
      hud.notice(TH.potion.usedMp(r.mpRestored), "good");
      hud.addChat?.({ kind: "system", text: TH.potion.chatUsedMp(itemName(r.itemTypeId), r.mpRestored) });
      this.showHeal(r.mpRestored, "mp");
      return;
    }
    hud.notice(TH.potion.used(r.healed), "good");
    hud.addChat?.({ kind: "system", text: TH.potion.chatUsed(itemName(r.itemTypeId), r.healed) });
    this.showHeal(r.healed);
  }

  /** ปฏิเสธก่อนตัดสินของคำขอซื้อ/ใช้ที่รออยู่ · true = จัดการแล้ว */
  onRejected(e: RejectedEvent): boolean {
    if (this.brew.rejected(e)) return true;
    const { hud } = this.host;
    if (e.requestId && (this.pendingBuys.take(e.requestId) || this.pendingCarts.take(e.requestId))) {
      this.buyOutcome({ ok: false });
      this.host.refreshShop();
      if (!QUIET_REJECTS.has(e.reason)) hud.notice(e.reason === "too-far" ? TH.town.tooFar : rejectText(e.reason), "warn");
      return true;
    }
    const use = e.requestId ? this.pendingUses.take(e.requestId) : undefined;
    if (e.requestId && use) {
      const texts = use.itemTypeId === ITEM.townScroll ? TH.potion.scroll.reasons : TH.potion.useReasons;
      this.useLog.push({ requestId: e.requestId, ok: false, reason: e.reason, healed: 0, hpAfter: 0, duplicate: false, rejected: true });
      if (!QUIET_REJECTS.has(e.reason)) hud.notice(texts[e.reason] ?? rejectText(e.reason), "warn");
      return true;
    }
    return false;
  }

  expire(now: number): void {
    this.brew.expire(now);
    const buys = this.pendingBuys.expire(now, TUNING.pendingTimeoutMs).length + this.pendingCarts.expire(now, TUNING.pendingTimeoutMs).length;
    const uses = this.pendingUses.expire(now, TUNING.pendingTimeoutMs).length;
    if (buys > 0) this.host.hud.shopOutcome?.({ kind: "buy", ok: false });
    if (buys + uses > 0) {
      this.host.hud.notice(TH.requestTimeout, "warn");
      this.host.refreshShop();
    }
  }

  /** กลับเข้าห้องเดิม: ส่งคำขอที่ค้างซ้ำด้วยรหัสเดิม (เซิร์ฟเวอร์ไม่หักเงิน/ยาซ้ำ) */
  resend(): void {
    this.brew.resend();
    const { link } = this.host;
    for (const { requestId, data } of this.pendingBuys.resendAll(performance.now())) link.sendBuy?.({ requestId, ...data });
    for (const { requestId, data } of this.pendingCarts.resendAll(performance.now())) link.sendBuyCart?.({ requestId, ...data });
    for (const { requestId, data } of this.pendingUses.resendAll(performance.now())) link.sendUseItem?.({ requestId, ...data });
  }

  /** ได้ห้องใหม่ (ย้ายแมพ): คำขอที่ค้างเป็นของห้องเดิม ส่งต่อไม่ได้ · คูลดาวน์ของห้องเดิมไม่ใช้ต่อ (เซิร์ฟเวอร์เริ่มใหม่ต่อห้อง) */
  onRoomChanged(): void {
    this.brew.clear();
    this.pendingBuys.expire(Number.POSITIVE_INFINITY, 0);
    this.pendingCarts.expire(Number.POSITIVE_INFINITY, 0);
    this.pendingUses.expire(Number.POSITIVE_INFINITY, 0);
    this.readyAt.clear();
    this.mana = undefined;
  }

  /** เลข +HP สีเขียว (ยา MP: +MP สีฟ้า) ลอยขึ้นจากตัวเรา (รูปทรงชั่วคราว ไม่มีภาพเอฟเฟกต์ใหม่) */
  private showHeal(amount: number, kind: "hp" | "mp" = "hp"): void {
    // (G15.53) แท็บพับอยู่ ภาพไม่เล่น: ไม่สร้างตัวเลขทิ้งไว้ให้โผล่พร้อมกันตอนกลับมา
    if (typeof document !== "undefined" && document.hidden) return;
    const at = this.host.selfPos();
    if (!at || amount <= 0) return;
    const scene = this.host.scene;
    const text = scene.add
      .text(at.x, at.y - 40, kind === "mp" ? `+${amount} MP` : `+${amount}`, {
        fontFamily: FONT,
        fontSize: "22px",
        fontStyle: "bold",
        color: kind === "mp" ? "#5ab4ff" : "#5ee07a",
        stroke: kind === "mp" ? "#0b1e3a" : "#0b2e14",
        strokeThickness: 4,
        resolution: TEXT_RES,
      })
      .setOrigin(0.5, 1)
      .setDepth(DEPTH.damage);
    scene.tweens.add({
      targets: text,
      y: text.y - 42,
      alpha: { from: 1, to: 0 },
      duration: 900,
      ease: "Cubic.easeOut",
      onComplete: () => text.destroy(),
    });
  }
}

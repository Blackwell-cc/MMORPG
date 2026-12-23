// (G4.26 แชมป์ 23 ธ.ค.) ตัวนับเงินของรอบ AUTO: ได้เงิน จ่ายค่ายา เหลือ และยาเหลือใช้ได้อีกกี่นาที
// เครื่องผู้เล่นนับเพื่อแสดงเท่านั้น (ประมาณ เพราะขายของจริงทีหลังที่ร้าน) · นับเฉพาะผลที่เซิร์ฟเวอร์ยืนยันแล้ว
// ราคาอ่านจากตารางร้าน (sellPriceOf / buyPriceOf) ตัวเลขจึงตามตารางเสมอ

import { ITEM } from "@upclass/shared/data/items.ts";
import { consumableOf, restoresMp } from "@upclass/shared/data/consumables.ts";
import { buyPriceOf, sellPriceOf } from "@upclass/shared/data/shop.ts";

export type PotionKind = "hp" | "mp";

export interface CoinPrices {
  /** ราคาขายต่อชิ้น ไม่มีราคา = undefined (นับ 0) */
  sell(itemTypeId: string): number | undefined;
  /** ราคาซื้อยาต่อขวด ไม่มีราคา = undefined (นับ 0) */
  buy(itemTypeId: string): number | undefined;
}

/** ร้านยาในเมือง (พริม) เป็นราคาที่ผู้เล่นจ่ายจริงเมื่อซื้อยาคืน */
export const POTION_SHOP = "potion-seller";
export const COIN_PRICES: CoinPrices = {
  sell: (id) => sellPriceOf(id),
  buy: (id) => buyPriceOf(POTION_SHOP, id),
};

/** ช่วงที่ใช้คิดอัตราใช้ยาล่าสุด และเงินได้เสียล่าสุด */
export const COIN_WINDOW_MS = 120_000;
/** ล่าน้อยกว่านี้ยังไม่บอกต่อนาที (แสดง "—") */
export const COIN_MIN_MS = 30_000;
/** ใช้ยาในช่วงล่าสุดน้อยกว่านี้ยังไม่เดาว่าเหลือใช้ได้กี่นาที */
export const COIN_MIN_USES = 3;
/** ล่ามานานเท่านี้แล้วช่วงล่าสุดยังขาดทุน จึงขึ้นคำแนะนำ */
export const COIN_LOSING_MS = 120_000;
/** จำรหัสคำขอได้เท่านี้ (กันข้อความซ้ำนับสองครั้ง แม้ข้ามรอบ) */
const SEEN_MAX = 600;

export function potionKind(itemTypeId: string): PotionKind | undefined {
  const def = consumableOf(itemTypeId);
  if (!def) return undefined;
  if (restoresMp(def)) return "mp";
  return def.heal > 0 ? "hp" : undefined;
}

/** จำนวนขวดยาในกระเป๋าแยก HP และ MP (ทุกขนาดรวมกัน) */
export function potionsOwned(bag: Iterable<{ itemTypeId: string; qty: number }>): Record<PotionKind, number> {
  const owned = { hp: 0, mp: 0 };
  for (const s of bag) {
    const kind = potionKind(s.itemTypeId);
    if (kind && s.qty > 0) owned[kind] += s.qty;
  }
  return owned;
}

export interface CoinView {
  /** ยังไม่เคยเปิด AUTO ในหน้านี้ */
  empty: boolean;
  running: boolean;
  /** เวลาที่ล่าในรอบนี้ (ms) หยุดแล้วไม่เดินต่อ */
  ms: number;
  earned: number;
  spent: number;
  net: number;
  /** ต่อนาที · ล่ายังไม่ถึง COIN_MIN_MS = undefined */
  perMin?: { earned: number; spent: number; net: number } | undefined;
  /** นาทีที่ยาเหลือใช้ได้ · ไม่มีข้อมูลพอ = undefined · ยาหมดแล้ว = 0 */
  left: Record<PotionKind, number | undefined>;
  /** ล่านานพอแล้ว และช่วงล่าสุดค่ายามากกว่าเงินที่ได้ */
  losing: boolean;
}

type Mark = { at: number; value: number };

export class AutoCoins {
  private startAt: number | undefined;
  private stopAt: number | undefined;
  private earned = 0;
  private spent = 0;
  /** เหตุการณ์ในช่วงล่าสุด (เก่ากว่า COIN_WINDOW_MS ทิ้ง) */
  private gains: Mark[] = [];
  private costs: Mark[] = [];
  private uses: Record<PotionKind, number[]> = { hp: [], mp: [] };
  private readonly seen = new Set<string>();

  private readonly prices: CoinPrices;
  constructor(prices: CoinPrices = COIN_PRICES) { this.prices = prices; }

  get running(): boolean { return this.startAt !== undefined && this.stopAt === undefined; }

  /** เปิด AUTO: เริ่มนับใหม่ */
  start(now: number): void {
    this.startAt = now;
    this.stopAt = undefined;
    this.earned = this.spent = 0;
    this.gains = [];
    this.costs = [];
    this.uses = { hp: [], mp: [] };
  }

  /** หยุด AUTO: ตัวเลขค้างไว้ตามตอนหยุด */
  stop(now: number): void {
    if (this.running) this.stopAt = now;
  }

  /** ข้อความซ้ำของคำขอเดิม = true (ไม่นับ) · ไม่มีรหัส = นับทุกครั้ง */
  private repeat(kind: string, requestId: string): boolean {
    if (!requestId) return false;
    const key = kind + ":" + requestId;
    if (this.seen.has(key)) return true;
    this.seen.add(key);
    if (this.seen.size > SEEN_MAX) this.seen.delete(this.seen.values().next().value!);
    return false;
  }

  /** เซิร์ฟเวอร์ยืนยันว่าเก็บของได้ qty ชิ้น (เหรียญนับตามจำนวน ของอื่นนับราคาขาย ไม่มีราคา = 0) */
  picked(requestId: string, itemTypeId: string, qty: number, now: number): void {
    if (!this.running || !(qty > 0) || this.repeat("pick", requestId)) return;
    const each = itemTypeId === ITEM.coin ? 1 : (this.prices.sell(itemTypeId) ?? 0);
    const value = each * qty;
    this.earned += value;
    if (value > 0) this.gains.push({ at: now, value });
  }

  /** เซิร์ฟเวอร์ยืนยันว่าใช้ยาขวดนี้แล้ว (คิดราคาซื้อ ไม่มีราคา = 0) */
  used(requestId: string, itemTypeId: string, now: number): void {
    const kind = potionKind(itemTypeId);
    if (!this.running || !kind || this.repeat("use", requestId)) return;
    const value = this.prices.buy(itemTypeId) ?? 0;
    this.spent += value;
    if (value > 0) this.costs.push({ at: now, value });
    this.uses[kind].push(now);
  }

  view(now: number, bag: Iterable<{ itemTypeId: string; qty: number }>): CoinView {
    const owned = potionsOwned(bag);
    const net = this.earned - this.spent;
    if (this.startAt === undefined) {
      return { empty: true, running: false, ms: 0, earned: 0, spent: 0, net: 0, left: { hp: undefined, mp: undefined }, losing: false };
    }
    const end = this.stopAt ?? now;
    const ms = Math.max(0, end - this.startAt);
    const from = end - COIN_WINDOW_MS;
    this.gains = this.gains.filter((m) => m.at > from);
    this.costs = this.costs.filter((m) => m.at > from);
    for (const kind of ["hp", "mp"] as const) this.uses[kind] = this.uses[kind].filter((at) => at > from);
    const span = Math.min(ms, COIN_WINDOW_MS);
    const left = (kind: PotionKind): number | undefined => {
      const count = this.uses[kind].length;
      if (ms < COIN_MIN_MS || count < COIN_MIN_USES) return undefined;
      return owned[kind] / (count / (span / 60_000));
    };
    const minutes = ms / 60_000;
    const sum = (marks: Mark[]) => marks.reduce((t, m) => t + m.value, 0);
    return {
      empty: false,
      running: this.running,
      ms,
      earned: this.earned,
      spent: this.spent,
      net,
      perMin: ms < COIN_MIN_MS ? undefined : { earned: this.earned / minutes, spent: this.spent / minutes, net: net / minutes },
      left: { hp: left("hp"), mp: left("mp") },
      losing: ms >= COIN_LOSING_MS && sum(this.gains) < sum(this.costs),
    };
  }
}

/** จำนวนเต็มมีจุลภาค · ติดลบใช้เครื่องหมายลบจริง (−) */
export function coinText(n: number, sign = false): string {
  const whole = Math.round(n);
  const digits = String(Math.abs(whole)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return whole < 0 ? "−" + digits : sign && whole > 0 ? "+" + digits : digits;
}

/** นาทีที่ยาเหลือ: ไม่มีข้อมูล = "—" */
export function leftText(minutes: number | undefined): string {
  if (minutes === undefined || !Number.isFinite(minutes)) return "—";
  if (minutes <= 0) return "หมดแล้ว";
  if (minutes < 1) return "ไม่ถึง 1 นาที";
  return minutes >= 999 ? "999+ นาที" : `${Math.floor(minutes)} นาที`;
}

export interface CoinCell { label: string; total: string; perMin: string; loss: boolean }
export interface CoinLines { title: string; cells: CoinCell[]; left: string; hint?: string | undefined }

/** ข้อความในแถบเงินของหน้าต่าง AUTO (ทุกตัวเลขเป็นค่าประมาณ) */
export function coinLines(v: CoinView): CoinLines {
  if (v.empty) return { title: "เงินรอบ AUTO · ประมาณ", cells: [], left: "เปิด AUTO แล้วจะนับเงินที่ได้และค่ายาของรอบนั้น (ขายของจริงทีหลังที่ร้าน)" };
  const per = (n: number | undefined, sign = false) => n === undefined ? "— /นาที" : `${coinText(n, sign)} /นาที`;
  const mins = Math.floor(v.ms / 60_000);
  const time = mins < 1 ? "ไม่ถึง 1 นาที" : `${mins} นาที`;
  return {
    title: `${v.running ? "รอบนี้" : "รอบล่าสุด · หยุดแล้ว"} · ล่า ${time} · ประมาณ`,
    cells: [
      { label: "ได้เงิน", total: coinText(v.earned), perMin: per(v.perMin?.earned), loss: false },
      { label: "จ่ายค่ายา", total: coinText(v.spent), perMin: per(v.perMin?.spent), loss: false },
      { label: v.net < 0 ? "เหลือ · ขาดทุน" : "เหลือ", total: coinText(v.net, true), perMin: per(v.perMin?.net, true), loss: v.net < 0 },
    ],
    left: `ยาเหลือใช้ได้อีก · HP ${leftText(v.left.hp)} · MP ${leftText(v.left.mp)}`,
    hint: v.losing ? "2 นาทีล่าสุดค่ายามากกว่าเงินที่ได้ ลองแมพที่มอนแรงขึ้น หรือลดเกณฑ์ใช้ยา" : undefined,
  };
}

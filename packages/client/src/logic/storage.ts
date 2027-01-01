import { boostOf } from "@upclass/shared/boosts.ts";
// หน้าต่างคลัง (N10) ฝั่งเครื่องผู้เล่น · ตรรกะล้วน ไม่มี DOM (เทสต์ด้วย node ได้) · will 14 ธันวาคม 2026
// **ชั่วคราว**: หน้าต่างและข้อความไทยรอภาพจาก Codex และเจ้าของอนุมัติคำ · จำนวนช่องมาจากเซิร์ฟเวอร์ (StorageSnapshot.maxSlots) ไม่ใส่ตัวเลขเอง
// เซิร์ฟเวอร์เป็นคนตัดสินทุกอย่าง ที่นี่คำนวณเพื่อบอกผู้เล่นก่อนส่งเท่านั้น (คลังเต็ม กระเป๋าเต็ม ของที่ย้ายไม่ได้)
import { bagFitCount, bagWeight } from "@upclass/shared/rules/bag-weight.ts";
import type { ItemStack, StorageFailReason, StorageSnapshot, StoredStack } from "@upclass/shared";
import { ITEM, ITEM_TYPES, isCharacterBound } from "@upclass/shared/data/items.ts";
import { tradable } from "@upclass/shared/rules/tradable.ts";
import { allowsEquipment, equipmentOf } from "@upclass/shared/data/equipment.ts";
import { ACCOUNT_STORAGE_LEVEL, type AccountStorageAction, type StorageScope } from "@upclass/shared/data/storage.ts";
import type { AccountStorageSnapshot } from "@upclass/shared";
import { planDeposit } from "@upclass/shared/rules/storage.ts";
import { qtyDigits } from "./qty-text.ts";

/** กองสูงสุดของชนิดนี้ (ตารางของกลาง · ชนิดที่ไม่รู้จักใช้ 9,999 เท่าเซิร์ฟเวอร์) */
export function stackCapOf(itemTypeId: string): number {
  return ITEM_TYPES[itemTypeId]?.maxStack ?? 9999;
}

/** ย้ายเข้าคลังได้ไหม: เงินและกองที่ล็อกฝากไม่ได้ (ของที่สวมไม่อยู่ในกระเป๋าอยู่แล้ว) */
export type DepositCheck = "ok" | "wallet" | "locked" | "bound";

export function depositCheck(line: Pick<ItemStack, "stackId" | "itemTypeId" | "locked">): DepositCheck {
  // เงินอยู่ในกระเป๋าเงิน (บรรทัด currency.coin รหัส "wallet") ไม่ใช่ของฝากได้
  if (line.itemTypeId === ITEM.coin) return "wallet";
  if (isCharacterBound(line.itemTypeId)) return "bound";
  return line.locked === true ? "locked" : "ok";
}

/** ช่อง 0..maxSlots-1 ของคลัง (ไม่มีของ = undefined) · maxSlots ตามเซิร์ฟเวอร์ */
export function storageCells(s: StorageSnapshot): (StoredStack | undefined)[] {
  const cells: (StoredStack | undefined)[] = Array.from({ length: Math.max(0, s.maxSlots) }, () => undefined);
  for (const st of s.stacks) if (st.slot >= 0 && st.slot < cells.length) cells[st.slot] = st;
  return cells;
}

export function usedStorageSlots(s: StorageSnapshot): number {
  return s.stacks.length;
}

export function freeStorageSlots(s: StorageSnapshot): number {
  return Math.max(0, s.maxSlots - s.stacks.length);
}

/** (G7.162 เจ้าของสั่ง 31 ธ.ค. 2026) คลิกของแล้วย้ายเท่าไร: ทั้งกอง · ครึ่งกอง · เปิดกล่องใส่จำนวน */
export type MoveMode = "all" | "half" | "ask";
export const MOVE_MODES: readonly MoveMode[] = ["all", "half", "ask"];

/** คีย์ลัดชนะปุ่มที่เลือกไว้: Ctrl+คลิก = ใส่จำนวน · Shift+คลิก = ครึ่งกอง · คลิกเปล่า = ตามปุ่ม (คลิกขวา = ใส่จำนวน อยู่ที่หน้าต่าง) */
export function moveModeOf(e: { shiftKey?: boolean; ctrlKey?: boolean }, picked: MoveMode = "all"): MoveMode {
  return e.ctrlKey ? "ask" : e.shiftKey ? "half" : picked;
}

/** จำนวนที่จะย้ายจากกองที่มี have ชิ้น · ครึ่งกองเลขคี่ปัดขึ้น · ได้ 1 ถึง have เสมอ (เซิร์ฟเวอร์ตรวจซ้ำ) */
export function moveQty(have: number, how: Exclude<MoveMode, "ask"> = "all"): number {
  const max = Math.max(1, Math.floor(have));
  return how === "half" ? Math.ceil(max / 2) : max;
}

/** ย้ายได้มากสุดกี่ชิ้น และติดที่อะไร: ของมีแค่นั้น · ช่องคลังเหลือแค่นั้น · กระเป๋ารับน้ำหนักได้แค่นั้น */
export interface MoveLimit {
  max: number;
  why: "have" | "storage" | "bag";
}

export function depositLimit(s: StorageSnapshot, line: Pick<ItemStack, "itemTypeId" | "qty">): MoveLimit {
  const cap = stackCapOf(line.itemTypeId);
  // ที่ว่างแบบเดียวกับ planDeposit: เติมช่องชนิดเดียวกันที่ยังไม่เต็ม แล้วเปิดช่องใหม่
  const room = s.stacks.reduce((n, st) => n + (st.itemTypeId === line.itemTypeId ? Math.max(0, cap - st.qty) : 0), freeStorageSlots(s) * cap);
  return room < line.qty ? { max: room, why: "storage" } : { max: line.qty, why: "have" };
}

export function withdrawLimit(bag: readonly Pick<ItemStack, "stackId" | "itemTypeId" | "qty" | "locked">[], capacity: number, stack: Pick<StoredStack, "itemTypeId" | "qty">): MoveLimit {
  const fits = bagFitCount(bagWeight(bag), capacity, stack.itemTypeId);
  return fits < stack.qty ? { max: fits, why: "bag" } : { max: stack.qty, why: "have" };
}

/** ตัวเลขที่พิมพ์: เหลือเฉพาะตัวเลข เกินที่ย้ายได้ = บีบลงทันที (over) · ว่างได้ระหว่างพิมพ์ */
export function typedQty(raw: string, max: number): { text: string; over: boolean } {
  const text = qtyDigits(raw);
  return Number(text) > max ? { text: String(max), over: true } : { text, over: false };
}

/** ฝากแล้วคลังมีที่ไหม (วางครบหรือไม่ได้เลย แบบเดียวกับเซิร์ฟเวอร์) */
export function depositFits(s: StorageSnapshot, itemTypeId: string, qty: number): boolean {
  if (!Number.isSafeInteger(qty) || qty < 1) return false;
  return planDeposit(s.stacks, itemTypeId, qty, stackCapOf(itemTypeId), s.maxSlots) !== undefined;
}

/**
 * ถอนแล้วกระเป๋ารับน้ำหนักไหวไหม · capacity เป็น WT (G7.3) · เซิร์ฟเวอร์ตัดสินจริงด้วยสูตรเดียวกัน
 */
export function withdrawFits(bag: readonly Pick<ItemStack, "stackId" | "itemTypeId" | "qty" | "locked">[], capacity: number, itemTypeId: string, qty: number): boolean {
  return bagFitCount(bagWeight(bag), capacity, itemTypeId) >= qty;
}

/** ผลฝาก/ถอนที่ผู้เล่นต้องเห็นก่อนส่ง (ไม่ส่งถ้าไม่ใช่ "ok") */
export type MoveVerdict = "ok" | "wallet" | "locked" | "bound" | "storage-full" | "bag-full";

export function depositVerdict(s: StorageSnapshot, line: Pick<ItemStack, "stackId" | "itemTypeId" | "locked">, qty: number): MoveVerdict {
  if(s.personalUnlocked===false)return "storage-full";
  const c = depositCheck(line);
  if (c !== "ok") return c;
  return depositFits(s, line.itemTypeId, qty) ? "ok" : "storage-full";
}

export function withdrawVerdict(bag: readonly Pick<ItemStack, "stackId" | "itemTypeId" | "qty" | "locked">[], capacity: number, stack: StoredStack, qty: number): MoveVerdict {
  return withdrawFits(bag, capacity, stack.itemTypeId, qty) ? "ok" : "bag-full";
}

/** คำขอฝาก/ถอนที่รอผล (จับคู่ด้วย requestId ตอนผลกลับมาเพื่อแจ้งชื่อของ) */
export type StorageData = { kind: "deposit"; stackId: string; itemTypeId: string; qty: number; scope?: StorageScope; expectedRevision?:number } | { kind: "withdraw"; slot: number; itemTypeId: string; qty: number; scope?: StorageScope; expectedRevision?:number } | {kind:"access"; action:AccountStorageAction};

export function accountStorageGate(account:AccountStorageSnapshot|undefined):StorageFailReason|undefined {
  if(!account)return "account-required";
  if(account.level<ACCOUNT_STORAGE_LEVEL)return "account-level";
  if(!account.unlocked)return "account-locked";
}
export function accountItemReason(account:AccountStorageSnapshot|undefined,id:string,kind:"deposit"|"withdraw"):StorageFailReason|undefined {
  const gate=accountStorageGate(account);if(gate)return gate;
  if(isCharacterBound(id)||boostOf(id)?.bound)return "bound";
  if(!tradable(id))return "account-item";
  if(kind==="withdraw"){
    const gear=equipmentOf(id);
    if(gear && account!.level<gear.minLevel)return "item-level";
    if(gear && !allowsEquipment(gear,account!.role))return "item-class";
  }
}

/** เหตุปฏิเสธที่เซิร์ฟเวอร์ตอบ (StorageFailReason) · ข้อความไทยอยู่ TH.storage.reasons */
export type { StorageFailReason };


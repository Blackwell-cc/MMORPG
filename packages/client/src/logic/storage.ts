// หน้าต่างคลัง (N10) ฝั่งเครื่องผู้เล่น · ตรรกะล้วน ไม่มี DOM (เทสต์ด้วย node ได้) · will 14 ธันวาคม 2026
// **ชั่วคราว**: หน้าต่างและข้อความไทยรอภาพจาก Codex และเจ้าของอนุมัติคำ · จำนวนช่องมาจากเซิร์ฟเวอร์ (StorageSnapshot.maxSlots) ไม่ใส่ตัวเลขเอง
// เซิร์ฟเวอร์เป็นคนตัดสินทุกอย่าง ที่นี่คำนวณเพื่อบอกผู้เล่นก่อนส่งเท่านั้น (คลังเต็ม กระเป๋าเต็ม ของที่ย้ายไม่ได้)
import type { ItemStack, StorageFailReason, StorageSnapshot, StoredStack } from "@upclass/shared";
import { ITEM, ITEM_TYPES } from "@upclass/shared/data/items.ts";
import { planDeposit } from "@upclass/shared/rules/storage.ts";

/** กองสูงสุดของชนิดนี้ (ตารางของกลาง · ชนิดที่ไม่รู้จักใช้ 9,999 เท่าเซิร์ฟเวอร์) */
export function stackCapOf(itemTypeId: string): number {
  return ITEM_TYPES[itemTypeId]?.maxStack ?? 9999;
}

/** ย้ายเข้าคลังได้ไหม: เงินและกองที่ล็อกฝากไม่ได้ (ของที่สวมไม่อยู่ในกระเป๋าอยู่แล้ว) */
export type DepositCheck = "ok" | "wallet" | "locked";

export function depositCheck(line: Pick<ItemStack, "stackId" | "itemTypeId" | "locked">): DepositCheck {
  // เงินอยู่ในกระเป๋าเงิน (บรรทัด currency.coin รหัส "wallet") ไม่ใช่ของฝากได้
  if (line.itemTypeId === ITEM.coin) return "wallet";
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

/**
 * จำนวนที่จะย้าย: ช่องจำนวนว่าง/ไม่ใช่เลข = ทั้งกอง · shift = 1 ชิ้น · ไม่งั้นตามช่องจำนวน (ปัดลง ไม่เกินที่มี ไม่ต่ำกว่า 1)
 * ตั้งใจให้ผลเป็นจำนวนเต็ม 1..have เสมอ (เซิร์ฟเวอร์ตรวจซ้ำ)
 */
export function moveQty(have: number, box: string | number | undefined, shift: boolean): number {
  const max = Math.max(1, Math.floor(have));
  if (shift) return 1;
  if (box === undefined || box === "") return max;
  const n = typeof box === "number" ? box : Number(box);
  if (!Number.isFinite(n)) return max;
  return Math.min(max, Math.max(1, Math.floor(n)));
}

/** ฝากแล้วคลังมีที่ไหม (วางครบหรือไม่ได้เลย แบบเดียวกับเซิร์ฟเวอร์) */
export function depositFits(s: StorageSnapshot, itemTypeId: string, qty: number): boolean {
  if (!Number.isSafeInteger(qty) || qty < 1) return false;
  return planDeposit(s.stacks, itemTypeId, qty, stackCapOf(itemTypeId), s.maxSlots) !== undefined;
}

/**
 * ถอนแล้วกระเป๋ามีที่ไหม (บอกคร่าว ๆ: เต็มแน่ ๆ เมื่อกระเป๋าครบ capacity และไม่มีกองชนิดเดียวกัน ไม่ล็อก ที่เหลือพอรับ)
 * ไม่แน่ใจ = true ให้เซิร์ฟเวอร์ตัดสิน
 */
export function withdrawFits(bag: readonly Pick<ItemStack, "stackId" | "itemTypeId" | "qty" | "locked">[], capacity: number, itemTypeId: string, qty: number): boolean {
  const used = bag.filter((l) => l.itemTypeId !== ITEM.coin).length;
  if (used < capacity) return true;
  const cap = stackCapOf(itemTypeId);
  const first = Math.min(qty, cap);
  return bag.some((l) => l.itemTypeId === itemTypeId && l.locked !== true && l.qty + first <= cap);
}

/** ผลฝาก/ถอนที่ผู้เล่นต้องเห็นก่อนส่ง (ไม่ส่งถ้าไม่ใช่ "ok") */
export type MoveVerdict = "ok" | "wallet" | "locked" | "storage-full" | "bag-full";

export function depositVerdict(s: StorageSnapshot, line: Pick<ItemStack, "stackId" | "itemTypeId" | "locked">, qty: number): MoveVerdict {
  const c = depositCheck(line);
  if (c !== "ok") return c;
  return depositFits(s, line.itemTypeId, qty) ? "ok" : "storage-full";
}

export function withdrawVerdict(bag: readonly Pick<ItemStack, "stackId" | "itemTypeId" | "qty" | "locked">[], capacity: number, stack: StoredStack, qty: number): MoveVerdict {
  return withdrawFits(bag, capacity, stack.itemTypeId, qty) ? "ok" : "bag-full";
}

/** คำขอฝาก/ถอนที่รอผล (จับคู่ด้วย requestId ตอนผลกลับมาเพื่อแจ้งชื่อของ) */
export type StorageData = { kind: "deposit"; stackId: string; itemTypeId: string; qty: number } | { kind: "withdraw"; slot: number; itemTypeId: string; qty: number };

/** เหตุปฏิเสธที่เซิร์ฟเวอร์ตอบ (StorageFailReason) · ข้อความไทยอยู่ TH.storage.reasons */
export type { StorageFailReason };


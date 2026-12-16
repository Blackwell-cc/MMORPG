// "ฝากทั้งหมด" / "เบิกทั้งหมด" ของหน้าต่างคลัง (N19) · ตรรกะล้วน ไม่มี DOM · will 14 ธันวาคม 2026
// **ชั่วคราว** ข้อความไทยรอเจ้าของอนุมัติ (TH.storage) · ไม่เพิ่มข้อความใน protocol: ใช้คำขอฝาก/ถอนทีละกองเดิม ส่งทีละคำขอเรียงกัน
// ทุกครั้งที่ผลกลับมา กระเป๋าและคลังถูกแทนที่ทั้งใบ จึงคิดใหม่จากสถานะล่าสุดเสมอ (ไม่ใช้รายการเก่าที่คิดไว้ตอนเริ่ม)
// หยุดที่คำขอแรกที่ไม่สำเร็จ ไม่ลองซ้ำเป็นวง
import type { ItemStack, StorageSnapshot } from "@upclass/shared";
import { depositCheck, depositVerdict, withdrawVerdict } from "./storage.ts";

export type BulkKind = "deposit" | "withdraw";

/** กองที่จะย้ายขั้นถัดไป (ย้ายทั้งกอง) */
export type BulkMove =
  | { kind: "deposit"; stackId: string; itemTypeId: string; qty: number }
  | { kind: "withdraw"; slot: number; itemTypeId: string; qty: number };

/** done = ไม่เหลืออะไรให้ย้าย · move = ส่งกองนี้ต่อ · stop = หยุด (เหตุตรงกับ TH.storage.reasons) */
export type BulkPlan = { done: true } | { move: BulkMove } | { stop: "storage-full" | "bag-full" };

type BagLine = Pick<ItemStack, "stackId" | "itemTypeId" | "qty" | "locked">;

/** (G8.19 แชมป์) ย้ายเฉพาะชนิดที่ตรงคำค้น/หมวดที่หน้าต่างเลือกอยู่ · ไม่ส่ง = ทุกชนิด */
export type BulkKeep = (itemTypeId: string) => boolean;

/** กองในกระเป๋าที่ฝากได้ (เรียงตามที่หน้าต่างแสดง) · เงินและกองล็อกข้ามเหมือนคลิกทีละกอง */
export function depositable(bag: readonly BagLine[], keep?: BulkKeep): BagLine[] {
  return bag.filter((l) => depositCheck(l) === "ok" && (!keep || keep(l.itemTypeId)));
}

/** จำนวนกองที่ฝาก/เบิกทั้งหมดได้ตอนนี้ (ใช้เปิด/ปิดปุ่ม และนับ "X จาก N") */
export function bulkCount(kind: BulkKind, bag: readonly BagLine[], storage: StorageSnapshot, keep?: BulkKeep): number {
  return kind === "deposit" ? depositable(bag, keep).length : storage.stacks.filter((s) => !keep || keep(s.itemTypeId)).length;
}

/** ขั้นถัดไปจากสถานะล่าสุด: ฝาก = กองแรกที่ฝากได้ · เบิก = ช่องคลังเลขน้อยสุด · ตรวจคลังเต็ม/กระเป๋าเต็มก่อนส่ง (เซิร์ฟเวอร์ตัดสินอีกที) */
export function planBulkStep(kind: BulkKind, bag: readonly BagLine[], storage: StorageSnapshot, bagCapacity: number, keep?: BulkKeep): BulkPlan {
  if (kind === "deposit") {
    const line = depositable(bag, keep)[0];
    if (!line) return { done: true };
    if (depositVerdict(storage, line, line.qty) !== "ok") return { stop: "storage-full" };
    return { move: { kind, stackId: line.stackId, itemTypeId: line.itemTypeId, qty: line.qty } };
  }
  const stack = storage.stacks.filter((s) => !keep || keep(s.itemTypeId)).sort((a, b) => a.slot - b.slot)[0];
  if (!stack) return { done: true };
  if (withdrawVerdict(bag, bagCapacity, stack, stack.qty) !== "ok") return { stop: "bag-full" };
  return { move: { kind, slot: stack.slot, itemTypeId: stack.itemTypeId, qty: stack.qty } };
}

export interface BulkText {
  depositDone: (n: number) => string;
  withdrawDone: (n: number) => string;
  nothing: (kind: BulkKind, reason: string) => string;
  partial: (kind: BulkKind, moved: number, total: number, reason: string) => string;
  nothingToMove: (kind: BulkKind) => string;
}

/**
 * ข้อความสรุปเดียวเมื่อจบ: reason ว่าง = ย้ายครบ · ย้ายไม่ได้เลย = บอกเหตุ (ไม่ใช่ "0 จาก N") · ย้ายได้บางส่วน = X จาก N พร้อมเหตุ
 * total 0 และไม่มีเหตุ = ไม่มีอะไรให้ย้าย
 */
export function bulkSummary(text: BulkText, kind: BulkKind, moved: number, total: number, reason?: string): string {
  if (reason === undefined) {
    if (moved === 0) return text.nothingToMove(kind);
    return kind === "deposit" ? text.depositDone(moved) : text.withdrawDone(moved);
  }
  return moved === 0 ? text.nothing(kind, reason) : text.partial(kind, moved, total, reason);
}

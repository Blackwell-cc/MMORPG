// กติกาวางของในคลัง (N10) · เพิ่มโดย will 14 ธันวาคม 2026
// เซิร์ฟเวอร์ตัดสินด้วยฟังก์ชันนี้ (ทั้งตัว SQLite และตัวในหน่วยความจำ) เครื่องผู้เล่นใช้แสดงตัวอย่างได้ แต่ห้ามถือเป็นผลจริง
import type { StoredStack } from "../protocol.ts";

/** เติมช่อง slot เพิ่ม add ชิ้น · fresh = เปิดช่องใหม่ (ไม่งั้นรวมเข้าช่องเดิมชนิดเดียวกัน) */
export interface StoragePlacement {
  slot: number;
  add: number;
  fresh: boolean;
}

/**
 * วางของ qty ชิ้นชนิด itemTypeId ลงคลังที่มี existing อยู่แล้ว · กองละไม่เกิน cap (1 = ซ้อนไม่ได้ ช่องละชิ้น)
 * รวมเข้าช่องชนิดเดียวกันที่ยังไม่เต็มก่อน (เลขช่องน้อยก่อน) ที่เหลือเปิดช่องว่างเลขน้อยสุดทีละไม่เกิน cap
 * ช่องไม่พอทั้งหมด = undefined (ไม่วางบางส่วน)
 */
export function planDeposit(
  existing: readonly StoredStack[],
  itemTypeId: string,
  qty: number,
  cap: number,
  maxSlots: number,
): StoragePlacement[] | undefined {
  if (!Number.isSafeInteger(qty) || qty < 1) throw new RangeError("qty ต้องเป็นจำนวนเต็มตั้งแต่ 1");
  if (!Number.isSafeInteger(cap) || cap < 1) throw new RangeError("cap ต้องเป็นจำนวนเต็มตั้งแต่ 1");
  const plan: StoragePlacement[] = [];
  let left = qty;
  const sorted = [...existing].sort((a, b) => a.slot - b.slot);
  for (const s of sorted) {
    if (left === 0) break;
    if (s.itemTypeId !== itemTypeId || s.qty >= cap) continue;
    const add = Math.min(left, cap - s.qty);
    plan.push({ slot: s.slot, add, fresh: false });
    left -= add;
  }
  const used = new Set(sorted.map((s) => s.slot));
  for (let slot = 0; slot < maxSlots && left > 0; slot++) {
    if (used.has(slot)) continue;
    const add = Math.min(left, cap);
    plan.push({ slot, add, fresh: true });
    left -= add;
  }
  return left > 0 ? undefined : plan;
}

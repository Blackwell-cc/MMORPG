// คลังจำลองของโหมด ?fake=1 · will 14 ธันวาคม 2026 (N10)
// กติกาเดียวกับเซิร์ฟเวอร์จริง (server/src/items/storage-service.ts + sqlite-backend.ts): ซ้อนได้รวมช่อง ซ้อนไม่ได้ช่องละชิ้น (planDeposit ตัวเดียวกัน)
// คลังเต็ม = ไม่ย้ายอะไร · กระเป๋าเต็ม = ไม่ย้ายอะไร · เงิน/กองที่ล็อกฝากไม่ได้ · requestId เดิมที่สำเร็จ = ผลเดิม ไม่ย้ายซ้ำ
// โหมดจำลองไม่มีเมืองและไม่มีระยะ จึงไม่ตรวจระยะ (เซิร์ฟเวอร์จริงตรวจ) · ไม่เก็บถาวร (โหลดหน้าใหม่ = คลังว่าง)
import { bagCapacity, bagWeight, itemWeight } from "@upclass/shared/rules/bag-weight.ts";
import type { ItemStack, StorageFailReason, StoredStack } from "@upclass/shared";
import { ITEM } from "@upclass/shared/data/items.ts";
import { STORAGE_SLOTS } from "@upclass/shared/data/storage.ts";
import { planDeposit } from "@upclass/shared/rules/storage.ts";
import { stackCapOf } from "../logic/storage.ts";

export interface FakeStorageAnswer {
  requestId: string;
  ok: boolean;
  reason?: StorageFailReason;
  kind: "deposit" | "withdraw";
  itemTypeId: string;
  qty: number;
}

export class FakeStorage {
  private readonly slots = new Map<number, StoredStack>();
  private readonly answers = new Map<string, FakeStorageAnswer>();

  constructor(
    /** ความจุกระเป๋าของโหมดจำลอง (WT) */
    private readonly maxWeight: number = bagCapacity(5),
    private readonly maxSlots = STORAGE_SLOTS,
  ) {}

  snapshot(): { maxSlots: number; stacks: StoredStack[] } {
    return { maxSlots: this.maxSlots, stacks: [...this.slots.values()].sort((a, b) => a.slot - b.slot).map((s) => ({ ...s })) };
  }

  /** ฝาก/ถอนครั้งเดียวต่อ requestId · แก้ bag (กระเป๋าของโหมดจำลอง) ตรง ๆ เมื่อสำเร็จ */
  handle(kind: "deposit" | "withdraw", msg: Record<string, unknown>, bag: Map<string, ItemStack>): FakeStorageAnswer {
    const requestId = typeof msg.requestId === "string" ? msg.requestId : "";
    const seen = this.answers.get(requestId);
    if (seen) return { ...seen };
    const fail = (reason: StorageFailReason): FakeStorageAnswer => ({ requestId, ok: false, reason, kind, itemTypeId: "", qty: 0 });
    const qty = msg.qty;
    if (typeof qty !== "number" || !Number.isSafeInteger(qty) || qty < 1) return fail("bad-qty");
    const ok = (itemTypeId: string): FakeStorageAnswer => {
      const a: FakeStorageAnswer = { requestId, ok: true, kind, itemTypeId, qty };
      this.answers.set(requestId, a);
      return { ...a };
    };

    if (kind === "deposit") {
      const stack = typeof msg.stackId === "string" ? bag.get(msg.stackId) : undefined;
      if (!stack || stack.itemTypeId === ITEM.coin) return fail("not-found");
      if (stack.locked) return fail("locked");
      if (qty > stack.qty) return fail("not-enough");
      const plan = planDeposit([...this.slots.values()], stack.itemTypeId, qty, stackCapOf(stack.itemTypeId), this.maxSlots);
      if (!plan) return fail("storage-full");
      stack.qty -= qty;
      if (stack.qty <= 0) bag.delete(stack.stackId);
      for (const p of plan) {
        const at = this.slots.get(p.slot);
        if (at) at.qty += p.add;
        else this.slots.set(p.slot, { slot: p.slot, itemTypeId: stack.itemTypeId, qty: p.add });
      }
      return ok(stack.itemTypeId);
    }

    const slot = typeof msg.slot === "number" && Number.isSafeInteger(msg.slot) ? msg.slot : -1;
    const row = this.slots.get(slot);
    if (!row) return fail("not-found");
    if (qty > row.qty) return fail("not-enough");
    if (bagWeight(bag.values()) + itemWeight(row.itemTypeId) * qty > this.maxWeight) return fail("bag-full");
    // กระเป๋า: ทำบนสำเนา แล้วแทนที่ตอนจบ (เต็ม = ไม่เปลี่ยนอะไร)
    const next = new Map([...bag].map(([id, s]) => [id, { ...s }]));
    const cap = stackCapOf(row.itemTypeId);
    for (let left = qty; left > 0; ) {
      const n = Math.min(left, cap);
      const target = [...next.values()].reverse().find((s) => s.itemTypeId === row.itemTypeId && !s.locked && s.qty + n <= cap);
      if (target) target.qty += n;
      else {
        const stackId = `fs-${requestId}-${left}`;
        next.set(stackId, { stackId, itemTypeId: row.itemTypeId, qty: n });
      }
      left -= n;
    }
    bag.clear();
    for (const [id, s] of next) bag.set(id, s);
    row.qty -= qty;
    if (row.qty <= 0) this.slots.delete(slot);
    return ok(row.itemTypeId);
  }
}

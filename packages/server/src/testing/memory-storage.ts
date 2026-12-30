// คลัง N10 แบบเก็บในหน่วยความจำ (คู่กับ SQLite รุ่น 9) · เพิ่มโดย will 14 ธันวาคม 2026
// ใช้ทดสอบและเปิดเล่นในเครื่องเท่านั้น ปิดเซิร์ฟเวอร์แล้วหาย · กติกาเดียวกับตัว SQLite (เทสต์ชุดเดียวกันรันทั้งสองตัว)
// ทำงานบนสำเนากระเป๋าและคลัง แล้วแทนที่ของจริงตอนจบครั้งเดียว: พังกลางทาง = ไม่มีอะไรเปลี่ยน (แทนรายการฐานข้อมูล)
import { randomUUID } from "node:crypto";
import type { ItemStack, StoredStack } from "@upclass/shared";
import { ITEM, isCharacterBound } from "@upclass/shared/data/items.ts";
import { BAG_WEIGHT, bagWeight, itemWeight } from "@upclass/shared/rules/bag-weight.ts";
import { planDeposit } from "@upclass/shared/rules/storage.ts";
import type { BagRules, StorageFail, StorageLedger, StorageRecord } from "../persistence/types.ts";

/** bags = กระเป๋าของตัวจำลอง (ใช้ร่วมกับ getInventory) · เงินในตัวจำลองเป็นกองในกระเป๋า แต่ฝากไม่ได้เหมือนกระเป๋าเงินของ SQLite */
export function createMemoryStorageLedger(bags: Map<string, ItemStack[]>, hasPlayer: (playerId: string) => boolean): StorageLedger {
  const storages = new Map<string, StoredStack[]>();
  const requests = new Map<string, StorageRecord>();
  const key = (playerId: string, requestId: string) => `${playerId}\u0000${requestId}`;

  const bagCopy = (playerId: string) => (bags.get(playerId) ?? []).map((s) => ({ ...s }));
  const storeCopy = (playerId: string) => (storages.get(playerId) ?? []).map((s) => ({ ...s }));

  function begin(playerId: string, requestId: string): StorageRecord | undefined {
    const prior = requests.get(key(playerId, requestId));
    if (prior) return { ...prior };
    if (!hasPlayer(playerId)) throw new Error(`ไม่พบผู้เล่น ${playerId}`);
    return undefined;
  }

  function commit(playerId: string, bag: ItemStack[], store: StoredStack[], record: StorageRecord): StorageRecord {
    bags.set(playerId, bag);
    storages.set(playerId, store.sort((a, b) => a.slot - b.slot));
    requests.set(key(playerId, record.requestId), record);
    return { ...record };
  }

  return {
    async getStorage(playerId) {
      return storeCopy(playerId).sort((a, b) => a.slot - b.slot);
    },
    async findStorage(playerId, requestId) {
      const r = requests.get(key(playerId, requestId));
      return r ? { ...r } : undefined;
    },
    async commitDeposit({ requestId, playerId, stackId, qty, maxSlots, stackCap }): Promise<StorageRecord | StorageFail> {
      const prior = begin(playerId, requestId);
      if (prior) return prior;
      const bag = bagCopy(playerId);
      const at = bag.findIndex((s) => s.stackId === stackId && s.itemTypeId !== ITEM.coin);
      if (at < 0) return { reason: "not-found" };
      const stack = bag[at]!;
      if (stack.locked) return { reason: "locked" };
      if (isCharacterBound(stack.itemTypeId)) return { reason: "bound" };
      if (qty > stack.qty) return { reason: "not-enough" };
      const store = storeCopy(playerId);
      const plan = planDeposit(store, stack.itemTypeId, qty, stackCap(stack.itemTypeId), maxSlots);
      if (!plan) return { reason: "storage-full" };
      if (qty === stack.qty) bag.splice(at, 1);
      else stack.qty -= qty;
      for (const p of plan) {
        const found = store.find((s) => s.slot === p.slot);
        if (found) found.qty += p.add;
        else store.push({ slot: p.slot, itemTypeId: stack.itemTypeId, qty: p.add });
      }
      return commit(playerId, bag, store, { requestId, kind: "deposit", itemTypeId: stack.itemTypeId, qty });
    },
    async commitWithdraw({ requestId, playerId, slot, qty, bagRules }): Promise<StorageRecord | StorageFail> {
      const prior = begin(playerId, requestId);
      if (prior) return prior;
      const store = storeCopy(playerId);
      const at = store.findIndex((s) => s.slot === slot);
      if (at < 0) return { reason: "not-found" };
      const row = store[at]!;
      if (qty > row.qty) return { reason: "not-enough" };
      const rules = bagRules(row.itemTypeId);
      if (qty === row.qty) store.splice(at, 1);
      else row.qty -= qty;
      const bag = bagCopy(playerId);
      // (G7.3) ตัวจำลองไม่มีสเตตัส: ใช้ความจุฐาน
      if (bagWeight(bag) + itemWeight(row.itemTypeId) * qty > (rules.maxWeight ?? BAG_WEIGHT.base)) return { reason: "bag-full" };
      if (!addManyToBag(bag, row.itemTypeId, qty, rules)) return { reason: "bag-full" };
      return commit(playerId, bag, store, { requestId, kind: "withdraw", itemTypeId: row.itemTypeId, qty });
    },
  };
}

/** แบบเดียวกับ SqliteSaveBackend #addManyToBag: ทีละไม่เกินเพดานกอง รวมเข้ากองล่าสุดที่ไม่ล็อกถ้าใส่ได้ทั้งก้อน ไม่งั้นเปิดกองใหม่ (เงินไม่นับช่อง) */
function addManyToBag(bag: ItemStack[], itemTypeId: string, qty: number, rules: BagRules): boolean {
  for (let left = qty; left > 0; ) {
    const n = Math.min(left, rules.maxStackQty);
    let target: ItemStack | undefined;
    for (let i = bag.length - 1; rules.stackable && i >= 0 && !target; i--) {
      const s = bag[i]!;
      if (s.itemTypeId === itemTypeId && !s.locked && s.qty <= rules.maxStackQty - n) target = s;
    }
    if (target) target.qty += n;
    else if (bag.filter((s) => s.itemTypeId !== ITEM.coin).length >= rules.maxBagStacks) return false;
    else bag.push({ stackId: randomUUID(), itemTypeId, qty: n });
    left -= n;
  }
  return true;
}

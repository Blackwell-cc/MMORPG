// กระเป๋าที่ส่งให้ผู้เล่นต้องอ่านกองและช่องสวมจากสถานะเดียวกัน · หัวหน้าเพิ่มตอนตรวจ 14 ธันวาคม 2026
// จำลองงานสวมที่ค้างอยู่ commit แทรกทันทีที่การอ่านแรกคืนค่า (microtask) · ของ 1 ชิ้นต้องอยู่ที่เดียวพอดี
import { test } from "node:test";
import assert from "node:assert/strict";
import type { EquippedItem, ItemStack } from "@upclass/shared";
import { inventorySnapshot } from "../../src/items/inventory-snapshot.ts";
import type { ServerServices } from "../../src/services.ts";

test("ไม่มีงานสวมแทรกระหว่างอ่านกระเป๋ากับอ่านช่องสวม: ดาบอยู่ที่เดียวพอดี", async () => {
  let bag: ItemStack[] = [{ stackId: "s1", itemTypeId: "weapon.traveler-sword", qty: 1 }];
  let worn: EquippedItem[] = [];
  const equipNow = () => {
    bag = [];
    worn = [{ slot: "right-hand", stackId: "s1", itemTypeId: "weapon.traveler-sword" }];
  };
  const services = {
    save: {
      // อ่านแบบ synchronous เหมือน SQLite แล้วปล่อยให้งานสวมที่ค้างอยู่ commit ใน microtask ถัดไป
      async getInventory() {
        const snapshot = bag.map((s) => ({ ...s }));
        queueMicrotask(equipNow);
        return snapshot;
      },
    },
    equipment: {
      async getEquipped() {
        return worn.map((e) => ({ ...e }));
      },
    },
  } as unknown as ServerServices;
  const s = await inventorySnapshot(services, "p");
  const where = [...s.stacks.map((x) => x.stackId), ...s.equipped!.map((e) => e.stackId)];
  assert.deepEqual(where, ["s1"]);
});

test("ไม่มีบริการสวมใส่: equipped ว่าง", async () => {
  const services = { save: { getInventory: async () => [] } } as unknown as ServerServices;
  assert.deepEqual(await inventorySnapshot(services, "p"), { stacks: [], equipped: [] });
});

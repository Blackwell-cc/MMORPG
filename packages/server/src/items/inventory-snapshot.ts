// กระเป๋าทั้งใบที่ส่งให้ผู้เล่น: กองในกระเป๋า + ของที่สวมอยู่ (ทุก InventorySnapshot ที่เซิร์ฟเวอร์ส่งต้องมี equipped) · Session B 14 ธ.ค. 2026
import type { InventorySnapshot } from "@upclass/shared";
import type { ServerServices } from "../services.ts";

/** ไม่มีบริการสวมใส่ (ตัวจำลองในหน่วยความจำ) = equipped ว่าง */
export async function inventorySnapshot(services: ServerServices, playerId: string): Promise<InventorySnapshot> {
  const stacks = await services.save.getInventory(playerId);
  const equipped = (await services.equipment?.getEquipped(playerId)) ?? [];
  return { stacks, equipped };
}

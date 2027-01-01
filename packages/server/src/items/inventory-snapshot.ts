// กระเป๋าทั้งใบที่ส่งให้ผู้เล่น: กองในกระเป๋า + ของที่สวมอยู่ (ทุก InventorySnapshot ที่เซิร์ฟเวอร์ส่งต้องมี equipped) · Session B 14 ธ.ค. 2026
import type { InventorySnapshot } from "@upclass/shared";
import { bagCells } from "../bag/bag-room.ts";
import type { ServerServices } from "../services.ts";

/**
 * ไม่มีบริการสวมใส่ (ตัวจำลองในหน่วยความจำ) = equipped ว่าง
 * (หัวหน้าแก้ตอนตรวจ 14 ธ.ค.) เรียกอ่านทั้งสองอย่างต่อกันก่อน await: ตัว SQLite อ่านจบในจังหวะเดียว ไม่มีงานสวม/ถอดอื่นแทรกกลาง
 * (เดิม await ทีละอย่าง: งานอื่นที่ค้างอยู่ commit แทรกได้ ผู้เล่นเห็นของชิ้นเดียวอยู่ทั้งกระเป๋าและช่องสวม หรือหายจากทั้งคู่)
 */
export async function inventorySnapshot(services: ServerServices, playerId: string): Promise<InventorySnapshot> {
  const reads = Promise.all([services.save.getInventory(playerId), services.equipment?.getEquipped(playerId)]);
  const cells = bagCells(services, playerId); // (G7.159) จังหวะเดียวกับที่อ่านกระเป๋า
  const capacity = services.save.capacity?.(playerId);
  const [stacks, equipped] = await reads;
  return { stacks, ...(capacity ? { capacity } : {}), equipped: equipped ?? [], ...(cells ? { cells: stacks.map((s) => cells.get(s.stackId) ?? -1) } : {}) };
}

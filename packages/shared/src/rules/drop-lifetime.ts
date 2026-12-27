// (G6.110 แชมป์ 27 ธ.ค. 2026) ของบนพื้นอยู่ได้นานเท่าไร · เซิร์ฟเวอร์และตัวจำลองใช้ตัวเดียวกัน
import { DROP_LIFETIME_MS, DROP_LIFETIME_RARE_MS } from "../constants.ts";
import { equipmentOf } from "../data/equipment.ts";
import { itemGrade } from "../data/items.ts";

/** อุปกรณ์ทุกชิ้น และของที่เกรดสูงกว่าธรรมดา (เกรดของชนิด หรือเกรดที่สุ่มได้ของชิ้นนั้น) */
export function isPreciousDrop(itemTypeId: string, grade?: string): boolean {
  return !!equipmentOf(itemTypeId) || itemGrade(itemTypeId) !== "common" || (!!grade && grade !== "common");
}

export function dropLifetimeMs(itemTypeId: string, grade?: string): number {
  return isPreciousDrop(itemTypeId, grade) ? DROP_LIFETIME_RARE_MS : DROP_LIFETIME_MS;
}

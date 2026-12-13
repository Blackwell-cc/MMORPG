// จุดรวมบริการของเซิร์ฟเวอร์ เจ้าของไฟล์: หัวหน้า
// ห้องแมพ (ลูกทีม ก) เรียก getServices() เพื่อใช้ระบบของและการบันทึก (ลูกทีม ข)
// ทดสอบใส่ตัวจำลองได้ ตอนรวมงานหัวหน้าจะใส่ตัวจริงของลูกทีม ข ใน index.ts
import type { LootService, SaveStore, WorldStore } from "@upclass/shared";
import type { ItemService } from "./items/item-service.ts";
import type { ShopService } from "./shop/shop-service.ts";

export interface ServerServices {
  save: SaveStore;
  loot: LootService;
  /**
   * (ลูกทีม ข เพิ่ม 12 ธ.ค.) แมพล่าสุดและภารกิจ · ไม่ใส่ = ใช้ตัวในหน่วยความจำ (หายเมื่อปิดเซิร์ฟเวอร์)
   * createDurableServices() ใส่ตัว SQLite ให้แล้ว
   */
  world?: WorldStore;
  /**
   * (ลูกทีม ข เพิ่ม 13 ธ.ค. รอบ 8) ร้านรับซื้อ · ไม่ใส่ = ขายไม่ได้ (เมืองตอบ rejected "shop-unavailable")
   * createDurableServices() ใส่ตัว SQLite ให้แล้ว (กระเป๋าเงินและบันทึกการขายอยู่ไฟล์เดียวกับ save)
   */
  shop?: ShopService;
  /**
   * (หัวหน้าเพิ่ม 13 ธ.ค. ร้านยา) ซื้อจากร้านและใช้ของ · ไม่ใส่ = ซื้อไม่ได้ (rejected "shop-unavailable") ใช้ของไม่ได้ (rejected "item-unavailable")
   * createDurableServices() ใส่ตัว SQLite ให้แล้ว
   */
  items?: ItemService;
}

let current: ServerServices | null = null;

export function setServices(next: ServerServices): void {
  current = next;
}

export function getServices(): ServerServices {
  if (!current) throw new Error("ยังไม่ได้ตั้งค่าบริการ ให้เรียก createServer(services) ก่อน");
  return current;
}

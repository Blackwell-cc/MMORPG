// จุดรวมบริการของเซิร์ฟเวอร์ เจ้าของไฟล์: หัวหน้า
// ห้องแมพ (ลูกทีม ก) เรียก getServices() เพื่อใช้ระบบของและการบันทึก (ลูกทีม ข)
// ทดสอบใส่ตัวจำลองได้ ตอนรวมงานหัวหน้าจะใส่ตัวจริงของลูกทีม ข ใน index.ts
import type { LootService, SaveStore, WorldStore } from "@upclass/shared";
import type { ShopService } from "./shop/shop-service.ts";
import type { GrowthLedger, ItemLedger } from "./persistence/types.ts";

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
   * (ลูกทีม ข เพิ่ม 14 ธ.ค. ระบบเติบโต) แต้มสเตตัส แต้มสกิล เลเวลอาชีพ · ไม่ใส่ = ใช้ตัวในหน่วยความจำ (หายเมื่อปิดเซิร์ฟเวอร์)
   * createDurableServices() ใส่ตัว SQLite ให้แล้ว (ไฟล์เดียวกับ save) · createMemoryServices() ใส่ตัวในหน่วยความจำ
   */
  growth?: GrowthLedger;
  /**
   * (ลูกทีม ข เพิ่ม 14 ธ.ค. ขั้น 3) ใช้ของ (ยา) · ไม่ใส่ = ใช้ของไม่ได้ (ห้องตอบ rejected "items-unavailable")
   * createDurableServices() ใส่ตัว SQLite ให้แล้ว (ไฟล์เดียวกับ save) · createMemoryServices() ใส่ตัวในหน่วยความจำ (กระเป๋าชุดเดียวกัน)
   */
  items?: ItemLedger;
}

let current: ServerServices | null = null;

export function setServices(next: ServerServices): void {
  current = next;
}

export function getServices(): ServerServices {
  if (!current) throw new Error("ยังไม่ได้ตั้งค่าบริการ ให้เรียก createServer(services) ก่อน");
  return current;
}

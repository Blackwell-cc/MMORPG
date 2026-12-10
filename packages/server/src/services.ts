// จุดรวมบริการของเซิร์ฟเวอร์ เจ้าของไฟล์: หัวหน้า
// ห้องแมพ (ลูกทีม ก) เรียก getServices() เพื่อใช้ระบบของและการบันทึก (ลูกทีม ข)
// ทดสอบใส่ตัวจำลองได้ ตอนรวมงานหัวหน้าจะใส่ตัวจริงของลูกทีม ข ใน index.ts
import type { LootService, SaveStore } from "@upclass/shared";

export interface ServerServices {
  save: SaveStore;
  loot: LootService;
}

let current: ServerServices | null = null;

export function setServices(next: ServerServices): void {
  current = next;
}

export function getServices(): ServerServices {
  if (!current) throw new Error("ยังไม่ได้ตั้งค่าบริการ ให้เรียก createServer(services) ก่อน");
  return current;
}

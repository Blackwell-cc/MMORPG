// ประกอบระบบบันทึกจริงกับระบบของ ให้หัวหน้าใส่ใน index.ts ตอนรวมงาน เจ้าของไฟล์: ลูกทีม ข
//
//   import { createDurableServices, resolveSaveFile } from "./persistence/index.ts";
//   const server = createServer(createDurableServices(resolveSaveFile()));
//
// ปิดเซิร์ฟเวอร์ให้เรียก services.save.close() เพื่อปิดไฟล์ให้เรียบร้อย
import { fileURLToPath } from "node:url";
import { createLootService, type LootOptions } from "../loot/loot-service.ts";
import type { ServerServices } from "../services.ts";
import { createShopService, type ShopOptions, type ShopService } from "../shop/shop-service.ts";
import { openSqliteBackend, type SqliteBackendOptions } from "./sqlite-backend.ts";
import type { SaveBackend } from "./types.ts";

/** ไฟล์บันทึกตั้งต้น packages/server/data/upclass.sqlite (ไฟล์ *.sqlite ถูก .gitignore แล้ว) */
export const DEFAULT_SAVE_FILE = fileURLToPath(new URL("../../data/upclass.sqlite", import.meta.url));

/** ใช้ตัวแปร UPCLASS_SAVE_FILE ถ้ามี ไม่งั้นใช้ไฟล์ตั้งต้น */
export function resolveSaveFile(env: NodeJS.ProcessEnv = process.env): string {
  return env.UPCLASS_SAVE_FILE?.trim() || DEFAULT_SAVE_FILE;
}

export interface DurableOptions {
  sqlite?: SqliteBackendOptions;
  loot?: LootOptions;
  /** (รอบ 10) ร้าน: นาฬิกาและกติกาซื้อคืน · กติกากระเป๋าตอนซื้อคืนใช้ loot ชุดเดียวกับเก็บของ */
  shop?: Omit<ShopOptions, "bag">;
}

export interface DurableServices extends ServerServices {
  save: SaveBackend;
  /** ไฟล์เดียวกับ save: แมพล่าสุดและภารกิจ */
  world: SaveBackend;
  /** (รอบ 8) ร้านรับซื้อ ไฟล์เดียวกับ save */
  shop: ShopService;
  /** (14 ธ.ค.) ระบบเติบโต ไฟล์เดียวกับ save */
  growth: SaveBackend;
  /** (14 ธ.ค. ขั้น 3) ใช้ของ ไฟล์เดียวกับ save */
  items: SaveBackend;
}

/** ระบบบันทึกถาวร (SQLite) + ระบบของบนพื้น + แมพล่าสุดและภารกิจ ใช้แทน createMemoryServices() ได้ทันที */
export function createDurableServices(dbFile: string, options: DurableOptions = {}): DurableServices {
  const save = openSqliteBackend(dbFile, options.sqlite);
  const loot = createLootService(save, options.loot);
  return { save, loot, world: save, shop: createShopService(save, { ...options.shop, bag: options.loot }), growth: save, items: save };
}

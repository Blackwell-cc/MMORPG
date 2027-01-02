// ประกอบระบบบันทึกจริงกับระบบของ ให้หัวหน้าใส่ใน index.ts ตอนรวมงาน เจ้าของไฟล์: ลูกทีม ข
//
//   import { createDurableServices, resolveSaveFile } from "./persistence/index.ts";
//   const server = createServer(createDurableServices(resolveSaveFile()));
//
// ปิดเซิร์ฟเวอร์ให้เรียก services.save.close() เพื่อปิดไฟล์ให้เรียบร้อย
import { fileURLToPath } from "node:url";
import { createEquipmentService, type EquipmentService } from "../items/equipment-service.ts";
import { createItemService, type ItemService } from "../items/item-service.ts";
import { createStorageService, type StorageService } from "../items/storage-service.ts";
import { createLootService, type LootOptions } from "../loot/loot-service.ts";
import type { ServerServices } from "../services.ts";
import { bagRulesOf, createShopService, type ShopOptions, type ShopService } from "../shop/shop-service.ts";
import { createLevel30Gift } from "../world/level30-gift.ts";
import { createMainQuestService } from "../main-quest/main-quest-service.ts";
import { createTutorialService, type TutorialService } from "../tutorial/tutorial-service.ts";
import { openSqliteBackend, type SqliteBackendOptions } from "./sqlite-backend.ts";
import { commitTimingFromEnv, setActiveCommitTiming } from "./commit-timing.ts";
import { checkpointWorkerFromEnv } from "./checkpoint-worker.ts";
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
  mailbox: import("./mailbox-ledger.ts").MailboxLedger;
  market: import("./market-ledger.ts").MarketLedger;
  /** ไฟล์เดียวกับ save: แมพล่าสุดและภารกิจ */
  world: SaveBackend;
  /** (รอบ 8) ร้านรับซื้อ ไฟล์เดียวกับ save */
  shop: ShopService;
  /** (ร้านยา) ซื้อและใช้ของ ไฟล์เดียวกับ save */
  items: ItemService;
  /** (อุปกรณ์ขั้น B) สวมและถอด ไฟล์เดียวกับ save */
  equipment: EquipmentService;
  /** (14 ธ.ค.) ระบบเติบโต ไฟล์เดียวกับ save */
  growth: SaveBackend;
  /** (คลัง N10) ฝากและถอน ไฟล์เดียวกับ save */
  storage: StorageService;
  /** (G10.2) บทสอนต่อกัน ไฟล์เดียวกับ save */
  tutorial: TutorialService;
  /** (รุ่น 11 G11.17 · แชมป์ ทีม E) เพื่อนและคำขอ ไฟล์เดียวกับ save */
  friends: SaveBackend;
}

/** ระบบบันทึกถาวร (SQLite) + ระบบของบนพื้น + แมพล่าสุดและภารกิจ ใช้แทน createMemoryServices() ได้ทันที */
export function createDurableServices(dbFile: string, options: DurableOptions = {}): DurableServices {
  // (G18.24) UPCLASS_COMMIT_TIMING=1 = วัดเวลา COMMIT ให้ /health อ่าน (ไม่ตั้ง = ไม่วัด เหมือนเดิมทุกอย่าง)
  const timed = options.sqlite?.commitTiming ? options.sqlite : { ...options.sqlite, commitTiming: commitTimingFromEnv() };
  // (G18.28) checkpoint ในเธรดแยกเป็นค่าเริ่มต้นของไฟล์จริง · ปิดได้ด้วย UPCLASS_CHECKPOINT_WORKER=0 หรือ sqlite.checkpointWorker: false
  const sqlite = timed.checkpointWorker !== undefined ? timed : { ...timed, checkpointWorker: checkpointWorkerFromEnv() };
  const save = openSqliteBackend(dbFile, {...sqlite,giftRules:bagRulesOf(options.loot)});
  if (sqlite.commitTiming) setActiveCommitTiming(sqlite.commitTiming);
  const loot = createLootService(save, options.loot);
  const bagRules = bagRulesOf(options.loot);
  return {
    save,
    loot,
    ...(save.oak && {oak:save.oak}),
    boosts: save.boosts,
    battlePass: save.battlePass,
    visits: save, // (G15.87)
    mailbox: save.mailbox,
    bag: save.bag,
    market: save.market,
    exchange: (a, b, left, right, requestId, coins) => save.commitExchange(a, b, left, right, requestId, bagRules, coins),
    forge: save,
    warp: save,
    townScroll: save, // (G7.175)
    world: save,
    shop: createShopService(save, { ...options.shop, bag: options.loot }),
    items: createItemService(save, { bag: options.loot }),
    equipment: createEquipmentService(save, { bag: options.loot }),
    growth: save,
    storage: createStorageService(save, { bag: options.loot }),
    mainQuest: createMainQuestService(save,bagRulesOf(options.loot)),
    level30Gift: createLevel30Gift(save, bagRules),
    tutorial: createTutorialService(save, { bagRules: bagRulesOf(options.loot) }),
    friends: save,
    guilds: save.guilds,
    fashion: save.fashion,
    parties: save.parties,
  };
}

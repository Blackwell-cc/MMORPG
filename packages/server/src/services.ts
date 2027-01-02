// จุดรวมบริการของเซิร์ฟเวอร์ เจ้าของไฟล์: หัวหน้า
// ห้องแมพ (ลูกทีม ก) เรียก getServices() เพื่อใช้ระบบของและการบันทึก (ลูกทีม ข)
// ทดสอบใส่ตัวจำลองได้ ตอนรวมงานหัวหน้าจะใส่ตัวจริงของลูกทีม ข ใน index.ts
import type { LootService, SaveStore, WorldStore } from "@upclass/shared";
import type { EquipmentService } from "./items/equipment-service.ts";
import type { ItemService } from "./items/item-service.ts";
import type { StorageService } from "./items/storage-service.ts";
import type { ShopService } from "./shop/shop-service.ts";
import type { MainQuestService } from "./main-quest/main-quest-service.ts";
import type { TutorialService } from "./tutorial/tutorial-service.ts";
import type { GrowthLedger } from "./persistence/types.ts";
import type { FriendLedger } from "./social/friend-ledger.ts";

export interface ServerServices {
  oak?: import("./rooms/oakheart.ts").OakStore;
  fashion?: import("./persistence/fashion-ledger.ts").FashionLedger;
  guilds?: import("./guild/guild-store.ts").GuildStore;
  /** (G11.34) ปาร์ตี้ในไฟล์บันทึก · ไม่มี = ปาร์ตี้หายเมื่อปิดเซิร์ฟเวอร์ */
  parties?: import("./party/party-store.ts").PartyStore;
  /** G11.44: both bags must share one transactional backend. */
  boosts?: import("./persistence/boost-ledger.ts").BoostLedger;
  /** (G15.87) accounts whose character was last saved at or after this time (ms) */
  visits?: { playedSince(ms: number): string[] };
  battlePass?: import("./persistence/battle-pass-ledger.ts").BattlePassLedger;
  mailbox?: import("./persistence/mailbox-ledger.ts").MailboxLedger;
  /** (G7.159) ช่องในกระเป๋าและการทิ้งของ · ไม่มี = ไม่จำตำแหน่ง ทิ้งไม่ได้ */
  bag?: import("./bag/bag-ledger.ts").BagLedger;
  market?: import("./persistence/market-ledger.ts").MarketLedger;
  exchange?: typeof import("./social/exchange.ts").exchange;
  forge?: import("@upclass/shared/data/forge.ts").ForgeLedger;
  /** (G8.18) หักเหรียญค่าวาร์ปแบบอะตอม · ไม่ใส่ = วาร์ปไม่ได้ */
  warp?: { chargeCoins(playerId: string, coins: number): Promise<boolean> };
  /** (G7.175) ใบวาปกลับเมือง · ไม่ใส่ = ใช้ไม่ได้ (ไม่เสียใบ) */
  townScroll?: import("./persistence/types.ts").TownScrollLedger;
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
  /**
   * (Session B เพิ่ม 14 ธ.ค. อุปกรณ์ขั้น B) สวมและถอด · ไม่ใส่ = สวมไม่ได้ (rejected "item-unavailable") และกระเป๋าที่ส่งให้ผู้เล่นมี equipped ว่าง
   * createDurableServices() ใส่ตัว SQLite ให้แล้ว
   */
  equipment?: EquipmentService;
  /**
   * (ลูกทีม ข เพิ่ม 14 ธ.ค. ระบบเติบโต) แต้มสเตตัส แต้มสกิล เลเวลอาชีพ · ไม่ใส่ = ใช้ตัวในหน่วยความจำ (หายเมื่อปิดเซิร์ฟเวอร์)
   * createDurableServices() ใส่ตัว SQLite ให้แล้ว (ไฟล์เดียวกับ save) · createMemoryServices() ใส่ตัวในหน่วยความจำ
   */
  growth?: GrowthLedger;
  /**
   * (will เพิ่ม 14 ธ.ค. คลัง N10) ฝากและถอนของ · ไม่ใส่ = ฝาก/ถอนไม่ได้ (rejected "storage-unavailable") คุยกับเจ้าหน้าที่คลังได้แต่ไม่มีของในคลัง
   * createDurableServices() ใส่ตัว SQLite ให้แล้ว · createMemoryServices() ใส่ตัวในหน่วยความจำ
   */
  storage?: StorageService;
  /**
   * (G10.2 แชมป์ 16 ธ.ค.) บทสอนต่อกัน · ไม่ใส่ = ไม่มีบทสอน (C2S.tutorial ตอบ rejected "tutorial-unavailable" และ S2C.quest ไม่มี tutorial)
   * createDurableServices() ใส่ตัว SQLite ให้แล้ว (เลื่อนขั้นกับรางวัลอยู่รายการเดียวกับกระเป๋า)
   */
  tutorial?: TutorialService;
  mainQuest?: MainQuestService;
  /** (G10.84) ของขวัญ Lv 30 จากพริม · ไม่ใส่ = ไม่มีเควสนี้ */
  level30Gift?: import("./world/level30-gift.ts").Level30Gift;
  /**
   * (แชมป์ ทีม E เพิ่ม 16 ธ.ค. G11.17 G11.19) เพื่อนและคำขอเป็นเพื่อน (ฐานข้อมูลรุ่น 11) · ไม่ใส่ = ใช้เพื่อนไม่ได้ (friendResult "unavailable-service") แต่ดูโปรไฟล์คนในห้องได้
   * createDurableServices() ใส่ตัว SQLite ให้แล้ว · createMemoryServices() ใส่ตัวในหน่วยความจำ
   */
  friends?: FriendLedger;
}

let current: ServerServices | null = null;

export function setServices(next: ServerServices): void {
  current = next;
}

export function getServices(): ServerServices {
  if (!current) throw new Error("ยังไม่ได้ตั้งค่าบริการ ให้เรียก createServer(services) ก่อน");
  return current;
}

// จุดเชื่อมระหว่างลูกทีม ก (ห้องแมพและการต่อสู้) กับลูกทีม ข (ของและการบันทึก)
// ลูกทีม ข สร้างตัวจริงใน packages/server/src/persistence/ และ packages/server/src/loot/
// ลูกทีม ก เรียกใช้ผ่าน interface นี้เท่านั้น จึงทำงานแยกกันได้
// เจ้าของไฟล์: หัวหน้า ลูกทีมเพิ่มช่องใหม่ได้เท่านั้น ห้ามลบหรือเปลี่ยนชื่อ และต้องเขียนบอกในรายงาน

import type { PickupResult } from "./protocol.ts";

/** ของ 1 กองในกระเป๋า ทุกกองมีรหัสไม่ซ้ำ */
export interface ItemStack {
  stackId: string;
  itemTypeId: string;
  qty: number;
}

/** ความคืบหน้าที่ต้องบันทึกถาวร */
export interface PlayerProgress {
  playerId: string;
  name: string;
  level: number;
  exp: number;
}

export interface DropSpec {
  itemTypeId: string;
  qty: number;
}

/** ของ 1 ชิ้นบนพื้น อยู่ในหน่วยความจำของเซิร์ฟเวอร์ ไม่ต้องบันทึกถาวร */
export interface DropRecord {
  dropId: string;
  itemTypeId: string;
  qty: number;
  x: number;
  y: number;
  /** null เมื่อทุกคนเก็บได้ทันที */
  priorityOwnerId: string | null;
  priorityUntil: number;
  expiresAt: number;
}

/** การบันทึกถาวร ต้องอยู่รอดเมื่อปิดเปิดเซิร์ฟเวอร์ใหม่ (เกณฑ์ข้อ 7) */
export interface SaveStore {
  /** เข้าเกม: หาตัวละครจาก playerKey ถ้าไม่มีให้สร้างใหม่ที่เลเวล 1 */
  loadOrCreatePlayer(playerKey: string, name: string): Promise<PlayerProgress>;
  /**
   * บันทึก EXP และเลเวลหลังฆ่ามอน
   * rewardId ไม่ซ้ำต่อมอนหนึ่งตัวต่อผู้เล่นหนึ่งคน เรียกซ้ำด้วยรหัสเดิมแล้วไม่บวกซ้ำ
   */
  applyKillReward(input: {
    rewardId: string;
    playerId: string;
    expGained: number;
    newLevel: number;
    newExp: number;
  }): Promise<PlayerProgress>;
  getInventory(playerId: string): Promise<ItemStack[]>;
  close(): Promise<void>;
}

/** ของบนพื้นและการเก็บของ */
export interface LootService {
  /** ลูกทีม ก เรียกเมื่อมอนตาย คนทำดาเมจมากที่สุดได้สิทธิ์เก็บก่อน 10 วินาที */
  spawnDrops(input: {
    monsterId: string;
    x: number;
    y: number;
    topDamagePlayerId: string | null;
    drops: DropSpec[];
    now: number;
  }): DropRecord[];
  /**
   * ผู้เล่นขอเก็บของ ทำเป็นรายการเดียว: เพิ่มของในกระเป๋าและนำของออกจากพื้นพร้อมกัน
   * requestId เดิมได้ผลเดิม สองคนขอชิ้นเดียวกันได้แค่คนเดียว
   */
  pickup(input: {
    requestId: string;
    playerId: string;
    playerX: number;
    playerY: number;
    dropId: string;
    now: number;
  }): Promise<PickupResult>;
  /** ลบของที่หมดเวลา คืนรหัสของที่ลบ */
  expire(now: number): string[];
  listDrops(): DropRecord[];
}

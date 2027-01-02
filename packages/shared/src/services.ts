// จุดเชื่อมระหว่างลูกทีม ก (ห้องแมพและการต่อสู้) กับลูกทีม ข (ของและการบันทึก)
// ลูกทีม ข สร้างตัวจริงใน packages/server/src/persistence/ และ packages/server/src/loot/
// ลูกทีม ก เรียกใช้ผ่าน interface นี้เท่านั้น จึงทำงานแยกกันได้
// เจ้าของไฟล์: หัวหน้า ลูกทีมเพิ่มช่องใหม่ได้เท่านั้น ห้ามลบหรือเปลี่ยนชื่อ และต้องเขียนบอกในรายงาน

import type { NameResult, PickupResult, RemakeCharacterMessage, RemakeFailReason, RemakeResult } from "./protocol.ts";

/** ของ 1 กองในกระเป๋า ทุกกองมีรหัสไม่ซ้ำ */
export interface ItemStack {
  quality?: import("./data/meadow-quality.ts").Quality;
  forgeLevel?: number;
  stackId: string;
  itemTypeId: string;
  qty: number;
  /**
   * (ลูกทีม ข เพิ่ม 13 ธ.ค. รอบ 10) ผู้เล่นล็อกกองนี้ไว้ (C2S.lockItem) · ร้านไม่รับซื้อกองที่ล็อก (ขายทีละชนิดข้ามกองนี้ · ตะกร้าปฏิเสธ "locked")
   * ไม่มีช่องนี้ = ไม่ล็อก · บรรทัดเงิน (stackId "wallet") ล็อกไม่ได้
   */
  locked?: boolean;
}

/** ความคืบหน้าที่ต้องบันทึกถาวร */
export interface PlayerProgress {
  appearance?: string;
  playerId: string;
  name: string;
  level: number;
  exp: number;
}

/** (ลูกทีม ข เพิ่ม 14 ธ.ค.) รหัสสเตตัส 6 ค่า (เอกสาร 3.2) · ชื่อบนจอ STR AGI VIT INT DEX LUK */
export type StatId = "str" | "agi" | "vit" | "int" | "dex" | "luk";

/** (ลูกทีม ข เพิ่ม 14 ธ.ค.) ค่าของสเตตัสทั้ง 6 */
export type StatBlock = Record<StatId, number>;

/**
 * (ลูกทีม ข เพิ่ม 14 ธ.ค.) แต้มที่ผู้เล่นลงไปแล้ว บันทึกถาวร · เลเวลอาชีพและ Job EXP อ่านคู่กันจากระบบเติบโตฝั่งเซิร์ฟเวอร์ (loadGrowth) · ค่าจริงบนจอ = ค่าเริ่มต้นในตาราง + ที่ลง
 * แต้มคงเหลือไม่บันทึก คิดจากเลเวลทุกครั้ง (ได้ทั้งหมดตามเลเวล − ที่ลงไปแล้ว) ดู rules/growth.ts
 */
export interface GrowthRecord {
  /** แต้มสเตตัสที่ลงในแต่ละค่า (ไม่รวมค่าเริ่มต้น) */
  statsAdded: StatBlock;
  /** แต้มสกิลที่ลงในแต่ละสกิล (ไม่รวมระดับเริ่มต้น) · ไม่มีคีย์ = 0 */
  skillsLearned: Record<string, number>;
}

export interface DropSpec {
  quality?: import("./data/meadow-quality.ts").Quality;
  /** Server-only stable tutorial entitlement. */
  persistentId?: string;
  exclusive?: boolean;
  itemTypeId: string;
  qty: number;
  /**
   * (G7.21 แชมป์ 15 ธ.ค.) ตำแหน่งวางของชิ้นนี้ที่ห้องคำนวณแล้ว (ตารางรอบจุดที่มอนตาย ไม่ทับกันและไม่ทับของกีดขวาง)
   * ไม่ใส่ = วางเรียงจากจุดที่ส่งมาแบบเดิม (x + ลำดับ × DROP_SPACING)
   */
  x?: number;
  y?: number;
  /**
   * (G11.3 แชมป์ ทีม E) สิทธิ์เก็บของชิ้นนี้ตามกติกาปาร์ตี้ · ไม่ใส่ = ใช้ topDamagePlayerId แบบเดิม
   * ownerId = ผู้มีสิทธิ์เก็บก่อน (null = ทุกคนเก็บได้ทันที) · ownerForLife = เป็นของคนนั้นจนของหมดเวลา
   * partyId + sharedWith = สมาชิกเหล่านี้นับเป็นเจ้าของระหว่างช่วงเก็บก่อน · personal = คนอื่นไม่ต้องเห็น (ของใครของมัน)
   */
  ownerId?: string | null;
  ownerForLife?: boolean;
  partyId?: string;
  sharedWith?: readonly string[];
  personal?: boolean;
}

/** ของ 1 ชิ้นบนพื้น อยู่ในหน่วยความจำของเซิร์ฟเวอร์ ไม่ต้องบันทึกถาวร */
export interface DropRecord {
  quality?: import("./data/meadow-quality.ts").Quality;
  dropId: string;
  itemTypeId: string;
  qty: number;
  x: number;
  y: number;
  /** null เมื่อทุกคนเก็บได้ทันที */
  priorityOwnerId: string | null;
  priorityUntil: number;
  expiresAt: number;
  /** (G11.3) ปาร์ตี้ที่ใช้สิทธิ์ร่วม และรหัสสมาชิกที่นับเป็นเจ้าของระหว่างช่วงเก็บก่อน · ไม่มี = แบบเดิม */
  priorityParty?: string | null;
  sharedWith?: readonly string[];
  /** (G11.3) ของใครของมัน: คนอื่นไม่ต้องเห็น */
  personal?: boolean;
}

/** การบันทึกถาวร ต้องอยู่รอดเมื่อปิดเปิดเซิร์ฟเวอร์ใหม่ (เกณฑ์ข้อ 7) */
export interface SaveStore {
  capacity?(playerId: string): import("./data/capacity.ts").CapacityView;
  /** เข้าเกม: หาตัวละครจาก playerKey ถ้าไม่มีให้สร้างใหม่ที่เลเวล 1 */
  loadOrCreatePlayer(playerKey: string, name: string): Promise<PlayerProgress>;
  /** (แชมป์ เพิ่ม 16 ธ.ค. G1.2) ชื่อตอนนี้ และตัวละครเลือกชื่อเองแล้วหรือยัง (ยัง = ห้องส่ง S2C.nameRequired) · ไม่มี = ไม่มีหน้าตั้งชื่อ (ตัวจำลองในเทสต์เก่า) */
  nameChoice?(playerId: string): Promise<{ name: string; chosen: boolean }>;
  /**
   * (แชมป์ เพิ่ม 16 ธ.ค. G1.2) ตั้งชื่อครั้งแรก ตรวจตาม rules/player-name.ts ห้ามซ้ำกับชื่อที่ตัวละครอื่นตั้งไว้ บันทึกในรายการเดียว
   * requestId ที่สำเร็จแล้วเรียกซ้ำ = ผลเดิม · ตั้งแล้วตั้งชื่อเดิม = สำเร็จ · ชื่ออื่น = already-named · ไม่สำเร็จไม่บันทึกอะไร
   */
  chooseName?(input: { requestId: string; playerId: string; name: string; appearance?: string }): Promise<Omit<NameResult, "requestId">>;
  /**
   * (G1.41) ใช้การ์ดเปลี่ยนชื่อและสีผม: หักการ์ด เปลี่ยนชื่อ และเปลี่ยนสีผมในรายการเดียว
   * blocked = เหตุที่ห้องไม่ให้ใช้ตอนนี้ ตรวจหลังคำขอเดิม (requestId ที่สำเร็จแล้ว = ผลเดิมเสมอ)
   */
  remakeCharacter?(input: RemakeCharacterMessage & { playerId: string; blocked?: RemakeFailReason }): Promise<Omit<RemakeResult, "requestId">>;
  /** (G1.41) การ์ดที่แจกยังไม่ได้ลงกระเป๋าเพราะกระเป๋าเต็ม */
  remakeCardWaiting?(playerId: string): Promise<boolean>;
  /**
   * บันทึก EXP และเลเวลหลังฆ่ามอน
   * rewardId ไม่ซ้ำต่อมอนหนึ่งตัวต่อผู้เล่นหนึ่งคน เรียกซ้ำด้วยรหัสเดิมแล้วไม่บวกซ้ำ
   */
  applyKillReward(input: {
    rewardId: string;
    playerId: string;
    battlePassKill?: import("./battle-pass.ts").BattlePassKill;
    expGained: number;
    newLevel: number;
    newExp: number;
    /**
     * (ลูกทีม ข เพิ่ม 14 ธ.ค.) Job EXP ของรางวัลเดียวกัน บันทึกในรายการเดียวกับ EXP (rewardId เดิมไม่บวกซ้ำ)
     * ไม่ใส่ = ไม่แตะเลเวลอาชีพ · ใส่ newJobLevel ต้องใส่ newJobExp ด้วย · ค่าไม่ถอยหลัง (เหมือน EXP)
     */
    jobExpGained?: number;
    newJobLevel?: number;
    newJobExp?: number;
    /** Capture the job at reward creation so old rewards cannot overwrite a newly selected class. */
    rewardJobId?: string;
  }): Promise<PlayerProgress>;
  /** (G3.7) ล้มแล้วกลับเมือง: EXP ในเลเวลเดิมลดเหลือ exp · เลเวลไม่ตรงหรือ EXP น้อยกว่าอยู่แล้ว = ไม่เปลี่ยน */
  applyDeathLoss?(input: { playerId: string; level: number; exp: number }): Promise<void>;
  getInventory(playerId: string): Promise<ItemStack[]>;
  close(): Promise<void>;
}

/** (ลูกทีม ข เพิ่ม 12 ธ.ค.) ความคืบหน้าภารกิจ 1 รายการของผู้เล่น 1 คน */
export interface QuestRecord {
  questId: string;
  progress: number;
  goal: number;
  completed: boolean;
}

/** (G1.30) จุดยืนล่าสุดของผู้เล่น ใช้ได้กับแมพ mapId เท่านั้น */
/** (G1.31) เลือดและมานาตอนออกจากแมพ · ใช้ได้เฉพาะคู่กับจุดยืนที่จดรายการเดียวกัน */
export interface SavedVitals {
  mapId: string;
  hp: number;
  mp: number;
}

/** จุดยืนที่จะจด · hp mp มาคู่กันจากห้องที่มีเลือดมานา (เมืองไม่ส่ง) */
export interface SpotToSave {
  x: number;
  y: number;
  hp?: number;
  mp?: number;
}

export interface SavedSpot {
  mapId: string;
  x: number;
  y: number;
}

/**
 * (ลูกทีม ข เพิ่ม 12 ธ.ค.) ข้อมูลโลกที่บันทึกถาวร: แมพล่าสุดและภารกิจ
 * ตัวจริงคือ SQLite ของลูกทีม ข · ตัวจำลองในหน่วยความจำใช้เมื่อบริการไม่มีช่อง world
 */
export interface WorldStore {
  /**
   * จดว่าผู้เล่นอยู่แมพไหนล่าสุด (เรียกเมื่อเข้าห้องแมพ)
   * (G1.30) spot = จุดยืนในแมพนั้น จดในรายการเดียวกัน · ไม่ใส่ = ลืมจุดเดิม (เข้าใหม่เกิดที่จุดเกิด เช่นล้มแล้วกลับเมือง)
   */
  setLastMap(playerId: string, mapId: string, spot?: SpotToSave): Promise<void>;
  /** null = ยังไม่เคยจด */
  getLastMap(playerId: string): Promise<string | null>;
  /** (G9.107) แมพที่เคยเข้าไปเอง (setLastMap จดให้) เรียงตามที่ไปก่อน */
  visitedMaps(playerId: string): Promise<string[]>;
  /** (G2.26) แถบลัดของตัวละคร (JSON ของ HotbarSave) · null = ยังไม่เคยจำ */
  getHotbar?(playerId: string): Promise<string | null>;
  saveHotbar?(playerId: string, layout: string): Promise<void>;
  /**
   * (G1.30) จดจุดยืนของหลายคนในแมพเดียวเป็นรายการเดียว · ข้ามคนที่แมพล่าสุดไม่ใช่ mapId แล้ว
   * (ล้มแล้วแมพล่าสุดเป็นเมือง หรือย้ายแมพไปแล้ว) จุดของแมพเก่าจึงไม่ทับ
   */
  saveSpots(mapId: string, spots: readonly ({ playerId: string } & SpotToSave)[]): Promise<void>;
  /** (G1.30) null = ไม่เคยจดหรือถูกลืม ใช้จุดเกิดของแมพ */
  getLastSpot(playerId: string): Promise<SavedSpot | null>;
  /** (G1.31) null = จุดยืนล่าสุดไม่มีเลือดมานาคู่กัน (เมือง ไฟล์เดิม หรือล้มไปแล้ว) เข้าแบบเต็มเหมือนเดิม */
  getLastVitals(playerId: string): Promise<SavedVitals | null>;
  /** เฉพาะภารกิจที่เคยมีความคืบหน้า ที่เหลือถือว่าเป็น 0 */
  getQuests(playerId: string): Promise<QuestRecord[]>;
  /**
   * นับความคืบหน้า 1 ครั้ง: eventId เดิมของภารกิจเดิมนับได้ครั้งเดียว และไม่เกิน goal
   * changed = false เมื่อไม่มีอะไรเปลี่ยน (นับไปแล้ว หรือครบแล้ว)
   */
  advanceQuest(input: { playerId: string; questId: string; eventId: string; goal: number }): Promise<{
    quest: QuestRecord;
    changed: boolean;
  }>;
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
  /**
   * ลบของที่หมดเวลา คืนรหัสของที่ลบ
   * own (G6.110) = ของของห้องที่เรียก: ลบเฉพาะของห้องนั้น ห้องอื่นจึงไม่แย่งลบของบทสอนที่ต้องวางใหม่ · ของห้องที่ปิดไปแล้วลบให้เมื่อเกินเวลามา 1 นาที
   */
  expire(now: number, own?: ReadonlySet<string>): string[];
  /** (G6.110) ในรหัสเหล่านี้มีของทั่วไปเกิน max: ลบชิ้นเก่าสุดจนเหลือ max · ไม่แตะอุปกรณ์ ของหายาก และของสงวนให้คนเดียว · คืนรหัสของที่ลบ */
  crowdOut?(ids: ReadonlySet<string>, max: number): string[];
  listDrops(): DropRecord[];
}

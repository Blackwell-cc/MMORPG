// ภาษากลางระหว่างเครื่องผู้เล่นกับเซิร์ฟเวอร์ ฉบับ 0 (11 ธันวาคม 2026)
// กติกา: เครื่องผู้เล่นส่ง "คำขอ" ได้เท่านั้น เซิร์ฟเวอร์เป็นผู้ตัดสินผลทุกอย่าง
// เวลาทุกค่าเป็นมิลลิวินาทีตามนาฬิกาเซิร์ฟเวอร์ ตำแหน่งเป็นพิกเซลในโลก
// รหัสในห้อง: ผู้เล่นใช้ sessionId (คีย์ของ players) มอนใช้ MonsterView.id
// รหัสถาวร (playerId) ใช้กับการบันทึก กระเป๋า และสิทธิ์เก็บของ
// เจ้าของไฟล์: หัวหน้า ลูกทีมเพิ่มช่องใหม่ได้เท่านั้น ห้ามลบหรือเปลี่ยนชื่อ และต้องเขียนบอกในรายงาน

import type { ItemStack, QuestRecord, StatBlock, StatId } from "./services.ts";

/** ตัวเลือกตอนเข้าห้อง */
export interface JoinOptions {
  /** รหัสสุ่มที่เก็บในเครื่องผู้เล่น ใช้แทนบัญชีจนถึงวง 4 ห้ามแสดงให้ผู้เล่นอื่นเห็น */
  playerKey: string;
  /** ชื่อตัวละครที่แสดงบนหัว */
  name: string;
  /**
   * (ลูกทีม ข เพิ่ม 12 ธ.ค.) ตั๋วย้ายแมพจาก TransferEvent ใส่เมื่อเข้าห้องปลายทางหลังเดินเข้าจุดเชื่อม
   * ตั๋วถูกต้อง = ยืนที่จุดมาถึง · ตั๋วผิด ใช้แล้ว หมดอายุ หรือของคนอื่น = เข้าที่จุดเกิดปกติ
   * (12 ธ.ค. รอบ 2) ไม่มีตั๋วที่ถูกต้อง: เข้าได้เฉพาะแมพที่ตัวละครต้องอยู่ (แมพล่าสุด) ไม่งั้นถูกปฏิเสธด้วย JOIN_REDIRECT_CODE
   */
  transferTicket?: string;
}

// ---------- เครื่องผู้เล่น → เซิร์ฟเวอร์ ----------

export const C2S = {
  input: "input",
  attack: "attack",
  pickup: "pickup",
  /** (ลูกทีม ข เพิ่ม 12 ธ.ค.) คุยกับ NPC หรือเปิดกระดาน */
  interact: "interact",
  /** (ลูกทีม ก เพิ่ม 13 ธ.ค.) ขอ Dash (กด Shift) ใช้ได้ทั้งทุ่งและเมือง · ค่าใน data/dash.ts · ดู DashMessage */
  dash: "dash",
  /** (ลูกทีม ข เพิ่ม 13 ธ.ค. รอบ 8) ขายของให้ร้านรับซื้อ · คำตอบ S2C.sellResult (ถือตั๋วย้ายแมพอยู่ = S2C.rejected "transferring") */
  sell: "sell",
  /** (ลูกทีม ข เพิ่ม 13 ธ.ค. รอบ 10 ร้าน D2) ล็อก/ปลดล็อกกองในกระเป๋า · คำตอบ S2C.lockResult · ดู LockItemMessage */
  lockItem: "lockItem",
  /** (ลูกทีม ข เพิ่ม 13 ธ.ค. รอบ 10 ร้าน D2) ขายทั้งตะกร้าครั้งเดียว (ระบุกอง) · คำตอบ S2C.sellCartResult · ดู SellCartMessage */
  sellCart: "sellCart",
  /** (ลูกทีม ข เพิ่ม 13 ธ.ค. รอบ 10 ร้าน D2) ซื้อคืนของที่เพิ่งขาย (หลายรายการครั้งเดียว) · คำตอบ S2C.buybackResult · ดู BuybackMessage */
  buyback: "buyback",
  /** (ลูกทีม ข เพิ่ม 14 ธ.ค. ระบบเติบโต) ยืนยันแต้มสเตตัสที่จัดไว้ · คำตอบ S2C.allocateStatsResult · ดู AllocateStatsMessage · ใช้ได้ทั้งทุ่งและเมือง */
  allocateStats: "allocateStats",
  /** (ลูกทีม ข เพิ่ม 14 ธ.ค. ระบบเติบโต) ยืนยันแต้มสกิลที่จัดไว้ · คำตอบ S2C.learnSkillsResult · ดู LearnSkillsMessage · ใช้ได้ทั้งทุ่งและเมือง */
  learnSkills: "learnSkills",
  /** (ลูกทีม ข เพิ่ม 14 ธ.ค. ขั้น 3) ใช้ของในกระเป๋า (ยา) 1 ชิ้น · คำตอบ S2C.useItemResult · ดู UseItemMessage · ใช้ได้ทั้งทุ่งและเมือง */
  useItem: "useItem",
  /** (ลูกทีม ข เพิ่ม 14 ธ.ค. ขั้น 3) ซื้อสินค้าจากร้าน (หลายบรรทัดครั้งเดียว) · คำตอบ S2C.buyResult · ดู BuyMessage · เมืองเท่านั้น (ทุ่งไม่มีตัวรับ = ตัดการเชื่อมต่อ) */
  buy: "buy",
} as const;

/** ทิศที่ผู้เล่นกดเดิน ค่า -1 ถึง 1 เซิร์ฟเวอร์คุมความเร็วเอง ส่งเมื่อทิศเปลี่ยน */
export interface InputMessage {
  seq: number;
  moveX: number;
  moveY: number;
}

export type AttackKind = "basic" | "skill";

/** ขอโจมตี ตีปกติล็อกเป้าที่ใกล้เมาส์ที่สุด (3.3) */
export interface AttackMessage {
  /** รหัสไม่ซ้ำต่อคำขอ ส่งซ้ำด้วยรหัสเดิมแล้วเซิร์ฟเวอร์ไม่ทำซ้ำ */
  requestId: string;
  kind: AttackKind;
  /** ใช้เมื่อ kind เป็น "skill" */
  skillId?: string;
  aimX: number;
  aimY: number;
  /** เป้าที่เครื่องผู้เล่นเห็นว่าใกล้เมาส์ เซิร์ฟเวอร์ตรวจซ้ำเสมอ */
  targetId?: string;
}

/**
 * (ลูกทีม ก เพิ่ม 13 ธ.ค.) ขอ Dash ไปทาง (dirX, dirY) เซิร์ฟเวอร์ทำให้ยาว 1 เอง ทิศเป็น 0 หรือไม่ใช่ตัวเลข = ปฏิเสธ
 * seq เพิ่มทีละ 1 ต่อการกด · ส่งซ้ำด้วย seq ของ Dash ที่รับไปแล้ว = ไม่ทำซ้ำ ไม่ตอบ
 * รับแล้ว: ไม่มีข้อความตอบ เห็นผลจาก PlayerView.dashUntil / dashReadyAt / x / y / facing
 * ปฏิเสธ: S2C.rejected { requestId: String(seq), reason: DashRejectReason }
 */
export interface DashMessage {
  seq: number;
  dirX: number;
  dirY: number;
}

/**
 * (ลูกทีม ก เพิ่ม 13 ธ.ค.) เหตุผลที่ปฏิเสธ Dash ขึ้นต้นด้วย "dash-" ทุกตัว (แยกจากการปฏิเสธการตี)
 * - dash-cooldown: ยังไม่ถึง dashReadyAt
 * - dash-busy: ล้มอยู่ กำลังลุก ได้ตั๋วย้ายแมพแล้ว (ยืนรอเปลี่ยนห้อง) หรือกำลังพุ่งอยู่
 * - dash-bad-direction: ทิศเป็น 0 หรือไม่ใช่ตัวเลข หรือข้อความผิดรูป
 */
export type DashRejectReason = "dash-cooldown" | "dash-busy" | "dash-bad-direction";

/** ขอเก็บของบนพื้น */
export interface PickupMessage {
  requestId: string;
  dropId: string;
}

/**
 * (ลูกทีม ข เพิ่ม 12 ธ.ค.) ขอคุยกับ NPC หรือเปิดกระดาน targetId คือ NpcDef.id ใน data/npcs.ts
 * เซิร์ฟเวอร์ตรวจระยะ (TALK_RANGE) และชนิด NPC · requestId เดิมได้คำตอบเดิม ไม่นับภารกิจซ้ำ
 */
export interface InteractMessage {
  requestId: string;
  targetId: string;
}

/**
 * (ลูกทีม ข เพิ่ม 13 ธ.ค. รอบ 8) ขายของให้ร้าน npcId · เซิร์ฟเวอร์ตรวจระยะ (TALK_RANGE) ชนิดร้าน ราคา (SELL_PRICES) และของที่มีจริง
 * requestId เดิมที่ขายสำเร็จแล้ว = ได้ผลเดิม ไม่หักของซ้ำ ไม่ได้เงินซ้ำ (แม้ต่อใหม่หรือปิดเปิดเซิร์ฟเวอร์)
 */
export interface SellMessage {
  requestId: string;
  npcId: string;
  itemTypeId: string;
  /** จำนวนเต็มตั้งแต่ 1 */
  qty: number;
}

// ---------- (ลูกทีม ข เพิ่ม 13 ธ.ค. รอบ 10) ร้าน D2: ล็อกของ ตะกร้าขาย ซื้อคืน ----------
// กติการ่วม: เซิร์ฟเวอร์คิดเงินจากตารางของตัวเองเท่านั้น (data/shop.ts) · ทำทั้งคำขอหรือไม่ทำเลย (ไม่มีขายครึ่งตะกร้า)
// requestId เดิม = ผลเดิม ไม่ทำซ้ำ แม้ต่อใหม่หรือปิดเปิดเซิร์ฟเวอร์ (ไม่สำเร็จไม่บันทึก แก้เหตุแล้วส่ง requestId เดิมได้)
// ทุกคำตอบมี inventory = กระเป๋าทั้งใบหลังทำรายการ ให้แทนที่ของเดิมทั้งใบ ห้ามบวก coinsGained / หัก coinsSpent ซ้ำเอง
// สำเร็จแล้วส่ง S2C.inventory ตามหลังคำตอบด้วย (เหมือน C2S.sell) ตัวที่ฟังกระเป๋าอยู่แล้วจึงอัปเดตเอง
// ปฏิเสธก่อนตัดสิน (ส่งเป็น S2C.rejected): bad-request (ไม่มี requestId) · transferring (ถือตั๋วย้ายแมพ) · shop-unavailable · save-error
// ใช้ได้ในเมืองเท่านั้นตอนนี้ (TownRoom) · ล็อกจากทุ่งยังไม่รองรับ

/** ล็อก (locked true) หรือปลดล็อก (false) กองในกระเป๋าของตัวเอง · ตั้งค่าซ้ำค่าเดิมได้ ไม่ถือว่าผิด */
export interface LockItemMessage {
  requestId: string;
  stackId: string;
  locked: boolean;
}

/** 1 รายการในตะกร้าขาย: ขายจากกองนี้กี่ชิ้น (ไม่รวมกองตามชนิด เซิร์ฟเวอร์ไม่เลือกกองให้) */
export interface SellCartLine {
  stackId: string;
  /** จำนวนเต็ม 1 ถึงจำนวนในกอง */
  qty: number;
}

/**
 * ขายทั้งตะกร้าให้ร้าน npcId · ตรวจทุกบรรทัดก่อน: ระยะ ร้าน กองมีจริงและเป็นของเรา ไม่ล็อก ร้านรับชนิดนั้น จำนวนไม่เกินกอง
 * ไม่มีกองซ้ำ ไม่เกิน SELL_CART_MAX_LINES บรรทัด · ผ่านทุกข้อจึงหักของและเพิ่มเงินในรายการเดียว · ข้อใดไม่ผ่าน = ไม่ขายเลย
 * requestId ใช้ชุดเดียวกับ C2S.sell (ใช้ซ้ำข้ามสองแบบ = ได้ผลของคำขอแรก)
 */
export interface SellCartMessage {
  requestId: string;
  npcId: string;
  lines: SellCartLine[];
}

/** 1 รายการในตะกร้าซื้อคืน */
export interface BuybackLine {
  entryId: string;
  /** จำนวนเต็ม 1 ถึงจำนวนที่ยังซื้อคืนได้ของรายการนั้น */
  qty: number;
}

/**
 * ซื้อคืนจากรายการที่เพิ่งขาย (BuybackEntry) · ตรวจทุกบรรทัดก่อน: ระยะ ร้าน รายการยังอยู่และไม่หมดเวลา จำนวนไม่เกินที่เหลือ
 * ไม่มีรายการซ้ำ เงินพอ ("not-enough-coins") กระเป๋ามีที่ ("bag-full") · ผ่านทุกข้อจึงหักเงินและคืนของในรายการเดียว
 * ของที่ซื้อคืนเข้ากระเป๋าตามกติกาเก็บของ (รวมกองเดิมได้ = รวม) ไม่ได้กองเดิมคืน
 */
export interface BuybackMessage {
  requestId: string;
  npcId: string;
  lines: BuybackLine[];
}

// ---------- เซิร์ฟเวอร์ → เครื่องผู้เล่น (นอกจากสถานะที่ซิงก์เอง) ----------

export const S2C = {
  action: "action",
  hit: "hit",
  reward: "reward",
  pickupResult: "pickupResult",
  inventory: "inventory",
  rejected: "rejected",
  /** (ลูกทีม ข เพิ่ม 12 ธ.ค.) คำตอบของ C2S.interact · ปฏิเสธส่งเป็น rejected: too-far / not-interactive / unknown-target */
  interaction: "interaction",
  /** (ลูกทีม ข เพิ่ม 12 ธ.ค.) เดินเข้าจุดเชื่อมแล้ว: ออกห้องนี้ แล้วเข้าห้อง roomName พร้อม transferTicket */
  transfer: "transfer",
  /** (ลูกทีม ข เพิ่ม 12 ธ.ค.) ความคืบหน้าภารกิจทั้งหมดของผู้เล่น ส่งตอนเข้าห้องและเมื่อเปลี่ยน */
  quest: "quest",
  /** (ลูกทีม ข เพิ่ม 13 ธ.ค. รอบ 8) คำตอบของ C2S.sell (สำเร็จหรือไม่ก็ตอบด้วยข้อความนี้ พร้อมกระเป๋าปัจจุบัน) */
  sellResult: "sellResult",
  /** (ลูกทีม ข เพิ่ม 13 ธ.ค. รอบ 10) คำตอบของ C2S.lockItem · ดู LockResult */
  lockResult: "lockResult",
  /** (ลูกทีม ข เพิ่ม 13 ธ.ค. รอบ 10) คำตอบของ C2S.sellCart · ดู SellCartResult */
  sellCartResult: "sellCartResult",
  /** (ลูกทีม ข เพิ่ม 13 ธ.ค. รอบ 10) คำตอบของ C2S.buyback · ดู BuybackResult */
  buybackResult: "buybackResult",
  /**
   * (ลูกทีม ข เพิ่ม 14 ธ.ค.) ข้อมูลเติบโตของเราเอง (ส่งถึงเจ้าของตัวละครคนเดียว) · ดู GrowthSnapshot
   * ส่งตอนเข้าห้อง ต่อใหม่ หลังลงแต้มสำเร็จ และเมื่อค่าเปลี่ยน (มานา Job EXP · ทีม ก ขั้น 2)
   */
  growth: "growth",
  /** (ลูกทีม ข เพิ่ม 14 ธ.ค.) คำตอบของ C2S.allocateStats · ดู AllocateStatsResult */
  allocateStatsResult: "allocateStatsResult",
  /** (ลูกทีม ข เพิ่ม 14 ธ.ค.) คำตอบของ C2S.learnSkills · ดู LearnSkillsResult */
  learnSkillsResult: "learnSkillsResult",
  /** (ลูกทีม ข เพิ่ม 14 ธ.ค. ขั้น 3) คำตอบของ C2S.useItem · ดู UseItemResult */
  useItemResult: "useItemResult",
  /** (ลูกทีม ข เพิ่ม 14 ธ.ค. ขั้น 3) คำตอบของ C2S.buy · ดู BuyResult */
  buyResult: "buyResult",
} as const;

/** พื้นที่ของท่า ใช้วาดวงเตือนและตรวจการโดนฝั่งเซิร์ฟเวอร์ angle เป็นเรเดียน */
export type AreaShape =
  | { shape: "circle"; x: number; y: number; radius: number }
  | { shape: "cone"; x: number; y: number; radius: number; angle: number; spread: number }
  | { shape: "rect"; x: number; y: number; angle: number; length: number; width: number };

/**
 * ประกาศท่า 1 ครั้ง ทั้งของผู้เล่นและมอน ส่งก่อนผล
 * ฝั่งภาพเริ่มท่าและวาดวงเตือนจากข้อความนี้ ส่วนผลรอ HitEvent
 */
export interface ActionEvent {
  actionId: string;
  /** รหัสในห้องของผู้ทำท่า */
  actorId: string;
  actorKind: "player" | "monster";
  /** รหัสท่าในตารางท่า เช่น "warrior.basic", "warrior.skill1", "slime.slam" */
  moveId: string;
  startedAt: number;
  /** เวลาที่เซิร์ฟเวอร์ตัดสินว่าโดนหรือไม่ ท่าที่มีหลายจังหวะใช้เวลาของจังหวะแรก */
  resolvesAt: number;
  /** พื้นที่เตือน มีเฉพาะท่าที่ต้องเตือนก่อนโดน */
  area?: AreaShape;
  targetId?: string;
  /** คำขอของผู้เล่นที่ทำให้เกิดท่านี้ ใช้จับคู่กับท่าที่เครื่องผู้เล่นเล่นไปก่อน */
  requestId?: string;
  /** (ลูกทีม ก เพิ่ม) ลำดับจังหวะคอมโบของตีปกติ เริ่มที่ 0 ใช้กับ getMove(moveId, comboIndex) ใน data/moves.ts */
  comboIndex?: number;
  /**
   * (หัวหน้าเพิ่ม 12 ธ.ค.) ทิศที่ท่าหันไป (เรเดียน) ที่เซิร์ฟเวอร์ใช้ตัดสินจริง ใส่ในท่าที่ไม่มีเป้าล็อกและไม่มีวงเตือน เช่น ดาบกวาด
   * เครื่องผู้เล่นอื่นใช้หันภาพท่าให้ตรงกับที่โดนจริง (ข้อความนี้มาถึงก่อนสถานะทิศหันชุดใหม่)
   */
  angle?: number;
}

/** ผลการโดน 1 ครั้งต่อจังหวะต่อเป้าหมาย ฝั่งภาพแสดงเลขดาเมจตามข้อความนี้ครั้งเดียว */
export interface HitEvent {
  actionId: string;
  /** ลำดับจังหวะในท่า เริ่มที่ 0 */
  hitIndex: number;
  /** รหัสในห้องของผู้โดน */
  targetId: string;
  targetKind: "player" | "monster";
  damage: number;
  critical: boolean;
  hpAfter: number;
  killed: boolean;
  /**
   * (ลูกทีม ก เพิ่ม 13 ธ.ค.) ท่ามอนโดนผู้เล่นในช่วงหลบของ Dash (DASH.invulnerableMs หลังเริ่มพุ่ง): พลาด damage 0
   * ฝั่งภาพแสดงคำว่าหลบ/MISS แทนเลขดาเมจ · ไม่มีช่องนี้ = โดนจริง
   */
  dodged?: boolean;
}

/** รางวัลจากการฆ่ามอน ส่งให้เจ้าของรางวัลคนเดียว */
export interface RewardEvent {
  /** รหัสถาวรของผู้เล่น */
  playerId: string;
  monsterId: string;
  expGained: number;
  level: number;
  exp: number;
  expToNext: number;
  leveledUp: boolean;
}

export type PickupFailReason = "not-found" | "not-yet-yours" | "too-far" | "bag-full";

/** ผลการเก็บของ ส่งคำขอเดิมซ้ำแล้วได้ผลเดิมทุกครั้ง ไม่ได้ของเพิ่ม */
export interface PickupResult {
  requestId: string;
  dropId: string;
  ok: boolean;
  reason?: PickupFailReason;
  /** กองของในกระเป๋าหลังเก็บสำเร็จ */
  stack?: ItemStack;
}

export interface InventorySnapshot {
  stacks: ItemStack[];
}

/** เซิร์ฟเวอร์ปฏิเสธคำขอ เช่นคูลดาวน์ยังไม่หมดหรือเป้าไกลเกิน */
export interface RejectedEvent {
  requestId?: string;
  reason: string;
}

/** (ลูกทีม ข เพิ่ม 12 ธ.ค.) ชนิดของการโต้ตอบที่สำเร็จ ตรงกับ NpcRole ที่โต้ตอบได้ · "shop" เพิ่ม 13 ธ.ค. รอบ 8 */
export type InteractionKind = "talk" | "board" | "shop";

/** (ลูกทีม ข เพิ่ม 12 ธ.ค.) คุยหรือเปิดกระดานสำเร็จ */
export interface InteractionEvent {
  requestId: string;
  targetId: string;
  kind: InteractionKind;
  lines?: string[];
  /** (ลูกทีม ข เพิ่ม 13 ธ.ค. รอบ 8) kind "shop": ร้านนี้รับซื้ออะไร ราคาชิ้นละเท่าไร (จาก SELL_PRICES) */
  shop?: {
    npcId: string;
    offers: { itemTypeId: string; price: number }[];
    /**
     * (ลูกทีม ข เพิ่ม รอบ 10) สินค้าที่ร้านขาย (แท็บซื้อ) · เซิร์ฟเวอร์ส่งเสมอ · ตอนนี้ว่าง = ยังไม่มีระบบซื้อ (ปิดแท็บ/ปุ่ม)
     * ห้ามเครื่องผู้เล่นเติมสินค้าหรือราคาเอง รอเจ้าของกำหนด
     */
    stock?: { itemTypeId: string; price: number }[];
    /** (ลูกทีม ข เพิ่ม รอบ 10) รายการที่ซื้อคืนได้ตอนนี้ ใหม่สุดก่อน · เซิร์ฟเวอร์ส่งเสมอ */
    buyback?: BuybackEntry[];
  };
}

/**
 * (ลูกทีม ข เพิ่ม 13 ธ.ค. รอบ 8) เหตุที่ขายไม่สำเร็จ
 * too-far: ไกลร้านเกิน TALK_RANGE · not-shop: ไม่ใช่ร้าน/ไม่มี NPC นี้ · not-sellable: ร้านไม่รับซื้อชนิดนี้ (รวมเหรียญ)
 * not-enough: ของในกระเป๋าไม่พอ · bad-qty: จำนวนไม่ใช่จำนวนเต็มตั้งแต่ 1
 */
export type SellFailReason = "too-far" | "not-shop" | "not-sellable" | "not-enough" | "bad-qty";

/** (ลูกทีม ข เพิ่ม 13 ธ.ค. รอบ 8) ผลการขาย · inventory = กระเป๋าหลังขาย (เหรียญรวมเป็นบรรทัด currency.coin บรรทัดเดียว) */
export interface SellResult {
  requestId: string;
  ok: boolean;
  reason?: SellFailReason;
  itemTypeId: string;
  qty: number;
  /** เงินที่ได้จากคำขอนี้ (ไม่สำเร็จ = 0) */
  coinsGained: number;
  inventory: InventorySnapshot;
  /** (ลูกทีม ข เพิ่ม รอบ 10) รายการซื้อคืนปัจจุบัน (การขายแบบนี้ก็เข้ารายการซื้อคืน · ข้ามกองที่ล็อก) */
  buyback?: BuybackEntry[];
}

// ---------- (ลูกทีม ข เพิ่ม 13 ธ.ค. รอบ 10) ร้าน D2: คำตอบ ----------

/** not-found: ไม่มีกองนี้ในกระเป๋าเรา · not-lockable: กองนี้ล็อกไม่ได้ (บรรทัดเงิน "wallet") · bad-request: ข้อมูลผิดรูป */
export type LockFailReason = "not-found" | "not-lockable" | "bad-request";

/** ผลการล็อก · ok = กองนี้อยู่ในสถานะ locked แล้ว (รวมกรณีเป็นอยู่แล้ว) */
export interface LockResult {
  requestId: string;
  ok: boolean;
  reason?: LockFailReason;
  stackId: string;
  locked: boolean;
  inventory: InventorySnapshot;
}

/**
 * เหตุที่ขายทั้งตะกร้าไม่สำเร็จ (ไม่มีอะไรถูกขาย) · failedStackId บอกกองที่ติดเมื่อเป็นเหตุของบรรทัดใดบรรทัดหนึ่ง
 * too-far · not-shop: เหมือน SellFailReason · bad-cart: lines ไม่ใช่รายการ หรือบรรทัดผิดรูป · empty-cart: ไม่มีบรรทัด
 * too-many-lines: เกิน SELL_CART_MAX_LINES · duplicate-stack: กองเดียวกันสองบรรทัด · bad-qty: จำนวนไม่ใช่จำนวนเต็มตั้งแต่ 1
 * stack-not-found: ไม่มีกองนี้ในกระเป๋าเรา (ขายไปแล้ว/ของคนอื่น/บรรทัดเงิน) · locked: กองนี้ล็อกอยู่
 * not-sellable: ร้านไม่รับซื้อชนิดนี้ · not-enough: จำนวนเกินที่มีในกอง
 */
export type SellCartFailReason =
  | "too-far"
  | "not-shop"
  | "bad-cart"
  | "empty-cart"
  | "too-many-lines"
  | "duplicate-stack"
  | "bad-qty"
  | "stack-not-found"
  | "locked"
  | "not-sellable"
  | "not-enough";

/** 1 บรรทัดที่ขายแล้ว · price = ราคาต่อชิ้นที่เซิร์ฟเวอร์ใช้ */
export interface SoldLine {
  stackId: string;
  itemTypeId: string;
  qty: number;
  price: number;
}

/** ผลการขายทั้งตะกร้า · ไม่สำเร็จ: sold ว่าง coinsGained 0 · inventory และ buyback เป็นค่าปัจจุบันตอนตอบ (คำขอซ้ำก็ได้ค่าปัจจุบัน) */
export interface SellCartResult {
  requestId: string;
  ok: boolean;
  reason?: SellCartFailReason;
  failedStackId?: string;
  sold: SoldLine[];
  /** เงินที่ได้จากคำขอนี้ทั้งหมด (แสดงในข้อความเท่านั้น ยอดเงินจริงอ่านจาก inventory) */
  coinsGained: number;
  inventory: InventorySnapshot;
  buyback: BuybackEntry[];
}

/**
 * รายการที่ซื้อคืนได้ 1 รายการ (เกิดจากการขาย 1 บรรทัด) · ใหม่สุดก่อน · เวลาเป็นนาฬิกาเซิร์ฟเวอร์ (ms)
 * จำนวนรายการ เวลาที่เก็บ และราคา: BUYBACK_RULES ใน data/shop.ts (ข้อเสนอ รอเจ้าของ)
 */
export interface BuybackEntry {
  entryId: string;
  itemTypeId: string;
  /** จำนวนที่ยังซื้อคืนได้ */
  qty: number;
  /** ราคาซื้อคืนต่อชิ้น */
  price: number;
  soldAt: number;
  /** หลังเวลานี้รายการหายไป */
  expiresAt: number;
}

/**
 * เหตุที่ซื้อคืนไม่สำเร็จ (ไม่มีอะไรเปลี่ยน) · failedEntryId บอกรายการที่ติด
 * too-far · not-shop · bad-cart · empty-cart · too-many-lines · bad-qty: เหมือนตะกร้าขาย · duplicate-entry: รายการเดียวกันสองบรรทัด
 * entry-not-found: ไม่มีรายการนี้ (หมดเวลา ซื้อคืนหมดแล้ว หรือของคนอื่น) · not-enough-qty: เกินจำนวนที่ยังซื้อคืนได้
 * not-enough-coins: เงินไม่พอทั้งตะกร้า ("ยอดไม่พอ") · bag-full: กระเป๋าไม่มีที่ใส่ของที่ซื้อคืน
 */
export type BuybackFailReason =
  | "too-far"
  | "not-shop"
  | "bad-cart"
  | "empty-cart"
  | "too-many-lines"
  | "duplicate-entry"
  | "bad-qty"
  | "entry-not-found"
  | "not-enough-qty"
  | "not-enough-coins"
  | "bag-full";

/** 1 บรรทัดที่ซื้อคืนแล้ว · price = ราคาต่อชิ้น */
export interface BoughtBackLine {
  entryId: string;
  itemTypeId: string;
  qty: number;
  price: number;
}

/** ผลการซื้อคืน · ไม่สำเร็จ: bought ว่าง coinsSpent 0 · inventory และ buyback เป็นค่าปัจจุบันตอนตอบ */
export interface BuybackResult {
  requestId: string;
  ok: boolean;
  reason?: BuybackFailReason;
  failedEntryId?: string;
  bought: BoughtBackLine[];
  /** เงินที่จ่ายในคำขอนี้ (แสดงเท่านั้น ยอดจริงอ่านจาก inventory) */
  coinsSpent: number;
  inventory: InventorySnapshot;
  buyback: BuybackEntry[];
}

// ---------- (ลูกทีม ข เพิ่ม 14 ธ.ค.) ระบบเติบโต: มานา Job สเตตัส แต้มสกิล · สัญญาเต็มอยู่ coord/growth-contract.md ----------

/**
 * ข้อมูลเติบโตของเราเอง · S2C.growth ส่งถึงเจ้าของตัวละครคนเดียว (คนอื่นเห็นแค่ PlayerView.jobLevel)
 * ตัวเลขในตาราง data/growth.ts เป็นค่าชั่วคราว · เครื่องผู้เล่นอ่านอย่างเดียว ห้ามคิดแต้มเองแล้วถือเป็นค่าจริง
 */
export interface GrowthSnapshot {
  /** รหัสอาชีพ ตอนนี้ "hunter-trainee" เสมอ */
  jobId: string;
  jobLevel: number;
  /** เลเวลอาชีพสูงสุดของอาชีพนี้ (ฮันเตอร์ฝึกหัด = 10) */
  jobMaxLevel: number;
  jobExp: number;
  /** 0 = ถึงเลเวลอาชีพสูงสุดแล้ว */
  jobExpToNext: number;
  mp: number;
  maxMp: number;
  /** ค่าจริงบนจอ = ค่าเริ่มต้น + ที่ลง */
  stats: StatBlock;
  /** แต้มที่ผู้เล่นลงไปแล้วในแต่ละค่า (ใช้แสดงว่าลงไปเท่าไร และตอนรีเซ็ตภายหลัง) */
  statsAdded: StatBlock;
  /** แต้มสเตตัสที่ยังลงได้ */
  statPoints: number;
  /** ระดับจริงของทุกสกิลใน SKILLS (data/growth.ts) รวมระดับเริ่มต้น */
  skillRanks: Record<string, number>;
  /** แต้มสกิลที่ยังลงได้ */
  skillPoints: number;
}

/**
 * ยืนยันแต้มสเตตัสที่จัดไว้ (หน้าต่างจัดแต้มในเครื่องก่อน แล้วส่งครั้งเดียวตอนกดยืนยัน)
 * requestId: 1–128 ตัวอักษร (เท่าคำขออื่น) ส่งซ้ำ (กดซ้ำ ต่อใหม่ ย้ายห้อง ปิดเปิดเซิร์ฟเวอร์) ด้วยรหัสเดิมได้ผลเดิม repeated: true ไม่หักแต้มซ้ำ
 * คำขอที่ไม่ผ่านไม่ถูกจำ: ส่งรหัสเดิมซ้ำ = ตัดสินใหม่ (ไม่มีอะไรถูกลงไป จึงลงซ้ำไม่ได้)
 * ปฏิเสธก่อนตัดสิน (S2C.rejected): bad-request (requestId ผิดรูป) · transferring (ถือตั๋วย้ายแมพ) · save-error
 */
export interface AllocateStatsMessage {
  requestId: string;
  /** แต้มที่จะ **เพิ่ม** ในแต่ละค่า (จำนวนเต็มตั้งแต่ 0) ค่าที่ไม่ใส่ = 0 */
  add: Partial<StatBlock>;
}

export type AllocateStatsFailReason = "bad-request" | "unknown-stat" | "nothing-to-add" | "not-enough-points" | "over-cap";

export interface AllocateStatsResult {
  requestId: string;
  ok: boolean;
  reason?: AllocateStatsFailReason;
  /** ค่าที่ติด (over-cap หรือจำนวนผิดรูป) */
  stat?: StatId;
  /** สำเร็จ: แต้มที่เพิ่มจริงในคำขอนี้ */
  added?: Partial<StatBlock>;
  /** สำเร็จ: แต้มที่ใช้ในคำขอนี้ · ไม่สำเร็จ = 0 */
  spent: number;
  /** คำตอบนี้มาจากคำขอที่ทำสำเร็จไปแล้ว (ส่งซ้ำ) ไม่ได้หักแต้มอีก */
  repeated?: boolean;
  /** ข้อมูลเติบโตปัจจุบันหลังคำขอนี้ */
  growth: GrowthSnapshot;
}

/**
 * ยืนยันแต้มสกิลที่จัดไว้ · กติกา requestId และการปฏิเสธก่อนตัดสินเหมือน AllocateStatsMessage
 * ranks = **ระดับที่ต้องการหลังยืนยัน** ของแต่ละสกิล (ไม่ใช่จำนวนที่เพิ่ม) · สกิลที่ไม่เปลี่ยนไม่ต้องใส่
 */
export interface LearnSkillsMessage {
  requestId: string;
  ranks: Record<string, number>;
}

export type LearnSkillsFailReason =
  | "bad-request"
  | "unknown-skill"
  | "skill-not-ready"
  | "rank-down"
  | "nothing-to-learn"
  | "over-cap"
  | "needs-prerequisite"
  | "not-enough-points";

export interface LearnSkillsResult {
  requestId: string;
  ok: boolean;
  reason?: LearnSkillsFailReason;
  /** สกิลที่ติด */
  skillId?: string;
  /** สำเร็จ: ระดับใหม่ของสกิลที่เปลี่ยนในคำขอนี้ */
  ranks?: Record<string, number>;
  spent: number;
  repeated?: boolean;
  growth: GrowthSnapshot;
}

/** (ลูกทีม ข เพิ่ม 12 ธ.ค.) ตั๋วย้ายแมพ ใช้ได้ครั้งเดียวก่อน expiresAt (เวลาเซิร์ฟเวอร์) */
export interface TransferEvent {
  ticket: string;
  fromMapId: string;
  toMapId: string;
  /** ห้องที่ต้องเข้า (joinOrCreate) */
  roomName: string;
  linkId: string;
  expiresAt: number;
}

/** (ลูกทีม ข เพิ่ม 12 ธ.ค.) ความคืบหน้าภารกิจทุกรายการ ชื่อและคำอธิบายอ่านจาก QUESTS ใน data/quests.ts */
export interface QuestEvent {
  quests: QuestRecord[];
}

// ---------- (ลูกทีม ข เพิ่ม 12 ธ.ค. รอบ 2) เข้าห้องผิด / ตัวละครย้ายห้อง ----------

/**
 * รหัสข้อผิดพลาดตอนเข้าห้อง (joinOrCreate/joinById ล้ม): ต้องไปห้องอื่น · message = JSON ของ JoinRedirect
 * เครื่องผู้เล่นอ่านด้วย readJoinRedirect(error) แล้วเข้าห้อง roomName แทน (ไม่ต้องใส่ตั๋ว)
 */
export const JOIN_REDIRECT_CODE = 4310;

/**
 * wrong-map: ไม่มีตั๋วที่ถูกต้อง และไม่ใช่แมพที่ตัวละครต้องเข้า (กลับแมพล่าสุด · ตัวละครใหม่ = ทุ่ง · แมพที่ไม่มีแล้ว = เมือง)
 * in-other-room: ตัวละครยังอยู่อีกห้อง (เล่นอยู่ หรือหลุดรอต่อใหม่) และไม่มีตั๋วย้ายมาห้องนี้
 */
export type JoinRedirectReason = "wrong-map" | "in-other-room";

export interface JoinRedirect {
  reason: JoinRedirectReason;
  /** แมพที่ต้องไป */
  mapId: string;
  /** ห้องที่ต้องเข้า (joinOrCreate) */
  roomName: string;
}

/** อ่าน JoinRedirect จากข้อผิดพลาดตอนเข้าห้อง ไม่ใช่การให้ไปห้องอื่น = null */
export function readJoinRedirect(error: unknown): JoinRedirect | null {
  if (typeof error !== "object" || error === null) return null;
  const { code, message } = error as { code?: unknown; message?: unknown };
  if (code !== JOIN_REDIRECT_CODE || typeof message !== "string") return null;
  try {
    const r = JSON.parse(message) as Partial<JoinRedirect>;
    if ((r.reason === "wrong-map" || r.reason === "in-other-room") && typeof r.mapId === "string" && typeof r.roomName === "string") {
      return { reason: r.reason, mapId: r.mapId, roomName: r.roomName };
    }
  } catch {
    // ข้อความไม่ใช่ JSON
  }
  return null;
}

/**
 * รหัสปิดการเชื่อมต่อของหน้าเก่า: ตัวละครถูกย้ายไปห้องใหม่ด้วยตั๋ว (เช่นเข้าห้องใหม่ก่อนออกห้องเก่า)
 * เครื่องผู้เล่นที่ได้รหัสนี้ไม่ควรต่อใหม่อัตโนมัติ (ที่นั่งเดิมไม่มีแล้ว)
 */
export const CLOSE_CODE_MOVED = 4311;

/** เหตุผลใน RejectedEvent: ได้ตั๋วย้ายแมพแล้ว ยืนรอเปลี่ยนห้อง ตีไม่ได้ (และเดินไม่ได้) */
export const REJECT_TRANSFERRING = "transferring";

// ---------- (ลูกทีม ข เพิ่ม 14 ธ.ค. ขั้น 3) ใช้ยา และซื้อของจากร้าน · สัญญาเต็มอยู่ coord/potions-contract.md ----------

/**
 * ใช้ของ 1 ชิ้นจากกอง stackId (ตอนนี้ใช้ได้เฉพาะยาใน data/potions.ts) · ทุ่งและเมืองรับทั้งคู่
 * เซิร์ฟเวอร์ตรวจตามลำดับ: requestId (ผิดรูป = S2C.rejected "bad-request") → ถือตั๋วย้ายแมพ (S2C.rejected "transferring")
 * → เคยใช้สำเร็จแล้ว (ตอบผลเดิม repeated: true ไม่หักซ้ำ ไม่ฟื้นซ้ำ) → ล้มอยู่ → กองเป็นของเราจริง → ใช้ได้ → คูลดาวน์ → เต็มอยู่แล้ว
 * ผ่านทุกข้อ: หักของ 1 ชิ้นและจดคำขอในรายการเดียว แล้วฟื้นทันที · requestId เดิมส่งซ้ำ/ต่อใหม่/ปิดเปิดเซิร์ฟเวอร์ = ผลเดิม
 */
export interface UseItemMessage {
  requestId: string;
  stackId: string;
}

/**
 * เหตุที่ใช้ของไม่สำเร็จ (ไม่มีอะไรเปลี่ยน ของไม่ถูกหัก) · ส่ง requestId เดิมซ้ำหลังเหตุหายไปแล้วใช้ได้
 * dead: ล้มอยู่ · stack-not-found: ไม่มีกองนี้ในกระเป๋าเรา (หมดแล้ว ของคนอื่น หรือ stackId ผิดรูป)
 * not-usable: ของในกองนี้ใช้ไม่ได้ · cooldown: กลุ่มยานี้ยังรอ (ดู cooldownMs) · already-full: ค่าที่ยาฟื้นเต็มอยู่แล้ว
 */
export type UseItemFailReason = "dead" | "stack-not-found" | "not-usable" | "cooldown" | "already-full";

/**
 * ผลการใช้ของ (ส่งถึงเจ้าของตัวละครคนเดียว) · ค่า hp/mp/cooldownMs เป็นค่าปัจจุบันตอนตอบ
 * สำเร็จ (ครั้งแรก) เซิร์ฟเวอร์ส่ง S2C.inventory ตาม · ยา MP ส่ง S2C.growth (มานาใหม่) ในรอบถัดไปด้วย
 * HP ของทุกคนเห็นผ่านสถานะห้อง (PlayerState.hp) เหมือนเดิม
 */
export interface UseItemResult {
  requestId: string;
  ok: boolean;
  reason?: UseItemFailReason;
  stackId: string;
  /** ชนิดของในกอง (รู้เมื่อพบกอง) */
  itemTypeId?: string;
  /** ค่าที่ยาฟื้น (รู้เมื่อเป็นยา) */
  restores?: "hp" | "mp";
  /** กลุ่มคูลดาวน์ของยานี้ (รู้เมื่อเป็นยา) */
  cooldownGroup?: string;
  /** ฟื้นจริงเท่าไรในคำขอนี้ (ไม่เกินค่าสูงสุด) · ไม่สำเร็จหรือคำตอบซ้ำ = 0 */
  restored: number;
  /** อีกกี่มิลลิวินาทีกลุ่มนี้ใช้ได้อีก (0 = ใช้ได้แล้ว / ไม่รู้กลุ่ม) */
  cooldownMs: number;
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  /** คำตอบของคำขอที่สำเร็จไปแล้ว (ส่งซ้ำ ต่อใหม่ หรือหลังปิดเปิดเซิร์ฟเวอร์) ไม่ได้ใช้ซ้ำ */
  repeated?: true;
  inventory: InventorySnapshot;
}

/** 1 บรรทัดในตะกร้าซื้อ */
export interface BuyLine {
  itemTypeId: string;
  /** จำนวนเต็มตั้งแต่ 1 */
  qty: number;
}

/**
 * ซื้อจากร้าน npcId (เมืองเท่านั้น) · ราคาเป็นของเซิร์ฟเวอร์ (SHOP_STOCK) ไม่รับราคาจากเครื่องผู้เล่น
 * ตรวจทุกบรรทัดก่อน: ระยะ ร้าน รูปตะกร้า (ไม่ว่าง ไม่เกิน BUY_CART_MAX_LINES ไม่ซ้ำชนิด จำนวนเต็ม ≥ 1) ร้านขายชนิดนั้น
 * เงินพอทั้งตะกร้า กระเป๋ามีที่ (รวมกองเดิมได้ = รวม แยกกองตามจำนวนซ้อนสูงสุด) · ผ่านทุกข้อจึงหักเงินและให้ของในรายการเดียว
 * requestId เดิมส่งซ้ำ/ต่อใหม่/ปิดเปิดเซิร์ฟเวอร์ = ผลเดิม ไม่หักเงินซ้ำ ไม่ได้ของซ้ำ · ถือตั๋วย้ายแมพ = S2C.rejected "transferring"
 */
export interface BuyMessage {
  requestId: string;
  npcId: string;
  lines: BuyLine[];
}

/**
 * เหตุที่ซื้อไม่สำเร็จ (ไม่มีอะไรเปลี่ยน) · failedItemTypeId บอกบรรทัดที่ติด
 * too-far · not-shop · bad-cart · empty-cart · too-many-lines · bad-qty: เหมือนตะกร้าขาย · duplicate-item: ชนิดเดียวกันสองบรรทัด
 * not-in-stock: ร้านนี้ไม่ขายชนิดนี้ · not-enough-coins: เงินไม่พอทั้งตะกร้า · bag-full: กระเป๋าไม่มีที่
 */
export type BuyFailReason =
  | "too-far"
  | "not-shop"
  | "bad-cart"
  | "empty-cart"
  | "too-many-lines"
  | "duplicate-item"
  | "bad-qty"
  | "not-in-stock"
  | "not-enough-coins"
  | "bag-full";

/** 1 บรรทัดที่ซื้อแล้ว · price = ราคาต่อชิ้นตอนซื้อ */
export interface BoughtLine {
  itemTypeId: string;
  qty: number;
  price: number;
}

/** ผลการซื้อ · ไม่สำเร็จ: bought ว่าง coinsSpent 0 · inventory และ buyback เป็นค่าปัจจุบันตอนตอบ (แบบเดียวกับซื้อคืน) */
export interface BuyResult {
  requestId: string;
  ok: boolean;
  reason?: BuyFailReason;
  failedItemTypeId?: string;
  bought: BoughtLine[];
  /** เงินที่จ่ายในคำขอนี้ (แสดงเท่านั้น ยอดจริงอ่านจาก inventory) */
  coinsSpent: number;
  inventory: InventorySnapshot;
  buyback: BuybackEntry[];
}

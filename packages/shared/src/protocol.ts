// ภาษากลางระหว่างเครื่องผู้เล่นกับเซิร์ฟเวอร์ ฉบับ 0 (11 ธันวาคม 2026)
// กติกา: เครื่องผู้เล่นส่ง "คำขอ" ได้เท่านั้น เซิร์ฟเวอร์เป็นผู้ตัดสินผลทุกอย่าง
// เวลาทุกค่าเป็นมิลลิวินาทีตามนาฬิกาเซิร์ฟเวอร์ ตำแหน่งเป็นพิกเซลในโลก
// รหัสในห้อง: ผู้เล่นใช้ sessionId (คีย์ของ players) มอนใช้ MonsterView.id
// รหัสถาวร (playerId) ใช้กับการบันทึก กระเป๋า และสิทธิ์เก็บของ
// เจ้าของไฟล์: หัวหน้า ลูกทีมเพิ่มช่องใหม่ได้เท่านั้น ห้ามลบหรือเปลี่ยนชื่อ และต้องเขียนบอกในรายงาน

import type { ItemStack, QuestRecord, StatBlock, StatId } from "./services.ts";
import type { AttackElement } from "./rules/elements.ts";
import type { TutorialConfirmStep, TutorialStepId, TutorialTarget } from "./data/tutorial.ts";

/** ตัวเลือกตอนเข้าห้อง */
export interface JoinOptions {
  /** G5.8 G5.31 · ignored unless playtest is on or the server sets UPCLASS_TRIAL_CLASSES (G18.29). */
  mageTrial?: boolean;
  archerTrial?: boolean;
  assassinTrial?: boolean;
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
  /**
   * (G18.30) ปิดหน้าเกมหรือไปหน้าอื่น (pagehide) · ไม่มีข้อมูล · เซิร์ฟเวอร์ซ่อนตัวจากคนอื่นทันที
   * แล้วตัดซ็อกเก็ตนี้เองแบบหลุด (รอต่อใหม่ 30 วินาที HP ตำแหน่ง ล้มอยู่ เหมือนเดิมทุกอย่าง)
   */
  closingPage: "closingPage",
  /**
   * (G9.77 แชมป์ ทีม G 23 ธ.ค.) จอโหลดปิดแล้ว (ย้ายแมพหรือเข้าเกม) · ไม่มีข้อมูล · ห้องทุ่งเท่านั้น (เมืองไม่มีมอนและไม่มีตัวรับ จึงไม่ส่ง)
   * จบช่วงกันโดนตอนมาถึง (server rooms/arrival-guard.ts) · ส่งซ้ำไม่มีผล ไม่เริ่มและไม่ต่อเวลา
   */
  arrived: "arrived",
  changeJob: "changeJob",
  /** G4.25 isolated loopback playtest only; normal rooms do not register this message. */
  noviceLab: "noviceLab",
  input: "input",
  attack: "attack",
  mageCancel: "mageCancel",
  pickup: "pickup",
  /**
   * (G11.2 G11.3 แชมป์ ทีม E 16 ธ.ค.) ปาร์ตี้ · ใช้ได้ทั้งทุ่งและเมือง · ทุกข้อความมี requestId · คำตอบ S2C.partyResult · รูปข้อมูลใน party.ts
   * partyCreate ตั้งปาร์ตี้ · partyInvite ชวน · partyAnswer ตอบคำเชิญ · partyLeave ออก · partyKick เชิญออก · partyLead โอนหัวหน้า · partyFollow ติดตาม · partyRules กติกา EXP/ของ
   */
  partyCreate: "partyCreate",
  partyInvite: "partyInvite",
  /** (G11.62) ขอเข้าร่วมปาร์ตี้ของคนที่มีปาร์ตี้แล้ว (PartyAskMessage) */
  partyAsk: "partyAsk",
  partyAnswer: "partyAnswer",
  partyLeave: "partyLeave",
  partyKick: "partyKick",
  partyLead: "partyLead",
  partyFollow: "partyFollow",
  partyRules: "partyRules",
  /** (G11.116) หัวหน้าเลือกว่าคนอื่นเห็นปาร์ตี้ในรายชื่อไหม (PartyListingMessage) · partyBrowse ขอรายชื่อ ไม่มีเนื้อความ คำตอบ S2C.partyList */
  partyListing: "partyListing",
  partyBrowse: "partyBrowse",
  /**
   * (G11.16 G11.17 G11.19 แชมป์ ทีม E 16 ธ.ค.) เพื่อนและโปรไฟล์ · ทุ่งและเมือง · ทุกข้อความมี requestId · รูปข้อมูลใน social.ts
   * friend = ขอ ตอบรับ ปฏิเสธ ยกเลิก ลบ ติดดาว (FriendMessage) คำตอบ S2C.friendResult · profile = ดูโปรไฟล์ (ProfileMessage) คำตอบ S2C.profileResult
   */
  friend: "friend",
  profile: "profile",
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
  /** (หัวหน้าเพิ่ม 13 ธ.ค. ร้านยา) ซื้อสินค้าจาก SHOP_STOCK · คำตอบ S2C.buyResult · ดู BuyMessage */
  buy: "buy",
  /** (หัวหน้าเพิ่ม 13 ธ.ค. ร้านยา) ใช้ของ (ยา HP) · ตอนนี้ใช้ได้ในทุ่งเท่านั้น · คำตอบ S2C.useItemResult · ดู UseItemMessage */
  useItem: "useItem",
  /** (หัวหน้าเพิ่ม 14 ธ.ค. ร้านยารอบ 2) ซื้อทั้งตะกร้า (หลายชนิด) ครั้งเดียว ได้ครบหรือไม่ได้เลย · คำตอบ S2C.buyCartResult · ดู BuyCartMessage */
  buyCart: "buyCart",
  forgeItem: "forgeItem",
  /** (G8.18) วาร์ปไปแมพที่เปิดแล้วจากหน้าแผนที่โลก · เสียเหรียญ WARP_COST · ตอบ S2C.warpResult แล้ว S2C.transfer */
  warp: "warp",
  /**
   * (G3.7 แชมป์ 25 ธ.ค. เจ้าของสั่ง) ล้มอยู่แล้วเลือก: ลุกตรงนั้นด้วยหยาดรุ่งอรุณ หรือกลับไปเกิดที่เมือง · คำตอบ S2C.reviveResult · ดู ReviveMessage
   * ส่งเฉพาะเมื่อ PlayerView.townAt ของเรามากกว่า 0 (เซิร์ฟเวอร์รุ่นเก่าไม่มีช่องนี้และไม่รู้จักข้อความนี้ จะตัดการเชื่อมต่อ)
   */
  revive: "revive",
  rescue: "rescue",
  brewPotion: "brewPotion",
  /** (หัวหน้าเพิ่ม 14 ธ.ค. อุปกรณ์ขั้น B) สวมของ 1 ชิ้นจากกระเป๋า · เซิร์ฟเวอร์หาช่องจากชนิดเอง · คำตอบ S2C.equipResult · ดู EquipMessage */
  equip: "equip",
  /** (หัวหน้าเพิ่ม 14 ธ.ค. อุปกรณ์ขั้น B) ถอดของจากช่อง กลับเข้ากระเป๋า · คำตอบ S2C.equipResult · ดู UnequipMessage */
  unequip: "unequip",
  /** (ลูกทีม ข เพิ่ม 14 ธ.ค. ระบบเติบโต) ยืนยันแต้มสเตตัสที่จัดไว้ · คำตอบ S2C.allocateStatsResult · ดู AllocateStatsMessage · ใช้ได้ทั้งทุ่งและเมือง */
  allocateStats: "allocateStats",
  /** (ลูกทีม ข เพิ่ม 14 ธ.ค. ระบบเติบโต) ยืนยันแต้มสกิลที่จัดไว้ · คำตอบ S2C.learnSkillsResult · ดู LearnSkillsMessage · ใช้ได้ทั้งทุ่งและเมือง */
  learnSkills: "learnSkills",
  /**
   * (G4.8 แชมป์ ทีม H 25 ธ.ค.) คืนแต้มสกิลทั้งหมดของผังปัจจุบัน (ระดับเริ่มต้นคงไว้) · คำตอบ S2C.resetSkillsResult · ดู ResetSkillsMessage
   * เลเวลไม่เกิน SKILL_RESET.freeUntilLevel ฟรี · สูงกว่าหักตั๋วคืนวิชา 1 ใบ (data/novice-skills.ts)
   * (G4.41 เจ้าของสั่ง 30 ธ.ค. 2026) ต้องยืนใกล้ครูนาเดียในเมือง (atClassTrainer ใน data/npcs.ts)
   */
  resetSkills: "resetSkills",
  /** (will เพิ่ม 14 ธ.ค. คลัง N10) ฝากของจากกระเป๋าเข้าคลัง · คำตอบ S2C.storageResult · ดู StorageDepositMessage · เมืองเท่านั้น */
  storageDeposit: "storageDeposit",
  /** (will เพิ่ม 14 ธ.ค. คลัง N10) ถอนของจากคลังเข้ากระเป๋า · คำตอบ S2C.storageResult · ดู StorageWithdrawMessage · เมืองเท่านั้น */
  storageWithdraw: "storageWithdraw",
  storageAccountAccess: "storageAccountAccess",
  /** (แชมป์ เพิ่ม 16 ธ.ค. G1.2) ตั้งชื่อตัวละครครั้งแรก (ปุ่ม "เริ่มผจญภัย") · คำตอบ S2C.nameResult · ดู ChooseNameMessage · เมืองและทุ่ง */
  chooseName: "chooseName",
  /** (G1.41) ใช้การ์ดเปลี่ยนชื่อและสีผม 1 ใบ · คำตอบ S2C.remakeResult · ดู RemakeCharacterMessage */
  remakeCharacter: "remakeCharacter",
  /** (G10.2 แชมป์ 16 ธ.ค.) บทสอน: ยืนยันสมัครหรือส่งเควสที่เจ้าหน้าที่กิลด์ · คำตอบ S2C.tutorialResult · ดู TutorialConfirmMessage · เมืองเท่านั้น */
  tutorialConfirm: "tutorialConfirm",
  /** (แชมป์ เพิ่ม 16 ธ.ค. G11.4) ส่งข้อความแชต · คำตอบ S2C.chatResult · ดู ChatSendMessage ใน chat.ts · เมืองและทุ่ง */
  chatSend: "chatSend",
  /** (แชมป์ เพิ่ม 16 ธ.ค. G11.5) บล็อก/ปลดบล็อกผู้เล่น · คำตอบ S2C.chatBlocks · ดู ChatBlockMessage */
  chatBlock: "chatBlock",
  /** (แชมป์ เพิ่ม 16 ธ.ค. G11.5) รายงานข้อความ · คำตอบ S2C.chatReportResult · ดู ChatReportMessage */
  chatReport: "chatReport",
  /** (แชมป์ เพิ่ม 16 ธ.ค. G11.5) ขอรายชื่อที่บล็อกไว้ (ส่งหลังเข้าห้อง) · คำตอบ S2C.chatBlocks · ไม่มีเนื้อหา */
  chatSync: "chatSync",
  /** (G17.32 แชมป์ ทีม G 22 ธ.ค.) ส่งความเห็นถึงทีม · คำตอบ S2C.feedbackResult · ดู FeedbackSendMessage ใน feedback.ts · ทุกแมพ */
  feedbackSend: "feedbackSend",
  /** (G2.26 แชมป์ 29 ธ.ค.) จำแถบลัดของตัวละครนี้ · ไม่มีคำตอบ · ดู HotbarSave ใน hotbar.ts · ทุ่งและเมือง */
  hotbarSave: "hotbarSave",
  /** (G7.159 G7.160 แชมป์ 31 ธ.ค.) ย้ายช่องหรือจัดกระเป๋าอัตโนมัติ · คำตอบ S2C.bagCells · ดู bag-layout.ts · ทุ่งและเมือง */
  bagArrange: "bagArrange",
  /** (G7.161 แชมป์ 31 ธ.ค.) ทิ้งของในกระเป๋า · คำตอบ S2C.discardResult · ดู DiscardMessage ใน bag-layout.ts · ทุ่งและเมือง */
  discardItem: "discardItem",
  /**
   * (G9.124 แชมป์ 31 ธ.ค.) ข้อผิดพลาดในหน้าเกม ลงบันทึกเซิร์ฟเวอร์ · ไม่มีคำตอบ · ดู ClientErrorMessage ใน client-error.ts
   * ห้องที่ไม่มีตัวรับตัดการเชื่อมต่อคนส่ง: ส่งเฉพาะเมื่อ S2C.updateNotice บอก errors: true (โหมดจริงเท่านั้น)
   */
  clientError: "clientError",
  /**
   * (G18.117 แชมป์ 31 ธ.ค.) การเล่นครั้งก่อนจบอย่างไร ลงบันทึกเซิร์ฟเวอร์ · ไม่มีคำตอบ · ดู LastVisitMessage ใน last-visit.ts
   * ส่งเฉพาะเมื่อ S2C.updateNotice บอก visits: true (เหตุผลเดียวกับ clientError)
   */
  lastVisit: "lastVisit",
  /**
   * (G18.69 แชมป์ E 23 ธ.ค.) พื้นที่ล่าของ AUTO แบบรัศมี · AutoAreaMessage = เปิด · {} = ปิด (หยุด AUTO เดินอิสระ ย้ายแมพ)
   * ห้องที่เปิดสวิตช์ nearMonsters ส่งมอนในวงนี้ให้ด้วย · มีผลแค่สิ่งที่ส่ง ไม่เปลี่ยนว่าตีอะไรได้
   */
  autoArea: "autoArea",
  /** (G18.69 แชมป์ E 23 ธ.ค.) ขอจุดเกิดมอนทั้งแมพ (ไม่มีข้อมูล) · คำตอบ S2C.monsterSitesResult · ขอครั้งเดียวต่อห้อง */
  monsterSites: "monsterSites",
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

// ---------- (หัวหน้าเพิ่ม 13 ธ.ค.) ร้านยา: ซื้อและใช้ยา HP ----------
// ตัวเลข (ราคา ฟื้น คูลดาวน์ เพดานต่อคำขอ กองละ) เป็นค่าทดลอง ยังไม่อนุมัติ: data/shop.ts และ data/consumables.ts
// requestId เดิมที่สำเร็จแล้ว = ผลเดิม ไม่หักเงิน/ยาซ้ำ แม้ต่อใหม่หรือปิดเปิดเซิร์ฟเวอร์ · ไม่สำเร็จไม่บันทึก แก้เหตุแล้วส่ง requestId เดิมได้
// ปฏิเสธก่อนตัดสิน (S2C.rejected): bad-request · transferring · shop-unavailable / item-unavailable · save-error

/** ซื้อสินค้าจากร้าน npcId · เซิร์ฟเวอร์ตรวจระยะ ร้าน ราคา (SHOP_STOCK) เงิน และที่ในกระเป๋า แล้วหักเงินกับใส่ของในรายการเดียว */
export interface BuyMessage {
  requestId: string;
  npcId: string;
  itemTypeId: string;
  /** จำนวนเต็ม 1 ถึง BUY_MAX_QTY */
  qty: number;
}

// ---------- (หัวหน้าเพิ่ม 14 ธ.ค.) ร้านยารอบ 2: ซื้อทั้งตะกร้า ----------
// ตัวเลข (ราคา เพดานต่อบรรทัด BUY_MAX_QTY) เป็นค่าทดลอง ยังไม่อนุมัติ · กติกากันซ้ำเหมือน BuyMessage และซื้อคืน

/** 1 บรรทัดในตะกร้าซื้อ */
export interface BuyCartLine {
  itemTypeId: string;
  /** จำนวนเต็ม 1 ถึง BUY_MAX_QTY (ต่อบรรทัด) */
  qty: number;
}

/** G7.22 · request only the output. The server resolves ingredients and available stacks. */
export interface BrewPotionMessage {
  requestId: string;
  npcId: string;
  itemTypeId: string;
  qty: number;
}

/**
 * ซื้อทั้งตะกร้าจากร้าน npcId · ตรวจทุกบรรทัดก่อน: ระยะ ร้าน ชนิดที่ร้านขาย (SHOP_STOCK) จำนวน ชนิดไม่ซ้ำ
 * แล้วหักเงินรวมกับใส่ของทุกบรรทัดในรายการเดียว (เงินไม่พอหรือกระเป๋าเต็ม = ไม่มีอะไรเปลี่ยน)
 */
export interface BuyCartMessage {
  requestId: string;
  npcId: string;
  lines: BuyCartLine[];
}

// ---------- (หัวหน้าเพิ่ม 14 ธ.ค.) อุปกรณ์ขั้น B: สวมและถอด ----------
// ช่อง เลเวล ราคาเป็นค่าทดลอง ยังไม่อนุมัติ · ยังไม่มีผลกับการต่อสู้ ไม่มีภาพบนตัว (เห็นแค่ไอคอนในหน้าต่างตัวละคร V88)
// ของที่สวมออกจากกระเป๋า (คืนช่อง) รหัสกองเดิมตามไปด้วย · ขาย ล็อก ซื้อคืนไม่ได้ · ทุกอาชีพสวมได้ทุกชิ้น
// กันซ้ำ: requestId ที่สำเร็จแล้วตอบผลเดิม ไม่สวม/ถอดซ้ำ แม้หลังปิดเปิดเซิร์ฟเวอร์ (equip และ unequip ใช้ชุด requestId เดียวกัน)

/** ช่องสวม ตรงกับรหัสช่องในหน้าต่างตัวละคร V88 · (G7.205) ประดับ 2 ช่อง ใส่ของชนิดเดียวกันได้ ใช้ fitsSlot (data/equipment.ts) ตรวจว่าของลงช่องไหนได้ */
export type EquipSlot = "head" | "right-hand" | "left-hand" | "body" | "legs" | "accessory-1" | "accessory-2" | "fashion-head" | "fashion-body" | "fashion-cape" | "fashion-accessory";

export const EQUIP_SLOTS: readonly EquipSlot[] = ["head", "right-hand", "left-hand", "body", "legs", "accessory-1", "accessory-2", "fashion-head", "fashion-body", "fashion-cape", "fashion-accessory"];

/** ช่องนี้เป็นช่องสวมไหม (ใช้ตรวจข้อความที่ส่งมา) */
export function isEquipSlot(value: unknown): value is EquipSlot {
  return typeof value === "string" && (EQUIP_SLOTS as readonly string[]).includes(value);
}

/**
 * สวมกอง stackId จากกระเป๋าของตัวเอง · ช่องมาจากชนิดของ (ข้อมูลฝั่งเซิร์ฟเวอร์) ไม่ใช่จากเครื่องผู้เล่น
 * ช่องมีของอยู่แล้ว = สลับ ของเดิมกลับเข้ากระเป๋า (กระเป๋าไม่มีที่ = bag-full ไม่มีอะไรเปลี่ยน)
 */
export interface EquipMessage {
  requestId: string;
  stackId: string;
  /**
   * (G7.205) เครื่องประดับเท่านั้น: ช่องที่ผู้เล่นเลือก (ของอย่างอื่นไม่อ่านค่านี้) · ไม่ส่ง = ช่องว่างก่อน เต็มแล้วแทนชิ้นที่ด้อยกว่า
   * stackId ที่สวมอยู่ช่องประดับอีกช่อง = ย้ายหรือสลับสองช่อง
   */
  slot?: EquipSlot;
}

/** ถอดของในช่อง slot กลับเข้ากระเป๋า (รหัสกองเดิม) */
export interface UnequipMessage {
  requestId: string;
  slot: EquipSlot;
}

// ---------- (will เพิ่ม 14 ธ.ค.) คลัง N10: ฝากและถอนของ ----------
// คลังเป็นของตัวละคร (ไม่ผูกเลเวล อาชีพ แมพ) · ไม่มีค่าฝาก · จำนวนช่อง STORAGE_SLOTS (data/storage.ts) เป็นค่าทดลอง รอเจ้าของ
// ต้องยืนในระยะ TALK_RANGE ของเจ้าหน้าที่คลัง (storage-clerk) · คุยกับเจ้าหน้าที่ได้ InteractionEvent.storage (ของในคลังตอนนั้น)
// ย้ายของในรายการเดียว: ไม่มีจังหวะที่ของอยู่ทั้งสองที่หรือหายจากทั้งคู่ · ไม่สำเร็จไม่มีอะไรเปลี่ยน
// กันซ้ำ: requestId ที่สำเร็จแล้วตอบผลเดิม ไม่ย้ายซ้ำ แม้หลังปิดเปิดเซิร์ฟเวอร์ (ฝากและถอนใช้ชุด requestId เดียวกัน)
// ปฏิเสธก่อนตัดสิน (S2C.rejected): bad-request · transferring · storage-unavailable · save-error · ในทุ่ง = not-here

/**
 * ฝากของจากกอง stackId ในกระเป๋าของตัวเอง qty ชิ้น · ของที่ซ้อนได้ (maxStack > 1) รวมเข้ากองชนิดเดียวกันในคลังก่อน
 * เกินกองละแล้วเปิดช่องใหม่ · ของที่ซ้อนไม่ได้ใช้ช่องละชิ้น · ช่องไม่พอ = storage-full ไม่มีอะไรเปลี่ยน
 * ของที่สวมอยู่ เงิน (กระเป๋าเงิน) และกองที่ล็อกฝากไม่ได้
 */
export interface StorageDepositMessage {
  scope?: import("./data/storage.ts").StorageScope;
  expectedRevision?: number;
  requestId: string;
  npcId: string;
  stackId: string;
  /** จำนวนเต็ม 1 ถึงจำนวนในกอง */
  qty: number;
}

/** ถอนของจากช่องคลัง slot qty ชิ้นเข้ากระเป๋า (รวมกองเดิมตามกติกาเก็บของ) · กระเป๋าไม่มีที่ = bag-full ไม่มีอะไรเปลี่ยน */
export interface StorageWithdrawMessage {
  scope?: import("./data/storage.ts").StorageScope;
  expectedRevision?: number;
  requestId: string;
  npcId: string;
  /** เลขช่องคลัง (StoredStack.slot) */
  slot: number;
  /** จำนวนเต็ม 1 ถึงจำนวนในช่อง */
  qty: number;
}

export interface StorageAccountAccessMessage {
  requestId: string;
  npcId: string;
  action: import("./data/storage.ts").AccountStorageAction;
}

/** ใช้ของ 1 ชิ้นจากกระเป๋า (ชนิดที่อยู่ใน CONSUMABLES) · เซิร์ฟเวอร์เลือกกองเอง */
export interface UseItemMessage {
  requestId: string;
  itemTypeId: string;
}

// ---------- เซิร์ฟเวอร์ → เครื่องผู้เล่น (นอกจากสถานะที่ซิงก์เอง) ----------

/** (G15.86 G15.87) Real people (accounts), all maps together: in the game now, and in the last 24 hours. */
export interface OnlineEvent {
  now: number;
  day: number;
}

export const S2C = {
  /** (G15.86) OnlineEvent */
  online: "online",
  changeJobResult: "changeJobResult",
  oakNotice: "oakNotice",
  action: "action",
  mageBolt: "mageBolt",
  hit: "hit",
  reward: "reward",
  pickupResult: "pickupResult",
  /**
   * (G11.2 G11.12 แชมป์ ทีม E 16 ธ.ค.) ปาร์ตี้ · ส่งถึงสมาชิกไม่ว่าอยู่ห้องไหน · รูปข้อมูลใน party.ts
   * party = ปาร์ตี้ของเราทั้งก้อน (PartySnapshot) · partyInvites = คำเชิญที่รอเราตอบ · partyResult = ผลคำขอ · partyEvent = เหตุการณ์สำหรับข้อความแจ้ง
   */
  party: "party",
  partyInvites: "partyInvites",
  partyResult: "partyResult",
  partyEvent: "partyEvent",
  /** (G11.116) ปาร์ตี้ที่เปิดรับตอนนี้ (PartyListEvent) · ส่งเฉพาะคนที่ขอด้วย C2S.partyBrowse */
  partyList: "partyList",
  /**
   * (G11.16 G11.17 G11.19 แชมป์ ทีม E 16 ธ.ค.) เพื่อนและโปรไฟล์ · รูปข้อมูลใน social.ts
   * friends = รายชื่อเพื่อนและคำขอทั้งก้อน (FriendsSnapshot) · friendResult = ผลคำขอ · friendEvent = แจ้งสั้น · profileResult = โปรไฟล์ (ProfileResult)
   */
  friends: "friends",
  friendResult: "friendResult",
  friendEvent: "friendEvent",
  profileResult: "profileResult",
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
  /** (หัวหน้าเพิ่ม 13 ธ.ค. ร้านยา) คำตอบของ C2S.buy · ดู BuyResult */
  buyResult: "buyResult",
  /** (หัวหน้าเพิ่ม 13 ธ.ค. ร้านยา) คำตอบของ C2S.useItem · ดู UseItemResult */
  useItemResult: "useItemResult",
  /** (หัวหน้าเพิ่ม 14 ธ.ค. ร้านยารอบ 2) คำตอบของ C2S.buyCart · ดู BuyCartResult */
  buyCartResult: "buyCartResult",
  forgeResult: "forgeResult",
  /** (G8.18) ผลวาร์ป · สำเร็จแล้วตามด้วย S2C.transfer */
  warpResult: "warpResult",
  /** (G9.107) แมพที่ตัวละครเคยไป (ตอนเข้าห้องและต่อใหม่) */
  mapsSeen: "mapsSeen",
  /** (G3.7 แชมป์ 25 ธ.ค.) คำตอบของ C2S.revive และแจ้งเมื่อเซิร์ฟเวอร์ส่งกลับเมืองเอง · ดู ReviveResult */
  reviveResult: "reviveResult",
  rescueNotice: "rescueNotice",
  rescueResult: "rescueResult",
  brewPotionResult: "brewPotionResult",
  /** (หัวหน้าเพิ่ม 14 ธ.ค. อุปกรณ์ขั้น B) คำตอบของ C2S.equip และ C2S.unequip · ดู EquipResult */
  equipResult: "equipResult",
  /**
   * (ลูกทีม ข เพิ่ม 14 ธ.ค.) ข้อมูลเติบโตของเราเอง (ส่งถึงเจ้าของตัวละครคนเดียว) · ดู GrowthSnapshot
   * ส่งตอนเข้าห้อง ต่อใหม่ หลังลงแต้มสำเร็จ และเมื่อค่าเปลี่ยน (มานา Job EXP · ทีม ก ขั้น 2)
   */
  growth: "growth",
  /** (ลูกทีม ข เพิ่ม 14 ธ.ค.) คำตอบของ C2S.allocateStats · ดู AllocateStatsResult */
  allocateStatsResult: "allocateStatsResult",
  /** (ลูกทีม ข เพิ่ม 14 ธ.ค.) คำตอบของ C2S.learnSkills · ดู LearnSkillsResult */
  learnSkillsResult: "learnSkillsResult",
  /** (G4.8 แชมป์ ทีม H 25 ธ.ค.) คำตอบของ C2S.resetSkills · ดู ResetSkillsResult */
  resetSkillsResult: "resetSkillsResult",
  /** (will เพิ่ม 14 ธ.ค. คลัง N10) คำตอบของ C2S.storageDeposit และ C2S.storageWithdraw · ดู StorageResult */
  storageResult: "storageResult",
  /** (แชมป์ เพิ่ม 16 ธ.ค. G1.2) ตัวละครนี้ยังไม่ได้ตั้งชื่อ: เปิดหน้าตั้งชื่อ · ส่งถึงเจ้าตัวหลังเข้าห้องทุกครั้งจนกว่าจะตั้งสำเร็จ · ดู NameRequiredEvent */
  nameRequired: "nameRequired",
  nameChecked: "nameChecked",
  /** (แชมป์ เพิ่ม 16 ธ.ค. G1.2) คำตอบของ C2S.chooseName · ดู NameResult */
  nameResult: "nameResult",
  /** (G1.41) คำตอบของ C2S.remakeCharacter · ดู RemakeResult */
  remakeResult: "remakeResult",
  /** (G1.41) กระเป๋าเต็ม การ์ดที่แจกยังรออยู่ (ส่งตอนเข้าแมพ ไม่มีข้อมูล) */
  remakeCardWaiting: "remakeCardWaiting",
  /** (G10.2 แชมป์ 16 ธ.ค.) สถานะบทสอนของผู้เล่นคนนี้ ส่งตอนเข้าห้อง ต่อใหม่ และทุกครั้งที่ขั้นหรือตัวนับเปลี่ยน · ดู TutorialEvent */
  tutorial: "tutorial",
  /** (G10.2 แชมป์ 16 ธ.ค.) คำตอบของ C2S.tutorialConfirm · ดู TutorialResult */
  tutorialResult: "tutorialResult",
  /** (แชมป์ เพิ่ม 16 ธ.ค. G11.4) ข้อความแชตที่ส่งถึงเรา (รวมข้อความของเราเอง) · ดู ChatEvent */
  chat: "chat",
  /** (แชมป์ เพิ่ม 16 ธ.ค. G11.4) คำตอบของ C2S.chatSend · ดู ChatResult */
  chatResult: "chatResult",
  /** (แชมป์ เพิ่ม 16 ธ.ค. G11.5) รายชื่อที่เราบล็อก · ดู ChatBlocksEvent */
  chatBlocks: "chatBlocks",
  /** (แชมป์ เพิ่ม 16 ธ.ค. G11.5) คำตอบของ C2S.chatReport · ดู ChatReportResult */
  chatReportResult: "chatReportResult",
  /** (G17.32 แชมป์ ทีม G 22 ธ.ค.) คำตอบของ C2S.feedbackSend · ดู FeedbackResult */
  feedbackResult: "feedbackResult",
  /** (G2.26 แชมป์ 29 ธ.ค.) แถบลัดที่จำไว้ ตอนเข้าห้องและต่อใหม่ · ดู HotbarEvent ใน hotbar.ts */
  hotbar: "hotbar",
  /** (G7.159 แชมป์ 31 ธ.ค.) ตำแหน่งช่องในกระเป๋าหลังจัด · ดู BagCellsEvent ใน bag-layout.ts */
  bagCells: "bagCells",
  /** (G7.161 แชมป์ 31 ธ.ค.) คำตอบของ C2S.discardItem · ดู DiscardResult ใน bag-layout.ts */
  discardResult: "discardResult",
  /** (G18.69 แชมป์ E 23 ธ.ค.) คำตอบของ C2S.monsterSites · จุดเกิดมอนทั้งแมพ · ดู MonsterSitesEvent */
  monsterSitesResult: "monsterSitesResult",
  /** (G3.12 แชมป์ E 26 ธ.ค.) ผลรอบตีหุ่นวัดดาเมจในเมือง ส่งให้คนตีคนเดียว · ดู DummyRound (data/town-dummy.ts) */
  dummyMeter: "dummyMeter",
  /** (G17.42 แชมป์ 27 ธ.ค.) รุ่นของเกม รายการอัปเดต และประกาศก่อนปิดอัปเดต · ส่งเฉพาะหน้าที่บอก pageBuild ตอนเข้าห้อง · ดู UpdateNoticeEvent (update-news.ts) */
  updateNotice: "updateNotice",
} as const;

/** พื้นที่ของท่า ใช้วาดวงเตือนและตรวจการโดนฝั่งเซิร์ฟเวอร์ angle เป็นเรเดียน */
export type AreaShape =
  | { shape: "circle"; x: number; y: number; radius: number; innerRadius?: number; second?: {x:number;y:number}; queen?: {index:number; angle:number; length:number; marks:{x:number;y:number}[]} }
  | { shape: "cone"; x: number; y: number; radius: number; angle: number; spread: number; innerRadius?: number }
  | { shape: "rect"; x: number; y: number; angle: number; length: number; width: number; secondAngle?: number }
  /** (G5.15 แชมป์) วงรีรอบ (x, y): แนวนอน radius แนวตั้ง radius × yScale (ผ่าหนัก คำรามท้ารบ) */
  | { shape: "ellipse"; x: number; y: number; radius: number; yScale: number };

/**
 * ประกาศท่า 1 ครั้ง ทั้งของผู้เล่นและมอน ส่งก่อนผล
 * ฝั่งภาพเริ่มท่าและวาดวงเตือนจากข้อความนี้ ส่วนผลรอ HitEvent
 */
/** (G9.107) แมพที่ตัวละครเคยเข้าไปเอง: เป็นสีในแผนที่โลก วาร์ปและเดินอัตโนมัติไปได้ · opened = เพิ่งมาถึงเป็นครั้งแรก */
export interface MapsSeenEvent {
  maps: string[];
  opened?: string;
}

export interface MageBoltEvent {
  /** Existing launch channel. Unmarked events remain Mage bolts. */
  projectile?: "arrow";
  /** Assassin: released in world coordinates, independent of the caster's next pose. */
  knifeFlight?: { kind:"gust"|"mist"|"maze"; x:number; y:number; flightMs:number; index:number };
  /** Server hit index, unique per arrow in a single volley. */
  arrowIndex?: number;
  fireArrow?: boolean;
  /** Fire Ball I launches from the same socket as the Mage basic bolt. */
  fireBall?: boolean;
  seedArrow?: boolean;
  thornArrow?: boolean;
  /** Frozen destination or ray at release. The existing x/y are still the bow grip. */
  tempest?: { x: number; y: number; flightMs: number };
  rain?: { x: number; y: number; flightMs: number };
  pierce?: { x: number; y: number; dx: number; dy: number; length: number };
  /** (G2.17 + G3.14) ยิงลม (คลิกพื้นว่าง): ลูกบินตรงไปจุดนี้ ไม่มีเป้า · targetId = "" · บินผ่านมอน = มี hit ของตัวแรกตามมา ลูกจบที่ตัวนั้น */
  air?: { x: number; y: number };
  actionId: string;
  actorId: string;
  targetId: string;
  x: number;
  y: number;
  launchedAt: number;
}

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
  /** A second locked warning belonging to the same action, with its own contact time. */
  followup?: {area:AreaShape;resolvesAt:number};
  targetId?: string;
  /** คำขอของผู้เล่นที่ทำให้เกิดท่านี้ ใช้จับคู่กับท่าที่เครื่องผู้เล่นเล่นไปก่อน */
  requestId?: string;
  /** (ลูกทีม ก เพิ่ม) ลำดับจังหวะคอมโบของตีปกติ เริ่มที่ 0 ใช้กับ getMove(moveId, comboIndex) ใน data/moves.ts */
  comboIndex?: number;
  /** (G4.28) ความเร็วท่าตีปกติจากตีไว เช่น 1.12 = เวลาทุกช่วงของท่าหาร 1.12 · ไม่มี = 1 */
  rate?: number;
  /** (G5.81 แชมป์ ทีม H) พักหายใจลึก (moveId "novice.breath"): HP ที่ฟื้นจริง · หน้าจอเล่นแสงฟื้นเลือดเดิม */
  healed?: number;
  /** ระดับเวทที่เซิร์ฟเวอร์ใช้ตัดสิน เพื่อให้ภาพขั้นสกิลตรงกับผลจริง */
  mageRank?: number;
  /** Learned elemental affinity applied to this cast, absent for unboosted spells. */
  mageAffinity?: number;
  mageCooldownMs?: number;
  /**
   * (หัวหน้าเพิ่ม 12 ธ.ค.) ทิศที่ท่าหันไป (เรเดียน) ที่เซิร์ฟเวอร์ใช้ตัดสินจริง ใส่ในท่าที่ไม่มีเป้าล็อกและไม่มีวงเตือน เช่น ดาบกวาด
   * เครื่องผู้เล่นอื่นใช้หันภาพท่าให้ตรงกับที่โดนจริง (ข้อความนี้มาถึงก่อนสถานะทิศหันชุดใหม่)
   */
  angle?: number;
  /**
   * (G5.13 แชมป์) ทางพุ่งของแทงเปิดทาง ตามที่เซิร์ฟเวอร์ตัดสินแล้ว (หยุดที่กำแพงแล้ว)
   * ตัวผู้เล่นเคลื่อนจาก (x, y) ถึง (toX, toY) ระหว่างเวลาเซิร์ฟเวอร์ fromAt–toAt ตามเส้นโค้ง thrustProgress ใน rules/skill-area.ts
   */
  path?: { x: number; y: number; toX: number; toY: number; fromAt: number; toAt: number };
}

/** ผลการโดน 1 ครั้งต่อจังหวะต่อเป้าหมาย ฝั่งภาพแสดงเลขดาเมจตามข้อความนี้ครั้งเดียว */
export interface HitEvent {
  knife?: { poison?: boolean; mark?: boolean; consume?: boolean; breakAt?: {x:number;y:number}; mp?: number };
  /** Status that the server actually applied to this monster. */
  /** Fixed world position of a Flame Pillar, shared by all victims and pulses. */
  pillarCenter?: {x:number;y:number};
  magePath?: {from:{x:number;y:number};to:{x:number;y:number}};
  mageStatus?: { kind:"burn"|"chill"|"freeze"|"shock"|"stagger"|"stun"; durationMs:number };
  /** G5.57 • Only the lethal hit carries the origin. Splash contacts have their own hit keys. */
  burst?: {x:number; y:number};
  burstHit?: true;
  /** One confirmed cast, actual gains after capping each resource independently. */
  dew?: {casterId:string; hp:number; mp:number};
  /** G5.70 • Confirmed primary contact. Bonus is already part of this hit. */
  huntMark?: {casterId:string; count:number; bonusPct:number; x:number; y:number};
  /** Confirmed third distinct victim of one area cast. mp is the actual capped gain. */
  hunterPulse?: {casterId:string; count:number; every:number; mp:number};
  /** Centre and actual contact, fixed in world space when the arrow lands. */
  thorns?: {x:number; y:number; tx:number; ty:number; combo:boolean; casterId:string};
  /** Centre of the initial pod and personal mark expiry. */
  seed?: {x:number; y:number; casterId:string; until:number};
  /** Fire impact origin and authoritative expiry. No damage is computed from this on the client. */
  brand?: { x:number; y:number; until:number; casterId:string };
  /** G5.55 • Percentage of a normal arrow added by Ember. Already included in damage. */
  emberPct?: number;
  /** (G3.5) ธาตุของการตีชนะทาง (strong ×1.5) หรือแพ้ทาง (weak ×0.75) มอนตัวนี้ คิดรวมใน damage แล้ว · ไม่มี = ปกติ */
  element?: { edge: "strong" | "weak"; attack: AttackElement };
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
  /**
   * (G6.10 แชมป์) มอนที่มีโล่เท่านั้น (ไม่มีช่องเหล่านี้ = มอนไม่มีโล่ หรือห้องปิด BREAK)
   * damage ของมอนมีโล่ = absorbed + HP ที่หักจริง · HP ที่หักจริง = damage - absorbed
   * เซิร์ฟเวอร์ตัดสินทั้งหมด ภาพห้ามตัดสินผลเอง
   */
  /** ส่วนที่โล่ดูด */
  absorbed?: number;
  /** โล่ที่เหลือหลังฮิตนี้ */
  shieldAfter?: number;
  /** ฮิตนี้ทำให้โล่แตก (BREAK) เล่นภาพแตกครั้งเดียวตอนได้ event นี้ */
  broke?: boolean;
  /** โบนัสระหว่างสตันที่ใช้กับฮิตนี้ (เปอร์เซ็นต์) · 0 = ไม่มี */
  bonusPct?: number;
  /** หลังฮิตนี้ มอนสตันถึงเวลานี้ (เวลาเซิร์ฟเวอร์เดียวกับ resolvesAt) · 0 = ไม่สตัน */
  stunUntil?: number;
  /** (G5.14 แชมป์) ฮิตนี้ขัดท่าที่มอนกำลังง้าง ท่านั้นถูกยกเลิก (ไม่มีผลโดนตามมา ฝั่งภาพซ่อนวงเตือนของท่านั้น) */
  interrupted?: boolean;
  /** (G5.14) มอนกระเด็นไปถึง (toX, toY) ภายในเวลาเซิร์ฟเวอร์ endsAt (ชนกำแพงแล้ว) ตำแหน่งจริงตามสถานะ */
  knockback?: { toX: number; toY: number; endsAt: number };
  /** (G5.16 V108) ผู้เล่นมีบัฟตั้งโล่ (DEF) ตอนโดน ดาเมจลดแล้ว (damage คือหลังลด) · ทุกทิศ */
  guarded?: boolean;
  /** (G5.15) เป้ารองของผ่าหนัก รับดาเมจตาม sideFactor */
  side?: boolean;
  /** (G6.186) ผู้เล่นที่โดนเดินไม่ได้ถึงเวลานี้ (เวลาเซิร์ฟเวอร์) · ไม่มี = เท้าไม่ติด · หน้าเกมรุ่นเก่าไม่อ่านก็เล่นได้ */
  feetUntil?: number;
}

/** รางวัลจากการฆ่ามอน ส่งให้เจ้าของรางวัลคนเดียว */
export interface RewardEvent {
  /** รหัสถาวรของผู้เล่น */
  playerId: string;
  monsterId: string;
  expGained: number;
  /** (G4.27) มอนเลเวลต่ำกว่าผู้เล่นมาก จึงได้ EXP เหลือกี่เปอร์เซ็นต์ · ไม่มี = เต็ม · expGained คือค่าหลังลดแล้ว */
  expPct?: number;
  /** (G4.44) มาคู่กับ expPct: ได้ไม่เต็มเพราะมอนเลเวลสูงกว่าเรามาก · ไม่มี = มอนต่ำกว่า */
  monsterAbove?: true;
  level: number;
  exp: number;
  expToNext: number;
  leveledUp: boolean;
  /**
   * (ลูกทีม ก เพิ่ม 14 ธ.ค.) Job EXP ของรางวัลเดียวกัน (บันทึกในรายการเดียวกับ EXP) · ไม่มี = ไม่ได้ Job EXP จากรางวัลนี้
   * ค่าจริงทั้งก้อน (Job EXP ตอนนี้ แต้มสกิล) อยู่ใน S2C.growth
   */
  jobExpGained?: number;
  jobLevel?: number;
  jobLeveledUp?: boolean;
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
  capacity?: import("./data/capacity.ts").CapacityView;
  stacks: ItemStack[];
  /** (หัวหน้าเพิ่ม 14 ธ.ค. อุปกรณ์ขั้น B) ของที่สวมอยู่ ช่องละไม่เกิน 1 ชิ้น (ไม่อยู่ใน stacks) · ไม่มีช่อง = เซิร์ฟเวอร์รุ่นก่อนหรือยังไม่ส่ง */
  equipped?: EquippedItem[];
  /** (G7.159 แชมป์ 31 ธ.ค.) ช่องที่แสดงของ stacks ตัวที่ตรงกัน · -1 = ไม่มีช่อง (เงิน) · ไม่มี = เซิร์ฟเวอร์ไม่จำตำแหน่ง */
  cells?: number[];
}

/** (หัวหน้าเพิ่ม 14 ธ.ค. อุปกรณ์ขั้น B) ของ 1 ชิ้นที่สวมอยู่ · stackId = รหัสกองเดิมตอนอยู่ในกระเป๋า */
export interface EquippedItem {
  quality?: import("./data/meadow-quality.ts").Quality;
  locked?: boolean;
  forgeLevel?: number;
  slot: EquipSlot;
  stackId: string;
  itemTypeId: string;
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
  /**
   * (will เพิ่ม 14 ธ.ค. คลัง N10) คุยกับเจ้าหน้าที่คลัง: ของในคลังของเราตอนนี้ (kind ยังเป็น "talk") · ส่งถึงคนที่คุยคนเดียว
   * มีช่องนี้ = เปิดหน้าต่างคลัง · อ่านคลังไม่ได้ = ไม่มีช่องนี้ (คุยได้ตามปกติ)
   */
  storage?: StorageSnapshot;
  market?: true;
  storageIntro?: true;
  /**
   * (G10.65 แชมป์ 25 ธ.ค.) คุยกับครูนาเดียครั้งนี้เซิร์ฟเวอร์บันทึกเควสเลือกเส้นทางอาชีพแล้ว (หรือบันทึกไว้ก่อนแล้ว ยังเป็น Novice)
   * = ปลดล็อกการเปลี่ยนอาชีพ เครื่องผู้เล่นเปิดหน้าเส้นทางอาชีพ · ไม่มีช่องนี้ = คุยธรรมดา
   */
  classPath?: true;
  /**
   * (G10.84 แชมป์ 31 ธ.ค.) คุยกับพริมตอนเควสของขวัญ Lv 30 เปิดอยู่: given = ได้การ์ดสองใบแล้ว · bag-full = ช่องไม่พอ ยังไม่ได้สักใบ
   * lines บอกผู้เล่น · bag-full มี shop มาด้วย ผู้เล่นเปิดร้านขายของได้ก่อน · ไม่มีช่องนี้ = คุยธรรมดา
   */
  level30Gift?: "given" | "bag-full";
}

/** (will เพิ่ม 14 ธ.ค. คลัง N10) ของ 1 ช่องในคลัง · slot = เลขช่อง 0 ถึง maxSlots - 1 */
export interface StoredStack {
  quality?: import("./data/meadow-quality.ts").Quality;
  forgeLevel?: number;
  slot: number;
  itemTypeId: string;
  qty: number;
}

/** (will เพิ่ม 14 ธ.ค. คลัง N10) คลังทั้งใบ · stacks เรียงตามเลขช่อง (เฉพาะช่องที่มีของ) · maxSlots = จำนวนช่องทั้งหมด (ค่าทดลอง) */
export interface StorageSnapshot {
  personalUnlocked?: boolean;
  maxSlots: number;
  stacks: StoredStack[];
  account?: AccountStorageSnapshot;
}

export interface AccountStorageSnapshot {
  maxSlots: number;
  stacks: StoredStack[];
  level: number;
  role: import("./data/equipment.ts").EquipmentClass;
  coins: number;
  unlocked: boolean;
  revision: number;
  /** 0: unstarted, 1: deposit, 2: withdraw, 3: completed */
  quest: 0 | 1 | 2 | 3;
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
  quality?: import("./data/meadow-quality.ts").Quality;
  forgeLevel?: number;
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

/**
 * (หัวหน้าเพิ่ม 13 ธ.ค. ร้านยา) เหตุที่ซื้อไม่สำเร็จ (ไม่มีอะไรเปลี่ยน)
 * too-far · not-shop: เหมือน SellFailReason · not-for-sale: ร้านนี้ไม่ขายชนิดนี้ · bad-qty: ไม่ใช่จำนวนเต็ม 1 ถึง BUY_MAX_QTY
 * not-enough-coins: เงินไม่พอ · bag-full: กระเป๋าไม่มีที่
 */
export type BuyFailReason = "too-far" | "not-shop" | "not-for-sale" | "bad-qty" | "not-enough-coins" | "bag-full";

/** (หัวหน้าเพิ่ม 13 ธ.ค. ร้านยา) ผลการซื้อ · inventory = กระเป๋าทั้งใบตอนตอบ (ห้ามหัก coinsSpent เอง) */
export interface BuyResult {
  requestId: string;
  ok: boolean;
  reason?: BuyFailReason;
  itemTypeId: string;
  qty: number;
  /** เงินที่จ่ายในคำขอนี้ (ไม่สำเร็จ = 0) */
  coinsSpent: number;
  inventory: InventorySnapshot;
}

/**
 * (หัวหน้าเพิ่ม 14 ธ.ค. ร้านยารอบ 2) เหตุที่ซื้อทั้งตะกร้าไม่สำเร็จ (ไม่มีอะไรเปลี่ยน) · failedItemTypeId บอกบรรทัดที่ติด (ถ้ารู้)
 * too-far · not-shop · bad-cart · empty-cart · too-many-lines · bad-qty: เหมือนตะกร้าขาย · duplicate-item: ชนิดเดียวกันสองบรรทัด
 * not-for-sale: ร้านนี้ไม่ขายชนิดนี้ · not-enough-coins: เงินไม่พอทั้งตะกร้า · bag-full: กระเป๋าไม่มีที่
 */
export type BuyCartFailReason =
  | "too-far"
  | "not-shop"
  | "bad-cart"
  | "empty-cart"
  | "too-many-lines"
  | "duplicate-item"
  | "bad-qty"
  | "not-for-sale"
  | "not-enough-coins"
  | "bag-full";

/** 1 บรรทัดที่ซื้อแล้ว · price = ราคาต่อชิ้นตอนซื้อ */
export interface BoughtLine {
  itemTypeId: string;
  qty: number;
  price: number;
}

export type BrewPotionFailReason = "not-shop" | "too-far" | "bad-qty" | "unknown-recipe" | "not-enough" | "bag-full";
export interface BrewPotionResult {
  requestId: string;
  ok: boolean;
  itemTypeId: string;
  qty: number;
  reason?: BrewPotionFailReason;
  inventory: InventorySnapshot;
}

/** (หัวหน้าเพิ่ม 14 ธ.ค. ร้านยารอบ 2) ผลการซื้อทั้งตะกร้า · ไม่สำเร็จ: bought ว่าง coinsSpent 0 · inventory = กระเป๋าทั้งใบตอนตอบ */
export interface BuyCartResult {
  requestId: string;
  ok: boolean;
  reason?: BuyCartFailReason;
  failedItemTypeId?: string;
  bought: BoughtLine[];
  coinsSpent: number;
  inventory: InventorySnapshot;
}

/**
 * (หัวหน้าเพิ่ม 13 ธ.ค. ร้านยา) เหตุที่ใช้ของไม่สำเร็จ (ไม่มีอะไรเปลี่ยน)
 * not-usable: ไม่ใช่ของที่กดใช้ได้ · dead: ล้มอยู่ · full-hp: HP เต็มแล้ว · cooldown: ยังไม่พ้นคูลดาวน์ (ดู readyAt) · none-left: ไม่มีของชนิดนี้
 * (ยา MP · ลูกทีม ข 14 ธ.ค.) full-mp: ใช้ยา MP ตอนมานาเต็ม
 * (G7.175) ใบวาปกลับเมือง ไม่เสียใบทุกเหตุ: in-town อยู่ในเมืองแล้ว · in-combat เพิ่งสู้ (leftMs) · duel · trading · rescuing กำลังช่วยชุบ
 *   used = requestId นี้หักใบไปแล้วในครั้งก่อน (ไม่หักซ้ำ และไม่พากลับเมืองฟรี)
 */
export type UseItemFailReason = "not-usable" | "dead" | "full-hp" | "cooldown" | "none-left" | "full-mp"
  | "in-town" | "in-combat" | "duel" | "trading" | "rescuing" | "used";

/** (หัวหน้าเพิ่ม 13 ธ.ค. ร้านยา) ผลการใช้ของ · HP จริงอ่านจากสถานะผู้เล่นที่ซิงก์ (hpAfter ใช้แสดงเท่านั้น) */
export interface UseItemResult {
  requestId: string;
  ok: boolean;
  reason?: UseItemFailReason;
  itemTypeId: string;
  /** HP ที่ฟื้นจริง (ไม่สำเร็จ = 0 · คำขอซ้ำ = ค่าของครั้งแรก) */
  healed: number;
  hpAfter: number;
  /** ใช้ชนิดนี้ได้อีกเมื่อ (นาฬิกาเซิร์ฟเวอร์) */
  readyAt: number;
  /** กระเป๋าทั้งใบตอนตอบ */
  inventory: InventorySnapshot;
  /**
   * (ยา MP · ลูกทีม ข 14 ธ.ค.) MP ที่ฟื้นจริง · มีเฉพาะยา MP ที่ใช้สำเร็จ (คำขอซ้ำ = ค่าของครั้งแรก) · ยา MP ไม่ฟื้น HP (healed = 0)
   * มานาจริงอ่านจาก S2C.growth (mpAfter ใช้แสดงเท่านั้น) · ยา MP: hpAfter = HP ตอนตอบ (ไม่ได้บันทึก)
   */
  mpRestored?: number;
  mpAfter?: number;
  /** (G7.175) เฉพาะ in-combat: อีกกี่ ms จึงใช้ใบวาปได้ */
  leftMs?: number;
}

// ---------- (G3.7 แชมป์ 25 ธ.ค. 2026) ล้มแล้วเลือก ----------

/** here = ใช้หยาดรุ่งอรุณ 1 ชิ้นลุกตรงที่ล้ม · town = กลับไปเกิดที่เมือง */
export type ReviveMode = "here" | "town";
export type RescueMessage = { requestId: string; action: "request"; downAt: number }
  | { requestId: string; action: "assist"; targetId: string; downAt: number }
  /** (G3.18) คนชุบหยุดดึง */
  | { requestId: string; action: "cancel" };
export interface RescueNotice {
  partyId: string;
  playerId: string;
  name: string;
  mapId: string;
  downAt: number;
  expiresAt: number;
}
export type RescueFailReason = "bad-request" | "not-down" | "not-party" | "no-helper" | "out-of-range" | "busy" | "not-here"
  /** (G3.18) มีคนอื่นดึงอยู่ · คนชุบเดิน · คนชุบตีหรือใช้สกิล · คนชุบกดยกเลิก · คนชุบล้ม หลุด หรือย้ายแมพ · คนล้มออกไปหรือเลือกกลับเมือง */
  | "being-helped" | "moving" | "acted" | "cancelled" | "helper-left" | "target-left";
export interface RescueResult {
  requestId: string;
  action: RescueMessage["action"];
  ok: boolean;
  reason?: RescueFailReason;
  targetId?: string;
  /** (G3.18) assist: start = เริ่มดึง ครบเวลาเซิร์ฟเวอร์ until · end = จบแล้ว (ok = เพื่อนลุก) · ไม่มี = เริ่มไม่ได้ */
  phase?: "start" | "end";
  until?: number;
}

/** ส่งซ้ำหรือต่อใหม่แล้วส่งซ้ำด้วย requestId เดิม = ผลเดิม (repeated) ไม่หักของซ้ำ ไม่เสีย EXP ซ้ำ */
export interface ReviveMessage {
  requestId: string;
  mode: ReviveMode;
}

/**
 * no-item: ไม่มีหยาดรุ่งอรุณ (ยังล้มอยู่ เลือกใหม่ได้) · not-down: ไม่ได้ล้มอยู่ (รวมอยู่ในเมือง) · busy: คำขอก่อนหน้ายังไม่เสร็จ
 * transferring: กำลังกลับเมืองอยู่แล้ว · bad-request: รูปคำขอผิด · save-error: บันทึกไม่สำเร็จ (ไม่หักของ ยังล้มอยู่ ลองใหม่ได้)
 */
export type ReviveFailReason = "no-item" | "not-down" | "transferring" | "busy" | "bad-request" | "save-error";

export interface ReviveResult {
  /** "" = เซิร์ฟเวอร์ส่งกลับเมืองเอง ไม่ได้ตอบคำขอ (ดู auto) หรือคำขอไม่มีรหัสที่ใช้ได้ */
  requestId: string;
  ok: boolean;
  reason?: ReviveFailReason;
  mode: ReviveMode;
  /** town สำเร็จ: EXP ที่เสีย (data/death.ts · ก่อนเลเวล 50 = 0) · อย่างอื่น = 0 · town สำเร็จแล้วตามด้วย S2C.transfer */
  expLost: number;
  /** here สำเร็จ: มอนทำอะไรไม่ได้ถึงเวลานี้ (เวลาเซิร์ฟเวอร์) · จบก่อนทันทีที่ออกท่าโจมตี */
  safeUntil?: number;
  /** town ที่เซิร์ฟเวอร์เลือกให้: ครบ 30 วินาที หรือหลุดตอนล้มแล้วกลับมา */
  auto?: boolean;
  repeated?: boolean;
  /** here: กระเป๋าทั้งใบตอนตอบ (สำเร็จ หรือ no-item) */
  inventory?: InventorySnapshot;
}

/**
 * (หัวหน้าเพิ่ม 14 ธ.ค. อุปกรณ์ขั้น B) เหตุที่สวม/ถอดไม่สำเร็จ (ไม่มีอะไรเปลี่ยน)
 * not-found: ไม่มีกองนี้ในกระเป๋าของตัวเอง (รวมรหัสผิดรูป ของคนอื่น ของที่สวมอยู่แล้ว) · not-equippable: ชนิดนี้สวมไม่ได้
 * level-too-low: เลเวลไม่ถึง · dead: ล้มอยู่ · bag-full: กระเป๋าไม่มีที่ให้ของที่ถอด/สลับออก · slot-empty: ช่องนี้ว่าง (รวมชื่อช่องผิด)
 */
/** weapon-required (G7.105): the Novice game never empties the weapon hand; equip another weapon instead. */
export type EquipFailReason = "not-found" | "not-equippable" | "level-too-low" | "dead" | "bag-full" | "slot-empty" | "weapon-required";

/** (หัวหน้าเพิ่ม 14 ธ.ค. อุปกรณ์ขั้น B) ผลการสวม/ถอด · slot = ช่องที่เปลี่ยน (สำเร็จ) · inventory มีทั้งกระเป๋าและ equipped ตอนตอบ */
export interface EquipResult {
  requestId: string;
  ok: boolean;
  reason?: EquipFailReason;
  slot?: EquipSlot;
  inventory: InventorySnapshot;
}

/**
 * (will เพิ่ม 14 ธ.ค. คลัง N10) เหตุที่ฝาก/ถอนไม่สำเร็จ (ไม่มีอะไรเปลี่ยน)
 * too-far: ไกลเจ้าหน้าที่คลังเกิน TALK_RANGE · not-storage: ไม่ใช่เจ้าหน้าที่คลัง/ไม่มี NPC นี้
 * not-found: ไม่มีกองนี้ในกระเป๋า (รวมรหัสผิดรูป ของที่สวม เงิน ของคนอื่น) หรือช่องคลังนี้ว่าง (รวมเลขช่องผิดรูป) · locked: กองนี้ล็อกอยู่ (ปลดล็อกก่อนฝาก)
 * bad-qty: จำนวนไม่ใช่จำนวนเต็มตั้งแต่ 1 · not-enough: จำนวนเกินที่มีในกอง/ช่อง
 * storage-full: คลังไม่มีช่องพอ · bag-full: กระเป๋าไม่มีที่ให้ของที่ถอน
 * bound: (G1.41) ของผูกตัวละคร ฝากไม่ได้
 */
export type StorageFailReason = "personal-locked" | "too-far" | "not-storage" | "not-found" | "locked" | "bad-qty" | "not-enough" | "storage-full" | "bag-full" | "bound" | "account-required" | "account-locked" | "account-level" | "account-item" | "item-level" | "item-class" | "account-quest" | "account-coins" | "account-stale";

/**
 * (will เพิ่ม 14 ธ.ค. คลัง N10) ผลการฝาก/ถอน · kind = ชนิดของคำขอเดิม (requestId ซ้ำข้ามชนิด = ผลของคำขอแรก)
 * itemTypeId / qty = ของที่ย้ายจริง (ไม่สำเร็จ: qty 0 · itemTypeId ว่างถ้าไม่รู้) · inventory และ storage = ทั้งสองที่ตอนตอบ ให้แทนที่ของเดิมทั้งใบ
 * สำเร็จแล้วส่ง S2C.inventory ตามหลังคำตอบด้วย
 */
export interface StorageResult {
  requestId: string;
  ok: boolean;
  reason?: StorageFailReason;
  kind: "deposit" | "withdraw" | "access";
  itemTypeId: string;
  qty: number;
  inventory: InventorySnapshot;
  storage: StorageSnapshot;
}

// ---------- (แชมป์ เพิ่ม 16 ธ.ค. G1.2) ตั้งชื่อตัวละครตอนเข้าเกมครั้งแรก ----------
// กติกาชื่ออยู่ที่ rules/player-name.ts (ใช้ร่วมกันทั้งเซิร์ฟเวอร์และหน้าตั้งชื่อ) · เซิร์ฟเวอร์ตัดสินและบันทึกกับตัวละคร
// ชื่อที่ตั้งแล้วห้ามซ้ำกับคนอื่น (ไม่สนตัวพิมพ์และช่องว่าง) · ชื่ออัตโนมัติเดิม (นักล่า-xxxx, Hunter) ซ้ำกันได้
// ปฏิเสธก่อนตัดสิน (S2C.rejected พร้อม requestId): bad-request = รูปข้อความผิด · save-error = บันทึกไม่ได้ ส่งรหัสเดิมซ้ำได้

/** ตัวละครยังไม่ได้ตั้งชื่อ · current = ชื่อบนหัวตอนนี้ (ใช้เป็นค่าเริ่มของช่อง) · maxLength = เพดาน (นับตาม playerNameLength) */
export interface NameRequiredEvent {
  current: string;
  maxLength: number;
}

/** ตั้งชื่อ · requestId ใหม่ต่อการกดหนึ่งครั้ง ต่อใหม่แล้วส่งรหัสเดิมซ้ำ · name = ข้อความในช่อง (เซิร์ฟเวอร์จัดรูปเอง) */
export interface ChooseNameMessage {
  appearance?: string;
  requestId: string;
  name: string;
}

/**
 * empty / too-long / bad-chars: ตามกติกาใน rules/player-name.ts · taken: ตัวละครอื่นตั้งชื่อนี้แล้ว
 * not-allowed: (G1.38) คำหยาบ หรือแอบอ้างผู้พัฒนา/ทีมงาน · already-named: ตัวละครนี้ตั้งชื่ออื่นไปแล้ว (G1.2 ยังไม่มีการเปลี่ยนชื่อ)
 */
export type NameFailReason = "empty" | "too-long" | "bad-chars" | "taken" | "not-allowed" | "already-named";

/**
 * ผลตั้งชื่อ · name = สำเร็จ: ชื่อที่บันทึกจริง (แสดงอันนี้ ไม่ใช่ข้อความในช่อง) · ไม่สำเร็จ: ชื่อปัจจุบัน
 * requestId ที่สำเร็จแล้วส่งซ้ำ = ผลเดิม ไม่บันทึกซ้ำ · ตั้งชื่อเดิมซ้ำ (รหัสใหม่) = สำเร็จ
 */
export interface NameResult {
  appearance?: string;
  requestId: string;
  ok: boolean;
  reason?: NameFailReason;
  name: string;
}

// ---------- (G1.41 เจ้าของสั่ง 30 ธ.ค. 2026) การ์ดเปลี่ยนชื่อและสีผม (data/remake-card.ts) ----------

/**
 * ใช้การ์ด 1 ใบ · name = ชื่อที่ต้องการ (ชื่อเดิม = ไม่เปลี่ยนชื่อ) · dye = สีผม 0–9 (ไม่ส่ง = สีเดิม)
 * style = ทรงผมใหม่ ใส่ได้เฉพาะเมื่อ REMAKE_CARD_HAIRSTYLE เปิด (เพศเดิม) · ปิดอยู่แล้วใส่มา = bad-request
 * เพศและสีผิวเปลี่ยนไม่ได้: ทรงของอีกเพศ = bad-style · ใส่ skin, sex หรือ appearance มา = bad-request
 * ตัวละครเก่าที่ไม่มีหน้าในเซฟ: เพศตาม legacyLook(อาชีพ) · ไม่ส่งทั้ง dye และ style = ยังไม่มีหน้าในเซฟเหมือนเดิม
 */
export interface RemakeCharacterMessage {
  requestId: string;
  name: string;
  dye?: number;
  style?: string;
}

/**
 * เหตุของชื่อเหมือนตั้งชื่อครั้งแรก · no-card = ไม่มีการ์ดที่ไม่ล็อก · no-change = ชื่อและสีเหมือนเดิม
 * bad-style = ทรงผมของอีกเพศ · dead = ล้มอยู่ · fighting = เพิ่งสู้ · duel = ประลองอยู่ · trading = แลกของอยู่ · transferring = กำลังย้ายแมพ · save-error = บันทึกไม่ได้
 * ทุกเหตุ: ไม่หักการ์ด ไม่มีอะไรเปลี่ยน
 */
export type RemakeFailReason = Exclude<NameFailReason, "already-named"> | "no-card" | "no-change" | "bad-style" | "dead" | "fighting" | "duel" | "trading" | "transferring" | "save-error";

/** name / appearance = ค่าที่บันทึกอยู่จริงหลังคำขอนี้ · requestId ที่สำเร็จแล้วส่งซ้ำ = ผลเดิม repeated ไม่หักซ้ำ */
export interface RemakeResult {
  requestId: string;
  ok: boolean;
  reason?: RemakeFailReason;
  name: string;
  appearance?: string;
  repeated?: boolean;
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
  /** ค่าจริงบนจอ = ค่าเริ่มต้น + ที่ลง + พาสซีฟ (ไม่รวมอุปกรณ์) */
  stats: StatBlock;
  /** แต้มที่ผู้เล่นลงไปแล้วในแต่ละค่า (ใช้แสดงว่าลงไปเท่าไร และตอนรีเซ็ตภายหลัง) */
  statsAdded: StatBlock;
  /** แต้มสเตตัสที่ยังลงได้ */
  statPoints: number;
  /** ระดับจริงของทุกสกิลใน SKILLS (data/growth.ts) รวมระดับเริ่มต้น */
  skillRanks: Record<string, number>;
  /** แต้มสกิลที่ยังลงได้ */
  skillPoints: number;
  /** เปิดปุ่มคืนแต้ม Mage ในเซิร์ฟเวอร์ทดสอบ */
  mageSkillReset?: boolean;
  /**
   * (G5.81 แชมป์ ทีม H 25 ธ.ค.) ผังสกิลที่ตัวละครใช้ได้ตอนนี้ · skillRanks และ skillPoints เป็นของผังนี้
   * "novice" = NOVICE_SKILL_BOOK (data/novice-skills.ts) · ไม่มี = ผังเดิม (Warrior SKILLS หรือผัง Archer/Mage ตามอาชีพ)
   */
  skillTree?: "assassin" | "novice" | "warrior" | "archer" | "mage";
  /** (G4.8) รีเซ็ตแต้มสกิลตอนนี้ต้องใช้ตั๋วคืนวิชา (เลเวลเกิน SKILL_RESET.freeUntilLevel) · ไม่มี = ฟรี */
  skillResetNeedsTicket?: boolean;
  /**
   * (G4.20 ทีม H) ค่าพลังต่อสู้ที่เซิร์ฟเวอร์คิด (rules/derived-stats.ts) · หน้าต่างสเตตัสและหน้าตัวละครอ่านอย่างเดียว
   * ไม่มี = เซิร์ฟเวอร์รุ่นเก่า (แสดง "—")
   */
  combat?: CombatStatsView;
  /**
   * (G5.78 ทีม H) DEX จากเนตรเวหาที่รวมใน stats แล้ว (Archer ทาง Novice: ระดับสกิลเมื่อถือธนู ไม่ถือ = 0)
   * หน้าตัวละครใช้ค่านี้ค่าเดียวหักออกตอนคิดเพดานลงแต้ม · ไม่มี = Archer ทางเดิม ใช้ระดับสกิลแทนเหมือนเดิม
   */
  sightDex?: number;
  /**
   * (G4.35 แชมป์ ทีม H 27 ธ.ค.) แต้มสเตตัสที่เพิ่งคืนให้ทั้งหมดเพราะราคาแต้มเปลี่ยน · มีในข้อความแรกหลังคืนครั้งเดียว
   * ไคลเอนต์ใช้บอกผู้เล่นครั้งเดียว (แต้มจริงคือ statPoints)
   */
  statsRefunded?: number;
  /** (G5.111 แชมป์ ทีม H 28 ธ.ค.) แต้มสกิลที่เพิ่งคืนให้ทั้งหมดเพราะผังสกิลเปลี่ยน · มีในข้อความแรกครั้งเดียวแบบเดียวกัน */
  skillsRefunded?: number;
}

/**
 * (G4.20 ทีม H) ค่าพลังต่อสู้ของตัวเรา · live = false: สวิตช์ UPCLASS_COMBAT_STATS ปิด ตัวเลขเป็นค่าที่เกมใช้จริงวันนี้
 * (ATK ตามเลเวล · DEF ยังไม่ลดดาเมจ · แต้มสเตตัสยังไม่มีผล) · live = true: สูตร G4.20 เต็ม มีผลกับดาเมจและ HP จริง
 */
export interface CombatStatsView {
  openingClass?: import("./rules/class-opening.ts").OpeningClass;
  progression?: "level" | "full";

  /** G4.25: opt-in Novice formula; omitted on legacy servers. */
  profile?: "novice";
  maxMp?: number;

  /** พลังโจมตี · ดาเมจ = ดาเมจท่า × atk ÷ ATK ตัวอ้างอิง (50) */
  atk: number;
  /** พลังป้องกัน · ดาเมจที่รับ = ดาเมจมอน × (100 + 10) ÷ (100 + def) */
  def: number;
  /** พลังโจมตีเวท (ยังไม่มีท่าที่ใช้) */
  matk: number;
  /** พลังป้องกันเวท (ยังไม่มีมอนที่ตีเวท) */
  mdef: number;
  /** HP สูงสุดตามสูตรเดียวกับห้อง */
  maxHp: number;
  /** โอกาสคริติคอลเป็นเปอร์เซ็นต์ */
  critPct: number;
  /** (G4.28) สาย Novice เท่านั้น · ร้อยละทั้งหมด: ตีไว 100 = ปกติ · หลบ · ดาเมจคริติคอล 150 = 1.5 เท่า · เจาะเกราะและเจาะเวท · ร่ายเวทไว 100 = ปกติ */
  attackSpeedPct?: number;
  dodgePct?: number;
  critDamagePct?: number;
  penetrationPct?: number;
  /** (G4.53) เจาะเกราะเวท: ใช้แทน penetrationPct เมื่อตีด้วย matk (Mage และ Cleric) */
  magicPenetrationPct?: number;
  castSpeedPct?: number;
  /** (G4.36) สาย Novice เท่านั้น: เลือดที่ฟื้นต่อวินาทีระหว่างสู้ (ตอนพัก × NOVICE.hpRegenRest) */
  hpRegen?: number;
  live: boolean;
}

export interface NoviceLabMessage {
  requestId: string;
  action: "level" | "to10";
}

export interface ChangeJobMessage {
  requestId: string;
  jobId: import("./data/novice.ts").FirstClass;
}
export interface ChangeJobResult {
  requestId: string;
  ok: boolean;
  /** bag-full (G7.107): no bag room for the starter sword or shield the new class cannot hold; nothing changed. */
  /** (G10.65) "trainer" = ยังไม่ได้คุยกับครูนาเดีย (เควสเลือกเส้นทางอาชีพ) */
  reason?: "not-ready" | "not-next" | "unknown-job" | "busy" | "transferring" | "dead" | "save-error" | "bag-full" | "trainer";
  /**
   * (G7.120) bag-full: ช่องกระเป๋าที่ต้องว่าง (ของที่สวมอยู่ในช่องของชุดอาชีพ ถอดเข้ากระเป๋า 1 ช่องต่อชิ้น + หมวกอาชีพ 1 ช่อง) · bagFree = ที่ว่างตอนนี้
   * สำเร็จแล้ว: ชุดอาชีพสวมอยู่และกระเป๋าใหม่ส่งมาก่อนคำตอบนี้ (S2C.inventory) · growth คือผังใหม่ ทุกท่าระดับ 0 แต้ม 5 (G5.92)
   */
  bagNeed?: number;
  bagFree?: number;
  repeated?: boolean;
  /** (G4.42) สำเร็จครั้งแรก: แต้มสเตตัสที่เคยลงและได้คืนทั้งหมด (0 = ยังไม่เคยลง) · growth.statPoints คือแต้มว่างทั้งหมดหลังคืน */
  statsRefunded?: number;
  growth: GrowthSnapshot;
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
  resetMage?: true;
}

export type LearnSkillsFailReason =
  | "bad-request"
  | "unknown-skill"
  | "skill-not-ready"
  | "rank-down"
  | "nothing-to-learn"
  | "over-cap"
  | "needs-prerequisite"
  | "not-enough-points"
  /** (G5.81) Novice ลงแต้มสกิลอาชีพ (Warrior Archer Mage) · ใช้ได้หลังเปลี่ยนอาชีพ */
  | "class-locked";

/**
 * (G4.8 แชมป์ ทีม H 25 ธ.ค.) คืนแต้มสกิลทั้งหมดของผังปัจจุบัน · กติกา requestId เหมือน LearnSkillsMessage
 * ส่งซ้ำ/ต่อใหม่แล้วส่งซ้ำด้วย requestId เดิม = ผลเดิม (repeated) ไม่หักตั๋วซ้ำ
 */
export interface ResetSkillsMessage {
  requestId: string;
  /** G7.155: ใช้การ์ดคืนแต้มสเตตัสจากกองนี้ แทนการคืนแต้มสกิล */
  statStackId?: string;
  /** (G4.66 เจ้าของสั่ง 2 ม.ค. 2027) คืนแต้มสเตตัสแทนแต้มสกิล จากหน้าตัวละคร · เลเวลไม่เกิน SKILL_RESET.freeUntilLevel ฟรี ไม่ใช้การ์ด ทำที่ไหนก็ได้ */
  stats?: true;
}

/**
 * no-ticket = เลเวลเกิน 30 และไม่มีตั๋วคืนวิชาในกระเป๋า · nothing-to-reset = ไม่มีแต้มที่ลงไว้ให้คืน
 * dead = ล้มอยู่ · busy = กำลังออกท่า · transferring = ถือตั๋วย้ายแมพ · save-error = บันทึกไม่สำเร็จ (ไม่หักตั๋ว ไม่คืนแต้ม)
 * not-at-trainer = (G4.41) ไม่ได้ยืนใกล้ครูนาเดีย
 */
export type ResetSkillsFailReason = "bad-request" | "not-at-trainer" | "no-ticket" | "nothing-to-reset" | "dead" | "busy" | "transferring" | "save-error";

export interface ResetSkillsResult {
  requestId: string;
  statReset?: true;
  ok: boolean;
  reason?: ResetSkillsFailReason;
  /** สำเร็จ: แต้มที่ได้คืน */
  refunded: number;
  /** สำเร็จ: หักตั๋วคืนวิชา 1 ใบ */
  ticketUsed: boolean;
  repeated?: boolean;
  growth: GrowthSnapshot;
}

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

// ---------- (G10.2 แชมป์ 16 ธ.ค.) บทสอนต่อกัน 9 ขั้น (ลำดับ G10-c1 / V109b · รูปข้อความตามที่ลูกทีม ค เสนอ G10.12) ----------
// ขั้นและจุดหมายอยู่ใน data/tutorial.ts (TUTORIAL_STEPS) · เซิร์ฟเวอร์นับทุกขั้นจากรายการที่ยืนยันแล้ว (สวม ซื้อ ย้ายแมพ ล่า เก็บ ขาย)
// ข้อความจากเครื่องผู้เล่นมีแค่ C2S.tutorialConfirm (สมัคร ส่งเควส) · การเดินถึงจุดหมายไม่ทำรายการแทนผู้เล่น
// ไม่ได้รับ S2C.tutorial เลย = เซิร์ฟเวอร์นี้ไม่มีบทสอน (ไม่แสดงตัวติดตาม) · ภารกิจแรก first-steps ยังส่งใน S2C.quest ตามเดิม

/** สถานะบทสอนของผู้เล่นคนนี้ ตามที่บันทึกไว้ (ถึงผู้เล่นคนนั้นคนเดียว) */
export interface TutorialEvent {
  /** G10.72 optional quest after the original tutorial; does not gate main story or repeat its reward. */
  potionShopIntro?: "active" | "complete";
  /** ขั้นปัจจุบัน · "done" = จบแล้ว */
  step: TutorialStepId | "done";
  /** ลำดับขั้น 0 ถึง totalSteps (เท่ากับ totalSteps = จบ) · ตัวติดตามแสดง stepIndex + 1 / totalSteps */
  stepIndex: number;
  totalSteps: number;
  /** ทำไปแล้วกี่ครั้งในขั้นนี้ (ล่า 2 จาก 3) · ขั้นทำครั้งเดียว 0 */
  progress: number;
  /** เท่ากับ goal ใน TUTORIAL_STEPS · ขั้นทำครั้งเดียว 1 · จบแล้ว 0 */
  goal: number;
  /** จุดหมายของขั้นปัจจุบัน (ปุ่มนำทาง) · null = จบแล้ว */
  target: TutorialTarget | null;
  /** มีเฉพาะข้อความที่ส่งทันทีหลังส่งเควสสำเร็จ = แสดงธง A ครั้งเดียว · เข้าใหม่หรือต่อใหม่ภายหลังไม่มี */
  justFinished?: true;
  /**
   * (V109c) มีเฉพาะข้อความที่ส่งทันทีหลังผ่านขั้น: ยอดสุดท้ายของขั้นที่เพิ่งผ่าน เรียงตามลำดับ (แสดง "✓ ชื่อขั้น n/n")
   * ปกติ 1 รายการ · ล่าครบตอนมีเยลลี่แล้ว = 2 รายการ (hunt-slime แล้ว collect-loot) · ซื้อ/ขาย progress = จำนวนชิ้นของรายการนั้น (เกิน goal ได้)
   */
  passed?: TutorialPassed[];
}

/** ยอดของขั้นที่เพิ่งผ่าน (V109c) */
export interface TutorialPassed {
  step: TutorialStepId;
  progress: number;
  goal: number;
}

/** ยืนยันขั้นที่ต้องกดกับเจ้าหน้าที่กิลด์ (ต้องอยู่ในระยะ TALK_RANGE) · ปิดหน้าต่างโดยไม่ยืนยัน = ไม่ส่ง */
export interface TutorialConfirmMessage {
  requestId: string;
  step: TutorialConfirmStep;
}

/**
 * เหตุที่ยืนยันไม่สำเร็จ (ไม่มีอะไรเปลี่ยน) · wrong-step: ยังไม่ถึงขั้นนี้ · too-far: ไกลเจ้าหน้าที่เกิน TALK_RANGE
 * bag-full: กระเป๋าไม่มีที่ให้ของรางวัล · transferring: ได้ตั๋วย้ายแมพแล้ว · unavailable: เซิร์ฟเวอร์ไม่มีบทสอน · save-error: บันทึกไม่สำเร็จ ส่งใหม่ได้
 */
export type TutorialConfirmFailReason = "wrong-step" | "too-far" | "bag-full" | "transferring" | "unavailable" | "save-error";

/**
 * คำตอบ C2S.tutorialConfirm · ok = ขั้นนี้ผ่านแล้ว (ตอนนี้ หรือผ่านไปก่อนแล้วจากคำขอเดิม/อีกหน้าต่าง ไม่ให้รางวัลซ้ำ)
 * inventory มีเมื่อคำขอนี้ได้รางวัล (สมัคร: ดาบและเงิน) · ตามด้วย S2C.tutorial ขั้นใหม่ทุกครั้งที่ ok
 * ข้อความผิดรูป (requestId หรือ step ผิด) ตอบ S2C.rejected bad-request แทน · ในทุ่งตอบ S2C.rejected not-here
 */
export interface TutorialResult {
  requestId: string;
  step: TutorialConfirmStep;
  ok: boolean;
  reason?: TutorialConfirmFailReason;
  inventory?: InventorySnapshot;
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

/** (G18.69) C2S.autoArea · จุดเริ่ม AUTO และรัศมี (หน่วยโลก) · เซิร์ฟเวอร์ตัดรัศมีที่ 30 เมตร และไม่รับจุดที่ไกลตัวเกิน */
export interface AutoAreaMessage {
  x: number;
  y: number;
  r: number;
}

/**
 * (G18.69) S2C.monsterSitesResult (คำตอบของ C2S.monsterSites) · จุดเกิดของมอนทุกตัวในแมพ (ชนิด x y ปัดเป็นจำนวนเต็ม) จากห้องจริง
 * ห้องที่ส่งเฉพาะมอนใกล้ตัว: AUTO แบบเดินอิสระและปุ่มนำทางเควสใช้เดินไปแถวที่มอนชนิดนั้นเกิด
 */
export interface MonsterSitesEvent {
  mapId: string;
  sites: [typeId: string, x: number, y: number][];
}

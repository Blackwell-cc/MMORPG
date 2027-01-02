import type { GuildAction, GuildNotice, GuildProgress, GuildSnapshot, GuildResult } from "@upclass/shared/guild.ts";
import type { InteractionEvent as PlayerInteractionEvent, InteractionRequest } from "@upclass/shared/player-interaction.ts";
import type { ForgeResult, ForgeMessage } from "@upclass/shared/data/forge.ts";
import type { MapsSeenEvent } from "@upclass/shared";
import type { WarpMessage, WarpResult } from "@upclass/shared/data/warp.ts";
import { serverEvent } from "../logic/server-words.ts";
// ช่องทางคุยกับเซิร์ฟเวอร์ที่ฉากใช้ มีสองตัว: ColyseusLink (ของจริง) และ FakeLink (โหมดจำลอง ?fake=1)
// ฉากอ่านสถานะผ่าน state เท่านั้น และอ่านใหม่ทุกเฟรมด้วยรหัส ไม่เก็บอ้างอิงวัตถุในสถานะไว้ข้ามเฟรม
// จึงไม่วาดซ้ำแม้สถานะถูกส่งมาใหม่ทั้งก้อนตอนต่อใหม่
import type {
  ActionEvent,
  AllocateStatsMessage,
  AllocateStatsResult,
  AttackMessage,
  DashMessage,
  DropView,
  GrowthSnapshot,
  HitEvent,
  InputMessage,
  InteractionEvent,
  InteractMessage,
  InventorySnapshot,
  LearnSkillsMessage,
  LearnSkillsResult,
  MonsterView,
  PartyAction,
  PartyEvent,
  PartyInvitesEvent,
  PartyListEvent,
  PartyResult,
  PartySnapshot,
  FriendEvent,
  FriendMessage,
  FriendResult,
  FriendsSnapshot,
  ProfileMessage,
  ProfileResult,
  PickupMessage,
  PickupResult,
  PlayerView,
  QuestEvent,
  RejectedEvent,
  RewardEvent,
  TransferEvent,
} from "@upclass/shared";
import { MAIN_QUEST_ACTION, MAIN_QUEST_STATE, MAIN_QUEST_RESULT, type MainQuestAction, type MainQuestView, type MainQuestResult } from "@upclass/shared/data/main-quests.ts";
import type { SurveyStarted } from "@upclass/shared/data/survey.ts";
import type { ChatBlockMessage, ChatBlocksEvent, ChatEvent, ChatReportMessage, ChatReportResult, ChatResult, ChatSendMessage } from "@upclass/shared";
import type { FeedbackResult, FeedbackSendMessage } from "@upclass/shared";
import type { LinkStatus } from "../logic/text-th.ts";
import type { BuybackMessage, BuybackResult, LockItemMessage, LockResult, SellCartMessage, SellCartResult, SellMessage, SellResult } from "./shop-protocol.ts";
import type { BrewPotionMessage, BrewPotionResult, BuyCartMessage, BuyCartResult, BuyMessage, BuyResult, UseItemMessage, UseItemResult } from "./shop-protocol.ts";
import type { EquipMessage, EquipResult, UnequipMessage } from "./shop-protocol.ts";
import type { StorageDepositMessage, StorageResult, StorageWithdrawMessage } from "./shop-protocol.ts";
import type { ChooseNameMessage, NameRequiredEvent, NameResult } from "./name-protocol.ts";
import type { TutorialConfirmMessage, TutorialEvent, TutorialResult } from "./tutorial-protocol.ts";

/** สิ่งที่ทั้ง MapSchema ของ Colyseus และ Map ธรรมดามีเหมือนกัน */
export interface ReadonlyMapLike<V> {
  get(key: string): V | undefined;
  forEach(cb: (value: V, key: string) => void): void;
  readonly size: number;
}

export interface FieldStateLike {
  mapId: string;
  serverTime: number;
  players: ReadonlyMapLike<PlayerView>;
  monsters: ReadonlyMapLike<MonsterView>;
  drops: ReadonlyMapLike<DropView>;
  /** (G18.69) มีเฉพาะห้องที่ส่งมอนใกล้ตัว: ส่ง C2S.monsterSites และ C2S.autoArea ได้ · ไม่มี = ห้ามส่ง (ห้องไม่รู้จักแล้วตัดการเชื่อมต่อ) */
  nearMonsters?: boolean;
}

export interface LinkEvents {
  guildState: (e: GuildSnapshot) => void;
  guildProgress: (e: GuildProgress) => void;
  guildResult: (e: GuildResult) => void;
  guildNotice: (e: GuildNotice) => void;
  boostState: (e:import("@upclass/shared/boosts.ts").BoostState)=>void;
  mailboxState: (e: import("@upclass/shared/mailbox.ts").MailboxState) => void;
  marketState: (e: import("@upclass/shared/market.ts").MarketState) => void;
  battlePassState: (e: import("@upclass/shared/battle-pass.ts").BattlePassState) => void;
  playerInteraction: (e: PlayerInteractionEvent) => void;
  fieldPatch: () => void;
  mainQuest: (view: MainQuestView) => void;
  /** (G10.87) เซิร์ฟเวอร์เริ่มจับเวลาสำรวจของเราแล้ว */
  surveyStarted: (msg: SurveyStarted) => void;
  /** (G10.65) เซิร์ฟเวอร์บอกว่าคุยกับครูนาเดียแล้วหรือยัง */
  classPath: (view: import("@upclass/shared/data/class-path-quest.ts").ClassPathView) => void;
  /** (G10.84) รับของขวัญ Lv 30 แล้วหรือยัง */
  level30Gift: (view: import("@upclass/shared/data/level30-gift.ts").Level30GiftView) => void;
  mainQuestResult: (result: MainQuestResult) => void;
  oakNotice: (e: string) => void;
  action: (e: ActionEvent) => void;
  mageBolt: (e: import("@upclass/shared").MageBoltEvent) => void;
  /** (G18.69) จุดเกิดมอนทั้งแมพ (คำตอบของ requestMonsterSites) */
  monsterSites: (e: import("@upclass/shared").MonsterSitesEvent) => void;
  /** (G3.12) ผลรอบตีหุ่นวัดดาเมจของเราเอง */
  dummyMeter: (e: import("@upclass/shared/data/town-dummy.ts").DummyRound) => void;
  hit: (e: HitEvent) => void;
  reward: (e: RewardEvent) => void;
  pickupResult: (e: PickupResult) => void;
  inventory: (e: InventorySnapshot) => void;
  rejected: (e: RejectedEvent) => void;
  /** สถานะการเชื่อมต่อเปลี่ยน detail เป็นข้อความไทยเพิ่มเติม · canRetry (ลูกทีม ก รอบ 19) = หยุดลองเองแล้ว ขึ้นปุ่มลองอีกครั้ง (GameLink.retryNow) ได้ */
  status: (status: LinkStatus, detail?: string, canRetry?: boolean) => void;
  /** ต่อกลับเข้าห้องเดิมสำเร็จ (sessionId เดิม) */
  reconnected: () => void;
  /** ได้ห้องใหม่หรือ sessionId ใหม่ ฉากต้องล้างภาพทั้งหมดแล้ววาดใหม่ */
  roomChanged: () => void;
  /** คุยกับ NPC หรือเปิดกระดานสำเร็จ (เซิร์ฟเวอร์ยืนยันแล้ว) */
  interaction: (e: InteractionEvent) => void;
  /** ความคืบหน้าภารกิจทั้งหมดของเรา (ตอนเข้าห้องและเมื่อเปลี่ยน) */
  quest: (e: QuestEvent) => void;
  /** เซิร์ฟเวอร์ออกตั๋วย้ายแมพแล้ว link กำลังออกห้องเดิมไปเข้าห้องใหม่ (ฉากแสดงจอเปลี่ยนแมพ) */
  transfer: (e: TransferEvent) => void;
  /** (ลูกทีม ค เพิ่ม r8) ผลการขายของ (S2C.sellResult) */
  sellResult: (e: SellResult) => void;
  /** (ลูกทีม ค เพิ่ม รอบ 11 ร้าน D2) ผลการขายทั้งตะกร้า (S2C.sellCartResult) */
  sellCartResult: (e: SellCartResult) => void;
  /** (ลูกทีม ค เพิ่ม รอบ 11 ร้าน D2) ผลการซื้อคืน (S2C.buybackResult) */
  buybackResult: (e: BuybackResult) => void;
  /** (ลูกทีม ค เพิ่ม รอบ 11 ร้าน D2) ผลการล็อก/ปลดล็อกกอง (S2C.lockResult) */
  lockResult: (e: LockResult) => void;
  /** (หัวหน้าเพิ่ม 13 ธ.ค. ร้านยา) ผลการซื้อ (S2C.buyResult) */
  buyResult: (e: BuyResult) => void;
  /** (หัวหน้าเพิ่ม 13 ธ.ค. ร้านยา) ผลการใช้ยา (S2C.useItemResult) */
  useItemResult: (e: UseItemResult) => void;
  /** (หัวหน้าเพิ่ม 14 ธ.ค. ร้านยารอบ 2) ผลการซื้อทั้งตะกร้า (S2C.buyCartResult) */
  buyCartResult: (e: BuyCartResult) => void;
  forgeResult: (e: ForgeResult) => void;
  warpResult: (e: WarpResult) => void;
  /** (G9.107) แมพที่เคยไป */
  mapsSeen: (e: MapsSeenEvent) => void;
  /** (G3.7 แชมป์) ผลการเลือกตอนล้ม หรือเซิร์ฟเวอร์ส่งกลับเมืองเอง (S2C.reviveResult) */
  reviveResult: (e: import("@upclass/shared").ReviveResult) => void;
  rescueNotice: (e: import("@upclass/shared").RescueNotice) => void;
  rescueResult: (e: import("@upclass/shared").RescueResult) => void;
  brewPotionResult: (e: BrewPotionResult) => void;
  /** (Session B เพิ่ม 14 ธ.ค. อุปกรณ์ขั้น B) ผลการสวม/ถอด (S2C.equipResult) */
  equipResult: (e: EquipResult) => void;
  /** (will เพิ่ม 14 ธ.ค. คลัง N10) ผลการฝาก/ถอน (S2C.storageResult) */
  storageResult: (e: StorageResult) => void;
  /** (ลูกทีม ข เพิ่ม 14 ธ.ค.) ข้อมูลเติบโตของเรา (S2C.growth) ตอนเข้าห้อง ต่อใหม่ และเมื่อค่าเปลี่ยน · ดู coord/growth-contract.md */
  growth: (e: GrowthSnapshot) => void;
  /** (ลูกทีม ข เพิ่ม 14 ธ.ค.) ผลยืนยันแต้มสเตตัส (S2C.allocateStatsResult) */
  allocateStatsResult: (e: AllocateStatsResult) => void;
  /** (ลูกทีม ข เพิ่ม 14 ธ.ค.) ผลยืนยันแต้มสกิล (S2C.learnSkillsResult) */
  learnSkillsResult: (e: LearnSkillsResult) => void;
  /** (G4.8) ผลรีเซ็ตแต้มสกิล (S2C.resetSkillsResult) */
  resetSkillsResult: (e: import("@upclass/shared").ResetSkillsResult) => void;
  changeJobResult: (e: import("@upclass/shared").ChangeJobResult) => void;
  /** (G11.2 แชมป์ ทีม E) สถานะปาร์ตี้ทั้งก้อน (S2C.party) ตอนเปลี่ยนและตอนได้ที่นั่งใหม่ · null = ไม่มีปาร์ตี้ */
  party: (e: PartySnapshot) => void;
  /** (G11.2) คำเชิญที่ส่งถึงเรา (S2C.partyInvites) ทั้งรายการ */
  partyInvites: (e: PartyInvitesEvent) => void;
  /** (G11.2) ผลคำขอปาร์ตี้ (S2C.partyResult) */
  partyResult: (e: PartyResult) => void;
  /** (G11.2) เหตุการณ์สั้นสำหรับแชท (S2C.partyEvent) */
  partyEvent: (e: PartyEvent) => void;
  /** (G11.116) ปาร์ตี้ที่เปิดรับตอนนี้ (S2C.partyList) คำตอบของ browseParties */
  partyList: (e: PartyListEvent) => void;
  /** (G11.17 G11.19 แชมป์ ทีม E) รายชื่อเพื่อนและคำขอทั้งก้อน (S2C.friends) ตอนเปลี่ยนและตอนได้ที่นั่งใหม่ */
  friends: (e: FriendsSnapshot) => void;
  /** (G11.17) ผลคำขอเพื่อน (S2C.friendResult) */
  friendResult: (e: FriendResult) => void;
  /** (G11.17) แจ้งสั้น: มีคำขอใหม่ คำขอของเราได้รับการตอบรับ (S2C.friendEvent) */
  friendEvent: (e: FriendEvent) => void;
  /** (G11.16) โปรไฟล์ (S2C.profileResult) */
  profileResult: (e: ProfileResult) => void;
  /** (แชมป์ G1.2) ตัวละครยังไม่ได้เลือกชื่อ (S2C.nameRequired) ตอนเข้าห้องและทุกครั้งที่ต่อใหม่จนกว่าจะบันทึก */
  nameRequired: (e: NameRequiredEvent) => void;
  /** (แชมป์ G1.2) ผลการตั้งชื่อ (S2C.nameResult) */
  nameResult: (e: NameResult) => void;
  /** (G1.41) ผลใช้การ์ดเปลี่ยนชื่อและสีผม (S2C.remakeResult) */
  remakeResult: (e: import("@upclass/shared").RemakeResult) => void;
  /** (G1.41) การ์ดที่แจกยังรออยู่ กระเป๋าเต็ม (S2C.remakeCardWaiting) */
  remakeCardWaiting: () => void;
  /** (แชมป์ G10.19) ขั้นบทสอนของเรา (S2C.tutorial) ตอนเข้าห้อง ต่อใหม่ และเมื่อเปลี่ยน · ไม่มาเลย = เซิร์ฟเวอร์นี้ไม่มีบทสอน */
  tutorial: (e: TutorialEvent) => void;
  /** (แชมป์ G10.19) ผลยืนยันกับเจ้าหน้าที่กิลด์ (S2C.tutorialResult) */
  tutorialResult: (e: TutorialResult) => void;
  /** (แชมป์ G11.4) ข้อความแชตที่ส่งถึงเรา รวมของเราเอง (S2C.chat) */
  chat: (e: ChatEvent) => void;
  /** (แชมป์ G11.4) ผลส่งข้อความ (S2C.chatResult) */
  chatResult: (e: ChatResult) => void;
  /** (แชมป์ G11.5) รายชื่อที่เราบล็อก (S2C.chatBlocks) */
  chatBlocks: (e: ChatBlocksEvent) => void;
  /** (แชมป์ G11.5) ผลรายงานข้อความ (S2C.chatReportResult) */
  chatReportResult: (e: ChatReportResult) => void;
  /** (G17.32 แชมป์ ทีม G) ผลส่งความเห็น (S2C.feedbackResult) */
  feedbackResult: (e: FeedbackResult) => void;
  /** (G2.26) แถบลัดที่เซิร์ฟเวอร์จำไว้ (S2C.hotbar) */
  hotbar: (e: import("@upclass/shared/hotbar.ts").HotbarEvent) => void;
  /** (G7.159 G7.161) ช่องในกระเป๋าหลังจัด · ผลการทิ้งของ */
  bagCells: (e: import("@upclass/shared/bag-layout.ts").BagCellsEvent) => void;
  discardResult: (e: import("@upclass/shared/bag-layout.ts").DiscardResult) => void;
  /** (G17.42) รุ่นของเกม รายการอัปเดต ประกาศก่อนปิดอัปเดต (S2C.updateNotice) ตอนเข้าห้อง ต่อใหม่ และเมื่อประกาศเปลี่ยน */
  updateNotice: (e: import("@upclass/shared/update-news.ts").UpdateNoticeEvent) => void;
}

export interface GameLink {
  readonly status: LinkStatus;
  readonly entryName?: "checking" | "ready" | "failed";
  /** รหัสในห้องของเรา (คีย์ใน players) ว่างก่อนเข้าห้อง */
  readonly sessionId: string;
  readonly state: FieldStateLike | undefined;
  /** โหมดจำลองหรือไม่ */
  readonly isFake: boolean;
  leaveForPicker?(): Promise<void>;
  start(): void;
  /** (ลูกทีม ก รอบ 19) ปุ่มลองอีกครั้งหลังเข้าห้องหมดเวลาติดกัน · false = ไม่ได้เริ่ม (กำลังต่ออยู่ / มีห้องแล้ว) */
  retryNow?(): boolean;
  /** คืน false เมื่อยังไม่ได้เชื่อมต่อ (ไม่ได้ส่ง) */
  sendInput(msg: InputMessage): boolean;
  sendAttack(msg: AttackMessage): boolean;
  /** (G12.35) คำขอนี้ใช้สกิลไหน · undefined = ตีธรรมดาหรือนานแล้ว */
  skillOfRequest?(requestId: string): string | undefined;
  cancelMage?(): void;
  sendPickup(msg: PickupMessage): boolean;
  /** คุยกับ NPC หรือเปิดกระดาน เซิร์ฟเวอร์ตรวจระยะเอง ส่งซ้ำด้วย requestId เดิมได้คำตอบเดิม */
  sendInteract(msg: InteractMessage): boolean;
  /** (ลูกทีม ค เพิ่ม r8) ขายของให้ร้านรับซื้อ เซิร์ฟเวอร์ตรวจระยะ ราคา และของในกระเป๋าเอง · requestId เดิมได้ผลเดิม ไม่ขายซ้ำ */
  sendSell?(msg: SellMessage): boolean;
  /** (หัวหน้าเพิ่ม 13 ธ.ค. ร้านยา) ซื้อจากร้าน (เมืองเท่านั้น) · requestId เดิมได้ผลเดิม ไม่หักเงินซ้ำ */
  sendBuy?(msg: BuyMessage): boolean;
  /** (หัวหน้าเพิ่ม 13 ธ.ค. ร้านยา) ใช้ยา (ทุ่งเท่านั้น) · requestId เดิมได้ผลเดิม ไม่หักยาซ้ำ */
  sendUseItem?(msg: UseItemMessage): boolean;
  /** (หัวหน้าเพิ่ม 14 ธ.ค. ร้านยารอบ 2) ซื้อทั้งตะกร้า (เมืองเท่านั้น) · requestId เดิมได้ผลเดิม ไม่หักเงินซ้ำ */
  sendBuyCart?(msg: BuyCartMessage): boolean;
  sendForge?(msg: ForgeMessage): boolean;
  /** (G8.18) วาร์ปจากหน้าแผนที่โลก */
  sendWarp?(msg: WarpMessage): boolean;
  /** (G3.7 แชมป์) เลือกตอนล้ม · ส่งเฉพาะเมื่อ townAt ของเรามากกว่า 0 · requestId เดิมได้ผลเดิม */
  sendRevive?(msg: import("@upclass/shared").ReviveMessage): boolean;
  sendRescue?(msg: import("@upclass/shared").RescueMessage): boolean;
  sendBrewPotion?(msg: BrewPotionMessage): boolean;
  /** (Session B เพิ่ม 14 ธ.ค. อุปกรณ์ขั้น B) สวม/ถอด (เมืองและทุ่ง) · requestId เดิมได้ผลเดิม ไม่สวม/ถอดซ้ำ */
  sendFashion?(msg: import("@upclass/shared/fashion.ts").FashionSettings): boolean;
  sendEquip?(msg: EquipMessage): boolean;
  sendUnequip?(msg: UnequipMessage): boolean;
  /** (will เพิ่ม 14 ธ.ค. คลัง N10) ฝาก/ถอน (เมืองเท่านั้น) · requestId เดิมได้ผลเดิม ไม่ย้ายซ้ำ */
  sendStorageDeposit?(msg: StorageDepositMessage): boolean;
  sendStorageWithdraw?(msg: StorageWithdrawMessage): boolean;
  sendStorageAccountAccess?(msg: import("@upclass/shared").StorageAccountAccessMessage): boolean;
  /**
   * (ลูกทีม ค เพิ่ม รอบ 11 ร้าน D2) ขายทั้งตะกร้า / ซื้อคืน / ล็อกกอง · requestId เดิมได้ผลเดิม ไม่ทำซ้ำ
   * ห้องที่ไม่มีตัวรับข้อความเหล่านี้ตัดการเชื่อมต่อ: ฉากส่งเฉพาะเมื่อร้านบอกว่ารองรับ (shop.stock / shop.buyback) และล็อกเฉพาะในเมือง
   */
  sendSellCart?(msg: SellCartMessage): boolean;
  sendBuyback?(msg: BuybackMessage): boolean;
  sendLockItem?(msg: LockItemMessage): boolean;
  /**
   * (ลูกทีม ข เพิ่ม 14 ธ.ค.) ยืนยันแต้มสเตตัส / สกิลที่จัดไว้ · requestId เดิมได้ผลเดิม ไม่หักแต้มซ้ำ (ส่งซ้ำได้หลังต่อใหม่)
   * ทุ่งและเมืองรับทั้งคู่ · ฉากส่งเมื่อเคยได้ S2C.growth แล้ว (เซิร์ฟเวอร์รองรับ)
   */
  sendAllocateStats?(msg: AllocateStatsMessage): boolean;
  sendLearnSkills?(msg: LearnSkillsMessage): boolean;
  /** (G4.8) รีเซ็ตแต้มสกิลของผังปัจจุบัน · ไม่มี = การเชื่อมต่อนี้รีเซ็ตไม่ได้ */
  sendResetSkills?(msg: import("@upclass/shared").ResetSkillsMessage): boolean;
  sendNoviceLab?(msg: import("@upclass/shared").NoviceLabMessage): boolean;
  sendChangeJob?(msg: import("@upclass/shared").ChangeJobMessage): boolean;
  /**
   * (G11.2 แชมป์ ทีม E) คำขอปาร์ตี้ (C2S.party*) · requestId เดิมได้ผลเดิม ไม่ทำซ้ำ · ทุ่งและเมืองรับทั้งคู่
   * ไม่มีเมธอดนี้ (โหมดจำลอง) = ปาร์ตี้ใช้ไม่ได้
   */
  sendParty?(action: PartyAction, msg: { requestId: string } & Record<string, unknown>): boolean;
  /** (G11.116) ขอรายชื่อปาร์ตี้ที่เปิดรับ (C2S.partyBrowse) คำตอบ partyList */
  browseParties?(): boolean;
  /** (G11.17 G11.19 แชมป์ ทีม E) คำขอเพื่อน (C2S.friend) · requestId เดิมได้ผลเดิม ไม่ทำซ้ำ · ไม่มี = โหมดจำลอง (ปิดปุ่มเพื่อน) */
  sendBoost?(msg:import("@upclass/shared/boosts.ts").BoostAction):boolean;
  sendMailbox?(msg: import("@upclass/shared/mailbox.ts").MailboxAction): boolean;
  sendMarket?(msg: import("@upclass/shared/market.ts").MarketAction): boolean;
  sendBattlePass?(msg: import("@upclass/shared/battle-pass.ts").BattlePassAction): boolean;
  sendInteraction?(msg: InteractionRequest): boolean;
  sendFriend?(msg: FriendMessage): boolean;
  sendGuild?(msg: GuildAction): boolean;
  /** (G11.16) ดูโปรไฟล์ (C2S.profile) */
  sendProfile?(msg: ProfileMessage): boolean;

  /**
   * (แชมป์ G1.2) ตั้งชื่อตัวละคร (C2S.chooseName) · requestId เดิมได้ผลเดิม ไม่บันทึกซ้ำ
   * ห้องที่ไม่มีตัวรับตัดการเชื่อมต่อ: ฉากส่งเฉพาะหลังได้ S2C.nameRequired (เซิร์ฟเวอร์รองรับ)
   */
  sendChooseName?(msg: ChooseNameMessage): boolean;
  /** (G1.41) ใช้การ์ดเปลี่ยนชื่อและสีผม (C2S.remakeCharacter) · requestId เดิมได้ผลเดิม · ส่งเฉพาะเมื่อมีการ์ดในกระเป๋า */
  sendRemake?(msg: import("@upclass/shared").RemakeCharacterMessage): boolean;
  /**
   * (แชมป์ G10.19) ยืนยันสมัครกิลด์ / ส่งเควสกับเจ้าหน้าที่กิลด์ · requestId เดิมได้ผลเดิม ไม่ให้ของซ้ำ
   * ฉากส่งเฉพาะเมื่อเคยได้ S2C.tutorial แล้ว (เซิร์ฟเวอร์รองรับ) เพราะห้องที่ไม่มีตัวรับจะตัดการเชื่อมต่อ
   */
  sendTutorialConfirm?(msg: TutorialConfirmMessage): boolean;
  sendMainQuestAction?(msg: MainQuestAction): boolean;
  /**
   * (แชมป์ G11.4 / G11.5) แชต · requestId เดิมได้ผลเดิม ไม่ส่งข้อความซ้ำ (ส่งซ้ำได้หลังต่อใหม่)
   * เมืองและทุ่งรับทั้งสี่ข้อความ · chatSync ขอรายชื่อที่บล็อก (ส่งหลังเข้าห้อง)
   */
  sendChat?(msg: ChatSendMessage): boolean;
  sendChatBlock?(msg: ChatBlockMessage): boolean;
  sendChatReport?(msg: ChatReportMessage): boolean;
  sendChatSync?(): boolean;
  /** (G17.32) ส่งความเห็นถึงทีม · requestId เดิมนับครั้งเดียว · คำตอบ feedbackResult · เมืองและทุ่ง */
  sendFeedback?(msg: FeedbackSendMessage): boolean;
  /** (G9.124) ข้อผิดพลาดในหน้าเกม ลงบันทึกเซิร์ฟเวอร์ · เรียกจาก logic/client-errors.ts เท่านั้น (ส่งเมื่อเซิร์ฟเวอร์บอกว่ารับได้) */
  sendClientError?(msg: import("@upclass/shared/client-error.ts").ClientErrorMessage): boolean;
  /** (G18.117) การเล่นครั้งก่อนจบอย่างไร ลงบันทึกเซิร์ฟเวอร์ · เรียกจาก logic/last-visit.ts เท่านั้น */
  sendLastVisit?(msg: import("@upclass/shared/last-visit.ts").LastVisitMessage): boolean;
  /** (G2.26) ให้เซิร์ฟเวอร์จำแถบลัดของตัวละครนี้ · ไม่มีคำตอบ */
  sendHotbar?(msg: import("@upclass/shared/hotbar.ts").HotbarSave): boolean;
  /** (G7.159 G7.161) จัดช่องและทิ้งของ · ส่งเฉพาะเมื่อกระเป๋าจากเซิร์ฟเวอร์มี cells (ห้องที่ไม่มีตัวรับตัดการเชื่อมต่อ) */
  sendBagArrange?(msg: import("@upclass/shared/bag-layout.ts").BagArrangeMessage): boolean;
  sendDiscard?(msg: import("@upclass/shared/bag-layout.ts").DiscardMessage): boolean;
  /**
   * (ลูกทีม ง 13 ธ.ค.) ขอพุ่ง · ห้องที่ไม่มีตัวรับ "dash" จะตัดการเชื่อมต่อ (Colyseus 0.18 นอกโหมดพัฒนา)
   * ฉากจึงส่งเฉพาะเมื่อสถานะตัวเรามี dashReadyAt (เซิร์ฟเวอร์รองรับ)
   */
  sendDash(msg: DashMessage): boolean;
  on<K extends keyof LinkEvents>(event: K, cb: LinkEvents[K]): () => void;
  /** เวลาไปกลับล่าสุด มิลลิวินาที */
  rttMs(): number;
  /** (G15.86) ผู้เล่นที่อยู่ในเกมตอนนี้ทุกแมพรวมกัน · undefined = เซิร์ฟเวอร์ยังไม่บอก */
  onlineCount?(): number | undefined;
  /** (G15.87) ผู้เล่นที่เข้าเล่นใน 24 ชั่วโมงล่าสุด · undefined = เซิร์ฟเวอร์ยังไม่บอก */
  playedCount?(): number | undefined;
  /** (G9.95) เวลาที่ได้ปิงจริงล่าสุด (performance.now) · 0 = ยังไม่เคยได้ */
  rttSampleAt?(): number;
  /** (G9.77) จอโหลดปิดแล้ว (ย้ายแมพหรือเข้าเกม): จบช่วงกันโดนตอนมาถึงของห้องทุ่ง · เมืองไม่ส่ง */
  sendArrived?(): boolean;
  /** (G17.77) รีเฟรชเพราะอัปเดตแต่ยังไม่กดอ่าน (ตัวละครยืนพัก) · endRest = กดแล้ว */
  readonly resting?: boolean;
  endRest?(): void;
  /** (G9.82 ต่อ) เวลา (performance.now) ที่ครั้งที่ได้ห้องปัจจุบันเริ่มขอ (ก่อนเซิร์ฟเวอร์รับเราเข้าห้องเสมอ) · ไม่มี = ไม่รู้ */
  readonly joinStartedAt?: number | undefined;
  /** (G18.69) ขอจุดเกิดมอนทั้งแมพครั้งเดียวต่อห้องทุ่ง · คำตอบมาทาง on("monsterSites") · เมืองไม่ส่ง */
  requestMonsterSites?(): boolean;
  /** (G18.69) พื้นที่ล่าของ AUTO แบบรัศมี · undefined = ปิด · ห้องที่ส่งเฉพาะมอนใกล้ตัวส่งมอนในวงนี้ให้ด้วย */
  sendAutoArea?(area: import("@upclass/shared").AutoAreaMessage | undefined): boolean;
  /** ทดสอบ: ตัดการเชื่อมต่อแบบไม่ตั้งใจ ให้ระบบต่อใหม่เอง */
  debugDrop(): void;
  /** ทดสอบ (โหมดจำลองเท่านั้น): ให้ตัวเราและเพื่อนจำลองล้มทันที ดูท่าล้ม-ลุก */
  debugKnockDown?(): void;
}

/** ตัวกระจายเหตุการณ์เล็ก ๆ ใช้ร่วมกันทั้งสอง link */
export class LinkEmitter {
  private readonly handlers = new Map<keyof LinkEvents, Set<(...args: never[]) => void>>();

  on<K extends keyof LinkEvents>(event: K, cb: LinkEvents[K]): () => void {
    let set = this.handlers.get(event);
    if (!set) {
      set = new Set();
      this.handlers.set(event, set);
    }
    set.add(cb as (...args: never[]) => void);
    return () => set.delete(cb as (...args: never[]) => void);
  }

  emit<K extends keyof LinkEvents>(event: K, ...sent: Parameters<LinkEvents[K]>): void {
    const set = this.handlers.get(event);
    if (!set) return;
    const args = serverEvent(event, sent); // (G15.81) หน้าอังกฤษแปลข้อความไทยของเซิร์ฟเวอร์ · หน้าไทยได้ก้อนเดิม
    for (const cb of set) {
      try {
        (cb as (...a: Parameters<LinkEvents[K]>) => void)(...args);
      } catch (err) {
        console.error(`[link] ${String(event)} handler failed`, err);
      }
    }
  }
}

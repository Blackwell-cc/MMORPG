import { atWorldMarket } from "@upclass/shared/data/world-market-site.ts";
import { handleMainQuest, sendForgeCount, sendMainQuest } from "../main-quest/room-main-quest.ts";
import type { ForgeDecision } from "@upclass/shared/data/forge.ts";
// ห้องเมือง "town-01" (ลานกิลด์ ฉากทดสอบ 1 จอ) · เจ้าของไฟล์: ลูกทีม ข (เพิ่ม 12 ธันวาคม 2026 งานหมู่บ้าน v68)
// ไม่มีมอน ไม่มีการต่อสู้ เดินด้วยกติกาเดียวกับทุ่ง (moveBody / nearestFree) เซิร์ฟเวอร์ตัดสินทุกอย่าง
// สถานะใช้ FieldState ชุดเดียวกับทุ่ง (monsters และ drops ว่างเสมอ) เครื่องผู้เล่นจึงอ่านได้ทันที
// คุยกับ NPC: C2S.interact → ตรวจระยะ TALK_RANGE และชนิด NPC → S2C.interaction หรือ S2C.rejected
// ร้านรับซื้อ (รอบ 8): คุยกับ NPC ที่ shop: true → S2C.interaction kind "shop" + ราคา · C2S.sell → S2C.sellResult (+ S2C.inventory เมื่อขายได้)
//   ถือตั๋วย้ายแมพ = rejected "transferring" · บริการไม่มีร้าน (ตัวจำลองในหน่วยความจำ) = rejected "shop-unavailable"
// ร้าน D2 (รอบ 10): เปิดร้านได้ stock (ว่าง) + รายการซื้อคืน · C2S.lockItem → S2C.lockResult · C2S.sellCart → S2C.sellCartResult
//   C2S.buyback → S2C.buybackResult · ทุกคำตอบมีกระเป๋าและรายการซื้อคืนปัจจุบัน สำเร็จแล้วส่ง S2C.inventory ตาม · ปฏิเสธก่อนตัดสินแบบเดียวกับ sell
// ร้านยา (หัวหน้า 13 ธ.ค.): C2S.buy → S2C.buyResult · กติกาเดียวกับซื้อคืน (บริการ items ไม่มี = rejected "shop-unavailable")
// คลัง N10 (will 14 ธ.ค.): คุยกับเจ้าหน้าที่คลัง → S2C.interaction (kind "talk") + storage · C2S.storageDeposit / storageWithdraw → S2C.storageResult
//   กติกาเดียวกับสวม/ถอด (บริการ storage ไม่มี = rejected "storage-unavailable") · ต้องอยู่ในระยะ TALK_RANGE ของเจ้าหน้าที่คลัง
// ภารกิจ: คุยกับเจ้าหน้าที่กิลด์นับ "ก้าวแรกของนักผจญภัย" (บันทึกถาวร ไม่นับซ้ำ) ส่ง S2C.quest เมื่อเปลี่ยน
// ย้ายแมพ: เดินเข้าวงจุดเชื่อม → S2C.transfer (ตั๋วใช้ครั้งเดียว) · เข้าห้องนี้พร้อมตั๋ว → ยืนที่จุดมาถึง
// เข้าห้อง: ตัวละครเดียวอยู่ได้ห้องเดียว และไม่มีตั๋วต้องเข้าแมพล่าสุด (world/entry.ts · ทะเบียน world/presence.ts)

import { ErrorCode, Room, ServerError, type Client, type Deferred } from "colyseus";
import { closePage } from "../rooms/page-close.ts";
import { guildNameOf } from "../guild/guild-service.ts";
import { logRoomError, roomUncaught, saveFailed } from "../rooms/room-safety.ts";
import {
  C2S,
  CLOSE_CODE_MOVED,
  REJECT_TRANSFERRING,
  S2C,
  SERVER_TICK_MS,
  type InteractionEvent,
  type InteractMessage,
  type EquipResult,
  type EquippedItem,
  type InventorySnapshot,
  type PlayerProgress,
  type QuestEvent,
  type RejectedEvent,
  type SellFailReason,
  type SellResult,
  type BuybackEntry,
  type BuybackFailReason,
  type BuybackResult,
  type LockResult,
  type SellCartFailReason,
  type SellCartResult,
  type BuyFailReason,
  type BuyResult,
  type BrewPotionFailReason,
  type BrewPotionResult,
  type BuyCartFailReason,
  type BuyCartResult,
  type StorageResult,
  type StorageSnapshot,
  type UseItemResult,
} from "@upclass/shared";
import { sellOffersAt, shopStockOf } from "@upclass/shared/data/shop.ts";
import { WORKSHOP_NPC } from "@upclass/shared/data/workshop.ts";
import { NPC_BY_ID, TALK_RANGE, atClassTrainer } from "@upclass/shared/data/npcs.ts";
import { ITEM } from "@upclass/shared/data/items.ts";
import { PLAYER } from "@upclass/shared/data/player.ts";
import { expToNextLevel, playerMaxHp } from "@upclass/shared/data/progression.ts";
import { FIRST_STEPS_QUEST, questsForTalk, talkEventId } from "@upclass/shared/data/quests.ts";
import type { TutorialFact } from "@upclass/shared/data/tutorial.ts";
import { TOWN_MAP_ID } from "@upclass/shared/data/world.ts";
import { moveBody, nearestFree } from "@upclass/shared/rules/collision.ts";
import { clamp, distance, type Point } from "@upclass/shared/rules/geometry.ts";
import { randomBetween, type Rng } from "@upclass/shared/rules/random.ts";
import { FieldState, PlayerState } from "../rooms/state.ts";
import { OwnFields } from "../rooms/own-fields.ts";
import { DashMotor } from "../rooms/dash.ts";
import { refuseRevive } from "../rooms/death.ts";
import { rangedTrial } from "@upclass/shared/data/archer.ts";
import { playtestIdentity } from "../rooms/mage.ts";
import { noviceModeOn } from "../growth/novice-mode.ts";
import { noviceClassOf } from "@upclass/shared/rules/novice.ts";
import { changeFirstClass } from "../growth/change-job.ts";
import { resetSkillPoints } from "../growth/skill-reset.ts";
import { checkJoinOptions, dashSeqOf, parseDash, parseInput } from "../rooms/validate.ts";
import { getServices } from "../services.ts";
import { admitToMap } from "../world/entry.ts";
import { LinkWatcher, placeArrival, readTransferTicket } from "../world/links.ts";
import { GateShort } from "../world/gate-short.ts";
import { performWarp } from "../world/warp.ts";
import { assertNotElsewhere, getPresence, PendingWork, SETTLE_WAIT_MS, waitAtMost } from "../world/presence.ts";
// (G11.2 แชมป์ ทีม E) ปาร์ตี้อยู่รอดข้ามแมพ: เมืองรับข้อความปาร์ตี้เหมือนทุ่ง
import { attachPartyRoom, type PartyRoomHandle } from "../party/party-room.ts";
import { getTransferDesk, type RedeemResult, type TransferDesk } from "../world/transfer-desk.ts";
import { questSnapshot, recordClassPathTalk, sendQuestSnapshot, sendVisitedMaps, worldStore } from "../world/world-services.ts";
import { loadLastSpot, loadLastVitals, SpotKeeper, standAt, type SpotPlayer } from "../world/last-spot.ts";
import type { SavedVitals } from "@upclass/shared";
import { levelFill } from "../growth/level-fill.ts";
import { showDuel } from "../social/sparring.ts";
import { townRest } from "./town-rest.ts";
import { CLASS_TRAINER_ID, TRAINER_LINES, trainerStage } from "@upclass/shared/data/class-path-quest.ts";
import { isExpansionItem } from "@upclass/shared/data/capacity.ts";
import { LEVEL30_GIFT, LEVEL30_GIFT_TEXT } from "@upclass/shared/data/level30-gift.ts";
import { TOWN_DUMMY, dummyFits, nearDummy } from "@upclass/shared/data/town-dummy.ts";
import { farFrom } from "../rooms/area-events.ts";
import { DummyBout, dummyState } from "./dummy-bout.ts";
import { currentTownRoomConfig, type TownRoomConfig } from "./config.ts";
import { parseInteract, requestIdOf } from "./validate.ts";
import type { EquipDecision } from "../items/equipment-service.ts";
import { inventorySnapshot } from "../items/inventory-snapshot.ts";
import { equipmentClassOf } from "@upclass/shared/data/equipment.ts";
import { applyJobExpGain } from "@upclass/shared/rules/growth.ts";
import { handleTutorialConfirm, tutorialFact } from "../tutorial/room-tutorial.ts";
import { FASHION_ACTION } from "@upclass/shared/fashion.ts";
import { changeFashion, loadFashion } from "../rooms/fashion.ts";
import { copyGear, GearReads, loadEquipped, seatGearPower, syncGear, syncGearBonus } from "../rooms/gear.ts";
import { isRequestId, type ShopService } from "../shop/shop-service.ts";
import type { BuybackRecord, BuyCartRecord, BuyRecord, CartSaleRecord, SaleRecord } from "../persistence/types.ts";
import type { ItemService } from "../items/item-service.ts";
import type { StorageDecision } from "../items/storage-service.ts";
import { flushGrowth, GrowthSeat, handleGrowthRequest, type EntryGrowth, loadEntryGrowth, loadGrowthFor, refuseForeignMageSkill, sendGrowth } from "../growth/room-growth.ts";
import { seatCombatStats } from "../growth/combat-stats.ts";
import { handleChooseName, sendNameRequired } from "../naming/name-messages.ts";
import { handleRemakeCharacter } from "../naming/remake-messages.ts";
import { attachChatRoom, type ChatRoomHandle } from "../chat/chat-room.ts";
import { attachFeedbackRoom } from "../feedback/feedback-room.ts";
import { attachBagRoom, type BagRoomHooks } from "../bag/bag-room.ts";
import { attachOnlineCount, sendOnline } from "../world/online-count.ts";
import { attachBattlePassRoom, sendBattlePass } from "../rooms/battle-pass-room.ts";
import { attachMarketRoom } from "../market/market-gate.ts";
import { attachHotbarRoom, sendHotbar } from "../hotbar/hotbar-room.ts";
import { attachMessageLimit } from "../rooms/message-limit.ts";

/** จำคำตอบของ interact ล่าสุดต่อผู้เล่นไม่เกินเท่านี้ (requestId เดิมได้คำตอบเดิม) */
const ANSWER_MEMORY = 64;

export interface TownAuth {
  mageTrial: boolean;
  archerTrial: boolean;
  clericTrial: boolean; assassinTrial: boolean;
  progress: PlayerProgress;
  /** ตั๋วย้ายแมพจากตัวเลือกตอนเข้าห้อง (ยังไม่ตรวจ) */
  ticket: string | null;
  /** (14 ธ.ค.) ระบบเติบโตที่บันทึกไว้ (โหลดหลังห้องเก่าบันทึกเสร็จ) */
  growth: EntryGrowth;
  /** (G7.16) ของที่สวมที่บันทึกไว้ ใช้ตั้ง PlayerState.gear ก่อนผู้เล่นอื่นเห็นตัวละคร */
  equipped: EquippedItem[];
  /** (G1.30) จุดยืนล่าสุดในเมือง · null = จุดเกิด */
  spot: Point | null;
  /** (G4.62) เลือดและมานาตอนออกจากแมพก่อน · null = เต็ม */
  vitals: SavedVitals | null;
}

interface Answer {
  type: string;
  payload: InteractionEvent | RejectedEvent;
}

interface InteractOutcome {
  answer: Answer;
  /** ความคืบหน้าภารกิจที่เปลี่ยนจากคำขอนี้ ส่งครั้งเดียวตอนตอบครั้งแรก */
  quests: QuestEvent | null;
}

interface TownRuntime {
  saves: Promise<void>;
  sessionId: string;
  playerId: string;
  state: PlayerState;
  move: Point;
  reconnection: Deferred<Client> | null;
  /** (G4.62) town-rest.ts */
  restAt?: number;
  answers: Map<string, Promise<InteractOutcome>>;
  /** (ลูกทีม ก 13 ธ.ค.) Dash ดู rooms/dash.ts */
  dash: DashMotor;
  /**
   * ผลการขายล่าสุดต่อ requestId (ไม่เกิน ANSWER_MEMORY) · คำขอซ้ำระหว่างทำหรือหลังเสร็จได้ผลเดียวกัน
   * ออกห้อง/ปิดห้องรอให้เสร็จก่อน (ห้องถัดไปจะได้กระเป๋าล่าสุด) · บันทึกไม่สำเร็จ (error) ลืมทิ้ง ส่งซ้ำได้
   */
  sales: Map<string, Promise<SellDecision>>;
  /** (รอบ 10) ผลล็อก ตะกร้าขาย ซื้อคืน ล่าสุดต่อ requestId · กติกาเดียวกับ sales */
  locks: Map<string, Promise<LockDecision>>;
  carts: Map<string, Promise<CartDecision>>;
  buybacks: Map<string, Promise<BuybackDecision>>;
  /** (ร้านยา) ผลซื้อล่าสุดต่อ requestId · กติกาเดียวกับ sales */
  buys: Map<string, Promise<BuyDecision>>;
  /** (ร้านยารอบ 2) ผลซื้อทั้งตะกร้าล่าสุดต่อ requestId · กติกาเดียวกับ sales */
  buyCarts: Map<string, Promise<BuyCartDecision>>;
  forges: Map<string, Promise<ForgeDecision>>;
  brews: Map<string, Promise<BrewDecision>>;
  /** (อุปกรณ์ขั้น B) ผลสวม/ถอดล่าสุดต่อ requestId (equip และ unequip ใช้ชุดเดียว) · กติกาเดียวกับ sales */
  equips: Map<string, Promise<EquipDecision>>;
  /** (คลัง N10) ผลฝาก/ถอนล่าสุดต่อ requestId (ฝากและถอนใช้ชุดเดียว) · กติกาเดียวกับ sales */
  stores: Map<string, Promise<StorageDecision>>;
  /** (14 ธ.ค.) ระบบเติบโต: มานา Job สเตตัส แต้มสกิล และงานลงแต้มที่ค้าง ดู growth/room-growth.ts */
  growth: GrowthSeat;
  /** (G7.16) อ่านกระเป๋าแล้วตั้ง state.gear ตามลำดับ ดู rooms/gear.ts · รับช่วงตัวละครแล้วใช้ตัวเดิมต่อ */
  gearReads: GearReads;
  /** (G3.12) สนามตีหุ่นของคนนี้ เริ่มมีตอนตีหุ่นครั้งแรก · อยู่จนออกจากเมืองหรือเปิดหน้าใหม่ */
  bout?: DummyBout;
}

/** ผลการขายที่ตัดสินแล้ว · ตอนตอบเติมกระเป๋าปัจจุบันทุกครั้ง */
type SellDecision = Omit<SellResult, "inventory" | "buyback">;
/** (รอบ 10) ผลที่ตัดสินแล้ว · ตอนตอบเติมกระเป๋าและรายการซื้อคืนปัจจุบันทุกครั้ง */
type LockDecision = Omit<LockResult, "inventory">;
type CartDecision = Omit<SellCartResult, "inventory" | "buyback">;
type BuybackDecision = Omit<BuybackResult, "inventory" | "buyback">;
type BuyDecision = Omit<BuyResult, "inventory">;
type BrewDecision = Omit<BrewPotionResult, "inventory">;
type BuyCartDecision = Omit<BuyCartResult, "inventory">;

/** (G1.30 G4.62) จุดยืนพร้อมเลือดและมานา */
const spotOf = (rt: TownRuntime): SpotPlayer => ({ id: rt.playerId, x: rt.state.x, y: rt.state.y, hp: rt.state.hp, mp: rt.growth.mp });

export class TownRoom extends Room<{ state: FieldState }> {
  override state = new FieldState();
  /** (G18.73) ช่องส่วนตัวส่งเฉพาะเจ้าของ (rooms/own-fields.ts) · สวิตช์ปิด = ไม่ทำอะไร */
  private readonly own = new OwnFields();
  now = 0;
  rng: Rng = Math.random;
  private cfg: TownRoomConfig = currentTownRoomConfig();
  private desk: TransferDesk = getTransferDesk();
  private exits!: LinkWatcher;
  /** (G9.98) ห้องทดสอบเท่านั้น (cfg.gateShortPx): บังคับเคส G9.96 ตำแหน่งของห้องหยุดนอกวงประตู */
  private gateShort?: GateShort;
  private readonly runtimes = new Map<string, TownRuntime>();
  /** งานบันทึกภารกิจของผู้เล่นที่ออกไปแล้วแต่ยังไม่เสร็จ (ปิดห้องต้องรอ) */
  private readonly departing = new PendingWork();
  /** (G1.30) จดจุดยืนล่าสุด ดู ../world/last-spot.ts */
  private readonly spots = new SpotKeeper(TOWN_MAP_ID, "TownRoom", (err) => saveFailed(this, "spot", err));
  /** ทดสอบ/ตรวจ: ผลการใช้ตั๋วครั้งล่าสุดของผู้เล่นแต่ละคน (null = เข้ามาโดยไม่มีตั๋ว) */
  readonly lastRedeem = new Map<string, RedeemResult | null>();

  /** (แชมป์ G11.4) ตะขอแชต · ต่อใน onCreate ถอดใน onDispose */
  private chat: ChatRoomHandle | undefined;

  override messages = {
    // (G18.30) ปิดหน้าเกม: ซ่อนตัวแล้วตัดแบบหลุด ดู ../rooms/page-close.ts
    [C2S.closingPage]: (client: Client) => closePage(this, client.sessionId, this.runtimes.get(client.sessionId)?.state),
    [C2S.input]: (client: Client, msg: unknown) => this.handleInput(client, msg),
    [C2S.interact]: (client: Client, msg: unknown) => this.handleInteract(client, msg),
    [C2S.dash]: (client: Client, msg: unknown) => this.handleDash(client, msg),
    [C2S.sell]: (client: Client, msg: unknown) => this.handleSell(client, msg),
    [C2S.lockItem]: (client: Client, msg: unknown) =>
      this.handleShopJob(client, msg, "ล็อก", (rt) => rt.locks, (rt, shop, raw, id) => this.answerLock(rt, shop, raw, id),
        (c, d, inventory) => c.send(S2C.lockResult, { ...d, inventory } satisfies LockResult)),
    [C2S.sellCart]: (client: Client, msg: unknown) =>
      this.handleShopJob(client, msg, "ขายตะกร้า", (rt) => rt.carts, (rt, shop, raw, id) => this.answerSellCart(rt, shop, raw, id),
        (c, d, inventory, buyback) => c.send(S2C.sellCartResult, { ...d, inventory, buyback } satisfies SellCartResult),
        (d, id) => d.sold.map((l, i) => ({ kind: "sell", itemTypeId: l.itemTypeId, qty: l.qty, key: `${id}:${i}` }) as const)),
    [C2S.buyback]: (client: Client, msg: unknown) =>
      this.handleShopJob(client, msg, "ซื้อคืน", (rt) => rt.buybacks, (rt, shop, raw, id) => this.answerBuyback(rt, shop, raw, id),
        (c, d, inventory, buyback) => c.send(S2C.buybackResult, { ...d, inventory, buyback } satisfies BuybackResult)),
    [C2S.buy]: (client: Client, msg: unknown) => this.handleBuy(client, msg),
    [C2S.warp]: (client: Client, msg: unknown) => this.handleWarp(client, msg),
    [C2S.forgeItem]: (client: Client, msg: unknown) =>
      this.handleShopJob<ForgeDecision>(client, msg, "ตีบวก", rt => rt.forges, async (rt, _shop, raw, requestId) => {
        const forge = getServices().forge;
        if (raw.npcId !== "smith" || !forge) return { ok: false, requestId, reason: "not-shop" };
        const npc = this.shopNear(rt, raw.npcId);
        if (typeof npc === "string") return { ok: false, requestId, reason: npc };
        if (typeof raw.stackId !== "string" || typeof raw.level !== "number") return { ok: false, requestId, reason: "invalid" };
        return forge.commitForge(rt.playerId, { requestId, npcId: "smith", stackId: raw.stackId, level: raw.level });
      }, (c, d, inventory) => c.send(S2C.forgeResult, { ...d, inventory })),
    [C2S.brewPotion]: (client: Client, msg: unknown) => this.handleBrew(client, msg),
    [C2S.buyCart]: (client: Client, msg: unknown) => this.handleBuyCart(client, msg),
    // (อุปกรณ์ขั้น B) สวม/ถอดได้ในเมือง (ไม่ต้องอยู่ใกล้ร้าน)
    [FASHION_ACTION]: (client: Client,msg:unknown) => { const rt=this.runtimes.get(client.sessionId); if(rt && !this.exits.isFrozen(rt.playerId,this.readClock())) changeFashion(rt.state,rt.playerId,msg); },
    [C2S.equip]: (client: Client, msg: unknown) => this.handleEquip(client, msg, "equip"),
    [C2S.unequip]: (client: Client, msg: unknown) => this.handleEquip(client, msg, "unequip"),
    // (คลัง N10) ฝาก/ถอนต้องยืนใกล้เจ้าหน้าที่คลัง
    [C2S.storageDeposit]: (client: Client, msg: unknown) => this.handleStorage(client, msg, "deposit"),
    [C2S.storageWithdraw]: (client: Client, msg: unknown) => this.handleStorage(client, msg, "withdraw"),
    [C2S.storageAccountAccess]: (client: Client, msg: unknown) => this.handleStorage(client, msg, "access"),
    // (G10.2 แชมป์) บทสอน: ยืนยันสมัคร/ส่งเควสที่เจ้าหน้าที่กิลด์
    ["mainQuestAction"]: (client: Client, msg: unknown) => this.handleMainQuestAction(client,msg),
    [C2S.tutorialConfirm]: (client: Client, msg: unknown) => this.handleTutorial(client, msg),
    // (14 ธ.ค.) ลงแต้มสเตตัส/สกิล ใช้ได้ทั้งเมืองและทุ่ง
    [C2S.allocateStats]: (client: Client, msg: unknown) => this.handleGrowth("stats", client, msg),
    [C2S.changeJob]: (client: Client, msg: unknown) => this.handleClassChange(client,msg),
    [C2S.learnSkills]: (client: Client, msg: unknown) => this.handleGrowth("skills", client, msg),
    [C2S.resetSkills]: (client: Client, msg: unknown) => this.handleResetSkills(client, msg),
    // (แชมป์ 16 ธ.ค. G1.2) ตั้งชื่อตอนเข้าเกมครั้งแรก ทั้งเมืองและทุ่ง
    [C2S.chooseName]: (client: Client, msg: unknown) => this.handleName(client, msg),
    [C2S.remakeCharacter]: (client: Client, msg: unknown) => this.handleRemake(client, msg), // (G1.41)
    // (G3.12) ตีได้เฉพาะหุ่นวัดดาเมจ (./dummy-bout.ts) · ห่างหุ่น = no-combat เหมือนเดิม
    [C2S.attack]: (client: Client, msg: unknown) => this.handleAttack(client, msg),
    [C2S.mageCancel]: (client: Client) => this.runtimes.get(client.sessionId)?.bout?.cancelCast(client),
    // เมืองไม่มีการต่อสู้และไม่มีของบนพื้น ตอบปฏิเสธเพื่อให้เครื่องผู้เล่นรู้ ไม่ปล่อยเงียบ
    [C2S.pickup]: (client: Client, msg: unknown) => this.reject(client, requestIdOf(msg), "no-combat"),
    // (ร้านยา) ใช้ยาได้ในทุ่งก่อน · มีตัวรับไว้ตอบปฏิเสธ (ห้องที่ไม่มีตัวรับข้อความจะตัดการเชื่อมต่อ)
    mailboxAction: (client: Client, msg: unknown) => {
      const rt = this.runtimes.get(client.sessionId);
      if (!rt || rt.state.disconnected) return;
      try {
        const mayClaim = rt.state.hp > 0 && !this.exits.isFrozen(rt.playerId, this.readClock());
        const state = getServices().mailbox?.act(rt.playerId, msg, mayClaim);
        if (state) {
          client.send("mailboxState", state);
          if (state.result?.status === "claimed" || state.result?.status === "already-claimed") void this.sendInventory(this.holderOf(rt.playerId, client), rt.playerId);
        }
      } catch (error) {
        console.error("mailboxAction", error);
        this.reject(client, requestIdOf(msg), "save-error");
      }
    },
    boostAction: (client: Client, msg: unknown) => {
      const rt = this.runtimes.get(client.sessionId);
      if (!rt || rt.state.disconnected || rt.state.hp <= 0 || this.exits.isFrozen(rt.playerId, this.readClock())) return;
      try {
        const state = getServices().boosts?.act(rt.playerId, client.sessionId, msg);
        if (state) {
          client.send("boostState", state);
          if (state.notice) void this.sendInventory(client, rt.playerId);
        }
      } catch (error) {
        console.error("boostAction",error);
        this.reject(client,requestIdOf(msg),"save-error");
      }
    },
    [C2S.useItem]: (client: Client, msg: unknown) => void this.handleUseItem(client, msg),
    // (G3.7) เมืองไม่มีการล้ม
    [C2S.revive]: (client: Client, msg: unknown) => client.send(S2C.reviveResult, refuseRevive(msg)),
    [C2S.rescue]: (client: Client, msg: unknown) => {
      const raw = msg && typeof msg === "object" ? msg as Record<string, unknown> : {};
      client.send(S2C.rescueResult, { requestId: typeof raw.requestId === "string" ? raw.requestId.slice(0,128) : "", action: raw.action === "assist" ? "assist" : "request", ok: false, reason: "not-here" });
    },
  };

  // ---------- วงจรชีวิตห้อง ----------

  override onCreate() {
    this.chat = attachChatRoom(this);
    attachFeedbackRoom(this); // (G17.32) ปุ่มส่งความเห็น
    attachHotbarRoom(this); // (G2.26) จำแถบลัด
    const hands: Pick<BagRoomHooks, "busy" | "frozen" | "loading"> = {
      busy: (sid) => this.party?.busyWith(sid),
      frozen: (id) => this.exits.isFrozen(id, this.readClock()),
    };
    attachBagRoom(this, { ...hands, room: TOWN_MAP_ID, inventory: (id) => this.inventoryOf(id) }); // (G7.159 G7.161) จัดช่องและทิ้งของ
    attachOnlineCount(this);
    attachBattlePassRoom(this,{...hands,refreshBag:(client,id)=>void this.sendInventory(this.holderOf(id,client as Client),id)});
    attachMarketRoom(this, { // (G14.10) ตลาดโลก: ความถี่ เลเวลลงขาย ดวล แลก จอโหลด
      ...hands,
      refreshBag: (client, id) => void this.sendInventory(this.holderOf(id, client as Client), id),
      reject: (client, requestId, reason) => this.reject(client as Client, requestId, reason),
    });
    this.cfg = currentTownRoomConfig();
    attachMessageLimit(this, { limit: this.cfg.messageLimit, mapId: TOWN_MAP_ID }); // (G18.74) ก่อนมีคนเข้า
    this.rng = this.cfg.random;
    this.desk = getTransferDesk();
    this.exits = new LinkWatcher(TOWN_MAP_ID, this.cfg.layout, this.desk);
    this.gateShort = this.cfg.gateShortPx ? new GateShort(this.cfg.gateShortPx, this.cfg.layout) : undefined;
    this.now = this.readClock();
    this.state.mapId = TOWN_MAP_ID;
    this.state.serverTime = this.now;
    // (G3.12) หุ่นวัดดาเมจตัวเดียว · ผังทดสอบที่ไม่มีที่ตั้งนี้ไม่มีหุ่น
    if (dummyFits(this.cfg.layout, this.cfg.collision)) this.state.monsters.set(TOWN_DUMMY.id, dummyState());
    if (!this.cfg.manualClock) this.setFixedTimestep((ctx) => this.step(ctx.dtMs), 1000 / SERVER_TICK_MS);
    // (G11.2) รับข้อความ C2S.party* และลงทะเบียนห้องกับบริการปาร์ตี้
    this.party = attachPartyRoom(this, {
      mpOf: (id) => {
        const rt = this.runtimeByPlayerId(id);
        return rt ? { mp: rt.growth.mp, maxMp: rt.growth.maxMp } : undefined;
      },
    });
  }

  /** (G11.2) ปาร์ตี้ (บริการกลาง ../party/) */
  private party?: PartyRoomHandle;

  /** ตรวจตัวเลือกและโหลดตัวละครก่อนให้ที่นั่ง (กติกาเดียวกับทุ่ง) ผลเก็บใน client.auth */
  override async onAuth(_client: Client, options: unknown): Promise<TownAuth> {
    const check = checkJoinOptions(options);
    if (!check.ok) throw new ServerError(ErrorCode.AUTH_FAILED, check.reason);
    const { name } = check.value;
    const { playerKey, mageTrial, archerTrial, assassinTrial, clericTrial } = playtestIdentity(check.value.playerKey, options);
    const ticket = readTransferTicket(options);
    let progress = await getServices().save.loadOrCreatePlayer(playerKey, name);
    const released = await admitToMap({ playerId: progress.playerId, mapId: TOWN_MAP_ID, roomId: this.roomId, ticketId: ticket, now: this.readClock() });
    // ห้องเก่าเพิ่งปล่อยตัวละคร (บันทึกที่ค้างเสร็จแล้ว): อ่านค่าล่าสุดอีกครั้ง
    if (released) progress = await getServices().save.loadOrCreatePlayer(playerKey, name);
    // (G4.35) เหมือนทุ่ง: ตัวละครที่ยังอยู่ในห้องนี้ไม่ตรวจคืนแต้มซ้ำ
    const growth=await (this.runtimeByPlayerId(progress.playerId) ? loadGrowthFor(progress.playerId) : loadEntryGrowth(progress.playerId, progress.level, "TownRoom")),job=noviceClassOf(growth.jobId);
    return { progress, ticket, clericTrial: noviceModeOn() ? job==="cleric" : !!clericTrial, assassinTrial: noviceModeOn() ? job==="assassin" : !!assassinTrial, mageTrial:noviceModeOn()?(job==="mage"||job==="cleric"):mageTrial, archerTrial:noviceModeOn()?job==="archer":archerTrial, growth, equipped: await loadEquipped(getServices(), progress.playerId), spot: await loadLastSpot(progress.playerId, TOWN_MAP_ID), vitals: await loadLastVitals(progress.playerId) };
  }

  override async onJoin(client: Client) {
    const { progress, ticket, growth, equipped, mageTrial, archerTrial, assassinTrial, clericTrial, spot, vitals } = client.auth as TownAuth;
    this.now = this.readClock();
    // ตรวจซ้ำ (ระหว่าง onAuth กับตอนนี้อาจมีห้องอื่นรับตัวละครไป) · จากบรรทัดนี้ถึง sit ห้ามมี await
    // Preserve transfer points and returning players' existing map.
    const firstVisit = !ticket && !!getServices().tutorial &&
      (await worldStore().getLastMap(progress.playerId)) === null;
    assertNotElsewhere(progress.playerId, this.roomId);
    const existing = this.runtimeByPlayerId(progress.playerId);
    let rt: TownRuntime;
    if (existing) {
      // ตัวละครเดียวกันอยู่สองที่ในห้องเดียวไม่ได้: ในห้องมีตัวละครนี้ตัวเดียวเสมอ
      // หลุดแล้วเปิดหน้าใหม่ภายในเวลารอ: รับตำแหน่งเดิม ไม่ใช้ตั๋ว (ตั๋วยังอยู่ให้ใช้ที่อื่นได้)
      // (G18.26 แชมป์) หน้าเก่ายังต่ออยู่: หน้าใหม่รับช่วงแบบเดียวกัน ไม่โหลดจากบันทึกใหม่ แล้วตัดหน้าเก่าด้วย CLOSE_CODE_MOVED (ทางเดียวกับ releasePlayer)
      const live = existing.state.disconnected ? undefined : this.clients.getById(existing.sessionId);
      rt = this.takeOver(existing, client.sessionId);
      live?.leave(CLOSE_CODE_MOVED);
    } else {
      rt = this.createRuntime(client.sessionId, progress, ticket, growth, firstVisit, spot);
      rt.state.mageTrial = mageTrial;
      rt.state.soulBinder = growth.jobId === "soul-binder";
    rt.state.clericTrial = clericTrial;
      rt.state.starterOutfit = noviceModeOn();
      rt.state.novice = rt.state.starterOutfit && noviceClassOf(growth.jobId) === "novice";
      rt.state.archerTrial = archerTrial;
      rt.state.assassinTrial = assassinTrial;
      loadFashion(rt.state,rt.playerId);
      syncGear(rt.state.gear, equipped, equipmentClassOf(rt.state), rt.state.forgeLevels);
      rt.growth.configureTrial(rangedTrial(rt.state),!!rt.state.archerTrial,assassinTrial,clericTrial);
      syncGearBonus(rt.state, rt.growth, true);
      // (G4.20 G4.21 ทีม H) HP สูงสุดสูตรเดียวกับห้องทุ่งเสมอ: นับหัวใจเหล็ก · สวิตช์ค่าพลังเปิด = นับ VIT และอาชีพด้วย
      rt.state.hp = rt.state.maxHp = seatCombatStats(rt.growth, rt.state.level).maxHp;
      // (G4.62 เจ้าของสั่ง 2 ม.ค. 2027) เข้าเมืองด้วยเลือดและมานาเท่าที่มี แล้วค่อย ๆ ฟื้น (town-rest.ts)
      if (vitals) {
        rt.state.hp = clamp(vitals.hp, 1, rt.state.maxHp);
        rt.growth.refreshNoviceMp(rt.state.level);
        rt.growth.mp = clamp(vitals.mp, 0, rt.growth.maxMp);
      }
    }
    this.runtimes.set(rt.sessionId, rt);
    rt.state.guild = guildNameOf(rt.playerId); // (G11.85) ก่อนสถานะแรก
    this.state.players.set(rt.sessionId, rt.state);
    // (G18.73) สวิตช์ UPCLASS_OWNER_FIELDS: ช่องส่วนตัวของตัวเองอยู่ในมุมมองก่อนสถานะแรก
    this.own.show(client, rt.state);
    this.takeSeat(rt.playerId);
    if (!existing) this.exits.arm(rt.playerId, rt.state);
    // รับช่วงตัวละครตอนมีตั๋วค้าง: หน้าใหม่ต้องได้ตั๋วเดิม (ตัวใหม่ไม่มีตั๋วค้าง เพราะออกแล้ว forget)
    const pending = this.exits.pendingTransfer(rt.playerId, this.now);
    if (pending) client.send(S2C.transfer, pending);
    sendGrowth(client, rt.growth, rt.state.level);
    const boosts = getServices().boosts;
    if (boosts) client.send("boostState", boosts.join(rt.playerId, client.sessionId));
    const mailbox = getServices().mailbox;
    if (mailbox) client.send("mailboxState", mailbox.summary(rt.playerId));
    if (getServices().market) client.send("marketState", getServices().market!.act(rt.playerId, { action: "list" }));
    sendBattlePass(client,rt.playerId);
    sendOnline(client);
    await this.sendInventory(client, rt.playerId);
    await sendHotbar(client, rt.playerId); // (G2.26)
    await sendVisitedMaps(client, rt.playerId, TOWN_MAP_ID);
    await sendQuestSnapshot(client, rt.playerId, "TownRoom", TOWN_MAP_ID);
    await sendNameRequired(client, rt.playerId, "TownRoom");
    if (!existing) await this.spots.arrive(spotOf(rt));
  }

  /** ยาใช้ในเมืองไม่ได้ · (G7.175) ใบวาปกลับเมือง: อยู่ในเมืองแล้ว ไม่เสียใบ */
  private async handleUseItem(client: Client, raw: unknown) {
    const rt = this.runtimes.get(client.sessionId);
    const { requestId, itemTypeId } = (raw && typeof raw === "object" ? raw : {}) as { requestId?: unknown; itemTypeId?: unknown };
    if (!rt || (itemTypeId !== ITEM.townScroll && !isExpansionItem(itemTypeId)) || !isRequestId(requestId)) return this.reject(client, requestIdOf(raw), "not-here");
    try {
      if (isExpansionItem(itemTypeId)) {
        const items = getServices().items;
        if (!items) return this.reject(client, requestId, "item-unavailable");
        const outcome = rt.state.hp <= 0 ? "dead" : await items.use({requestId, playerId:rt.playerId, itemTypeId, healed:0, hpAfter:rt.state.hp, readyAt:0});
        const inventory = await this.inventoryOf(rt.playerId);
        client.send(S2C.useItemResult, {requestId,itemTypeId,ok:typeof outcome!=="string",...(typeof outcome==="string"?{reason:outcome}:{}),healed:0,hpAfter:rt.state.hp,readyAt:0,inventory} satisfies UseItemResult);
        return;
      }
      client.send(S2C.useItemResult, {
        requestId, itemTypeId, ok: false, reason: "in-town", healed: 0, hpAfter: rt.state.hp, readyAt: 0, inventory: await this.inventoryOf(rt.playerId),
      } satisfies UseItemResult);
    } catch (err) {
      console.error("[TownRoom] อ่านกระเป๋าไม่สำเร็จ", err);
      this.reject(client, requestId, "save-error");
    }
  }

  /** (G8.18) วาร์ปจากหน้าแผนที่โลก: เสียเหรียญแล้วได้ตั๋วย้ายแมพ */
  private async handleWarp(client: Client, raw: unknown) {
    const rt = this.runtimes.get(client.sessionId);
    if (!rt) return;
    const { result, transfer } = await performWarp({ raw, playerId: rt.playerId, alive: rt.state.hp > 0, exits: this.exits, now: this.readClock(), calmLeftMs:()=>this.party?.duelOf(rt.sessionId)?1000:0,
      onRefund: () => { if (this.runtimeByPlayerId(rt.playerId)) void this.sendInventory(this.holderOf(rt.playerId, client), rt.playerId); } });
    client.send(S2C.warpResult, result);
    if (!transfer) return;
    rt.bout?.hold();
    rt.move = { x: 0, y: 0 };
    rt.dash.stop(rt.state, this.now);
    client.send(S2C.transfer, transfer);
  }

  override onDrop(client: Client) {
    const rt = this.runtimes.get(client.sessionId);
    if (!rt) return;
    void this.spots.save(spotOf(rt)); // (G1.30)
    getServices().boosts?.pause(rt.playerId, rt.sessionId);
    rt.state.disconnected = true;
    rt.move = { x: 0, y: 0 };
    const reconnection = this.allowReconnection(client, this.cfg.reconnectWindowSeconds);
    // ห้องกำลังปิด: promise ล้มทันที ต้องรับไว้ (เหมือนทุ่ง)
    reconnection.catch(() => {});
    rt.reconnection = reconnection;
  }

  override async onReconnect(client: Client) {
    const rt = this.runtimes.get(client.sessionId);
    if (!rt) return;
    rt.state.disconnected = false;
    rt.state.pageClosed = false;
    rt.reconnection = null;
    this.own.show(client, rt.state);
    // หลุดตอนได้ตั๋วพอดี: ส่งตั๋วเดิมซ้ำ (ยังไม่หมดอายุ)
    const pending = this.exits.pendingTransfer(rt.playerId, this.readClock());
    if (pending) client.send(S2C.transfer, pending);
    sendGrowth(client, rt.growth, rt.state.level);
    const boosts = getServices().boosts;
    if (boosts) client.send("boostState", boosts.join(rt.playerId, client.sessionId));
    const mailbox = getServices().mailbox;
    if (mailbox) client.send("mailboxState", mailbox.summary(rt.playerId));
    if (getServices().market) client.send("marketState", getServices().market!.act(rt.playerId, { action: "list" }));
    sendBattlePass(client,rt.playerId);
    sendOnline(client);
    await this.sendInventory(client, rt.playerId);
    await sendHotbar(client, rt.playerId); // (G2.26)
    await sendVisitedMaps(client, rt.playerId, TOWN_MAP_ID);
    await sendQuestSnapshot(client, rt.playerId, "TownRoom", TOWN_MAP_ID);
    await sendNameRequired(client, rt.playerId, "TownRoom");
  }

  override onLeave(client: Client) {
    this.own.leave(client.sessionId);
    const rt = this.runtimes.get(client.sessionId);
    if (!rt) return;
    this.removeRuntime(rt);
    // คุยที่ยังบันทึกภารกิจไม่เสร็จ: ห้องถัดไปรอก่อนส่งภารกิจ · ปิดห้องก็รอ
    getPresence().stand(rt.playerId, this.roomId, this.departing.track(rt.playerId, this.settleLeaving(rt)));
  }

  /**
   * ปิดห้อง (รวมปิดเซิร์ฟเวอร์): รอภารกิจที่กำลังบันทึกของทุกคนก่อน เซิร์ฟเวอร์จึงปิดไฟล์บันทึกหลังงานเสร็จ
   * ตอนนี้ทุกคนผ่าน onLeave แล้ว (ห้องกำลังปิด Colyseus ไม่รอต่อใหม่) งานทั้งหมดจึงอยู่ใน departing
   */
  override async onDispose() {
    this.chat?.detach();
    this.party?.detach();
    getPresence().standRoom(this.roomId);
    await waitAtMost(this.departing.all(), SETTLE_WAIT_MS, `[TownRoom ${this.roomId}] ปิดห้อง`);
  }

  /** ทดสอบเท่านั้น: เดินเวลาทีละ SERVER_TICK_MS เมื่อตั้ง manualClock */
  advance(ms: number) {
    const clock = this.cfg.manualClock;
    if (!clock) throw new Error("advance() ใช้ได้เมื่อตั้ง manualClock เท่านั้น");
    const steps = Math.max(1, Math.round(ms / SERVER_TICK_MS));
    for (let i = 0; i < steps; i++) {
      clock.t += SERVER_TICK_MS;
      this.step(SERVER_TICK_MS);
    }
  }

  // ---------- ผู้เล่นเข้า ออก ----------

  private readClock(): number {
    return this.cfg.manualClock ? this.cfg.manualClock.t : Date.now();
  }

  private spawnPoint(firstVisit: boolean): Point {
    const { layout, collision, playerSpawnJitter: j } = this.cfg;
    const r = PLAYER.bodyRadius;
    const clerk = firstVisit && NPC_BY_ID.get("guild-clerk");
    if (clerk) {
      const at = nearestFree(collision, clerk.x - 111 + randomBetween(this.rng, -8, 8),
        clerk.y + 42 + randomBetween(this.rng, -12, 12), r);
      if (distance(at, clerk) <= TALK_RANGE) return at;
    }
    const x = clamp(layout.spawn.x + randomBetween(this.rng, -j, j), r, collision.width - r);
    const y = clamp(layout.spawn.y + randomBetween(this.rng, -j, j), r, collision.height - r);
    return nearestFree(collision, x, y, r);
  }

  private createRuntime(sessionId: string, progress: PlayerProgress, ticket: string | null, growth: EntryGrowth, firstVisit: boolean, spot: Point | null): TownRuntime {
    const st = new PlayerState();
    st.jobLevel = growth.jobLevel;
    st.id = progress.playerId;
    st.name = progress.name;
    st.appearance = progress.appearance ?? "";
    st.level = progress.level;
    st.exp = progress.exp;
    st.expToNext = expToNextLevel(progress.level);
    st.maxHp = playerMaxHp(progress.level);
    st.hp = st.maxHp;
    const arrival = placeArrival({
      ticketId: ticket,
      playerId: progress.playerId,
      mapId: TOWN_MAP_ID,
      now: this.now,
      world: this.cfg.collision,
      radius: PLAYER.bodyRadius,
      desk: this.desk,
    });
    this.lastRedeem.set(progress.playerId, arrival.result);
    // (G1.30) ตั๋วจากประตูก่อน · ไม่มีตั๋ว = ยืนที่เดิม · ไม่เคยจด = จุดเกิด
    const at = arrival.at ?? (spot ? standAt(this.cfg.collision, spot, this.cfg.layout) : this.spawnPoint(firstVisit));
    st.x = at.x;
    st.y = at.y;
    return {
      sessionId, playerId: progress.playerId, state: st, move: { x: 0, y: 0 }, reconnection: null, answers: new Map(), dash: new DashMotor(),
      saves: Promise.resolve(), sales: new Map(), locks: new Map(), carts: new Map(), buybacks: new Map(), buys: new Map(), buyCarts: new Map(), brews: new Map(), forges: new Map(), equips: new Map(),
      stores: new Map(), gearReads: new GearReads(), growth: new GrowthSeat(growth, progress.level),
    };
  }

  private takeOver(old: TownRuntime, sessionId: string): TownRuntime {
    const st = new PlayerState();
    const o = old.state;
    st.id = o.id;
    st.mageTrial = o.mageTrial;
    st.novice = o.novice;
    st.starterOutfit = o.starterOutfit;
    st.archerTrial = o.archerTrial;
    st.assassinTrial = o.assassinTrial;
    st.soulBinder = o.soulBinder;
    st.clericTrial = o.clericTrial;
    st.name = o.name;
    st.appearance = o.appearance;
    st.x = o.x;
    st.y = o.y;
    st.facing = o.facing;
    st.hp = o.hp;
    st.maxHp = o.maxHp;
    st.level = o.level;
    st.exp = o.exp;
    st.expToNext = o.expToNext;
    // (ลูกทีม ก) เปิดหน้าใหม่แล้วคูลดาวน์ Dash ไม่เริ่มนับใหม่
    st.dashUntil = o.dashUntil;
    st.dashReadyAt = o.dashReadyAt;
    st.jobLevel = o.jobLevel;
    copyGear(o, st);
    const pending = old.reconnection;
    this.runtimes.delete(old.sessionId);
    this.state.players.delete(old.sessionId);
    pending?.reject(new Error("taken-over"));
    return { ...old, sessionId, state: st, move: { x: 0, y: 0 }, reconnection: null, bout: undefined };
  }

  /** ลงทะเบียนว่าตัวละครอยู่ห้องนี้ (ห้องอื่นสั่งปล่อยได้เมื่อผู้เล่นถือตั๋วย้ายออกจากที่นี่) */
  private takeSeat(playerId: string) {
    getPresence().sit({
      playerId,
      mapId: TOWN_MAP_ID,
      roomId: this.roomId,
      roomName: this.roomName,
      release: () => this.releasePlayer(playerId),
    });
  }

  /** (G1.30) ออกจากห้อง: จดจุดยืนครั้งสุดท้าย แล้วรองานที่ค้างของคนนี้ */
  private settleLeaving(rt: TownRuntime): Promise<void> {
    const spot = this.spots.leave(spotOf(rt));
    return Promise.all([spot, settleAnswers(rt)]).then(() => {});
  }

  /** ผู้เล่นเข้าห้องอื่นด้วยตั๋ว: เอาตัวละครออก ปิดที่นั่งรอต่อใหม่ ตัดหน้าเก่า (เมืองไม่มีบันทึกค้าง) */
  private async releasePlayer(playerId: string): Promise<void> {
    const rt = this.runtimeByPlayerId(playerId);
    getPresence().stand(playerId, this.roomId);
    if (!rt) return;
    const client = this.clients.getById(rt.sessionId);
    const pending = rt.reconnection;
    this.removeRuntime(rt);
    pending?.reject(new Error("moved"));
    client?.leave(CLOSE_CODE_MOVED);
    await this.departing.track(playerId, this.settleLeaving(rt));
  }

  private removeRuntime(rt: TownRuntime) {
    this.runtimes.delete(rt.sessionId);
    getServices().boosts?.pause(rt.playerId, rt.sessionId);
    this.state.players.delete(rt.sessionId);
    this.exits.forget(rt.playerId);
    this.gateShort?.forget(rt.playerId);
  }

  private runtimeByPlayerId(playerId: string): TownRuntime | undefined {
    for (const rt of this.runtimes.values()) if (rt.playerId === playerId) return rt;
    return undefined;
  }

  /** (แชมป์ 16 ธ.ค. G1.2) C2S.chooseName · สำเร็จแล้วเปลี่ยนชื่อบนหัวทันที (ตัวละครที่ยังอยู่ในห้อง) */
  private handleName(client: Client, raw: unknown) {
    const rt = this.runtimes.get(client.sessionId);
    if (!rt) return;
    const playerId = rt.playerId;
    void handleChooseName(client, raw, playerId, {
      reject: (requestId, reason) => this.reject(client, requestId, reason),
      applyName: (name, appearance) => {
        const now = this.runtimeByPlayerId(playerId);
        if (now) {
          now.state.name = name;
          now.state.appearance = appearance ?? "";
        }
      },
    }, "TownRoom");
  }

  /** (G1.41) C2S.remakeCharacter · การ์ดเปลี่ยนชื่อและสีผม (naming/remake-messages.ts) */
  private handleRemake(client: Client, raw: unknown) {
    const rt = this.runtimes.get(client.sessionId);
    if (!rt) return;
    const { playerId } = rt;
    void handleRemakeCharacter(client, raw, playerId, {
      blocked: () => {
        const busy = this.party?.busyWith(rt.sessionId);
        return this.exits.isFrozen(playerId, this.readClock()) ? "transferring" : rt.state.hp <= 0 ? "dead"
          : busy ? (busy === "duel" ? "duel" : "trading") : undefined;
      },
      reject: (requestId, reason) => this.reject(client, requestId, reason),
      state: () => this.runtimeByPlayerId(playerId)?.state,
      refreshBag: () => this.sendInventory(this.holderOf(playerId, client), playerId),
    }, "TownRoom");
  }

  private async sendInventory(client: Client, playerId: string) {
    try {
      client.send(S2C.inventory, await this.inventoryOf(playerId));
    } catch (err) {
      console.error("[TownRoom] อ่านกระเป๋าไม่สำเร็จ", err);
    }
  }

  /**
   * (G18.26 แชมป์) หน้าที่ถือตัวละครนี้อยู่ตอนนี้: ระหว่างรอบันทึก หน้าที่ขอไว้อาจถูกหน้าใหม่รับช่วงไปแล้ว
   * กระเป๋าหลังงานเสร็จจึงส่งให้หน้าปัจจุบัน (ผลของคำขอยังส่งให้หน้าที่ขอ) · ตัวละครไม่อยู่ห้องนี้แล้วหรือหลุดอยู่ = หน้าที่ขอ
   */
  private holderOf(playerId: string, asked: Client): Client {
    const rt = this.runtimeByPlayerId(playerId);
    return (rt && this.clients.getById(rt.sessionId)) ?? asked;
  }

  private reject(client: Client, requestId: string | undefined, reason: string) {
    client.send(S2C.rejected, rejection(requestId, reason));
  }

  // ---------- ข้อความจากเครื่องผู้เล่น ----------

  private handleInput(client: Client, raw: unknown) {
    const rt = this.runtimes.get(client.sessionId);
    const msg = parseInput(raw);
    if (!rt || !msg || rt.state.disconnected) return;
    rt.move = { x: msg.moveX, y: msg.moveY };
  }

  /** (ลูกทีม ก 13 ธ.ค.) Dash ในเมือง: ไม่ว่าง = ได้ตั๋วย้ายแมพแล้ว · กติกาทั้งหมดอยู่ใน rooms/dash.ts */
  private handleDash(client: Client, raw: unknown) {
    const rt = this.runtimes.get(client.sessionId);
    if (!rt || rt.state.disconnected) return;
    this.now = this.readClock();
    if (rt.bout) return rt.bout.dash(client, raw); // (G3.12) พุ่งตัดท่าที่กำลังตีหุ่น
    const outcome = rt.dash.request(rt.state, parseDash(raw), this.now, this.exits.isFrozen(rt.playerId, this.now));
    if (outcome !== "started" && outcome !== "resent") this.reject(client, dashSeqOf(raw), outcome);
  }

  /** (G3.12) ตีหุ่นวัดดาเมจ: ยืนในระยะของอาชีพเท่านั้น ที่อื่นในเมืองไม่มีการต่อสู้ */
  private handleAttack(client: Client, raw: unknown) {
    const rt = this.runtimes.get(client.sessionId);
    if (!rt) return;
    this.now = this.readClock();
    if (!this.party?.duelOf(rt.sessionId) && (!this.state.monsters.has(TOWN_DUMMY.id) || !nearDummy(rt.state, this.now))) return this.reject(client, requestIdOf(raw), "no-combat");
    this.combatOf(rt).attack(client, raw);
  }

  private combatOf(rt:TownRuntime):DummyBout {
    return rt.bout ??= new DummyBout(rt, {
      duelOf: sid=>this.party?.duelOf(sid),
      opponent: sid=>this.runtimes.get(sid)?.bout,
      dummy: TOWN_DUMMY,
      skillHit: (moveId, actionId) => {
        const quest = getServices().mainQuest;
        if (!quest) return;
        rt.saves = rt.saves.catch(() => {}).then(async () => {
          if (await quest.classPowerDummy(rt.playerId, moveId, actionId)) {
            const client = this.clients.getById(rt.sessionId);
            if (client) await sendMainQuest(client, rt.playerId);
          }
        }).catch(error => console.warn("class power dummy credit", error));
      },
      layout: this.cfg.layout,
      collision: this.cfg.collision,
      random: this.rng,
      ...(this.cfg.manualClock ? { manualClock: this.cfg.manualClock } : {}),
      exits: this.exits,
      clients: this.clients,
      show: (type, msg, by) => {
        const duel=this.party?.duelOf(by);
        const reach = { at: [duel || type === "soul:view" ? rt.state : TOWN_DUMMY], always: (sid: string) => sid === by || sid===duel?.rival.sid };
        const except = farFrom(this.clients, (sid) => this.runtimes.get(sid)?.state, this.cfg.layout, reach);
        const own = type === "soul:view" && this.clients.getById(by); // (G5.249) เจ้าของวาดจาก soul:state
        if (own) except.push(own);
        this.broadcast(type, msg, { except });
      },
    }, this.now);
  }

  private async handleMainQuestAction(client:Client,raw:unknown){
 const rt=this.runtimes.get(client.sessionId);if(!rt)return;
 rt.saves=rt.saves.catch(err=>console.error("[mainQuest] previous save",err)).then(async()=>{
 await handleMainQuest(client,raw,{playerId:rt.playerId,mapId:TOWN_MAP_ID,position:{x:rt.state.x,y:rt.state.y},frozen:this.exits.isFrozen(rt.playerId,this.readClock())});
 const tutorial=getServices().tutorial;
 if(tutorial){const p=await tutorial.progress(rt.playerId),up=p.level>rt.state.level;rt.state.level=p.level;rt.state.exp=p.exp;rt.state.expToNext=expToNextLevel(p.level);rt.growth.applyJob(applyJobExpGain(p.jobLevel,p.jobExp,0,rt.growth.jobId),rt.state);
 rt.state.maxHp=seatCombatStats(rt.growth,p.level).maxHp; /* (G10.44) สูตร HP ของ main (G4.20 G4.21) หลังอัปเดต Job */if(up)levelFill(rt.state,rt.growth);sendGrowth(client,rt.growth,p.level);}
 }).catch(err=>console.error("[mainQuest] action save",err));
 await rt.saves;
 }
  private async handleInteract(client: Client, raw: unknown) {
    const rt = this.runtimes.get(client.sessionId);
    if (!rt) return;
    const msg = parseInteract(raw);
    if (!msg) return this.reject(client, requestIdOf(raw), "bad-request");
    const first = !rt.answers.has(msg.requestId);
    if (first) {
      rt.answers.set(msg.requestId, this.answerInteract(rt, msg));
      if (rt.answers.size > ANSWER_MEMORY) rt.answers.delete(rt.answers.keys().next().value!);
    }
    const outcome = await rt.answers.get(msg.requestId)!;
    client.send(outcome.answer.type, outcome.answer.payload);
    if (first && outcome.quests) client.send(S2C.quest, outcome.quests);
    if (first && outcome.answer.type === S2C.interaction && (outcome.answer.payload as InteractionEvent).level30Gift === "given") await this.sendInventory(client, rt.playerId);
    if (first && outcome.answer.type === S2C.interaction && (outcome.answer.payload as InteractionEvent).storageIntro) {
      await this.sendInventory(client, rt.playerId);
      const mailbox = getServices().mailbox;
      if (mailbox) client.send("mailboxState",mailbox.summary(rt.playerId));
    }
    // Only an actual, range-checked successful shop interaction can finish the introduction.
    if (first && outcome.answer.type === S2C.interaction && (outcome.answer.payload as InteractionEvent).shop?.npcId === "potion-seller") {
      rt.saves = rt.saves.catch(err => console.error("[TownRoom] previous save", err)).then(() =>
        tutorialFact(client, rt.playerId, { kind: "open-shop", npcId: "potion-seller", key: msg.requestId }, "TownRoom", TOWN_MAP_ID));
      await rt.saves;
    }
  }

  /** ตัดสินคำขอคุยครั้งแรกของ requestId นี้ ตำแหน่งที่ใช้คือตำแหน่งบนเซิร์ฟเวอร์ตอนได้รับคำขอ */
  private async answerInteract(rt: TownRuntime, msg: InteractMessage): Promise<InteractOutcome> {
    const npc = NPC_BY_ID.get(msg.targetId);
    const refuse = (reason: string): InteractOutcome => ({
      answer: { type: S2C.rejected, payload: rejection(msg.requestId, reason) },
      quests: null,
    });
    if (!npc || npc.mapId !== TOWN_MAP_ID) return refuse("unknown-target");
    if (npc.role === "ambient") return refuse("not-interactive");
    if (npc.market ? !atWorldMarket(TOWN_MAP_ID,rt.state) : distance(rt.state, npc) > TALK_RANGE) return refuse("too-far");

    const event: InteractionEvent = { requestId: msg.requestId, targetId: npc.id, kind: npc.role, lines: [...npc.lines] };
    if (npc.id === LEVEL30_GIFT.npcId) {
      // (G10.84 เจ้าของสั่ง 31 ธ.ค.) เควสของขวัญ Lv 30: คุยครั้งนี้รับการ์ด คุยครั้งต่อไปเปิดร้านตามเดิม
      try {
        const gift = (await getServices().level30Gift?.claim(rt.playerId, rt.state.level)) ?? "none";
        if (gift !== "none") {
          event.level30Gift = gift;
          event.lines = [gift === "given" ? LEVEL30_GIFT_TEXT.given : LEVEL30_GIFT_TEXT.full];
        }
        if (gift === "given") return { answer: { type: S2C.interaction, payload: event }, quests: null };
      } catch (err) {
        console.error("[TownRoom] ให้ของขวัญ Lv 30 ไม่สำเร็จ", err);
        return refuse("save-error");
      }
    }
    if(npc.market){
      if(!getServices().market||rt.state.hp<=0||this.exits.isFrozen(rt.playerId,this.readClock()))return refuse("market-unavailable");
      event.market=true;
      return {answer:{type:S2C.interaction,payload:event},quests:null};
    }
    if (npc.shop) {
      event.kind = "shop";
      // (รอบ 10) สินค้า (ว่างจนเจ้าของกำหนด) และรายการซื้อคืนของผู้เล่นตอนเปิดร้าน
      // (ร้านยารอบ 2) ราคารับซื้อตามร้าน: แม่ค้าน้ำยารับเฉพาะยา
      event.shop = { npcId: npc.id, offers: sellOffersAt(npc.id), stock: shopStockOf(npc.id), buyback: await this.buybackOf(rt.playerId) };
      return { answer: { type: S2C.interaction, payload: event }, quests: null };
    }
    if (npc.storage) {
      // (คลัง N10) ของในคลังตอนคุย · อ่านไม่ได้ = คุยได้ตามปกติแต่ไม่มี storage (ไม่เปิดหน้าต่างคลังว่างที่ผิด)
      const introduced = await getServices().storage?.introduce(rt.playerId);
      if (introduced) {
        event.storageIntro = true;
      }
      const storage = await this.storageOf(rt.playerId);
      if (storage) event.storage = storage;
      return { answer: { type: S2C.interaction, payload: event }, quests: null };
    }
    if (npc.id === CLASS_TRAINER_ID) {
      // (G10.65 แชมป์) ครูนาเดีย: บทตามตัวเรา · Novice Lv 10 = นับเควสเลือกเส้นทางอาชีพ (ครั้งเดียว) แล้วปลดล็อกการเปลี่ยนอาชีพ
      // บันทึกไม่สำเร็จ = คุยได้ตามปกติแต่ไม่ปลดล็อก (ไม่มี classPath) คุยใหม่ครั้งหน้าลองนับใหม่
      const stage = trainerStage(rt.growth.jobId, rt.state.level);
      event.lines = [TRAINER_LINES[stage]];
      if (stage === "quest") {
        try {
          await recordClassPathTalk(rt.playerId);
          event.classPath = true;
        } catch (err) {
          console.error("[TownRoom] บันทึกเควสเลือกเส้นทางอาชีพไม่สำเร็จ", err);
        }
      }
      return { answer: { type: S2C.interaction, payload: event }, quests: null };
    }
    let quests: QuestEvent | null = null;
    if (npc.role === "talk") {
      try {
        let changed = false;
        for (const quest of questsForTalk(npc.id)) {
          // Opening the tutorial dialogue is not a quest completion.
          if (getServices().tutorial && quest.id === FIRST_STEPS_QUEST.id) continue;
          const r = await worldStore().advanceQuest({
            playerId: rt.playerId,
            questId: quest.id,
            eventId: talkEventId(npc.id),
            goal: quest.goal,
          });
          changed ||= r.changed;
        }
        if (changed) quests = await questSnapshot(rt.playerId);
      } catch (err) {
        // บันทึกภารกิจไม่สำเร็จ: ยังคุยได้ ภารกิจไม่นับ คุยครั้งหน้า (requestId ใหม่) ลองนับใหม่
        console.error("[TownRoom] บันทึกภารกิจไม่สำเร็จ", err);
      }
    }
    return { answer: { type: S2C.interaction, payload: event }, quests };
  }

  /** (G10.2 แชมป์) C2S.tutorialConfirm: กติกาทั้งหมดอยู่ใน tutorial/room-tutorial.ts · ตำแหน่งบนเซิร์ฟเวอร์ตอนได้รับคำขอ */
  private async handleTutorial(client: Client, raw: unknown) {
    const rt = this.runtimes.get(client.sessionId);
    if (!rt) return;
    await handleTutorialConfirm(client, raw, {
      playerId: rt.playerId,
      mapId: TOWN_MAP_ID,
      position: { x: rt.state.x, y: rt.state.y },
      frozen: this.exits.isFrozen(rt.playerId, this.readClock()),
      room: "TownRoom",
    });
    await sendMainQuest(client,rt.playerId);
    const tutorial=getServices().tutorial;
    if(tutorial){const p=await tutorial.progress(rt.playerId),up=p.level>rt.state.level;rt.state.level=p.level;rt.state.exp=p.exp;rt.state.expToNext=expToNextLevel(p.level);rt.growth.applyJob(applyJobExpGain(p.jobLevel,p.jobExp,0,rt.growth.jobId),rt.state);
      rt.state.maxHp=seatCombatStats(rt.growth,p.level).maxHp; /* (G10.44) สูตร HP ของ main (G4.20 G4.21) หลังอัปเดต Job */
      if(up)levelFill(rt.state,rt.growth);
      sendGrowth(client,rt.growth,p.level);
    }
  }

  /** (14 ธ.ค.) ลงแต้มสเตตัส/สกิล · กติกาทั้งหมดอยู่ใน growth/room-growth.ts */
  private async handleGrowth(kind: "stats" | "skills", client: Client, raw: unknown) {
    const rt = this.runtimes.get(client.sessionId);
    if (!rt) return;
    // (G5.92) Mage ลงแต้มในเมืองได้เหมือนอาชีพอื่น (เดิมปฏิเสธทุกคำขอ)
    if (kind === "skills" && rt.state.mageTrial && !rt.growth.clericTrial && refuseForeignMageSkill(client, raw)) return;
    await handleGrowthRequest(kind, client, rt.growth, raw, {
      playerId: rt.playerId,
      level: rt.state.level,
      frozen: this.exits.isFrozen(rt.playerId, this.readClock()),
      room: "TownRoom",
    });
    // (G4.20 G4.21 ทีม H) หัวใจเหล็ก รีเซ็ต และ VIT (สวิตช์ค่าพลังเปิด) เปลี่ยน HP สูงสุด: HP ปัจจุบันเพิ่มเท่าที่สูงสุดเพิ่ม เหมือนห้องทุ่ง
    const p = rt.state;
    const max = seatCombatStats(rt.growth, p.level).maxHp;
    if (p.hp > 0) p.hp = Math.min(max, p.hp + Math.max(0, max - p.maxHp));
    p.maxHp = max;
  }

  /** (G4.8 แชมป์ ทีม H) รีเซ็ตแต้มสกิลทั้งหมด · กติกาใน growth/skill-reset.ts · ในเมืองไม่มีท่าที่ค้าง (busy เสมอ false) */
  /** (G4.41) ยืนใกล้ครูนาเดียพอจะรีเซ็ตแต้มสกิล */
  private atTrainer(at: Point): boolean {
    return atClassTrainer(TOWN_MAP_ID, at);
  }

  private handleResetSkills(client: Client, raw: unknown): void {
    const rt = this.runtimes.get(client.sessionId);
    if (!rt) return;
    rt.growth.classWork = rt.growth.classWork.then(() => resetSkillPoints(client, rt.growth, rt.state, raw, {
      playerId: rt.playerId, frozen: this.exits.isFrozen(rt.playerId, this.readClock()), busy: false, room: "TownRoom",
      atTrainer: this.atTrainer(rt.state),
      maxHp: () => seatCombatStats(rt.growth, rt.state.level).maxHp,
      refreshBag: () => this.sendInventory(this.holderOf(rt.playerId, client), rt.playerId),
    })).catch((err) => console.error("[TownRoom] skill reset failed", err));
  }

  private handleClassChange(client:Client,raw:unknown):void {
    const rt=this.runtimes.get(client.sessionId);if(!rt)return;
    rt.growth.classWork=rt.growth.classWork.then(()=>changeFirstClass(client,rt.growth,rt.state,raw,{
      playerId:rt.playerId,frozen:this.exits.isFrozen(rt.playerId,this.readClock()),busy:false,
      refreshGear:()=>this.sendInventory(this.holderOf(rt.playerId,client),rt.playerId),
    })).catch(err=>console.error("[TownRoom] class change failed",err));
  }

  private async handleSell(client: Client, raw: unknown) {
    const rt = this.runtimes.get(client.sessionId);
    if (!rt) return;
    const requestId = typeof raw === "object" && raw !== null ? (raw as { requestId?: unknown }).requestId : undefined;
    if (!isRequestId(requestId)) return this.reject(client, requestIdOf(raw), "bad-request");
    const shop = getServices().shop;
    if (!shop) return this.reject(client, requestId, "shop-unavailable");
    let job = rt.sales.get(requestId);
    if (!job) {
      // ถือตั๋วอยู่ (ยืนรอเปลี่ยนห้อง): ไม่รับคำขอขายใหม่ เหมือนตีและเก็บของในทุ่ง (คำขอที่ตอบไปแล้วยังได้ผลเดิม)
      if (this.exits.isFrozen(rt.playerId, this.readClock())) return this.reject(client, requestId, REJECT_TRANSFERRING);
      const fresh = this.answerSell(rt, shop, raw as Record<string, unknown>, requestId);
      job = fresh;
      rt.sales.set(requestId, fresh);
      if (rt.sales.size > ANSWER_MEMORY) rt.sales.delete(rt.sales.keys().next().value!);
      fresh.catch(() => {
        if (rt.sales.get(requestId) === fresh) rt.sales.delete(requestId);
      });
    }
    try {
      const decision = await job;
      const inventory = await this.inventoryOf(rt.playerId);
      const buyback = await shop.listBuyback(rt.playerId);
      client.send(S2C.sellResult, { ...decision, inventory, buyback } satisfies SellResult);
      if (decision.ok) this.holderOf(rt.playerId, client).send(S2C.inventory, inventory);
      if (decision.ok) await tutorialFact(this.holderOf(rt.playerId, client), rt.playerId, { kind: "sell", itemTypeId: decision.itemTypeId, qty: decision.qty, key: requestId }, "TownRoom", TOWN_MAP_ID);
    } catch (err) {
      console.error("[TownRoom] ขายไม่สำเร็จ (ระบบบันทึก)", err);
      this.reject(client, requestId, "save-error");
    }
  }

  /**
   * (รอบ 10) ล็อก ตะกร้าขาย ซื้อคืน: requestId ผิดรูป = bad-request · ไม่มีร้าน = shop-unavailable
   * คำขอที่ยังไม่เคยเห็นตอนถือตั๋ว = transferring · requestId เดิมระหว่างทำหรือหลังเสร็จ = ผลเดิม (งานเดียวกัน)
   * ตอบพร้อมกระเป๋าและรายการซื้อคืนปัจจุบัน · สำเร็จส่ง S2C.inventory ตาม · บันทึกพัง = save-error (ลืมงาน ส่งซ้ำได้)
   */
  private async handleShopJob<D extends { ok: boolean }>(
    client: Client,
    raw: unknown,
    label: string,
    jobsOf: (rt: TownRuntime) => Map<string, Promise<D>>,
    decide: (rt: TownRuntime, shop: ShopService, raw: Record<string, unknown>, requestId: string) => Promise<D>,
    reply: (client: Client, decision: D, inventory: InventorySnapshot, buyback: BuybackEntry[]) => void,
    /** (G10.2) สำเร็จแล้วนับบทสอนอะไร */
    facts?: (decision: D, requestId: string) => TutorialFact[],
  ) {
    const rt = this.runtimes.get(client.sessionId);
    if (!rt) return;
    const requestId = typeof raw === "object" && raw !== null ? (raw as { requestId?: unknown }).requestId : undefined;
    if (!isRequestId(requestId)) return this.reject(client, requestIdOf(raw), "bad-request");
    const shop = getServices().shop;
    if (!shop) return this.reject(client, requestId, "shop-unavailable");
    const jobs = jobsOf(rt);
    let job = jobs.get(requestId);
    if (!job) {
      if (this.exits.isFrozen(rt.playerId, this.readClock())) return this.reject(client, requestId, REJECT_TRANSFERRING);
      const fresh = decide(rt, shop, raw as Record<string, unknown>, requestId);
      job = fresh;
      jobs.set(requestId, fresh);
      if (jobs.size > ANSWER_MEMORY) jobs.delete(jobs.keys().next().value!);
      fresh.catch(() => {
        if (jobs.get(requestId) === fresh) jobs.delete(requestId);
      });
    }
    try {
      const decision = await job;
      const inventory = await this.inventoryOf(rt.playerId);
      const buyback = await shop.listBuyback(rt.playerId);
      reply(client, decision, inventory, buyback);
      if (decision.ok) this.holderOf(rt.playerId, client).send(S2C.inventory, inventory);
      if (decision.ok && facts) for (const fact of facts(decision, requestId)) await tutorialFact(this.holderOf(rt.playerId, client), rt.playerId, fact, "TownRoom", TOWN_MAP_ID);
      if(decision.ok)await sendForgeCount(this.holderOf(rt.playerId,client),rt.playerId);
    } catch (err) {
      console.error(`[TownRoom] ${label}ไม่สำเร็จ (ระบบบันทึก)`, err);
      this.reject(client, requestId, "save-error");
    }
  }

  /** (รอบ 10) ล็อก/ปลดล็อก · ไม่ต้องอยู่ใกล้ร้าน (ทำจากหน้าต่างกระเป๋า) */
  private async answerLock(rt: TownRuntime, shop: ShopService, raw: Record<string, unknown>, requestId: string): Promise<LockDecision> {
    const stackId = typeof raw.stackId === "string" ? raw.stackId.slice(0, 128) : "";
    const locked = raw.locked === true;
    const outcome = await shop.lock({ requestId, playerId: rt.playerId, stackId: raw.stackId, locked: raw.locked });
    return outcome === "ok" ? { requestId, ok: true, stackId, locked } : { requestId, ok: false, reason: outcome, stackId, locked };
  }

  /** (รอบ 10) ขายตะกร้า: ขายสำเร็จแล้ว = ผลเดิมก่อนตรวจอย่างอื่น → ร้าน → ระยะ → บรรทัดและของ (บริการร้าน + ฐานข้อมูล) */
  private async answerSellCart(rt: TownRuntime, shop: ShopService, raw: Record<string, unknown>, requestId: string): Promise<CartDecision> {
    const fail = (reason: SellCartFailReason, stackId?: string): CartDecision => {
      const d: CartDecision = { requestId, ok: false, reason, sold: [], coinsGained: 0 };
      if (stackId !== undefined) d.failedStackId = stackId;
      return d;
    };
    const done = (sale: CartSaleRecord): CartDecision => ({ requestId, ok: true, sold: sale.sold, coinsGained: sale.coinsGained });
    const stored = await shop.findCartSale(rt.playerId, requestId);
    if (stored) return done(stored);
    const npc = this.shopNear(rt, raw.npcId);
    if (typeof npc === "string") return fail(npc);
    const outcome = await shop.sellCart({ requestId, playerId: rt.playerId, npcId: npc.id, lines: raw.lines });
    return "sold" in outcome ? done(outcome) : fail(outcome.reason, outcome.stackId);
  }

  /** (รอบ 10) ซื้อคืน: ซื้อสำเร็จแล้ว = ผลเดิมก่อนตรวจอย่างอื่น → ร้าน → ระยะ → บรรทัด รายการ เงิน กระเป๋า */
  private async answerBuyback(rt: TownRuntime, shop: ShopService, raw: Record<string, unknown>, requestId: string): Promise<BuybackDecision> {
    const fail = (reason: BuybackFailReason, entryId?: string): BuybackDecision => {
      const d: BuybackDecision = { requestId, ok: false, reason, bought: [], coinsSpent: 0 };
      if (entryId !== undefined) d.failedEntryId = entryId;
      return d;
    };
    const done = (r: BuybackRecord): BuybackDecision => ({ requestId, ok: true, bought: r.bought, coinsSpent: r.coinsSpent });
    const stored = await shop.findBuyback(rt.playerId, requestId);
    if (stored) return done(stored);
    const npc = this.shopNear(rt, raw.npcId);
    if (typeof npc === "string") return fail(npc);
    const outcome = await shop.buyback({ requestId, playerId: rt.playerId, npcId: npc.id, lines: raw.lines });
    return "bought" in outcome ? done(outcome) : fail(outcome.reason, outcome.entryId);
  }

  /** (ร้านยา) ซื้อ: ไม่มีบริการ items = shop-unavailable · ที่เหลือผ่าน handleShopJob เหมือนซื้อคืน */
  private handleBuy(client: Client, raw: unknown) {
    const items = getServices().items;
    if (!items) return this.reject(client, requestIdOf(raw), "shop-unavailable");
    return this.handleShopJob(client, raw, "ซื้อ", (rt) => rt.buys, (rt, _shop, msg, id) => this.answerBuy(rt, items, msg, id),
      (c, d, inventory) => c.send(S2C.buyResult, { ...d, inventory } satisfies BuyResult), (d, id) => [{ kind: "buy", itemTypeId: d.itemTypeId, qty: d.qty, key: id }]);
  }

  /** (ร้านยา) ซื้อ: ซื้อสำเร็จแล้ว = ผลเดิมก่อนตรวจอย่างอื่น → ร้าน → ระยะ → สินค้า จำนวน เงิน กระเป๋า */
  private async answerBuy(rt: TownRuntime, items: ItemService, raw: Record<string, unknown>, requestId: string): Promise<BuyDecision> {
    const { itemTypeId, qty } = raw;
    const fail = (reason: BuyFailReason): BuyDecision => ({
      requestId,
      ok: false,
      reason,
      itemTypeId: typeof itemTypeId === "string" ? itemTypeId.slice(0, 64) : "",
      qty: typeof qty === "number" && Number.isFinite(qty) ? qty : 0,
      coinsSpent: 0,
    });
    const done = (r: BuyRecord): BuyDecision => ({ requestId, ok: true, itemTypeId: r.itemTypeId, qty: r.qty, coinsSpent: r.coinsSpent });
    const stored = await items.findBuy(rt.playerId, requestId);
    if (stored) return done(stored);
    const npc = this.shopNear(rt, raw.npcId);
    if (typeof npc === "string") return fail(npc);
    const outcome = await items.buy({ requestId, playerId: rt.playerId, npcId: npc.id, itemTypeId, qty });
    return typeof outcome === "string" ? fail(outcome) : done(outcome);
  }

  private handleBrew(client: Client, raw: unknown) {
    const items = getServices().items;
    if (!items) return this.reject(client, requestIdOf(raw), "shop-unavailable");
    return this.handleShopJob(client, raw, "ปรุงยา", (rt) => rt.brews, (rt, _shop, msg, id) => this.answerBrew(rt, items, msg, id),
      (c, d, inventory) => c.send(S2C.brewPotionResult, { ...d, inventory } satisfies BrewPotionResult));
  }

  private async answerBrew(rt: TownRuntime, items: ItemService, raw: Record<string, unknown>, requestId: string): Promise<BrewDecision> {
    const fail = (reason: BrewPotionFailReason): BrewDecision => ({ requestId, ok: false, reason, itemTypeId: "", qty: 0 });
    const stored = await items.findBrew(rt.playerId, requestId);
    if (stored) return { requestId, ok: true, ...stored };
    if (raw.npcId !== WORKSHOP_NPC) return fail("not-shop");
    const npc = this.shopNear(rt, raw.npcId);
    if (typeof npc === "string") return fail(npc);
    const outcome = await items.brew({ requestId, playerId: rt.playerId, npcId: npc.id, itemTypeId: raw.itemTypeId, qty: raw.qty });
    return typeof outcome === "string" ? fail(outcome) : { requestId, ok: true, ...outcome };
  }

  /** (ร้านยารอบ 2) ซื้อทั้งตะกร้า: ไม่มีบริการ items = shop-unavailable · ที่เหลือผ่าน handleShopJob เหมือนซื้อคืน */
  private handleBuyCart(client: Client, raw: unknown) {
    const items = getServices().items;
    if (!items) return this.reject(client, requestIdOf(raw), "shop-unavailable");
    return this.handleShopJob(client, raw, "ซื้อทั้งตะกร้า", (rt) => rt.buyCarts, (rt, _shop, msg, id) => this.answerBuyCart(rt, items, msg, id),
      (c, d, inventory) => c.send(S2C.buyCartResult, { ...d, inventory } satisfies BuyCartResult),
      (d, id) => d.bought.map((l, i) => ({ kind: "buy", itemTypeId: l.itemTypeId, qty: l.qty, key: `${id}:${i}` }) as const));
  }

  /** (ร้านยารอบ 2) ซื้อทั้งตะกร้า: สำเร็จแล้ว = ผลเดิมก่อนตรวจอย่างอื่น → ร้าน → ระยะ → บรรทัด เงิน กระเป๋า */
  private async answerBuyCart(rt: TownRuntime, items: ItemService, raw: Record<string, unknown>, requestId: string): Promise<BuyCartDecision> {
    const fail = (reason: BuyCartFailReason, itemTypeId?: string): BuyCartDecision => {
      const d: BuyCartDecision = { requestId, ok: false, reason, bought: [], coinsSpent: 0 };
      if (itemTypeId !== undefined) d.failedItemTypeId = itemTypeId;
      return d;
    };
    const done = (r: BuyCartRecord): BuyCartDecision => ({ requestId, ok: true, bought: r.bought, coinsSpent: r.coinsSpent });
    const stored = await items.findBuyCart(rt.playerId, requestId);
    if (stored) return done(stored);
    const npc = this.shopNear(rt, raw.npcId);
    if (typeof npc === "string") return fail(npc);
    const outcome = await items.buyCart({ requestId, playerId: rt.playerId, npcId: npc.id, lines: raw.lines });
    return "bought" in outcome ? done(outcome) : fail(outcome.reason, outcome.itemTypeId);
  }

  /**
   * (อุปกรณ์ขั้น B) C2S.equip / C2S.unequip: requestId ผิดรูป = bad-request · ไม่มีบริการ = item-unavailable · คำขอใหม่ตอนถือตั๋ว = transferring
   * requestId เดิมระหว่างทำหรือหลังเสร็จ = ผลเดิม · ตอบ S2C.equipResult พร้อมกระเป๋าและของที่สวม แล้วส่ง S2C.inventory เมื่อสำเร็จ
   * บันทึกพัง = save-error (ลืมงาน ส่งซ้ำได้)
   */
  private async handleEquip(client: Client, raw: unknown, kind: "equip" | "unequip") {
    const rt = this.runtimes.get(client.sessionId);
    if (!rt) return;
    const body = typeof raw === "object" && raw !== null ? (raw as { requestId?: unknown; stackId?: unknown; slot?: unknown }) : {};
    const requestId = body.requestId;
    if (!isRequestId(requestId)) return this.reject(client, requestIdOf(raw), "bad-request");
    const equipment = getServices().equipment;
    if (!equipment) return this.reject(client, requestId, "item-unavailable");
    let job = rt.equips.get(requestId);
    if (!job) {
      if (this.exits.isFrozen(rt.playerId, this.readClock())) return this.reject(client, requestId, REJECT_TRANSFERRING);
      const fresh = equipment.answer({ requestId, playerId: rt.playerId, role: equipmentClassOf(rt.state), kind, stackId: body.stackId, slot: body.slot, level: rt.state.level, dead: false, power: (worn) => seatGearPower(rt.state, rt.growth, worn) });
      job = fresh;
      rt.equips.set(requestId, fresh);
      if (rt.equips.size > ANSWER_MEMORY) rt.equips.delete(rt.equips.keys().next().value!);
      fresh.catch(() => {
        if (rt.equips.get(requestId) === fresh) rt.equips.delete(requestId);
      });
    }
    try {
      const decision = await job;
      const inventory = await this.inventoryOf(rt.playerId);
      client.send(S2C.equipResult, { ...decision, inventory } satisfies EquipResult);
      if (decision.ok) this.holderOf(rt.playerId, client).send(S2C.inventory, inventory);
      const worn = kind === "equip" && decision.ok ? inventory.equipped?.find((e) => e.slot === decision.slot) : undefined;
      if (worn) await tutorialFact(this.holderOf(rt.playerId, client), rt.playerId, { kind: "equip", itemTypeId: worn.itemTypeId }, "TownRoom", TOWN_MAP_ID);
    } catch (err) {
      console.error("[TownRoom] สวม/ถอดไม่สำเร็จ (ระบบบันทึก)", err);
      this.reject(client, requestId, "save-error");
    }
  }

  /**
   * (คลัง N10) C2S.storageDeposit / C2S.storageWithdraw: requestId ผิดรูป = bad-request · ไม่มีบริการ = storage-unavailable
   * คำขอใหม่ตอนถือตั๋ว = transferring · requestId เดิมระหว่างทำหรือหลังเสร็จ = ผลเดิม · ระยะวัดจากตำแหน่งบนเซิร์ฟเวอร์ตอนได้รับคำขอ
   * ตอบ S2C.storageResult พร้อมกระเป๋าและคลัง แล้วส่ง S2C.inventory เมื่อสำเร็จ · บันทึกพัง = save-error (ลืมงาน ส่งซ้ำได้)
   */
  private async handleStorage(client: Client, raw: unknown, kind: "deposit" | "withdraw" | "access") {
    const rt = this.runtimes.get(client.sessionId);
    if (!rt) return;
    const body = typeof raw === "object" && raw !== null ? (raw as Record<string, unknown>) : {};
    const requestId = body.requestId;
    if (!isRequestId(requestId)) return this.reject(client, requestIdOf(raw), "bad-request");
    const storage = getServices().storage;
    if (!storage) return this.reject(client, requestId, "storage-unavailable");
    let job = rt.stores.get(requestId);
    if (!job) {
      if (this.exits.isFrozen(rt.playerId, this.readClock())) return this.reject(client, requestId, REJECT_TRANSFERRING);
      const npc = typeof body.npcId === "string" ? NPC_BY_ID.get(body.npcId) : undefined;
      const place = !npc || npc.mapId !== TOWN_MAP_ID || !npc.storage ? "not-storage" : distance(rt.state, npc) > TALK_RANGE ? "too-far" : null;
      if(body.scope !== undefined && body.scope !== "character" && body.scope !== "account") return this.reject(client,requestId,"bad-request");
      const fresh = storage.answer({ requestId, playerId: rt.playerId, kind, stackId: body.stackId, slot: body.slot, qty: body.qty, place, scope:body.scope,action:body.action,expectedRevision:body.expectedRevision });
      job = fresh;
      rt.stores.set(requestId, fresh);
      if (rt.stores.size > ANSWER_MEMORY) rt.stores.delete(rt.stores.keys().next().value!);
      fresh.catch(() => {
        if (rt.stores.get(requestId) === fresh) rt.stores.delete(requestId);
      });
    }
    try {
      const decision = await job;
      const [inventory, contents] = await Promise.all([this.inventoryOf(rt.playerId), storage.snapshot(rt.playerId)]);
      client.send(S2C.storageResult, { ...decision, inventory, storage: contents } satisfies StorageResult);
      if (decision.ok) this.holderOf(rt.playerId, client).send(S2C.inventory, inventory);
    } catch (err) {
      console.error("[TownRoom] ฝาก/ถอนไม่สำเร็จ (ระบบบันทึก)", err);
      this.reject(client, requestId, "save-error");
    }
  }

  /** (คลัง N10) ของในคลังตอนคุยกับเจ้าหน้าที่ · ไม่มีบริการหรืออ่านไม่ได้ = undefined */
  private async storageOf(playerId: string): Promise<StorageSnapshot | undefined> {
    const storage = getServices().storage;
    if (!storage) return undefined;
    try {
      return await storage.snapshot(playerId);
    } catch (err) {
      console.error("[TownRoom] อ่านคลังไม่สำเร็จ", err);
      return undefined;
    }
  }

  /** ร้านในเมืองนี้ที่ผู้เล่นยืนในระยะคุย (ตำแหน่งบนเซิร์ฟเวอร์ตอนได้รับคำขอ) */
  private shopNear(rt: TownRuntime, npcId: unknown) {
    const npc = typeof npcId === "string" ? NPC_BY_ID.get(npcId) : undefined;
    if (!npc || npc.mapId !== TOWN_MAP_ID || !npc.shop) return "not-shop" as const;
    if (distance(rt.state, npc) > TALK_RANGE) return "too-far" as const;
    return npc;
  }

  /** รายการซื้อคืนตอนเปิดร้าน · อ่านไม่ได้ = ว่าง (ยังเปิดร้านได้ ขาย/ซื้อคืนครั้งถัดไปได้รายการจริง) */
  private async buybackOf(playerId: string): Promise<BuybackEntry[]> {
    const shop = getServices().shop;
    if (!shop) return [];
    try {
      return await shop.listBuyback(playerId);
    } catch (err) {
      console.error("[TownRoom] อ่านรายการซื้อคืนไม่สำเร็จ", err);
      return [];
    }
  }

  /**
   * ตัดสินการขาย: ขายสำเร็จแล้ว (requestId เดิม) = ผลเดิมก่อนตรวจอย่างอื่น
   * แล้วตรวจร้าน → ระยะ (ตำแหน่งบนเซิร์ฟเวอร์ตอนได้รับคำขอ) → ของกับจำนวน (บริการร้าน) → ของที่มี (ฐานข้อมูล)
   */
  private async answerSell(rt: TownRuntime, shop: ShopService, raw: Record<string, unknown>, requestId: string): Promise<SellDecision> {
    const { npcId, itemTypeId, qty } = raw;
    const fail = (reason: SellFailReason): SellDecision => ({
      requestId,
      ok: false,
      reason,
      itemTypeId: typeof itemTypeId === "string" ? itemTypeId.slice(0, 64) : "",
      qty: typeof qty === "number" && Number.isFinite(qty) ? qty : 0,
      coinsGained: 0,
    });
    const done = (sale: SaleRecord): SellDecision => ({
      requestId,
      ok: true,
      itemTypeId: sale.itemTypeId,
      qty: sale.qty,
      coinsGained: sale.coinsGained,
    });

    const stored = await shop.findSale(rt.playerId, requestId);
    if (stored) return done(stored);
    const npc = typeof npcId === "string" ? NPC_BY_ID.get(npcId) : undefined;
    if (!npc || npc.mapId !== TOWN_MAP_ID || !npc.shop) return fail("not-shop");
    if (distance(rt.state, npc) > TALK_RANGE) return fail("too-far");
    const outcome = await shop.sell({ requestId, playerId: rt.playerId, npcId: npc.id, itemTypeId, qty });
    return typeof outcome === "string" ? fail(outcome) : done(outcome);
  }

  /** (G7.16) กระเป๋าที่จะส่งให้เจ้าของ + ตั้ง PlayerState.gear ให้ทุกคนเห็นตาม equipped ล่าสุด · ออกจากห้องแล้ว = อ่านอย่างเดียว */
  private async inventoryOf(playerId: string): Promise<InventorySnapshot> {
    const rt = this.runtimeByPlayerId(playerId);
    if (!rt) return inventorySnapshot(getServices(), playerId);
    return rt.gearReads.snapshot(getServices(), playerId, () => this.runtimeByPlayerId(playerId)?.state).then(inventory => {
      const current = this.runtimeByPlayerId(playerId);
      if (current) syncGearBonus(current.state, current.growth);
      return inventory;
    });
  }

  // ---------- รอบเวลาของห้อง ----------

  private step(dtMs: number) {
    this.now = this.readClock();
    this.state.serverTime = this.now;
    const dt = dtMs / 1000;
    for (const rt of this.runtimes.values()) {
      try {
        if (!rt.bout && this.party?.duelOf(rt.sessionId)) this.combatOf(rt);
        if (rt.bout) rt.bout.tick(this.now, dt); // (G3.12) ตีหุ่นแล้ว: เดินด้วยกติกาของทุ่ง
        else this.updatePlayer(rt, dt);
        const duel = this.party?.duelOf(rt.sessionId);
        showDuel(rt.state, duel);
        townRest(rt, this.now, !!duel);
        // (14 ธ.ค.) ค่าเติบโตที่เปลี่ยนรอบนี้ ส่งให้เจ้าของไม่เกินรอบละครั้ง
        if (rt.growth.dirty) flushGrowth(this.clients.getById(rt.sessionId), rt.growth, rt.state.level);
      } catch (err) {
        // (G17.44) ผู้เล่นคนเดียวพัง: จดแล้วทำคนถัดไปต่อ · เทสต์ที่เดินนาฬิกาเองยังเห็นข้อผิดพลาด
        if (this.cfg.manualClock) throw err;
        logRoomError("TownRoom.step.player", err);
      }
    }
    this.spots.tick(this.now, [...this.runtimes.values()].map(spotOf)); // (G1.30) จุดยืนของคนที่ขยับ
  }

  /** (G17.44) ข้อผิดพลาดที่หลุดจากรอบคำนวณ ตัวจับเวลา หรือข้อความของห้องนี้ ต้องไม่ปิดเซิร์ฟเวอร์ */
  override onUncaughtException(error: Error, methodName: string) {
    roomUncaught("TownRoom", error, methodName);
  }

  private updatePlayer(rt: TownRuntime, dt: number) {
    const p = rt.state;
    if (p.disconnected) return;
    // ได้ตั๋วแล้ว: ยืนรอเปลี่ยนห้อง ไม่เดินออกจากวงจุดเชื่อม
    if (this.exits.isFrozen(rt.playerId, this.now)) return;
    const len = Math.hypot(rt.move.x, rt.move.y);
    // (ลูกทีม ก) กำลัง Dash: พุ่งแทนการเดินรอบนี้
    if (!rt.dash.step(this.cfg.collision, p, this.now) && len > 0) {
      const speed = PLAYER.walkSpeed;
      const next = moveBody(this.cfg.collision, p.x, p.y, (rt.move.x / len) * speed * dt, (rt.move.y / len) * speed * dt, PLAYER.bodyRadius);
      p.x = next.x;
      p.y = next.y;
      p.facing = Math.atan2(rt.move.y, rt.move.x);
    }
    const transfer = this.exits.update(rt.playerId, this.gateShort ? this.gateShort.seen(rt.playerId, p, len > 0) : p, this.now);
    if (transfer) {
      rt.move = { x: 0, y: 0 };
      rt.dash.stop(p, this.now);
      this.clients.getById(rt.sessionId)?.send(S2C.transfer, transfer);
    }
  }
}

/** รอคำขอคุยทุกอันที่ยังตัดสินไม่เสร็จ (บันทึกภารกิจ) ไม่ล้ม */
function settleAnswers(rt: TownRuntime): Promise<void> {
  return Promise.allSettled([
    rt.saves,
    ...rt.answers.values(),
    ...rt.sales.values(),
    ...rt.locks.values(),
    ...rt.carts.values(),
    ...rt.buybacks.values(),
    ...rt.buys.values(),
    ...rt.buyCarts.values(),
    ...rt.brews.values(), ...rt.forges.values(),
    ...rt.equips.values(),
    ...rt.stores.values(),
    rt.growth.settle(),
  ]).then(() => {});
}

function rejection(requestId: string | undefined, reason: string): RejectedEvent {
  const event: RejectedEvent = { reason };
  if (requestId !== undefined) event.requestId = requestId;
  return event;
}

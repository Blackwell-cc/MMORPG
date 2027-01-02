import { GuildStore, GuildLevelGiftFull } from "../guild/guild-store.ts";
import { GUILD_LEVEL_GIFT } from "@upclass/shared/guild.ts";
import { SqlitePartyStore } from "../party/party-store.ts";
import { isPairedBlade } from "@upclass/shared/data/assassin-pairs.ts";
import {rollForestQuality as rollExchange} from "@upclass/shared/data/meadow-quality.ts";
import { BoostLedger, GiftFull } from "./boost-ledger.ts";
import { BattlePassLedger } from "./battle-pass-ledger.ts";
import { marketCategory } from "@upclass/shared/market.ts";
import { DailyRewardLedger, DailyRewardFull } from "./daily-reward-ledger.ts";
import { MailboxLedger, MailBagFull, insertMail } from "./mailbox-ledger.ts";
import { MarketLedger } from "./market-ledger.ts";
import { boostOf } from "@upclass/shared/boosts.ts";
import { GIFT_CHEST_ITEMS } from "@upclass/shared/data/gift-chest.ts";
import { BagLedger } from "../bag/bag-ledger.ts";
import { bagRulesOf as boostRules } from "../shop/shop-service.ts";
import { GEAR_RECIPES } from "@upclass/shared/data/workshop.ts";
import { randomInt } from "node:crypto";
import { forgeStat, forgeStep, type ForgeMessage, type ForgeDecision, type ForgeFailure } from "@upclass/shared/data/forge.ts";
import {forgeMaterialIds} from "@upclass/shared/data/forge-materials.ts";
import {CLASS_POWER_ID,CLASS_POWER_TARGET} from "@upclass/shared/data/class-power-quest.ts";
import {FORGE_TUTORIAL_ID,FORGE_TUTORIAL_CREDIT,forgeTutorialEligible,forgeTutorialGear} from "@upclass/shared/data/forge-tutorial.ts";
// การบันทึกถาวรด้วย SQLite ที่มากับ Node (node:sqlite) เจ้าของไฟล์: ลูกทีม ข
// node:sqlite ทำงานแบบ synchronous ทุกรายการจึงจบในจังหวะเดียว ไม่มีคำขออื่นแทรกกลางรายการ
// ไฟล์เดียวใช้ได้กับเซิร์ฟเวอร์ตัวเดียวเท่านั้น หลายเครื่องพร้อมกันต้องรอตัว PostgreSQL (ราววง 4)
//
// การรอดิสก์ (13 ธ.ค. 2026): synchronous ทั้งหมด = ทุก COMMIT ที่ต้องรอดิสก์ (fsync) บล็อกเธรดเกมทุกห้องจนดิสก์ตอบ
// - ตัวละครใหม่ EXP ของ ภารกิจ: รอดิสก์ทุกรายการ (FULL) ตอบผู้เล่นแล้ว = ไฟดับก็ไม่หาย
// - แมพล่าสุดและจุดยืน (setLastMap ตอนเข้าห้อง · saveSpots): ไม่รอดิสก์ (NORMAL เฉพาะรายการนี้) เขียนลง WAL ในแคชของระบบแล้วไปต่อ
//   ถาวรเมื่อรายการ FULL ถัดไป (fsync ทั้งไฟล์ WAL รวมรายการก่อนหน้า) checkpoint หรือปิดไฟล์
//   โปรเซสตาย/ถูกฆ่า: ไม่หาย (อยู่ในแคชของระบบแล้ว) · ไฟดับ/Windows ล่มก่อนถาวร: ได้แมพล่าสุดก่อนหน้า
//   ไม่มีผลกับตัวละครซ้ำ (ทะเบียนห้องอยู่ในหน่วยความจำ เริ่มใหม่ว่าง) และไม่แตะของหรือ EXP (WAL ไม่เสียรูป เสียได้แค่รายการท้าย)
// - อ่านอย่างเดียว (โหลดตัวละครเดิม กระเป๋า ภารกิจ แมพล่าสุด) ไม่รอดิสก์
// ที่ยังรอดิสก์บนเธรดเกม: รายการ FULL ข้างบน และ checkpoint อัตโนมัติ (ทุก ~1000 หน้า WAL ทำในรายการที่ข้ามเกณฑ์ รายการไหนก็ได้)
import { FashionLedger } from "./fashion-ledger.ts";
import { isAppearance, appearanceFields } from "@upclass/shared/rules/appearance.ts";
import { randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { DatabaseSync, type SQLInputValue, type StatementSync } from "node:sqlite";
import {
  EQUIP_SLOTS,
  isEquipSlot,
  type BoughtBackLine,
  type BuybackEntry,
  type EquippedItem,
  type EquipSlot,
  type GrowthRecord,
  type ItemStack,
  type NameResult,
  type PickupResult,
  type PlayerProgress,
  type QuestRecord,
  type RemakeFailReason,
  type RemakeResult,
  type SaveStore,
  type SavedSpot,
  type SavedVitals,
  type SpotToSave,
  type SoldLine,
  type StatBlock,
  type StoredStack,
} from "@upclass/shared";
import { ACCESSORY_SLOTS, allowsEquipment, equipmentOf } from "@upclass/shared/data/equipment.ts";
import { noviceClassOf, novicePlanCost, noviceStats } from "@upclass/shared/rules/novice.ts";
import { bagCapacity, bagWeight, bagWeightOk, boostedCapacity, itemWeight } from "@upclass/shared/rules/bag-weight.ts";
import { carryBonusPct } from "./carry-bonus.ts";
import { activeGearTotals } from "@upclass/shared/rules/gear-stats.ts";
import { noviceModeOn } from "../growth/novice-mode.ts";
/** (G7.105) Receipt of the one-time Novice starter sword and shield grant. */
export const STARTER_ARMS_REWARD = "starter-kit:novice-arms:v1";
/** (G7.106) One class weapon per character, at the class change or at the next login of an older class character. */
export const CLASS_ARM_REWARD = "starter-kit:class-arm:v1";
/** (G7.116) Receipt of the one-time starter potions. */
export const STARTER_POTIONS_REWARD = "starter-kit:potions:v1";
/** (G7.175) Reward receipt: ten town-return scrolls, once per character */
export const STARTER_SCROLLS_REWARD = "starter-kit:town-scrolls:v1";
/** (G7.120) Receipt of the class kit (weapon, off-hand, hat, shirt, pants), once per character: worn at the class change, or (G7.122) in the bag at the next login of an older class character. */
export const CLASS_KIT_REWARD = "starter-kit:class-kit:v1";
/**
 * (G5.92) Receipt: this character's first-class skills start from 0. Written at the class change, or once at login
 * for a character that changed class before G5.92, in the same transaction that moves its old free ranks into skill_ranks.
 */
export const CLASS_SKILLS_REWARD = "class-skills:from-zero:v1";
/** (G7.120) ชิ้นของชุดอาชีพ: ช่อง ชนิด และแถวที่สวมช่องนั้นอยู่ · bag = ช่องกระเป๋าที่ต้องว่าง (ของเดิมที่ถอด) */
type ClassKitPlan = { pieces: { slot: EquipSlot; id: string; worn: Row | undefined }[]; hat: string | undefined; bag: number };
import { CLASS_ARMS, CLASS_KIT_HATS, CLASS_KITS, ITEM, ITEM_TYPES, STARTER_ARMS, STARTER_POTIONS, STARTER_SCROLLS, isCharacterBound, isStatResetCard } from "@upclass/shared/data/items.ts";
import { BAG_MAX_STACKS, CAPACITY_STEP, CAPACITY_HARD_MAX } from "@upclass/shared/data/bag-cap.ts";
import { FREE_RANKS_BEFORE_G592, SKILL_BY_ID, STAT_IDS } from "@upclass/shared/data/growth.ts";
import { ARCHER_SKILL_BOOK } from "@upclass/shared/data/archer.ts";
import { MAGE_SKILL_BOOK } from "@upclass/shared/data/mage-skills.ts";
import { FIRST_CLASSES, NOVICE } from "@upclass/shared/data/novice.ts";
import type { FirstClassCommit, FirstClassOutcome, SkillResetCommit, SkillResetOutcome } from "./types.ts";
import type { AllocateDecision, LearnDecision } from "@upclass/shared/rules/growth.ts";
import { applyExpGain } from "@upclass/shared/rules/progression.ts";
import { applyJobExpGain, effectiveStats } from "@upclass/shared/rules/growth.ts";
import { planDeposit } from "@upclass/shared/rules/storage.ts";
import { isExpansionItem, STORAGE_INTRO_LEVEL, STORAGE_INTRO_ID, type CapacityView } from "@upclass/shared/data/capacity.ts";
import { STORAGE_SLOTS, ACCOUNT_STORAGE_FEE, ACCOUNT_STORAGE_LEVEL, ACCOUNT_STORAGE_SLOTS, type AccountStorageAction } from "@upclass/shared/data/storage.ts";
import type { AccountStorageSnapshot } from "@upclass/shared";
import { decideName, decideRemake, decideRename, nameLooksTaken } from "./name-choice.ts";
import { NameMemory } from "../naming/name-memory.ts";
import { REMAKE_CARD, REMAKE_CARD_CREATED_BEFORE } from "@upclass/shared/data/remake-card.ts";
import { migrate } from "./schema.ts";
import { isRandomDropId, MAX_REQUEST_ID_LENGTH } from "../loot/rules.ts";
import { shmReader, type CommitTiming } from "./commit-timing.ts";
import { CheckpointWorker, SQLITE_DEFAULT_AUTOCHECKPOINT, type CheckpointWorkerOptions } from "./checkpoint-worker.ts";
import { blockListSql, commitFriendSql, findPlayerByNameSql, playerCardsSql, prepareFriendStatements, readFriendGraph, setBlockSql, type FriendStatements } from "./friend-sql.ts";
import type { BlockEntry, FriendCommit, FriendGraph, NameLookup, PlayerCard } from "../social/friend-ledger.ts";
import type { FriendStep } from "@upclass/shared/rules/friends.ts";
import { killRewardRoom } from "./room-rewards.ts";
import type { RewardPruneBatch } from "./reward-sweeper.ts";
import { liveSql, tombstoneKey, type DeleteCharacterInput } from "./deleted-character.ts";
import { tradeGear, tradable, validCoins, validOffer, type ExchangeLine } from "../social/exchange.ts";
import { TRADE_MIN_LEVEL } from "@upclass/shared/player-interaction.ts";
import type {
  BagRules,
  BuybackCommit,
  BuybackFail,
  BuybackRecord,
  BuybackWindow,
  BrewCommit,
  BrewRecord,
  BuyCartCommit,
  BuyCartFail,
  BuyCartRecord,
  BuyCommit,
  BuyRecord,
  CartCommit,
  CartFail,
  CartSaleRecord,
  EquipCommit,
  EquipFail,
  EquipRecord,
  GrowthCommit,
  GrowthLoad,
  GrowthOutcome,
  PickupCommit,
  SaleCommit,
  SaleRecord,
  SaveBackend,
  StorageDepositCommit,
  StorageFail,
  StorageRecord,
  StorageWithdrawCommit,
  UnequipCommit,
  UseCommit,
  UseRecord,
  QuestStepCommit,
} from "./types.ts";

/**
 * (รอบ 8) เงินอยู่ในกระเป๋าเงิน (players.coins) ไม่ใช่กองในกระเป๋าของ จึงไม่กินช่อง
 * กระเป๋าที่ส่งให้ผู้เล่นยังมีเงินเป็นบรรทัด currency.coin บรรทัดเดียวเหมือนเดิม (HUD "เงิน" รวมยอดจากบรรทัดนี้) รหัสกองคงที่นี้
 */
export const WALLET_STACK_ID = "wallet";

export interface SqliteBackendOptions {
  giftRules?: (itemTypeId:string)=>BagRules;
  /**
   * "full" (ค่าเริ่มต้น): รอเขียนดิสก์ทุกรายการ ไฟดับก็ไม่เสียของ
   *   วัดบนเครื่องพัฒนา 11 ธ.ค. 2026: ฆ่ามอน + เก็บของ 1 คู่ บล็อกลูปเกม p50 0.9 ms, p95 1.3 ms, สูงสุด 2.2 ms
   * "normal": เร็วกว่า (p50 0.15 ms แต่บางครั้งกระตุก 7 ms) เซิร์ฟเวอร์ค้างข้อมูลไม่หาย
   *   แต่ไฟดับหรือ Windows ล่มอาจเสียรายการท้าย ๆ
   */
  synchronous?: "full" | "normal";
  /**
   * ทดสอบเท่านั้น: เรียกตรงที่ SQLite รอดิสก์จริง (COMMIT ที่เขียนแถวขณะโหมด FULL) พร้อมชื่อรายการ
   * ใช้จำลองดิสก์ช้าโดยบล็อกเธรดในนี้ · ไม่ใส่ = ไม่ตรวจอะไรเพิ่ม
   */
  onDiskFlush?: (operation: string) => void;
  /**
   * (G18.24) วัดเวลา COMMIT ต่อรายการและนับ checkpoint (ดู commit-timing.ts) · ไม่ใส่ = ไม่วัด ไม่อ่านไฟล์ -shm
   * ไม่เปลี่ยนผลการบันทึกใด ๆ: ทำ COMMIT เดิมตัวเดียวกัน แค่จับเวลารอบนอก
   */
  commitTiming?: CommitTiming;
  /**
   * (G18.28) checkpoint ในเธรดแยกแทนในรายการของเกม (ดู checkpoint-worker.ts) · ฐานในหน่วยความจำไม่ใช้
   * ไม่ใส่/false = แบบเดิม (SQLite checkpoint เองในรายการที่ WAL เกิน 1000 หน้า) · createDurableServices เปิดให้เป็นค่าเริ่มต้น
   */
  checkpointWorker?: boolean | CheckpointWorkerOptions;
  /** ทดสอบเท่านั้น: PRAGMA wal_autocheckpoint (จำนวนหน้า) ให้ checkpoint เกิดเร็วในเทสต์ · ไม่ใส่ = ค่าของ SQLite (1000) */
  walAutocheckpointPages?: number;
}

/** เปิดไฟล์บันทึก (สร้างโฟลเดอร์และตารางถ้ายังไม่มี) ใช้ ":memory:" สำหรับทดสอบที่ไม่ต้องเก็บถาวร */
export function openSqliteBackend(file: string, options: SqliteBackendOptions = {}): SaveBackend {
  return new SqliteSaveBackend(file, options);
}

type Row = Record<string, unknown>;
type Quality = import("@upclass/shared/data/meadow-quality.ts").Quality;
const savedQuality = (row: Row) => typeof row.quality_json === "string" ? row.quality_json : null;
function qualityOf(row: Row): {quality?: Quality} {
  const saved = savedQuality(row);
  return saved ? {quality: JSON.parse(saved) as Quality} : {};
}

class SqliteSaveBackend implements SaveBackend {
  readonly guilds: GuildStore;
  /** (G1.46) คำที่ทีมงานสอนตัวกรองชื่อ และชื่อที่ผู้เล่นลองตั้ง */
  readonly names: NameMemory;
  readonly fashion: FashionLedger;
  /** (G11.34) ปาร์ตี้ที่คงอยู่หลังปิดเปิดเซิร์ฟเวอร์ */
  readonly parties: SqlitePartyStore;
  readonly #db: DatabaseSync;
  readonly boosts: BoostLedger;
  readonly battlePass: BattlePassLedger;
  readonly mailbox: MailboxLedger;
  readonly bag: BagLedger;
  readonly market: MarketLedger;
  readonly #q: Statements;
  /** (รุ่น 11 G11.17 · แชมป์ ทีม E) เพื่อนและคำขอ */
  readonly #friends: FriendStatements;
  /** โหมดหลักของไฟล์ (FULL เว้นแต่ตั้ง normal) · setLastMap ลดเป็น NORMAL เฉพาะรายการตัวเอง */
  readonly #full: boolean;
  readonly #onDiskFlush: ((operation: string) => void) | undefined;
  readonly #probe: { changes: Query; synchronous: Query } | undefined;
  /** (G18.24) ตัววัดเวลา COMMIT · undefined = ไม่วัด */
  readonly #timing: CommitTiming | undefined;
  #closeShm: (() => void) | undefined;
  /** (G18.28) เธรด checkpoint · undefined = เกม checkpoint เองแบบเดิม */
  #checkpointer: CheckpointWorker | undefined;
  #closeWalIndex: (() => void) | undefined;
  /** อยู่ใน #withoutDiskWait (COMMIT แบบไม่รอดิสก์) · ใช้แยกสถิติเท่านั้น */
  #relaxed = false;
  readonly oak: import("../rooms/oakheart.ts").OakStore;
  #closed = false;

  constructor(file: string, options: SqliteBackendOptions) {
    if (file !== ":memory:") mkdirSync(dirname(resolve(file)), { recursive: true });
    const db = new DatabaseSync(file, { timeout: 5000, enableForeignKeyConstraints: true });
    try {
      db.exec("PRAGMA journal_mode = WAL");
      db.exec(`PRAGMA synchronous = ${options.synchronous === "normal" ? "NORMAL" : "FULL"}`);
      if (options.walAutocheckpointPages !== undefined) {
        assertInt(options.walAutocheckpointPages, "walAutocheckpointPages", 0);
        db.exec(`PRAGMA wal_autocheckpoint = ${options.walAutocheckpointPages}`);
      }
      migrate(db);
      // G5-c111. Convert only the Lv.10 class reward, including offline owners.
      // #giveClassKit stamps each stack with the receipt time. Gear from hunts
      // keeps its own ID. Never touch stack keys, forge levels, locks or rolls.
      db.exec("BEGIN IMMEDIATE");
      try {
        for (const table of ["equipped_items", "item_stacks", "storage_stacks"]) {
          db.prepare(`UPDATE ${table} AS gear
            SET item_type_id=replace(item_type_id,'sb-gear-bud-','sb-gear-requiem-')
            WHERE item_type_id IN ('sb-gear-bud-scythe','sb-gear-bud-lantern','sb-gear-bud-head','sb-gear-bud-body','sb-gear-bud-legs')
              AND EXISTS (SELECT 1 FROM applied_rewards AS r WHERE r.player_id=gear.player_id
                AND r.reward_id=? AND r.applied_at=gear.created_at)`).run(CLASS_KIT_REWARD);
        }
        db.exec("COMMIT");
      } catch (error) {
        db.exec("ROLLBACK");
        throw error;
      }
      // Separate world calendar. No changes to player rows or save format.
      // Keep the existing meadow record readable by prior versions. Read the sibling
      // calendar at write time so alternating room ticks never lose another map's visit.
      const calendarRow=()=>{
        const row=db.prepare("SELECT value FROM oakheart_world WHERE id=1").get();
        return row?JSON.parse(String(row.value)):undefined;
      };
      let keyOf: StatementSync | undefined;
      this.oak={
        read:(guardian,queen,boar,dewdrop,hornet,pine,bastion,bell,marshal,cobra,geode)=>{
          const row=calendarRow();
          if(!row) return undefined;
          const {hollowwood,stairs,watchtower,lotus,glasswing,twinpine,bastion:towerMini,bell:campMini,marshal:millMini,cobra:amberMini,geode:crystalMini,...meadow}=row;
          if(geode)return crystalMini;
          if(cobra)return amberMini;
          if(marshal)return millMini;
          if(bell)return campMini;
          if(bastion)return towerMini;
          if(pine)return twinpine;
          if(hornet)return glasswing;
          if(dewdrop)return lotus;
          if(boar)return watchtower;
          if(queen)return stairs;
          return guardian?hollowwood:meadow;
        },
        write:(value,guardian,queen,boar,dewdrop,hornet,pine,bastion,bell,marshal,cobra,geode)=>{
          const old=calendarRow()??{next:0,rolls:0};
          const both=geode ? {...old,geode:value} : cobra ? {...old,cobra:value} : marshal ? {...old,marshal:value} : bell ? {...old,bell:value} : bastion ? {...old,bastion:value}
            : pine ? {...old,twinpine:value}
            : hornet ? {...old,glasswing:value}
            : dewdrop ? {...old,lotus:value}
            : boar ? {...old,watchtower:value}
            : queen ? {...old,stairs:value}
            : guardian ? {...old,hollowwood:value}
            : {...value,hollowwood:old.hollowwood,stairs:old.stairs,watchtower:old.watchtower,lotus:old.lotus,glasswing:old.glasswing,twinpine:old.twinpine,bastion:old.bastion,bell:old.bell,marshal:old.marshal,cobra:old.cobra,geode:old.geode};
          db.prepare("INSERT OR REPLACE INTO oakheart_world VALUES(1,?)").run(JSON.stringify(both));
        },
        account:id=>{
          // (G18.171) เตรียมคำสั่งครั้งเดียว: ถูกถามทีละคนทุกครั้งที่มีคนเปลี่ยนแมพ
          const key=(keyOf??=db.prepare("SELECT player_key FROM players WHERE player_id=?")).get(id)?.player_key;
          if(typeof key!=="string")return id;
          const account=/^account\.([^.]+)\./.exec(key)?.[1];
          if(account)return account;
          if(!db.prepare("SELECT 1 FROM sqlite_master WHERE name='login_characters'").get())return id;
          return String(db.prepare("SELECT account_id FROM login_characters WHERE stored_key=?").get(key)?.account_id??id);
        }
      };
      this.#q = prepareStatements(db);
      this.#friends = prepareFriendStatements(db);
      this.#full = options.synchronous !== "normal";
      this.#onDiskFlush = options.onDiskFlush;
      if (options.onDiskFlush) {
        this.#probe = {
          changes: db.prepare("SELECT total_changes() AS n") as unknown as Query,
          synchronous: db.prepare("PRAGMA synchronous") as unknown as Query,
        };
      }
    } catch (err) {
      db.close();
      throw err;
    }
    this.#db = db;
    this.names = new NameMemory(db);
    this.fashion = new FashionLedger(db);
    this.guilds = new GuildStore(
      db, fn => this.#transaction("guild", fn), fn => this.#withoutDiskWait(() => this.#transaction("guildHunt", fn)),
      undefined, undefined, {
        accountOf: id => this.oak.account(id),
        grant: id => {
          const item = GUILD_LEVEL_GIFT;
          const rules = (options.giftRules ?? boostRules())(item.itemTypeId);
          if (this.#tooHeavy(id, [item], rules) ||
              !this.#addManyToBag(id, item.itemTypeId, item.qty, rules)) throw new GuildLevelGiftFull();
        },
      },
    );
    this.parties = new SqlitePartyStore(
      db, fn => this.#withoutDiskWait(() => this.#transaction("party", fn)),
      id => playerCardsSql(this.#friends, [id])[0]?.avatar,
    );
    const daily = new DailyRewardLedger(db, fn => this.#transaction("dailyReward", fn), id => this.oak.account(id), (id, items) => {
      const rules = options.giftRules ?? boostRules();
      if (this.#tooHeavy(id, items, rules(items[0]!.itemTypeId))) throw new DailyRewardFull();
      for (const item of items) {
        if (!this.#addManyToBag(id, item.itemTypeId, item.qty, rules(item.itemTypeId))) throw new DailyRewardFull();
      }
    });
    this.boosts = new BoostLedger(db, fn=>this.#transaction("boost",fn), id=>{
      const rules=options.giftRules ?? boostRules();
      const gift=GIFT_CHEST_ITEMS; // (G7.204) ชุดเดียวกับในหีบของขวัญ
      if(this.#tooHeavy(id,gift,rules(gift[0]!.itemTypeId)))throw new GiftFull();
      for(const {itemTypeId} of gift)if(!this.#addManyToBag(id,itemTypeId,1,rules(itemTypeId)))throw new GiftFull();
    }, Date.now, daily);
    this.mailbox = new MailboxLedger(db, fn => this.#transaction("mailbox", fn), (id, items, coins) => {
      const rules = options.giftRules ?? boostRules();
      if (items.length && this.#tooHeavy(id, items, rules(items[0]!.itemTypeId))) throw new MailBagFull();
      for (const item of items) {
        if (!this.#addManyToBag(id, item.itemTypeId, item.qty, rules(item.itemTypeId))) throw new MailBagFull();
      }
      if (coins) this.#addCoins(id, coins);
    });
    this.battlePass = new BattlePassLedger(db,fn=>this.#transaction("battlePass",fn),id=>this.oak.account(id),id=>{
      const player=this.#q.playerById.get(id),job=this.#q.jobOf.get(id);
      return !!player&&Number(player.level)>=10&&!!job&&!["novice","hunter-trainee"].includes(String(job.job_id));
    },(id,season,level,rewards)=>{
      const rules=options.giftRules??boostRules();
      const items=rewards.filter(r=>r.itemTypeId!==ITEM.coin).map(({itemTypeId,qty})=>({itemTypeId,qty}));
      const coins=rewards.filter(r=>r.itemTypeId===ITEM.coin).reduce((sum,r)=>sum+r.qty,0);
      db.exec("SAVEPOINT pass_grant");
      try {
        if(items.length&&this.#tooHeavy(id,items,rules(items[0]!.itemTypeId)))throw new DailyRewardFull();
        for(const item of items)if(!this.#addManyToBag(id,item.itemTypeId,item.qty,rules(item.itemTypeId)))throw new DailyRewardFull();
        if(coins)this.#addCoins(id,coins);
        db.exec("RELEASE pass_grant");return "claimed";
      }catch(error){
        db.exec("ROLLBACK TO pass_grant; RELEASE pass_grant");
        if(!(error instanceof DailyRewardFull))throw error;
        insertMail(db,{playerId:id,deliveryId:`battle-pass:${season}:${level}`,kind:"admin",title:`Battle Pass Lv.${level}`,body:"รางวัล Battle Pass จากการทำภารกิจ",items,coins});return "mailed";
      }
    });
    this.bag = new BagLedger(db, fn => this.#transaction("discard", fn), fn => this.#withoutDiskWait(() => this.#transaction("bagLayout", fn)), Date.now, id=>this.capacity(id).bagSlots);
    this.market = new MarketLedger(db, fn => this.#transaction("market", fn), {
      accountOf: id => this.oak.account(id),
      avatarOf: id => playerCardsSql(this.#friends, [id])[0]?.avatar,
      bag: id => this.#q.stacksOf.all(id).map(toStack),
      coins: id => this.#coinsOf(id),
      remove: (id, stackId, qty) => {
        const row = this.#q.bagStackOf.get(stackId, id);
        if (!row || row.locked || Number(row.qty) < qty || !tradable(String(row.item_type_id))) return undefined;
        const itemTypeId = String(row.item_type_id), forgeLevel = this.#forgeLevel(stackId);
        const gear = tradeGear(itemTypeId);
        if (gear ? qty !== 1 || Number(row.qty) !== 1 : !!savedQuality(row) || forgeLevel !== 0) return undefined;
        const item = { itemTypeId, qty, ...qualityOf(row), ...(forgeLevel ? { forgeLevel } : {}), ...(gear ? { sourceStackId: stackId, createdAt: Number(row.created_at) } : {}) };
        if (qty === Number(row.qty)) { this.#q.deleteStack.run(stackId); if (gear) this.#setForgeLevel(stackId, 0); }
        else this.#q.takeQty.run(qty, stackId);
        return item;
      },
      add: (id, item, checkWeight) => {
        const rules = (options.giftRules ?? boostRules())(item.itemTypeId);
        if (checkWeight && this.#tooHeavy(id, [item], rules)) return false;
        if (item.sourceStackId) {
          if (item.qty !== 1 || int(this.#q.countStacks.get(id)!, "n") >= this.#bagSlots(id, rules.maxBagStacks)) return false;
          this.#q.restoreStack.run(item.sourceStackId, id, item.itemTypeId, item.createdAt ?? Date.now(), 0, item.quality ? JSON.stringify(item.quality) : null);
          if (item.forgeLevel) this.#setForgeLevel(item.sourceStackId, item.forgeLevel);
          return true;
        }
        let left = item.qty;
        if (rules.stackable) {
          for (const stack of this.#q.stacksOf.all(id)) {
            if (stack.item_type_id !== item.itemTypeId || stack.locked || stack.quality_json !== null || stack.forge_level) continue;
            const add = Math.min(left, rules.maxStackQty - Number(stack.qty));
            if (add <= 0) continue;
            this.#q.addQty.run(add, String(stack.stack_id));
            left -= add;
            if (!left) return true;
          }
        }
        return this.#addManyToBag(id, item.itemTypeId, left, rules);
      },
      debit: (id, amount) => Number(this.#q.chargeCoins.run(amount, Date.now(), id, amount).changes) === 1,
    });
    this.#timing = options.commitTiming;
    if (this.#timing) {
      // ไฟล์ -shm มีแล้วหลังเปิดแบบ WAL และ migrate · อ่านไม่ได้ = วัดแต่เวลา
      const shm = shmReader(resolve(file));
      this.#closeShm = shm?.close;
      this.#timing.attachWalIndex(shm?.read);
    }
    if (options.checkpointWorker && file !== ":memory:") this.#startCheckpointer(resolve(file), options.checkpointWorker === true ? {} : options.checkpointWorker);
  }

  /** (G18.28) ปิด checkpoint อัตโนมัติของเกม แล้วให้ worker ทำแทน · อ่าน -shm ไม่ได้ = ไม่เริ่ม (คงแบบเดิมไว้ ปลอดภัยกว่า) */
  #startCheckpointer(file: string, options: CheckpointWorkerOptions): void {
    const wal = shmReader(file);
    if (!wal) return;
    this.#closeWalIndex = wal.close;
    this.#db.exec("PRAGMA wal_autocheckpoint = 0");
    const worker = new CheckpointWorker(
      file,
      {
        checkpointHere: () => {
          if (!this.#closed) this.#db.exec("PRAGMA wal_checkpoint(PASSIVE)");
        },
        restoreAutocheckpoint: () => {
          if (!this.#closed) this.#db.exec(`PRAGMA wal_autocheckpoint = ${SQLITE_DEFAULT_AUTOCHECKPOINT}`);
        },
        readWalIndex: wal.read,
      },
      options,
    );
    this.#checkpointer = worker;
    this.#timing?.attachCheckpointWorker({ activityToken: () => worker.activityToken(), stats: () => worker.stats() });
  }

  /** (G18.28) ทดสอบ/ตรวจ: สถานะเธรด checkpoint · undefined = ไม่ได้ใช้ */
  checkpointWorkerStats() {
    return this.#checkpointer?.stats();
  }

  /** (G18.28) ทดสอบ: จำลองเธรด checkpoint ตายเอง */
  async killCheckpointWorkerForTest(): Promise<void> {
    await this.#checkpointer?.terminateForTest();
  }

  /** (G18.28) ทดสอบ: สั่งเธรด checkpoint ทำทันทีแล้วรอ */
  async checkpointNowForTest(): Promise<void> {
    await this.#checkpointer?.checkpointNow();
  }

  async loadOrCreatePlayer(playerKey: string, name: string): Promise<PlayerProgress> {
    assertText(playerKey, "playerKey");
    assertText(name, "name");
    return this.#transaction("loadOrCreatePlayer", () => {
      const found = this.#q.playerByKey.get(playerKey);
      const playerId = found ? str(found,"player_id") : randomUUID();
      const now = Date.now();
      if(!found)this.#q.insertPlayer.run(playerId, playerKey, name, now, now);
      // G7.91: convert old bow saves in the login transaction. Only change slot,
      // retaining stack identity, lock, rolled options, timestamps and history.
      if (found) {
        const left = this.#q.equippedAt.get(playerId, "left-hand");
        if (left && equipmentOf(str(left,"item_type_id"))?.hand === "bow") {
          const right = this.#q.equippedAt.get(playerId,"right-hand");
          if (!right) {
            this.#db.prepare("UPDATE equipped_items SET slot='right-hand' WHERE player_id=? AND slot='left-hand'").run(playerId);
          } else if (int(this.#q.countStacks.get(playerId)!, "n") < this.#bagSlots(playerId)) {
            this.#unequipRow(playerId, "left-hand", left);
          }
          // If full with a conflict leave both removable and retry on next login.
        }
      }
      // (G7.98 Codex) old starter shirt/pants go to the archive first, then (G7.105) starter arms.
      if(found)this.#archiveStarter(playerId,now);
      if(found)this.#classSkillsFromZero(playerId,now);
      if(noviceModeOn()){
        this.#starterArms(playerId,now);
        const job=this.#q.jobOf.get(playerId);
        if(job)this.#classArm(playerId,str(job,"job_id"),now);
        this.#starterPotions(playerId,now);
        this.#starterScrolls(playerId,now);
        if(job)this.#lateClassKit(playerId,str(job,"job_id"),now);
      }
      if(found)this.#giftRenameCard(playerId,now);
      return found?toProgress(found):{ playerId, name, level: 1, exp: 0 };
    });
  }

  // The old kit used the reward receipt timestamp as created_at on both
  // items. Ignore independent drops, upgraded pieces and protected stacks.
  // Called inside the login transaction. A failed archive rolls back both moves.
  #archiveStarter(playerId:string,now:number):void {
    const receipt=this.#db.prepare("SELECT applied_at FROM applied_rewards WHERE player_id=? AND reward_id='starter-kit:novice-b:v1'").get(playerId);
    if(!receipt)return;
    for(const table of ["item_stacks","equipped_items"] as const){
      const rows=this.#db.prepare(`SELECT * FROM ${table}
        WHERE player_id=? AND created_at=? AND item_type_id IN (?,?)
        AND locked=0 AND quality_json IS NULL
        AND NOT EXISTS (SELECT 1 FROM forge_levels WHERE stack_id=${table}.stack_id)`)
        .all(playerId,receipt.applied_at!,ITEM.noviceShirt,ITEM.novicePants);
      for(const row of rows){
        this.#db.prepare("INSERT INTO novice_outfit_archive VALUES(?,?,?,?)")
          .run(row.stack_id!,playerId,JSON.stringify(row),now);
        this.#db.prepare(`DELETE FROM ${table} WHERE stack_id=? AND player_id=?`).run(row.stack_id!,playerId);
      }
    }
  }

  // (G7.105 แชมป์ 22 ธ.ค. 2026 เจ้าของสั่ง) Novice never starts bare-handed. One grant of the starter
  // sword and shield per player, atomic with login, in the Novice game only (noviceModeOn).
  // New characters and old saves whose weapon hand is empty get them. A piece whose hand is taken,
  // or that the player's class cannot hold, goes to the bag. A bag without room for those pieces
  // defers the whole grant to a later login, with no receipt. No schema change: the receipt is a reward row.
  #starterArms(playerId:string,now:number):void{
    if(this.#q.equippedAt.get(playerId,"right-hand"))return;
    const job=this.#q.jobOf.get(playerId);
    const role=noviceClassOf(job?str(job,"job_id"):"novice");
    const plan=STARTER_ARMS.map(([slot,id])=>
      ({slot,id,wear:!this.#q.equippedAt.get(playerId,slot)&&allowsEquipment(equipmentOf(id)!,role)}));
    const toBag=plan.filter(p=>!p.wear).length;
    if(int(this.#q.countStacks.get(playerId)!,"n")+toBag>this.#bagSlots(playerId))return;
    if(!Number(this.#q.insertReward.run(playerId,STARTER_ARMS_REWARD,0,now).changes))return;
    for(const p of plan){
      const stackId=randomUUID();
      if(p.wear)this.#q.insertEquipped.run(playerId,p.slot,stackId,p.id,0,now,now,null);
      else this.#q.insertStack.run(stackId,playerId,p.id,1,now,null);
    }
  }

  // (G7.116 เจ้าของสั่ง 25 ธ.ค. 2026) Starter potions, once per character, new or old. They join a stack that has room.
  // A bag without room for all of them defers the whole grant to a later login, with no receipt. No schema change.
  #starterPotions(playerId:string,now:number):void{this.#starterStacks(playerId,now,STARTER_POTIONS,STARTER_POTIONS_REWARD);}

  // (G7.175 เจ้าของเสนอ 1 ม.ค. 2027) Ten town-return scrolls with the same rules and their own receipt.
  #starterScrolls(playerId:string,now:number):void{this.#starterStacks(playerId,now,STARTER_SCROLLS,STARTER_SCROLLS_REWARD);}

  #starterStacks(playerId:string,now:number,gift:readonly(readonly[string,number])[],receipt:string):void{
    const plan=gift.map(([id,qty])=>
      ({id,qty,rules:{maxBagStacks:BAG_MAX_STACKS,maxStackQty:ITEM_TYPES[id]!.maxStack,stackable:true}}));
    const slots=plan.filter(p=>!this.#q.mergeTarget.get(playerId,p.id,p.rules.maxStackQty-p.qty)).length;
    if(int(this.#q.countStacks.get(playerId)!,"n")+slots>this.#bagSlots(playerId))return;
    if(!Number(this.#q.insertReward.run(playerId,receipt,0,now).changes))return;
    for(const p of plan)if(!this.#addToBag(playerId,p.id,p.qty,p.rules))throw new Error("Starter gift does not fit: "+receipt);
  }

  /** (G1.41) ตัวละครที่ยังรอการ์ดเปลี่ยนชื่อ: ตั้งชื่อแล้ว สร้างก่อนเวลาตัด และยังไม่มีใบรับ */
  #renameCardDue(playerId:string):boolean{
    return !!this.#db.prepare(`SELECT 1 FROM players WHERE player_id=? AND name_chosen=1 AND created_at<?
      AND NOT EXISTS(SELECT 1 FROM applied_rewards r WHERE r.player_id=players.player_id AND r.reward_id=?)`)
      .get(playerId,REMAKE_CARD_CREATED_BEFORE,REMAKE_CARD.receipt);
  }

  /** (G1.41 เจ้าของสั่ง 30 ธ.ค. 2026) การ์ด 1 ใบต่อตัวละคร ครั้งเดียว · กระเป๋าเต็ม = ไม่จดใบรับ ลองใหม่ตอนเข้าแมพครั้งหน้า */
  #giftRenameCard(playerId:string,now:number):void{
    if(!this.#renameCardDue(playerId)||int(this.#q.countStacks.get(playerId)!,"n")>=this.#bagSlots(playerId))return;
    this.#q.insertReward.run(playerId,REMAKE_CARD.receipt,0,now);
    this.#q.insertStack.run(randomUUID(),playerId,REMAKE_CARD.itemTypeId,1,now,null);
  }

  // (G7.106 แชมป์ 24 ธ.ค. 2026) A new Archer or Mage gets one bow or staff. Runs inside the class change (or login)
  // transaction, once per character. The weapon goes in the main hand; a hand holding another item sends it to the bag,
  // and a full bag leaves it for a later login, with no receipt. Someone who already holds a usable weapon gets nothing.
  #classArm(playerId:string,jobId:string,now:number):void{
    const id=CLASS_ARMS[jobId];
    if(!id)return;
    const held=this.#q.equippedAt.get(playerId,"right-hand");
    if(held&&allowsEquipment(equipmentOf(str(held,"item_type_id"))!,noviceClassOf(jobId)))return;
    if(held&&int(this.#q.countStacks.get(playerId)!,"n")>=this.#bagSlots(playerId))return;
    if(!Number(this.#q.insertReward.run(playerId,CLASS_ARM_REWARD,0,now).changes))return;
    if(held)this.#q.insertStack.run(randomUUID(),playerId,id,1,now,null);
    else this.#q.insertEquipped.run(playerId,"right-hand",randomUUID(),id,0,now,now,null);
  }

  // (G5.92 เจ้าของสั่ง 25 ธ.ค. 2026) สกิลอาชีพแรกเริ่มที่ 0 แทนระดับฟรี (startRank เดิมอยู่ใน FREE_RANKS_BEFORE_G592)
  // ตัวที่เปลี่ยนอาชีพก่อนรุ่นนี้: ระดับฟรีเดิมย้ายเข้า skill_ranks ครั้งเดียว ในรายการเดียวกับการเข้าเกมและใบรับ
  // ระดับจริงจึงเท่าเดิมทุกท่า เงื่อนไขท่าก่อนหน้ายังครบ แต้มคงเหลือไม่ลด (แต้มตั้งต้น 5 ของผังมาแทนระดับที่ย้าย)
  // ตัวที่เปลี่ยนอาชีพจากรุ่นนี้ได้ใบรับตอนเปลี่ยน จึงไม่ถูกแปลง · Novice ไม่มีแถว ไม่ได้ใบรับ · ไม่ขึ้นรุ่นเซฟ
  #classSkillsFromZero(playerId:string,now:number):void{
    const job=this.#q.jobOf.get(playerId);
    const jobId=job?str(job,"job_id"):"";
    if(!Object.hasOwn(FREE_RANKS_BEFORE_G592,jobId))return;
    if(!Number(this.#q.insertReward.run(playerId,CLASS_SKILLS_REWARD,0,now).changes))return;
    const learned=new Map(this.#q.skillsOf.all(playerId).map(s=>[str(s,"skill_id"),int(s,"learned")]));
    for(const [skillId,rank]of Object.entries(FREE_RANKS_BEFORE_G592[jobId]!)){
      const max=(SKILL_BY_ID.get(skillId)??ARCHER_SKILL_BOOK.get(skillId)??MAGE_SKILL_BOOK.get(skillId))?.maxRank??rank;
      this.#q.upsertSkill.run(playerId,skillId,Math.min(max,(learned.get(skillId)??0)+rank),now);
    }
  }

  /**
   * (G7.120 เจ้าของสั่ง 25 ธ.ค. 2026) แผนชุดอาชีพ (CLASS_KITS) ตอนเปลี่ยนอาชีพ · ได้ไปแล้ว (มีใบรับ) หรืออาชีพไม่มีชุด = undefined
   * ทุกชิ้นสวมให้ทันที · ของที่สวมช่องนั้นอยู่ถอดเข้ากระเป๋าพร้อมตัวตนเดิม (ตีบวก ล็อก ออปชัน) · หมวก (CLASS_KIT_HATS) ลงกระเป๋า
   * bag = ช่องกระเป๋าที่ต้องว่าง
   */
  #classKitPlan(playerId:string,jobId:string):ClassKitPlan|undefined{
    const kit=Object.hasOwn(CLASS_KITS,jobId)?CLASS_KITS[jobId]:undefined;
    if(!kit||this.#db.prepare("SELECT 1 FROM applied_rewards WHERE player_id=? AND reward_id=?").get(playerId,CLASS_KIT_REWARD))return undefined;
    const pieces=kit.map(([slot,id])=>({slot,id,worn:this.#q.equippedAt.get(playerId,slot)}));
    const hat=Object.hasOwn(CLASS_KIT_HATS,jobId)?CLASS_KIT_HATS[jobId]:undefined;
    return {pieces,hat,bag:pieces.filter(p=>p.worn).length+(hat?1:0)};
  }

  /** (G7.120) ให้และสวมชุดตามแผน ในรายการของการเปลี่ยนอาชีพ · ใบรับอาวุธเดี่ยว G7.106 ด้วย ตอนเข้าเกม (และรุ่นก่อนหน้า) จึงไม่ให้ธนูหรือคทาซ้ำ */
  #giveClassKit(playerId:string,plan:ClassKitPlan,now:number):void{
    if(!Number(this.#q.insertReward.run(playerId,CLASS_KIT_REWARD,0,now).changes))throw new Error("Class kit already given");
    this.#q.insertReward.run(playerId,CLASS_ARM_REWARD,0,now);
    for(const p of plan.pieces){
      if(p.worn)this.#unequipRow(playerId,p.slot,p.worn);
      this.#q.insertEquipped.run(playerId,p.slot,randomUUID(),p.id,0,now,now,null);
    }
    if(plan.hat)this.#q.insertStack.run(randomUUID(),playerId,plan.hat,1,now,null);
  }

  /**
   * (G7.122 เจ้าของสั่ง 26 ธ.ค. 2026) ตัวที่เปลี่ยนอาชีพก่อน G7.120: ชุดอาชีพและหมวกลงกระเป๋าครั้งเดียวตอนเข้าเกม ไม่ถอดหรือสวมแทนของที่ใส่อยู่
   * ใบรับเดียวกับชุดตอนเปลี่ยนอาชีพ จึงได้ทางใดทางหนึ่งเท่านั้น · ได้ธนูหรือคทาเดี่ยว (G7.106) ไปแล้ว หรือสวมของชนิดเดียวกันอยู่ ไม่ให้ชิ้นนั้นซ้ำ
   * กระเป๋าไม่พอทั้งชุด = รอเข้าเกมรอบหน้า ไม่มีใบรับ · ไม่ขึ้นรุ่นเซฟ
   */
  #lateClassKit(playerId:string,jobId:string,now:number):void{
    const plan=this.#classKitPlan(playerId,jobId);
    if(!plan)return;
    const armed=!!this.#db.prepare("SELECT 1 FROM applied_rewards WHERE player_id=? AND reward_id=?").get(playerId,CLASS_ARM_REWARD);
    const items=plan.pieces.filter(p=>!(armed&&p.id===CLASS_ARMS[jobId])&&!(p.worn&&str(p.worn,"item_type_id")===p.id)).map(p=>p.id);
    if(plan.hat)items.push(plan.hat);
    if(int(this.#q.countStacks.get(playerId)!,"n")+items.length>this.#bagSlots(playerId))return;
    if(!Number(this.#q.insertReward.run(playerId,CLASS_KIT_REWARD,0,now).changes))return;
    this.#q.insertReward.run(playerId,CLASS_ARM_REWARD,0,now);
    for(const id of items)this.#q.insertStack.run(randomUUID(),playerId,id,1,now,null);
  }

  /** (G7.107) Starter sword and shield worn in a hand that the class `jobId` cannot hold. Warrior keeps both. */
  #starterArmsToStow(playerId:string,jobId:string):[EquipSlot,Row][]{
    const role=noviceClassOf(jobId);
    return (["right-hand","left-hand"] as const).flatMap(slot=>{
      const row=this.#q.equippedAt.get(playerId,slot);
      const id=row?str(row,"item_type_id"):"";
      return row&&STARTER_ARMS.some(([,arm])=>arm===id)&&!allowsEquipment(equipmentOf(id)!,role)?[[slot,row] as [EquipSlot,Row]]:[];
    });
  }

  // ---------- (แชมป์ 16 ธ.ค. G1.2) ตั้งชื่อตอนเข้าเกมครั้งแรก (ฐานข้อมูลรุ่น 10) ----------

  async nameChoice(playerId: string): Promise<{ name: string; chosen: boolean }> {
    this.#assertOpen();
    assertText(playerId, "playerId");
    const row = this.#q.nameOf.get(playerId);
    if (!row) throw new Error(`ไม่พบผู้เล่น ${playerId}`);
    return { name: str(row, "name"), chosen: int(row, "name_chosen") === 1 };
  }

  async chooseName(input: { requestId: string; playerId: string; name: string; appearance?: string }): Promise<Omit<NameResult, "requestId">> {
    const { requestId, playerId } = input;
    assertText(requestId, "requestId");
    assertText(playerId, "playerId");
    if (input.appearance !== undefined && !isAppearance(input.appearance)) throw new RangeError("Invalid appearance");
    return this.#transaction("chooseName", () => {
      const saved = () => appearanceFields(this.#q.appearanceOf.get(playerId)?.look);
      const prior = this.#q.nameRequestOf.get(playerId, requestId);
      if (prior) return { ok: true, name: str(prior, "name"), ...saved() };
      const row = this.#q.nameOf.get(playerId);
      if (!row) throw new Error(`ไม่พบผู้เล่น ${playerId}`);
      const decision = decideName({ name: str(row, "name"), chosen: int(row, "name_chosen") === 1 }, input.name, (key) => {
        const other = this.#q.nameKeyOwner.get(key);
        return other !== undefined && str(other, "player_id") !== playerId;
      }, this.names.problem);
      if (!decision.ok) return { ok: false, reason: decision.reason, name: decision.name };
      const now = Date.now();
      if (decision.write) {
        this.#q.setChosenName.run(decision.name, decision.key, now, playerId);
        if (input.appearance) this.#q.insertAppearance.run(playerId, input.appearance);
      }
      this.#q.insertNameRequest.run(playerId, requestId, decision.name, now);
      return { ok: true, name: decision.name, ...saved() };
    });
  }

  // ---------- (G1.41) การ์ดเปลี่ยนชื่อและสีผม ----------

  async remakeCardWaiting(playerId: string): Promise<boolean> {
    this.#assertOpen();
    assertText(playerId, "playerId");
    return this.#renameCardDue(playerId);
  }

  /** หักการ์ด เปลี่ยนชื่อ เปลี่ยนสีผม และจดคำขอในรายการเดียว · ไม่ผ่านข้อไหน = ไม่เขียนอะไร */
  async remakeCharacter(input: Parameters<NonNullable<SaveStore["remakeCharacter"]>>[0]): Promise<Omit<RemakeResult, "requestId">> {
    const { requestId, playerId } = input;
    assertText(requestId, "requestId");
    assertText(playerId, "playerId");
    return this.#transaction("remakeCharacter", () => {
      const prior = this.#db.prepare("SELECT new_name, new_look FROM remake_requests WHERE player_id=? AND request_id=?").get(playerId, requestId) as Row | undefined;
      if (prior) return { ok: true, name: str(prior, "new_name"), ...appearanceFields(prior.new_look), repeated: true };
      const row = this.#q.nameOf.get(playerId);
      if (!row) throw new Error(`ไม่พบผู้เล่น ${playerId}`);
      const name = str(row, "name");
      const look = appearanceFields(this.#q.appearanceOf.get(playerId)?.look).appearance;
      const fail = (reason: RemakeFailReason) => ({ ok: false, reason, name, ...appearanceFields(look) });
      if (input.blocked) return fail(input.blocked);
      const card = this.#db.prepare("SELECT stack_id, qty FROM item_stacks WHERE player_id=? AND item_type_id=? AND locked=0 ORDER BY qty, rowid LIMIT 1")
        .get(playerId, REMAKE_CARD.itemTypeId) as Row | undefined;
      if (!card) return fail("no-card");
      const job = this.#q.jobOf.get(playerId);
      const account = this.oak.account(playerId);
      const next = decideRemake({ name, look, job: noviceClassOf(job ? str(job, "job_id") : "novice") }, input, (wanted) => this.#nameTaken(wanted, playerId),
        undefined, (raw) => this.names.judge(account, raw));
      if (!next.ok) return fail(next.reason);
      const now = Date.now();
      if (int(card, "qty") === 1) this.#q.deleteStack.run(str(card, "stack_id"));
      else this.#q.takeQty.run(1, str(card, "stack_id"));
      if (next.name !== name) this.#db.prepare("UPDATE players SET name=?, name_key=?, name_chosen=1, updated_at=? WHERE player_id=?").run(next.name, next.key, now, playerId);
      if (next.look) this.#db.prepare("INSERT INTO player_appearance (player_id, look) VALUES (?, ?) ON CONFLICT(player_id) DO UPDATE SET look=excluded.look").run(playerId, next.look);
      this.#db.prepare("INSERT INTO remake_requests (player_id, request_id, old_name, old_look, new_name, new_look, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)")
        .run(playerId, requestId, name, look ?? null, next.name, next.look ?? null, now);
      if (next.name !== name) this.names.passed(account, next.name);
      return { ok: true, name: next.name, ...appearanceFields(next.look) };
    });
  }

  /** (G1.36) ชื่อของตัวละครอื่นที่ซ้ำหรือมองแล้วเหมือนกัน (ตัวที่ลบแล้วไม่มี name_key ไม่นับ) */
  #nameTaken(wanted: string, playerId: string): boolean {
    return nameLooksTaken(wanted, this.#db.prepare("SELECT name FROM players WHERE name_chosen=1 AND name_key IS NOT NULL AND player_id<>?").all(playerId).map((r) => str(r as Row, "name")));
  }

  /** (G1.48) เปลี่ยนแค่ชื่อและกุญแจชื่อ · จดชื่อเดิมไว้ในตารางเดียวกับการ์ดเปลี่ยนชื่อ · name_chosen คง 1 เสมอ (0 = ช่องดูเหมือนว่าง) */
  async renameUnfit({ playerId, name: wanted }: { playerId: string; name: string }) {
    assertText(playerId, "playerId");
    return this.#transaction("renameUnfit", () => {
      const row = this.#db.prepare(`SELECT name FROM players WHERE player_id=? AND name_chosen=1 AND ${liveSql()}`).get(playerId) as Row | undefined;
      if (!row) return undefined;
      const old = str(row, "name");
      const next = decideRename(old, wanted, this.names.unfit, (name) => this.#nameTaken(name, playerId), this.names.problem);
      if (!next.ok) return { ok: false as const, reason: next.reason };
      if (next.write) {
        const now = Date.now();
        this.#db.prepare("UPDATE players SET name=?, name_key=?, updated_at=? WHERE player_id=?").run(next.name, next.key, now, playerId);
        this.#db.prepare("INSERT INTO remake_requests (player_id, request_id, old_name, old_look, new_name, new_look, created_at) VALUES (?, ?, ?, NULL, ?, NULL, ?)")
          .run(playerId, `unfit-name:${randomUUID()}`, old, next.name, now);
        this.guilds.memberRenamed();
      }
      return { ok: true as const, name: next.name };
    });
  }

  // ---------- (แชมป์ ทีม E 16 ธ.ค. G11.17 G11.19 G11.21) เพื่อนและคำขอ (ฐานข้อมูลรุ่น 11 · ตรรกะใน friend-sql.ts) ----------

  async friendGraph(playerId: string): Promise<FriendGraph> {
    this.#assertOpen();
    assertText(playerId, "playerId");
    return readFriendGraph(this.#friends, playerId);
  }

  async commitFriend(input: FriendCommit): Promise<FriendStep> {
    assertText(input.playerId, "playerId");
    assertText(input.targetId, "targetId");
    return this.#transaction(`friend.${input.action}`, () => commitFriendSql(this.#friends, input));
  }

  async playerCards(ids: readonly string[]): Promise<PlayerCard[]> {
    this.#assertOpen();
    return playerCardsSql(this.#friends, ids);
  }

  async findPlayerByName(name: string): Promise<NameLookup> {
    this.#assertOpen();
    return findPlayerByNameSql(this.#friends, name);
  }

  async blockList(playerId: string): Promise<BlockEntry[]> {
    this.#assertOpen();
    assertText(playerId, "playerId");
    return blockListSql(this.#friends, playerId);
  }

  async setBlock(blockerId: string, blockedId: string, on: boolean, now: number, keep?: number): Promise<boolean> {
    assertText(blockerId, "blockerId");
    assertText(blockedId, "blockedId");
    return this.#transaction(on ? "block.on" : "block.off", () => setBlockSql(this.#friends, blockerId, blockedId, on, now, keep));
  }

  async applyKillReward(input: {
    rewardId: string;
    playerId: string;
    battlePassKill?: import("@upclass/shared/battle-pass.ts").BattlePassKill;
    expGained: number;
    newLevel: number;
    newExp: number;
    jobExpGained?: number;
    newJobLevel?: number;
    newJobExp?: number;
    rewardJobId?: string;
  }): Promise<PlayerProgress> {
    const { rewardId, playerId, expGained, newLevel, newExp, newJobLevel, newJobExp } = input;
    assertText(rewardId, "rewardId");
    assertText(playerId, "playerId");
    assertInt(expGained, "expGained", 0);
    assertInt(newLevel, "newLevel", 1);
    assertInt(newExp, "newExp", 0);
    // (รุ่น 5) Job EXP ของรางวัลเดียวกัน · ใส่ต้องครบคู่
    const withJob = newJobLevel !== undefined || newJobExp !== undefined;
    if (withJob) {
      assertInt(newJobLevel, "newJobLevel", 1);
      assertInt(newJobExp, "newJobExp", 0);
    }
    if (input.jobExpGained !== undefined) assertInt(input.jobExpGained, "jobExpGained", 0);
    return this.#transaction("applyKillReward", () => {
      const before = this.#q.playerById.get(playerId);
      if (!before) throw new Error(`ไม่พบผู้เล่น ${playerId}`);
      const now = Date.now();
      const inserted = this.#q.insertReward.run(playerId, rewardId, expGained, now);
      // รางวัลใหม่เท่านั้นที่เปลี่ยนค่า และไม่ยอมให้ค่าถอยหลัง (กันรางวัลที่มาสลับลำดับทับค่าใหม่กว่า)
      if (Number(inserted.changes) === 1 && isAhead(newLevel, newExp, int(before, "level"), int(before, "exp"))) {
        this.#q.updateProgress.run(newLevel, newExp, now, playerId);
      }
      if (Number(inserted.changes) === 1 && withJob) {
        const job = this.#q.jobOf.get(playerId)!;
        if ((input.rewardJobId === undefined || input.rewardJobId === str(job,"job_id")) && isAhead(newJobLevel!, newJobExp!, int(job, "job_level"), int(job, "job_exp"))) {
          this.#q.updateJob.run(newJobLevel!, newJobExp!, now, playerId);
        }
      }
      if(Number(inserted.changes)===1&&input.battlePassKill)this.battlePass.recordKill(playerId,input.battlePassKill,int(before,"level"));
      return toProgress(this.#q.playerById.get(playerId)!);
    });
  }

  /** (G3.7) ล้มแล้วกลับเมือง: ลด EXP ในเลเวลเดิมเท่านั้น เลเวลไม่ลด · เรียกซ้ำค่าเดิมไม่มีผล */
  async applyDeathLoss(input: { playerId: string; level: number; exp: number }): Promise<void> {
    const { playerId, level, exp } = input;
    assertText(playerId, "playerId");
    assertInt(level, "level", 1);
    assertInt(exp, "exp", 0);
    this.#transaction("applyDeathLoss", () => {
      const now = this.#q.playerById.get(playerId);
      if (!now) throw new Error(`ไม่พบผู้เล่น ${playerId}`);
      if (int(now, "level") === level && exp < int(now, "exp")) this.#q.updateProgress.run(level, exp, Date.now(), playerId);
    });
  }

  /**
   * (G18.25) ชุดเดียวของตัวกวาด (reward-sweeper.ts): อ่านไม่เกิน limit แถวต่อจาก rowid after ตามลำดับ rowid
   * แล้วลบเฉพาะใบรับรางวัลมอน (killRewardRoom) ของห้องที่ inUse ตอบ false · แถวแบบอื่นไม่แตะ
   * อ่านตาม rowid จึงไม่สแกนทั้งตารางต่อชุด · ไม่รอดิสก์: ถ้าไฟดับ แถวที่ยังไม่ลบแค่อยู่ต่อ ไม่เสียอะไร · ไฟล์ปิดแล้ว = จบ
   */
  pruneKillRewards(after: number, limit: number, inUse: (roomId: string) => boolean): RewardPruneBatch {
    if (this.#closed) return { next: null, scanned: 0, deleted: 0 };
    assertInt(after, "after", 0);
    assertInt(limit, "limit", 1);
    const rows = this.#q.rewardPage.all(after, limit);
    const drop: number[] = [];
    for (const row of rows) {
      const roomId = killRewardRoom(str(row, "reward_id"), str(row, "player_id"));
      if (roomId !== undefined && !inUse(roomId)) drop.push(int(row, "rid"));
    }
    if (drop.length > 0) {
      this.#withoutDiskWait(() =>
        this.#transaction("pruneKillRewards", () => {
          for (const rid of drop) this.#q.deleteRewardRow.run(rid);
        }),
      );
    }
    const last = rows[rows.length - 1];
    return { next: rows.length < limit || !last ? null : int(last, "rid"), scanned: rows.length, deleted: drop.length };
  }

  /**
   * (G18.76 แชมป์ ทีม H) ชุดเดียวของตัวกวาดผลเก็บของ (pickup-sweeper.ts): อ่านไม่เกิน limit แถวต่อจาก rowid after
   * แล้วลบผลล้มที่ created_at < failedBefore และ (G18.116) ผลสำเร็จที่ created_at < claimedBefore เฉพาะของที่รหัสสุ่มต่อชิ้น
   * รหัสถาวร (เยลลี่บทสอน ชุดทดลองเล่น) ไม่ถูกลบไม่ว่าเก่าแค่ไหน · คำสั่งลบตรวจ ok และ claimed_drop_id ซ้ำ
   * ผลสำเร็จครบ claimedLimit แถว = จบชุดตรงนั้น ชุดหน้าอ่านต่อจากแถวนั้น
   * ไม่รอดิสก์: ไฟดับ = แถวที่ยังไม่ลบแค่อยู่ต่อ · ไฟล์ปิดแล้ว = จบ
   */
  prunePickups(after: number, limit: number, failedBefore: number, claimedBefore: number, claimedLimit = limit): RewardPruneBatch {
    if (this.#closed) return { next: null, scanned: 0, deleted: 0 };
    assertInt(after, "after", 0);
    assertInt(limit, "limit", 1);
    assertInt(claimedLimit, "claimedLimit", 1);
    if (!Number.isSafeInteger(failedBefore) || !Number.isSafeInteger(claimedBefore)) throw new TypeError("เวลาตัดต้องเป็นจำนวนเต็ม");
    const rows = this.#q.pickupPage.all(after, limit);
    const failed: number[] = [];
    const claimed: { rid: number; dropId: string }[] = [];
    let last = after;
    let scanned = 0;
    for (const row of rows) {
      if (claimed.length === claimedLimit) break;
      last = int(row, "rid");
      scanned++;
      const at = int(row, "created_at");
      if (int(row, "ok") === 0) {
        if (at < failedBefore) failed.push(last);
      } else if (at < claimedBefore) {
        const dropId = str(row, "claimed_drop_id");
        if (isRandomDropId(dropId)) claimed.push({ rid: last, dropId });
      }
    }
    const deleted = failed.length + claimed.length;
    if (deleted > 0) {
      this.#withoutDiskWait(() =>
        this.#transaction("prunePickups", () => {
          for (const rid of failed) this.#q.deleteFailedPickup.run(rid);
          for (const { rid, dropId } of claimed) this.#q.deleteClaimedPickup.run(rid, dropId);
        }),
      );
    }
    return { next: rows.length < limit && scanned === rows.length ? null : last, scanned, deleted };
  }

  /**
   * (G1.28 แชมป์ ทีม H) ลบตัวละครแบบเก็บข้อมูล (deleted-character.ts) ในรายการเดียวที่รอดิสก์:
   * กุญแจเป็นป้าย ล้าง name_key ลบเพื่อนและคำขอเป็นเพื่อนทั้งสองฝั่ง · ของ เลเวล ภารกิจ ประวัติ อยู่กับ player_id เดิม
   * ตรวจกุญแจเดิมในคำสั่งเดียวกัน: ส่งซ้ำหรือช่องเปลี่ยนไปแล้ว = false ไม่เขียนอะไร
   */
  async deleteCharacter(input: DeleteCharacterInput): Promise<boolean> {
    const { playerId, playerKey, now } = input;
    assertText(playerId, "playerId");
    assertText(playerKey, "playerKey");
    const tombstone = tombstoneKey(now, playerKey);
    return this.#transaction("deleteCharacter", (): boolean => {
      if (Number(this.#q.tombstonePlayer.run(tombstone, now, playerId, playerKey).changes) === 0) return false;
      this.#q.dropFriendLinksOf.run(playerId, playerId);
      this.#q.dropFriendRequestsOf.run(playerId, playerId);
      this.guilds.removePlayer(playerId);
      return true;
    });
  }

  /** กองของตามลำดับที่ได้มา · มีเงิน = บรรทัดเงินบรรทัดแรก (WALLET_STACK_ID) */
  /** (G8.18) ค่าวาร์ป: UPDATE เดียวมีเงื่อนไขเหรียญพอ · true = หักแล้ว */
  async chargeCoins(playerId: string, coins: number): Promise<boolean> {
    if (!Number.isInteger(coins) || coins <= 0) return false;
    return this.#transaction("chargeCoins", (): boolean => this.#q.chargeCoins.run(coins, Date.now(), playerId, coins).changes > 0);
  }

  /** (G9.115) คืนค่าวาร์ป: แถว applied_rewards กับเหรียญอยู่รายการเดียวกัน รหัสเดิมจึงคืนซ้ำไม่ได้แม้เปิดเซิร์ฟเวอร์ใหม่ */
  async refundCoins(playerId: string, refundId: string, coins: number): Promise<boolean> {
    if (!Number.isInteger(coins) || coins <= 0) return false;
    assertText(refundId, "refundId");
    return this.#transaction("refundCoins", (): boolean => {
      if (!Number(this.#q.insertReward.run(playerId, refundId, 0, Date.now()).changes)) return false;
      this.#addCoins(playerId, coins);
      return true;
    });
  }

  /** G11.44: take from both live bags first. Neither side can pay with
   * the other side's incoming goods. Check capacity after outgoing items
   * have freed their slots and weight, rolling back even the final line. */
  async commitExchange(a: string, b: string, left: readonly ExchangeLine[], right: readonly ExchangeLine[], requestId: string, rules: (id: string) => BagRules, coins: [number, number] = [0, 0]): Promise<boolean> {
    if (typeof requestId !== "string" || !requestId.trim() || requestId.length > 128) return false;
    if (!a || !b || a === b || !validOffer(left) || !validOffer(right) || !validCoins(coins[0]) || !validCoins(coins[1]) ||
        !(left.length || right.length || coins[0] || coins[1])) return false;
    try {
      return this.#transaction("commitExchange", () => {
        // Additive ledger created only on first trade. Old releases can open
        // the same save and ignore the receipts without changing user_version.
        this.#db.exec(`CREATE TABLE IF NOT EXISTS player_exchanges (
          request_id TEXT PRIMARY KEY,
          player_a TEXT NOT NULL,
          player_b TEXT NOT NULL,
          offer_a TEXT NOT NULL,
          offer_b TEXT NOT NULL,
          committed_at INTEGER NOT NULL
        ) STRICT`);
        // Preserve old receipt bytes for stacks without coins.
        const encode = (offer: readonly ExchangeLine[], money: number) => {
          const lines = offer.map(({ itemTypeId, qty, stackId, forgeLevel, quality }) => ({ itemTypeId, qty, stackId, forgeLevel, quality }));
          return JSON.stringify(money ? { lines, coins: money } : lines);
        };
        const offerA = encode(left, coins[0]), offerB = encode(right, coins[1]);
        const prior = this.#db.prepare("SELECT * FROM player_exchanges WHERE request_id = ?").get(requestId);
        if (prior) return prior.player_a === a && prior.player_b === b && prior.offer_a === offerA && prior.offer_b === offerB;
        const eligible = this.#db.prepare(`SELECT 1 FROM players WHERE player_id = ? AND level >= ? AND ${liveSql()}`);
        if (!eligible.get(a, TRADE_MIN_LEVEL) || !eligible.get(b, TRADE_MIN_LEVEL)) return false;
        const balances = [this.#coinsOf(a), this.#coinsOf(b)];
        for (const i of [0, 1] as const) {
          if (balances[i]! < coins[i] || !Number.isSafeInteger(balances[i]! - coins[i] + coins[1-i]!)) return false;
        }
        // Debit both before crediting either. Roll back every change on any later failure.
        if (coins[0]) this.#q.spendCoins.run(coins[0], Date.now(), a);
        if (coins[1]) this.#q.spendCoins.run(coins[1], Date.now(), b);
        this.#addCoins(a, coins[1]);
        this.#addCoins(b, coins[0]);
        // (G11.59) กระเป๋าหนักเกินอยู่แล้ว แลกแล้วเบาลงหรือเท่าเดิมทำได้ (แบบเดียวกับตีบวกและปรุงยา)
        const weightBefore = { [a]: this.#bagWeight(a), [b]: this.#bagWeight(b) };
        const gear = new Map<string, Row>();
        const stacks = this.#db.prepare(`
          SELECT s.stack_id, s.qty, s.quality_json, f.level FROM item_stacks s
          LEFT JOIN forge_levels f ON f.stack_id = s.stack_id
          WHERE s.player_id = ? AND s.item_type_id = ? AND s.locked = 0
          ORDER BY s.qty ASC, s.rowid ASC`);
        for (const [owner, offer] of [[a, left], [b, right]] as const) {
          for (const line of offer) {
            const { itemTypeId, qty, stackId } = line;
            if (stackId) {
              const row = this.#q.bagStackOf.get(stackId, owner);
              if (!row || row.locked || row.qty !== 1 || row.item_type_id !== itemTypeId ||
                  this.#forgeLevel(stackId) !== (line.forgeLevel ?? 0) ||
                  JSON.stringify(qualityOf(row).quality) !== JSON.stringify(line.quality)) throw new Abort(false);
              gear.set(stackId, row);
              this.#q.deleteStack.run(stackId);
              continue;
            }
            let remaining = qty;
            for (const row of stacks.all(owner, itemTypeId)) {
              const id = str(row, "stack_id");
              if (row.quality_json !== null || row.level !== null) continue;
              const available = int(row, "qty");
              const take = Math.min(remaining, available);
              if (take === available) this.#q.deleteStack.run(id);
              else this.#q.takeQty.run(take, id);
              remaining -= take;
              if (!remaining) break;
            }
            if (remaining) throw new Abort(false);
          }
        }
        for (const [recipient, incoming] of [[a, right], [b, left]] as const) {
          if (!incoming.length) continue;
          for (const { itemTypeId, qty, stackId } of incoming) {
            const bag = rules(itemTypeId);
            if (stackId) {
              const row = gear.get(stackId)!;
              if (int(this.#q.countStacks.get(recipient)!, "n") >= this.#bagSlots(recipient, bag.maxBagStacks)) throw new Abort(false);
              // As with unequipping, preserve identity, creation date, quality and forge_levels.
              this.#q.restoreStack.run(stackId, recipient, itemTypeId, int(row, "created_at"), 0, savedQuality(row));
              continue;
            }
            if (!bag.stackable || bag.maxStackQty <= 1) throw new Abort(false);
            // Fill partial stacks first, even when no new slot is available.
            let remaining = qty;
            for (const row of stacks.all(recipient, itemTypeId)) {
              const id = str(row, "stack_id");
              if (row.quality_json !== null || row.level !== null) throw new Abort(false);
              const room = bag.maxStackQty - int(row, "qty");
              if (room <= 0) continue;
              const add = Math.min(remaining, room);
              this.#q.addQty.run(add, id);
              remaining -= add;
              if (!remaining) break;
            }
            if (remaining && !this.#addManyToBag(recipient, itemTypeId, remaining, bag)) throw new Abort(false);
          }
          if (!bagWeightOk(weightBefore[recipient]!, this.#bagWeight(recipient), this.#weightLimit(recipient, rules(incoming[0]!.itemTypeId)))) throw new Abort(false);
        }
        this.#db.prepare(`INSERT INTO player_exchanges(request_id,player_a,player_b,offer_a,offer_b,committed_at)
          VALUES (?,?,?,?,?,?)`).run(requestId, a, b, offerA, offerB, Date.now());
        return true;
      });
    } catch (error) {
      if (error instanceof Abort) return false;
      throw error;
    }
  }

  async commitForge(playerId: string, msg: ForgeMessage): Promise<ForgeDecision> {
    const { stackId, requestId, level } = msg;
    const fail = (reason: ForgeFailure): ForgeDecision => ({ requestId, ok: false, reason });
    if (msg.npcId !== "smith" || typeof stackId !== "string" || !stackId || stackId.length > 128 ||
        typeof requestId !== "string" || !requestId || requestId.length > 128 || !Number.isInteger(level)) return fail("invalid");
    return this.#transaction("commitForge", (): ForgeDecision => {
      const prior = this.#db.prepare("SELECT result_json FROM forge_requests WHERE player_id=? AND request_id=?").get(playerId, requestId);
      if (prior) return JSON.parse(String(prior.result_json)) as ForgeDecision;
      const row = this.#db.prepare(`
        SELECT item_type_id,locked FROM item_stacks WHERE player_id=? AND stack_id=? AND qty=1
        UNION ALL SELECT item_type_id,locked FROM equipped_items WHERE player_id=? AND stack_id=?`
      ).get(playerId, stackId, playerId, stackId);
      if (!row || !forgeStat(String(row.item_type_id))) return fail("invalid");
      if (row.locked) return fail("locked");
      if (level !== this.#forgeLevel(stackId)) return fail("changed");
      const step = forgeStep(level,String(row.item_type_id));
      if (!step) return fail("max");
      if (this.#coinsOf(playerId) < step.coins) return fail("coins");
      const spend: { id: string; take: number; have: number }[] = [];
      for (const mat of step.materials) {
        let left = mat.qty;
        for (const materialId of forgeMaterialIds(mat)) {
         for (const s of this.#q.unlockedOfType.all(playerId, materialId)) {
          const have = int(s, "qty"), take = Math.min(have, left);
          spend.push({ id: str(s, "stack_id"), take, have });
          left -= take;
          if (!left) break;
         }
         if (!left) break;
        }
        if (left) return fail("materials");
      }
      for (const s of spend) {
        if (s.take === s.have) this.#q.deleteStack.run(s.id);
        else this.#q.takeQty.run(s.take, s.id);
      }
      this.#q.spendCoins.run(step.coins, Date.now(), playerId);
      const success = randomInt(100) < step.chance;
      const after = success ? step.target : step.failure;
      this.#setForgeLevel(stackId, after);
      const result: ForgeDecision = { requestId, stackId, ok: true, success, itemTypeId: String(row.item_type_id), before: level, after };
      this.#db.prepare("INSERT INTO forge_requests(player_id,request_id,result_json) VALUES (?,?,?)").run(playerId, requestId, JSON.stringify(result));
      // The paid operation and teaching credit commit together. A retry reads the receipt above.
      const job=this.#q.jobOf.get(playerId),player=this.#q.playerById.get(playerId);
      if(success&&level===0&&after===1&&int(this.#q.questOf.get(playerId,FORGE_TUTORIAL_ID)??{progress:0},"progress")===1
        &&job&&player&&forgeTutorialEligible(int(player,"level"),str(job,"job_id"))&&forgeTutorialGear(String(row.item_type_id),str(job,"job_id"))){
        const now=Date.now();this.#q.startQuest.run(playerId,FORGE_TUTORIAL_CREDIT,1,now);
        const counted=this.#q.insertQuestEvent.run(playerId,FORGE_TUTORIAL_CREDIT,"forge:"+requestId,now);
        if(Number(counted.changes)===1)this.#q.stepQuest.run(now,now,playerId,FORGE_TUTORIAL_CREDIT);
      }
      return result;
    });
  }

  async reviewForgeTutorial(playerId:string):Promise<boolean>{
    return this.#transaction("reviewForgeTutorial",()=>{
      const job=this.#q.jobOf.get(playerId),player=this.#q.playerById.get(playerId);
      if(!job||!player||!forgeTutorialEligible(int(player,"level"),str(job,"job_id"))
        ||int(this.#q.questOf.get(playerId,FORGE_TUTORIAL_ID)??{progress:0},"progress")!==1)return false;
      const owned=this.#db.prepare(`SELECT i.item_type_id FROM item_stacks i JOIN forge_levels f ON f.stack_id=i.stack_id
        WHERE i.player_id=? AND f.level>=1 UNION ALL SELECT e.item_type_id FROM equipped_items e
        JOIN forge_levels f ON f.stack_id=e.stack_id WHERE e.player_id=? AND f.level>=1`).all(playerId,playerId);
      if(!owned.some(row=>forgeTutorialGear(str(row,"item_type_id"),str(job,"job_id"))))return false;
      const now=Date.now();this.#q.startQuest.run(playerId,FORGE_TUTORIAL_CREDIT,1,now);
      if(Number(this.#q.insertQuestEvent.run(playerId,FORGE_TUTORIAL_CREDIT,"review-existing-forge",now).changes)===1)
        this.#q.stepQuest.run(now,now,playerId,FORGE_TUTORIAL_CREDIT);
      return true;
    });
  }

  #forgeLevel(stackId: string): number {
    return Number(this.#db.prepare("SELECT level FROM forge_levels WHERE stack_id=?").get(stackId)?.level ?? 0);
  }

  #setForgeLevel(stackId: string, level: number) {
    if (level) this.#db.prepare("INSERT OR REPLACE INTO forge_levels(stack_id,level) VALUES(?,?)").run(stackId, level);
    else this.#db.prepare("DELETE FROM forge_levels WHERE stack_id=?").run(stackId);
  }

  async getInventory(playerId: string): Promise<ItemStack[]> {
    this.#assertOpen();
    const stacks = this.#q.stacksOf.all(playerId).map(toStack);
    const coins = this.#coinsOf(playerId);
    return coins > 0 ? [walletLine(coins), ...stacks] : stacks;
  }

  async findPickupResult(playerId: string, requestId: string): Promise<PickupResult | undefined> {
    this.#assertOpen();
    const row = this.#q.pickupById.get(playerId, requestId);
    return row ? parseResult(row) : undefined;
  }

  /**
   * (G18.75 แชมป์ ทีม H 23 ธ.ค. 2026) ผลเก็บของที่ล้ม (ไกล ยังไม่ใช่ของเรา ไม่มีแล้ว) ไม่รอดิสก์ (synchronous NORMAL)
   * เหตุ: ขอของชิ้นเดิมรัว ๆ = COMMIT FULL ทุกครั้ง · ดิสก์ช้า (จานหมุน ~14 ครั้งต่อวินาที) ลูปค้างได้ 50 วินาที (load-1 23 ธ.ค.)
   * ไฟดับแล้วผลล้มหาย = ไม่เสียอะไร: ส่ง requestId เดิมอีกครั้งถูกตัดสินใหม่ · ของชิ้นหนึ่งเข้ากระเป๋าได้ครั้งเดียวเพราะ
   * claimed_drop_id ของผลสำเร็จ ซึ่งยังผ่าน commitPickup ที่รอดิสก์
   * (G18.76) ผลล้มจาก commitPickup (กระเป๋าเต็ม ของถูกเก็บไปแล้ว เยลลี่สอนของคนอื่น) ก็มาทางนี้ ดู commitPickup
   */
  async recordPickupResult(playerId: string, result: PickupResult): Promise<PickupResult> {
    if (result.ok) throw new Error("recordPickupResult ใช้กับผลที่ไม่สำเร็จเท่านั้น ผลสำเร็จต้องผ่าน commitPickup");
    return this.#withoutDiskWait(() =>
      this.#transaction("recordPickupResult", () => {
        const saved = this.#q.insertPickup.run(
          playerId, result.requestId, result.dropId, null, 0, JSON.stringify(result), Date.now(),
        );
        if (Number(saved.changes) === 1) return result;
        return parseResult(this.#q.pickupById.get(playerId, result.requestId)!);
      }),
    );
  }

  /**
   * (G18.76 แชมป์ ทีม H 23 ธ.ค. 2026) ผลสำเร็จรอดิสก์ (FULL) · ผลล้มไม่รอ:
   * โหมดรอดิสก์เปลี่ยนในรายการไม่ได้ (SQLite: "Safety level may not be changed inside a transaction") แต่รู้ว่ากระเป๋าเต็ม
   * ก็ต่อเมื่ออยู่ในรายการแล้ว จึงยกเลิกรายการ (ROLLBACK ไม่เขียนอะไร ไม่รอดิสก์) แล้วจดผลล้มด้วย recordPickupResult
   * ปลอดภัยเพราะทางที่ล้มไม่ได้เขียนแถวอื่น (#addToBag คืน undefined ก่อนเขียนเมื่อกระเป๋าเต็ม · ภารกิจเยลลี่เดินเฉพาะผลสำเร็จ)
   * และระหว่างยกเลิกกับจดผลไม่มี await คำขออื่นแทรกไม่ได้
   */
  async commitPickup(input: PickupCommit, rules: BagRules): Promise<PickupResult> {
    const { requestId, playerId, dropId, itemTypeId, qty } = input;
    assertInt(qty, "qty", 1);
    let failed: PickupResult;
    try {
      return this.#transaction("commitPickup", () => {
        const prior = this.#q.pickupById.get(playerId, requestId);
        if (prior) return parseResult(prior);
        if (!this.#q.playerById.get(playerId)) throw new Error(`ไม่พบผู้เล่น ${playerId}`);

        let result: PickupResult;
        if (dropId.startsWith("tutorial-jelly:") && dropId !== "tutorial-jelly:"+playerId) {
          result={requestId,dropId,ok:false,reason:"not-yet-yours"};
        } else if (this.#q.claimOf.get(dropId)) {
          result = { requestId, dropId, ok: false, reason: "not-found" };
        } else {
          // เหรียญ (ของเก่าที่ยังดรอปอยู่) เข้ากระเป๋าเงิน ไม่ต้องมีช่องว่าง
          // (G7.3) หนักเกินเก็บไม่ได้ ของอยู่บนพื้นต่อ · เยลลี่ของบทสอนเป็นของเควส รับได้เสมอ
          const stack = itemTypeId === ITEM.coin ? this.#addCoins(playerId, qty)
            : !dropId.startsWith("tutorial-jelly:") && this.#tooHeavy(playerId, [input], rules) ? undefined
            : this.#addToBag(playerId, itemTypeId, qty, rules, input.quality ? JSON.stringify(input.quality) : null);
          result = stack
            ? { requestId, dropId, ok: true, stack }
            : { requestId, dropId, ok: false, reason: "bag-full" };
        }
        if (!result.ok) throw new Abort(result);
        // Persist the eligible pickup with its item/claim, including shared party loot.
        // A lost room callback must not cause compensation on the third kill.
        const tutorial = this.#q.questOf.get(playerId, "guild-journey");
        if (itemTypeId === ITEM.slimeJelly && tutorial && int(tutorial, "progress") >= 1 && int(tutorial, "progress") < 3) {
          const now = Date.now(), quest = "guild-journey.jelly-received";
          this.#q.startQuest.run(playerId, quest, 1, now);
          if (Number(this.#q.insertQuestEvent.run(playerId, quest, "pickup:" + dropId + "#0", now).changes) === 1) {
            this.#q.stepQuest.run(now, now, playerId, quest);
          }
        }
        this.#q.insertPickup.run(playerId, requestId, dropId, dropId, 1, JSON.stringify(result), Date.now());
        if(!dropId.startsWith("tutorial-jelly:")&&itemTypeId!==ITEM.coin&&marketCategory(itemTypeId)==="material")this.battlePass.recordLoot(playerId,qty);
        return result;
      });
    } catch (err) {
      if (!(err instanceof Abort)) throw err;
      failed = err.value as PickupResult;
    }
    return this.recordPickupResult(playerId, failed);
  }

  // ---------- ร้านรับซื้อและกระเป๋าเงิน (ฐานข้อมูลรุ่น 3) ----------

  async findSale(playerId: string, requestId: string): Promise<SaleRecord | undefined> {
    this.#assertOpen();
    const row = this.#q.saleById.get(playerId, requestId);
    return row ? toSale(row) : undefined;
  }

  async commitSale(input: SaleCommit): Promise<SaleRecord | "not-enough"> {
    const { requestId, playerId, npcId, itemTypeId, qty, unitPrice } = input;
    assertText(requestId, "requestId");
    assertText(npcId, "npcId");
    assertText(itemTypeId, "itemTypeId");
    assertInt(qty, "qty", 1);
    assertInt(unitPrice, "unitPrice", 0);
    if (itemTypeId === ITEM.coin) throw new Error("ขายเหรียญไม่ได้");
    if (input.buyback) assertWindow(input.buyback);
    return this.#transaction("commitSale", () => {
      const prior = this.#q.saleById.get(playerId, requestId);
      if (prior) return toSale(prior);
      if (!this.#q.playerById.get(playerId)) throw new Error(`ไม่พบผู้เล่น ${playerId}`);

      // กองเล็กก่อน (ขายแล้วช่องว่างเร็ว) · (รอบ 10) ข้ามกองที่ล็อก · หักทีละกอง กองที่หมดลบทิ้ง (qty > 0 เสมอ)
      const stacks = this.#q.unlockedOfType.all(playerId, itemTypeId);
      const owned = stacks.reduce((sum, s) => sum + int(s, "qty"), 0);
      if (owned < qty) return "not-enough";
      const coinsGained = qty * unitPrice;
      this.#addCoins(playerId, coinsGained);
      this.#q.insertSale.run(playerId, requestId, npcId, itemTypeId, qty, coinsGained, Date.now(), "single");
      let left = qty;
      let lineNo = 0;
      const resale: { stackId: string; itemTypeId: string; qty: number; price: number; snapshot: string | null }[] = [];
      for (const s of stacks) {
        if (left === 0) break;
        const stackId = str(s, "stack_id");
        const have = int(s, "qty");
        const take = Math.min(have, left);
        if (take === have) this.#q.deleteStack.run(stackId);
        else this.#q.takeQty.run(take, stackId);
        this.#q.insertSellLine.run(playerId, requestId, lineNo++, stackId, itemTypeId, take, unitPrice);
        resale.push({ stackId, itemTypeId, qty: take, price: unitPrice, snapshot: savedQuality(s) });
        left -= take;
      }
      const detailed = resale.some((l) => l.snapshot || forgeStat(l.itemTypeId));
      if (input.buyback) this.#addBuyback(playerId, requestId, detailed ? resale : [{ itemTypeId, qty, price: unitPrice }], input.buyback);
      else for (const s of resale) if (forgeStat(s.itemTypeId)) this.#setForgeLevel(s.stackId, 0);
      return { requestId, npcId, itemTypeId, qty, coinsGained };
    });
  }

  // ---------- ร้าน D2: ล็อก ตะกร้าขาย ซื้อคืน (ฐานข้อมูลรุ่น 4) ----------

  async setLocked(playerId: string, stackId: string, locked: boolean): Promise<"ok" | "not-found"> {
    assertText(playerId, "playerId");
    assertText(stackId, "stackId");
    if (typeof locked !== "boolean") throw new TypeError("locked ต้องเป็น true หรือ false");
    return this.#transaction("setLocked", () => {
      // SQLite นับแถวที่ตรงเงื่อนไขแม้ค่าเดิมเท่ากัน: ตั้งซ้ำค่าเดิม = "ok"
      const saved = this.#q.setLocked.run(locked ? 1 : 0, stackId, playerId);
      return Number(saved.changes) === 1 ? "ok" : "not-found";
    });
  }

  async findCartSale(playerId: string, requestId: string): Promise<CartSaleRecord | undefined> {
    this.#assertOpen();
    const row = this.#q.saleById.get(playerId, requestId);
    return row ? this.#cartRecord(playerId, row) : undefined;
  }

  async commitSellCart(input: CartCommit): Promise<CartSaleRecord | CartFail> {
    const { requestId, playerId, npcId, lines, priceOf, buyback } = input;
    assertText(requestId, "requestId");
    assertText(playerId, "playerId");
    assertText(npcId, "npcId");
    assertLines(lines, "stackId");
    assertWindow(buyback);
    return this.#transaction("commitSellCart", () => {
      const prior = this.#q.saleById.get(playerId, requestId);
      if (prior) return this.#cartRecord(playerId, prior);
      if (!this.#q.playerById.get(playerId)) throw new Error(`ไม่พบผู้เล่น ${playerId}`);

      // ตรวจทุกบรรทัดก่อนเขียนอะไร (ไม่ผ่านบรรทัดเดียว = ไม่ขายเลย ไม่มีอะไรเปลี่ยน)
      const sold: (SoldLine & { have: number; snapshot: string | null })[] = [];
      for (const line of lines) {
        const fail = (reason: CartFail["reason"]): CartFail => ({ reason, stackId: line.stackId });
        const row = this.#q.stackOfPlayer.get(line.stackId, playerId);
        if (!row) return fail("stack-not-found");
        if (int(row, "locked") === 1) return fail("locked");
        const itemTypeId = str(row, "item_type_id");
        const price = itemTypeId === ITEM.coin ? undefined : priceOf(itemTypeId);
        if (price === undefined) return fail("not-sellable");
        assertInt(price, "price", 0);
        const have = int(row, "qty");
        if (line.qty > have) return fail("not-enough");
        sold.push({ stackId: line.stackId, itemTypeId, qty: line.qty, price, have, snapshot: savedQuality(row) });
      }
      const coinsGained = sold.reduce((sum, l) => sum + l.qty * l.price, 0);
      const totalQty = sold.reduce((sum, l) => sum + l.qty, 0);
      this.#addCoins(playerId, coinsGained);
      this.#q.insertSale.run(playerId, requestId, npcId, sold[0]!.itemTypeId, totalQty, coinsGained, Date.now(), "cart");
      sold.forEach((l, lineNo) => {
        if (l.qty === l.have) this.#q.deleteStack.run(l.stackId);
        else this.#q.takeQty.run(l.qty, l.stackId);
        this.#q.insertSellLine.run(playerId, requestId, lineNo, l.stackId, l.itemTypeId, l.qty, l.price);
      });
      const soldLines = sold.map(({ stackId, itemTypeId, qty, price }) => ({ stackId, itemTypeId, qty, price }));
      this.#addBuyback(playerId, requestId, sold, buyback);
      return { requestId, npcId, sold: soldLines, coinsGained };
    });
  }

  async findBuyback(playerId: string, requestId: string): Promise<BuybackRecord | undefined> {
    this.#assertOpen();
    const row = this.#q.buybackById.get(playerId, requestId);
    return row ? (JSON.parse(str(row, "result_json")) as BuybackRecord) : undefined;
  }

  async commitBuyback(input: BuybackCommit): Promise<BuybackRecord | BuybackFail> {
    const { requestId, playerId, npcId, lines, now, bagRules } = input;
    assertText(requestId, "requestId");
    assertText(playerId, "playerId");
    assertText(npcId, "npcId");
    assertLines(lines, "entryId");
    assertInt(now, "now", 0);
    try {
      return this.#transaction("commitBuyback", (): BuybackRecord | BuybackFail => {
        const prior = this.#q.buybackById.get(playerId, requestId);
        if (prior) return JSON.parse(str(prior, "result_json")) as BuybackRecord;
        if (!this.#q.playerById.get(playerId)) throw new Error(`ไม่พบผู้เล่น ${playerId}`);

        // ตรวจทุกบรรทัดและเงินก่อนเขียน · กระเป๋าเต็มรู้ตอนใส่จริง: โยน Abort แล้วรายการย้อนกลับทั้งหมด
        const bought: (BoughtBackLine & { left: number; snapshot: string | null; level: number })[] = [];
        for (const line of lines) {
          const row = this.#q.liveEntryOf.get(line.entryId, playerId, now);
          if (!row) return { reason: "entry-not-found", entryId: line.entryId };
          const left = int(row, "qty") - line.qty;
          if (left < 0) return { reason: "not-enough-qty", entryId: line.entryId };
          bought.push({ entryId: line.entryId, itemTypeId: str(row, "item_type_id"), qty: line.qty, price: int(row, "price"), left, snapshot: savedQuality(row), level: int(row, "forge_level") });
        }
        const coinsSpent = bought.reduce((sum, l) => sum + l.qty * l.price, 0);
        if (!Number.isSafeInteger(coinsSpent) || this.#coinsOf(playerId) < coinsSpent) return { reason: "not-enough-coins" };
        const heavy = this.#tooHeavy(playerId, bought, bagRules(bought[0]!.itemTypeId));
        if (heavy) return { reason: "bag-full", entryId: heavy.entryId };
        for (const l of bought) {
          if (l.left === 0) this.#q.deleteEntry.run(l.entryId);
          else this.#q.takeEntryQty.run(l.qty, l.entryId);
          if (!this.#addManyToBag(playerId, l.itemTypeId, l.qty, bagRules(l.itemTypeId), l.snapshot, l.level)) {
            throw new Abort<BuybackFail>({ reason: "bag-full", entryId: l.entryId });
          }
        }
        if (coinsSpent > 0) this.#q.spendCoins.run(coinsSpent, Date.now(), playerId);
        const record: BuybackRecord = {
          requestId,
          npcId,
          bought: bought.map(({ entryId, itemTypeId, qty, price }) => ({ entryId, itemTypeId, qty, price })),
          coinsSpent,
        };
        this.#q.insertBuybackRequest.run(playerId, requestId, npcId, coinsSpent, JSON.stringify(record), Date.now());
        return record;
      });
    } catch (err) {
      if (err instanceof Abort) return err.value as BuybackFail;
      throw err;
    }
  }

  async listBuyback(playerId: string, now: number, maxEntries: number): Promise<BuybackEntry[]> {
    this.#assertOpen();
    assertInt(now, "now", 0);
    assertInt(maxEntries, "maxEntries", 0);
    return this.#q.liveEntriesOf.all(playerId, now, maxEntries).map(toEntry);
  }

  // ---------- ร้านยา: ซื้อและใช้ของ (ฐานข้อมูลรุ่น 6) ----------

  async findBuy(playerId: string, requestId: string): Promise<BuyRecord | undefined> {
    this.#assertOpen();
    const row = this.#q.buyById.get(playerId, requestId);
    return row ? toBuy(row) : undefined;
  }

  async commitBuy(input: BuyCommit): Promise<BuyRecord | "not-enough-coins" | "bag-full"> {
    const { requestId, playerId, npcId, itemTypeId, qty, unitPrice, bagRules } = input;
    assertText(requestId, "requestId");
    assertText(playerId, "playerId");
    assertText(npcId, "npcId");
    assertText(itemTypeId, "itemTypeId");
    assertInt(qty, "qty", 1);
    assertInt(unitPrice, "unitPrice", 0);
    if (itemTypeId === ITEM.coin) throw new Error("ซื้อเหรียญไม่ได้");
    try {
      return this.#transaction("commitBuy", (): BuyRecord | "not-enough-coins" => {
        const prior = this.#q.buyById.get(playerId, requestId);
        if (prior) return toBuy(prior);
        if (!this.#q.playerById.get(playerId)) throw new Error(`ไม่พบผู้เล่น ${playerId}`);
        const coinsSpent = qty * unitPrice;
        if (!Number.isSafeInteger(coinsSpent) || this.#coinsOf(playerId) < coinsSpent) return "not-enough-coins";
        if (this.#tooHeavy(playerId, [input], bagRules)) throw new Abort("bag-full" as const);
        // กระเป๋าเต็มรู้ตอนใส่จริง: โยน Abort แล้วรายการย้อนกลับทั้งหมด (ไม่หักเงิน)
        if (!this.#addManyToBag(playerId, itemTypeId, qty, bagRules)) throw new Abort("bag-full" as const);
        if (coinsSpent > 0) this.#q.spendCoins.run(coinsSpent, Date.now(), playerId);
        this.#q.insertBuy.run(playerId, requestId, npcId, itemTypeId, qty, coinsSpent, Date.now());
        return { requestId, npcId, itemTypeId, qty, coinsSpent };
      });
    } catch (err) {
      if (err instanceof Abort) return err.value as "bag-full";
      throw err;
    }
  }

  // ---------- ร้านยารอบ 2: ซื้อทั้งตะกร้า (ฐานข้อมูลรุ่น 7) ----------

  #brewOf(playerId: string, requestId: string): BrewRecord | undefined {
    const row = this.#q.buyCartById.get(playerId, BREW_KEY_PREFIX + requestId);
    if (!row) return undefined;
    const record = JSON.parse(str(row, "result_json")) as BuyCartRecord;
    const { itemTypeId, qty } = record.bought[0]!;
    return { itemTypeId, qty };
  }

  async findBrew(playerId: string, requestId: string): Promise<BrewRecord | undefined> {
    this.#assertOpen();
    return this.#brewOf(playerId, requestId);
  }

  async commitBrew(input: BrewCommit): Promise<BrewRecord | "not-enough" | "bag-full"> {
    const { playerId, requestId, itemTypeId, qty, ingredients, bagRules } = input;
    assertText(playerId, "playerId");
    assertText(requestId, "requestId");
    // (G8.32) ฐานข้อมูลตรวจเอง ไม่พึ่งผู้เรียกอย่างเดียว: รหัสยาวเกิน 128 = กุญแจใบเสร็จอาจทับรหัสซื้อจริง (ดู BREW_KEY_PREFIX)
    if (requestId.length > MAX_REQUEST_ID_LENGTH) throw new Error(`requestId ยาวเกิน ${MAX_REQUEST_ID_LENGTH}`);
    assertText(itemTypeId, "itemTypeId");
    assertInt(qty, "qty", 1);
    if (!ingredients.length || itemTypeId === ITEM.coin) throw new Error("invalid recipe");
    try {
      return this.#transaction("commitBrew", () => {
        const prior = this.#brewOf(playerId, requestId);
        if (prior) return prior;
        const gear = GEAR_RECIPES.find(r=>r.output===itemTypeId);
        if (gear && (qty !== 1 || this.#coinsOf(playerId)<gear.fee)) throw new Abort("not-enough");
        const weightBefore = this.#bagWeight(playerId);
        // Consume small unlocked stacks first so an exhausted stack can free a slot.
        // Reject through Abort to undo all earlier deductions if a later step fails.
        for (const ingredient of gear ? gear.ingredients.map(m=>({itemTypeId:m.id,qty:m.qty})) : ingredients) {
          let left = ingredient.qty * qty;
          assertInt(left, "ingredient amount", 1);
          for (const row of this.#q.unlockedOfType.all(playerId, ingredient.itemTypeId)) {
            const stackId = str(row, "stack_id");
            const have = int(row, "qty");
            const take = Math.min(left, have);
            if (take === have) this.#q.deleteStack.run(stackId);
            else this.#q.takeQty.run(take, stackId);
            left -= take;
            if (left === 0) break;
          }
          if (left) throw new Abort("not-enough");
        }
        const fee = gear?.fee ?? 0;
        const quality:Quality|undefined=(itemTypeId.startsWith("wtfb-") || itemTypeId.startsWith("fsq-") || itemTypeId.startsWith("guardian-") || itemTypeId.startsWith("oakheart-") || isPairedBlade(itemTypeId)) ? rollExchange(itemTypeId,randomUUID(),Math.random) : gear?{version:1,instanceId:randomUUID(),grade:"common",options:[]}:undefined;
        if (!this.#addManyToBag(playerId, itemTypeId, qty, bagRules, quality?JSON.stringify(quality):null)) throw new Abort("bag-full");
        // (G7.3) ชั่งหลังหักวัตถุดิบ: ผลที่เบาลงทำได้แม้กระเป๋าหนักเกินอยู่แล้ว
        if (!bagWeightOk(weightBefore, this.#bagWeight(playerId), this.#weightLimit(playerId, bagRules))) throw new Abort("bag-full");
        if(fee)this.#q.spendCoins.run(fee,Date.now(),playerId);
        const receipt: BuyCartRecord = {
          requestId, npcId: "potion-seller", bought: [{ itemTypeId, qty, price:fee }], coinsSpent: fee,
        };
        this.#q.insertBuyCart.run(playerId, BREW_KEY_PREFIX + requestId, receipt.npcId, fee, JSON.stringify(receipt), Date.now());
        return { itemTypeId, qty };
      });
    } catch (err) {
      if (err instanceof Abort) return err.value as "not-enough" | "bag-full";
      throw err;
    }
  }

  async findBuyCart(playerId: string, requestId: string): Promise<BuyCartRecord | undefined> {
    this.#assertOpen();
    const row = this.#q.buyCartById.get(playerId, requestId);
    return row ? (JSON.parse(str(row, "result_json")) as BuyCartRecord) : undefined;
  }

  async commitBuyCart(input: BuyCartCommit): Promise<BuyCartRecord | BuyCartFail> {
    const { requestId, playerId, npcId, lines, bagRules } = input;
    assertText(requestId, "requestId");
    assertText(playerId, "playerId");
    assertText(npcId, "npcId");
    assertLines(lines, "itemTypeId");
    for (const l of lines) {
      assertInt(l.price, "price", 0);
      if (l.itemTypeId === ITEM.coin) throw new Error("ซื้อเหรียญไม่ได้");
    }
    try {
      return this.#transaction("commitBuyCart", (): BuyCartRecord | BuyCartFail => {
        const prior = this.#q.buyCartById.get(playerId, requestId);
        if (prior) return JSON.parse(str(prior, "result_json")) as BuyCartRecord;
        if (!this.#q.playerById.get(playerId)) throw new Error(`ไม่พบผู้เล่น ${playerId}`);
        const coinsSpent = lines.reduce((sum, l) => sum + l.qty * l.price, 0);
        if (!Number.isSafeInteger(coinsSpent) || this.#coinsOf(playerId) < coinsSpent) return { reason: "not-enough-coins" };
        const heavy = this.#tooHeavy(playerId, lines, bagRules(lines[0]!.itemTypeId));
        if (heavy) return { reason: "bag-full", itemTypeId: heavy.itemTypeId };
        // กระเป๋าเต็มรู้ตอนใส่จริง: โยน Abort แล้วรายการย้อนกลับทั้งหมด (ไม่หักเงิน ไม่ได้ของบรรทัดก่อนหน้า)
        for (const l of lines) {
          if (!this.#addManyToBag(playerId, l.itemTypeId, l.qty, bagRules(l.itemTypeId))) {
            throw new Abort<BuyCartFail>({ reason: "bag-full", itemTypeId: l.itemTypeId });
          }
        }
        if (coinsSpent > 0) this.#q.spendCoins.run(coinsSpent, Date.now(), playerId);
        const record: BuyCartRecord = { requestId, npcId, bought: lines.map(({ itemTypeId, qty, price }) => ({ itemTypeId, qty, price })), coinsSpent };
        this.#q.insertBuyCart.run(playerId, requestId, npcId, coinsSpent, JSON.stringify(record), Date.now());
        return record;
      });
    } catch (err) {
      if (err instanceof Abort) return err.value as BuyCartFail;
      throw err;
    }
  }

  async findUse(playerId: string, requestId: string): Promise<UseRecord | undefined> {
    this.#assertOpen();
    const row = this.#q.useById.get(playerId, requestId);
    return row ? toUse(row) : undefined;
  }

  async commitUse(input: UseCommit): Promise<UseRecord | "none-left"> {
    const { requestId, playerId, itemTypeId, healed, hpAfter, readyAt } = input;
    assertText(requestId, "requestId");
    assertText(playerId, "playerId");
    assertText(itemTypeId, "itemTypeId");
    assertInt(healed, "healed", 0);
    assertInt(hpAfter, "hpAfter", 0);
    assertInt(readyAt, "readyAt", 0);
    return this.#transaction("commitUse", () => {
      const prior = this.#q.useById.get(playerId, requestId);
      if (prior) return toUse(prior);
      if (!this.#q.playerById.get(playerId)) throw new Error(`ไม่พบผู้เล่น ${playerId}`);
      const expansion = isExpansionItem(itemTypeId);
      const capacity = expansion ? this.capacity(playerId) : undefined;
      if (capacity && (itemTypeId === ITEM.bagExpansion ? capacity.bagSlots : capacity.storageSlots) + CAPACITY_STEP > CAPACITY_HARD_MAX) return "none-left";
      const stack = expansion ? this.#db.prepare("SELECT stack_id,qty FROM item_stacks WHERE player_id=? AND item_type_id=? AND locked=0 ORDER BY qty,rowid LIMIT 1").get(playerId,itemTypeId) : this.#q.useTarget.get(playerId, itemTypeId);
      if (!stack) return "none-left";
      const stackId = str(stack, "stack_id");
      if (int(stack, "qty") === 1) this.#q.deleteStack.run(stackId);
      else this.#q.takeQty.run(1, stackId);
      if (expansion) {
        const col = itemTypeId === ITEM.bagExpansion ? "bag_extra" : "storage_extra";
        this.#db.prepare(`INSERT INTO player_capacity(player_id,${col}) VALUES(?,?) ON CONFLICT(player_id) DO UPDATE SET ${col}=${col}+excluded.${col}`).run(playerId,CAPACITY_STEP);
      }
      this.#q.insertUse.run(playerId, requestId, itemTypeId, stackId, healed, hpAfter, readyAt, Date.now());
      return { requestId, itemTypeId, healed, hpAfter, readyAt };
    });
  }

  /** (G7.175) ใบวาปกลับเมือง: กองที่ใช้เรียงแบบเดียวกับยา (useTarget) · จดในตารางคำขอใช้ของ รุ่นก่อนอ่านได้ */
  async takeTownScroll(playerId: string, requestId: string): Promise<"taken" | "used" | "none-left"> {
    assertText(playerId, "playerId");
    assertText(requestId, "requestId");
    return this.#transaction("takeTownScroll", () => {
      if (this.#q.useById.get(playerId, requestId)) return "used";
      const stack = this.#q.useTarget.get(playerId, ITEM.townScroll);
      if (!stack) return "none-left";
      const stackId = str(stack, "stack_id");
      if (int(stack, "qty") === 1) this.#q.deleteStack.run(stackId);
      else this.#q.takeQty.run(1, stackId);
      const now = Date.now();
      this.#q.insertUse.run(playerId, requestId, ITEM.townScroll, stackId, 0, 0, now, now);
      return "taken";
    });
  }

  /** (G7.175) ใบรับกับใบวาปอยู่รายการเดียวกัน (แบบ refundCoins) · ของผู้เล่นเอง จึงคืนได้แม้ช่องกระเป๋าเต็ม */
  async returnTownScroll(playerId: string, ticket: string): Promise<boolean> {
    assertText(playerId, "playerId");
    assertText(ticket, "ticket");
    return this.#transaction("returnTownScroll", (): boolean => {
      if (!Number(this.#q.insertReward.run(playerId, "town-scroll-refund:" + ticket, 0, Date.now()).changes)) return false;
      this.#addToBag(playerId, ITEM.townScroll, 1, { maxBagStacks: Number.MAX_SAFE_INTEGER, maxStackQty: ITEM_TYPES[ITEM.townScroll]!.maxStack, stackable: true });
      return true;
    });
  }

  // ---------- อุปกรณ์ขั้น B: สวมและถอด (ฐานข้อมูลรุ่น 8) ----------
  // ย้ายแถวระหว่าง item_stacks กับ equipped_items ด้วย stack_id เดิม ไม่สร้างของใหม่ ไม่ลบของทิ้ง (ทริกเกอร์กันอยู่สองที่พร้อมกัน)

  async getEquipped(playerId: string): Promise<EquippedItem[]> {
    this.#assertOpen();
    return this.#q.equippedOf.all(playerId).map(toEquipped).sort((a, b) => EQUIP_SLOTS.indexOf(a.slot) - EQUIP_SLOTS.indexOf(b.slot));
  }

  async findEquip(playerId: string, requestId: string): Promise<EquipRecord | undefined> {
    this.#assertOpen();
    const row = this.#q.equipById.get(playerId, requestId);
    return row ? (JSON.parse(str(row, "result_json")) as EquipRecord) : undefined;
  }

  async commitEquip(input: EquipCommit): Promise<EquipRecord | EquipFail> {
    const { requestId, playerId, stackId, judge, maxBagStacks } = input;
    assertText(requestId, "requestId");
    assertText(playerId, "playerId");
    assertText(stackId, "stackId");
    assertInt(maxBagStacks, "maxBagStacks", 0);
    try {
      return this.#transaction("commitEquip", (): EquipRecord | EquipFail => {
        const prior = this.#q.equipById.get(playerId, requestId);
        if (prior) return JSON.parse(str(prior, "result_json")) as EquipRecord;
        if (!this.#q.playerById.get(playerId)) throw new Error(`ไม่พบผู้เล่น ${playerId}`);
        // หาเฉพาะในกระเป๋าของผู้เล่นนี้: ของคนอื่น ของที่สวมอยู่แล้ว กระเป๋าเงิน = not-found
        const row = this.#q.bagStackOf.get(stackId, playerId);
        if (!row) return this.#moveAccessory(input) ?? { reason: "not-found" };
        const itemTypeId = str(row, "item_type_id");
        const verdict = judge(itemTypeId, qualityOf(row).quality, () => this.#q.equippedOf.all(playerId).map(toEquipped));
        if (verdict === "not-equippable" || verdict === "level-too-low") return { reason: verdict };
        if (!isEquipSlot(verdict)) throw new Error(`judge คืนช่องที่ไม่รู้จัก ${String(verdict)}`);
        // อุปกรณ์กองละ 1 ชิ้น (maxStack 1) · กองหลายชิ้นสวมทั้งกองไม่ได้
        if (int(row, "qty") !== 1) return { reason: "not-equippable" };
        const slot = verdict;
        const now = Date.now();
        this.#q.deleteStack.run(stackId);
        const old = this.#q.equippedAt.get(playerId, slot);
        let swappedOut: EquipRecord["swappedOut"];
        if (old) {
          // ชิ้นใหม่ออกจากกระเป๋าแล้วก่อนนับ · กระเป๋าเกินเพดานอยู่ก่อน = ไม่มีที่ โยน Abort แล้วรายการย้อนกลับทั้งหมด
          if (int(this.#q.countStacks.get(playerId)!, "n") >= this.#bagSlots(playerId, maxBagStacks)) throw new Abort<EquipFail>({ reason: "bag-full" });
          swappedOut = { stackId: str(old, "stack_id"), itemTypeId: str(old, "item_type_id") };
          this.#unequipRow(playerId, slot, old);
        }
        this.#q.insertEquipped.run(playerId, slot, stackId, itemTypeId, int(row, "locked"), int(row, "created_at"), now, savedQuality(row));
        const record: EquipRecord = { requestId, kind: "equip", slot, item: { stackId, itemTypeId } };
        if (swappedOut) record.swappedOut = swappedOut;
        this.#q.insertEquipRequest.run(playerId, requestId, "equip", slot, stackId, JSON.stringify(record), now);
        return record;
      });
    } catch (err) {
      if (err instanceof Abort) return err.value as EquipFail;
      throw err;
    }
  }

  /** (G7.205) ชิ้นที่สวมอยู่ช่องประดับหนึ่ง → อีกช่อง (มีของอยู่ = สลับ) · ไม่ใช่กรณีนี้ = undefined · เรียกในรายการของ commitEquip */
  #moveAccessory({ requestId, playerId, stackId, slot }: EquipCommit): EquipRecord | undefined {
    const from = slot && ACCESSORY_SLOTS.find((s) => s !== slot);
    const moved = from && this.#q.equippedAt.get(playerId, from);
    if (!slot || !from || !moved || str(moved, "stack_id") !== stackId) return undefined;
    const other = this.#q.equippedAt.get(playerId, slot);
    const now = Date.now();
    for (const s of ACCESSORY_SLOTS) this.#q.deleteEquipped.run(playerId, s);
    for (const [to, row] of [[slot, moved], [from, other]] as const) {
      if (row) this.#q.insertEquipped.run(playerId, to, str(row, "stack_id"), str(row, "item_type_id"), int(row, "locked"), int(row, "created_at"), now, savedQuality(row));
    }
    const record: EquipRecord = { requestId, kind: "equip", slot, item: { stackId, itemTypeId: str(moved, "item_type_id") } };
    this.#q.insertEquipRequest.run(playerId, requestId, "equip", slot, stackId, JSON.stringify(record), now);
    return record;
  }

  async commitUnequip(input: UnequipCommit): Promise<EquipRecord | EquipFail> {
    const { requestId, playerId, slot, maxBagStacks } = input;
    assertText(requestId, "requestId");
    assertText(playerId, "playerId");
    if (!isEquipSlot(slot)) throw new TypeError(`ช่องสวมไม่ถูกต้อง ${String(slot)}`);
    assertInt(maxBagStacks, "maxBagStacks", 0);
    return this.#transaction("commitUnequip", (): EquipRecord | EquipFail => {
      const prior = this.#q.equipById.get(playerId, requestId);
      if (prior) return JSON.parse(str(prior, "result_json")) as EquipRecord;
      if (!this.#q.playerById.get(playerId)) throw new Error(`ไม่พบผู้เล่น ${playerId}`);
      const old = this.#q.equippedAt.get(playerId, slot);
      if (!old) return { reason: "slot-empty" };
      if (int(this.#q.countStacks.get(playerId)!, "n") >= this.#bagSlots(playerId, maxBagStacks)) return { reason: "bag-full" };
      const item = { stackId: str(old, "stack_id"), itemTypeId: str(old, "item_type_id") };
      this.#unequipRow(playerId, slot, old);
      const record: EquipRecord = { requestId, kind: "unequip", slot, item };
      this.#q.insertEquipRequest.run(playerId, requestId, "unequip", slot, item.stackId, JSON.stringify(record), Date.now());
      return record;
    });
  }

  /** ย้ายชิ้นในช่องกลับเข้ากระเป๋าด้วยรหัสกองเดิม (ต้องอยู่ในรายการ ผู้เรียกตรวจที่ว่างแล้ว) · ลบจากช่องก่อนใส่ (ทริกเกอร์) */
  #unequipRow(playerId: string, slot: EquipSlot, old: Row): void {
    this.#q.deleteEquipped.run(playerId, slot);
    this.#q.restoreStack.run(
      str(old, "stack_id"), playerId, str(old, "item_type_id"), int(old, "created_at"), int(old, "locked"), savedQuality(old),
    );
  }

  // ---------- คลัง N10: ฝากและถอน (ฐานข้อมูลรุ่น 9) ----------
  // ย้ายของในรายการเดียว: หักจากที่หนึ่งแล้วเพิ่มอีกที่ พังตรงไหนก็ย้อนทั้งหมด (ไม่มีของซ้ำ ไม่มีของหาย)

  capacity(playerId: string): CapacityView {
    const row = this.#db.prepare("SELECT * FROM player_capacity WHERE player_id=?").get(playerId);
    return { bagSlots: BAG_MAX_STACKS + Number(row?.bag_extra ?? 0), storageSlots: STORAGE_SLOTS + Number(row?.storage_extra ?? 0), storageIntro: row?.storage_intro === 1 };
  }

  #bagSlots(playerId: string, requested = BAG_MAX_STACKS): number {
    const actual = this.capacity(playerId).bagSlots;
    // Town-scroll rollback must restore a consumed item even if the old bag is over capacity.
    if(requested===Number.MAX_SAFE_INTEGER)return requested;
    return requested === BAG_MAX_STACKS ? actual : Math.min(actual, requested);
  }

  async introduceStorage(playerId: string): Promise<boolean> {
    return this.#transaction("introduceStorage", () => {
      const player = this.#db.prepare("SELECT level,job_id FROM players WHERE player_id=?").get(playerId);
      if (!player || Number(player.level) < STORAGE_INTRO_LEVEL || noviceClassOf(String(player.job_id)) === "novice" || this.capacity(playerId).storageIntro) return false;
      this.#db.prepare("INSERT INTO player_capacity(player_id,storage_intro) VALUES(?,1) ON CONFLICT(player_id) DO UPDATE SET storage_intro=1").run(playerId);
      insertMail(this.#db, {playerId, deliveryId: STORAGE_INTRO_ID, kind: "admin", title: "รู้จักคลังของเรน", body: "ยินดีต้อนรับสู่คลัง! รับใบขยายคลัง 1 ใบ ใช้เพิ่มพื้นที่คลังส่วนตัวถาวร 5 ช่อง", items: [{itemTypeId: ITEM.storageExpansion, qty:1}], coins:0});
      return true;
    });
  }

  /** A shared vault is keyed by a verified login account, never a client-provided ID. */
  #accountStorageContext(playerId: string) {
    if (!this.#db.prepare("SELECT 1 FROM sqlite_master WHERE name='login_accounts'").get()) return undefined;
    const player = this.#db.prepare(`SELECT player_id, level, job_id FROM players WHERE player_id=? AND name_chosen=1 AND ${liveSql()}`).get(playerId);
    if (!player) return undefined;
    const id = this.oak.account(playerId);
    if (!this.#db.prepare("SELECT 1 FROM login_accounts WHERE id=?").get(id)) return undefined;
    const state = this.#db.prepare("SELECT quest,unlocked,revision FROM account_storage_access WHERE account_id=?").get(id);
    return { id, level:Number(player.level), role:noviceClassOf(String(player.job_id)), quest:Number(state?.quest ?? 0) as AccountStorageSnapshot["quest"], unlocked:state?.unlocked===1,revision:Number(state?.revision??0) };
  }

  async accountStorage(playerId:string):Promise<AccountStorageSnapshot|undefined> {
    const account=this.#accountStorageContext(playerId);
    if(!account)return undefined;
    const {id,level,role,quest,unlocked,revision}=account;
    const stacks=unlocked&&level>=ACCOUNT_STORAGE_LEVEL ? this.#q.accountStorageOf.all(id).map(toStored) : [];
    return {maxSlots:ACCOUNT_STORAGE_SLOTS,stacks,level,role,quest,unlocked,revision,coins:this.#coinsOf(playerId)};
  }

  async accountStorageAccess(playerId:string,action:AccountStorageAction):Promise<StorageFail|undefined> {
    return this.#transaction("accountStorageAccess",()=>{
      const account=this.#accountStorageContext(playerId);
      if(!account)return {reason:"account-required"};
      if(account.level<ACCOUNT_STORAGE_LEVEL)return {reason:"account-level"};
      if(account.unlocked)return undefined;
      if(action==="start"){
        this.#db.prepare("INSERT INTO account_storage_access(account_id,quest) VALUES(?,1) ON CONFLICT(account_id) DO NOTHING").run(account.id);
        return undefined;
      }
      if(account.quest!==3)return {reason:"account-quest"};
      if(this.#coinsOf(playerId)<ACCOUNT_STORAGE_FEE)return {reason:"account-coins"};
      this.#q.spendCoins.run(ACCOUNT_STORAGE_FEE,Date.now(),playerId);
      this.#db.prepare("UPDATE account_storage_access SET unlocked=1 WHERE account_id=?").run(account.id);
      return undefined;
    });
  }

  #storageProgress(playerId:string,kind:"deposit"|"withdraw"):void {
    const account=this.#accountStorageContext(playerId);
    if(!account||account.level<ACCOUNT_STORAGE_LEVEL||account.unlocked)return;
    const from=kind==="deposit"?1:2;
    if(account.quest===from)this.#db.prepare("UPDATE account_storage_access SET quest=? WHERE account_id=? AND quest=?").run(from+1,account.id,from);
  }

  #storageQueries(shared:boolean) {
    const q=this.#q;
    return shared ? {all:q.accountStorageOf,at:q.accountStorageAt,insert:q.insertAccountStorage,add:q.addAccountStorageQty,remove:q.deleteAccountStorage,forge:q.setAccountStorageForge}
      : {all:q.storageOf,at:q.storageAt,insert:q.insertStorage,add:q.addStorageQty,remove:q.deleteStorage,forge:q.setStorageForge};
  }

  async getStorage(playerId: string): Promise<StoredStack[]> {
    this.#assertOpen();
    return this.#q.storageOf.all(playerId).map(toStored);
  }

  async findStorage(playerId: string, requestId: string): Promise<StorageRecord | undefined> {
    this.#assertOpen();
    const row = this.#q.storageById.get(playerId, requestId);
    return row ? (JSON.parse(str(row, "result_json")) as StorageRecord) : undefined;
  }

  async commitDeposit(input: StorageDepositCommit): Promise<StorageRecord | StorageFail> {
    const { requestId, playerId, stackId, qty, maxSlots, stackCap } = input;
    assertText(requestId, "requestId");
    assertText(playerId, "playerId");
    assertText(stackId, "stackId");
    assertInt(qty, "qty", 1);
    assertInt(maxSlots, "maxSlots", 0);
    return this.#transaction("commitDeposit", (): StorageRecord | StorageFail => {
      const prior = this.#q.storageById.get(playerId, requestId);
      if (prior) return JSON.parse(str(prior, "result_json")) as StorageRecord;
      if (!this.#q.playerById.get(playerId)) throw new Error(`ไม่พบผู้เล่น ${playerId}`);
      const shared=input.scope==="account";
      const account=shared?this.#accountStorageContext(playerId):undefined;
      if(shared && !account)return {reason:"account-required"};
      if(account && account.level<ACCOUNT_STORAGE_LEVEL)return {reason:"account-level"};
      if(account && !account.unlocked)return {reason:"account-locked"};
      if(account && input.expectedRevision!==account.revision)return {reason:"account-stale"};
      if (!shared && this.#accountStorageContext(playerId) && !this.capacity(playerId).storageIntro) return {reason:"personal-locked"};
      const owner=account?.id ?? playerId;
      const store=this.#storageQueries(shared);
      // หาเฉพาะในกระเป๋าของผู้เล่นนี้: ของคนอื่น ของที่สวมอยู่ กระเป๋าเงิน = not-found
      const row = this.#q.bagStackOf.get(stackId, playerId);
      if (!row) return { reason: "not-found" };
      if (int(row, "locked") === 1) return { reason: "locked" };
      const have = int(row, "qty");
      if (qty > have) return { reason: "not-enough" };
      const itemTypeId = str(row, "item_type_id");
      if (isCharacterBound(itemTypeId)) return { reason: "bound" };
      if(shared && boostOf(itemTypeId)?.bound)return {reason:"bound"};
      if(shared && !tradable(itemTypeId))return {reason:"account-item"};
      const plan = planDeposit(store.all.all(owner).map(toStored), itemTypeId, qty, stackCap(itemTypeId), shared?ACCOUNT_STORAGE_SLOTS:maxSlots + this.capacity(playerId).storageSlots - STORAGE_SLOTS);
      if (!plan) return { reason: "storage-full" };
      const level = this.#forgeLevel(stackId);
      const now = Date.now();
      if (qty === have) this.#q.deleteStack.run(stackId);
      else this.#q.takeQty.run(qty, stackId);
      for (const p of plan) {
        if (p.fresh) store.insert.run(owner, p.slot, itemTypeId, p.add, now, now, savedQuality(row));
        else store.add.run(p.add, now, owner, p.slot);
      }
      if (level) {
        if (plan.length !== 1 || !plan[0]?.fresh || qty !== 1) throw new Error("invalid equipment storage");
        store.forge.run(level, owner, plan[0].slot);
        this.#setForgeLevel(stackId, 0);
      }
      const record: StorageRecord = { requestId, kind: "deposit", itemTypeId, qty };
      this.#q.insertStorageRequest.run(playerId, requestId, "deposit", itemTypeId, qty, JSON.stringify(record), now);
      if(account)this.#db.prepare("UPDATE account_storage_access SET revision=revision+1 WHERE account_id=?").run(account.id);
      else this.#storageProgress(playerId,"deposit");
      return record;
    });
  }

  async commitWithdraw(input: StorageWithdrawCommit): Promise<StorageRecord | StorageFail> {
    const { requestId, playerId, slot, qty, bagRules } = input;
    assertText(requestId, "requestId");
    assertText(playerId, "playerId");
    assertInt(slot, "slot", 0);
    assertInt(qty, "qty", 1);
    try {
      return this.#transaction("commitWithdraw", (): StorageRecord | StorageFail => {
        const prior = this.#q.storageById.get(playerId, requestId);
        if (prior) return JSON.parse(str(prior, "result_json")) as StorageRecord;
        if (!this.#q.playerById.get(playerId)) throw new Error(`ไม่พบผู้เล่น ${playerId}`);
        const shared=input.scope==="account";
        const account=shared?this.#accountStorageContext(playerId):undefined;
        if(shared && !account)return {reason:"account-required"};
        if(account && account.level<ACCOUNT_STORAGE_LEVEL)return {reason:"account-level"};
        if(account && !account.unlocked)return {reason:"account-locked"};
      if(account && input.expectedRevision!==account.revision)return {reason:"account-stale"};
        const owner=account?.id ?? playerId;
        const store=this.#storageQueries(shared);
        const row = store.at.get(owner, slot);
        if (!row) return { reason: "not-found" };
        const have = int(row, "qty");
        if (qty > have) return { reason: "not-enough" };
        const itemTypeId = str(row, "item_type_id");
        if(account){
          if(!tradable(itemTypeId))return {reason:"account-item"};
          const equipment=equipmentOf(itemTypeId);
          if(equipment && account.level<equipment.minLevel)return {reason:"item-level"};
          if(equipment && !allowsEquipment(equipment,account.role))return {reason:"item-class"};
        }
        const rules = bagRules(itemTypeId);
        if (this.#tooHeavy(playerId, [{ itemTypeId, qty }], rules)) return { reason: "bag-full" };
        const now = Date.now();
        if (qty === have) store.remove.run(owner, slot);
        else store.add.run(-qty, now, owner, slot);
        // กระเป๋าไม่มีที่ระหว่างทาง: โยน Abort แล้วรายการย้อนกลับทั้งหมด (ของกลับเข้าช่องคลังเดิม)
        if (!this.#addManyToBag(playerId, itemTypeId, qty, rules, savedQuality(row), int(row, "forge_level"))) throw new Abort<StorageFail>({ reason: "bag-full" });
        const record: StorageRecord = { requestId, kind: "withdraw", itemTypeId, qty };
        this.#q.insertStorageRequest.run(playerId, requestId, "withdraw", itemTypeId, qty, JSON.stringify(record), now);
        if(account)this.#db.prepare("UPDATE account_storage_access SET revision=revision+1 WHERE account_id=?").run(account.id);
        else this.#storageProgress(playerId,"withdraw");
        return record;
      });
    } catch (err) {
      if (err instanceof Abort) return err.value as StorageFail;
      throw err;
    }
  }

  // ---------- ระบบเติบโต (ฐานข้อมูลรุ่น 5) ----------

  async loadGrowth(playerId: string): Promise<GrowthLoad> {
    this.#assertOpen();
    assertText(playerId, "playerId");
    const row = this.#q.growthOf.get(playerId);
    if (!row) throw new Error(`ไม่พบผู้เล่น ${playerId}`);
    return { jobId: str(row, "job_id"), jobLevel: int(row, "job_level"), jobExp: int(row, "job_exp"), record: this.#growthRecord(playerId, row) };
  }

  /** ลงแต้มสเตตัส: คำขอเดิมที่สำเร็จแล้ว = ผลเดิม · ไม่งั้น decide จากค่าในไฟล์ สำเร็จแล้วเขียนค่าใหม่และจดคำขอในรายการเดียว */
  async changeFirstClass(input: FirstClassCommit): Promise<FirstClassOutcome> {
    this.#assertOpen();
    assertText(input.playerId,"playerId");
    return this.#transaction("changeFirstClass",():FirstClassOutcome=>{
      const current=this.#q.playerById.get(input.playerId);
      if(!current)throw new Error(`ไม่พบผู้เล่น ${input.playerId}`);
      const load=():GrowthLoad=>{
        const row=this.#q.growthOf.get(input.playerId)!;
        return {jobId:str(row,"job_id"),jobLevel:int(row,"job_level"),jobExp:int(row,"job_exp"),record:this.#growthRecord(input.playerId,row)};
      };
      const before=load();
      if(!FIRST_CLASSES.includes(input.jobId))return{ok:false,reason:"unknown-job",growth:before};
      if(before.jobId===input.jobId)return{ok:true,repeated:true,growth:before};
      if(before.jobId!=="hunter-trainee"&&before.jobId!=="novice")return{ok:false,reason:"not-next",growth:before};
      if(int(current,"level")<NOVICE.changeLevel)return{ok:false,reason:"not-ready",growth:before};
      // (G7.120) ชุดอาชีพสวมให้ทันที ของเดิมเข้ากระเป๋า · ได้ชุดไปแล้ว: (G7.107) ดาบโล่เริ่มต้นที่อาชีพใหม่ถือไม่ได้เข้ากระเป๋าแบบเดิม
      // กระเป๋าไม่พอ = ไม่เปลี่ยนอะไรเลย บอกจำนวนช่องที่ต้องว่างและที่ว่างอยู่
      const kit=this.#classKitPlan(input.playerId,input.jobId);
      const stow=kit?[]:this.#starterArmsToStow(input.playerId,input.jobId);
      const bagNeed=kit?kit.bag:stow.length;
      const bagFree=Math.max(0,this.#bagSlots(input.playerId)-int(this.#q.countStacks.get(input.playerId)!,"n"));
      if(bagNeed>bagFree)return{ok:false,reason:"bag-full",bagNeed,bagFree,growth:before};
      const changed=this.#db.prepare("UPDATE players SET job_id=?,job_level=1,job_exp=0,updated_at=? WHERE player_id=? AND level>=? AND job_id IN ('hunter-trainee','novice')")
        .run(input.jobId,Date.now(),input.playerId,NOVICE.changeLevel);
      if(Number(changed.changes)!==1)throw new Error("Class compare-and-set failed");
      const now=Date.now();
      for(const [slot,row]of stow)this.#unequipRow(input.playerId,slot,row);
      // (G5.81 แชมป์ ทีม H) แต้มที่ลงตอนเป็น Novice หายไปกับผัง Novice (รวมแต้ม Warrior ที่ลงก่อน G5.81 ซึ่งผัง Novice คืนให้แล้ว)
      // (G5.92) อาชีพใหม่เริ่มที่ Job 1 ทุกท่าระดับ 0 แต้มตั้งต้น 5 · ใบรับบอกว่าเริ่ม 0 แล้ว ตอนเข้าเกมจึงไม่แปลงระดับฟรีเดิม
      this.#db.prepare("DELETE FROM skill_ranks WHERE player_id=?").run(input.playerId);
      this.#q.insertReward.run(input.playerId,CLASS_SKILLS_REWARD,0,now);
      if(kit)this.#giveClassKit(input.playerId,kit,now);
      else this.#classArm(input.playerId,input.jobId,now);
      // (G4.42 เจ้าของสั่ง 30 ธ.ค. 2026) แต้มสเตตัสที่ลงตอนเป็น Novice คืนทั้งหมดในรายการนี้ ให้ลงใหม่ตรงกับอาชีพ · ค่าฐาน 5 และโบนัสอาชีพไม่ได้อยู่ในแถวนี้
      // มาถึงบรรทัดนี้ได้ครั้งเดียวต่อตัวละคร (compare-and-set ข้างบน) จึงไม่คืนซ้ำ · จดไว้ในตารางคำขอเดิม ไม่เพิ่มรุ่นฐานข้อมูล
      const statsRefunded=novicePlanCost(before.record.statsAdded);
      if(statsRefunded){
        this.#q.setStatsAdded.run(0,0,0,0,0,0,now,input.playerId);
        this.#q.insertGrowthRequest.run(input.playerId,"stats",`stat-refund:first-class:${input.jobId}:${now}`,"{}",statsRefunded,now);
      }
      return{ok:true,repeated:false,statsRefunded,growth:load()};
    });
  }

  async commitStats(input: GrowthCommit<AllocateDecision>): Promise<GrowthOutcome<AllocateDecision>> {
    const { playerId, requestId } = input;
    assertText(playerId, "playerId");
    assertText(requestId, "requestId");
    return this.#transaction("commitStats", () => {
      const row = this.#q.growthOf.get(playerId);
      if (!row) throw new Error(`ไม่พบผู้เล่น ${playerId}`);
      const prior = this.#q.growthRequestById.get(playerId, "stats", requestId);
      if (prior) return this.#repeated(playerId, prior);
      const current = this.#growthRecord(playerId, row);
      const decision = input.decide(current);
      if (!decision.ok) return { repeated: false, decision, record: current };
      const s = decision.statsAdded;
      const now = Date.now();
      this.#q.setStatsAdded.run(s.str, s.agi, s.vit, s.int, s.dex, s.luk, now, playerId);
      this.#q.insertGrowthRequest.run(playerId, "stats", requestId, JSON.stringify(decision.added), decision.spent, now);
      return { repeated: false, decision, record: this.#growthRecord(playerId, this.#q.growthOf.get(playerId)!) };
    });
  }

  /** ลงแต้มสกิล: กติกาเดียวกับ commitStats · เขียนเฉพาะสกิลที่เปลี่ยน */
  async commitSkills(input: GrowthCommit<LearnDecision>): Promise<GrowthOutcome<LearnDecision>> {
    const { playerId, requestId } = input;
    assertText(playerId, "playerId");
    assertText(requestId, "requestId");
    return this.#transaction("commitSkills", () => {
      const row = this.#q.growthOf.get(playerId);
      if (!row) throw new Error(`ไม่พบผู้เล่น ${playerId}`);
      const prior = this.#q.growthRequestById.get(playerId, "skills", requestId);
      if (prior) return this.#repeated(playerId, prior);
      const current = this.#growthRecord(playerId, row);
      const priorReset=this.#db.prepare("SELECT applied_json FROM skill_reset_requests WHERE player_id=? AND request_id=?").get(playerId,requestId);
      if(priorReset) return {repeated:true,applied:JSON.parse(str(priorReset,"applied_json")),spent:0,record:current};
      const decision = input.decide(current);
      if (!decision.ok) return { repeated: false, decision, record: current };
      if(decision.spent===0) {
        const remove=this.#db.prepare("DELETE FROM skill_ranks WHERE player_id=? AND skill_id=?");
        for(const id of Object.keys(current.skillsLearned)) {
          if(!Object.hasOwn(decision.skillsLearned,id)) remove.run(playerId,id);
        }
        this.#db.prepare("INSERT INTO skill_reset_requests (player_id,request_id,applied_json) VALUES (?,?,?)")
          .run(playerId,requestId,JSON.stringify(decision.ranks));
        return {repeated:false,decision,record:this.#growthRecord(playerId,row)};
      }
      const now = Date.now();
      for (const skillId of Object.keys(decision.ranks)) {
        const learned = decision.skillsLearned[skillId] ?? 0;
        if (!Number.isSafeInteger(learned) || learned < 1) throw new Error(`แต้มสกิล ${skillId} ผิด: ${learned}`);
        this.#q.upsertSkill.run(playerId, skillId, learned, now);
      }
      this.#q.insertGrowthRequest.run(playerId, "skills", requestId, JSON.stringify(decision.ranks), decision.spent, now);
      return { repeated: false, decision, record: this.#growthRecord(playerId, row) };
    });
  }

  /** (G4.8 แชมป์ ทีม H) คืนแต้มสกิลทั้งหมด + หักตั๋วคืนวิชาในรายการเดียว · ผลจดใน skill_reset_requests (ตารางเดิม ไม่เพิ่มรุ่นฐานข้อมูล) */
  async resetSkills(input: SkillResetCommit): Promise<SkillResetOutcome> {
    this.#assertOpen();
    const { playerId, requestId, statStackId } = input;
    const stats = input.stats === true || statStackId !== undefined;
    const table = stats ? "stat_reset_requests" : "skill_reset_requests";
    assertText(playerId, "playerId");
    assertText(requestId, "requestId");
    return this.#transaction("resetSkills", (): SkillResetOutcome => {
      const row = this.#q.growthOf.get(playerId);
      if (!row) throw new Error(`ไม่พบผู้เล่น ${playerId}`);
      const current = this.#growthRecord(playerId, row);
      const prior = this.#db.prepare(`SELECT applied_json FROM ${table} WHERE player_id=? AND request_id=?`).get(playerId, requestId);
      if (prior) {
        const done = (JSON.parse(str(prior, "applied_json")) as { reset?: { refunded?: number; ticketUsed?: boolean } }).reset;
        return { repeated: true, refunded: done?.refunded ?? 0, ticketUsed: done?.ticketUsed === true, record: current };
      }
      const decision = input.decide(current);
      if (!decision.ok) return { repeated: false, decision, ticketUsed: false, record: current };
      const kinds = decision.tickets;
      if (statStackId !== undefined && !kinds?.some(isStatResetCard)) {
        return { repeated: false, decision: { ok: false, reason: "no-ticket" }, ticketUsed: false, record: current };
      }
      let ticketUsed = false;
      if (kinds) {
        // การ์ดสเตตัส: ใบที่กดต้องมีอยู่จริงและไม่ล็อก
        const pressed = statStackId === undefined ? undefined : this.#q.bagStackOf.get(statStackId, playerId);
        if (statStackId !== undefined && (!pressed || !kinds.includes(str(pressed, "item_type_id")) || int(pressed, "locked") !== 0)) {
          return { repeated: false, decision: { ok: false, reason: "no-ticket" }, ticketUsed: false, record: current };
        }
        // (G7.158) ใบที่ไม่ล็อกก่อน แล้วใบติดตัวก่อนใบที่ซื้อมา (ลำดับใน kinds)
        const stack = this.#db.prepare(`SELECT stack_id, qty FROM item_stacks WHERE player_id=? AND item_type_id IN (${kinds.map(() => "?").join(",")})
          ORDER BY locked ASC, CASE item_type_id ${kinds.map((_, i) => `WHEN ? THEN ${i}`).join(" ")} END ASC, qty ASC, rowid ASC LIMIT 1`).get(playerId, ...kinds, ...kinds);
        if (!stack) return { repeated: false, decision: { ok: false, reason: "no-ticket" }, ticketUsed: false, record: current };
        const stackId = str(stack, "stack_id");
        if (int(stack, "qty") === 1) this.#q.deleteStack.run(stackId);
        else this.#q.takeQty.run(1, stackId);
        ticketUsed = true;
      }
      if (stats) this.#q.setStatsAdded.run(0, 0, 0, 0, 0, 0, Date.now(), playerId);
      else this.#db.prepare("DELETE FROM skill_ranks WHERE player_id=?").run(playerId);
      this.#db.prepare(`INSERT INTO ${table} (player_id,request_id,applied_json) VALUES (?,?,?)`)
        .run(playerId, requestId, JSON.stringify({ reset: { refunded: decision.refunded, ticketUsed } }));
      return { repeated: false, decision, ticketUsed, record: this.#growthRecord(playerId, this.#q.growthOf.get(playerId)!) };
    });
  }

  #growthRecord(playerId: string, row: Row): GrowthRecord {
    const statsAdded = {} as StatBlock;
    for (const id of STAT_IDS) statsAdded[id] = int(row, `${id}_added`);
    const skillsLearned: Record<string, number> = {};
    for (const s of this.#q.skillsOf.all(playerId)) skillsLearned[str(s, "skill_id")] = int(s, "learned");
    return { statsAdded, skillsLearned };
  }

  #repeated<D>(playerId: string, prior: Row): GrowthOutcome<D> {
    return {
      repeated: true,
      applied: JSON.parse(str(prior, "applied_json")) as Record<string, number>,
      spent: int(prior, "points_spent"),
      record: this.#growthRecord(playerId, this.#q.growthOf.get(playerId)!),
    };
  }

  // ---------- แมพล่าสุดและภารกิจ (ฐานข้อมูลรุ่น 2) ----------

  /** ไม่รอดิสก์ (ดูหัวไฟล์) · อ่านค่าใหม่ได้ทันทีจากการเชื่อมต่อเดียวกัน · (G1.30) จุดยืนไปในรายการเดียวกัน */
  async setLastMap(playerId: string, mapId: string, spot?: SpotToSave): Promise<void> {
    assertText(playerId, "playerId");
    assertText(mapId, "mapId");
    if (spot) assertSpot(spot);
    this.#withoutDiskWait(() =>
      this.#transaction("setLastMap", () => {
        const now = Date.now();
        const saved = this.#q.setLastMap.run(mapId, now, playerId);
        if (Number(saved.changes) !== 1) throw new Error(`ไม่พบผู้เล่น ${playerId}`);
        this.#q.seeMap.run(playerId, mapId, now); // (G9.107)
        if (spot) this.#putSpot(playerId, mapId, spot, now);
        else this.#q.dropSpot.run(playerId);
      }),
    );
  }

  /** (G1.30) ไม่รอดิสก์แบบเดียวกับแมพล่าสุด · ไม่แตะแถวใน players · คนที่แมพล่าสุดเปลี่ยนแล้วไม่ถูกเขียน */
  async saveSpots(mapId: string, spots: readonly ({ playerId: string } & SpotToSave)[]): Promise<void> {
    assertText(mapId, "mapId");
    for (const s of spots) {
      assertText(s.playerId, "playerId");
      assertSpot(s);
    }
    if (spots.length === 0) return;
    this.#withoutDiskWait(() =>
      this.#transaction("saveSpots", () => {
        const now = Date.now();
        for (const s of spots) this.#putSpot(s.playerId, mapId, s, now);
      }),
    );
  }

  /** (G15.87) บัญชีที่ตัวละครถูกบันทึกจุดยืนหรือเลือดล่าสุดตั้งแต่เวลานี้ (ไม่ซ้ำ) · อ่านอย่างเดียว */
  playedSince(ms: number): string[] {
    const rows = this.#q.playedSince.all(ms, ms) as { player_id: string; player_key: string }[];
    return [...new Set(rows.map((r) => /(?:^|^deleted\.\d+\.)account\.([^.]+)\./.exec(r.player_key)?.[1] ?? this.oak?.account(r.player_id) ?? r.player_id))];
  }

  /** จุดยืน + (G1.31) เลือดมานาในรายการเดียวกัน เวลาเดียวกัน */
  #putSpot(playerId: string, mapId: string, s: SpotToSave, now: number): void {
    const put = this.#q.putSpot.run(s.x, s.y, now, playerId, mapId);
    if (Number(put.changes) === 1 && s.hp !== undefined && s.mp !== undefined) this.#q.putVitals.run(playerId, mapId, Math.max(1, Math.round(s.hp)), Math.max(0, Math.round(s.mp)), now);
  }

  async getLastVitals(playerId: string): Promise<SavedVitals | null> {
    this.#assertOpen();
    const row = this.#q.vitalsOf.get(playerId);
    return row ? { mapId: str(row, "map_id"), hp: int(row, "hp"), mp: int(row, "mp") } : null;
  }

  async getLastSpot(playerId: string): Promise<SavedSpot | null> {
    this.#assertOpen();
    const row = this.#q.spotOf.get(playerId);
    return row ? { mapId: str(row, "map_id"), x: Number(row["x"]), y: Number(row["y"]) } : null;
  }

  /** Atomic route preference plus replay receipt; at most one metadata row per lane. No schema migration. */
  async selectMainQuestLane(input:{playerId:string;lane:string;requestId:string}):Promise<{repeated:boolean}> {
    this.#assertOpen(); assertText(input.playerId,"playerId"); assertText(input.lane,"lane"); assertText(input.requestId,"requestId");
    return this.#transaction("selectMainQuestLane",()=>{
      const root="main-quest.selection",key=root+":"+input.lane,now=Date.now();
      if(this.#db.prepare("SELECT 1 FROM quest_events WHERE player_id=? AND quest_id=? AND event_id=?").get(input.playerId,root,input.requestId))return {repeated:true};
      this.#q.startQuest.run(input.playerId,root,2147483647,now);
      const n=int(this.#q.questOf.get(input.playerId,root)!,"progress")+1;
      this.#q.startQuest.run(input.playerId,key,2147483647,now);
      const put=this.#db.prepare("UPDATE quest_progress SET progress=?,updated_at=? WHERE player_id=? AND quest_id=?");
      put.run(n,now,input.playerId,root);put.run(n,now,input.playerId,key);
      this.#q.insertQuestEvent.run(input.playerId,root,input.requestId,now);return {repeated:false};
    });
  }

  async visitedMaps(playerId: string): Promise<string[]> {
    this.#assertOpen();
    return this.#q.mapsOf.all(playerId).map((r) => str(r, "map_id"));
  }

  /** (G2.26) แถบลัดของตัวละคร · ไม่รอดิสก์แบบเดียวกับจุดยืน (ไฟดับเสียแค่การจัดแถบครั้งท้าย) */
  async getHotbar(playerId: string): Promise<string | null> {
    this.#assertOpen();
    const row = this.#q.hotbarOf.get(playerId);
    return row ? str(row, "layout") : null;
  }

  async saveHotbar(playerId: string, layout: string): Promise<void> {
    assertText(playerId, "playerId");
    this.#withoutDiskWait(() => this.#transaction("saveHotbar", () => void this.#q.putHotbar.run(layout, Date.now(), playerId)));
  }

  async getLastMap(playerId: string): Promise<string | null> {
    this.#assertOpen();
    const value = this.#q.lastMapOf.get(playerId)?.["last_map_id"];
    return typeof value === "string" ? value : null;
  }

  async getQuests(playerId: string): Promise<QuestRecord[]> {
    this.#assertOpen();
    return this.#q.questsOf.all(playerId).map(toQuest);
  }

  async advanceQuest(input: { playerId: string; questId: string; eventId: string; goal: number }): Promise<{
    quest: QuestRecord;
    changed: boolean;
  }> {
    const { playerId, questId, eventId, goal } = input;
    assertText(playerId, "playerId");
    assertText(questId, "questId");
    assertText(eventId, "eventId");
    assertInt(goal, "goal", 1);
    return this.#transaction("advanceQuest", () => {
      if (!this.#q.playerById.get(playerId)) throw new Error(`ไม่พบผู้เล่น ${playerId}`);
      const now = Date.now();
      this.#q.startQuest.run(playerId, questId, goal, now);
      // G10.94: preserve kills in an accepted ten-goblin release save when moving to the twenty-goblin version.
      if (questId === CLASS_POWER_ID + ".hunt" && goal === CLASS_POWER_TARGET.quantity) {
        const row = this.#q.questOf.get(playerId, questId)!;
        const lesson = this.#q.questOf.get(playerId, CLASS_POWER_ID);
        if (int(row, "goal") < goal && lesson && int(lesson, "progress") === 1) {
          this.#db.prepare("UPDATE quest_progress SET goal=?, completed_at=NULL, updated_at=? WHERE player_id=? AND quest_id=?").run(goal, now, playerId, questId);
        }
      }
      let changed = false;
      // เหตุการณ์ใหม่เท่านั้นที่นับ และไม่เกิน goal ที่บันทึกไว้ตอนเริ่มภารกิจ
      const counted = this.#q.insertQuestEvent.run(playerId, questId, eventId, now);
      if (Number(counted.changes) === 1) changed = Number(this.#q.stepQuest.run(now, now, playerId, questId).changes) === 1;
      return { quest: toQuest(this.#q.questOf.get(playerId, questId)!), changed };
    });
  }

  /** (G10.2 แชมป์) เลื่อนขั้นบทสอนพร้อมรางวัลของขั้นในรายการเดียว · ดู TutorialLedger */
  async commitQuestStep(input: QuestStepCommit): Promise<"advanced" | "stale" | "bag-full"> {
    const { playerId, questId, goal, expectProgress, eventId, grant, bagRules } = input;
    assertText(playerId, "playerId");
    assertText(questId, "questId");
    assertText(eventId, "eventId");
    assertInt(goal, "goal", 1);
    assertInt(expectProgress, "expectProgress", 0);
    if (grant) {
      assertInt(grant.coins, "grant.coins", 0);
      assertInt(grant.baseExp??0,"grant.baseExp",0);
      assertInt(grant.jobExp??0,"grant.jobExp",0);
      for (const it of grant.items) {
        assertText(it.itemTypeId, "grant.itemTypeId");
        assertInt(it.qty, "grant.qty", 1);
        if (it.itemTypeId === ITEM.coin) throw new Error("ให้เหรียญผ่าน grant.coins");
      }
    }
    try {
      return this.#transaction("commitQuestStep", (): "advanced" | "stale" => {
        if (!this.#q.playerById.get(playerId)) throw new Error(`ไม่พบผู้เล่น ${playerId}`);
        const now = Date.now();
        this.#q.startQuest.run(playerId, questId, goal, now);
        const row = this.#q.questOf.get(playerId, questId)!;
        if (int(row, "progress") !== expectProgress) return "stale";
        if (Number(this.#q.insertQuestEvent.run(playerId, questId, eventId, now).changes) !== 1) return "stale";
        if (grant) {
          if (grant.coins > 0) this.#addCoins(playerId, grant.coins);
          const current=this.#q.playerById.get(playerId)!;
          const progress=applyExpGain(int(current,"level"),int(current,"exp"),grant.baseExp??0);
          const currentJob=this.#q.jobOf.get(playerId)!;
          const job=applyJobExpGain(int(currentJob,"job_level"),int(currentJob,"job_exp"),grant.jobExp??0,String(currentJob["job_id"]));
          this.#q.updateProgress.run(progress.level,progress.exp,now,playerId);
          this.#q.updateJob.run(job.jobLevel,job.jobExp,now,playerId);
          for (const it of grant.items) {
            if (!this.#addManyToBag(playerId, it.itemTypeId, it.qty, bagRules(it.itemTypeId))) throw new Abort("bag-full" as const);
          }
        }
        if (Number(this.#q.stepQuest.run(now, now, playerId, questId).changes) !== 1) throw new Error("เลื่อนขั้นไม่สำเร็จ");
        return "advanced";
      });
    } catch (err) {
      if (err instanceof Abort) return err.value as "bag-full";
      throw err;
    }
  }

  async tutorialJellyClaimed(playerId:string):Promise<boolean>{this.#assertOpen();return Boolean(this.#q.claimOf.get("tutorial-jelly:"+playerId)) || Boolean(this.#q.questOf.get(playerId,"guild-journey.jelly-received"));}
  async tutorialProgress(playerId:string):Promise<{level:number;exp:number;jobLevel:number;jobExp:number}> {
    this.#assertOpen();const p=this.#q.playerById.get(playerId),j=this.#q.jobOf.get(playerId);
    if(!p||!j)throw new Error("Unknown player");
    return {level:int(p,"level"),exp:int(p,"exp"),jobLevel:int(j,"job_level"),jobExp:int(j,"job_exp")};
  }
  async recordTutorialJelly(playerId:string,killId:string,naturalQty:number):Promise<{consumedNatural:boolean;pending?:{dropId:string;qty:number}}> {
    assertText(killId,"killId");assertInt(naturalQty,"naturalQty",0);
    return this.#transaction("tutorialJelly",()=>{
      const id="guild-journey.loot-kills", now=Date.now();
      if(this.#db.prepare("SELECT 1 FROM quest_events WHERE player_id=? AND quest_id=? AND event_id=?").get(playerId,id,"consumed:"+killId))return {consumedNatural:true};
      const milestone=this.#q.questOf.get(playerId,"guild-journey");
      if(!milestone || int(milestone,"progress")<1 || int(milestone,"progress")>=3)return {consumedNatural:false};

      this.#q.startQuest.run(playerId,id,3,now);
      const row=this.#q.questOf.get(playerId,id)!;
      if(int(row,"progress")>=3)return {consumedNatural:false};
      if(Number(this.#q.insertQuestEvent.run(playerId,id,killId,now).changes)!==1)return {consumedNatural:false};
      const count=int(row,"progress")+1;
      this.#q.stepQuest.run(now,now,playerId,id);
      const picked = this.#q.questOf.get(playerId, "guild-journey.jelly-received");
      if (picked && int(picked, "progress") >= 1) return {consumedNatural:false};
      const key="guild-journey.jelly-entitlement";
      if(this.#q.questOf.get(playerId,key))return {consumedNatural:false};
      const qty=naturalQty>0?naturalQty:count===3?1:0;
      if(!qty)return {consumedNatural:false};
      if(naturalQty>0)this.#q.insertQuestEvent.run(playerId,id,"consumed:"+killId,now);
      this.#q.startQuest.run(playerId,key,qty,now);
      for(let i=0;i<qty;i++)this.#q.stepQuest.run(now,now,playerId,key);
      return {consumedNatural:naturalQty>0,pending:{dropId:"tutorial-jelly:"+playerId,qty}};
    });
  }

  async pendingTutorialJelly(playerId:string):Promise<{dropId:string;qty:number}|undefined> {
    this.#assertOpen();
    const dropId="tutorial-jelly:"+playerId;
    if(this.#q.claimOf.get(dropId))return undefined;
    const row=this.#q.questOf.get(playerId,"guild-journey.jelly-entitlement");
    return row?{dropId,qty:int(row,"progress")}:undefined;
  }

  async close(): Promise<void> {
    if (this.#closed) return;
    try {
      this.guilds.flush();
    } catch (err) {
      console.error("[guild] hunt count not saved while closing", err);
    }
    this.boosts.close();
    this.parties.close();
    this.#closed = true;
    // (G18.28) worker checkpoint รอบสุดท้ายและปิดการเชื่อมต่อของตัวเองก่อน ฐานของเกมจึงปิดเป็นตัวสุดท้าย (SQLite checkpoint ทั้งหมดและลบ -wal)
    await this.#checkpointer?.stop();
    this.#closeWalIndex?.();
    this.#closeShm?.();
    this.#db.close();
  }

  #coinsOf(playerId: string): number {
    const row = this.#q.coinsOf.get(playerId);
    return row ? int(row, "coins") : 0;
  }

  /** เพิ่มเงินในกระเป๋าเงิน (ต้องอยู่ในรายการ) คืนบรรทัดเงินหลังเพิ่ม · เกินเลขปลอดภัยของ JS = error ไม่บันทึก */
  #addCoins(playerId: string, amount: number): ItemStack {
    const total = this.#coinsOf(playerId) + amount;
    if (!Number.isSafeInteger(total)) throw new Error(`เงินของ ${playerId} เกินที่นับได้`);
    if (amount > 0) this.#q.addCoins.run(amount, Date.now(), playerId);
    return walletLine(total);
  }

  // ---------- (G7.3 แชมป์ 26 ธ.ค. 2026 เจ้าของสั่ง) น้ำหนักกระเป๋า ----------
  // ชั่งเฉพาะการเก็บของบนพื้น ซื้อ ซื้อคืน ผสม และถอนจากคลัง · รางวัลเควส ของแจก ชุดอาชีพ และการถอดของที่สวมไม่ชั่ง (ของเป็นของผู้เล่นแล้ว)
  // คิดใหม่จากไฟล์ทุกครั้ง ไม่บันทึก จึงไม่ขึ้นรุ่นเซฟ

  /** น้ำหนักของในกระเป๋าตอนนี้ (ไม่นับของที่สวมและเงิน) */
  #bagWeight(playerId: string): number {
    return bagWeight(this.#q.bagTotals.all(playerId).map((r) => ({ itemTypeId: str(r, "item_type_id"), qty: int(r, "qty") })));
  }

  /** ความจุจาก STR รวมอุปกรณ์ ค่าเดียวกับที่หน้าสเตตัสแสดง */
  #weightLimit(playerId: string, rules: BagRules): number {
    if (rules.maxWeight !== undefined) return rules.maxWeight;
    const row = this.#q.growthOf.get(playerId)!;
    const added = this.#growthRecord(playerId, row).statsAdded;
    const job = noviceClassOf(str(row, "job_id"));
    const novice = noviceModeOn();
    const own = novice ? noviceStats(added, job).str : effectiveStats(added).str;
    const limit = bagCapacity(own + activeGearTotals(this.#q.equippedOf.all(playerId).map(toEquipped), novice ? job : "warrior").stats.str);
    return boostedCapacity(limit, this.boosts.active(playerId,"pack"), carryBonusPct(playerId));
  }

  /** บรรทัดแรกที่ใส่แล้วเกินความจุ · undefined = ใส่ได้ทั้งหมด */
  #tooHeavy<L extends { itemTypeId: string; qty: number }>(playerId: string, lines: readonly L[], rules: BagRules): L | undefined {
    const limit = this.#weightLimit(playerId, rules);
    let total = this.#bagWeight(playerId);
    return lines.find((l) => (total += itemWeight(l.itemTypeId) * l.qty) > limit);
  }

  /** เพิ่มของเข้ากองเดิมถ้ารวมได้ ไม่งั้นเปิดกองใหม่ คืน undefined เมื่อกระเป๋าเต็ม */
  #addToBag(playerId: string, itemTypeId: string, qty: number, rules: BagRules, quality: string | null = null): ItemStack | undefined {
    if (quality && qty !== 1) throw new Error("Invalid equipment stack");
    if (!quality && rules.stackable && qty <= rules.maxStackQty) {
      const target = this.#q.mergeTarget.get(playerId, itemTypeId, rules.maxStackQty - qty);
      if (target) {
        const stackId = str(target, "stack_id");
        this.#q.addQty.run(qty, stackId);
        return { stackId, itemTypeId, qty: int(target, "qty") + qty };
      }
    }
    const count = int(this.#q.countStacks.get(playerId)!, "n");
    if (count >= this.#bagSlots(playerId, rules.maxBagStacks)) return undefined;
    const stackId = randomUUID();
    this.#q.insertStack.run(stackId, playerId, itemTypeId, qty, Date.now(), quality);
    return { stackId, itemTypeId, qty, ...qualityOf({quality_json:quality}) };
  }

  /** (รอบ 10) ใส่ของทีละไม่เกินเพดานกอง คืน false เมื่อกระเป๋าเต็ม (ต้องอยู่ในรายการ ผู้เรียกย้อนกลับเอง) */
  #addManyToBag(playerId: string, itemTypeId: string, qty: number, rules: BagRules, quality: string | null = null, level = 0): boolean {
    if ((quality || level) && qty !== 1) throw new Error("Cannot split equipment");
    if (level && rules.maxStackQty !== 1) throw new Error("invalid equipment stack");
    assertInt(rules.maxStackQty, "maxStackQty", 1);
    for (let left = qty; left > 0; ) {
      const n = Math.min(left, rules.maxStackQty);
      const added = this.#addToBag(playerId, itemTypeId, n, rules, quality);
      if (!added) return false;
      if (level) this.#setForgeLevel(added.stackId, level);
      left -= n;
    }
    return true;
  }

  /** (รอบ 10) เพิ่มรายการซื้อคืน 1 รายการต่อบรรทัด แล้วตัดรายการที่หมดอายุและที่เกิน maxEntries ล่าสุด (ต้องอยู่ในรายการ) */
  #addBuyback(playerId: string, requestId: string, lines: { stackId?: string; itemTypeId: string; qty: number; price: number; snapshot?: string | null }[], w: BuybackWindow) {
    const expiresAt = w.now + w.windowMs;
    for (const l of lines) {
      const entryId = randomUUID();
      this.#q.insertEntry.run(entryId, playerId, requestId, l.itemTypeId, l.qty, l.price, w.now, expiresAt, l.snapshot ?? null);
      if (l.stackId && forgeStat(l.itemTypeId)) {
        const level = this.#forgeLevel(l.stackId);
        if (level) {
          this.#db.prepare("UPDATE buyback_entries SET forge_level=? WHERE entry_id=?").run(level, entryId);
          this.#setForgeLevel(l.stackId, 0);
        }
      }
    }
    this.#q.pruneEntries.run(playerId, w.now, playerId, w.now, w.maxEntries);
  }

  /** ผลขายที่บันทึกแล้วในรูปตะกร้า · คำขอรุ่น 3 (ไม่มีบรรทัด) = 1 บรรทัดไม่รู้กอง (stackId "") */
  #cartRecord(playerId: string, row: Row): CartSaleRecord {
    const requestId = str(row, "request_id");
    const lines = this.#q.sellLinesOf.all(playerId, requestId).map(
      (l): SoldLine => ({ stackId: str(l, "stack_id"), itemTypeId: str(l, "item_type_id"), qty: int(l, "qty"), price: int(l, "price") }),
    );
    const qty = int(row, "qty");
    const coinsGained = int(row, "coins_gained");
    const sold = lines.length > 0 ? lines : [{ stackId: "", itemTypeId: str(row, "item_type_id"), qty, price: coinsGained / qty }];
    return { requestId, npcId: str(row, "npc_id"), sold, coinsGained };
  }

  /** ทำทั้งก้อนหรือไม่ทำเลย fn ต้องเป็นงาน synchronous ห้ามมี await ข้างใน · operation = ชื่อรายการ (ใช้กับ onDiskFlush) */
  #transaction<T>(operation: string, fn: () => T): T {
    this.#assertOpen();
    const before = this.#probe ? int(this.#probe.changes.get()!, "n") : 0;
    this.#db.exec("BEGIN IMMEDIATE");
    let value: T;
    try {
      value = fn();
      if (value instanceof Promise) throw new Error("งานในรายการฐานข้อมูลต้องเป็น synchronous");
      const timing = this.#timing;
      if (timing === undefined) this.#db.exec("COMMIT");
      else timing.time(operation, this.#relaxed || !this.#full, () => this.#db.exec("COMMIT"));
    } catch (err) {
      if (this.#db.isTransaction) this.#db.exec("ROLLBACK");
      throw err;
    }
    // ถามจาก SQLite เอง: รายการนี้เขียนแถวจริงไหม และตอน COMMIT อยู่โหมดที่รอดิสก์ไหม (FULL = 2, EXTRA = 3)
    if (this.#probe && this.#onDiskFlush) {
      const wrote = int(this.#probe.changes.get()!, "n") > before;
      if (wrote && int(this.#probe.synchronous.get()!, "synchronous") >= 2) this.#onDiskFlush(operation);
    }
    return value;
  }

  /** ทำ fn ด้วย synchronous NORMAL (COMMIT ไม่ fsync) แล้วคืนโหมด FULL เสมอ แม้ fn ล้ม */
  #withoutDiskWait<T>(fn: () => T): T {
    this.#assertOpen();
    if (!this.#full) return fn();
    this.#db.exec("PRAGMA synchronous = NORMAL");
    this.#relaxed = true;
    try {
      return fn();
    } finally {
      this.#relaxed = false;
      this.#db.exec("PRAGMA synchronous = FULL");
    }
  }

  #assertOpen(): void {
    if (this.#closed) throw new Error("ระบบบันทึกปิดแล้ว");
  }
}

interface Statements {
  playerByKey: Query;
  playerById: Query;
  insertPlayer: StatementSync;
  insertReward: StatementSync;
  /** (G18.25) ใบรับรางวัลทีละหน้าตาม rowid ให้ตัวกวาด */
  rewardPage: Query;
  deleteRewardRow: StatementSync;
  /** (G18.76 G18.116) หน้าของตัวกวาดผลเก็บของ */
  pickupPage: Query;
  deleteFailedPickup: StatementSync;
  deleteClaimedPickup: StatementSync;
  tombstonePlayer: StatementSync;
  dropFriendLinksOf: StatementSync;
  dropFriendRequestsOf: StatementSync;
  updateProgress: StatementSync;
  stacksOf: Query;
  mergeTarget: Query;
  addQty: StatementSync;
  countStacks: Query;
  bagTotals: Query;
  insertStack: StatementSync;
  pickupById: Query;
  claimOf: Query;
  insertPickup: StatementSync;
  setLastMap: StatementSync;
  lastMapOf: Query;
  seeMap: StatementSync;
  mapsOf: Query;
  hotbarOf: Query;
  putHotbar: StatementSync;
  putSpot: StatementSync;
  dropSpot: StatementSync;
  putVitals: StatementSync;
  playedSince: Query;
  vitalsOf: Query;
  spotOf: Query;
  coinsOf: Query;
  addCoins: StatementSync;
  unlockedOfType: Query;
  takeQty: StatementSync;
  deleteStack: StatementSync;
  saleById: Query;
  insertSale: StatementSync;
  setLocked: StatementSync;
  stackOfPlayer: Query;
  insertSellLine: StatementSync;
  sellLinesOf: Query;
  insertEntry: StatementSync;
  pruneEntries: StatementSync;
  liveEntryOf: Query;
  liveEntriesOf: Query;
  takeEntryQty: StatementSync;
  deleteEntry: StatementSync;
  spendCoins: StatementSync;
  chargeCoins: StatementSync;
  buybackById: Query;
  insertBuybackRequest: StatementSync;
  buyById: Query;
  insertBuy: StatementSync;
  buyCartById: Query;
  insertBuyCart: StatementSync;
  useById: Query;
  useTarget: Query;
  insertUse: StatementSync;
  bagStackOf: Query;
  equippedOf: Query;
  equippedAt: Query;
  insertEquipped: StatementSync;
  deleteEquipped: StatementSync;
  restoreStack: StatementSync;
  equipById: Query;
  insertEquipRequest: StatementSync;
  storageOf: Query;
  storageAt: Query;
  insertStorage: StatementSync;
  addStorageQty: StatementSync;
  deleteStorage: StatementSync;
  storageById: Query;
  setStorageForge: StatementSync;
  accountStorageOf: Query;
  accountStorageAt: Query;
  insertAccountStorage: StatementSync;
  addAccountStorageQty: StatementSync;
  deleteAccountStorage: StatementSync;
  setAccountStorageForge: StatementSync;
  appearanceOf: Query;
  insertAppearance: StatementSync;
  nameOf: Query;
  nameKeyOwner: Query;
  nameRequestOf: Query;
  setChosenName: StatementSync;
  insertNameRequest: StatementSync;
  insertStorageRequest: StatementSync;
  questsOf: Query;
  questOf: Query;
  startQuest: StatementSync;
  insertQuestEvent: StatementSync;
  stepQuest: StatementSync;
  jobOf: Query;
  updateJob: StatementSync;
  growthOf: Query;
  skillsOf: Query;
  setStatsAdded: StatementSync;
  upsertSkill: StatementSync;
  growthRequestById: Query;
  insertGrowthRequest: StatementSync;
}

/** คำสั่ง SELECT ที่คืนแถวเป็น Row */
interface Query {
  get(...params: SQLInputValue[]): Row | undefined;
  all(...params: SQLInputValue[]): Row[];
}

function prepareStatements(db: DatabaseSync): Statements {
  const q = (sql: string) => db.prepare(sql) as unknown as Query;
  return {
    playerByKey: q("SELECT player_id, name, level, exp, look FROM players LEFT JOIN player_appearance USING(player_id) WHERE player_key = ?"),
    playerById: q("SELECT player_id, name, level, exp, look FROM players LEFT JOIN player_appearance USING(player_id) WHERE player_id = ?"),
    insertPlayer: db.prepare(
      "INSERT INTO players (player_id, player_key, name, level, exp, created_at, updated_at) VALUES (?, ?, ?, 1, 0, ?, ?)",
    ),
    insertReward: db.prepare(
      "INSERT INTO applied_rewards (player_id, reward_id, exp_gained, applied_at) VALUES (?, ?, ?, ?) ON CONFLICT DO NOTHING",
    ),
    rewardPage: q("SELECT rowid AS rid, player_id, reward_id FROM applied_rewards WHERE rowid > ? ORDER BY rowid LIMIT ?"),
    deleteRewardRow: db.prepare("DELETE FROM applied_rewards WHERE rowid = ?"),
    pickupPage: q("SELECT rowid AS rid, ok, claimed_drop_id, created_at FROM pickup_requests WHERE rowid > ? ORDER BY rowid LIMIT ?"),
    deleteFailedPickup: db.prepare("DELETE FROM pickup_requests WHERE rowid = ? AND ok = 0"),
    deleteClaimedPickup: db.prepare("DELETE FROM pickup_requests WHERE rowid = ? AND ok = 1 AND claimed_drop_id = ?"),
    tombstonePlayer: db.prepare("UPDATE players SET player_key = ?, name_key = NULL, updated_at = ? WHERE player_id = ? AND player_key = ?"),
    dropFriendLinksOf: db.prepare("DELETE FROM friend_links WHERE player_id = ? OR friend_id = ?"),
    dropFriendRequestsOf: db.prepare("DELETE FROM friend_requests WHERE from_id = ? OR to_id = ?"),
    updateProgress: db.prepare("UPDATE players SET level = ?, exp = ?, updated_at = ? WHERE player_id = ?"),
    stacksOf: q("SELECT stack_id, item_type_id, qty, locked, quality_json, (SELECT level FROM forge_levels WHERE stack_id=item_stacks.stack_id) AS forge_level FROM item_stacks WHERE player_id = ? ORDER BY rowid"),
    // (รอบ 10) ของใหม่ไม่รวมเข้ากองที่ล็อก (ล็อก = จำนวนในกองนั้นคงที่) เปิดกองใหม่แทน
    mergeTarget: q(
      "SELECT stack_id, qty, quality_json FROM item_stacks WHERE player_id = ? AND item_type_id = ? AND qty <= ? AND locked = 0 ORDER BY rowid DESC LIMIT 1",
    ),
    addQty: db.prepare("UPDATE item_stacks SET qty = qty + ? WHERE stack_id = ?"),
    bagTotals: q("SELECT item_type_id, SUM(qty) AS qty FROM item_stacks WHERE player_id = ? GROUP BY item_type_id"),
    countStacks: q("SELECT COUNT(*) AS n FROM item_stacks WHERE player_id = ?"),
    insertStack: db.prepare(
      "INSERT INTO item_stacks (stack_id, player_id, item_type_id, qty, created_at, quality_json) VALUES (?, ?, ?, ?, ?, ?)",
    ),
    pickupById: q("SELECT result_json FROM pickup_requests WHERE player_id = ? AND request_id = ?"),
    claimOf: q("SELECT 1 AS hit FROM pickup_requests WHERE claimed_drop_id = ?"),
    insertPickup: db.prepare(
      "INSERT INTO pickup_requests (player_id, request_id, drop_id, claimed_drop_id, ok, result_json, created_at)" +
        " VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT DO NOTHING",
    ),
    setLastMap: db.prepare("UPDATE players SET last_map_id = ?, updated_at = ? WHERE player_id = ?"),
    lastMapOf: q("SELECT last_map_id FROM players WHERE player_id = ?"),
    seeMap: db.prepare("INSERT OR IGNORE INTO player_maps (player_id, map_id, first_at) VALUES (?, ?, ?)"),
    mapsOf: q("SELECT map_id FROM player_maps WHERE player_id = ? ORDER BY first_at, map_id"),
    hotbarOf: q("SELECT layout FROM player_hotbars WHERE player_id = ?"),
    putHotbar: db.prepare(
      "INSERT INTO player_hotbars (player_id, layout, saved_at) SELECT player_id, ?, ? FROM players WHERE player_id = ?" +
        " ON CONFLICT (player_id) DO UPDATE SET layout = excluded.layout, saved_at = excluded.saved_at",
    ),
    // (G1.30) เขียนเฉพาะเมื่อแมพล่าสุดของคนนี้คือแมพของจุดนั้น
    putSpot: db.prepare(
      "INSERT INTO player_spots (player_id, map_id, x, y, saved_at) SELECT player_id, last_map_id, ?, ?, ? FROM players WHERE player_id = ? AND last_map_id = ?" +
        " ON CONFLICT (player_id) DO UPDATE SET map_id = excluded.map_id, x = excluded.x, y = excluded.y, saved_at = excluded.saved_at",
    ),
    dropSpot: db.prepare("DELETE FROM player_spots WHERE player_id = ?"),
    playedSince: q(
      "SELECT player_id, player_key FROM players WHERE player_id IN" +
        " (SELECT player_id FROM player_vitals WHERE saved_at >= ? UNION SELECT player_id FROM player_spots WHERE saved_at >= ?)",
    ),
    putVitals: db.prepare(
      "INSERT INTO player_vitals (player_id, map_id, hp, mp, saved_at) VALUES (?, ?, ?, ?, ?)" +
        " ON CONFLICT (player_id) DO UPDATE SET map_id = excluded.map_id, hp = excluded.hp, mp = excluded.mp, saved_at = excluded.saved_at",
    ),
    vitalsOf: q(
      // (G4.62) ไม่มีจุดยืน = ล้มแล้วแมพล่าสุดเป็นเมือง: ใช้เลือดที่จดตอนล้ม · มีจุดยืนต้องจดพร้อมกัน (กันค่าเก่าค้าง)
      "SELECT v.map_id AS map_id, v.hp AS hp, v.mp AS mp FROM player_vitals v LEFT JOIN player_spots s ON s.player_id = v.player_id" +
        " WHERE v.player_id = ? AND (s.player_id IS NULL OR (s.map_id = v.map_id AND s.saved_at = v.saved_at))",
    ),
    spotOf: q("SELECT map_id, x, y FROM player_spots WHERE player_id = ?"),
    coinsOf: q("SELECT coins FROM players WHERE player_id = ?"),
    addCoins: db.prepare("UPDATE players SET coins = coins + ?, updated_at = ? WHERE player_id = ?"),
    unlockedOfType: q(
      "SELECT stack_id, qty, quality_json FROM item_stacks WHERE player_id = ? AND item_type_id = ? AND locked = 0 ORDER BY qty ASC, rowid ASC",
    ),
    takeQty: db.prepare("UPDATE item_stacks SET qty = qty - ? WHERE stack_id = ?"),
    deleteStack: db.prepare("DELETE FROM item_stacks WHERE stack_id = ?"),
    saleById: q(
      "SELECT request_id, npc_id, item_type_id, qty, coins_gained FROM sell_requests WHERE player_id = ? AND request_id = ?",
    ),
    insertSale: db.prepare(
      "INSERT INTO sell_requests (player_id, request_id, npc_id, item_type_id, qty, coins_gained, created_at, kind) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
    ),
    setLocked: db.prepare("UPDATE item_stacks SET locked = ? WHERE stack_id = ? AND player_id = ?"),
    stackOfPlayer: q("SELECT item_type_id, qty, locked, quality_json FROM item_stacks WHERE stack_id = ? AND player_id = ?"),
    insertSellLine: db.prepare(
      "INSERT INTO sell_lines (player_id, request_id, line_no, stack_id, item_type_id, qty, price) VALUES (?, ?, ?, ?, ?, ?, ?)",
    ),
    sellLinesOf: q(
      "SELECT stack_id, item_type_id, qty, price FROM sell_lines WHERE player_id = ? AND request_id = ? ORDER BY line_no",
    ),
    insertEntry: db.prepare(
      "INSERT INTO buyback_entries (entry_id, player_id, request_id, item_type_id, qty, price, sold_at, expires_at, quality_json) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
    ),
    pruneEntries: db.prepare(
      "DELETE FROM buyback_entries WHERE player_id = ? AND (expires_at <= ? OR entry_id NOT IN (" +
        "SELECT entry_id FROM buyback_entries WHERE player_id = ? AND expires_at > ? ORDER BY sold_at DESC, rowid DESC LIMIT ?))",
    ),
    liveEntryOf: q(
      "SELECT item_type_id, qty, price, quality_json, forge_level FROM buyback_entries WHERE entry_id = ? AND player_id = ? AND expires_at > ?",
    ),
    liveEntriesOf: q(
      "SELECT entry_id, item_type_id, qty, price, sold_at, expires_at, quality_json, forge_level FROM buyback_entries" +
        " WHERE player_id = ? AND expires_at > ? ORDER BY sold_at DESC, rowid DESC LIMIT ?",
    ),
    takeEntryQty: db.prepare("UPDATE buyback_entries SET qty = qty - ? WHERE entry_id = ?"),
    deleteEntry: db.prepare("DELETE FROM buyback_entries WHERE entry_id = ?"),
    spendCoins: db.prepare("UPDATE players SET coins = coins - ?, updated_at = ? WHERE player_id = ?"),
    chargeCoins: db.prepare("UPDATE players SET coins = coins - ?, updated_at = ? WHERE player_id = ? AND coins >= ?"),
    buybackById: q("SELECT result_json FROM buyback_requests WHERE player_id = ? AND request_id = ?"),
    insertBuybackRequest: db.prepare(
      "INSERT INTO buyback_requests (player_id, request_id, npc_id, coins_spent, result_json, created_at) VALUES (?, ?, ?, ?, ?, ?)",
    ),
    buyById: q("SELECT request_id, npc_id, item_type_id, qty, coins_spent FROM buy_requests WHERE player_id = ? AND request_id = ?"),
    insertBuy: db.prepare(
      "INSERT INTO buy_requests (player_id, request_id, npc_id, item_type_id, qty, coins_spent, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
    ),
    buyCartById: q("SELECT result_json FROM buy_cart_requests WHERE player_id = ? AND request_id = ?"),
    insertBuyCart: db.prepare(
      "INSERT INTO buy_cart_requests (player_id, request_id, npc_id, coins_spent, result_json, created_at) VALUES (?, ?, ?, ?, ?, ?)",
    ),
    useById: q(
      "SELECT request_id, item_type_id, healed, hp_after, ready_at FROM item_use_requests WHERE player_id = ? AND request_id = ?",
    ),
    // ใช้จากกองที่ไม่ล็อกก่อน (ล็อก = จำนวนในกองคงที่) แล้วกองเล็กก่อน (ช่องว่างเร็ว) · มีแต่กองล็อก = ใช้จากกองล็อก
    useTarget: q(
      "SELECT stack_id, qty, quality_json FROM item_stacks WHERE player_id = ? AND item_type_id = ? ORDER BY locked ASC, qty ASC, rowid ASC LIMIT 1",
    ),
    insertUse: db.prepare(
      "INSERT INTO item_use_requests (player_id, request_id, item_type_id, stack_id, healed, hp_after, ready_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
    ),
    bagStackOf: q("SELECT item_type_id, qty, locked, created_at, quality_json FROM item_stacks WHERE stack_id = ? AND player_id = ?"),
    equippedOf: q("SELECT slot, stack_id, item_type_id, locked, quality_json, (SELECT level FROM forge_levels WHERE stack_id=equipped_items.stack_id) AS forge_level FROM equipped_items WHERE player_id = ?"),
    equippedAt: q("SELECT stack_id, item_type_id, locked, created_at, quality_json FROM equipped_items WHERE player_id = ? AND slot = ?"),
    insertEquipped: db.prepare(
      "INSERT INTO equipped_items (player_id, slot, stack_id, item_type_id, locked, created_at, equipped_at, quality_json) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
    ),
    deleteEquipped: db.prepare("DELETE FROM equipped_items WHERE player_id = ? AND slot = ?"),
    // ถอดกลับ: 1 ชิ้น รหัสกองเดิม created_at และ locked เดิม (ต่อท้ายกระเป๋าตาม rowid)
    restoreStack: db.prepare(
      "INSERT INTO item_stacks (stack_id, player_id, item_type_id, qty, created_at, locked, quality_json) VALUES (?, ?, ?, 1, ?, ?, ?)",
    ),
    equipById: q("SELECT result_json FROM equip_requests WHERE player_id = ? AND request_id = ?"),
    insertEquipRequest: db.prepare(
      "INSERT INTO equip_requests (player_id, request_id, kind, slot, stack_id, result_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
    ),
    storageOf: q("SELECT slot, item_type_id, qty, quality_json, forge_level FROM storage_stacks WHERE player_id = ? ORDER BY slot"),
    storageAt: q("SELECT item_type_id, qty, quality_json, forge_level FROM storage_stacks WHERE player_id = ? AND slot = ?"),
    insertStorage: db.prepare(
      "INSERT INTO storage_stacks (player_id, slot, item_type_id, qty, created_at, updated_at, quality_json) VALUES (?, ?, ?, ?, ?, ?, ?)",
    ),
    addStorageQty: db.prepare("UPDATE storage_stacks SET qty = qty + ?, updated_at = ? WHERE player_id = ? AND slot = ?"),
    deleteStorage: db.prepare("DELETE FROM storage_stacks WHERE player_id = ? AND slot = ?"),
    storageById: q("SELECT result_json FROM storage_requests WHERE player_id = ? AND request_id = ?"),
    setStorageForge: db.prepare("UPDATE storage_stacks SET forge_level=? WHERE player_id=? AND slot=?"),
    accountStorageOf:q("SELECT slot,item_type_id,qty,quality_json,forge_level FROM account_storage_stacks WHERE account_id=? ORDER BY slot"),
    accountStorageAt:q("SELECT item_type_id,qty,quality_json,forge_level FROM account_storage_stacks WHERE account_id=? AND slot=?"),
    insertAccountStorage:db.prepare("INSERT INTO account_storage_stacks(account_id,slot,item_type_id,qty,created_at,updated_at,quality_json) VALUES(?,?,?,?,?,?,?)"),
    addAccountStorageQty:db.prepare("UPDATE account_storage_stacks SET qty=qty+?,updated_at=? WHERE account_id=? AND slot=?"),
    deleteAccountStorage:db.prepare("DELETE FROM account_storage_stacks WHERE account_id=? AND slot=?"),
    setAccountStorageForge:db.prepare("UPDATE account_storage_stacks SET forge_level=? WHERE account_id=? AND slot=?"),
    // (รุ่น 10 G1.2) ตั้งชื่อ
    appearanceOf: q("SELECT look FROM player_appearance WHERE player_id = ?"),
    insertAppearance: db.prepare("INSERT INTO player_appearance (player_id, look) VALUES (?, ?)"),
    nameOf: q("SELECT name, name_chosen FROM players WHERE player_id = ?"),
    nameKeyOwner: q("SELECT player_id FROM players WHERE name_key = ?"),
    nameRequestOf: q("SELECT name FROM name_requests WHERE player_id = ? AND request_id = ?"),
    setChosenName: db.prepare("UPDATE players SET name = ?, name_key = ?, name_chosen = 1, updated_at = ? WHERE player_id = ? AND name_chosen = 0"),
    insertNameRequest: db.prepare("INSERT INTO name_requests (player_id, request_id, name, created_at) VALUES (?, ?, ?, ?) ON CONFLICT DO NOTHING"),
    insertStorageRequest: db.prepare(
      "INSERT INTO storage_requests (player_id, request_id, kind, item_type_id, qty, result_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
    ),
    questsOf: q("SELECT quest_id, progress, goal FROM quest_progress WHERE player_id = ? ORDER BY rowid"),
    questOf: q("SELECT quest_id, progress, goal FROM quest_progress WHERE player_id = ? AND quest_id = ?"),
    startQuest: db.prepare(
      "INSERT INTO quest_progress (player_id, quest_id, progress, goal, completed_at, updated_at)" +
        " VALUES (?, ?, 0, ?, NULL, ?) ON CONFLICT DO NOTHING",
    ),
    insertQuestEvent: db.prepare(
      "INSERT INTO quest_events (player_id, quest_id, event_id, created_at) VALUES (?, ?, ?, ?) ON CONFLICT DO NOTHING",
    ),
    stepQuest: db.prepare(
      "UPDATE quest_progress SET progress = progress + 1," +
        " completed_at = CASE WHEN progress + 1 >= goal THEN ? ELSE NULL END, updated_at = ?" +
        " WHERE player_id = ? AND quest_id = ? AND progress < goal",
    ),
    // (รุ่น 5) ระบบเติบโต
    jobOf: q("SELECT job_id, job_level, job_exp FROM players WHERE player_id = ?"),
    updateJob: db.prepare("UPDATE players SET job_level = ?, job_exp = ?, updated_at = ? WHERE player_id = ?"),
    growthOf: q(
      "SELECT job_id, job_level, job_exp, str_added, agi_added, vit_added, int_added, dex_added, luk_added FROM players WHERE player_id = ?",
    ),
    skillsOf: q("SELECT skill_id, learned FROM skill_ranks WHERE player_id = ? ORDER BY skill_id"),
    setStatsAdded: db.prepare(
      "UPDATE players SET str_added = ?, agi_added = ?, vit_added = ?, int_added = ?, dex_added = ?, luk_added = ?, updated_at = ? WHERE player_id = ?",
    ),
    upsertSkill: db.prepare(
      "INSERT INTO skill_ranks (player_id, skill_id, learned, updated_at) VALUES (?, ?, ?, ?)" +
        " ON CONFLICT (player_id, skill_id) DO UPDATE SET learned = excluded.learned, updated_at = excluded.updated_at",
    ),
    growthRequestById: q(
      "SELECT applied_json, points_spent FROM growth_requests WHERE player_id = ? AND kind = ? AND request_id = ?",
    ),
    insertGrowthRequest: db.prepare(
      "INSERT INTO growth_requests (player_id, kind, request_id, applied_json, points_spent, created_at) VALUES (?, ?, ?, ?, ?, ?)",
    ),
  };
}

function isAhead(level: number, exp: number, oldLevel: number, oldExp: number): boolean {
  return level > oldLevel || (level === oldLevel && exp >= oldExp);
}

function toProgress(row: Row): PlayerProgress {
  return { ...appearanceFields(row.look), playerId: str(row, "player_id"), name: str(row, "name"), level: int(row, "level"), exp: int(row, "exp") };
}

function toQuest(row: Row): QuestRecord {
  const progress = int(row, "progress");
  const goal = int(row, "goal");
  return { questId: str(row, "quest_id"), progress, goal, completed: progress >= goal };
}

/** (รอบ 10) ใส่ locked เฉพาะกองที่ล็อก (กองปกติหน้าตาเหมือนเดิม) */
function toStack(row: Row): ItemStack {
  const stack: ItemStack = { ...qualityOf(row), stackId: str(row, "stack_id"), itemTypeId: str(row, "item_type_id"), qty: int(row, "qty") };
  if (row["locked"] === 1) stack.locked = true;
  if (row.forge_level) stack.forgeLevel = Number(row.forge_level);
  return stack;
}

function toEquipped(row: Row): EquippedItem {
  const slot = str(row, "slot");
  if (!isEquipSlot(slot)) throw new Error(`ช่องสวมในฐานข้อมูลไม่รู้จัก ${slot}`);
  return { ...qualityOf(row), slot, ...(row.locked ? { locked: true } : {}), ...(row.forge_level ? { forgeLevel: Number(row.forge_level) } : {}), stackId: str(row, "stack_id"), itemTypeId: str(row, "item_type_id") };
}

function toStored(row: Row): StoredStack {
  return { ...qualityOf(row), ...(row.forge_level ? { forgeLevel: Number(row.forge_level) } : {}), slot: int(row, "slot"), itemTypeId: str(row, "item_type_id"), qty: int(row, "qty") };
}

function toEntry(row: Row): BuybackEntry {
  return {
    ...qualityOf(row),
    ...(row.forge_level ? { forgeLevel: Number(row.forge_level) } : {}),
    entryId: str(row, "entry_id"),
    itemTypeId: str(row, "item_type_id"),
    qty: int(row, "qty"),
    price: int(row, "price"),
    soldAt: int(row, "sold_at"),
    expiresAt: int(row, "expires_at"),
  };
}

// G7.22 · A brew is a zero-coin store receipt. Keep its persisted key prefix fixed
// beyond every valid client requestId so buying and brewing can reuse the same ID.
const BREW_KEY_PREFIX = "brew:".padEnd(129, ":");
if (MAX_REQUEST_ID_LENGTH >= BREW_KEY_PREFIX.length) throw new Error("Reserved brew receipt key overlaps client request IDs");

/** (รอบ 10) ยกเลิกรายการฐานข้อมูลพร้อมผล (โยนจากใน #transaction แล้วรับข้างนอก รายการย้อนกลับทั้งหมด) */
class Abort<T> extends Error {
  constructor(readonly value: T) {
    super("ยกเลิกรายการ");
  }
}

/** บรรทัดของตะกร้า: มีอย่างน้อย 1 บรรทัด รหัสเป็นข้อความไม่ว่างและไม่ซ้ำ จำนวนเต็มตั้งแต่ 1 (บริการร้านตรวจและตอบเหตุก่อนแล้ว) */
function assertLines<K extends string>(lines: readonly ({ qty: number } & Record<K, string>)[], key: K): void {
  if (!Array.isArray(lines) || lines.length === 0) throw new TypeError("ต้องมีอย่างน้อย 1 บรรทัด");
  const seen = new Set<string>();
  for (const line of lines) {
    assertText(line[key], key);
    assertInt(line.qty, "qty", 1);
    if (seen.has(line[key])) throw new TypeError(`${key} ซ้ำในคำขอเดียว`);
    seen.add(line[key]);
  }
}

function assertWindow(w: BuybackWindow): void {
  assertInt(w.now, "now", 0);
  assertInt(w.maxEntries, "maxEntries", 0);
  assertInt(w.windowMs, "windowMs", 0);
}

function walletLine(coins: number): ItemStack {
  return { stackId: WALLET_STACK_ID, itemTypeId: ITEM.coin, qty: coins };
}

function toSale(row: Row): SaleRecord {
  return {
    requestId: str(row, "request_id"),
    npcId: str(row, "npc_id"),
    itemTypeId: str(row, "item_type_id"),
    qty: int(row, "qty"),
    coinsGained: int(row, "coins_gained"),
  };
}

function toBuy(row: Row): BuyRecord {
  return {
    requestId: str(row, "request_id"),
    npcId: str(row, "npc_id"),
    itemTypeId: str(row, "item_type_id"),
    qty: int(row, "qty"),
    coinsSpent: int(row, "coins_spent"),
  };
}

function toUse(row: Row): UseRecord {
  return {
    requestId: str(row, "request_id"),
    itemTypeId: str(row, "item_type_id"),
    healed: int(row, "healed"),
    hpAfter: int(row, "hp_after"),
    readyAt: int(row, "ready_at"),
  };
}

function parseResult(row: Row): PickupResult {
  return JSON.parse(str(row, "result_json")) as PickupResult;
}

function str(row: Row, key: string): string {
  const value = row[key];
  if (typeof value !== "string") throw new Error(`คอลัมน์ ${key} ไม่ใช่ข้อความ`);
  return value;
}

function int(row: Row, key: string): number {
  const value = row[key];
  if (typeof value !== "number") throw new Error(`คอลัมน์ ${key} ไม่ใช่ตัวเลข`);
  return value;
}

function assertText(value: unknown, label: string): asserts value is string {
  if (typeof value !== "string" || value.length === 0) throw new TypeError(`${label} ต้องเป็นข้อความที่ไม่ว่าง`);
}

function assertSpot(p: { x: number; y: number }): void {
  if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) throw new TypeError("จุดยืนต้องเป็นตัวเลข");
}

function assertInt(value: unknown, label: string, min: number): asserts value is number {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < min) {
    throw new TypeError(`${label} ต้องเป็นจำนวนเต็มตั้งแต่ ${min} ขึ้นไป`);
  }
}

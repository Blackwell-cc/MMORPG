import * as soulPlayer from "../art/soul/player.mjs";
import * as PathFX from "../art/world/archer-ii-fx.mjs";
import { GUILD_ACTION, GUILD_NOTICE, GUILD_PROGRESS, GUILD_RESULT, GUILD_STATE, type GuildAction, type GuildNotice, type GuildProgress, type GuildSnapshot, type GuildResult } from "@upclass/shared/guild.ts";
import { C2S as ForgeC2S, S2C as ForgeS2C } from "@upclass/shared";
import type { ForgeResult, ForgeMessage } from "@upclass/shared/data/forge.ts";
import type { MapsSeenEvent } from "@upclass/shared";
import type { WarpMessage, WarpResult } from "@upclass/shared/data/warp.ts";
// การเชื่อมต่อเซิร์ฟเวอร์จริงด้วย @colyseus/sdk 0.18 · ฐานจากหัวหน้า ลูกทีม ค เป็นเจ้าของต่อ
//
// การต่อใหม่ (เกณฑ์ข้อ 6 ฝั่งเกม) มี 3 ชั้น:
// 1. หลุดกลางทาง: ใช้การต่อใหม่อัตโนมัติของ SDK (ห้องเดิม sessionId เดิม สถานะเดิม)
//    ตั้งให้ลองต่อเนื่องครอบคลุม RECONNECT_WINDOW_SECONDS ที่เซิร์ฟเวอร์เก็บตัวละครไว้
// 2. รีเฟรชหน้าหรือเปิดแท็บที่ปิดไปกลับมา: ใช้ reconnectionToken ที่เก็บใน sessionStorage
//    เก็บแยกต่อแท็บ เพื่อไม่ให้แท็บที่สองไปแย่งตัวละครของแท็บแรก
// 3. ต่อห้องเดิมไม่ได้แล้ว (หมดเวลา หรือเซิร์ฟเวอร์เปิดใหม่): เข้าห้องใหม่ด้วย playerKey เดิม
//    เซิร์ฟเวอร์โหลดเลเวลและกระเป๋าจากที่บันทึกไว้ ฉากล้างภาพเก่าแล้ววาดใหม่ทั้งหมด
//    ห้องที่เข้าใหม่คือห้องของแมพล่าสุดในแท็บนี้ (จำใน sessionStorage) ไม่มีก็ทุ่ง
//
// ย้ายแมพ (S2C.transfer): ออกห้องเดิมแบบตั้งใจ แล้วเข้าห้อง roomName พร้อม transferTicket
// - ตั๋วใช้ได้ครั้งเดียว เซิร์ฟเวอร์ตัดสินจุดยืน ตั๋วผิดหรือหมดอายุ = จุดเกิดปกติ จึงลองเข้าซ้ำด้วยตั๋วเดิมได้เสมอ
// - ข้อความ transfer ซ้ำ (เช่นต่อใหม่แล้วเซิร์ฟเวอร์ส่งตั๋วเดิมอีกครั้ง) ใช้ตั๋วเดิม ไม่เริ่มย้ายซ้ำ
// - รีเฟรชหน้ากลางทาง: จำตั๋วและห้องปลายทางไว้ในแท็บ เข้าห้องปลายทางด้วยตั๋วเดิม
//
// เข้าห้องผิด (12 ธ.ค. รอบ 2 · ทีม ข): เซิร์ฟเวอร์ปฏิเสธด้วย JOIN_REDIRECT_CODE (4310) พร้อมห้องที่ตัวละครต้องอยู่
// - readJoinRedirect(err) → เข้าห้อง roomName นั้นด้วย {playerKey, name} ไม่มีตั๋ว ตามติดกันได้ไม่เกิน MAX_JOIN_REDIRECTS ครั้ง
//   ครั้งที่เกินนั้นหยุดเชื่อมต่อ (สถานะ stopped) ไม่วนลองใหม่
// - เปิดเกมใหม่ (แท็บใหม่ ไม่มีห้องที่จำไว้): (G9.90) ขอตั๋วบัญชีพร้อมถามแมพของตัวละคร แล้วเข้าห้องนั้นตั้งแต่ครั้งแรก
//   (entryHintRoom) · ไม่มีคำตอบ แมพไม่มีห้องในไฟล์นี้ หรือเซิร์ฟเวอร์ไม่มีระบบบัญชี = เข้าทุ่งก่อนแล้วถูกพาไปเหมือนเดิม
// ถูกปิดด้วย CLOSE_CODE_MOVED (4311): ตัวละครเข้าห้องใหม่จากหน้าอื่นแล้ว หน้านี้ไม่ต่อใหม่อัตโนมัติ (สถานะ moved)
//
// เข้าห้องค้างครึ่งทาง (ลูกทีม ก 14 ธ.ค. รอบ 19 · ../logic/join-timeout.ts): SDK ไม่มีเวลาหมดของการเข้าห้อง
// - ทุกครั้งที่เข้าห้อง (reconnect ด้วยรหัส และ joinOrCreate) รอไม่เกิน JOIN_TIMEOUT_MS แล้วลองใหม่ ("กำลังลองเชื่อมต่อใหม่…")
// - หมดเวลาติดกัน JOIN_TIMEOUTS_BEFORE_GIVING_UP ครั้ง: หยุด (สถานะ stopped ส่ง canRetry) ฉากขึ้นปุ่ม "ลองอีกครั้ง" → retryNow()
// - ครั้งที่หมดเวลาไปแล้วแต่ได้ห้องทีหลัง: ออกจากห้องนั้นทันที ไม่ใช้ (กันเข้าซ้อน) · การตาม 4310 ทำงานเหมือนเดิม
import { Client, CloseCode, type Room } from "@colyseus/sdk";
import { LEVEL30_GIFT_MESSAGE, type Level30GiftView } from "@upclass/shared/data/level30-gift.ts";
import { CLASS_PATH_MESSAGE, type ClassPathView } from "@upclass/shared/data/class-path-quest.ts";
import { MAIN_QUEST_ACTION, MAIN_QUEST_STATE, MAIN_QUEST_RESULT, type MainQuestAction, type MainQuestView, type MainQuestResult } from "@upclass/shared/data/main-quests.ts";
import { SURVEY_STARTED, type SurveyStarted } from "@upclass/shared/data/survey.ts";
import { TUTORIAL_CONFIRM_MESSAGE, TUTORIAL_MESSAGE, TUTORIAL_RESULT_MESSAGE, type TutorialConfirmMessage, type TutorialEvent, type TutorialResult } from "./tutorial-protocol.ts";
import {
  RECONNECT_WINDOW_SECONDS,
  ROOM_FIELD,
  S2C,
  type OnlineEvent,
  C2S,
  type AllocateStatsMessage,
  type AttackMessage,
  type DashMessage,
  type LearnSkillsMessage,
  type InputMessage,
  type InteractMessage,
  type JoinOptions,
  type PartyAction,
  type FriendMessage,
  type ProfileMessage,
  type PickupMessage,
  type TransferEvent,
  type JoinRedirect,
  type ChatBlockMessage,
  type ChatBlocksEvent,
  type ChatEvent,
  type ChatReportMessage,
  type ChatReportResult,
  type FeedbackResult,
  type FeedbackSendMessage,
  type ChatResult,
  type ChatSendMessage,
  type AutoAreaMessage,
  type MonsterSitesEvent,
  type ReviveMessage,
  type ReviveResult,
} from "@upclass/shared";
import { ROOM_TOWN, roomForMap, TRANSFER_TICKET_MS } from "@upclass/shared/data/world.ts";
import { TUNING } from "../config/tuning.ts";
import { INTERACT, INTERACTION_STATE, type InteractionRequest } from "@upclass/shared/player-interaction.ts";
import { TH, type LinkStatus } from "../logic/text-th.ts";
import { readInviteReject, readServerFull, type BetaJoinOptions } from "@upclass/shared/beta.ts";
import { serverText } from "../logic/server-words.ts";
import { INVITE_REFRESH_HINT, forgetInviteCode } from "../logic/invite-code.ts";
import type { UpdateNoticeEvent } from "@upclass/shared/update-news.ts";
import { pageBuild, updateRead, updateUnread } from "../logic/update-notice.ts";
import { reconnectPlan } from "../logic/world-rules.ts";
import { pickerHref } from "../logic/class-pick.ts";
import { MAX_JOIN_REDIRECTS, classifyJoinError, isRenameRequired, leaveAction } from "../logic/join.ts";
import { JOIN_RETRY_DELAY_MS, JOIN_TIMEOUT_MS, JOIN_TIMEOUTS_BEFORE_GIVING_UP, afterJoinTimeout, isJoinTimeout, withJoinTimeout } from "../logic/join-timeout.ts";
import { LinkEmitter, type FieldStateLike, type GameLink, type LinkEvents } from "./link.ts";

/** (G11.2 แชมป์ ทีม E) ชนิดคำขอปาร์ตี้ → ชื่อข้อความ */
const PARTY_MESSAGE: Record<PartyAction, string> = {
  create: C2S.partyCreate,
  invite: C2S.partyInvite,
  ask: C2S.partyAsk,
  answer: C2S.partyAnswer,
  leave: C2S.partyLeave,
  kick: C2S.partyKick,
  lead: C2S.partyLead,
  follow: C2S.partyFollow,
  rules: C2S.partyRules,
  listing: C2S.partyListing,
};
import {
  BREW_POTION_MESSAGE,
  BREW_POTION_RESULT_MESSAGE,
  type BrewPotionMessage,
  type BrewPotionResult,
  BUY_CART_MESSAGE,
  BUY_CART_RESULT_MESSAGE,
  BUY_MESSAGE,
  BUY_RESULT_MESSAGE,
  USE_ITEM_MESSAGE,
  USE_ITEM_RESULT_MESSAGE,
  EQUIP_MESSAGE,
  EQUIP_RESULT_MESSAGE,
  UNEQUIP_MESSAGE,
  STORAGE_DEPOSIT_MESSAGE,
  STORAGE_RESULT_MESSAGE,
  STORAGE_WITHDRAW_MESSAGE,
  type EquipMessage,
  type EquipResult,
  type UnequipMessage,
  type StorageDepositMessage,
  type StorageResult,
  type StorageWithdrawMessage,
  type BuyCartMessage,
  type BuyCartResult,
  type BuyMessage,
  type BuyResult,
  type UseItemMessage,
  type UseItemResult,
} from "./shop-protocol.ts";
import { CHOOSE_NAME_MESSAGE, NAME_REQUIRED_MESSAGE, NAME_RESULT_MESSAGE, type ChooseNameMessage, type NameRequiredEvent, type NameResult } from "./name-protocol.ts";
import {
  BUYBACK_MESSAGE,
  BUYBACK_RESULT_MESSAGE,
  LOCK_MESSAGE,
  LOCK_RESULT_MESSAGE,
  SELL_CART_MESSAGE,
  SELL_CART_RESULT_MESSAGE,
  SELL_MESSAGE,
  SELL_RESULT_MESSAGE,
  type BuybackMessage,
  type BuybackResult,
  type LockItemMessage,
  type LockResult,
  type SellCartMessage,
  type SellCartResult,
  type SellMessage,
  type SellResult,
} from "./shop-protocol.ts";

const TOKEN_STORAGE = "upclass.reconnect";
const ROOM_STORAGE = "upclass.room";

// (G18.61) ที่อยู่เซิร์ฟเวอร์และรหัสเครื่องย้ายไป endpoint.ts (ไฟล์เบาสำหรับขั้นก่อนเข้าเกม) · ส่งต่อจากที่นี่เหมือนเดิม
import { defaultEndpoint, getPlayerKey } from "./endpoint.ts";
import { watchPageClose } from "./page-close.ts";
export { defaultEndpoint, getPlayerKey, playerName, playerSlot } from "./endpoint.ts";

export async function joinField(name: string): Promise<Room> {
  const client = new Client(defaultEndpoint());
  const options: JoinOptions = { playerKey: getPlayerKey(), name };
  return client.joinOrCreate(ROOM_FIELD, options);
}

/**
 * ทดสอบเท่านั้น (ตอนพัฒนา): ?map=town-01 เข้าห้องของแมพนั้นตรง ๆ แทนทุ่ง (ประตูเมืองในแมพจริงยังปิด)
 * ไม่มีผลในไฟล์ที่ build จริง · แมพที่ไม่มีห้องรองรับได้ undefined (ใช้ทุ่งตามเดิม)
 * เซิร์ฟเวอร์ยังตัดสินเอง: ตัวละครต้องอยู่แมพอื่นจะถูกพากลับด้วย JOIN_REDIRECT_CODE (ตัวละครใหม่ = ทุ่ง)
 */
export function testMapRoom(search = location.search, dev = import.meta.env.DEV): string | undefined {
  if (!dev) return undefined;
  const mapId = new URLSearchParams(search).get("map");
  return mapId ? roomForMap(mapId) : undefined;
}

/**
 * (G9.90 แชมป์ ทีม H 25 ธ.ค. 2026) แมพจากคำตอบเข้าเกม (/account-api/ticket) → ห้องที่ขอครั้งแรก
 * ใช้เฉพาะชื่อแมพที่มีห้องเปิดในไฟล์เกมนี้ (roomForMap) · อย่างอื่น = undefined (ขอห้องตามลำดับเดิม)
 * เป็นแค่คำใบ้: เซิร์ฟเวอร์ยังตัดสินทุกครั้ง คำใบ้ผิดหรือเก่า = ถูกพาไปห้องที่ถูกด้วย 4310 เหมือนเดิม
 */
export function entryHintRoom(map: unknown): string | undefined {
  return typeof map === "string" && /^[a-z0-9-]{1,48}$/.test(map) ? roomForMap(map) : undefined;
}

/** (G9.90) ผลของด่านบัญชีก่อนเข้าห้อง: ตั๋วบัญชี ช่องตัวละคร และแมพที่ตัวละครจะได้เข้า (เมื่อขอ) */
export interface AccountPass {
  ticket?: string;
  slot: string;
  map?: string;
}

/** (G9.90) ด่านบัญชีก่อนเข้าห้องแต่ละครั้ง · wantMap = ขอแมพของตัวละครมาด้วย · undefined = เซิร์ฟเวอร์ไม่มีระบบบัญชี */
export type AccountGate = (wantMap: boolean) => Promise<AccountPass | undefined>;

/** เก็บ reconnectionToken ต่อแท็บ อายุไม่เกินช่วงที่เซิร์ฟเวอร์เก็บตัวละครไว้ */
class TokenStore {
  constructor(private readonly key: string) {}

  load(): string | undefined {
    try {
      const raw = sessionStorage.getItem(this.key);
      if (!raw) return undefined;
      const { token, savedAt } = JSON.parse(raw) as { token?: string; savedAt?: number };
      if (!token || !savedAt || Date.now() - savedAt > RECONNECT_WINDOW_SECONDS * 1000) return undefined;
      return token;
    } catch {
      return undefined;
    }
  }

  save(token: string | undefined): void {
    if (!token) return;
    try {
      sessionStorage.setItem(this.key, JSON.stringify({ token, savedAt: Date.now() }));
    } catch {
      /* โหมดส่วนตัวบางแบบเขียนไม่ได้ ไม่เป็นไร */
    }
  }

  /** ต่ออายุทุกครั้งที่ยังเชื่อมต่ออยู่ เวลาที่นับจึงเริ่มจากตอนหลุดจริง */
  touch(token: string | undefined): void {
    this.save(token);
  }

  clear(): void {
    try {
      sessionStorage.removeItem(this.key);
    } catch {
      /* ไม่เป็นไร */
    }
  }
}

/**
 * ห้องล่าสุดของแท็บนี้ และตั๋วย้ายแมพที่ยังไม่ได้ใช้ (รีเฟรชกลางทางแล้วยังไปถึงห้องปลายทางด้วยตั๋วเดิม)
 * ตั๋วเก็บไม่เกินอายุตั๋ว (TRANSFER_TICKET_MS) เซิร์ฟเวอร์ยังตรวจตั๋วเองทุกครั้ง
 */
class RoomMemory {
  constructor(private readonly key: string) {}

  load(): { roomName: string; ticket?: string } | undefined {
    try {
      const raw = sessionStorage.getItem(this.key);
      if (!raw) return undefined;
      const v = JSON.parse(raw) as { roomName?: string; ticket?: string; ticketAt?: number };
      if (!v.roomName) return undefined;
      const fresh = v.ticket && v.ticketAt && Date.now() - v.ticketAt < TRANSFER_TICKET_MS;
      return fresh ? { roomName: v.roomName, ticket: v.ticket! } : { roomName: v.roomName };
    } catch {
      return undefined;
    }
  }

  save(roomName: string, ticket?: string): void {
    try {
      sessionStorage.setItem(this.key, JSON.stringify(ticket ? { roomName, ticket, ticketAt: Date.now() } : { roomName }));
    } catch {
      /* เขียนไม่ได้ ไม่เป็นไร รีเฟรชแล้วกลับทุ่ง */
    }
  }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** ส่วนของ Client ที่ใช้เข้าห้อง (เทสต์ส่งตัวปลอมแทนได้) */
export type JoinClient = Pick<Client, "joinOrCreate" | "reconnect">;

export class ColyseusLink implements GameLink {
  readonly isFake = false;
  private _status: LinkStatus = "connecting";
  entryName: "checking" | "ready" | "failed" = "checking";
  private room: Room | undefined;
  private readonly client: JoinClient;
  private readonly emitter = new LinkEmitter();
  private readonly tokens: TokenStore;
  private readonly joinOptions: BetaJoinOptions & {clericTrial?:boolean;accountTicket?:string;accountSlot?:string};
  private rtt: number = TUNING.rttFallbackMs;
  /** (G9.95) เวลาที่ได้ปิงจริงล่าสุด (performance.now) · 0 = ยังไม่เคยได้ (rtt ยังเป็นค่าตั้งต้น) */
  private rttAt = 0;
  private pingTimer: ReturnType<typeof setInterval> | undefined;
  private everJoined = false;
  private connecting = false;
  private readonly rooms: RoomMemory;
  /** ห้องที่เข้าเมื่อเข้าใหม่ทั้งหมด (ห้องของแมพล่าสุด) */
  private roomName: string;
  /** ตั๋วย้ายแมพที่กำลังใช้ (ระหว่างออกห้องเดิมจนเข้าห้องใหม่สำเร็จ) */
  private transfer: TransferEvent | undefined;
  /** ตั๋วล่าสุดที่เริ่มย้ายไปแล้ว ข้อความซ้ำของตั๋วนี้ไม่เริ่มย้ายอีก */
  private lastTicket = "";
  /** ตั๋วที่ต้องใส่ตอนเข้าห้องครั้งถัดไป (รีเฟรชกลางทางย้ายแมพ) ใช้แล้วลบ */
  private pendingTicket: string | undefined;
  /** (G9.90) ยังไม่ได้ถามแมพของตัวละคร: แท็บใหม่ที่ไม่ได้ระบุห้อง ไม่มีห้องที่จำไว้ ไม่มี ?map= · ถามครั้งเดียวตอนขอตั๋วครั้งแรก */
  private hintWanted: boolean;
  private readonly accountGate: AccountGate | undefined;
  private readonly onRenameRequired: () => void;
  /** จำนวนครั้งที่ตามการพาไปห้องอื่นติดกัน (เข้าห้องได้แล้วเริ่มนับใหม่) */
  private redirects = 0;
  /** ทดสอบ: การพาไปห้องอื่นที่ได้รับ (ล่าสุด 10 ครั้ง) */
  readonly redirectLog: Array<JoinRedirect & { from: string; followed: boolean }> = [];
  /** ถูกปิดด้วย CLOSE_CODE_MOVED แล้ว ไม่ต่อใหม่อีก */
  private moved = false;
  /** (รอบ 19) เข้าห้องหมดเวลาติดกันกี่ครั้ง (เข้าได้หรือล้มแบบอื่นแล้วเริ่มนับใหม่) */
  private timeouts = 0;
  private readonly joinTimeoutMs: number;
  private readonly retryDelayMs: number;
  /** ทดสอบ: ห้องที่ได้หลังหมดเวลาแล้วออกทิ้ง (กันเข้าซ้อน) */
  lateJoinsLeft = 0;
  /** (G9.82 ต่อ) เวลา (performance.now) ที่ครั้งที่กำลังเข้าห้องเริ่มขอ */
  private attemptAt: number | undefined;
  private joinedFrom: number | undefined;

  constructor(opts: {
    playerKey: string;
    name: string;
    slot: string;
    endpoint?: string;
    roomName?: string;
    /** (G17.2 แชมป์ ทีม F) รหัสเชิญจากหน้าใส่รหัส ส่งไปกับทุกการเข้าห้อง (เซิร์ฟเวอร์ที่ไม่ใช้รหัสไม่สนช่องนี้) */
    inviteCode?: string;
    /** เทสต์: ตัวเข้าห้องปลอม และเวลาที่สั้นลง */
    client?: JoinClient;
    /** เทสต์: ด่านบัญชีปลอม (ค่าเริ่ม = ถามระบบบัญชีของหน้าเกมจริง) */
    accountGate?: AccountGate;
    /** เทสต์: แทนการไปหน้าเลือกตัวละครเมื่อต้องตั้งชื่อใหม่ (G1.48) */
    onRenameRequired?: () => void;
    joinTimeoutMs?: number;
    retryDelayMs?: number;
  }) {
    this.client = opts.client ?? new Client(opts.endpoint ?? defaultEndpoint());
    this.joinTimeoutMs = opts.joinTimeoutMs ?? JOIN_TIMEOUT_MS;
    this.retryDelayMs = opts.retryDelayMs ?? JOIN_RETRY_DELAY_MS;
    this.tokens = new TokenStore(opts.slot ? `${TOKEN_STORAGE}.${opts.slot}` : TOKEN_STORAGE);
    this.rooms = new RoomMemory(opts.slot ? `${ROOM_STORAGE}.${opts.slot}` : ROOM_STORAGE);
    this.joinOptions = opts.inviteCode ? { playerKey: opts.playerKey, name: opts.name, inviteCode: opts.inviteCode } : { playerKey: opts.playerKey, name: opts.name };
    // (G17.42) บอกรุ่นของหน้านี้ = รับ S2C.updateNotice ได้ (ไม่มีหน้าเว็บ เช่นเทสต์ = ไม่บอก)
    if (typeof document !== "undefined") this.joinOptions.pageBuild = pageBuild();
    if (updateUnread()) this.joinOptions.resting = true; // (G17.77) ยืนพักจนผู้เล่นกดอ่าน
    if (typeof location !== "undefined" && new URLSearchParams(location.search).get("mage") === "1") {
      this.joinOptions.mageTrial = true;
    } else if (typeof location !== "undefined" && new URLSearchParams(location.search).get("archer") === "1") {
      this.joinOptions.archerTrial = true;
    } else if (typeof location !== "undefined" && new URLSearchParams(location.search).get("assassin") === "1") {
      this.joinOptions.assassinTrial = true;
    } else if (import.meta.env?.DEV && import.meta.env.VITE_UPCLASS_CLERIC === "1" && typeof location !== "undefined" && new URLSearchParams(location.search).get("cleric") === "1") {
      this.joinOptions.clericTrial = true;
    }
    const remembered = this.rooms.load();
    const devMap = typeof location !== "undefined" ? testMapRoom() : undefined;
    this.roomName = opts.roomName ?? devMap ?? remembered?.roomName ?? ROOM_FIELD;
    // (G9.90) แท็บใหม่ที่ไม่ได้ระบุห้อง: ห้องแรกมาจากแมพที่เซิร์ฟเวอร์บอกพร้อมตั๋วบัญชี (ดู open)
    this.hintWanted = opts.roomName === undefined && devMap === undefined && !remembered;
    // ไม่มีหน้าเว็บ (เทสต์ที่ไม่ส่งด่านปลอม) = ไม่มีด่านบัญชี เข้าห้องทันทีโดยไม่รอเหมือนเดิม
    this.accountGate = opts.accountGate ?? (typeof location !== "undefined" ? (wantMap) => this.browserAccountGate(wantMap) : undefined);
    this.onRenameRequired = opts.onRenameRequired ?? (() => location.replace(pickerHref(location.search)));
    // รีเฟรชกลางทางย้ายแมพ: ใช้ตั๋วเดิมเข้าห้องปลายทาง (ยังไม่หมดอายุ)
    if (remembered?.ticket && remembered.roomName === this.roomName) this.pendingTicket = remembered.ticket;
  }

  get status(): LinkStatus {
    return this._status;
  }

  get sessionId(): string {
    return this.room?.sessionId ?? "";
  }

  /**
   * (G9.82 ต่อ · หัวหน้าสั่ง 23 ธ.ค.) เวลา (performance.now) ที่ครั้งที่ได้ห้องปัจจุบันเริ่มขอ: ก่อนเซิร์ฟเวอร์รับเราเข้าห้องเสมอ
   * ช่วงกันโดนตอนมาถึงของห้องเริ่มตอนเซิร์ฟเวอร์รับเรา คำตอบว่าได้ห้องมาถึงช้ากว่านั้นได้หลายวินาทีเมื่อเน็ตเต็ม
   * (วัดที่ 1.6 Mbps: คำตอบขอห้องทุ่งใช้ 6.0 วินาที ครั้งแรกหมดเวลา 12 วินาที) · นับเพดานจอเปลี่ยนแมพจากเวลานี้ = จอเปิดก่อนช่วงกันโดนจบเสมอ
   */
  get joinStartedAt(): number | undefined {
    return this.joinedFrom;
  }

  get state(): FieldStateLike | undefined {
    return this.room?.state as FieldStateLike | undefined;
  }

  start(): void {
    void this.connectLoop(true);
    // (G18.30) ปิดหน้าเกม = ซ่อนตัวทันที ดู page-close.ts
    if (typeof window !== "undefined") watchPageClose(window, this);
  }

  /** (G18.30) pagehide: ให้เซิร์ฟเวอร์ซ่อนตัวและตัดแบบหลุด (รอต่อใหม่ 30 วินาทีตามปกติ) */
  closingPage(): void {
    if (this._status !== "connected" || !this.room) return;
    try {
      this.room.send(C2S.closingPage);
    } catch (err) {
      console.info("[link] closingPage not sent", err);
    }
  }

  /** (G18.30) กลับจาก back/forward cache: ไม่มีห้องและไม่ได้ลองอยู่ = เริ่มต่อใหม่ (รหัสต่อใหม่เดิมก่อน) */
  resumeAfterPageShow(): void {
    if (this.room || this.connecting || this.moved) return;
    this.setStatus("reconnecting", TH.status.rejoining);
    void this.connectLoop(true);
  }

  /**
   * (รอบ 19) ปุ่ม "ลองอีกครั้ง" หลังหยุดลองเองเพราะเข้าห้องหมดเวลาติดกัน
   * false = ไม่ได้เริ่ม: กำลังเชื่อมต่ออยู่ (กดซ้ำไม่เข้าซ้อน) มีห้องอยู่แล้ว หรือตัวละครย้ายไปหน้าอื่น
   */
  async leaveForPicker(): Promise<void> {
    this.moved = true;
    this.stopPing();
    const room = this.room;
    if (room) await room.leave(true);
    this.tokens.clear();
  }

  retryNow(): boolean {
    if (this.connecting || this.room || this.moved) return false;
    this.timeouts = 0;
    this.redirects = 0;
    this.setStatus("connecting");
    void this.connectLoop(true);
    return true;
  }

  on<K extends keyof LinkEvents>(event: K, cb: LinkEvents[K]): () => void {
    return this.emitter.on(event, cb);
  }

  rttMs(): number {
    return this.rtt;
  }

  private online: OnlineEvent | undefined;
  onlineCount(): number | undefined {
    return this.online?.now;
  }

  playedCount(): number | undefined {
    return this.online?.day;
  }

  /** (G9.95) เวลาที่ได้ปิงจริงล่าสุด · 0 = ยังไม่เคยได้ */
  rttSampleAt(): number {
    return this.rttAt;
  }

  sendInput(msg: InputMessage): boolean {
    return this.send(C2S.input, msg);
  }

  cancelMage(): void { this.send(C2S.mageCancel, {}); }

  sendAttack(msg: AttackMessage): boolean {
    if (msg.skillId) {
      this.skillAsks.set(msg.requestId, msg.skillId);
      if (this.skillAsks.size > 32) this.skillAsks.delete(this.skillAsks.keys().next().value!);
    }
    return this.send(C2S.attack, msg);
  }
  /** (G12.35) สกิลของคำขอล่าสุด: ห้องปฏิเสธมาแค่รหัสคำขอ */
  private readonly skillAsks = new Map<string, string>();
  skillOfRequest(requestId: string): string | undefined {
    return this.skillAsks.get(requestId);
  }

  sendPickup(msg: PickupMessage): boolean {
    return this.send(C2S.pickup, msg);
  }

  sendInteract(msg: InteractMessage): boolean {
    return this.send(C2S.interact, msg);
  }

  sendSell(msg: SellMessage): boolean {
    return this.send(SELL_MESSAGE, msg);
  }

  /** (รอบ 11 ร้าน D2) ฉากส่งเฉพาะเมื่อร้านบอกว่ารองรับ ดู GameLink.sendSellCart */
  sendSellCart(msg: SellCartMessage): boolean {
    return this.send(SELL_CART_MESSAGE, msg);
  }

  sendBuyback(msg: BuybackMessage): boolean {
    return this.send(BUYBACK_MESSAGE, msg);
  }

  sendLockItem(msg: LockItemMessage): boolean {
    return this.send(LOCK_MESSAGE, msg);
  }

  /** (ร้านยา) */
  sendBuy(msg: BuyMessage): boolean {
    return this.send(BUY_MESSAGE, msg);
  }

  /** (ร้านยา) */
  sendUseItem(msg: UseItemMessage): boolean {
    return this.send(USE_ITEM_MESSAGE, msg);
  }

  /** (ร้านยารอบ 2) */
  sendBuyCart(msg: BuyCartMessage): boolean {
    return this.send(BUY_CART_MESSAGE, msg);
  }

  sendForge(msg: ForgeMessage): boolean { return this.send(ForgeC2S.forgeItem, msg); }

  /** (G8.18) วาร์ปจากหน้าแผนที่โลก */
  sendWarp(msg: WarpMessage): boolean { return this.send(C2S.warp, msg); }

  /** (G3.7 แชมป์) ล้มแล้วเลือกลุกตรงนั้นหรือกลับเมือง */
  sendRevive(msg: ReviveMessage): boolean { return this.send(C2S.revive, msg); }
  sendRescue(msg: import("@upclass/shared").RescueMessage): boolean { return this.send(C2S.rescue, msg); }

  sendBrewPotion(msg: BrewPotionMessage): boolean {
    return this.send(BREW_POTION_MESSAGE, msg);
  }

  /** (Session B · อุปกรณ์ขั้น B) */
  sendFashion(msg: import("@upclass/shared/fashion.ts").FashionSettings): boolean { return this.send("fashionAction", msg); }
  sendEquip(msg: EquipMessage): boolean {
    return this.send(EQUIP_MESSAGE, msg);
  }

  sendUnequip(msg: UnequipMessage): boolean {
    return this.send(UNEQUIP_MESSAGE, msg);
  }

  /** (will · คลัง N10) */
  sendStorageDeposit(msg: StorageDepositMessage): boolean {
    return this.send(STORAGE_DEPOSIT_MESSAGE, msg);
  }

  sendStorageWithdraw(msg: StorageWithdrawMessage): boolean {
    return this.send(STORAGE_WITHDRAW_MESSAGE, msg);
  }
  sendStorageAccountAccess(msg: import("@upclass/shared").StorageAccountAccessMessage): boolean {
    return this.send(C2S.storageAccountAccess, msg);
  }

  /** (ลูกทีม ง 13 ธ.ค.) ขอพุ่ง */
  sendDash(msg: DashMessage): boolean {
    return this.send(C2S.dash, msg);
  }

  /** (ลูกทีม ข 14 ธ.ค.) ยืนยันแต้มสเตตัส / สกิล */
  sendAllocateStats(msg: AllocateStatsMessage): boolean {
    return this.send(C2S.allocateStats, msg);
  }

  sendLearnSkills(msg: LearnSkillsMessage): boolean {
    return this.send(C2S.learnSkills, msg);
  }

  /** (G4.8) รีเซ็ตแต้มสกิล · คำตอบ S2C.resetSkillsResult */
  sendResetSkills(msg: import("@upclass/shared").ResetSkillsMessage): boolean {
    return this.send(C2S.resetSkills, msg);
  }

  sendNoviceLab(msg: import("@upclass/shared").NoviceLabMessage): boolean {
    return this.send(C2S.noviceLab, msg);
  }
  sendChangeJob(msg: import("@upclass/shared").ChangeJobMessage): boolean {
    return this.send(C2S.changeJob,msg);
  }

  /** (แชมป์ G11.4 / G11.5) แชต · ดู GameLink */
  sendChat(msg: ChatSendMessage): boolean {
    return this.send(C2S.chatSend, msg);
  }

  sendChatBlock(msg: ChatBlockMessage): boolean {
    return this.send(C2S.chatBlock, msg);
  }

  sendChatReport(msg: ChatReportMessage): boolean {
    return this.send(C2S.chatReport, msg);
  }

  sendChatSync(): boolean {
    return this.send(C2S.chatSync, {});
  }

  /** (G9.124) ข้อผิดพลาดในหน้าเกม · คนเรียก (logic/client-errors.ts) ส่งเฉพาะเมื่อเซิร์ฟเวอร์บอกว่ารับได้ */
  sendClientError(msg: import("@upclass/shared/client-error.ts").ClientErrorMessage): boolean {
    return this.send(C2S.clientError, msg);
  }

  /** (G18.117) การเล่นครั้งก่อนจบอย่างไร · คนเรียก (logic/last-visit.ts) ส่งเฉพาะเมื่อเซิร์ฟเวอร์บอกว่ารับ */
  sendLastVisit(msg: import("@upclass/shared/last-visit.ts").LastVisitMessage): boolean {
    return this.send(C2S.lastVisit, msg);
  }

  /** (G2.26) ให้เซิร์ฟเวอร์จำแถบลัดของตัวละครนี้ */
  sendHotbar(msg: import("@upclass/shared/hotbar.ts").HotbarSave): boolean {
    return this.send(C2S.hotbarSave, msg);
  }

  /** (G7.159 G7.161) จัดช่องและทิ้งของ */
  sendBagArrange(msg: import("@upclass/shared/bag-layout.ts").BagArrangeMessage): boolean {
    return this.send(C2S.bagArrange, msg);
  }
  sendDiscard(msg: import("@upclass/shared/bag-layout.ts").DiscardMessage): boolean {
    return this.send(C2S.discardItem, msg);
  }

  sendFeedback(msg: FeedbackSendMessage): boolean {
    return this.send(C2S.feedbackSend, msg);
  }

  /** (G11.2 แชมป์ ทีม E) คำขอปาร์ตี้ */
  sendParty(action: PartyAction, msg: { requestId: string } & Record<string, unknown>): boolean {
    return this.send(PARTY_MESSAGE[action], msg);
  }
  /** (G11.116) ขอรายชื่อปาร์ตี้ที่เปิดรับ */
  browseParties(): boolean {
    return this.send(C2S.partyBrowse, {});
  }

  /** (G11.17 G11.19 แชมป์ ทีม E) คำขอเพื่อน */
  sendBoost(msg:import("@upclass/shared/boosts.ts").BoostAction):boolean {return this.send("boostAction",msg)}
  sendMailbox(msg: import("@upclass/shared/mailbox.ts").MailboxAction): boolean { return this.send("mailboxAction", msg); }
  sendBattlePass(msg: import("@upclass/shared/battle-pass.ts").BattlePassAction): boolean { return this.send("battlePassAction", msg); }
  sendMarket(msg: import("@upclass/shared/market.ts").MarketAction): boolean { return this.send("marketAction", msg); }

  sendInteraction(msg: InteractionRequest): boolean {
    return this.send(INTERACT, msg);
  }

  sendGuild(msg: GuildAction): boolean { return this.send(GUILD_ACTION, msg); }
  sendFriend(msg: FriendMessage): boolean {
    return this.send(C2S.friend, msg);
  }

  /** (G11.16) ดูโปรไฟล์ */
  sendProfile(msg: ProfileMessage): boolean {
    return this.send(C2S.profile, msg);
  }

  /** (แชมป์ G1.2) ตั้งชื่อตัวละคร · ฉากส่งเฉพาะหลังได้ nameRequired */
  sendChooseName(msg: ChooseNameMessage): boolean {
    return this.send(CHOOSE_NAME_MESSAGE, msg);
  }
  /** (G1.41) ใช้การ์ดเปลี่ยนชื่อและสีผม */
  sendRemake(msg: import("@upclass/shared").RemakeCharacterMessage): boolean {
    return this.send(C2S.remakeCharacter, msg);
  }
  /** (แชมป์ G10.19) ยืนยันขั้นบทสอนกับเจ้าหน้าที่กิลด์ */
  sendMainQuestAction(msg: MainQuestAction): boolean { return this.send(MAIN_QUEST_ACTION, msg); }

  sendTutorialConfirm(msg: TutorialConfirmMessage): boolean {
    return this.send(TUTORIAL_CONFIRM_MESSAGE, msg);
  }

  /** ห้องที่อยู่ตอนนี้ หรือห้องที่กำลังจะเข้า (ทดสอบ) */
  get currentRoomName(): string {
    return this.roomName;
  }

  /**
   * (G9.77) จอโหลดปิดแล้ว: จบช่วงกันโดนตอนมาถึงในห้องทุ่ง · เมืองไม่มีตัวรับข้อความนี้ (Colyseus ตัดการเชื่อมต่อ) จึงไม่ส่ง
   */
  sendArrived(): boolean {
    if (this.roomName === ROOM_TOWN || this.resting) return false;
    return this.send(C2S.arrived, {});
  }

  /** (G17.77) หน้านี้รีเฟรชเพราะอัปเดต ผู้เล่นยังไม่กดอ่าน: ห้องทุ่งให้ยืนพัก มอนตีไม่โดน */
  get resting(): boolean {
    return this.joinOptions.resting === true;
  }

  /** (G17.77) กดอ่านแล้ว: จำต่อแท็บ และเริ่มเล่นเหมือนจอโหลดเพิ่งปิด */
  endRest(): void {
    if (!this.resting) return;
    delete this.joinOptions.resting;
    updateRead();
    this.sendArrived();
  }

  /**
   * (G18.69) เฉพาะห้องที่บอกในสถานะว่ารับข้อความนี้ (state.nearMonsters) · ห้องที่ไม่มีตัวรับตัดการเชื่อมต่อคนส่ง
   * แล้วเครื่องเข้าใหม่และส่งซ้ำวนไม่จบ (เช่นเซิร์ฟเวอร์ถอยรุ่นขณะแท็บยังเป็นรุ่นใหม่ หรือเมือง หรือสวิตช์ปิด)
   */
  requestMonsterSites(): boolean {
    if (this.state?.nearMonsters !== true) return false;
    return this.send(C2S.monsterSites, {});
  }

  sendAutoArea(area: AutoAreaMessage | undefined): boolean {
    if (this.state?.nearMonsters !== true) return false;
    return this.send(C2S.autoArea, area ?? {});
  }

  debugDrop(): void {
    // ปิดแบบ "อาจต่อใหม่ได้" เหมือนเน็ตหลุด เซิร์ฟเวอร์จึงนับว่าไม่ได้ตั้งใจออก
    this.room?.connection.close(CloseCode.MAY_TRY_RECONNECT, "debug drop");
  }

  /** ไม่ส่งระหว่างหลุด กัน SDK เก็บคำขอเก่าไว้ส่งทีหลังโดยที่ผู้เล่นไม่ได้ตั้งใจ */
  /** จำนวนข้อความที่ส่งออกจริงแยกตามชนิด (ทดสอบ: ปุ่มที่ยังไม่เปิดต้องไม่ส่งอะไร) */
  readonly sentByType: Record<string, number> = {};

  private send(type: string, payload: unknown): boolean {
    if (this._status !== "connected" || !this.room) return false;
    this.room.send(type, payload);
    this.sentByType[type] = (this.sentByType[type] ?? 0) + 1;
    return true;
  }

  private setStatus(status: LinkStatus, detail?: string, canRetry?: boolean): void {
    this._status = status;
    this.emitter.emit("status", status, detail, canRetry);
  }

  private async connectLoop(tryToken: boolean): Promise<void> {
    if (this.connecting) return;
    this.connecting = true;
    let attempt = 0;
    /** รอบนี้เคยหมดเวลาแล้ว: already-playing ต่อจากนั้นน่าจะเป็นครั้งที่ค้างของเราเอง (ยังไม่ได้ออก) */
    let timedOut = false;
    try {
      for (;;) {
        try {
          const room = await this.open(tryToken && attempt === 0);
          if (this.moved) {
            await room.leave(true);
            return;
          }
          this.attach(room);
          return;
        } catch (err) {
          attempt++;
          if (this.moved) return;
          if (isJoinTimeout(err)) {
            timedOut = true;
            this.timeouts++;
            console.warn(`[link] ${err.message} (${this.timeouts}/${JOIN_TIMEOUTS_BEFORE_GIVING_UP})`);
            const step = afterJoinTimeout(this.timeouts, JOIN_TIMEOUTS_BEFORE_GIVING_UP, this.retryDelayMs);
            if (step.kind === "give-up") {
              console.warn("[link] join keeps timing out, stopped (retry button)");
              this.setStatus("stopped", TH.status.joinFailedHint, true);
              return;
            }
            if (this.transfer) this.setStatus("transferring", TH.status.transferring);
            else this.setStatus("reconnecting", TH.status.retryingJoin);
            await sleep(step.delayMs);
            continue;
          }
          this.timeouts = 0;
          // (G17.2 แชมป์ ทีม F) รหัสเชิญใช้ไม่ได้ (ถูกยกเลิก/ผิด): หยุด ลบรหัสที่จำไว้ รีเฟรชแล้วหน้าใส่รหัสจะขึ้นใหม่ · เซิร์ฟเวอร์เต็ม: หยุดพร้อมปุ่มลองอีกครั้ง
          const inviteReason = readInviteReject(err);
          if (inviteReason) {
            forgetInviteCode();
            this.setStatus("stopped", `${serverText(inviteReason)}\n${INVITE_REFRESH_HINT}`);
            return;
          }
          const fullReason = readServerFull(err);
          if (fullReason) {
            this.setStatus("stopped", serverText(fullReason), true);
            return;
          }
          // (G1.48) ต้องตั้งชื่อใหม่: หยุดลองเข้าห้อง กลับหน้าเลือกตัวละคร (หน้านั้นเปิดกล่องตั้งชื่อของช่องนี้ให้)
          if (isRenameRequired(err)) {
            this.moved = true;
            this.tokens.clear();
            this.onRenameRequired();
            return;
          }
          const failure = classifyJoinError(err, this.redirects);
          if (failure.kind !== "other") {
            const redirect = failure.redirect;
            const follow = failure.kind === "redirect";
            this.redirectLog.push({ ...redirect, from: this.roomName, followed: follow });
            if (this.redirectLog.length > 10) this.redirectLog.shift();
            if (follow) {
              // ไปห้องที่เซิร์ฟเวอร์บอกทันที ไม่ใส่ตั๋ว (ตั๋วเดิมใช้ไม่ได้แล้วถ้ามี)
              this.redirects++;
              console.info(`[link] join redirected (${redirect.reason}) ${this.roomName} -> ${redirect.roomName} (${redirect.mapId})`);
              this.followRedirect(redirect);
              continue;
            }
            // ถูกพาไปมาเกินกำหนด: หยุด ไม่วนลองใหม่ (กันวนไม่จบ) ผู้เล่นรีเฟรชหน้าเองได้
            console.warn(`[link] too many join redirects (${MAX_JOIN_REDIRECTS}), stopped`);
            this.setStatus("stopped", TH.status.redirectFailed);
            return;
          }
          console.warn(`[link] connect attempt ${attempt} failed`, err);
          if (this.transfer) {
            // ย้ายแมพ: ลองเข้าห้องปลายทางซ้ำด้วยตั๋วเดิม (ตั๋วผิดหรือหมดอายุ เซิร์ฟเวอร์ให้ยืนที่จุดเกิด)
            this.setStatus("transferring", TH.status.transferring);
            await sleep(Math.min(2000, 300 * 2 ** Math.min(attempt, 3)));
            continue;
          }
          if (isAlreadyPlaying(err) && timedOut) {
            // ครั้งที่หมดเวลาของเราเองยังถือที่นั่งอยู่ (ได้ห้องเมื่อไรจะออกทันที) ไม่ใช่แท็บอื่น
            this.setStatus("reconnecting", TH.status.retryingJoin);
          } else if (isAlreadyPlaying(err)) {
            // เซิร์ฟเวอร์ไม่ให้ตัวละครเดียวกันเล่นสองที่ ลองต่อเรื่อย ๆ พออีกหน้าปิด หน้านี้ก็เข้าได้เอง
            this.setStatus("offline", `${TH.status.alreadyPlaying}\n${TH.status.alreadyPlayingHint}`);
          } else if (this.everJoined) this.setStatus("reconnecting", TH.status.rejoining);
          else this.setStatus("offline", TH.status.offlineHint);
          await sleep(Math.min(5000, 400 * 2 ** Math.min(attempt, 4)));
        }
      }
    } finally {
      this.connecting = false;
    }
  }

  /** ด่านบัญชีของหน้าเกมจริง: ยังไม่เข้าระบบ = ไปหน้าบัญชี · (G9.90) wantMap = ส่งช่องตัวละครไปถามแมพที่จะได้เข้า */
  private async browserAccountGate(wantMap: boolean): Promise<AccountPass | undefined> {
    const {accountStatus,accountPost,accountHref,playingSlot} = await import("../logic/account.ts");
    const status=await accountStatus();
    if(!status?.enabled) return undefined;
    if(!status.authenticated){this.moved=true;location.assign(accountHref());throw new Error("กรุณาเข้าสู่ระบบ")}
    const slot=playingSlot(location.search);
    const response=await accountPost<{ticket?:string;map?:unknown}>("ticket", wantMap ? {slot} : {});
    return {ticket:response.ticket, slot, ...(typeof response.map==="string" ? {map:response.map} : {})};
  }

  private async open(tryToken: boolean): Promise<Room> {
    const pass = this.accountGate ? await this.accountGate(this.hintWanted) : undefined;
    if (pass) {
      this.joinOptions.accountTicket = pass.ticket;
      this.joinOptions.accountSlot = pass.slot;
    }
    if (this.hintWanted) {
      // (G9.90) ใช้คำใบ้ครั้งเดียว: ห้องที่ถูกพาไปด้วย 4310 การย้ายแมพ และการต่อใหม่ ใช้ห้องของตัวเองตามเดิม
      this.hintWanted = false;
      const hinted = entryHintRoom(pass?.map);
      if (hinted && hinted !== this.roomName) console.info(`[link] entry map ${pass!.map}: first join ${hinted}`);
      if (hinted) this.roomName = hinted;
    }
    const token = tryToken ? this.tokens.load() : undefined;
    if (token) {
      try {
        this.attemptAt = performance.now();
        const room = await this.timed(this.client.reconnect(token), "reconnect");
        console.info("[link] resumed previous session from stored token");
        return room;
      } catch (err) {
        console.info("[link] stored token no longer valid, joining fresh", err);
        this.tokens.clear();
      }
    }
    const ticket = this.transfer?.ticket ?? this.pendingTicket;
    const options: JoinOptions = ticket ? { ...this.joinOptions, transferTicket: ticket } : this.joinOptions;
    this.attemptAt = performance.now();
    return this.timed(this.client.joinOrCreate(this.roomName, options), `join ${this.roomName}`);
  }

  /** (รอบ 19) รอเข้าห้องไม่เกิน joinTimeoutMs · ได้ห้องหลังหมดเวลา = ออกทันที ไม่ใช้ (กันเข้าซ้อน) */
  private timed(join: Promise<Room>, what: string): Promise<Room> {
    return withJoinTimeout(join, this.joinTimeoutMs, what, (late) => {
      this.lateJoinsLeft++;
      console.info(`[link] ${what} answered after the timeout, leaving that room (no double join)`);
      void Promise.resolve()
        .then(() => late.leave(true))
        .catch((err: unknown) => console.info("[link] leaving the late room failed", err));
    });
  }

  private attach(room: Room): void {
    const isReplacement = this.everJoined;
    this.room = room;
    room.onMessage("archerFx",PathFX.receive);
    this.everJoined = true;
    this.joinedFrom = this.attemptAt;
    // เข้าห้องแล้ว ตั๋วถูกใช้ไปแล้ว (หรือเซิร์ฟเวอร์ไม่รับ) ไม่ใส่ซ้ำตอนเข้าใหม่ครั้งหน้า
    this.transfer = undefined;
    this.pendingTicket = undefined;
    this.redirects = 0;
    this.timeouts = 0;
    this.rooms.save(this.roomName);
    Object.assign(room.reconnection, reconnectPlan(RECONNECT_WINDOW_SECONDS), { minUptime: 1000 });
    this.tokens.save(room.reconnectionToken);

    room.onStateChange(() => {
      if (this.room === room) this.emitter.emit("fieldPatch");
    });
    soulPlayer.connect(room);
    room.onMessage(MAIN_QUEST_STATE, (e: MainQuestView) => this.emitter.emit("mainQuest", e));
    // (G10.65) คุยกับครูนาเดียแล้วหรือยัง (เควสเลือกเส้นทางอาชีพ)
    room.onMessage(CLASS_PATH_MESSAGE, (e: ClassPathView) => this.emitter.emit("classPath", e));
    room.onMessage(LEVEL30_GIFT_MESSAGE, (e: Level30GiftView) => this.emitter.emit("level30Gift", e));
    room.onMessage(SURVEY_STARTED, (e: SurveyStarted) => this.emitter.emit("surveyStarted", e));
    room.onMessage(MAIN_QUEST_RESULT, (e: MainQuestResult) => this.emitter.emit("mainQuestResult", e));
    room.onMessage(S2C.oakNotice, (text: string) => this.emitter.emit("oakNotice", text));
    room.onMessage(S2C.action, (e) => this.emitter.emit("action", e));
    room.onMessage(S2C.mageBolt, (e) => this.emitter.emit("mageBolt", e));
    room.onMessage(S2C.hit, (e) => this.emitter.emit("hit", e));
    room.onMessage(S2C.reward, (e) => this.emitter.emit("reward", e));
    room.onMessage(S2C.pickupResult, (e) => this.emitter.emit("pickupResult", e));
    room.onMessage("boostState", (e) => this.emitter.emit("boostState",e));
    room.onMessage("mailboxState", (e) => this.emitter.emit("mailboxState", e));
    room.onMessage("marketState", (e) => this.emitter.emit("marketState", e));
    room.onMessage("battlePassState", (e) => this.emitter.emit("battlePassState", e));
    room.onMessage(S2C.inventory, (e) => this.emitter.emit("inventory", e));
    room.onMessage(S2C.rejected, (e) => this.emitter.emit("rejected", e));
    room.onMessage(S2C.interaction, (e) => this.emitter.emit("interaction", e));
    room.onMessage(S2C.quest, (e) => this.emitter.emit("quest", e));
    room.onMessage(SELL_RESULT_MESSAGE, (e: SellResult) => this.emitter.emit("sellResult", e));
    room.onMessage(SELL_CART_RESULT_MESSAGE, (e: SellCartResult) => this.emitter.emit("sellCartResult", e));
    room.onMessage(BUYBACK_RESULT_MESSAGE, (e: BuybackResult) => this.emitter.emit("buybackResult", e));
    room.onMessage(LOCK_RESULT_MESSAGE, (e: LockResult) => this.emitter.emit("lockResult", e));
    room.onMessage(BUY_RESULT_MESSAGE, (e: BuyResult) => this.emitter.emit("buyResult", e));
    room.onMessage(USE_ITEM_RESULT_MESSAGE, (e: UseItemResult) => this.emitter.emit("useItemResult", e));
    room.onMessage(ForgeS2C.forgeResult, (e: ForgeResult) => this.emitter.emit("forgeResult", e));
    room.onMessage(BREW_POTION_RESULT_MESSAGE, (e: BrewPotionResult) => this.emitter.emit("brewPotionResult", e));
    room.onMessage(BUY_CART_RESULT_MESSAGE, (e: BuyCartResult) => this.emitter.emit("buyCartResult", e));
    room.onMessage(EQUIP_RESULT_MESSAGE, (e: EquipResult) => this.emitter.emit("equipResult", e));
    room.onMessage(STORAGE_RESULT_MESSAGE, (e: StorageResult) => this.emitter.emit("storageResult", e));
    // (แชมป์ G1.2) ตั้งชื่อครั้งแรก · รอผลตรวจจากห้องก่อนเปิดฉาก
    room.onMessage(S2C.nameChecked, (e: { ok: boolean }) => {
      this.entryName = e.ok ? "ready" : "failed";
    });
    room.onMessage(NAME_REQUIRED_MESSAGE, (e: NameRequiredEvent) => {
      this.entryName = "ready";
      this.emitter.emit("nameRequired", e);
    });
    room.onMessage(NAME_RESULT_MESSAGE, (e: NameResult) => this.emitter.emit("nameResult", e));
    room.onMessage(S2C.remakeResult, (e: import("@upclass/shared").RemakeResult) => this.emitter.emit("remakeResult", e)); // (G1.41)
    room.onMessage(S2C.remakeCardWaiting, () => this.emitter.emit("remakeCardWaiting"));
    // (แชมป์ G11.4 / G11.5) แชต
    room.onMessage(S2C.chat, (e: ChatEvent) => this.emitter.emit("chat", e));
    room.onMessage(S2C.chatResult, (e: ChatResult) => this.emitter.emit("chatResult", e));
    room.onMessage(S2C.chatBlocks, (e: ChatBlocksEvent) => this.emitter.emit("chatBlocks", e));
    room.onMessage(S2C.chatReportResult, (e: ChatReportResult) => this.emitter.emit("chatReportResult", e));
    room.onMessage(S2C.feedbackResult, (e: FeedbackResult) => this.emitter.emit("feedbackResult", e));
    room.onMessage(S2C.hotbar, (e) => this.emitter.emit("hotbar", e)); // (G2.26)
    room.onMessage(S2C.bagCells, (e) => this.emitter.emit("bagCells", e)); // (G7.159)
    room.onMessage(S2C.discardResult, (e) => this.emitter.emit("discardResult", e)); // (G7.161)
    // (ลูกทีม ข 14 ธ.ค.) ระบบเติบโต
    room.onMessage(S2C.growth, (e) => this.emitter.emit("growth", e));
    room.onMessage(S2C.allocateStatsResult, (e) => this.emitter.emit("allocateStatsResult", e));
    room.onMessage(S2C.learnSkillsResult, (e) => this.emitter.emit("learnSkillsResult", e));
    room.onMessage(S2C.resetSkillsResult, (e) => this.emitter.emit("resetSkillsResult", e));
    room.onMessage(S2C.changeJobResult,e=>this.emitter.emit("changeJobResult",e));
    // (G11.2 แชมป์ ทีม E) ปาร์ตี้
    room.onMessage(S2C.party, (e) => this.emitter.emit("party", e));
    room.onMessage(S2C.partyInvites, (e) => this.emitter.emit("partyInvites", e));
    room.onMessage(S2C.partyResult, (e) => this.emitter.emit("partyResult", e));
    room.onMessage(S2C.partyEvent, (e) => this.emitter.emit("partyEvent", e));
    room.onMessage(S2C.partyList, (e) => this.emitter.emit("partyList", e));
    // (แชมป์ G10.19) บทสอน V109b · รับเฉย ๆ ได้แม้เซิร์ฟเวอร์ยังไม่ส่ง
    room.onMessage(TUTORIAL_MESSAGE, (e: TutorialEvent) => this.emitter.emit("tutorial", e));
    room.onMessage(TUTORIAL_RESULT_MESSAGE, (e: TutorialResult) => this.emitter.emit("tutorialResult", e));
    // (G11.16 G11.17 G11.19 แชมป์ ทีม E) เพื่อนและโปรไฟล์
    room.onMessage(INTERACTION_STATE, (e) => this.emitter.emit("playerInteraction", e));
    room.onMessage(S2C.friends, (e) => this.emitter.emit("friends", e));
    room.onMessage(S2C.friendResult, (e) => this.emitter.emit("friendResult", e));
    room.onMessage(GUILD_STATE, (e: GuildSnapshot) => this.emitter.emit("guildState", e));
    room.onMessage(GUILD_PROGRESS, (e: GuildProgress) => this.emitter.emit("guildProgress", e));
    room.onMessage(GUILD_RESULT, (e: GuildResult) => this.emitter.emit("guildResult", e));
    room.onMessage(GUILD_NOTICE, (e: GuildNotice) => this.emitter.emit("guildNotice", e));
    room.onMessage(S2C.friendEvent, (e) => this.emitter.emit("friendEvent", e));
    room.onMessage(S2C.profileResult, (e) => this.emitter.emit("profileResult", e));
    room.onMessage(S2C.warpResult, (e: WarpResult) => this.emitter.emit("warpResult", e));
    room.onMessage(S2C.mapsSeen, (e: MapsSeenEvent) => this.emitter.emit("mapsSeen", e));
    room.onMessage(S2C.reviveResult, (e: ReviveResult) => this.emitter.emit("reviveResult", e));
    room.onMessage(S2C.rescueNotice, (e: import("@upclass/shared").RescueNotice) => this.emitter.emit("rescueNotice", e));
    room.onMessage(S2C.rescueResult, (e: import("@upclass/shared").RescueResult) => this.emitter.emit("rescueResult", e));
    room.onMessage(S2C.monsterSitesResult, (e: MonsterSitesEvent) => this.emitter.emit("monsterSites", e));
    room.onMessage(S2C.dummyMeter, (e) => this.emitter.emit("dummyMeter", e));
    room.onMessage(S2C.online, (e: OnlineEvent) => { if (e?.now > 0) this.online = e; });
    room.onMessage(S2C.updateNotice, (e: UpdateNoticeEvent) => this.emitter.emit("updateNotice", e));
    room.onMessage(S2C.transfer, (e: TransferEvent) => this.beginTransfer(room, e));

    room.onDrop((code) => {
      console.info(`[link] connection dropped (code ${code}), SDK will retry`);
      this.setStatus("reconnecting");
    });
    room.onReconnect(() => {
      this.tokens.save(room.reconnectionToken);
      this.setStatus("connected");
      this.emitter.emit("reconnected");
    });
    room.onLeave((code, reason) => {
      if (this.room !== room) return;
      this.room = undefined;
      this.stopPing();
      const next = leaveAction(code, { transferring: this.transfer !== undefined, consentedCode: CloseCode.CONSENTED });
      // ออกเพราะย้ายแมพ: beginTransfer เข้าห้องใหม่เอง
      if (next === "transfer") return;
      if (next === "moved") {
        // ตัวละครเข้าห้องใหม่จากหน้าอื่นแล้ว ที่นั่งเดิมไม่มี ต่อใหม่เองจะไปแย่งกับหน้านั้น
        console.info("[link] closed: character moved to another page (CLOSE_CODE_MOVED), not reconnecting");
        this.moved = true;
        this.tokens.clear();
        this.setStatus("moved", TH.status.movedHint);
        return;
      }
      if (next === "ended") {
        // เซิร์ฟเวอร์ตั้งใจให้ออก เช่นเข้าตัวละครเดียวกันจากที่อื่น ไม่ต่อใหม่เอง กันสองแท็บแย่งกันไม่จบ
        this.tokens.clear();
        this.setStatus("offline", "ถูกตัดการเชื่อมต่อ รีเฟรชหน้าเพื่อเข้าใหม่");
        return;
      }
      console.info(`[link] left room (code ${code} ${reason ?? ""}), joining again`);
      this.tokens.clear();
      this.setStatus("reconnecting", TH.status.rejoining);
      void this.connectLoop(false);
    });
    room.onError((code, message) => console.warn(`[link] room error ${code}`, message));

    this.startPing(room);
    // ตั้งสถานะก่อน ฉากจึงส่งทิศเดินปัจจุบันได้ทันทีตอนได้ยิน roomChanged
    this.setStatus("connected");
    if (isReplacement) this.emitter.emit("roomChanged");
  }

  /** เซิร์ฟเวอร์บอกให้ไปห้องอื่น: เปลี่ยนห้องที่จะเข้า จำไว้ในแท็บ ทิ้งตั๋วเดิม (ถ้ามี) */
  private followRedirect(r: JoinRedirect): void {
    this.roomName = r.roomName;
    this.transfer = undefined;
    this.pendingTicket = undefined;
    this.rooms.save(r.roomName);
  }

  /**
   * ได้ตั๋วย้ายแมพ: จำห้องปลายทางกับตั๋ว ออกห้องเดิมแบบตั้งใจ แล้วเข้าห้องปลายทาง
   * ตั๋วเดิมที่ส่งมาซ้ำไม่เริ่มย้ายใหม่ (เซิร์ฟเวอร์ส่งซ้ำเมื่อเราต่อกลับมาตอนได้ตั๋วพอดี)
   */
  private beginTransfer(room: Room, e: TransferEvent): void {
    if (!e?.ticket || !e.roomName || e.ticket === this.lastTicket || this.room !== room) return;
    this.lastTicket = e.ticket;
    this.transfer = e;
    this.roomName = e.roomName;
    this.rooms.save(e.roomName, e.ticket);
    this.tokens.clear();
    this.setStatus("transferring", TH.status.transferring);
    this.emitter.emit("transfer", e);
    this.room = undefined;
    this.stopPing();
    void room
      .leave(true)
      .catch((err: unknown) => console.info("[link] leave before transfer failed (continuing)", err))
      .finally(() => void this.connectLoop(false));
  }

  private startPing(room: Room): void {
    this.stopPing();
    const ping = () => {
      if (this.room !== room || this._status !== "connected") return;
      room.ping((ms) => {
        this.rtt = ms;
        this.rttAt = performance.now();
      });
      this.tokens.touch(room.reconnectionToken);
    };
    ping();
    this.pingTimer = setInterval(ping, TUNING.pingIntervalMs);
  }

  private stopPing(): void {
    if (this.pingTimer !== undefined) clearInterval(this.pingTimer);
    this.pingTimer = undefined;
  }
}

/** เซิร์ฟเวอร์ปฏิเสธเพราะ playerKey นี้กำลังเล่นอยู่ที่อื่น (ห้องของลูกทีม ก ตอบ "already-playing") */
function isAlreadyPlaying(err: unknown): boolean {
  return err instanceof Error && err.message === "already-playing";
}

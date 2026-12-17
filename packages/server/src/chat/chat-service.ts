// แชตในเกม ฝั่งเซิร์ฟเวอร์ (G11.4 ส่งข้อความ · G11.5 กระซิบ บล็อก รายงาน) · เจ้าของไฟล์: แชมป์ (16 ธ.ค. 2026)
// บริการเดียวข้ามทุกห้อง: ห้องลงทะเบียนผ่าน chat-room.ts แล้วบริการอ่านที่นั่งจากสถานะห้องตอนส่งเอง
// - ผู้ส่ง = ที่นั่งของ sessionId ในห้อง (ไม่เชื่อชื่อหรือรหัสจากเครื่องผู้เล่น) · ที่นั่งที่กำลังหลุดส่งไม่ได้ และไม่ได้รับ
// - ข้อความผ่าน rules/chat.ts (ยาวไม่เกิน 120 ตัว ลบตัวมองไม่เห็น) · อัตราส่ง 5 ข้อความต่อ 10 วินาที ห่างกัน 0.4 วินาที
// - ส่งรหัสคำขอเดิมซ้ำ (ต่อใหม่) = ได้คำตอบเดิม ไม่ส่งข้อความซ้ำ
// - บล็อก: คนที่บล็อกเราไม่ได้รับข้อความของเราทุกช่อง · กระซิบหาคนที่บล็อกเรา = target-unavailable (ไม่บอกว่าโดนบล็อก)
// - รายงาน: อ้างข้อความจากที่เก็บไว้เอง (เฉพาะข้อความที่ผู้รายงานได้รับจริง) เขียนบันทึก 1 บรรทัด ไม่มีคนอ่านจนกว่า G11.6 ตัดสิน
// ไม่บันทึกอะไรลงดิสก์: ข้อความล่าสุด 500 ข้อความและรายชื่อบล็อกอยู่ในหน่วยความจำ หายเมื่อเซิร์ฟเวอร์เริ่มใหม่
import {
  CHAT_CHANNELS,
  CHAT_REPORT_REASONS,
  S2C,
  type ChatBlockMessage,
  type ChatBlocksEvent,
  type ChatChannel,
  type ChatEvent,
  type ChatReportMessage,
  type ChatReportReason,
  type ChatReportResult,
  type ChatResult,
  type ChatSendMessage,
} from "@upclass/shared";
import { getPartyService } from "../party/party-service.ts";
import { betaLog, betaLogEnabled } from "../beta/log.ts";
import { CHAT_RAW_LIMIT, ChatRate, chatNameKey, checkChatText } from "@upclass/shared/rules/chat.ts";
import { isRequestId } from "../shop/shop-service.ts";

/** ที่นั่งในห้องส่วนที่แชตอ่าน */
export interface ChatSeat {
  sessionId: string;
  playerId: string;
  name: string;
  disconnected: boolean;
}

/** ห้องที่ลงทะเบียนกับบริการ (สร้างใน chat-room.ts) */
export interface ChatRoomLink {
  readonly roomId: string;
  seats(): Iterable<ChatSeat>;
  send(sessionId: string, type: string, payload: unknown): void;
}

/** สมาชิกปาร์ตี้ (G11.2 ของทีม E) · PartyService.partyIdOf ตรงรูปนี้แล้ว · ยังไม่มี = ไม่มีใครมีปาร์ตี้ */
export interface ChatPartyLookup {
  partyIdOf(playerId: string): string | undefined;
}

export interface ChatReportRecord {
  at: number;
  reporterId: string;
  reporterName: string;
  reason: ChatReportReason;
  messageId: string;
  channel: ChatEvent["channel"];
  fromId: string;
  fromName: string;
  text: string;
  sentAt: number;
}

export interface ChatServiceOptions {
  now?: () => number;
  party?: ChatPartyLookup;
  /** ปลายทางบันทึกรายงาน (ค่าเริ่ม: console 1 บรรทัด JSON แท็ก [chat-report]) */
  logReport?: (record: ChatReportRecord) => void;
  /** จำนวนข้อความล่าสุดที่เก็บไว้ให้รายงานอ้าง */
  keep?: number;
  /** อัตราส่งข้อความ (ทดสอบเปลี่ยนได้) */
  rate?: () => ChatRate;
}

/** ที่นั่งที่ออนไลน์พร้อมห้องที่อยู่ (ใช้ส่ง) */
interface Online extends ChatSeat {
  room: ChatRoomLink;
}

interface Stored {
  event: ChatEvent;
  recipients: Set<string>;
}

const NO_PARTY: ChatPartyLookup = { partyIdOf: () => undefined };
const RESULT_MEMORY = 64;
const BLOCK_LIMIT = 200;

/** โหมด beta: บรรทัด JSON ของทีม F (betaLog ตัดชื่อช่องลับเอง) · dev: บรรทัด [chat-report] เดิม */
export function logChatReport(record: ChatReportRecord): void {
  if (betaLogEnabled()) betaLog("chat-report", { ...record });
  else console.log(`[chat-report] ${JSON.stringify(record)}`);
}

export class ChatService {
  readonly #rooms = new Set<ChatRoomLink>();
  readonly #now: () => number;
  #party: ChatPartyLookup;
  readonly #logReport: (record: ChatReportRecord) => void;
  readonly #keep: number;
  readonly #makeRate: () => ChatRate;
  readonly #rates = new Map<string, ChatRate>();
  readonly #actionRates = new Map<string, ChatRate>();
  /** ผลคำขอส่งล่าสุดต่อผู้เล่น (ส่งรหัสเดิมซ้ำได้ผลเดิม) */
  readonly #results = new Map<string, Map<string, ChatResult>>();
  readonly #messages = new Map<string, Stored>();
  /** ผู้บล็อก → (ผู้ถูกบล็อก → ชื่อตอนบล็อก) */
  readonly #blocks = new Map<string, Map<string, string>>();
  readonly #reported = new Set<string>();
  #seq = 0;
  readonly #prefix = Date.now().toString(36);

  constructor(options: ChatServiceOptions = {}) {
    this.#now = options.now ?? Date.now;
    this.#party = options.party ?? NO_PARTY;
    this.#logReport = options.logReport ?? logChatReport;
    this.#keep = Math.max(1, options.keep ?? 500);
    this.#makeRate = options.rate ?? (() => new ChatRate());
  }

  addRoom(room: ChatRoomLink): void {
    this.#rooms.add(room);
  }

  removeRoom(room: ChatRoomLink): void {
    this.#rooms.delete(room);
  }

  /** ต่อสมาชิกปาร์ตี้ของ G11.2 (เรียกครั้งเดียวตอนเริ่มเซิร์ฟเวอร์เมื่อ claude/party ลง) */
  setPartyLookup(party: ChatPartyLookup | undefined): void {
    this.#party = party ?? NO_PARTY;
  }

  blockedBy(playerId: string): ReadonlyMap<string, string> {
    return this.#blocks.get(playerId) ?? new Map();
  }

  /** viewer บล็อก target อยู่ไหม (ทีม E: รายชื่อเพื่อน ซ่อนพื้นที่จากคนที่บล็อก) · ยังอยู่ในหน่วยความจำ ถาวรรอ G11.31 */
  isBlocked(viewerId: string, targetId: string): boolean {
    return this.#blocks.get(viewerId)?.has(targetId) ?? false;
  }

  // ---------- ส่งข้อความ ----------

  handleSend(room: ChatRoomLink, sessionId: string, raw: unknown): void {
    const msg = parseSend(raw);
    if (!msg) {
      room.send(sessionId, S2C.chatResult, { requestId: requestIdOf(raw) ?? "", ok: false, reason: "bad-request" } satisfies ChatResult);
      return;
    }
    const seat = this.#seatOf(room, sessionId);
    if (!seat) {
      room.send(sessionId, S2C.chatResult, { requestId: msg.requestId, ok: false, reason: "not-seated" } satisfies ChatResult);
      return;
    }
    const memo = this.#results.get(seat.playerId)?.get(msg.requestId);
    if (memo) {
      // ส่งซ้ำหลังหลุด: ข้อความของตัวเองอาจส่งไปทางการเชื่อมต่อเก่าที่หลุดแล้ว ส่งคืนเฉพาะคนส่ง (เครื่องเล่นกันซ้ำด้วยรหัสข้อความ)
      const stored = memo.ok && memo.messageId ? this.#messages.get(memo.messageId) : undefined;
      if (stored) room.send(sessionId, S2C.chat, stored.event);
      room.send(sessionId, S2C.chatResult, memo);
      return;
    }
    const result = this.#send(seat, msg);
    // ปฏิเสธเพราะส่งถี่ ไม่จำผล (ลองรหัสเดิมใหม่ทีหลังได้)
    if (result.reason !== "rate-limited") this.#remember(seat.playerId, result);
    room.send(sessionId, S2C.chatResult, result);
  }

  #send(seat: Online, msg: ChatSendMessage): ChatResult {
    const fail = (reason: ChatResult["reason"], extra: Partial<ChatResult> = {}): ChatResult => ({ requestId: msg.requestId, ok: false, reason, ...extra });
    const text = checkChatText(msg.text);
    if (!text.ok) return fail(text.reason);
    if (msg.channel === "guild") return fail("guild-closed");

    const online = this.#online();
    let recipients: Online[];
    let target: Online | undefined;
    if (msg.channel === "world") {
      recipients = online;
    } else if (msg.channel === "party") {
      const partyId = this.#party.partyIdOf(seat.playerId);
      if (!partyId) return fail("no-party");
      recipients = online.filter((s) => s.playerId === seat.playerId || this.#party.partyIdOf(s.playerId) === partyId);
    } else {
      const key = chatNameKey(msg.to ?? "");
      if (!key) return fail("bad-request");
      if (key === chatNameKey(seat.name)) return fail("self");
      target = online.find((s) => chatNameKey(s.name) === key);
      if (!target || target.playerId === seat.playerId) return fail("target-unavailable");
      if (this.#blocks.get(seat.playerId)?.has(target.playerId)) return fail("you-blocked");
      if (this.#blocks.get(target.playerId)?.has(seat.playerId)) return fail("target-unavailable");
      recipients = [seat, target];
    }

    const rate = this.#rateOf(this.#rates, seat.playerId, this.#makeRate).take(this.#now());
    if (!rate.ok) return fail("rate-limited", { retryAfterMs: rate.retryAfterMs });

    const event: ChatEvent = {
      id: this.#nextId(),
      channel: msg.channel,
      fromId: seat.playerId,
      fromName: seat.name,
      text: text.text,
      at: this.#now(),
      ...(target ? { toId: target.playerId, toName: target.name } : {}),
    };
    const delivered = new Set<string>();
    for (const r of recipients) {
      if (r.playerId !== seat.playerId && this.#blocks.get(r.playerId)?.has(seat.playerId)) continue;
      delivered.add(r.playerId);
      r.room.send(r.sessionId, S2C.chat, event);
    }
    this.#store(event, delivered);
    return { requestId: msg.requestId, ok: true, messageId: event.id };
  }

  // ---------- บล็อก ----------

  handleBlock(room: ChatRoomLink, sessionId: string, raw: unknown): void {
    const msg = parseBlock(raw);
    const seat = this.#seatOf(room, sessionId);
    const reply = (extra: Partial<ChatBlocksEvent>) =>
      room.send(sessionId, S2C.chatBlocks, { requestId: msg?.requestId ?? requestIdOf(raw), blocked: seat ? this.#blockList(seat.playerId) : [], ...extra } satisfies ChatBlocksEvent);
    if (!msg || !seat) return reply({ ok: false, reason: "bad-request" });
    if (msg.playerId === seat.playerId) return reply({ ok: false, reason: "self" });
    if (!this.#rateOf(this.#actionRates, seat.playerId, actionRate).take(this.#now()).ok) return reply({ ok: false, reason: "rate-limited" });
    const mine = this.#blocks.get(seat.playerId) ?? new Map<string, string>();
    if (msg.block) {
      if (!mine.has(msg.playerId)) {
        const name = this.#nameOf(msg.playerId);
        if (name === undefined) return reply({ ok: false, reason: "unknown-player" });
        if (mine.size >= BLOCK_LIMIT) mine.delete(mine.keys().next().value!);
        mine.set(msg.playerId, name);
      }
    } else {
      mine.delete(msg.playerId);
    }
    if (mine.size) this.#blocks.set(seat.playerId, mine);
    else this.#blocks.delete(seat.playerId);
    reply({ ok: true });
  }

  handleSync(room: ChatRoomLink, sessionId: string): void {
    const seat = this.#seatOf(room, sessionId);
    room.send(sessionId, S2C.chatBlocks, { blocked: seat ? this.#blockList(seat.playerId) : [] } satisfies ChatBlocksEvent);
  }

  // ---------- รายงาน ----------

  handleReport(room: ChatRoomLink, sessionId: string, raw: unknown): void {
    const msg = parseReport(raw);
    const seat = this.#seatOf(room, sessionId);
    const reply = (r: Omit<ChatReportResult, "requestId">) => room.send(sessionId, S2C.chatReportResult, { requestId: msg?.requestId ?? requestIdOf(raw) ?? "", ...r } satisfies ChatReportResult);
    if (!msg || !seat) return reply({ ok: false, reason: "bad-request" });
    const stored = this.#messages.get(msg.messageId);
    if (!stored || !stored.recipients.has(seat.playerId)) return reply({ ok: false, reason: "unknown-message" });
    if (stored.event.fromId === seat.playerId) return reply({ ok: false, reason: "own-message" });
    const key = `${seat.playerId}\u0000${msg.messageId}`;
    if (this.#reported.has(key)) return reply({ ok: true, duplicate: true });
    if (!this.#rateOf(this.#actionRates, seat.playerId, actionRate).take(this.#now()).ok) return reply({ ok: false, reason: "rate-limited" });
    const e = stored.event;
    try {
      this.#logReport({ at: this.#now(), reporterId: seat.playerId, reporterName: seat.name, reason: msg.reason, messageId: e.id, channel: e.channel, fromId: e.fromId, fromName: e.fromName, text: e.text, sentAt: e.at });
    } catch (err) {
      console.error("[chat] บันทึกรายงานไม่สำเร็จ", err);
      return reply({ ok: false, reason: "bad-request" });
    }
    this.#reported.add(key);
    reply({ ok: true });
  }

  // ---------- ภายใน ----------

  #online(): Online[] {
    const out: Online[] = [];
    const seen = new Set<string>();
    for (const room of this.#rooms) {
      for (const s of room.seats()) {
        if (s.disconnected || !s.playerId || seen.has(s.playerId)) continue;
        seen.add(s.playerId);
        out.push({ ...s, room });
      }
    }
    return out;
  }

  #seatOf(room: ChatRoomLink, sessionId: string): Online | undefined {
    for (const s of room.seats()) if (s.sessionId === sessionId) return s.disconnected || !s.playerId ? undefined : { ...s, room };
    return undefined;
  }

  #nameOf(playerId: string): string | undefined {
    for (const room of this.#rooms) for (const s of room.seats()) if (s.playerId === playerId) return s.name;
    for (const m of this.#messages.values()) if (m.event.fromId === playerId) return m.event.fromName;
    return undefined;
  }

  #blockList(playerId: string): ChatBlocksEvent["blocked"] {
    return [...(this.#blocks.get(playerId) ?? new Map<string, string>())].map(([id, name]) => ({ playerId: id, name: this.#currentName(id) ?? name }));
  }

  #currentName(playerId: string): string | undefined {
    for (const room of this.#rooms) for (const s of room.seats()) if (s.playerId === playerId) return s.name;
    return undefined;
  }

  #rateOf(map: Map<string, ChatRate>, playerId: string, make: () => ChatRate): ChatRate {
    let r = map.get(playerId);
    if (!r) map.set(playerId, (r = make()));
    return r;
  }

  #remember(playerId: string, result: ChatResult): void {
    let m = this.#results.get(playerId);
    if (!m) this.#results.set(playerId, (m = new Map()));
    m.set(result.requestId, result);
    while (m.size > RESULT_MEMORY) m.delete(m.keys().next().value!);
  }

  #store(event: ChatEvent, recipients: Set<string>): void {
    this.#messages.set(event.id, { event, recipients });
    while (this.#messages.size > this.#keep) this.#messages.delete(this.#messages.keys().next().value!);
  }

  #nextId(): string {
    this.#seq += 1;
    return `m${this.#prefix}-${this.#seq.toString(36)}`;
  }
}

const actionRate = () => new ChatRate(10, 10_000, 0);

function requestIdOf(raw: unknown): string | undefined {
  const id = typeof raw === "object" && raw !== null ? (raw as Record<string, unknown>).requestId : undefined;
  return isRequestId(id) ? id : undefined;
}

export function parseSend(raw: unknown): ChatSendMessage | undefined {
  if (typeof raw !== "object" || raw === null) return undefined;
  const { requestId, channel, text, to } = raw as Record<string, unknown>;
  if (!isRequestId(requestId) || typeof text !== "string" || text.length > CHAT_RAW_LIMIT) return undefined;
  if (typeof channel !== "string" || !CHAT_CHANNELS.includes(channel as ChatChannel)) return undefined;
  if (to !== undefined && (typeof to !== "string" || to.length > 256)) return undefined;
  if (channel === "whisper" && typeof to !== "string") return undefined;
  return { requestId, channel: channel as ChatChannel, text, ...(typeof to === "string" ? { to } : {}) };
}

function parseBlock(raw: unknown): ChatBlockMessage | undefined {
  if (typeof raw !== "object" || raw === null) return undefined;
  const { requestId, playerId, block } = raw as Record<string, unknown>;
  if (!isRequestId(requestId) || typeof playerId !== "string" || !playerId || playerId.length > 128 || typeof block !== "boolean") return undefined;
  return { requestId, playerId, block };
}

function parseReport(raw: unknown): ChatReportMessage | undefined {
  if (typeof raw !== "object" || raw === null) return undefined;
  const { requestId, messageId, reason } = raw as Record<string, unknown>;
  if (!isRequestId(requestId) || typeof messageId !== "string" || messageId.length > 64) return undefined;
  if (typeof reason !== "string" || !CHAT_REPORT_REASONS.includes(reason as ChatReportReason)) return undefined;
  return { requestId, messageId, reason: reason as ChatReportReason };
}

let shared: ChatService | undefined;

/** ช่องปาร์ตี้ใช้สมาชิกจริงของ G11.2 (ทีม E) · อ่านบริการปาร์ตี้ทุกครั้ง เพราะเทสต์เปลี่ยนตัวได้ (resetPartyService) */
export const LIVE_PARTY_LOOKUP: ChatPartyLookup = { partyIdOf: (playerId) => getPartyService().partyIdOf(playerId) };

export function getChatService(): ChatService {
  return (shared ??= new ChatService({ party: LIVE_PARTY_LOOKUP }));
}

/** ทดสอบเท่านั้น */
export function resetChatService(next: ChatService = new ChatService()): ChatService {
  shared = next;
  return next;
}

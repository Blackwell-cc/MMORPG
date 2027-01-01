// บริการปาร์ตี้กลางของเซิร์ฟเวอร์ (G11.2 G11.3 G11.12) · เจ้าของไฟล์: แชมป์ ทีม E (16 ธ.ค. 2026)
// ทุกห้องแมพ (ทุ่ง เมือง) ใช้ตัวเดียวกัน ปาร์ตี้จึงอยู่รอดเมื่อย้ายแมพ · ห้องลงทะเบียนตัวเองผ่าน ./party-room.ts
// อยู่ในหน่วยความจำของเซิร์ฟเวอร์ตัวนี้ (แบบโต๊ะตั๋วและทะเบียนที่นั่ง) · (G11.34) สมาชิก หัวหน้า และกติกาเก็บในไฟล์บันทึก (./party-store.ts) ปิดเปิดเซิร์ฟเวอร์แล้วคืนให้ · คำเชิญ คำขอ และคิวแบ่งของไม่เก็บ
// ส่วนแบ่ง EXP บันทึกผ่านรางวัลเดิมของห้อง (rewardId ต่อคนต่อมอน ไม่บวกซ้ำ) ของดรอปบันทึกตอนเก็บ (ระบบเก็บของเดิม)
//
// เซิร์ฟเวอร์ตรวจทุกคำขอ: ผู้ส่งอยู่ในห้องจริง สิทธิ์หัวหน้า ตัวผู้รับ ที่ว่าง และคำเชิญยังไม่หมดอายุ
// requestId เดิมของผู้เล่นเดิมได้ผลเดิม ไม่ทำซ้ำ (จำ PARTY.requestMemory รายการล่าสุด)
// สถานะส่งให้สมาชิกทุกคนทาง S2C.party (ทั้งก้อน เมื่อเปลี่ยน ไม่ถี่กว่า PARTY.syncMs) ต่อใหม่หรือย้ายห้องได้ก้อนล่าสุดทันทีที่เห็นที่นั่งใหม่
import { randomUUID } from "node:crypto";
import {
  isPartyListing,
  S2C,
  type PartyAction,
  type PartyEvent,
  type PartyFailReason,
  type PartyInviteView,
  type PartyListEvent,
  type PartyListing,
  type PartyListRow,
  type PartyMemberView,
  type PartyResult,
  type PartyRulesView,
  type PartyView,
} from "@upclass/shared";
import { isPartyExpMode, isPartyLootMode, PARTY, partyBonus, type PartyBonus } from "@upclass/shared/data/party.ts";
import type { KillParty, PartyOf } from "@upclass/shared/rules/party.ts";
import type { PartyStore } from "./party-store.ts";

/** ผู้เล่น 1 คนในห้องหนึ่ง ตามที่ห้องเห็นตอนนี้ (อ่านจากสถานะห้อง) */
export interface SeatView {
  sessionId: string;
  playerId: string;
  name: string;
  level: number;
  jobLevel: number;
  hp: number;
  maxHp: number;
  disconnected: boolean;
  downAt: number;
  x: number;
  y: number;
  /** (G11.61) อาชีพ ทรง และชุด (shared avatar.ts) */
  avatar?: string;
}

/** ห้องแมพที่ลงทะเบียนกับบริการ (สร้างโดย ./party-room.ts) */
export interface PartyRoomLink {
  readonly roomId: string;
  mapId(): string;
  seats(): Iterable<SeatView>;
  mp(playerId: string): { mp: number; maxMp: number } | undefined;
  send(sessionId: string, type: string, payload: unknown): void;
  /** (G11.62) บอกคนในห้องว่าคนนี้มีปาร์ตี้หรือไม่ */
  mark?(sessionId: string, inParty: boolean): void;
  /** (G11.85) ชื่อกิลด์บนหัวของคนนี้เปลี่ยน ("" = ไม่มีกิลด์) */
  tagGuild?(sessionId: string, guild: string): void;
}

interface Seat extends SeatView {
  room: PartyRoomLink;
  mapId: string;
}

interface Member {
  playerId: string;
  name: string;
  joinedAt: number;
  /** เห็นออนไลน์ล่าสุด (นาฬิกาบริการ) */
  lastSeenAt: number;
  /** (G11.34) มาจากไฟล์บันทึกและยังไม่กลับเข้ามา = เวลาที่เปิดเซิร์ฟเวอร์ */
  restored?: number;
  following: string;
  /** ค่าล่าสุดที่เห็นจากห้อง (ใช้ต่อตอนไม่อยู่ห้องใด) */
  last: Omit<PartyMemberView, "online" | "leader" | "following" | "joinedAt" | "playerId">;
}

interface Party {
  id: string;
  leaderId: string;
  rules: PartyRulesView;
  /** (G11.116) หัวหน้าเปิดให้คนอื่นเห็นในรายชื่อ */
  listing: PartyListing;
  members: Map<string, Member>;
  /** คิวแบ่งของต่อชนิดของ: รหัสคนที่ได้ล่าสุด */
  lastTurn: Map<string, string>;
  createdAt: number;
}

interface Invite {
  id: string;
  /** (G11.62) คำขอเข้าร่วม: from = คนขอ · to = คนที่ถูกคลิก · ผู้ตอบ = หัวหน้าปาร์ตี้ตอนนั้น · ไม่จองที่นั่ง */
  ask?: true;
  /** null = ผู้ชวนยังไม่มีปาร์ตี้ (ตอบรับแล้วตั้งปาร์ตี้ใหม่ให้ผู้ชวนเป็นหัวหน้า) */
  partyId: string | null;
  fromId: string;
  fromName: string;
  toId: string;
  toName: string;
  expiresAt: number;
}

export interface PartyServiceOptions {
  now?: () => number;
  /** ส่งค่าเองทุก PARTY.syncMs (ปิดในทดสอบ แล้วเรียก pump เอง) */
  autoPump?: boolean;
  newId?: () => string;
  /** (G11.54) การบล็อกแชต · ไม่ส่ง = ห้องแมพต่อรายการบล็อกจริงให้ (./party-room.ts) */
  blocks?: PartyBlocks;
  /** (G11.63) บัญชีของตัวละคร · ไม่ส่ง = ห้องแมพต่อตัวหาบัญชีจริงให้ (./party-room.ts) */
  accountOf?: (playerId: string) => string;
}

/** isBlocked(เจ้าของรายการ, คนที่ถูกบล็อก) */
interface PartyBlocks {
  isBlocked(ownerId: string, targetId: string): boolean;
}

/** (G11.54) ถูกปฏิเสธหรือไม่ตอบจนหมดเวลา: ชวนคนเดิมซ้ำได้หลังเท่านี้ */
export const PARTY_ASK_AGAIN_MS = 30_000;
/** (G11.62) คำขอเข้าร่วมที่รอหัวหน้าตอบพร้อมกันต่อปาร์ตี้ (กันการ์ดกองบนจอหัวหน้า) */
export const PARTY_MAX_ASKS = 8;

const MAX_REQUEST_ID = 64;

const requestIdOf = (raw: unknown): string | undefined => {
  const id = typeof raw === "object" && raw !== null ? (raw as { requestId?: unknown }).requestId : undefined;
  return typeof id === "string" && id.length > 0 && id.length <= MAX_REQUEST_ID ? id : undefined;
};

const field = (raw: unknown, key: string): unknown => (typeof raw === "object" && raw !== null ? (raw as Record<string, unknown>)[key] : undefined);

/** ชื่อเทียบกัน: ตัดช่องว่างหัวท้าย NFC ตัวพิมพ์เล็ก (ภาษาไทยไม่มีตัวพิมพ์) */
export const nameKey = (name: string): string => name.trim().normalize("NFC").toLocaleLowerCase("en");

const pairKey = (fromId: string, toId: string): string => `${fromId}\n${toId}`;

export class PartyService {
  readonly #rooms = new Set<PartyRoomLink>();
  readonly #parties = new Map<string, Party>();
  readonly #memberOf = new Map<string, string>();
  readonly #invites = new Map<string, Invite>();
  readonly #requests = new Map<string, Map<string, PartyResult>>();
  /** สิ่งที่ส่งล่าสุดต่อผู้เล่น (sessionId + เนื้อหา) ส่งซ้ำเฉพาะเมื่อเปลี่ยนหรือได้ที่นั่งใหม่ */
  readonly #sentParty = new Map<string, string>();
  readonly #sentInvites = new Map<string, string>();
  readonly #now: () => number;
  readonly #newId: () => string;
  readonly #autoPump: boolean;
  #blocks: PartyBlocks | undefined;
  /** (G11.54) ผู้ชวน + คนที่ถูกชวน → ชวนซ้ำได้เมื่อไร */
  readonly #askAgainAt = new Map<string, number>();
  /** (G11.63) ตัวละคร → บัญชี (ไม่เปลี่ยน จึงถามครั้งเดียว) */
  #accountOf: ((playerId: string) => string) | undefined;
  readonly #accounts = new Map<string, string>();
  /** (G11.63) ตัวละครที่ต่ออยู่: เริ่มเล่นรอบนี้เมื่อไร เห็นล่าสุดเมื่อไร (ย้ายแมพนับเป็นรอบเดียว) */
  readonly #playing = new Map<string, { since: number; last: number; browsedAt?: number }>();
  /** (G11.34) ไฟล์บันทึกปาร์ตี้ · ไม่มี = หายเมื่อปิดเซิร์ฟเวอร์ */
  #store: PartyStore | undefined;
  #timer: ReturnType<typeof setInterval> | undefined;

  constructor(options: PartyServiceOptions = {}) {
    this.#now = options.now ?? Date.now;
    this.#newId = options.newId ?? randomUUID;
    this.#autoPump = options.autoPump ?? true;
    this.#blocks = options.blocks;
    this.#accountOf = options.accountOf;
  }

  /** (G11.54) ต่อรายการบล็อก เมื่อยังไม่มี */
  useBlocks(blocks: PartyBlocks): void {
    this.#blocks ??= blocks;
  }

  /** (G11.63) ต่อตัวหาบัญชี เมื่อยังไม่มี */
  useAccounts(accountOf: (playerId: string) => string): void {
    this.#accountOf ??= accountOf;
  }

  /**
   * (G11.34) ต่อไฟล์บันทึกตอนเปิดเซิร์ฟเวอร์ แล้วคืนปาร์ตี้ที่เก็บไว้ · สมาชิกทุกคนเริ่มแบบคนหลุด
   * คนที่อยู่ในเกมตอนปิดเริ่มนับเวลาหลุดจากตอนนี้ · คนที่ออกไปก่อนนั้นนับต่อจากเดิม (G11.115)
   */
  useStore(store: PartyStore | undefined): void {
    if (this.#store === store) return;
    this.#store = store;
    const now = this.#now();
    for (const { members, ...saved } of store?.load() ?? []) {
      if (this.#parties.has(saved.id) || members.some((m) => this.#memberOf.has(m.playerId))) continue;
      const party: Party = { ...saved, members: new Map(), lastTurn: new Map() };
      for (const { playerId, joinedAt, awaySince, ...card } of members) {
        // เลือดและมานาไม่ได้เก็บ (-1 = ไม่รู้) ได้ค่าจริงเมื่อเจ้าตัวกลับเข้ามา
        const last: Member["last"] = { ...card, hp: -1, maxHp: -1, mp: -1, maxMp: -1, down: false, downAt: 0 };
        party.members.set(playerId, { playerId, name: card.name, joinedAt, lastSeenAt: Math.min(awaySince ?? now, now), restored: now, following: "", last });
        this.#memberOf.set(playerId, party.id);
      }
      this.#parties.set(party.id, party);
    }
    this.#startTimer();
  }

  /** (G11.34) เทียบกับที่เก็บไว้ เขียนเฉพาะปาร์ตี้ที่เปลี่ยน */
  #persist(now: number): void {
    this.#store?.save(
      [...this.#parties.values()].map(({ id, leaderId, rules, listing, createdAt, ...party }) => ({
        id,
        leaderId,
        rules,
        listing,
        createdAt,
        members: this.#ordered(party).map((m) => ({ playerId: m.playerId, joinedAt: m.joinedAt, ...(!this.#online(m, now) && { awaySince: m.lastSeenAt }) })),
      })),
    );
  }

  // ---------- ห้องลงทะเบียน ----------

  addRoom(room: PartyRoomLink): void {
    this.#rooms.add(room);
    this.#startTimer();
  }

  /** ไม่มีห้องแต่ยังมีปาร์ตี้: เดินต่อ คนที่หลุดนานจึงหมดเวลาแม้ไม่มีใครเล่นอยู่ */
  #idle(): boolean {
    return this.#rooms.size === 0 && this.#parties.size === 0;
  }

  #startTimer(): void {
    if (this.#autoPump && !this.#timer && !this.#idle()) {
      this.#timer = setInterval(() => {
        try {
          this.pump();
        } catch (err) {
          console.error("[party] ส่งค่าปาร์ตี้ไม่สำเร็จ", err);
        }
      }, PARTY.syncMs);
      this.#timer.unref?.();
    }
  }

  removeRoom(room: PartyRoomLink): void {
    this.#rooms.delete(room);
    if (this.#idle()) this.stop();
  }

  /** หยุดตัวจับเวลา (ปิดเซิร์ฟเวอร์/ทดสอบ) */
  stop(): void {
    if (this.#timer) clearInterval(this.#timer);
    this.#timer = undefined;
  }

  // ---------- อ่านสถานะ (ทดสอบและห้อง) ----------

  partyIdOf(playerId: string): string | undefined {
    return this.#memberOf.get(playerId);
  }

  viewOf(playerId: string): PartyView | null {
    const party = this.#partyOf(playerId);
    return party ? this.#view(party, this.#index(), this.#now()) : null;
  }

  /** (G1.48) สมาชิกที่ไม่ได้อยู่ในเกมได้ชื่อใหม่ (คนที่อยู่ในเกมอ่านชื่อจากห้องอยู่แล้ว) */
  renamePlayer(playerId: string, name: string): void {
    const m = this.#parties.get(this.#memberOf.get(playerId) ?? "")?.members.get(playerId);
    if (!m) return;
    m.name = name;
    m.last = { ...m.last, name };
  }

  /** (G11.115) ขนาดปาร์ตี้ที่คนนอกเห็น: ที่นั่งที่คนใหม่รับได้ (ออฟไลน์นาน) ไม่นับว่าเต็ม */
  sizeOf(playerId: string): { size: number; max: number } | null {
    const party = this.#partyOf(playerId);
    return party ? { size: this.#taken(party, this.#now()), max: PARTY.maxMembers } : null;
  }

  notifyRescue(notice: import("@upclass/shared").RescueNotice): number {
    const party = this.#partyOf(notice.playerId);
    if (!party || party.id !== notice.partyId) return 0;
    const seats = this.#index();
    let sent = 0;
    for (const id of party.members.keys()) {
      const seat = seats.get(id);
      if (id === notice.playerId || !seat || seat.disconnected) continue;
      seat.room.send(seat.sessionId, S2C.rescueNotice, notice);
      sent++;
    }
    return sent;
  }

  invitesFor(playerId: string): PartyInviteView[] {
    return this.#inviteViews(playerId, this.#index());
  }

  /**
   * ข้อมูลปาร์ตี้ตอนมอนตาย (shared/rules/party.ts) · eligible(playerId) = ห้องยืนยันว่าคนนี้อยู่ห้องและเชื่อมต่ออยู่
   * สมาชิกที่มีสิทธิ์เรียงตามลำดับเข้า · คิวแบ่งของเลื่อนจริง (เก็บกับปาร์ตี้)
   */
  killPartyOf(eligible: (playerId: string) => boolean, levelOf?: (playerId: string) => number | undefined): PartyOf {
    const cache = new Map<string, KillParty | undefined>();
    return (playerId) => {
      const partyId = this.#memberOf.get(playerId);
      if (!partyId) return undefined;
      if (cache.has(partyId)) return cache.get(partyId);
      const party = this.#parties.get(partyId);
      if (!party) return undefined;
      const ids = this.#ordered(party)
        .map((m) => m.playerId)
        .filter(eligible);
      const info: KillParty = {
        partyId,
        exp: party.rules.exp,
        loot: party.rules.loot,
        eligible: ids,
        ...(levelOf && { levelOf }),
        turn: (among, key) => this.#turn(party, among, key),
      };
      cache.set(partyId, info);
      return info;
    };
  }

  /** (G11.118) บัฟตามจำนวนสมาชิกที่ออนไลน์ตอนนี้ · ไม่มีปาร์ตี้ = ไม่มีบัฟ */
  bonusOf(playerId: string): PartyBonus {
    const partyId = this.#memberOf.get(playerId);
    const party = partyId ? this.#parties.get(partyId) : undefined;
    if (!party) return partyBonus(0);
    const now = this.#now();
    return partyBonus([...party.members.values()].filter((m) => this.#online(m, now)).length);
  }

  // ---------- คำขอจากผู้เล่น ----------

  /** ห้องส่งข้อความปาร์ตี้มาที่นี่ (ผู้ส่ง = ที่นั่ง sessionId ในห้องนั้น) */
  handle(action: PartyAction, room: PartyRoomLink, sessionId: string, raw: unknown): void {
    const requestId = requestIdOf(raw);
    const seat = this.#seatIn(room, sessionId);
    if (!seat) return; // ยังไม่มีตัวละครในห้อง (กำลังเข้า/ออก) ไม่มีใครให้ตอบ
    if (!requestId) {
      room.send(sessionId, S2C.partyResult, { requestId: "", action, ok: false, reason: "bad-request" } satisfies PartyResult);
      return;
    }
    const memory = this.#memoryOf(seat.playerId);
    const before = memory.get(requestId);
    if (before) {
      room.send(sessionId, S2C.partyResult, before);
      return;
    }
    const now = this.#now();
    const reason = this.#apply(action, seat, raw, now);
    const joined = action === "ask" && !this.#alone(seat.playerId);
    const result: PartyResult = reason ? { requestId, action, ok: false, reason } : { requestId, action, ok: true, ...(joined && { joined: true as const }) };
    memory.set(requestId, result);
    while (memory.size > PARTY.requestMemory) memory.delete(memory.keys().next().value!);
    room.send(sessionId, S2C.partyResult, result);
    this.sync(now);
  }

  /** (G11.116) C2S.partyBrowse · หน้าค้นหาที่เปิดอยู่ขอเองเป็นระยะ จึงไม่ส่งให้คนที่ไม่ได้ดู */
  browse(room: PartyRoomLink, sessionId: string): void {
    const seat = this.#seatIn(room, sessionId);
    if (!seat) return;
    const now = this.#now();
    const playing = this.#playing.get(seat.playerId);
    if (playing) {
      if (now - (playing.browsedAt ?? -Infinity) < PARTY.browseGapMs) return;
      playing.browsedAt = now;
    }
    room.send(sessionId, S2C.partyList, { parties: this.#listed(seat, now) } satisfies PartyListEvent);
  }

  // ---------- รอบส่งค่า ----------

  /** อัปเดตสถานะออนไลน์ หมดอายุคำเชิญ ย้ายหัวหน้า นำคนหลุดนานออก แล้วส่งค่าที่เปลี่ยน */
  pump(now: number = this.#now()): void {
    const idx = this.#index();
    this.#switched(idx, now);
    for (const party of this.#parties.values()) {
      for (const m of party.members.values()) this.#observe(m, idx.get(m.playerId), now);
    }
    this.#expireInvites(now);
    for (const party of [...this.#parties.values()]) this.#housekeep(party, now);
    this.#persist(now);
    this.#send(idx, now);
    if (this.#idle()) this.stop();
  }

  /** ส่งค่าที่เปลี่ยนทันที (หลังคำขอสำเร็จ) */
  sync(now: number = this.#now()): void {
    const idx = this.#index();
    for (const party of this.#parties.values()) {
      for (const m of party.members.values()) this.#observe(m, idx.get(m.playerId), now);
    }
    this.#persist(now);
    this.#send(idx, now);
  }

  // ---------- ภายใน: คำขอ ----------

  #apply(action: PartyAction, seat: Seat, raw: unknown, now: number): PartyFailReason | undefined {
    switch (action) {
      case "create":
        return this.#create(seat, now);
      case "invite":
        return this.#invite(seat, raw, now);
      case "ask":
        return this.#ask(seat, raw, now);
      case "answer":
        return this.#answer(seat, raw, now);
      case "leave":
        return this.#leave(seat.playerId, "left", now);
      case "kick":
        return this.#kick(seat, raw, now);
      case "lead":
        return this.#lead(seat, raw, now);
      case "follow":
        return this.#follow(seat, raw);
      case "rules":
        return this.#rules(seat, raw);
      case "listing":
        return this.#setListing(seat, raw);
      default:
        return "bad-request";
    }
  }

  #create(seat: Seat, now: number): PartyFailReason | undefined {
    if (this.#memberOf.has(seat.playerId)) return "in-party";
    this.#newParty(seat.playerId, seat.name, now, seat);
    return undefined;
  }

  #newParty(leaderId: string, leaderName: string, now: number, seat?: Seat): Party {
    const party: Party = {
      id: this.#newId(),
      leaderId,
      rules: { exp: PARTY.exp.defaultMode, loot: PARTY.loot.defaultMode, version: 1 },
      listing: "closed",
      members: new Map(),
      lastTurn: new Map(),
      createdAt: now,
    };
    this.#parties.set(party.id, party);
    this.#addMember(party, leaderId, leaderName, now, seat);
    return party;
  }

  #addMember(party: Party, playerId: string, name: string, now: number, seat?: Seat): void {
    party.members.set(playerId, {
      playerId,
      name,
      joinedAt: now + party.members.size * 1e-3,
      lastSeenAt: now,
      following: "",
      last: { name, level: seat?.level ?? 1, jobLevel: seat?.jobLevel ?? 1, hp: -1, maxHp: -1, mp: -1, maxMp: -1, mapId: seat?.mapId ?? "", down: false, downAt: 0, ...(seat?.avatar ? { avatar: seat.avatar } : {}) },
    });
    this.#memberOf.set(playerId, party.id);
    // อยู่ในปาร์ตี้แล้ว คำเชิญอื่นที่ส่งถึงคนนี้ใช้ไม่ได้อีก
    // และคำเชิญที่คนนี้เคยส่งตอนยังไม่มีปาร์ตี้ก็ใช้ไม่ได้ (ไม่ใช่หัวหน้า) ต้องไม่กินที่ว่างของปาร์ตี้
    for (const inv of [...this.#invites.values()]) {
      const stale = inv.ask ? inv.fromId === playerId : inv.toId === playerId || (inv.partyId === null && inv.fromId === playerId && party.leaderId !== playerId);
      if (stale) this.#invites.delete(inv.id);
    }
    if (seat) this.#observe(party.members.get(playerId)!, seat, now);
  }

  /** ผู้เล่นที่ออนไลน์จากรหัสหรือชื่อ (ใช้ทั้งชวนและขอเข้าร่วม) */
  #target(seat: Seat, raw: unknown, idx: Map<string, Seat>): Seat | PartyFailReason {
    const targetId = field(raw, "targetId");
    const targetName = field(raw, "targetName");
    let target: Seat | undefined;
    if (typeof targetId === "string" && targetId.length > 0 && targetId.length <= 128) {
      target = idx.get(targetId);
    } else if (typeof targetName === "string" && targetName.trim().length > 0 && [...targetName.trim()].length <= PARTY.nameMaxLength) {
      const key = nameKey(targetName);
      const found = [...idx.values()].filter((s) => !s.disconnected && nameKey(s.name) === key);
      if (found.length > 1) return "ambiguous-name";
      target = found[0];
    } else {
      return "bad-request";
    }
    if (!target || target.disconnected) return "not-online";
    if (target.playerId === seat.playerId) return "self";
    // (G11.54) บล็อกกันอยู่ (ฝ่ายใดก็ได้) = เหมือนไม่พบ ไม่บอกว่าถูกบล็อก
    if (this.#blocked(seat.playerId, target.playerId)) return "not-online";
    return target;
  }

  /** ยังรอพักก่อนส่งซ้ำ (G11.54) */
  #resting(key: string, now: number): boolean {
    for (const [pair, at] of this.#askAgainAt) if (at <= now) this.#askAgainAt.delete(pair);
    return this.#askAgainAt.has(key);
  }

  /** รับคนนี้เข้าปาร์ตี้ (ผ่านทุกเงื่อนไขแล้ว) แล้วบอกคนในปาร์ตี้ */
  #admit(party: Party, seat: Seat, now: number): void {
    // (G11.115) เต็มแล้ว: คนที่ออฟไลน์นานสุดเสียที่นั่งให้
    if (party.members.size >= PARTY.maxMembers) this.#leave(this.#yielding(party, now)[0]!.playerId, "removed-offline", now);
    // (G11.116) ได้เข้าแล้ว = เลิกพักคำขอเดิม: ออกเองแล้วกลับเข้าปาร์ตี้ที่เปิดรับเลยได้ทันที
    this.#askAgainAt.delete(pairKey(seat.playerId, party.id));
    this.#addMember(party, seat.playerId, seat.name, now, seat);
    // ที่นั่งของปาร์ตี้หมดแล้ว: คำเชิญและคำขอที่ค้างของปาร์ตี้นี้ยกเลิก
    if (this.#taken(party, now) >= PARTY.maxMembers) this.#dropPending(party, "ask-full");
    this.#tell(this.#ids(party), { kind: "joined", name: seat.name }, seat.playerId);
  }

  /** ยกเลิกคำเชิญและคำขอของปาร์ตี้นี้ · คนที่ขอไว้ได้รู้ว่าไม่ต้องรอแล้ว */
  #dropPending(party: Party, why: "ask-full" | "ask-expired"): void {
    for (const inv of [...this.#invites.values()]) {
      if (inv.partyId !== party.id) continue;
      this.#invites.delete(inv.id);
      if (inv.ask) this.#tell([inv.fromId], { kind: why, name: inv.toName });
    }
  }

  /** (G11.115) คนที่ให้ที่นั่งแก่คนใหม่เมื่อปาร์ตี้เต็ม: ออฟไลน์นานสุดก่อน · หัวหน้าไม่นับ (ย้ายตำแหน่งก่อนถึงเวลานี้แล้ว) */
  #yielding(party: Party, now: number): Member[] {
    return [...party.members.values()]
      .filter((m) => m.playerId !== party.leaderId && this.#longOffline(m, now))
      .sort((a, b) => a.lastSeenAt - b.lastSeenAt);
  }

  /** ที่นั่งที่ใช้อยู่จริง */
  #taken(party: Party, now: number): number {
    return party.members.size - this.#yielding(party, now).length;
  }

  /** (G11.62) ปาร์ตี้ของเรามีเราคนเดียว = ย้ายไปปาร์ตี้อื่นได้ */
  #alone(playerId: string): boolean {
    return (this.#partyOf(playerId)?.members.size ?? 0) <= 1;
  }

  /** (G11.62) ขอเข้าร่วมปาร์ตี้ของคนที่คลิก · หัวหน้าปาร์ตี้เห็นการ์ดแล้วกดรับหรือปฏิเสธ */
  #ask(seat: Seat, raw: unknown, now: number): PartyFailReason | undefined {
    const partyId = field(raw, "partyId");
    const target = partyId === undefined ? this.#target(seat, raw, this.#index()) : this.#listedLeader(partyId, seat, now);
    if (typeof target === "string") return target;
    const party = this.#partyOf(target.playerId);
    if (!party) return "target-no-party";
    if (party.members.has(seat.playerId) || !this.#alone(seat.playerId)) return "in-party";
    if (this.#blocked(seat.playerId, party.leaderId)) return "not-online";
    if (this.#taken(party, now) >= PARTY.maxMembers) return "full";
    // หัวหน้าชวนเราค้างอยู่แล้ว = ตกลงกันทั้งสองฝ่าย เข้าได้เลย
    if ([...this.#invites.values()].some((i) => !i.ask && i.partyId === party.id && i.toId === seat.playerId)) {
      this.#join(party, seat, now);
      return undefined;
    }
    const asks = [...this.#invites.values()].filter((i) => i.ask);
    const key = pairKey(seat.playerId, party.id);
    const waiting = asks.some((i) => i.fromId === seat.playerId && i.partyId === party.id);
    const resting = this.#resting(key, now);
    if (party.listing === "open" && (waiting || !resting)) {
      this.#join(party, seat, now);
      return undefined;
    }
    if (waiting || resting) return "already-asked";
    if (asks.filter((i) => i.partyId === party.id).length >= PARTY_MAX_ASKS) return "asks-full";
    // ขอได้ทีละปาร์ตี้: คำขอเก่าที่ปาร์ตี้อื่นยกเลิก · พักตั้งแต่ตอนส่ง สลับไปมารัว ๆ จึงไม่ได้
    for (const i of asks) if (i.fromId === seat.playerId) this.#invites.delete(i.id);
    this.#askAgainAt.set(key, now + PARTY_ASK_AGAIN_MS);
    const invite: Invite = {
      id: this.#newId(),
      ask: true,
      partyId: party.id,
      fromId: seat.playerId,
      fromName: seat.name,
      toId: target.playerId,
      toName: target.name,
      expiresAt: now + PARTY.inviteTtlMs,
    };
    this.#invites.set(invite.id, invite);
    return undefined;
  }

  /** (G11.116) ปาร์ตี้ที่คนนี้เห็นในรายชื่อได้: เปิดรับ หัวหน้าอยู่ในเกม และไม่ได้บล็อกกัน */
  #visible(party: Party, seat: Seat, now: number): boolean {
    return party.listing !== "closed" && this.#online(party.members.get(party.leaderId)!, now) && !this.#blocked(seat.playerId, party.leaderId);
  }

  #listedLeader(partyId: unknown, seat: Seat, now: number): Member | PartyFailReason {
    if (typeof partyId !== "string") return "bad-request";
    const party = this.#parties.get(partyId);
    return party && this.#visible(party, seat, now) ? party.members.get(party.leaderId)! : "not-listed";
  }

  /** (G11.116) รายชื่อที่คนนี้เห็น: แมพเดียวกันก่อน แล้วหัวหน้าเลเวลใกล้กัน · ปาร์ตี้เต็มไม่แสดง */
  #listed(seat: Seat, now: number): PartyListRow[] {
    const asked = new Set([...this.#invites.values()].filter((i) => i.ask && i.fromId === seat.playerId).map((i) => i.partyId));
    const rows: PartyListRow[] = [];
    for (const party of this.#parties.values()) {
      if (!this.#visible(party, seat, now) || party.members.has(seat.playerId) || this.#taken(party, now) >= PARTY.maxMembers) continue;
      const { last } = party.members.get(party.leaderId)!;
      const levels = [...party.members.values()].filter((m) => !this.#longOffline(m, now)).map((m) => m.last.level);
      rows.push({
        partyId: party.id,
        leaderName: last.name,
        leaderLevel: last.level,
        ...(last.avatar ? { leaderAvatar: last.avatar } : {}),
        mapId: last.mapId,
        size: this.#taken(party, now),
        max: PARTY.maxMembers,
        minLevel: Math.min(...levels),
        maxLevel: Math.max(...levels),
        exp: party.rules.exp,
        loot: party.rules.loot,
        listing: party.listing === "open" ? "open" : "ask",
        ...(asked.has(party.id) && { asked: true as const }),
      });
    }
    const far = (r: PartyListRow) => Math.abs(r.leaderLevel - seat.level);
    return rows.sort((a, b) => Number(b.mapId === seat.mapId) - Number(a.mapId === seat.mapId) || far(a) - far(b)).slice(0, PARTY.browseMax);
  }

  #setListing(seat: Seat, raw: unknown): PartyFailReason | undefined {
    const party = this.#partyOf(seat.playerId);
    if (!party) return "not-in-party";
    if (party.leaderId !== seat.playerId) return "not-leader";
    const listing = field(raw, "listing");
    if (!isPartyListing(listing)) return "bad-request";
    party.listing = listing;
    return undefined;
  }

  /** เข้าปาร์ตี้ใหม่ · ปาร์ตี้เดิมที่มีเราคนเดียวปิดไปก่อน */
  #join(party: Party, seat: Seat, now: number): void {
    this.#closeSolo(seat.playerId);
    this.#admit(party, seat, now);
    this.#tell([seat.playerId], { kind: "joined", name: party.members.get(party.leaderId)?.name ?? "", you: true });
  }

  /** ปิดปาร์ตี้ที่มีคนนี้คนเดียว (ก่อนย้ายไปปาร์ตี้อื่น) */
  #closeSolo(playerId: string): void {
    const own = this.#partyOf(playerId);
    if (!own) return;
    own.members.delete(playerId);
    this.#memberOf.delete(playerId);
    this.#disband(own);
  }

  /** (G11.62) หัวหน้าตอบคำขอเข้าร่วม */
  #answerAsk(seat: Seat, invite: Invite, accept: boolean, now: number): PartyFailReason | undefined {
    const party = this.#parties.get(invite.partyId!)!;
    if (!accept) {
      this.#invites.delete(invite.id);
      this.#askAgainAt.set(pairKey(invite.fromId, party.id), now + PARTY_ASK_AGAIN_MS);
      this.#tell([invite.fromId], { kind: "ask-declined", name: seat.name });
      return undefined;
    }
    if (this.#taken(party, now) >= PARTY.maxMembers) return "full";
    const from = this.#index().get(invite.fromId);
    // กำลังย้ายแมพหรือหลุดชั่วคราว: การ์ดยังอยู่ กดใหม่ได้จนหมดเวลา
    if (!from || from.disconnected) return "not-online";
    if (!this.#alone(invite.fromId)) {
      this.#invites.delete(invite.id);
      return "target-in-party";
    }
    this.#join(party, from, now);
    return undefined;
  }

  #invite(seat: Seat, raw: unknown, now: number): PartyFailReason | undefined {
    const party = this.#partyOf(seat.playerId);
    if (party && party.leaderId !== seat.playerId) return "not-leader";
    const target = this.#target(seat, raw, this.#index());
    if (typeof target === "string") return target;
    // (G11.62) คนนี้ขอเข้าร่วมปาร์ตี้เราค้างอยู่ = รับเข้าเลย
    const asked = party && [...this.#invites.values()].find((i) => i.ask && i.partyId === party.id && i.fromId === target.playerId);
    if (asked) return this.#answerAsk(seat, asked, true, now);
    if (this.#memberOf.has(target.playerId)) return "target-in-party";
    const pending = [...this.#invites.values()].filter(
      (i) => !i.ask && (party ? i.partyId === party.id || (i.partyId === null && party.members.has(i.fromId)) : i.partyId === null && i.fromId === seat.playerId),
    );
    if (pending.some((i) => i.toId === target.playerId)) return "already-invited";
    if (this.#resting(pairKey(seat.playerId, target.playerId), now)) return "already-invited";
    const seats = (party ? this.#taken(party, now) : 1) + pending.length;
    if (seats >= PARTY.maxMembers) return "full";
    const invite: Invite = {
      id: this.#newId(),
      partyId: party?.id ?? null,
      fromId: seat.playerId,
      fromName: seat.name,
      toId: target.playerId,
      toName: target.name,
      expiresAt: now + PARTY.inviteTtlMs,
    };
    this.#invites.set(invite.id, invite);
    return undefined;
  }

  #answer(seat: Seat, raw: unknown, now: number): PartyFailReason | undefined {
    const inviteId = field(raw, "inviteId");
    const accept = field(raw, "accept");
    if (typeof inviteId !== "string" || typeof accept !== "boolean") return "bad-request";
    const invite = this.#invites.get(inviteId);
    // คำเชิญของคนอื่น = ทำเหมือนไม่มี (ไม่บอกว่ามีอยู่)
    if (!invite || this.#answerer(invite) !== seat.playerId) return "invite-gone";
    if (now >= invite.expiresAt) {
      this.#invites.delete(invite.id);
      if (invite.ask) this.#tell([invite.fromId], { kind: "ask-expired", name: invite.toName });
      return "invite-expired";
    }
    if (invite.ask) return this.#answerAsk(seat, invite, accept, now);
    if (!accept) {
      this.#invites.delete(invite.id);
      this.#askAgainAt.set(pairKey(invite.fromId, invite.toId), now + PARTY_ASK_AGAIN_MS);
      this.#tell([invite.fromId], { kind: "declined", name: seat.name });
      return undefined;
    }
    if (this.#memberOf.has(seat.playerId)) {
      this.#invites.delete(invite.id);
      return "in-party";
    }
    // ปาร์ตี้ปลายทาง: ของคำเชิญ หรือผู้ชวนตั้ง/เข้าปาร์ตี้ไปแล้วหลังชวน
    let party = invite.partyId ? this.#parties.get(invite.partyId) : this.#partyOf(invite.fromId);
    if (invite.partyId && !party) {
      this.#invites.delete(invite.id);
      return "invite-gone";
    }
    if (!invite.partyId && party && party.leaderId !== invite.fromId) {
      this.#invites.delete(invite.id);
      return "invite-gone";
    }
    const seen = field(raw, "rulesVersion");
    const current = party?.rules.version ?? 1;
    if (seen !== undefined && seen !== current) return "rules-changed";
    if (party && this.#taken(party, now) >= PARTY.maxMembers) return "full";
    this.#invites.delete(invite.id);
    if (!party) party = this.#newParty(invite.fromId, invite.fromName, now, this.#index().get(invite.fromId));
    this.#admit(party, seat, now);
    return undefined;
  }

  #kick(seat: Seat, raw: unknown, now: number): PartyFailReason | undefined {
    const party = this.#partyOf(seat.playerId);
    if (!party) return "not-in-party";
    if (party.leaderId !== seat.playerId) return "not-leader";
    const targetId = field(raw, "targetId");
    if (typeof targetId !== "string") return "bad-request";
    if (targetId === seat.playerId) return "self";
    if (!party.members.has(targetId)) return "not-member";
    // (G11.116) ปาร์ตี้ที่เข้าได้เลย: คนที่เพิ่งถูกเชิญออกกลับเข้ามาทันทีไม่ได้
    this.#askAgainAt.set(pairKey(targetId, party.id), now + PARTY_ASK_AGAIN_MS);
    return this.#leave(targetId, "kicked", now);
  }

  #lead(seat: Seat, raw: unknown, now: number): PartyFailReason | undefined {
    const party = this.#partyOf(seat.playerId);
    if (!party) return "not-in-party";
    if (party.leaderId !== seat.playerId) return "not-leader";
    const targetId = field(raw, "targetId");
    if (typeof targetId !== "string") return "bad-request";
    if (targetId === seat.playerId) return "self";
    const m = party.members.get(targetId);
    if (!m) return "not-member";
    if (!this.#online(m, now)) return "not-online";
    this.#setLeader(party, targetId);
    return undefined;
  }

  #follow(seat: Seat, raw: unknown): PartyFailReason | undefined {
    const party = this.#partyOf(seat.playerId);
    if (!party) return "not-in-party";
    const me = party.members.get(seat.playerId)!;
    const targetId = field(raw, "targetId");
    if (targetId === null) {
      me.following = "";
      return undefined;
    }
    if (typeof targetId !== "string") return "bad-request";
    if (targetId === seat.playerId) return "self";
    if (!party.members.has(targetId)) return "not-member";
    // ข้ามพื้นที่ยังรอตัดสิน (G11.10): ติดตามได้เฉพาะคนที่อยู่ห้องเดียวกัน
    const target = this.#index().get(targetId);
    if (!target || target.disconnected) return "not-online";
    if (target.room !== seat.room) return "other-map";
    me.following = targetId;
    return undefined;
  }

  #rules(seat: Seat, raw: unknown): PartyFailReason | undefined {
    const party = this.#partyOf(seat.playerId);
    if (!party) return "not-in-party";
    if (party.leaderId !== seat.playerId) return "not-leader";
    const exp = field(raw, "exp");
    const loot = field(raw, "loot");
    const version = field(raw, "rulesVersion");
    if (!isPartyExpMode(exp) || !isPartyLootMode(loot) || typeof version !== "number") return "bad-request";
    if (version !== party.rules.version) return "rules-changed";
    if (exp === party.rules.exp && loot === party.rules.loot) return undefined;
    party.rules = { exp, loot, version: party.rules.version + 1 };
    this.#tell(this.#ids(party), { kind: "rules", name: seat.name }, seat.playerId);
    return undefined;
  }

  /** นำออกจากปาร์ตี้ (ออกเอง ถูกเชิญออก หรือหลุดนาน) · หัวหน้าออก = ตำแหน่งไปคนถัดไป · เหลือ 0 คน = ยุบ */
  #leave(playerId: string, why: "left" | "kicked" | "removed-offline", now: number): PartyFailReason | undefined {
    const party = this.#partyOf(playerId);
    if (!party) return "not-in-party";
    const m = party.members.get(playerId)!;
    party.members.delete(playerId);
    this.#memberOf.delete(playerId);
    for (const other of party.members.values()) if (other.following === playerId) other.following = "";
    this.#tell([playerId], { kind: why === "kicked" ? "kicked" : why, name: m.name, you: true });
    if (party.members.size === 0) {
      this.#disband(party);
      return undefined;
    }
    this.#tell(this.#ids(party), { kind: why, name: m.name });
    if (party.leaderId === playerId) this.#setLeader(party, this.#nextLeader(party, now));
    return undefined;
  }

  #disband(party: Party): void {
    this.#parties.delete(party.id);
    for (const id of party.members.keys()) this.#memberOf.delete(id);
    this.#dropPending(party, "ask-expired");
  }

  #setLeader(party: Party, playerId: string): void {
    if (party.leaderId === playerId || !party.members.has(playerId)) return;
    party.leaderId = playerId;
    // (G11.116) หัวหน้าใหม่ยังไม่ได้เลือกให้คนอื่นเห็น
    party.listing = "closed";
    const name = party.members.get(playerId)!.name;
    this.#tell([playerId], { kind: "leader", name, you: true });
    this.#tell(this.#ids(party), { kind: "leader", name }, playerId);
  }

  /** หัวหน้าคนถัดไป: สมาชิกที่ออนไลน์คนแรกตามลำดับเข้า (ไม่มี = คนแรกตามลำดับ) */
  #nextLeader(party: Party, now: number): string {
    const order = this.#ordered(party);
    return (order.find((m) => this.#online(m, now)) ?? order[0]!).playerId;
  }

  #turn(party: Party, among: readonly string[], key: string): string {
    const order = this.#ordered(party).map((m) => m.playerId);
    const start = order.indexOf(party.lastTurn.get(key) ?? "");
    for (let k = 1; k <= order.length; k++) {
      const id = order[(start + k + order.length) % order.length]!;
      if (among.includes(id)) {
        party.lastTurn.set(key, id);
        return id;
      }
    }
    // ทุกคนใน among ไม่อยู่ในปาร์ตี้แล้ว (ไม่ควรเกิด) ให้คนแรก
    party.lastTurn.set(key, among[0] ?? "");
    return among[0] ?? "";
  }

  // ---------- ภายใน: รอบดูแล ----------

  #account(playerId: string): string {
    const known = this.#accounts.get(playerId);
    if (known !== undefined) return known;
    let account = playerId;
    try {
      account = this.#accountOf?.(playerId) ?? playerId;
    } catch (err) {
      console.error("[party] หาบัญชีของตัวละครไม่สำเร็จ", err);
      return playerId;
    }
    this.#accounts.set(playerId, account);
    return account;
  }

  /**
   * (G11.63) เจ้าของบัญชีสลับตัวละคร: ตัวใหม่รับที่นั่งในปาร์ตี้ต่อจากตัวเดิม
   * ตัวเดิมต้องไม่ได้ต่ออยู่ และตัวใหม่เพิ่งเข้าหลังตัวเดิมออก · เปิดสองตัวพร้อมกันสองหน้าจอ (ตัวเดิมแค่ย้ายแมพ)
   * จึงไม่แย่งที่กัน จนตัวเดิมหายไปนานเท่า PARTY.twinSeatMs
   * (G11.115) ตัวใหม่ที่ค้างอยู่ในปาร์ตี้คนเดียวก็นับ: ปิดปาร์ตี้นั้นแล้วมารับที่ในปาร์ตี้ที่มีเพื่อน
   */
  #switched(idx: Map<string, Seat>, now: number): void {
    for (const [id, seat] of idx) {
      if (seat.disconnected) continue;
      const p = this.#playing.get(id);
      if (p && now - p.last <= PARTY.travelGraceMs) p.last = now;
      else this.#playing.set(id, { since: now, last: now });
    }
    for (const [id, p] of this.#playing) if (now - p.last > PARTY.travelGraceMs) this.#playing.delete(id);
    if (!this.#accountOf) return;
    const missing: Array<{ party: Party; member: Member }> = [];
    for (const party of this.#parties.values()) {
      for (const member of party.members.values()) {
        const seat = idx.get(member.playerId);
        if (!seat || seat.disconnected) missing.push({ party, member });
      }
    }
    if (missing.length === 0) return;
    const free = new Map<string, Seat>();
    const inGame = new Map<string, number>();
    for (const [id, seat] of idx) {
      if (seat.disconnected) continue;
      const account = this.#account(id);
      inGame.set(account, (inGame.get(account) ?? 0) + 1);
      if (this.#alone(id)) free.set(account, seat);
    }
    // บัญชีมีตัวค้างอยู่หลายปาร์ตี้: เลือกปาร์ตี้ที่มีเพื่อนก่อน แล้วปาร์ตี้ที่เล่นล่าสุด
    missing.sort((a, b) => Number(b.party.members.size > 1) - Number(a.party.members.size > 1) || b.member.lastSeenAt - a.member.lastSeenAt);
    for (const { party, member } of missing) {
      const account = this.#account(member.playerId);
      const next = free.get(account);
      if (!next || account === member.playerId) continue;
      if (this.#memberOf.has(next.playerId) && party.members.size === 1) continue;
      const since = this.#playing.get(next.playerId)?.since ?? now;
      // (G11.34) หลังเปิดเซิร์ฟเวอร์ทุกตัวเพิ่งเข้า จึงยังไม่รู้ว่าตัวไหนเล่นอยู่ก่อนปิด: ให้ตัวเดิมมีเวลากลับมาก่อน
      const ready = member.restored === undefined ? since >= member.lastSeenAt : inGame.get(account) === 1 && now - since >= PARTY.restoredSwitchMs;
      if (!ready && this.#awayMs(member, now) <= PARTY.twinSeatMs) continue;
      free.delete(account);
      this.#replace(party, member, next, now);
    }
  }

  /** (G11.63) ตัวใหม่แทนตัวเดิม: ลำดับเข้า หัวหน้า คิวแบ่งของ คนที่ตามอยู่ และคำเชิญที่ส่งไว้ */
  #replace(party: Party, old: Member, seat: Seat, now: number): void {
    const oldId = old.playerId;
    const id = seat.playerId;
    this.#closeSolo(id);
    party.members.delete(oldId);
    this.#memberOf.delete(oldId);
    this.#addMember(party, id, seat.name, now, seat);
    party.members.get(id)!.joinedAt = old.joinedAt;
    if (party.leaderId === oldId) party.leaderId = id;
    for (const [key, last] of party.lastTurn) if (last === oldId) party.lastTurn.set(key, id);
    for (const m of party.members.values()) if (m.following === oldId) m.following = id;
    for (const inv of this.#invites.values()) {
      if (inv.partyId === party.id && !inv.ask && inv.fromId === oldId) Object.assign(inv, { fromId: id, fromName: seat.name });
    }
    // หน้าต่างเดิมต่อกลับมาภายหลัง: ต้องได้รู้ว่าตัวเดิมไม่อยู่ในปาร์ตี้แล้ว
    if (this.#sentParty.has(oldId)) this.#sentParty.set(oldId, "?");
    this.#tell(this.#ids(party), { kind: "switched", name: seat.name, from: old.name }, id);
    this.#tell([id], { kind: "switched", name: seat.name, from: old.name, you: true });
  }

  /** ใครเป็นคนตอบ: คำเชิญ = คนที่ถูกชวน · คำขอเข้าร่วม = หัวหน้าปาร์ตี้ตอนนี้ */
  #answerer(inv: Invite): string | undefined {
    return inv.ask ? this.#parties.get(inv.partyId ?? "")?.leaderId : inv.toId;
  }

  #observe(m: Member, seat: Seat | undefined, now: number): void {
    if (!seat) return;
    if (!seat.disconnected) {
      m.lastSeenAt = now;
      delete m.restored;
    }
    const mp = seat.room.mp(seat.playerId);
    m.name = seat.name;
    m.last = {
      name: seat.name,
      level: seat.level,
      jobLevel: seat.jobLevel,
      hp: seat.hp,
      maxHp: seat.maxHp,
      mp: mp?.mp ?? -1,
      maxMp: mp?.maxMp ?? -1,
      mapId: seat.mapId,
      down: seat.hp <= 0,
      downAt: seat.hp <= 0 ? seat.downAt : 0,
      ...(seat.avatar ? { avatar: seat.avatar } : {}),
    };
  }

  #online(m: Member, now: number): boolean {
    return m.restored === undefined && now - m.lastSeenAt <= PARTY.travelGraceMs;
  }

  #longOffline(m: Member, now: number): boolean {
    return now - m.lastSeenAt > PARTY.offlineYieldMs;
  }

  /** หายไปนานเท่าไรทั้งที่กลับมาได้ · เวลาที่เซิร์ฟเวอร์ปิดอยู่ไม่นับ */
  #awayMs(m: Member, now: number): number {
    return now - Math.max(m.lastSeenAt, m.restored ?? 0);
  }

  #expireInvites(now: number): void {
    for (const inv of [...this.#invites.values()]) {
      // (G11.54) บล็อกกันหลังชวน (หรือรายการบล็อกเพิ่งโหลดเสร็จ): การ์ดหายไปเงียบ ๆ
      if (this.#blocked(inv.fromId, this.#answerer(inv) ?? inv.toId)) {
        this.#invites.delete(inv.id);
        continue;
      }
      if (now < inv.expiresAt) continue;
      this.#invites.delete(inv.id);
      this.#askAgainAt.set(pairKey(inv.fromId, inv.ask ? inv.partyId! : inv.toId), now + PARTY_ASK_AGAIN_MS);
      this.#tell([inv.fromId], { kind: inv.ask ? "ask-expired" : "expired", name: inv.toName });
    }
  }

  #housekeep(party: Party, now: number): void {
    for (const m of [...party.members.values()]) {
      // เหลือคนเดียวและไม่อยู่ = ไม่มีใครให้กลับมาหา · เซิร์ฟเวอร์เพิ่งเปิด: ให้เวลากลับเข้ามาก่อน
      const over = now - m.lastSeenAt > PARTY.offlineKeepMs || party.members.size === 1;
      if (over && this.#awayMs(m, now) > PARTY.offlineYieldMs) this.#leave(m.playerId, "removed-offline", now);
    }
    if (!this.#parties.has(party.id)) return;
    const leader = party.members.get(party.leaderId);
    if (leader && this.#awayMs(leader, now) > PARTY.leaderHandoffMs) {
      const next = this.#nextLeader(party, now);
      if (next !== party.leaderId && this.#online(party.members.get(next)!, now)) this.#setLeader(party, next);
    }
  }

  // ---------- ภายใน: ส่งค่า ----------

  #send(idx: Map<string, Seat>, now: number): void {
    for (const seat of idx.values()) {
      seat.room.mark?.(seat.sessionId, this.#memberOf.has(seat.playerId));
      if (seat.disconnected) {
        // ข้อความที่ส่งตอนหลุดอาจหาย: ต่อกลับมาแล้วส่งก้อนล่าสุดใหม่เสมอ (แม้ไม่มีปาร์ตี้แล้ว)
        if (this.#sentParty.has(seat.playerId)) this.#sentParty.set(seat.playerId, "?");
        if (this.#sentInvites.has(seat.playerId)) this.#sentInvites.set(seat.playerId, "?");
        continue;
      }
      const party = this.#partyOf(seat.playerId);
      const view = party ? this.#view(party, idx, now) : null;
      const body = JSON.stringify(view);
      const key = `${seat.sessionId}|${body}`;
      const sent = this.#sentParty.get(seat.playerId);
      // ไม่มีปาร์ตี้และไม่เคยส่ง = เครื่องผู้เล่นเริ่มที่ไม่มีปาร์ตี้อยู่แล้ว ไม่ต้องส่ง
      if (sent !== key && (view || sent !== undefined)) {
        seat.room.send(seat.sessionId, S2C.party, { party: view });
        this.#sentParty.set(seat.playerId, key);
      }
      const invites = this.#inviteViews(seat.playerId, idx);
      const ibody = JSON.stringify(invites);
      const ikey = `${seat.sessionId}|${ibody}`;
      const isent = this.#sentInvites.get(seat.playerId);
      if (isent !== ikey && (invites.length > 0 || isent !== undefined)) {
        seat.room.send(seat.sessionId, S2C.partyInvites, { invites });
        this.#sentInvites.set(seat.playerId, ikey);
      }
    }
  }

  #view(party: Party, idx: Map<string, Seat>, now: number): PartyView {
    return {
      partyId: party.id,
      leaderId: party.leaderId,
      max: PARTY.maxMembers,
      rules: { ...party.rules },
      listing: party.listing,
      members: this.#ordered(party).map((m) => {
        const seat = idx.get(m.playerId);
        return {
          playerId: m.playerId,
          ...m.last,
          online: seat ? !seat.disconnected : this.#online(m, now),
          ...(this.#longOffline(m, now) && { longOffline: true as const }),
          leader: m.playerId === party.leaderId,
          following: m.following,
          joinedAt: m.joinedAt,
        };
      }),
      pending: [...this.#invites.values()]
        .filter((i) => !i.ask && (i.partyId === party.id || (i.partyId === null && party.members.has(i.fromId))))
        .map((i) => ({ inviteId: i.id, name: i.toName, expiresAt: i.expiresAt })),
    };
  }

  #inviteViews(playerId: string, idx: Map<string, Seat>): PartyInviteView[] {
    const out: PartyInviteView[] = [];
    for (const inv of this.#invites.values()) {
      if (this.#answerer(inv) !== playerId) continue;
      const party = inv.partyId ? this.#parties.get(inv.partyId) : this.#partyOf(inv.fromId);
      const from = idx.get(inv.fromId);
      const fromMember = party?.members.get(inv.fromId);
      const fromAvatar = from?.avatar ?? fromMember?.last.avatar;
      out.push({
        inviteId: inv.id,
        ...(inv.ask ? { ask: true as const } : {}),
        fromId: inv.fromId,
        fromName: inv.fromName,
        fromLevel: from?.level ?? fromMember?.last.level ?? 1,
        ...(fromAvatar ? { fromAvatar } : {}),
        mapId: from?.mapId ?? fromMember?.last.mapId ?? "",
        members: party ? this.#ordered(party).map((m) => m.name) : [inv.fromName],
        max: PARTY.maxMembers,
        rules: party ? { ...party.rules } : { exp: PARTY.exp.defaultMode, loot: PARTY.loot.defaultMode, version: 1 },
        expiresAt: inv.expiresAt,
      });
    }
    return out;
  }

  /** ส่งเหตุการณ์สั้นให้ผู้เล่นที่ออนไลน์ (except = ไม่ส่งให้คนนี้) */
  #tell(ids: readonly string[], event: PartyEvent, except?: string): void {
    const idx = this.#index();
    for (const id of ids) {
      if (id === except) continue;
      const seat = idx.get(id);
      if (seat && !seat.disconnected) seat.room.send(seat.sessionId, S2C.partyEvent, event);
    }
  }

  // ---------- ภายใน: ตัวช่วย ----------

  #blocked(a: string, b: string): boolean {
    return !!this.#blocks && (this.#blocks.isBlocked(a, b) || this.#blocks.isBlocked(b, a));
  }

  #partyOf(playerId: string): Party | undefined {
    const id = this.#memberOf.get(playerId);
    return id ? this.#parties.get(id) : undefined;
  }

  #ids(party: Party): string[] {
    return [...party.members.keys()];
  }

  #ordered(party: Pick<Party, "members">): Member[] {
    return [...party.members.values()].sort((a, b) => a.joinedAt - b.joinedAt);
  }

  #memoryOf(playerId: string): Map<string, PartyResult> {
    let m = this.#requests.get(playerId);
    if (!m) this.#requests.set(playerId, (m = new Map()));
    return m;
  }

  #seatIn(room: PartyRoomLink, sessionId: string): Seat | undefined {
    for (const s of room.seats()) if (s.sessionId === sessionId) return { ...s, room, mapId: room.mapId() };
    return undefined;
  }

  /** ที่นั่งของทุกคนในทุกห้อง · ตัวละครเดียวอยู่ได้ห้องเดียว (ทะเบียนที่นั่ง) ถ้าเจอสองห้องให้ห้องที่เชื่อมต่ออยู่ */
  #index(): Map<string, Seat> {
    const idx = new Map<string, Seat>();
    for (const room of this.#rooms) {
      const mapId = room.mapId();
      for (const s of room.seats()) {
        if (!s.playerId) continue;
        const held = idx.get(s.playerId);
        if (held && !held.disconnected) continue;
        idx.set(s.playerId, { ...s, room, mapId });
      }
    }
    return idx;
  }
}

let shared: PartyService | null = null;

/** บริการตัวเดียวของทั้งเซิร์ฟเวอร์ ทุกห้องต้องใช้ตัวเดียวกัน */
export function getPartyService(): PartyService {
  shared ??= new PartyService();
  return shared;
}

/** ทดสอบเท่านั้น: เริ่มบริการใหม่ */
export function resetPartyService(next: PartyService = new PartyService({ autoPump: false })): PartyService {
  shared?.stop();
  shared = next;
  return shared;
}

import { guildProfileOf } from "../guild/guild-service.ts";
// เพื่อน คำขอเป็นเพื่อน และโปรไฟล์ (G11.16 G11.17 G11.19 G11.21) · เจ้าของไฟล์: แชมป์ ทีม E (16 ธ.ค. 2026)
// ห้องแมพลงทะเบียนผ่าน ../party/party-room.ts (ตะขอเดียวกับปาร์ตี้ ห้องไม่ต้องแก้เพิ่ม) · บริการเห็นที่นั่งทุกห้อง จึงรู้ว่าใครออนไลน์อยู่แมพไหน
// บันทึกถาวร: FriendLedger (getServices().friends · ฐานข้อมูลรุ่น 11) · ในหน่วยความจำ: ความสัมพันธ์ของคนที่ออนไลน์ ชื่อ/เลเวลของคนออฟไลน์ เวลาเห็นล่าสุด
// สิทธิ์เห็น (G11.18 G11.19): พื้นที่ของเพื่อนส่งเฉพาะเพื่อนที่ออนไลน์และไม่บล็อกกัน · เซิร์ฟเวอร์และช่องยังไม่มีระบบ ไม่ส่ง (เครื่องผู้เล่นซ่อน)
//   โปรไฟล์ (G11.16): ทุกคนเห็นชื่อ เลเวล ความสัมพันธ์ · คนที่บล็อกเราไม่ส่งออนไลน์และปาร์ตี้ · พื้นที่เฉพาะเพื่อน
// บล็อก (G11.5 ทีม ค): ถามผ่าน BlockLookup (setBlockLookup) · บริการกลาง (getSocialService) ถามแชต getChatService() (G11.39) · เทสต์ไม่ส่ง = ไม่มีใครบล็อกใคร
import { S2C, type FriendAction, type FriendEvent, type FriendFailReason, type FriendRequestView, type FriendResult, type FriendsSnapshot, type FriendView, type EquippedItem, type ProfileFailReason, type ProfileGear, type ProfileResult, type ProfileView } from "@upclass/shared";
import { FRIENDS } from "@upclass/shared/data/friends.ts";
import { isFriendAction } from "@upclass/shared/rules/friends.ts";
import { getPartyService, nameKey, type PartyRoomLink, type SeatView } from "../party/party-service.ts";
import { getServices } from "../services.ts";
import { getChatService } from "../chat/chat-service.ts";
import type { FriendGraph, FriendLedger, PlayerCard } from "./friend-ledger.ts";

/** การบล็อกแชต (G11.5 ทีม ค) · isBlocked(เจ้าของรายการ, คนที่ถูกบล็อก) */
export interface BlockLookup {
  isBlocked(ownerId: string, targetId: string): boolean;
}

export interface SocialServiceOptions {
  /** ไม่ส่ง = getServices().friends (ไม่มี = เพื่อนใช้ไม่ได้) */
  ledger?: () => FriendLedger | undefined;
  now?: () => number;
  /** ส่งรายชื่อเองทุก FRIENDS.syncMs (ปิดในทดสอบ แล้วเรียก pump เอง) */
  autoPump?: boolean;
  blocks?: BlockLookup;
  /** ขนาดปาร์ตี้ของผู้เล่น (โปรไฟล์) · ไม่ส่ง = ถามบริการปาร์ตี้ */
  partyOf?(playerId: string): { size: number; max: number } | null;
  /** (G11.62) มีปาร์ตี้หรือไม่ (รายชื่อเพื่อน) · ไม่ส่ง = ถามบริการปาร์ตี้กลาง */
  inParty?(playerId: string): boolean;
  /** (G11.129) ของที่สวมที่บันทึกไว้ · ไม่ส่ง = ถามบริการสวมใส่กลาง (getServices().equipment) */
  equippedOf?(playerId: string): Promise<readonly EquippedItem[] | undefined>;
}

interface Presence {
  playerId: string;
  name: string;
  level: number;
  jobLevel: number;
  mapId: string;
  room: PartyRoomLink;
  sessionId: string;
  avatar?: string;
}

/** (G11.56) ขอเป็นเพื่อนแล้วยกเลิกแล้วขอใหม่กับคนเดิม: เด้งบอกอีกฝ่ายไม่ถี่กว่านี้ (รายชื่อคำขอยังตรงเสมอ) */
export const REQUEST_NOTE_MS = 5 * 60_000;
const MAX_REQUEST_ID = 64;
const MAX_TARGET_ID = 128;

/** (G11.61) ส่งหน้าตาเฉพาะเมื่อรู้ */
const lookOf = (p: { avatar?: string }): { avatar?: string } => (p.avatar ? { avatar: p.avatar } : {});
/** (G11.129) ของที่สวมเท่าที่คนอื่นเห็นได้: คัดทีละช่องข้อมูล ของใหม่ใน EquippedItem จึงไม่หลุดออกไปเอง */
export function profileGear(equipped: readonly EquippedItem[]): ProfileGear[] {
  return equipped
    .filter((e) => !e.slot.startsWith("fashion-"))
    .map((e) => ({
      slot: e.slot,
      itemTypeId: e.itemTypeId,
      ...(e.quality ? { quality: { grade: e.quality.grade, options: e.quality.options.map((o) => ({ id: o.id, value: o.value })) } } : {}),
      ...(e.forgeLevel ? { forgeLevel: e.forgeLevel } : {}),
    }));
}
const fieldOf = (raw: unknown, key: string): unknown => (typeof raw === "object" && raw !== null ? (raw as Record<string, unknown>)[key] : undefined);
const requestIdOf = (raw: unknown): string | undefined => {
  const id = fieldOf(raw, "requestId");
  return typeof id === "string" && id.length > 0 && id.length <= MAX_REQUEST_ID ? id : undefined;
};

type Target = { ok: true; playerId: string; name: string } | { ok: false; reason: "bad-request" | "not-found" | "ambiguous" };

export class SocialService {
  readonly #rooms = new Set<PartyRoomLink>();
  readonly #ledger: () => FriendLedger | undefined;
  readonly #now: () => number;
  readonly #autoPump: boolean;
  readonly #partyOf: (playerId: string) => { size: number; max: number } | null;
  readonly #inParty: (playerId: string) => boolean;
  readonly #equippedOf: (playerId: string) => Promise<readonly EquippedItem[] | undefined>;
  #blocks: BlockLookup | undefined;
  #timer: ReturnType<typeof setInterval> | undefined;

  /** ความสัมพันธ์ของคนที่ออนไลน์ (โหลดตอนเห็นครั้งแรก · โหลดใหม่หลังคำสั่งที่เปลี่ยน) */
  readonly #graphs = new Map<string, FriendGraph>();
  readonly #gen = new Map<string, number>();
  readonly #loading = new Map<string, Promise<FriendGraph | undefined>>();
  /** ชื่อ เลเวล เวลาบันทึกล่าสุดของคนที่ไม่อยู่ในห้อง */
  readonly #cards = new Map<string, PlayerCard>();
  readonly #cardWait = new Set<string>();
  /** ถามบันทึกแล้วไม่มีตัวละครนี้ (ข้ามในรายชื่อ ไม่รอ) */
  readonly #unknown = new Set<string>();
  /** (G1.28) ตัวละครที่ถูกลบตั้งแต่เปิดเซิร์ฟเวอร์ (forgetPlayer) · ผลโหลดที่มาทีหลังกรองตัวนี้ออกเสมอ */
  readonly #gone = new Set<string>();
  /** ที่นั่งที่เห็นในรอบล่าสุด (เชื่อมต่ออยู่) */
  #present = new Map<string, Presence>();
  /** หายจากห้อง (ย้ายแมพ/หลุด) ยังนับออนไลน์จนครบ travelGraceMs */
  readonly #away = new Map<string, { at: number; last: Presence }>();
  /** เห็นล่าสุดเมื่อ (ตั้งแต่เปิดเซิร์ฟเวอร์) */
  readonly #lastSeen = new Map<string, number>();
  /** ส่งล่าสุดต่อผู้เล่น: sessionId + เนื้อหา */
  readonly #sent = new Map<string, string>();
  /** คำขอที่กำลังทำหรือเพิ่งทำของคนที่ออนไลน์ (กันส่งพร้อมกัน) · ผลถาวรอยู่ในตัวบันทึก ลบเมื่อออฟไลน์ */
  readonly #requests = new Map<string, Map<string, Promise<FriendResult>>>();
  readonly #profileTimes = new Map<string, number[]>();
  /** (G11.56) ผู้ขอ + คนที่ถูกขอ → เด้งบอกล่าสุดเมื่อไร */
  readonly #notedAt = new Map<string, number>();

  constructor(options: SocialServiceOptions = {}) {
    this.#ledger = options.ledger ?? (() => getServices().friends);
    this.#now = options.now ?? Date.now;
    this.#autoPump = options.autoPump ?? true;
    this.#blocks = options.blocks;
    this.#partyOf =
      options.partyOf ??
      ((id) => getPartyService().sizeOf(id));
    this.#inParty = options.inParty ?? ((id) => getPartyService().partyIdOf(id) !== undefined);
    this.#equippedOf = options.equippedOf ?? (async (id) => getServices().equipment?.getEquipped(id));
  }

  // ---------- ห้องลงทะเบียน ----------

  addRoom(room: PartyRoomLink): void {
    this.#rooms.add(room);
    if (this.#autoPump && !this.#timer) {
      this.#timer = setInterval(() => {
        try {
          this.pump();
        } catch (err) {
          console.error("[friends] ส่งรายชื่อเพื่อนไม่สำเร็จ", err);
        }
      }, FRIENDS.syncMs);
      this.#timer.unref?.();
    }
  }

  removeRoom(room: PartyRoomLink): void {
    this.#rooms.delete(room);
    if (this.#rooms.size === 0 && this.#timer) {
      clearInterval(this.#timer);
      this.#timer = undefined;
    }
  }

  stop(): void {
    if (this.#timer) clearInterval(this.#timer);
    this.#timer = undefined;
  }

  /**
   * (G1.28 แชมป์ ทีม H 23 ธ.ค. 2026) ตัวละครถูกลบ: auth/character-entry.ts เรียกหลังลบสำเร็จเท่านั้น
   * ลืมทุกอย่างของตัวนี้ในหน่วยความจำ แล้วโหลดรายชื่อของคนที่มีตัวนี้ (เพื่อน คำขอเข้า คำขอออก) และคนที่กำลังโหลดอยู่ใหม่จากบันทึก
   * คนออนไลน์จึงได้รายชื่อใหม่ในรอบส่งถัดไปโดยไม่ต้องเข้าเกมใหม่ · ขอเป็นเพื่อนหรือดูโปรไฟล์ด้วยรหัสนี้ = not-found
   * ผลโหลดรายชื่อหรือชื่อที่ค้างอยู่ตอนเรียกไม่ทำให้ตัวนี้กลับมา (#gone) · เสร็จเมื่อโหลดใหม่ครบ
   */
  forgetPlayer(playerId: string): Promise<void> {
    this.#gone.add(playerId);
    this.#unknown.add(playerId);
    for (const memory of [this.#cards, this.#away, this.#lastSeen, this.#sent, this.#requests, this.#graphs, this.#profileTimes, this.#present] as Map<string, unknown>[]) {
      memory.delete(playerId);
    }
    const viewers = new Set(this.#loading.keys());
    for (const [viewer, graph] of this.#graphs) {
      if (this.#names(graph, playerId)) {
        viewers.add(viewer);
        this.#graphs.set(viewer, this.#withoutGone(graph));
      }
    }
    viewers.delete(playerId);
    return Promise.all([...viewers].map((viewer) => this.#load(viewer))).then(() => {
      for (const viewer of viewers) this.#push(viewer);
    });
  }

  /** (G1.48) ตัวละครที่ไม่ได้อยู่ในเกมได้ชื่อใหม่: เพื่อนเห็นชื่อใหม่ในรอบส่งถัดไป (คนที่อยู่ในเกมอ่านชื่อจากห้องอยู่แล้ว) */
  renamePlayer(playerId: string, name: string): void {
    const card = this.#cards.get(playerId);
    if (card) this.#cards.set(playerId, { ...card, name });
    const away = this.#away.get(playerId);
    if (away) this.#away.set(playerId, { ...away, last: { ...away.last, name } });
  }

  /** (G11.5 ทีม ค) ต่อรายการบล็อก · ไม่ต่อ = ไม่มีใครบล็อกใคร */
  setBlockLookup(blocks: BlockLookup | undefined): void {
    this.#blocks = blocks;
  }

  // ---------- อ่านสถานะ (ทดสอบ) ----------

  /** รายชื่อที่ผู้เล่นนี้จะเห็นตอนนี้ (ยังไม่โหลด = undefined) */
  snapshotOf(playerId: string): FriendsSnapshot | undefined {
    const graph = this.#graphs.get(playerId);
    return graph ? this.#snapshot(playerId, graph) : undefined;
  }

  // ---------- รอบส่ง ----------

  /**
   * ดูที่นั่งทุกห้อง → ใครออนไลน์อยู่แมพไหน · โหลดความสัมพันธ์ของคนที่เพิ่งเข้า · ส่ง S2C.friends เมื่อเนื้อหาหรือที่นั่งเปลี่ยน
   * คืน Promise ที่เสร็จเมื่อโหลดข้อมูลที่ขาดเสร็จ (ทดสอบ await แล้ว pump อีกรอบ)
   */
  pump(): Promise<void> {
    const now = this.#now();
    const next = new Map<string, Presence>();
    for (const room of this.#rooms) {
      const mapId = room.mapId();
      for (const s of room.seats()) {
        if (!s.playerId || s.disconnected) continue;
        next.set(s.playerId, this.#presence(s, room, mapId));
      }
    }
    for (const [id, last] of this.#present) {
      if (!next.has(id) && !this.#away.has(id)) this.#away.set(id, { at: now, last });
    }
    for (const id of next.keys()) this.#away.delete(id);
    for (const [id, away] of this.#away) {
      if (now - away.at < FRIENDS.travelGraceMs) continue;
      this.#away.delete(id);
      this.#lastSeen.set(id, away.at);
      this.#cards.set(id, { playerId: id, name: away.last.name, level: away.last.level, lastActiveAt: away.at, ...lookOf(away.last) });
      this.#graphs.delete(id);
      this.#sent.delete(id);
      // ผลคำขอที่จำไว้: ส่งรหัสเดิมซ้ำหลังจากนี้อ่านจากตัวบันทึก (friend_results) แทน
      this.#requests.delete(id);
    }
    this.#present = next;

    // ส่งเฉพาะคนที่ข้อมูลครบ (รายชื่อไม่ขึ้นทีละครึ่ง) · คนที่เพิ่งเข้า: โหลดความสัมพันธ์ → ชื่อคนออฟไลน์ → ส่ง
    for (const id of next.keys()) this.#push(id);
    const loads: Promise<unknown>[] = [];
    for (const id of next.keys()) if (!this.#graphs.has(id) && !this.#loading.has(id)) loads.push(this.#load(id));
    return Promise.all(loads)
      .then(() => this.#fetchCards())
      .then(() => {
        for (const id of this.#present.keys()) this.#push(id);
      });
  }

  // ---------- คำขอจากผู้เล่น ----------

  /** C2S.friend · ผู้ส่ง = ที่นั่ง sessionId ในห้องนั้น · ไม่มี requestId ที่ใช้ได้ = ไม่ตอบ */
  handleFriend(room: PartyRoomLink, sessionId: string, raw: unknown): Promise<void> {
    const seat = this.#seat(room, sessionId);
    const requestId = requestIdOf(raw);
    if (!seat || !requestId) return Promise.resolve();
    let memo = this.#requests.get(seat.playerId);
    if (!memo) this.#requests.set(seat.playerId, (memo = new Map()));
    let result = memo.get(requestId);
    if (!result) {
      result = this.#decide(seat, requestId, raw).catch((err): FriendResult => {
        console.error("[friends] คำขอไม่สำเร็จ", err);
        memo.delete(requestId);
        return { requestId, action: isFriendAction(fieldOf(raw, "action")) ? (fieldOf(raw, "action") as FriendAction) : "request", ok: false, reason: "unavailable-service" };
      });
      memo.set(requestId, result);
      while (memo.size > FRIENDS.requestMemory) memo.delete(memo.keys().next().value!);
    }
    return result.then((r) => room.send(sessionId, S2C.friendResult, r));
  }

  /** C2S.profile · ดูโปรไฟล์ (อ่านอย่างเดียว ไม่ต้องจำผล) */
  handleProfile(room: PartyRoomLink, sessionId: string, raw: unknown): Promise<void> {
    const seat = this.#seat(room, sessionId);
    const requestId = requestIdOf(raw);
    if (!seat || !requestId) return Promise.resolve();
    return this.#profile(seat, requestId, raw)
      .catch((err): ProfileResult => {
        console.error("[friends] โปรไฟล์ไม่สำเร็จ", err);
        return { requestId, ok: false, reason: "unavailable-service" };
      })
      .then((r) => room.send(sessionId, S2C.profileResult, r));
  }

  // ---------- ภายใน ----------

  #presence(s: SeatView, room: PartyRoomLink, mapId: string): Presence {
    return { playerId: s.playerId, name: s.name, level: s.level, jobLevel: s.jobLevel, mapId, room, sessionId: s.sessionId, ...lookOf(s) };
  }

  #seat(room: PartyRoomLink, sessionId: string): Presence | undefined {
    for (const s of room.seats()) if (s.sessionId === sessionId && s.playerId && !s.disconnected) return this.#presence(s, room, room.mapId());
    return undefined;
  }

  /** ออนไลน์ (รวมช่วงเดินทาง) → ที่นั่งล่าสุด */
  #online(playerId: string): Presence | undefined {
    return this.#present.get(playerId) ?? this.#away.get(playerId)?.last;
  }

  #blocked(owner: string, target: string): boolean {
    return this.#blocks?.isBlocked(owner, target) ?? false;
  }

  #load(playerId: string): Promise<FriendGraph | undefined> {
    const ledger = this.#ledger();
    if (!ledger) return Promise.resolve(undefined);
    const gen = (this.#gen.get(playerId) ?? 0) + 1;
    this.#gen.set(playerId, gen);
    const p = ledger.friendGraph(playerId).then(
      (graph) => {
        if (this.#gen.get(playerId) === gen && !this.#gone.has(playerId)) this.#graphs.set(playerId, this.#withoutGone(graph));
        return this.#graphs.get(playerId);
      },
      (err) => {
        console.error("[friends] โหลดรายชื่อไม่สำเร็จ", err);
        return undefined;
      },
    );
    this.#loading.set(playerId, p);
    return p.finally(() => {
      if (this.#loading.get(playerId) === p) this.#loading.delete(playerId);
    });
  }

  async #graphOf(playerId: string): Promise<FriendGraph | undefined> {
    return this.#graphs.get(playerId) ?? this.#loading.get(playerId) ?? this.#load(playerId);
  }

  /** ชื่อ/เลเวลของคนในความสัมพันธ์ที่ไม่ได้ออนไลน์และยังไม่รู้ */
  #fetchCards(): Promise<void> {
    const ledger = this.#ledger();
    if (!ledger) return Promise.resolve();
    const want = new Set<string>();
    for (const graph of this.#graphs.values()) {
      for (const id of [...graph.friends.map((f) => f.friendId), ...graph.incoming.map((r) => r.playerId), ...graph.outgoing.map((r) => r.playerId)]) {
        if (!this.#online(id) && !this.#cards.has(id) && !this.#cardWait.has(id) && !this.#unknown.has(id)) want.add(id);
      }
    }
    if (want.size === 0) return Promise.resolve();
    for (const id of want) this.#cardWait.add(id);
    return ledger
      .playerCards([...want])
      .then((cards) => {
        for (const c of cards) if (!this.#cards.has(c.playerId) && !this.#gone.has(c.playerId)) this.#cards.set(c.playerId, c);
        for (const id of want) if (!this.#cards.has(id)) this.#unknown.add(id);
      })
      .catch((err) => console.error("[friends] โหลดชื่อเพื่อนไม่สำเร็จ", err))
      .finally(() => {
        for (const id of want) this.#cardWait.delete(id);
      });
  }

  /** (G1.28) รายชื่อนี้มีตัวละครนี้ไหม (เพื่อน คำขอเข้า คำขอออก) */
  #names(graph: FriendGraph, playerId: string): boolean {
    return graph.friends.some((f) => f.friendId === playerId) || graph.incoming.some((r) => r.playerId === playerId) || graph.outgoing.some((r) => r.playerId === playerId);
  }

  /** (G1.28) ตัดตัวละครที่ถูกลบออกจากรายชื่อ (ไม่มีใครถูกลบ = รายชื่อเดิม) */
  #withoutGone(graph: FriendGraph): FriendGraph {
    if (this.#gone.size === 0) return graph;
    const keep = (id: string) => !this.#gone.has(id);
    return { friends: graph.friends.filter((f) => keep(f.friendId)), incoming: graph.incoming.filter((r) => keep(r.playerId)), outgoing: graph.outgoing.filter((r) => keep(r.playerId)) };
  }

  #who(playerId: string): { name: string; level: number; avatar?: string } | undefined {
    const on = this.#online(playerId);
    if (on) return { name: on.name, level: on.level, ...lookOf(on) };
    const card = this.#cards.get(playerId);
    return card ? { name: card.name, level: card.level, ...lookOf(card) } : undefined;
  }

  #snapshot(viewer: string, graph: FriendGraph): FriendsSnapshot {
    const friends: FriendView[] = [];
    for (const f of graph.friends) {
      const who = this.#who(f.friendId);
      if (!who) continue;
      const on = this.#online(f.friendId);
      const view: FriendView = { playerId: f.friendId, name: who.name, level: who.level, ...lookOf(who), online: on !== undefined, favorite: f.favorite, since: f.since };
      if (on) {
        if (!this.#blocked(viewer, f.friendId) && !this.#blocked(f.friendId, viewer)) {
          view.mapId = on.mapId;
          if (this.#inParty(f.friendId)) view.inParty = true;
        }
      } else {
        const seen = this.#lastSeen.get(f.friendId) ?? this.#cards.get(f.friendId)?.lastActiveAt;
        if (seen) view.lastSeenAt = seen;
      }
      friends.push(view);
    }
    const req = (list: FriendGraph["incoming"]): FriendRequestView[] =>
      list.flatMap((r) => {
        const who = this.#who(r.playerId);
        return who ? [{ playerId: r.playerId, name: who.name, level: who.level, ...lookOf(who), at: r.at }] : [];
      });
    return { friends, incoming: req(graph.incoming), outgoing: req(graph.outgoing), maxFriends: FRIENDS.maxFriends };
  }

  /** ทุกคนในความสัมพันธ์รู้ชื่อแล้ว (หรือรู้ว่าไม่มีตัวละคร) */
  #ready(graph: FriendGraph): boolean {
    for (const id of [...graph.friends.map((f) => f.friendId), ...graph.incoming.map((r) => r.playerId), ...graph.outgoing.map((r) => r.playerId)]) {
      if (!this.#who(id) && !this.#unknown.has(id)) return false;
    }
    return true;
  }

  /** ส่งรายชื่อเมื่อเนื้อหาหรือที่นั่งเปลี่ยน (ข้อมูลยังไม่ครบ = รอรอบหน้า) */
  #push(playerId: string): void {
    const seat = this.#present.get(playerId);
    const graph = this.#graphs.get(playerId);
    if (!seat || !graph || !this.#ready(graph)) return;
    const snap = this.#snapshot(playerId, graph);
    const key = `${seat.room.roomId}|${seat.sessionId}\n${JSON.stringify(snap)}`;
    if (this.#sent.get(playerId) === key) return;
    this.#sent.set(playerId, key);
    seat.room.send(seat.sessionId, S2C.friends, snap);
  }

  #sendTo(playerId: string, type: string, payload: unknown): void {
    const seat = this.#present.get(playerId);
    if (seat) seat.room.send(seat.sessionId, type, payload);
  }

  async #target(raw: unknown, ledger: FriendLedger | undefined): Promise<Target> {
    const id = fieldOf(raw, "targetId");
    const name = fieldOf(raw, "targetName");
    if (typeof id === "string" && id.length > 0 && id.length <= MAX_TARGET_ID) {
      if (this.#gone.has(id)) return { ok: false, reason: "not-found" };
      const on = this.#online(id);
      if (on) return { ok: true, playerId: id, name: on.name };
      const card = this.#cards.get(id) ?? (ledger ? (await ledger.playerCards([id]))[0] : undefined);
      if (!card || this.#gone.has(id)) return { ok: false, reason: "not-found" };
      this.#cards.set(id, card);
      return { ok: true, playerId: id, name: card.name };
    }
    if (typeof name === "string" && name.trim().length > 0 && [...name.trim()].length <= FRIENDS.nameMaxLength) {
      const key = nameKey(name);
      const here = [...this.#present.values()].filter((p) => nameKey(p.name) === key);
      if (here.length === 1) return { ok: true, playerId: here[0]!.playerId, name: here[0]!.name };
      const found = ledger ? await ledger.findPlayerByName(name) : undefined;
      if (found === "ambiguous" || here.length > 1) return { ok: false, reason: "ambiguous" };
      if (!found) return { ok: false, reason: "not-found" };
      return this.#target({ targetId: found.playerId }, ledger);
    }
    return { ok: false, reason: "bad-request" };
  }

  async #decide(seat: Presence, requestId: string, raw: unknown): Promise<FriendResult> {
    const action = fieldOf(raw, "action");
    if (!isFriendAction(action)) return { requestId, action: "request", ok: false, reason: "bad-request" };
    const fail = (reason: FriendFailReason, target?: { playerId: string; name: string }): FriendResult => ({
      requestId,
      action,
      ok: false,
      reason,
      ...(target ? { targetId: target.playerId, name: target.name } : {}),
    });
    const on = fieldOf(raw, "on");
    if (action === "favorite" && on !== undefined && typeof on !== "boolean") return fail("bad-request");
    const ledger = this.#ledger();
    if (!ledger) return fail("unavailable-service");
    const target = await this.#target(raw, ledger);
    if (!target.ok) return fail(target.reason);
    if (target.playerId === seat.playerId) return fail("self", target);
    const blocked = this.#blocked(seat.playerId, target.playerId) || this.#blocked(target.playerId, seat.playerId);
    const step = await ledger.commitFriend({
      requestId,
      playerId: seat.playerId,
      targetId: target.playerId,
      action,
      on: typeof on === "boolean" ? on : true,
      blocked,
      now: this.#now(),
    });
    if (!step.ok) return fail(step.reason, target);
    if (step.ops.length > 0) {
      await Promise.all([seat.playerId, target.playerId].filter((id) => this.#graphs.has(id) || this.#present.has(id)).map((id) => this.#load(id)));
      await this.#fetchCards();
      this.#push(seat.playerId);
      this.#push(target.playerId);
      const event: FriendEvent | undefined =
        step.outcome === "sent" ? { kind: "request-in", playerId: seat.playerId, name: seat.name } : step.outcome === "friends" ? { kind: "accepted", playerId: seat.playerId, name: seat.name } : undefined;
      if (event && (event.kind !== "request-in" || this.#noteRequest(seat.playerId, target.playerId))) this.#sendTo(target.playerId, S2C.friendEvent, event);
    }
    return { requestId, action, ok: true, outcome: step.outcome, targetId: target.playerId, name: target.name };
  }

  /** true = บอกได้ (ยังไม่ได้บอกเรื่องคู่นี้ใน REQUEST_NOTE_MS) */
  #noteRequest(fromId: string, toId: string): boolean {
    const now = this.#now();
    for (const [pair, at] of this.#notedAt) if (now - at >= REQUEST_NOTE_MS) this.#notedAt.delete(pair);
    const pair = `${fromId}\n${toId}`;
    if (this.#notedAt.has(pair)) return false;
    this.#notedAt.set(pair, now);
    return true;
  }

  async #profile(seat: Presence, requestId: string, raw: unknown): Promise<ProfileResult> {
    const fail = (reason: ProfileFailReason): ProfileResult => ({ requestId, ok: false, reason });
    const now = this.#now();
    const times = (this.#profileTimes.get(seat.playerId) ?? []).filter((t) => now - t < FRIENDS.profileWindowMs);
    if (times.length >= FRIENDS.profilePerWindow) {
      this.#profileTimes.set(seat.playerId, times);
      return fail("too-fast");
    }
    times.push(now);
    this.#profileTimes.set(seat.playerId, times);
    const ledger = this.#ledger();
    const target = await this.#target(raw, ledger);
    if (!target.ok) return fail(target.reason === "bad-request" ? "bad-request" : target.reason);
    const id = target.playerId;
    const graph = id === seat.playerId ? undefined : await this.#graphOf(seat.playerId);
    const relation: ProfileView["relation"] =
      id === seat.playerId
        ? "self"
        : graph?.friends.some((f) => f.friendId === id)
          ? "friend"
          : graph?.incoming.some((r) => r.playerId === id)
            ? "incoming"
            : graph?.outgoing.some((r) => r.playerId === id)
              ? "outgoing"
              : "none";
    const on = this.#online(id);
    const who: { name: string; level: number; avatar?: string } = this.#who(id) ?? { name: target.name, level: 1 };
    const hidden = id !== seat.playerId && this.#blocked(id, seat.playerId);
    const anyBlock = hidden || this.#blocked(seat.playerId, id);
    const profile: ProfileView = { playerId: id, name: who.name, level: who.level, ...lookOf(who), guild: hidden ? null : guildProfileOf(id), relation };
    if (on) profile.jobLevel = on.jobLevel;
    if (!hidden) {
      profile.online = on !== undefined;
      profile.party = on ? this.#partyOf(id) : null;
    }
    if (on && (relation === "friend" || relation === "self") && !anyBlock) profile.mapId = on.mapId;
    if (!hidden) {
      // สวมและถอดบันทึกทันที ของที่บันทึกจึงตรงกับที่สวมอยู่ทั้งคนออนไลน์และออฟไลน์ · อ่านไม่ได้ = โปรไฟล์ยังเปิดได้ ไม่มีช่องอุปกรณ์
      const worn = await this.#equippedOf(id).catch((err) => void console.error("[friends] อ่านของที่สวมไม่สำเร็จ", err));
      if (worn) profile.gear = profileGear(worn);
    }
    return { requestId, ok: true, profile };
  }
}

let shared: SocialService | undefined;

/** (G11.39) บล็อกของแชต (บันทึกถาวรในตาราง chat_blocks) · อ่านบริการแชตทุกครั้ง เพราะเทสต์เปลี่ยนตัวได้ (resetChatService) */
export const LIVE_CHAT_BLOCKS: BlockLookup = { isBlocked: (owner, target) => getChatService().isBlocked(owner, target) };

/** บริการเดียวของเซิร์ฟเวอร์ (ทุกห้องใช้ร่วมกัน) */
export function getSocialService(): SocialService {
  return (shared ??= new SocialService({ blocks: LIVE_CHAT_BLOCKS }));
}

/** ทดสอบ: เปลี่ยนเป็นบริการใหม่ (ค่าเริ่มต้นไม่ส่งเอง) แล้วคืนตัวใหม่ */
export function resetSocialService(next: SocialService = new SocialService({ autoPump: false })): SocialService {
  shared?.stop();
  shared = next;
  return next;
}

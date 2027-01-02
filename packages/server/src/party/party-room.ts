import { GUILD_ACTION, addGuildRoom, handleGuildAction, removeGuildRoom } from "../guild/guild-service.ts";
// ตะขอปาร์ตี้ของห้องแมพ (G11.2) · เจ้าของไฟล์: แชมป์ ทีม E (16 ธ.ค. 2026)
// ห้องเรียก attachPartyRoom(this, ...) ใน onCreate และ detach() ใน onDispose เท่านั้น
// ตะขอนี้รับข้อความ C2S.party* (ห้องที่ไม่มีตัวรับข้อความจะตัดการเชื่อมต่อ จึงต้องรับทุกห้อง) และอ่านที่นั่งจากสถานะห้อง
// ไม่แตะ onJoin onLeave onDrop: บริการเห็นการเข้า ออก หลุด และย้ายแมพจาก state.players เอง
// (G11.16 G11.17 G11.19 · 16 ธ.ค.) ตะขอเดียวกันลงทะเบียนห้องกับบริการเพื่อนด้วย (C2S.friend C2S.profile) ห้องไม่ต้องแก้เพิ่ม
import { INTERACT } from "@upclass/shared/player-interaction.ts";
import { PlayerInteractions, interactionDefaults } from "../social/player-interaction.ts";
import { C2S, type PartyAction } from "@upclass/shared";
import type { PartyOf } from "@upclass/shared/rules/party.ts";
import { avatarOfPlayer } from "@upclass/shared/avatar.ts";
import { getPartyService, type PartyRoomLink, type PartyService, type SeatView } from "./party-service.ts";
import { getServices } from "../services.ts";
import { PARTY_SHARE, type PartyBonus } from "@upclass/shared/data/party.ts";
import { setCarryBonus } from "../persistence/carry-bonus.ts";
import { getSocialService, LIVE_CHAT_BLOCKS, type SocialService } from "../social/social-service.ts";

/** ผู้เล่นในสถานะห้อง (PlayerState ของ rooms/state.ts) ส่วนที่ปาร์ตี้อ่าน */
interface SeatState {
  id: string;
  appearance?: string;
  novice?: boolean;
  assassinTrial?: boolean;
  clericTrial?: boolean;
  archerTrial?: boolean;
  mageTrial?: boolean;
  gear?: { get(slot: string): string | undefined };
  name: string;
  level: number;
  jobLevel: number;
  hp: number;
  maxHp: number;
  disconnected: boolean;
  downAt: number;
  x: number;
  y: number;
  /** (G11.62) PlayerView.inParty */
  inParty?: boolean;
  /** (G11.85) PlayerView.guild */
  guild?: string;
}

/** ส่วนของห้อง Colyseus ที่ตะขอใช้ (FieldRoom และ TownRoom มีครบ) */
export interface PartyHostRoom {
  roomId: string;
  state: { mapId: string; players: { get(sessionId: string): SeatState | undefined; forEach(cb: (p: SeatState, sessionId: string) => void): void } };
  clients: { getById(sessionId: string): { send(type: string, payload: unknown): void } | undefined };
  onMessage(type: string, cb: (client: { sessionId: string }, message: unknown) => unknown): unknown;
}

export interface PartyRoomOptions {
  /** มานาของผู้เล่น (ห้องเก็บใน GrowthSeat ไม่อยู่ในสถานะ) · ไม่ส่ง = แสดง "—" */
  mpOf?(playerId: string): { mp: number; maxMp: number } | undefined;
  /** (G11.57) เพิ่งตีหรือโดนมอนตีใน 5 วินาที: เริ่มประลองไม่ได้ · ไม่ส่ง = ห้องไม่มีมอน */
  fightingOf?(playerId: string): boolean;
  /** (G17.77) ยืนพักหลังอัปเดต ผู้เล่นยังไม่กลับมา: ไม่ได้ส่วนแบ่งจากมอนที่ปาร์ตี้ล้ม · ไม่ส่ง = ไม่มีใครพัก */
  restingOf?(playerId: string): boolean;
  service?: PartyService;
  /** (G11.17) บริการเพื่อน · ไม่ส่ง = ตัวเดียวของเซิร์ฟเวอร์ */
  social?: SocialService;
}

export interface PartyRoomHandle {
  readonly link: PartyRoomLink;
  duelOf: PlayerInteractions["duelOf"];
  /** (G1.41) กำลังแลกของหรือประลองอยู่ (คำเชิญที่ยังไม่ตอบไม่นับ) */
  busyWith: PlayerInteractions["busyWith"];
  /**
   * ข้อมูลปาร์ตี้ตอนมอนตาย: สมาชิกที่มีสิทธิ์ = อยู่ห้องนี้และเชื่อมต่ออยู่
   * (G11.117) ส่ง at มาด้วย = ต้องอยู่ใกล้จุดที่มอนตาย (PARTY_SHARE.reach) หรือเป็นคนที่ตีมอนตัวนั้นเอง
   */
  killPartyOf(at?: { x: number; y: number; hitBy: { has(playerId: string): boolean } }): PartyOf;
  /** (G11.118) บัฟตามจำนวนสมาชิกที่ออนไลน์ */
  bonusOf(playerId: string): PartyBonus;
  /** (G18.73 step 2) ปาร์ตี้ของผู้เล่น (ไม่มี = undefined) · ใช้ตัดสินว่าใครได้รับเหตุการณ์ต่อสู้เสมอ */
  partyIdOf(playerId: string): string | undefined;
  detach(): void;
}

const MESSAGES: ReadonlyArray<[string, PartyAction]> = [
  [C2S.partyCreate, "create"],
  [C2S.partyInvite, "invite"],
  [C2S.partyAsk, "ask"],
  [C2S.partyAnswer, "answer"],
  [C2S.partyLeave, "leave"],
  [C2S.partyKick, "kick"],
  [C2S.partyLead, "lead"],
  [C2S.partyFollow, "follow"],
  [C2S.partyRules, "rules"],
  [C2S.partyListing, "listing"],
];

export function attachPartyRoom(room: PartyHostRoom, options: PartyRoomOptions = {}): PartyRoomHandle {
  const service = options.service ?? getPartyService();
  const link: PartyRoomLink = {
    get roomId() {
      return room.roomId;
    },
    mapId: () => room.state.mapId,
    *seats(): Iterable<SeatView> {
      const out: SeatView[] = [];
      room.state.players.forEach((p, sessionId) => {
        out.push({ sessionId, ...(p.appearance ? { appearance:p.appearance } : {}), playerId: p.id, name: p.name, level: p.level, jobLevel: p.jobLevel, hp: p.hp, maxHp: p.maxHp, disconnected: p.disconnected, downAt: p.downAt, x: p.x, y: p.y, avatar: avatarOfPlayer(p) });
      });
      yield* out;
    },
    mp: (playerId) => options.mpOf?.(playerId),
    send: (sessionId, type, payload) => room.clients.getById(sessionId)?.send(type, payload),
    mark: (sessionId, inParty) => {
      const p = room.state.players.get(sessionId);
      if (p && p.inParty !== inParty) p.inParty = inParty;
    },
    tagGuild: (sessionId, guild) => {
      const p = room.state.players.get(sessionId);
      if (p && p.guild !== guild) p.guild = guild;
    },
  };
  for (const [type, action] of MESSAGES) {
    room.onMessage(type, (client, message) => {
      try {
        service.handle(action, link, client.sessionId, message);
      } catch (err) {
        console.error(`[party] ${action} ไม่สำเร็จ`, err);
      }
    });
  }
  room.onMessage(C2S.partyBrowse, (client) => service.browse(link, client.sessionId));
  service.useBlocks(LIVE_CHAT_BLOCKS);
  // (G11.63) ตัวหาบัญชีตัวเดียวกับรางวัลบอสสนาม (persistence/sqlite-backend.ts) · ไม่มีบัญชี = แต่ละตัวเป็นคนละคน
  service.useAccounts((playerId) => getServices().oak?.account(playerId) ?? playerId);
  setCarryBonus((playerId) => service.bonusOf(playerId).carryPct);
  service.addRoom(link);
  const social = options.social ?? getSocialService();
  room.onMessage(C2S.friend, (client, message) => {
    social.handleFriend(link, client.sessionId, message).catch((err) => console.error("[friends] friend ไม่สำเร็จ", err));
  });
  room.onMessage(C2S.profile, (client, message) => {
    social.handleProfile(link, client.sessionId, message).catch((err) => console.error("[friends] profile ไม่สำเร็จ", err));
  });
  social.addRoom(link);
  addGuildRoom(link);
  room.onMessage(GUILD_ACTION, (client, message) => handleGuildAction(link, client.sessionId, message));
  const interactions = new PlayerInteractions(link, { ...interactionDefaults, fighting: (playerId) => options.fightingOf?.(playerId) ?? false });
  room.onMessage(INTERACT, (client, message) => {
    interactions.handle(client.sessionId, message).catch(err => console.error("[interaction]", err));
  });
  return {
    link,
    duelOf: sid => interactions.duelOf(sid),
    busyWith: sid => interactions.busyWith(sid),
    killPartyOf(at) {
      const live = new Map<string, number>();
      room.state.players.forEach((p) => {
        if (p.disconnected || !p.id) return;
        if (at && options.restingOf?.(p.id)) return;
        if (at && !at.hitBy.has(p.id) && Math.hypot(p.x - at.x, p.y - at.y) > PARTY_SHARE.reach) return;
        live.set(p.id, p.level);
      });
      return service.killPartyOf((playerId) => live.has(playerId), (playerId) => live.get(playerId));
    },
    bonusOf: (playerId) => service.bonusOf(playerId),
    partyIdOf(playerId) {
      return service.partyIdOf(playerId);
    },
    detach() {
      service.removeRoom(link);
      interactions.dispose();
      social.removeRoom(link);
      removeGuildRoom(link);
    },
  };
}

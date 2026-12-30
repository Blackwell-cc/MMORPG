import {
  GUILD_ACTION,
  GUILD_RESULT,
  GUILD_STATE,
  guildCapacity,
  type GuildResult,
  type GuildSnapshot,
} from "@upclass/shared/guild.ts";
import { getServices } from "../services.ts";
import type { PartyRoomLink, SeatView } from "../party/party-service.ts";
import { getChatService } from "../chat/chat-service.ts";
import type { GuildStore } from "./guild-store.ts";

interface Online extends SeatView {
  room: PartyRoomLink;
}
const rooms = new Set<PartyRoomLink>();
const sent = new Map<string, string>();
const lastSeen = new Map<string, number>();
let timer: ReturnType<typeof setInterval> | undefined;
const seatKey = (s: Online) => `${s.room.roomId}:${s.sessionId}`;
function store(): GuildStore | undefined {
  try {
    return getServices().guilds;
  } catch {
    return undefined;
  }
}
export function guildProfileOf(
  playerId: string,
): { id: string; name: string; level: number } | null {
  const db = store(),
    member = db?.membership(playerId),
    guild = member && db?.guild(member.id);
  return guild ? { id: guild.id, name: guild.name, level: guild.level } : null;
}
export function guildIdOf(playerId: string): string | undefined {
  return store()?.membership(playerId)?.id;
}
function online(): Online[] {
  const players = new Map<string, Online>();
  for (const room of rooms)
    for (const s of room.seats())
      if (s.playerId && !s.disconnected)
        players.set(s.playerId, { ...s, room });
  return [...players.values()];
}
function snapshot(
  s: Online,
  all: Online[],
  db: GuildStore,
  now: number,
): GuildSnapshot {
  const m = db.membership(s.playerId),
    guild = m && db.guild(m.id),
    members = guild ? db.members(guild.id) : [];
  for (const member of members) {
    const p = all.find((x) => x.playerId === member.playerId);
    if (p) {
      member.online = true;
      member.lastSeenAt = 0;
      member.mapId = p.room.mapId();
      member.avatar = p.avatar;
      member.name = p.name;
      member.level = p.level;
    } else
      member.lastSeenAt = lastSeen.get(member.playerId) ?? member.lastSeenAt;
  }
  return {
    selfId: s.playerId,
    guild,
    members,
    invites: db.invites(s.playerId, now),
    ranking: db.ranking(),
    ...(guild
      ? { quest: db.quest(guild.id, now), capacity: guildCapacity(guild.level) }
      : {}),
  };
}
function pump(): void {
  const db = store();
  if (!db) return;
  const all = online(),
    now = Date.now(),
    active = new Set(all.map(seatKey));
  for (const s of all) lastSeen.set(s.playerId, now);
  for (const key of sent.keys())
    if (!active.has(key)) {
      sent.delete(key);
    }
  for (const s of all) {
    const key = seatKey(s);
    const value = snapshot(s, all, db, now),
      fingerprint = JSON.stringify(value);
    if (sent.get(key) !== fingerprint) {
      sent.set(key, fingerprint);
      s.room.send(s.sessionId, GUILD_STATE, value);
    }
  }
}
export function addGuildRoom(room: PartyRoomLink): void {
  rooms.add(room);
  if (!timer) {
    timer = setInterval(() => {
      try {
        pump();
      } catch (err) {
        console.error("[guild] sync", err);
      }
    }, 3000);
    timer.unref();
  }
}
export function removeGuildRoom(room: PartyRoomLink): void {
  rooms.delete(room);
  if (!rooms.size) {
    clearInterval(timer);
    timer = undefined;
    sent.clear();
    lastSeen.clear();
  }
}
export function guildKill(playerId: string, killId: string): void {
  try {
    store()?.recordKill(playerId, killId, Date.now());
  } catch (err) {
    console.error("[guild] kill", err);
  }
}
export function handleGuildAction(
  room: PartyRoomLink,
  sessionId: string,
  raw: unknown,
): void {
  const db = store();
  const all = online();
  const s = all.find((x) => x.room === room && x.sessionId === sessionId);
  if (!s || !db) {
    room.send(sessionId, GUILD_RESULT, { ok: false, reason: "unavailable" });
    return;
  }
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    room.send(sessionId, GUILD_RESULT, { ok: false, reason: "bad-input" });
    return;
  }
  const msg = raw as Record<string, unknown>,
    id = s.playerId,
    now = Date.now();
  let result: GuildResult = { ok: false, reason: "bad-input" };
  try {
    switch (msg.action) {
      case "sync":
        room.send(sessionId, GUILD_STATE, snapshot(s, all, db, now));
        return;
      case "create":
        result = db.create(
          id,
          {
            name: msg.name,
            description: msg.description,
            emblem: msg.emblem,
            color: msg.color,
          },
          now,
        );
        break;
      case "invite": {
        if (typeof msg.name !== "string" || msg.name.length > 30) break;
        const target = all.find(
          (p) =>
            p.name.toLocaleLowerCase() ===
            String(msg.name).trim().toLocaleLowerCase(),
        );
        if (
          !target ||
          target.playerId === id ||
          getChatService().isBlocked(target.playerId, id) ||
          getChatService().isBlocked(id, target.playerId)
        ) {
          result = { ok: false, reason: "not-online" };
          break;
        }
        result = db.invite(id, target.playerId, now);
        break;
      }
      case "answer":
        if (typeof msg.guildId === "string" && typeof msg.accept === "boolean")
          result = db.answer(id, msg.guildId, msg.accept, now);
        break;
      case "role":
        if (
          typeof msg.playerId === "string" &&
          (msg.role === "officer" || msg.role === "member")
        )
          result = db.manage(id, msg.playerId, "role", msg.role);
        break;
      case "kick":
      case "transfer":
        if (typeof msg.playerId === "string")
          result = db.manage(id, msg.playerId, msg.action);
        break;
      case "leave":
        result = db.leave(id);
        break;
      case "roles":
        result = db.roles(id, msg.officerName, msg.memberName);
        break;
    }
  } catch (err) {
    console.error("[guild] action", err);
    result = { ok: false, reason: "server-error" };
  }
  room.send(sessionId, GUILD_RESULT, result);
  if (result.ok) pump();
}
export { GUILD_ACTION };

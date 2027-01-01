import {
  GUILD_ACTION,
  GUILD_NOTICE,
  GUILD_PROGRESS,
  GUILD_RESULT,
  GUILD_STATE,
  guildCapacity,
  guildMayTake,
  guildRoundOpen,
  type GuildNotice,
  type GuildProgress,
  type GuildResult,
  type GuildSnapshot,
} from "@upclass/shared/guild.ts";
import { DEFAULT_GUILD_DIRECTORY, normalizeGuildDirectoryFilter, type GuildDirectory, type GuildDirectoryFilter } from "@upclass/shared/guild-recruitment.ts";
import { NPC_BY_ID, TALK_RANGE } from "@upclass/shared/data/npcs.ts";
import { ChatRate } from "@upclass/shared/rules/chat.ts";
import { playerNameKey } from "@upclass/shared/rules/player-name.ts";
import { getServices } from "../services.ts";
import { S2C } from "@upclass/shared";
import { inventorySnapshot } from "../items/inventory-snapshot.ts";
import type { PartyRoomLink, SeatView } from "../party/party-service.ts";
import { getChatService } from "../chat/chat-service.ts";
import { huntingGround } from "./guild-offers.ts";
import type { GuildKill, GuildStore } from "./guild-store.ts";

// What is sent, and when (30 Dec 2026 review):
// - window closed: the whole block only when the player's guild or invitations change, so hunting sends nothing
// - window open ("sync" with watch): the block when members or the guild change, and a small guildProgress
//   for the quest counts and guild EXP · at most one message per PUMP_MS
// - the town's quest board shows the same block, and watches it the same way while it is open
// - kills are counted in memory (guild-store.ts) and written here once per PUMP_MS
const PUMP_MS = 3000;
/** Cards are taken at this board. A little further than talking to it, as far as the open board stays open. */
const BOARD = NPC_BY_ID.get("quest-board")!;
const BOARD_REACH = TALK_RANGE + 60;

interface Online extends SeatView {
  room: PartyRoomLink;
}
/** What one connection was told last. */
interface Told {
  store: GuildStore;
  version: number;
  /** untilOf: when to look again although nothing changed in the guild. */
  until: number;
  closed: string;
  watching: boolean;
  block: string;
  progress: string;
}
const rooms = new Set<PartyRoomLink>();
const told = new Map<string, Told>();
const directoryFilters = new Map<string, GuildDirectoryFilter>();
const lastSeen = new Map<string, number>();
const rates = new Map<string, ChatRate>();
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
function online(): Map<string, Online> {
  const players = new Map<string, Online>();
  for (const room of rooms)
    for (const s of room.seats())
      if (s.playerId && !s.disconnected)
        players.set(s.playerId, { ...s, room });
  return players;
}

/** One round: guild blocks and the ranking are read once, however many members look at them. */
class Round {
  readonly #guilds = new Map<string, Pick<GuildSnapshot, "guild" | "members" | "quests" | "capacity">>();
  readonly #help = new Map<string, GuildSnapshot["help"]>();
  readonly #standings = new Map<string, GuildSnapshot["standing"]>();
  readonly #directories = new Map<string, GuildDirectory>();
  #ranking?: GuildSnapshot["ranking"];
  constructor(
    readonly db: GuildStore,
    readonly all: Map<string, Online>,
    readonly now: number,
  ) {}
  snapshot(s: Online, ranking: boolean): GuildSnapshot {
    const m = this.db.membership(s.playerId);
    return {
      selfId: s.playerId,
      ...(m ? { ...this.#guild(m.id), quests: this.db.questsFor(s.playerId, this.#guild(m.id).quests) } : { members: [] }),
      ...(m && ranking ? { levelGiftClaimed: this.db.hasLevelGift(s.playerId), help: this.#helpOf(m.id), standing: this.#standingOf(m.id) } : {}),
      invites: this.db.invites(s.playerId, this.now),
      recruitment: { ...this.db.recruitment.view(s.playerId, ranking, () => this.#directory(s)), ...(!m && ranking && { selfLevel: s.level }) },
      ranking: ranking ? (this.#ranking ??= this.db.ranking()) : [],
    };
  }
  #directory(s: Online): GuildDirectory {
    const filter = directoryFilters.get(seatKey(s)) ?? DEFAULT_GUILD_DIRECTORY;
    const key = JSON.stringify(filter);
    let value = this.#directories.get(key);
    if (!value) {
      value = this.db.recruitment.directory(filter);
      this.#directories.set(key, value);
    }
    return value;
  }
  /** (G11.106) Only for those looking: the points change with every kill. */
  #helpOf(id: string) {
    if (!this.#help.has(id)) this.#help.set(id, this.db.help(id, this.now));
    return this.#help.get(id);
  }
  #standingOf(id: string) {
    if (!this.#standings.has(id)) this.#standings.set(id, this.db.standing(id));
    return this.#standings.get(id);
  }
  #guild(id: string) {
    let block = this.#guilds.get(id);
    if (block) return block;
    const guild = this.db.guild(id),
      members = guild ? this.db.members(id) : [];
    for (const member of members) {
      const p = this.all.get(member.playerId);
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
    block = {
      ...(guild ? { guild, quests: this.db.quests(id, this.now), capacity: guildCapacity(guild.level) } : {}),
      members,
    };
    this.#guilds.set(id, block);
    return block;
  }
}
const progressOf = (v: GuildSnapshot): GuildProgress | undefined =>
  v.guild && {
    level: v.guild.level,
    exp: v.guild.exp,
    totalExp: v.guild.totalExp,
    capacity: v.capacity ?? guildCapacity(v.guild.level),
    quests: v.quests,
    help: v.help,
    rankPoints: v.ranking.map((g) => g.points),
    standing: v.standing,
  };
/**
 * The block without what guildProgress carries (quests, points and the numbers of our own guild).
 * (G11.111) The ranking counts without its points, but in its order: one guild passing another sends the block again.
 */
const blockKey = (v: GuildSnapshot) =>
  JSON.stringify([v.guild && { ...v.guild, level: 0, exp: 0, totalExp: 0 }, v.members, v.invites, v.ranking.map((g) => ({ ...g, points: 0 })), v.levelGiftClaimed, v.recruitment]);
/** All a player with the window closed needs: guild chat on or off, the invitation count, and (G11.100) their own rank, which decides whether the menu on a player offers a guild invitation. */
const closedKey = (v: GuildSnapshot) => JSON.stringify([v.guild?.id, v.guild?.mustRename, roleOf(v), v.invites, v.recruitment?.pendingCount, v.recruitment?.outgoing, unpicked(v)]);
const roleOf = (v: GuildSnapshot) => v.members.find((m) => m.playerId === v.selfId)?.role;
/** (G11.121) For those who choose the cards: which day and week it is, and whether anything was picked for them. */
const unpicked = (v: GuildSnapshot) =>
  v.quests && guildMayTake(roleOf(v)) && [v.quests.dailyEndsAt, v.quests.weeklyEndsAt, ...(["daily", "weekly"] as const).map((p) => guildRoundOpen(v.quests, p))];
/** When this block is old by itself: an invitation runs out, or the day ends for those who choose the cards. */
const untilOf = (v: GuildSnapshot) => Math.min(v.invites[0]?.expiresAt ?? Infinity, (guildMayTake(roleOf(v)) && v.quests?.dailyEndsAt) || Infinity);

function sendBlock(s: Online, round: Round, watching: boolean, value = round.snapshot(s, watching)): void {
  told.set(seatKey(s), {
    store: round.db,
    version: round.db.version,
    until: untilOf(value),
    closed: closedKey(value),
    watching,
    block: watching ? blockKey(value) : "",
    progress: watching ? JSON.stringify(progressOf(value)) : "",
  });
  s.room.send(s.sessionId, GUILD_STATE, value);
}
function pump(): void {
  const db = store();
  if (!db) return;
  db.flush();
  db.readWords();
  tagPlayers(db);
  const round = new Round(db, online(), Date.now()),
    active = new Set<string>();
  for (const s of round.all.values()) {
    lastSeen.set(s.playerId, round.now);
    const key = seatKey(s),
      last = told.get(key);
    active.add(key);
    if (last?.store === db && !last.watching && last.version === db.version && round.now < last.until) continue;
    const watching = last?.watching ?? false,
      value = round.snapshot(s, watching);
    if (!last || last.store !== db || (watching ? last.block !== blockKey(value) : last.closed !== closedKey(value))) {
      sendBlock(s, round, watching, value);
      continue;
    }
    last.version = db.version;
    last.until = untilOf(value);
    if (!watching) continue;
    const progress = progressOf(value),
      text = JSON.stringify(progress);
    if (last.progress === text) continue;
    last.progress = text;
    s.room.send(s.sessionId, GUILD_PROGRESS, progress);
  }
  for (const key of told.keys()) if (!active.has(key)) told.delete(key);
  for (const key of directoryFilters.keys()) if (!active.has(key)) directoryFilters.delete(key);
  for (const id of rates.keys()) if (!round.all.has(id)) rates.delete(id);
}
export function addGuildRoom(room: PartyRoomLink): void {
  rooms.add(room);
  if (!timer) {
    // Worked out once (about 40 ms with every map open): now, not while someone waits at the board.
    try {
      huntingGround();
    } catch (err) {
      console.error("[guild] hunting maps", err);
    }
    timer = setInterval(() => {
      try {
        pump();
      } catch (err) {
        console.error("[guild] sync", err);
      }
    }, PUMP_MS);
    timer.unref();
  }
}
export function removeGuildRoom(room: PartyRoomLink): void {
  rooms.delete(room);
  try {
    store()?.flush();
  } catch (err) {
    console.error("[guild] quest counts", err);
  }
  if (!rooms.size) {
    clearInterval(timer);
    timer = undefined;
    told.clear();
    directoryFilters.clear();
    lastSeen.clear();
    rates.clear();
  }
}
/** Once per monster death (FieldRoom.onMonsterKilled). Counts in memory only. */
export function guildKill(playerId: string, kill: GuildKill): void {
  try {
    store()?.recordKill(playerId, kill, Date.now());
  } catch (err) {
    console.error("[guild] kill", err);
  }
}
/** (G11.106) The hunter's party members who share the EXP of a kill: `here` = connected players of the map. */
export function* partySharers<T extends { id: string }>(
  hunterId: string,
  here: Iterable<T>,
  partyIdOf: (playerId: string) => string | undefined,
): Generator<T> {
  const party = partyIdOf(hunterId);
  if (party) for (const p of here) if (partyIdOf(p.id) === party) yield p;
}
/** Someone of the hunter's guild is in the hunter's party, and one of `here` (the players of the map). */
export function guildmateBeside(
  hunterId: string,
  here: Iterable<string>,
  partyIdOf: (playerId: string) => string | undefined,
): boolean {
  const party = partyIdOf(hunterId),
    guild = party && guildIdOf(hunterId);
  if (!guild) return false;
  for (const id of here)
    if (id !== hunterId && partyIdOf(id) === party && guildIdOf(id) === guild) return true;
  return false;
}
const atBoard = (s: Online) =>
  s.room.mapId() === BOARD.mapId && Math.hypot(s.x - BOARD.x, s.y - BOARD.y) <= BOARD_REACH;
/** Invitations, clicks and opening the window: 12 in 10 seconds per character. */
function tooFast(playerId: string, now: number): boolean {
  let rate = rates.get(playerId);
  if (!rate) rates.set(playerId, (rate = new ChatRate(12, 10_000, 0)));
  return !rate.take(now).ok;
}
export function handleGuildAction(
  room: PartyRoomLink,
  sessionId: string,
  raw: unknown,
): void {
  const db = store();
  let s: Online | undefined;
  for (const x of room.seats())
    if (x.sessionId === sessionId && x.playerId && !x.disconnected) s = { ...x, room };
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
  if (msg.action === "unwatch") {
    const last = told.get(seatKey(s));
    if (last) last.watching = false;
    directoryFilters.delete(seatKey(s));
    return;
  }
  if (tooFast(id, now)) {
    room.send(sessionId, GUILD_RESULT, { ok: false, reason: "rate-limited" });
    return;
  }
  const all = online();
  let result: GuildResult = { ok: false, reason: "bad-input" };
  try {
    switch (msg.action) {
      case "sync":
        sendBlock(s, new Round(db, all, now), msg.watch === true);
        return;
      case "browse":
        if (db.membership(id) || !told.get(seatKey(s))?.watching) break;
        directoryFilters.set(seatKey(s), normalizeGuildDirectoryFilter(msg.filter));
        sendBlock(s, new Round(db, all, now), true);
        return;
      case "apply":
        result = db.recruitment.apply(id, msg.guildId, msg.message, now, s.level);
        break;
      case "withdrawApplication":
        result = db.recruitment.withdraw(id, msg.guildId);
        break;
      case "reviewApplication":
        result = db.recruitment.review(id, msg.playerId, msg.accept, now);
        break;
      case "recruiting":
        result = db.recruitment.setOpen(id, msg.open);
        break;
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
        if (typeof msg.name !== "string" || msg.name.length > 100) break;
        const wanted = playerNameKey(msg.name),
          target = [...all.values()].find((p) => playerNameKey(p.name) === wanted);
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
        result = { ok: false, reason: "no-permission" }; // (G11.126) a page from before it
        break;
      case "profile":
        result = db.profile(id, msg);
        break;
      case "emblem":
        result = db.emblem(id, msg.emblem);
        break;
      case "rename":
        result = db.rename(id, msg.name);
        break;
      case "claimLevelGift":
        result = db.claimLevelGift(id, now);
        if (result.ok)
          void inventorySnapshot(getServices(), id)
            .then(inventory => room.send(sessionId, S2C.inventory, inventory))
            .catch(err => console.error("[guild] gift inventory", err));
        break;
      case "takeQuest":
      case "dropQuest": {
        if (typeof msg.id !== "string" || msg.id.length > 100) break;
        if (!atBoard(s)) {
          result = { ok: false, reason: "too-far" };
          break;
        }
        if (msg.action === "dropQuest") {
          result = db.dropCard(id, msg.id);
          break;
        }
        const { card, ...taken } = db.takeCard(id, msg.id, now);
        result = taken;
        if (!card) break;
        const notice: GuildNotice = { id: `${card.id}@${now}`, at: now, by: card.takenBy ?? "", card },
          guild = guildIdOf(id);
        for (const p of all.values())
          if (guildIdOf(p.playerId) === guild) p.room.send(p.sessionId, GUILD_NOTICE, notice);
        break;
      }
    }
  } catch (err) {
    console.error("[guild] action", err);
    result = { ok: false, reason: "server-error" };
  }
  room.send(sessionId, GUILD_RESULT, result);
  if (result.ok) pump();
}
/** Tests: one round now. */
export const pumpGuilds = pump;
export { GUILD_ACTION };

// (G11.85) The guild name over each character: set when a player joins a room (FieldRoom, TownRoom) and again here,
// in the same round as the action that changed it (create, join, leave, kick, last member out).
/** "" = no guild. */
export function guildNameOf(playerId: string): string {
  try {
    return guildProfileOf(playerId)?.name ?? "";
  } catch (err) {
    console.error("[guild] name", err);
    return "";
  }
}
let tagged: { store: GuildStore; version: number } | undefined;
/** Every seat of every room, players waiting to reconnect too. Nothing changed since last time = no work. */
function tagPlayers(db: GuildStore): void {
  if (tagged?.store === db && tagged.version === db.version) return;
  const names = new Map<string, string>();
  for (const room of rooms)
    for (const s of room.seats()) {
      const id = db.membership(s.playerId)?.id;
      if (id && !names.has(id)) names.set(id, db.guild(id)?.name ?? "");
      room.tagGuild?.(s.sessionId, id ? names.get(id)! : "");
    }
  tagged = { store: db, version: db.version };
}

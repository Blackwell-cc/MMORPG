import { GuildRecruitment } from "./guild-recruitment.ts";
import { NameMemory } from "../naming/name-memory.ts";
import { randomUUID } from "node:crypto";
import type { DatabaseSync, StatementSync } from "node:sqlite";
import {
  guildDescription,
  guildDescriptionProblem,
  guildName,
  guildNameKey,
  guildNameProblem,
} from "./guild-names.ts";
import { elementOf, guildOffers, guildTargetOpen, sameTarget, speciesOf, type GuildOffer, type GuildTarget, type HuntingGround } from "./guild-offers.ts";
import { levelGapPct, MAX_LEVEL } from "@upclass/shared/data/progression.ts";
import {
  GUILD_ABOUT_MAX,
  GUILD_CAP,
  GUILD_COLORS,
  GUILD_EMBLEMS,
  GUILD_LEVEL_EMBLEMS,
  GUILD_LEVEL_GIFT,
  GUILD_INVITE_MS,
  GUILD_NAME_WAITING,
  GUILD_CARDS,
  GUILD_QUEST,
  GUILD_ROLE_NAMES,
  guildCapacity,
  guildMayTake,
  guildMemberGoal,
  guildPeriodEnd,
  guildPeriodOf,
  guildPeriodStart,
  guildPicked,
  guildQuestExp,
  guildQuestGoal,
  guildQuestRule,
  guildRequiredExp,
  isGuildQuestKind,
  type GuildHelp,
  type GuildIdentity,
  type GuildInvite,
  type GuildMember,
  type GuildPeriod,
  type GuildQuestCard,
  type GuildQuestElement,
  type GuildQuestKind,
  type GuildQuests,
  type GuildResult,
  type GuildRole,
  type GuildStanding,
  type GuildSummary,
} from "@upclass/shared/guild.ts";

const ok = (): GuildResult => ({ ok: true });
const fail = (reason: string): GuildResult => ({ ok: false, reason });
type Row = Record<string, unknown>;
const str = (r: Row, k: string) => String(r[k]);
const num = (r: Row, k: string) => Number(r[k]);
const identity = (r: Row): GuildIdentity => ({
  id: str(r, "id"),
  name: str(r, "name"),
  description: str(r, "description"),
  emblem: str(r, "emblem"),
  color: str(r, "color"),
  level: num(r, "level"),
  exp: num(r, "exp"),
  totalExp: num(r, "total_exp"),
  // (G11.126) Not the officer_name and member_name columns: what guilds wrote there is kept but no longer shown.
  officerName: GUILD_ROLE_NAMES.officer,
  memberName: GUILD_ROLE_NAMES.member,
});

/** (G11.111) Everything a page shows of a guild. Add WHERE or ORDER BY; `summaryOf` reads the row. */
const SUMMARY = `SELECT g.*,COALESCE(p.points,0) AS all_points,(SELECT COUNT(*) FROM guild_members m WHERE m.guild_id=g.id) AS members
  FROM guilds g LEFT JOIN guild_points p ON p.guild_id=g.id`;
const summaryOf = (r: Row): GuildSummary => ({
  ...identity(r),
  points: num(r, "all_points"),
  members: num(r, "members"),
  capacity: guildCapacity(num(r, "level")),
});

/** (G11.108 G11.111) Guild level first, then points, then who had that many first, then the name. */
const RANK_ORDER = "g.level DESC,COALESCE(p.points,0) DESC,COALESCE(p.reached_at,0),g.name_key";

export class GuildLevelGiftFull extends Error {}

interface LevelGiftGrant {
  accountOf(playerId: string): string;
  grant(playerId: string): void;
}

interface Membership {
  id: string;
  role: GuildRole;
  joinedAt: number;
}
/** One dead monster, as the guild cards look at it. */
export interface GuildKill {
  /** Counted once per guild. */
  id: string;
  typeId: string;
  mapId: string;
  level: number;
  hunterLevel: number;
  boss?: boolean;
  /** (G11.123) A boss someone else finished, which this player fought as well: only boss cards count it. */
  assist?: boolean;
  /** It belonged to a pack (not a single one or a pair). */
  pack?: boolean;
  /** The hunter shares a party and the map with someone of the same guild. Asked only when a card needs it. */
  together?(): boolean;
  /**
   * (G11.106) The hunter's party members who share this monster's EXP, the hunter too. Asked only when it counted.
   * Those of the hunter's guild get the same points as the hunter.
   */
  sharers?(): Iterable<{ id: string; level: number }>;
}
/** (G11.106) What one member added to the cards. Valid only for the membership that began at `joinedAt`. */
interface Help {
  joinedAt: number;
  total: number;
  /** Monday the week count belongs to. */
  week: string;
  weekCount: number;
  unsaved: boolean;
}
/** A card the guild has taken. It keeps its place until it is done and its period is over. */
interface Taken extends GuildTarget {
  id: string;
  /** Its row in guild_cards: the kind, or "kind#2" beside another of the same kind. */
  slot: string;
  kind: GuildQuestKind;
  goal: number;
  count: number;
  exp: number;
  takenBy: string;
  /** (G11.123) "Members help": what each has to hunt, and the part of each member in sixtieths of a monster. */
  each?: number;
  parts?: Map<string, { part: number; unsaved: boolean }>;
  /** The period it was finished in. Set once the reward is in the file. */
  doneIn?: string;
  unsaved: boolean;
}
/** The quests of one guild, kept in memory between writes. */
interface Board {
  /** By slot. */
  taken: Map<string, Taken>;
  /** (G11.111) All that was ever added to its cards, and when the last of it was. */
  points: { total: number; reachedAt: number; unsaved: boolean };
  /** (G11.122) The cards drawn for today (this week), taken or not. */
  offers: Map<GuildPeriod, { start: string; list: GuildOffer[] }>;
  /** By player id. */
  help: Map<string, Help>;
  /** The latest kills counted, so none counts twice. */
  kills: Set<string>;
}
/** A monster shared by a party is split evenly among the guild's people in it, without fractions. */
const WHOLE = 60;
/** guild_cards has two columns for what a card asks for. The kinds from before G11.123 use them as their names say. */
const columnsOf = (c: GuildTarget & { each?: number }): [string | null, string | null] => [
  c.mapId ?? null,
  c.typeId ?? c.mapId2 ?? c.element ?? (c.each === undefined ? null : String(c.each)),
];
function targetOf(kind: GuildQuestKind, mapId: string | undefined, other: string | undefined): GuildTarget & { each?: number } {
  const rule = guildQuestRule(kind);
  return {
    ...(mapId !== undefined && { mapId }),
    ...(other !== undefined &&
      (rule === "element" ? { element: other as GuildQuestElement } : rule === "map" ? { mapId2: other } : rule === "members" ? { each: Number(other) } : { typeId: other })),
  };
}
const KILLS_REMEMBERED = 500;
const WEEK_MS = 7 * 86_400_000;
/** quest_day, quest_count and quest_goal belong to the single daily hunt of older servers, which still read them. */
const OLD_DAILY_GOAL = 30;
/** Characters remembered at a time (guildless ones too). */
const REMEMBERED = 5000;

/**
 * Players' guilds in the save file. One server owns the file, so what each kill and each chat line asks
 * (who is in which guild, how far its cards are) is answered from memory:
 * - `version` changes when a guild, its members or its invitations change
 * - a kill only counts in memory; `flush` writes at most once per guild per round (guild-service.ts), at once when
 *   a card is finished, and before the file closes. A crash loses a few seconds of the count, never the reward.
 */
export class GuildStore {
  #version = 0;
  #words: NameMemory["taught"] | undefined;
  readonly #unfit = new Map<string, boolean>();
  readonly recruitment: GuildRecruitment;
  private readonly names: NameMemory;
  readonly #statements = new Map<string, StatementSync>();
  readonly #memberships = new Map<string, Membership | null>();
  readonly #boards = new Map<string, Board>();
  private readonly tx: <T>(fn: () => T) => T;
  private readonly lazyTx: <T>(fn: () => T) => T;
  /** `lazyTx`: a transaction that does not wait for the disk (quest counts only). */
  constructor(
    private db: DatabaseSync,
    tx: <T>(fn: () => T) => T,
    lazyTx: <T>(fn: () => T) => T = tx,
    private readonly periods: readonly GuildPeriod[] = GUILD_QUEST.weeklyOpen ? ["daily", "weekly"] : ["daily"],
    /** Tests: other maps and monsters. */
    private readonly ground?: HuntingGround,
    private readonly levelGift?: LevelGiftGrant,
  ) {
    this.tx = (fn) => {
      try {
        return tx(fn);
      } finally {
        this.forget();
      }
    };
    this.lazyTx = lazyTx;
    this.names = new NameMemory(db);
    this.recruitment = new GuildRecruitment(db, this.tx, this.names, (name) => this.shownName(name));
    // An older server knows nothing of guilds: a member deleted there has to leave here.
    const gone = this.sql(
      "SELECT m.player_id FROM guild_members m JOIN players p USING(player_id) WHERE p.player_key LIKE 'deleted.%'",
    ).all();
    if (gone.length)
      this.tx(() => gone.forEach((r) => this.removePlayer(str(r, "player_id"))));
  }
  get version(): number {
    return this.#version;
  }
  /** (G11.127) Is this guild name against the name rules, with the words staff taught? Worked out once per name. */
  private unfit(name: string): boolean {
    if (!this.#words) this.readWords(); // after that once per round (pump), not once per name
    let bad = this.#unfit.get(name);
    if (bad === undefined) {
      if (this.#unfit.size >= REMEMBERED) this.#unfit.clear();
      this.#unfit.set(name, (bad = this.names.unfit(name)));
    }
    return bad;
  }
  private shownName(name: string): string {
    return this.unfit(name) ? GUILD_NAME_WAITING : name;
  }
  /** Nobody is shown a name that is not allowed, not even the guild itself. */
  private cover<T extends GuildIdentity>(guild: T): T {
    return this.unfit(guild.name) ? { ...guild, name: GUILD_NAME_WAITING, mustRename: true } : guild;
  }
  /** Staff taught the name filter something (tools/server/name-review.mts): windows and name tags are read again. */
  readWords(): void {
    const words = this.names.taught;
    if (words === this.#words) return;
    if (this.#words) this.forget();
    this.#words = words;
    this.#unfit.clear();
  }
  /** (G1.48) A member has a new name: lists already on screen are read again. */
  memberRenamed(): void {
    this.forget();
  }
  private forget(): void {
    this.#version++;
    this.#memberships.clear();
  }
  private sql(text: string): StatementSync {
    let statement = this.#statements.get(text);
    if (!statement) this.#statements.set(text, (statement = this.db.prepare(text)));
    return statement;
  }
  membership(playerId: string): Membership | undefined {
    const known = this.#memberships.get(playerId);
    if (known !== undefined) return known ?? undefined;
    const found = this.readMembership(playerId);
    if (this.#memberships.size >= REMEMBERED) this.#memberships.clear();
    this.#memberships.set(playerId, found ?? null);
    return found;
  }
  private readMembership(playerId: string): Membership | undefined {
    const r = this.sql("SELECT guild_id,role,joined_at FROM guild_members WHERE player_id=?")
      .get(playerId);
    return r && { id: str(r, "guild_id"), role: str(r, "role") as GuildRole, joinedAt: num(r, "joined_at") };
  }
  guild(id: string): GuildIdentity | undefined {
    const r = this.sql("SELECT g.*,w.first_emblem FROM guilds g LEFT JOIN guild_profile w ON w.guild_id=g.id WHERE g.id=?").get(id);
    if (!r) return undefined;
    const worn = GUILD_LEVEL_EMBLEMS.some((e) => e.id === r.emblem);
    return { ...this.cover(identity(r)), ...(worn && r.first_emblem !== null && { firstEmblem: str(r, "first_emblem") }) };
  }
  /** In RANK_ORDER, which the window keeps. */
  ranking(): GuildSummary[] {
    return this.sql(`${SUMMARY} ORDER BY ${RANK_ORDER} LIMIT 20`)
      .all()
      .map((r) => this.cover(summaryOf(r)));
  }
  /** (G11.124) The place of one guild in the same order, among all of them. */
  standing(id: string): GuildStanding | undefined {
    const r = this.sql(`SELECT place,n,points FROM (SELECT g.id,ROW_NUMBER() OVER (ORDER BY ${RANK_ORDER}) AS place,COUNT(*) OVER () AS n,COALESCE(p.points,0) AS points
      FROM guilds g LEFT JOIN guild_points p ON p.guild_id=g.id) WHERE id=?`).get(id);
    return r && { place: num(r, "place"), of: num(r, "n"), points: num(r, "points") };
  }
  /** One guild the way the ranking shows it. Points are as of the last write, a few seconds at most. */
  summary(id: string): GuildSummary | undefined {
    const r = this.sql(`${SUMMARY} WHERE g.id=?`).get(id);
    return r && this.cover(summaryOf(r));
  }
  members(id: string): GuildMember[] {
    return this.sql(
        "SELECT m.player_id,m.role,m.joined_at,p.name,p.level,p.updated_at FROM guild_members m JOIN players p USING(player_id) WHERE m.guild_id=? ORDER BY CASE m.role WHEN 'leader' THEN 0 WHEN 'officer' THEN 1 ELSE 2 END,m.joined_at,p.name",
      )
      .all(id)
      .map((r) => ({
        playerId: str(r, "player_id"),
        name: str(r, "name"),
        level: num(r, "level"),
        role: str(r, "role") as GuildRole,
        lastSeenAt: num(r, "updated_at"),
        joinedAt: num(r, "joined_at"),
        online: false,
      }));
  }
  invites(playerId: string, now: number): GuildInvite[] {
    return this.sql(
        "SELECT g.id,g.name,g.emblem,g.color,p.name AS from_name,i.expires_at FROM guild_invites i JOIN guilds g ON g.id=i.guild_id JOIN players p ON p.player_id=i.from_id WHERE i.player_id=? AND i.expires_at>? ORDER BY i.expires_at",
      )
      .all(playerId, now)
      .map((r) => ({
        guildId: str(r, "id"),
        name: this.shownName(str(r, "name")),
        emblem: str(r, "emblem"),
        color: str(r, "color"),
        fromName: str(r, "from_name"),
        expiresAt: num(r, "expires_at"),
      }));
  }
  /** What the leader and officers see: the cards drawn for the period, taken or not, and those kept from an earlier one. */
  quests(id: string, now: number): GuildQuests | undefined {
    const guild = this.guild(id);
    if (!guild) return undefined;
    const board = this.board(id),
      cards: GuildQuestCard[] = [];
    for (const period of this.periods) {
      const start = guildPeriodStart(period, now),
        held = this.held(board, period, start),
        offers = this.offers(id, board, period, start, now),
        kept = held.filter((c) => !offers.some((o) => sameTarget(o, c)));
      for (const c of kept) cards.push(shown(c, period));
      for (const offer of offers) {
        const card = held.find((c) => sameTarget(offer, c));
        if (card) {
          cards.push(shown(card, period));
          continue;
        }
        const { kind, hunters, ...target } = offer,
          goal = guildQuestGoal(kind, guild.level, hunters),
          each = kind === "members" ? guildMemberGoal(guild.level, hunters ?? 0) : undefined;
        cards.push({
          id: [start, kind, target.typeId ?? target.element ?? ([target.mapId, target.mapId2].filter(Boolean).join("+") || "any"), goal, ...(each ? [each] : [])].join(":"),
          period, kind, count: 0, goal, exp: guildQuestExp(kind, guild.level),
          state: "offered",
          ...(each && { each }),
          ...target,
        });
      }
    }
    return {
      cards,
      dailyEndsAt: guildPeriodEnd("daily", now),
      ...(this.periods.includes("weekly") && { weeklyEndsAt: guildPeriodEnd("weekly", now) }),
    };
  }
  /** (G11.121) The same page for one member: who may not take cards is not told what is on offer. */
  questsFor(playerId: string, all: GuildQuests | undefined): GuildQuests | undefined {
    const m = this.membership(playerId);
    if (!m || !all) return undefined;
    const taken = [...this.board(m.id).taken.values()];
    return {
      ...all,
      cards: all.cards
        .filter((c) => c.state !== "offered" || guildMayTake(m.role))
        .map((c) => {
          const parts = c.state === "active" && taken.find((t) => t.id === c.id)?.parts;
          return parts ? { ...c, mine: Math.floor((parts.get(playerId)?.part ?? 0) / WHOLE) } : c;
        }),
    };
  }
  /** Cards that have a place in this period: unfinished ones whenever they were taken, and those finished in it. */
  private held(board: Board, period: GuildPeriod, start: string): Taken[] {
    const order = (c: Taken) => GUILD_CARDS[period].indexOf(c.kind);
    return [...board.taken.values()]
      .filter((c) => guildPeriodOf(c.kind) === period && (!c.doneIn || c.doneIn === start))
      .sort((a, b) => order(a) - order(b) || (a.slot < b.slot ? -1 : 1));
  }
  private offers(id: string, board: Board, period: GuildPeriod, start: string, now: number): GuildOffer[] {
    let drawn = board.offers.get(period);
    if (drawn?.start !== start) {
      const list = guildOffers(period, start, id, { level: this.middleLevel(id, now), hunters: this.hunters(id, board, now), held: this.held(board, period, start) }, this.ground);
      this.setOffers(id, period, start, list);
      drawn = { start, list };
    }
    return drawn.list.filter((o) => guildTargetOpen(o.kind, o, this.ground));
  }
  /** Keeps what was drawn. Tests put their own cards on the board with it. */
  setOffers(id: string, period: GuildPeriod, start: string, list: GuildOffer[]): void {
    this.board(id).offers.set(period, { start, list });
    this.lazyTx(() =>
      this.sql(
        "INSERT INTO guild_offers(guild_id,period,start,offers) VALUES(?,?,?,?) ON CONFLICT(guild_id,period) DO UPDATE SET start=excluded.start,offers=excluded.offers",
      ).run(id, period, start, JSON.stringify(list)),
    );
  }
  /** (G11.123) Members who hunted for the guild this week or last; before anyone did, those who were here in 7 days. */
  private hunters(id: string, board: Board, now: number): number {
    const since = guildPeriodStart("weekly", now - WEEK_MS),
      members = this.members(id),
      hunted = members.filter((m) => {
        const h = board.help.get(m.playerId);
        return !!h && h.joinedAt === m.joinedAt && h.weekCount > 0 && h.week >= since;
      }).length;
    return hunted >= GUILD_QUEST.members.least ? hunted : members.filter((m) => now - m.lastSeenAt < WEEK_MS).length;
  }
  /** (G11.106) Points of the members who have any. */
  help(id: string, now: number): GuildHelp {
    const out: GuildHelp = {},
      week = guildPeriodStart("weekly", now);
    for (const [playerId, h] of this.board(id).help) {
      const m = this.membership(playerId);
      if (h.total > 0 && m?.id === id && m.joinedAt === h.joinedAt)
        out[playerId] = [h.total, h.week === week ? h.weekCount : 0];
    }
    return out;
  }
  private addHelp(guildId: string, help: Board["help"], playerId: string, points: number, week: string): void {
    const m = this.membership(playerId);
    if (m?.id !== guildId) return;
    let h = help.get(playerId);
    if (h?.joinedAt !== m.joinedAt)
      help.set(playerId, (h = { joinedAt: m.joinedAt, total: 0, week, weekCount: 0, unsaved: false }));
    if (h.week !== week) {
      h.week = week;
      h.weekCount = 0;
    }
    h.total += points;
    h.weekCount += points;
    h.unsaved = true;
  }
  /** Middle level of the members seen in the last week (of all of them when nobody was). */
  private middleLevel(id: string, now: number): number {
    const members = this.members(id),
      seen = members.filter((m) => now - m.lastSeenAt < WEEK_MS),
      levels = (seen.length ? seen : members).map((m) => m.level).sort((a, b) => a - b);
    return levels[levels.length >> 1] ?? 1;
  }
  private board(id: string): Board {
    let board = this.#boards.get(id);
    if (board) return board;
    const had = this.sql("SELECT points,reached_at FROM guild_points WHERE guild_id=?").get(id);
    board = {
      taken: new Map(),
      points: { total: had ? num(had, "points") : 0, reachedAt: had ? num(had, "reached_at") : 0, unsaved: false },
      offers: new Map(),
      help: new Map(),
      kills: new Set(),
    };
    for (const r of this.sql("SELECT * FROM guild_cards WHERE guild_id=?").all(id)) {
      const slot = str(r, "kind"),
        kind = slot.replace(/#\d+$/, "");
      if (!isGuildQuestKind(kind)) continue; // a newer server's
      const card: Taken = {
        id: str(r, "card_id"),
        slot,
        kind,
        ...targetOf(kind, r.map_id === null ? undefined : str(r, "map_id"), r.type_id === null ? undefined : str(r, "type_id")),
        goal: num(r, "goal"),
        count: num(r, "count"),
        exp: num(r, "exp"),
        takenBy: str(r, "taken_by"),
        ...(r.done_in !== null && { doneIn: str(r, "done_in") }),
        unsaved: false,
      };
      if (kind === "members")
        card.parts = new Map(
          this.sql("SELECT player_id,part FROM guild_card_members WHERE guild_id=? AND card_id=?").all(id, card.id)
            .map((p) => [str(p, "player_id"), { part: num(p, "part"), unsaved: false }]),
        );
      if (this.periods.includes(guildPeriodOf(kind)) && (card.doneIn || guildTargetOpen(kind, card, this.ground))) board.taken.set(slot, card);
    }
    for (const r of this.sql("SELECT * FROM guild_offers WHERE guild_id=?").all(id))
      board.offers.set(str(r, "period") as GuildPeriod, { start: str(r, "start"), list: (JSON.parse(str(r, "offers")) as GuildOffer[]).filter((o) => isGuildQuestKind(o.kind)) });
    for (const r of this.sql(
      "SELECT h.* FROM guild_help h JOIN guild_members m USING(player_id,guild_id,joined_at) WHERE h.guild_id=?",
    ).all(id))
      board.help.set(str(r, "player_id"), {
        joinedAt: num(r, "joined_at"),
        total: num(r, "total"),
        week: str(r, "week"),
        weekCount: num(r, "week_count"),
        unsaved: false,
      });
    this.#boards.set(id, board);
    return board;
  }
  /**
   * The leader or an officer takes a card for the whole guild; from then on everyone's kills count.
   * (G11.122) GUILD_QUEST.picks of a day and of a week, those already finished in it too. One call runs to its end before the next, so two
   * officers pressing together cannot pass it. A guild that holds more from before keeps them all.
   */
  takeCard(playerId: string, cardId: unknown, now: number): GuildResult & { card?: GuildQuestCard } {
    const m = this.membership(playerId);
    if (!m) return fail("no-guild");
    if (!guildMayTake(m.role)) return fail("no-permission");
    const cards = this.quests(m.id, now)?.cards ?? [],
      card = cards.find((c) => c.id === cardId);
    if (!card) return fail("card-gone");
    if (card.state !== "offered") return fail("card-taken");
    if (guildPicked(cards, card.period) >= GUILD_QUEST.picks) return fail("quest-limit");
    const by = this.members(m.id).find((x) => x.playerId === playerId)?.name ?? "";
    const taken = this.board(m.id).taken,
      held = this.held(this.board(m.id), card.period, guildPeriodStart(card.period, now)).map((c) => c.slot);
    let slot: string = card.kind;
    for (let n = 2; held.includes(slot); n++) slot = `${card.kind}#${n}`;
    this.tx(() => {
      this.forgetParts(m.id, taken.get(slot));
      this.sql(
        `INSERT INTO guild_cards(guild_id,kind,card_id,map_id,type_id,goal,exp,taken_by,taken_at) VALUES(?,?,?,?,?,?,?,?,?)
         ON CONFLICT(guild_id,kind) DO UPDATE SET card_id=excluded.card_id,map_id=excluded.map_id,type_id=excluded.type_id,
           goal=excluded.goal,exp=excluded.exp,taken_by=excluded.taken_by,taken_at=excluded.taken_at,count=0,done_in=NULL`,
      ).run(m.id, slot, card.id, ...columnsOf(card), card.goal, card.exp, by, now);
    });
    const { id, kind, mapId, mapId2, typeId, element, each, goal, exp } = card;
    taken.set(slot, {
      id, slot, kind, goal, exp, count: 0, takenBy: by, unsaved: false,
      ...(mapId && { mapId }),
      ...(mapId2 && { mapId2 }),
      ...(typeId && { typeId }),
      ...(element && { element }),
      ...(each && { each, parts: new Map() }),
    });
    return { ok: true, card: { ...card, state: "active", takenBy: by } };
  }
  /** Leader and officers give up an unfinished card; its count is lost and its place is free again. */
  dropCard(playerId: string, cardId: unknown): GuildResult {
    const m = this.membership(playerId);
    if (!m) return fail("no-guild");
    if (!guildMayTake(m.role)) return fail("no-permission");
    const taken = this.board(m.id).taken,
      card = [...taken.values()].find((c) => c.id === cardId);
    if (!card || card.count >= card.goal) return fail("card-gone");
    this.tx(() => {
      this.forgetParts(m.id, card);
      this.sql("DELETE FROM guild_cards WHERE guild_id=? AND kind=?").run(m.id, card.slot);
    });
    taken.delete(card.slot);
    return ok();
  }
  /** Inside a transaction: the members' parts of a card that is given up or replaced. */
  private forgetParts(guildId: string, card: Taken | undefined): void {
    if (card?.parts) this.sql("DELETE FROM guild_card_members WHERE guild_id=? AND card_id=?").run(guildId, card.id);
  }
  create(
    playerId: string,
    input: {
      name: unknown;
      description: unknown;
      emblem: unknown;
      color: unknown;
    },
    now: number,
  ): GuildResult {
    const problem = guildNameProblem(input.name, this.names);
    if (problem) return fail(problem === "taken" ? "name-taken" : `name-${problem}`);
    const wording = guildDescriptionProblem(input.description, GUILD_ABOUT_MAX, this.names);
    if (wording) return fail(`text-${wording}`);
    if (
      !(GUILD_EMBLEMS as readonly unknown[]).includes(input.emblem) ||
      !(GUILD_COLORS as readonly unknown[]).includes(input.color)
    )
      return fail("bad-input");
    const name = guildName(String(input.name)),
      key = guildNameKey(name);
    return this.tx(() => {
      if (this.membership(playerId)) return fail("already-member");
      if (this.sql("SELECT 1 FROM guilds WHERE name_key=?").get(key))
        return fail("name-taken");
      const id = randomUUID();
      this.sql(
          "INSERT INTO guilds(id,name,name_key,description,emblem,color,quest_day,quest_goal) VALUES(?,?,?,?,?,?,?,?)",
        )
        .run(
          id,
          name,
          key,
          guildDescription(String(input.description)),
          String(input.emblem),
          String(input.color),
          guildPeriodStart("daily", now),
          OLD_DAILY_GOAL,
        );
      this.sql("INSERT INTO guild_points(guild_id,points,reached_at) VALUES(?,0,?)").run(id, now);
      this.sql("INSERT INTO guild_members VALUES(?,?,?,?)")
        .run(playerId, id, "leader", now);
      this.sql("DELETE FROM guild_invites WHERE player_id=?")
        .run(playerId);
      this.recruitment.removePlayer(playerId);
      return ok();
    });
  }
  invite(playerId: string, targetId: string, now: number): GuildResult {
    return this.tx(() => {
      const actor = this.membership(playerId),
        g = actor && this.guild(actor.id);
      if (!actor || !g || actor.role === "member") return fail("no-permission");
      if (this.membership(targetId)) return fail("already-member");
      if (this.members(g.id).length >= guildCapacity(g.level))
        return fail("full");
      this.sql("DELETE FROM guild_invites WHERE expires_at<=?").run(now);
      this.sql(
          "INSERT INTO guild_invites VALUES(?,?,?,?) ON CONFLICT(guild_id,player_id) DO UPDATE SET from_id=excluded.from_id,expires_at=excluded.expires_at",
        )
        .run(g.id, targetId, playerId, now + GUILD_INVITE_MS);
      return ok();
    });
  }
  answer(
    playerId: string,
    guildId: string,
    accept: boolean,
    now: number,
  ): GuildResult {
    return this.tx(() => {
      const invite = this.sql(
          "SELECT from_id FROM guild_invites WHERE guild_id=? AND player_id=? AND expires_at>?",
        )
        .get(guildId, playerId, now);
      if (!invite) return fail("expired");
      const from = this.membership(str(invite, "from_id"));
      if (!from || from.id !== guildId || from.role === "member")
        return fail("expired");
      if (!accept) {
        this.sql("DELETE FROM guild_invites WHERE guild_id=? AND player_id=?")
          .run(guildId, playerId);
        return ok();
      }
      if (this.membership(playerId)) return fail("already-member");
      const guild = this.guild(guildId);
      if (!guild || this.members(guildId).length >= guildCapacity(guild.level))
        return fail("full");
      this.sql("INSERT INTO guild_members VALUES(?,?,?,?)")
        .run(playerId, guildId, "member", now);
      this.sql("DELETE FROM guild_invites WHERE player_id=?")
        .run(playerId);
      this.recruitment.removePlayer(playerId);
      return ok();
    });
  }
  manage(
    actorId: string,
    targetId: string,
    action: "role" | "transfer" | "kick",
    role?: "officer" | "member",
  ): GuildResult {
    return this.tx(() => {
      const a = this.membership(actorId),
        b = this.membership(targetId);
      if (
        !a ||
        !b ||
        a.id !== b.id ||
        actorId === targetId ||
        a.role !== "leader"
      )
        return fail("no-permission");
      if (action === "kick") this.removePlayer(targetId);
      else if (action === "transfer") {
        this.sql("UPDATE guild_members SET role='officer' WHERE player_id=?")
          .run(actorId);
        this.sql("UPDATE guild_members SET role='leader' WHERE player_id=?")
          .run(targetId);
      } else if (role === "officer" || role === "member")
        this.sql("UPDATE guild_members SET role=? WHERE player_id=?")
          .run(role, targetId);
      else return fail("bad-input");
      return ok();
    });
  }
  /** (G11.124 G11.125) The settings page: all of it is saved, or nothing. */
  profile(playerId: string, input: { description?: unknown; joinNote?: unknown; minLevel?: unknown; open?: unknown }): GuildResult {
    const { description, joinNote, minLevel, open } = input;
    if (this.membership(playerId)?.role !== "leader") return fail("no-permission");
    const about = guildDescriptionProblem(description, GUILD_ABOUT_MAX, this.names),
      note = guildDescriptionProblem(joinNote, undefined, this.names);
    if (about) return fail(`text-${about}`);
    if (note) return fail(`note-${note}`);
    if (typeof open !== "boolean" || !Number.isInteger(minLevel) || Number(minLevel) < 1 || Number(minLevel) > MAX_LEVEL) return fail("bad-input");
    return this.tx(() => {
      const m = this.membership(playerId);
      if (m?.role !== "leader") return fail("no-permission");
      this.sql("UPDATE guilds SET description=? WHERE id=?").run(guildDescription(String(description)), m.id);
      this.sql("INSERT INTO guild_profile(guild_id,join_note,min_level) VALUES(?,?,?) ON CONFLICT(guild_id) DO UPDATE SET join_note=excluded.join_note,min_level=excluded.min_level")
        .run(m.id, guildDescription(String(joinNote)), Number(minLevel));
      this.sql("INSERT INTO guild_recruitment(guild_id,open) VALUES(?,?) ON CONFLICT(guild_id) DO UPDATE SET open=excluded.open").run(m.id, Number(open));
      return ok();
    });
  }
  /** (G11.126) The emblem is chosen when the guild is made. After that: one a guild level unlocked, or back to the first. */
  emblem(playerId: string, value: unknown): GuildResult {
    if (typeof value !== "string") return fail("bad-input");
    return this.tx(() => {
      const member = this.membership(playerId);
      const guild = member && this.guild(member.id);
      if (member?.role !== "leader" || !guild) return fail("no-permission");
      const extra = GUILD_LEVEL_EMBLEMS.find(e => e.id === value);
      if (!extra && value !== guild.emblem && value !== guild.firstEmblem) return fail("bad-input");
      if (extra && guild.level < extra.level) return fail("level-locked");
      if (extra && !GUILD_LEVEL_EMBLEMS.some(e => e.id === guild.emblem))
        this.sql("INSERT INTO guild_profile(guild_id,first_emblem) VALUES(?,?) ON CONFLICT(guild_id) DO UPDATE SET first_emblem=excluded.first_emblem").run(guild.id, guild.emblem);
      this.sql("UPDATE guilds SET emblem=? WHERE id=?").run(value, guild.id);
      return ok();
    });
  }
  /**
   * (G11.127) The leader gives a guild whose name is not allowed a new one: free, and only then. Level, points, members,
   * cards and applications belong to the guild's id and stay. The same name again is fine: the first answer got lost.
   */
  rename(playerId: string, value: unknown): GuildResult {
    const member = this.membership(playerId);
    if (member?.role !== "leader") return fail("no-permission");
    if (typeof value !== "string") return fail("bad-input");
    const nameOf = (id: string) => str(this.sql("SELECT name FROM guilds WHERE id=?").get(id)!, "name"),
      key = guildNameKey(value);
    if (!this.unfit(nameOf(member.id))) return guildNameKey(nameOf(member.id)) === key ? ok() : fail("name-settled");
    // judge: a refused name is remembered, and the same word spelled a little differently right after it is refused too.
    const who = `guild:${member.id}`,
      problem = guildNameProblem(value, { problem: (raw) => this.names.judge(who, raw), badWord: this.names.badWord });
    if (problem) return fail(problem === "taken" ? "name-taken" : `name-${problem}`);
    const result = this.tx(() => {
      const now = this.membership(playerId);
      if (now?.role !== "leader" || now.id !== member.id) return fail("no-permission");
      if (this.sql("SELECT 1 FROM guilds WHERE name_key=? AND id<>?").get(key, member.id)) return fail("name-taken");
      this.sql("UPDATE guilds SET name=?,name_key=? WHERE id=?").run(guildName(value), key, member.id);
      return ok();
    });
    if (result.ok) this.names.passed(who, guildName(value));
    return result;
  }
  hasLevelGift(playerId: string): boolean {
    if (!this.levelGift) return false;
    return !!this.sql("SELECT 1 FROM guild_level_gifts WHERE account_key=?")
      .get(this.levelGift.accountOf(playerId));
  }
  claimLevelGift(playerId: string, now: number): GuildResult {
    const gift = this.levelGift;
    if (!gift) return fail("unavailable");
    try {
      return this.tx(() => {
        const member = this.membership(playerId);
        const guild = member && this.guild(member.id);
        if (!guild) return fail("no-guild");
        if (guild.level < GUILD_LEVEL_GIFT.level) return fail("level-locked");
        const account = gift.accountOf(playerId);
        if (this.sql("SELECT 1 FROM guild_level_gifts WHERE account_key=?").get(account))
          return fail("already-claimed");
        gift.grant(playerId);
        this.sql("INSERT INTO guild_level_gifts(account_key,claimed_at) VALUES(?,?)").run(account, now);
        return ok();
      });
    } catch (err) {
      if (err instanceof GuildLevelGiftFull) return fail("bag-full");
      throw err;
    }
  }
  leave(playerId: string): GuildResult {
    return this.tx(() => {
      if (!this.membership(playerId)) return fail("no-guild");
      this.removePlayer(playerId);
      return ok();
    });
  }
  /** Must execute within the caller's transaction, including character deletion. */
  removePlayer(playerId: string): void {
    // Straight from the file: the caller's transaction may have changed it, or may still be rolled back.
    const m = this.readMembership(playerId);
    this.forget();
    this.sql("DELETE FROM guild_invites WHERE player_id=? OR from_id=?")
      .run(playerId, playerId);
    this.recruitment.removePlayer(playerId);
    if (!m) return;
    this.sql("DELETE FROM guild_help WHERE player_id=?").run(playerId);
    this.sql("DELETE FROM guild_members WHERE player_id=?")
      .run(playerId);
    if (m.role !== "leader") return;
    const next = this.sql(
        "SELECT player_id FROM guild_members WHERE guild_id=? ORDER BY CASE role WHEN 'officer' THEN 0 ELSE 1 END,joined_at,player_id LIMIT 1",
      )
      .get(m.id);
    if (next)
      this.sql("UPDATE guild_members SET role='leader' WHERE player_id=?")
        .run(str(next, "player_id"));
    else this.sql("DELETE FROM guilds WHERE id=?").run(m.id);
  }
  /** Adds one monster to every taken card it fits. False = no guild, no fitting card, counted before, or worth no EXP. */
  recordKill(playerId: string, kill: GuildKill, now: number): boolean {
    const m = this.membership(playerId);
    if (!m || levelGapPct(kill.hunterLevel, kill.level) <= 0) return false;
    const board = this.board(m.id);
    if (board.kills.has(kill.id)) return false;
    // Too far in level from the monster = no EXP, so no points, the same as for the hunter.
    let asked: string[] | undefined;
    const helpers = () =>
      (asked ??= [...new Set([playerId, ...[...(kill.sharers?.() ?? [])].filter((p) => levelGapPct(p.level, kill.level) > 0).map((p) => p.id)])]
        .filter((id) => this.membership(id)?.id === m.id));
    let counted = 0,
      finished = false;
    for (const card of board.taken.values()) {
      if (card.count >= card.goal || (kill.assist && guildQuestRule(card.kind) !== "boss")) continue;
      if (card.parts) {
        if (!shareOut(card, card.parts, helpers())) continue;
        counted++;
      } else {
        const n = worth(card, kill);
        if (!n) continue;
        const before = card.count;
        card.count = Math.min(card.goal, before + n);
        counted += (card.count - before) * (guildQuestRule(card.kind) === "boss" ? GUILD_QUEST.bossKills : 1);
      }
      card.unsaved = true;
      finished ||= card.count >= card.goal;
    }
    if (!counted) return false;
    board.kills.add(kill.id);
    if (board.kills.size > KILLS_REMEMBERED) board.kills.delete(board.kills.values().next().value!);
    board.points = { total: board.points.total + counted, reachedAt: now, unsaved: true };
    const week = guildPeriodStart("weekly", now);
    for (const id of helpers()) this.addHelp(m.id, board.help, id, counted, week);
    if (finished) this.save(m.id, board, now);
    return true;
  }
  /** Writes what was counted since the last call, all guilds together. */
  flush(now = Date.now()): void {
    const parts = (b: Board) => [...b.taken.values(), ...[...b.taken.values()].flatMap((c) => [...(c.parts?.values() ?? [])]), ...b.help.values(), b.points],
      waiting = [...this.#boards].filter(([, b]) => parts(b).some((x) => x.unsaved)),
      over = ([, b]: [string, Board]) => [...b.taken.values()].some((c) => c.unsaved && c.count >= c.goal);
    // Only a reward that could not be written when its card was finished is still waiting here.
    for (const [id, board] of waiting.filter(over)) this.save(id, board, now);
    const counts = waiting.filter((w) => !over(w));
    if (counts.length) this.lazyTx(() => counts.forEach(([id, board]) => this.write(id, board, now)));
    for (const [, board] of counts) for (const x of parts(board)) x.unsaved = false;
  }
  /** A finished card and its reward, at once and in one piece. */
  private save(id: string, board: Board, now: number): void {
    this.tx(() => this.write(id, board, now));
    for (const x of [...board.help.values(), board.points]) x.unsaved = false;
    for (const card of board.taken.values()) {
      card.unsaved = false;
      for (const x of card.parts?.values() ?? []) x.unsaved = false;
      if (card.count >= card.goal) card.doneIn ??= guildPeriodStart(guildPeriodOf(card.kind), now);
    }
  }
  /** Inside a transaction. A card is paid only while the file says it is unfinished, so never twice. */
  private write(id: string, board: Board, now: number): void {
    for (const [playerId, h] of board.help) {
      if (!h.unsaved) continue;
      // From the member's row: someone who left meanwhile (or left and came back) has nothing written.
      this.sql(
        `INSERT INTO guild_help(player_id,guild_id,joined_at,total,week,week_count)
         SELECT player_id,guild_id,joined_at,?,?,? FROM guild_members WHERE player_id=? AND guild_id=? AND joined_at=?
         ON CONFLICT(player_id) DO UPDATE SET guild_id=excluded.guild_id,joined_at=excluded.joined_at,
           total=excluded.total,week=excluded.week,week_count=excluded.week_count`,
      ).run(h.total, h.week, h.weekCount, playerId, id, h.joinedAt);
    }
    // The whole total, in the same piece as the counts it came from: written twice or after a crash it is still right.
    if (board.points.unsaved)
      this.sql("UPDATE guild_points SET points=?,reached_at=? WHERE guild_id=?").run(board.points.total, board.points.reachedAt, id);
    let won = 0;
    for (const card of board.taken.values()) {
      if (!card.unsaved) continue;
      const over = card.count >= card.goal,
        done = this.sql("UPDATE guild_cards SET count=?,done_in=? WHERE guild_id=? AND card_id=? AND done_in IS NULL")
          .run(card.count, over ? guildPeriodStart(guildPeriodOf(card.kind), now) : null, id, card.id);
      if (over && done.changes) won += card.exp;
      for (const [playerId, x] of card.parts ?? [])
        if (x.unsaved)
          this.sql(
            `INSERT INTO guild_card_members(guild_id,card_id,player_id,part)
             SELECT c.guild_id,c.card_id,p.player_id,? FROM guild_cards c, players p WHERE c.guild_id=? AND c.card_id=? AND p.player_id=?
             ON CONFLICT(guild_id,card_id,player_id) DO UPDATE SET part=excluded.part`,
          ).run(x.part, id, card.id, playerId);
    }
    const g = won ? this.guild(id) : undefined;
    if (!g) return;
    let { level, exp } = g;
    exp += won;
    while (level < GUILD_CAP && exp >= guildRequiredExp(level)) {
      exp -= guildRequiredExp(level);
      level++;
    }
    if (level >= GUILD_CAP) exp = 0;
    this.sql("UPDATE guilds SET level=?,exp=?,total_exp=? WHERE id=?").run(level, exp, g.totalExp + won, id);
  }
}
/** A taken card the way the page shows it. */
function shown(card: Taken, period: GuildPeriod): GuildQuestCard {
  const { id, kind, count, goal, exp, takenBy, mapId, mapId2, typeId, element, each } = card;
  return {
    id, period, kind, count, goal, exp, takenBy,
    state: count >= goal ? "done" : "active",
    ...(mapId && { mapId }),
    ...(mapId2 && { mapId2 }),
    ...(typeId && { typeId }),
    ...(element && { element }),
    ...(each && { each }),
  };
}
/** (G11.123) One monster for a "members help" card, split among those who shared it. False = all of them have enough. */
function shareOut(card: Taken, parts: NonNullable<Taken["parts"]>, helpers: readonly string[]): boolean {
  const full = (card.each ?? 0) * WHOLE;
  let used = false;
  for (const id of helpers) {
    let mine = parts.get(id);
    if (!mine) parts.set(id, (mine = { part: 0, unsaved: false }));
    if (mine.part >= full) continue;
    mine.part = Math.min(full, mine.part + Math.floor(WHOLE / helpers.length));
    mine.unsaved = used = true;
    if (mine.part >= full && card.count < card.goal) card.count++;
  }
  return used;
}
/** How much this monster adds to the card. */
function worth(card: Taken, kill: GuildKill): number {
  switch (guildQuestRule(card.kind)) {
    case "hunt":
      return kill.boss ? GUILD_QUEST.bossKills : 1;
    case "map":
      return Number(kill.mapId === card.mapId || kill.mapId === card.mapId2);
    case "species":
      return Number(speciesOf(kill.typeId) === speciesOf(card.typeId ?? ""));
    case "element":
      return Number(elementOf(kill.typeId) === card.element);
    case "pack":
      return Number(!!kill.pack);
    case "high":
      return Number(kill.level >= Math.min(kill.hunterLevel - GUILD_QUEST.highBelow, GUILD_QUEST.highAlways));
    case "together":
      return Number(!!kill.together?.());
    case "boss":
      return Number(!!kill.boss);
    case "members":
      return 0; // shareOut
  }
}

/** G11.7 · Shared guild cosmetics, progression, and protocol. All mutations are server-authoritative. */
import type { GuildRecruitmentAction, GuildRecruitmentView } from "./guild-recruitment.ts";

export const GUILD_EMBLEMS = [
  "leaf",
  "wolf",
  "star",
  "wing",
  "swords",
  "moon",
  "sun",
  "tree",
  "crown",
  "flower",
  "tower",
  "flame",
  "diamond",
  "paw",
  "book",
  "mountain",
] as const;
export const GUILD_COLORS = [
  "#23574a",
  "#294a80",
  "#8e3d39",
  "#956a25",
  "#513d75",
  "#315e6b",
  "#687a38",
  "#843e61",
  "#4b4b57",
  "#925334",
  "#216d89",
  "#705c43",
] as const;
export type GuildRole = "leader" | "officer" | "member";
export const GUILD_CAP = 10;
export const GUILD_INVITE_MS = 5 * 60_000;
/** Guild names use the character name rules (rules/player-name.ts), with at least this many visible letters. */
export const GUILD_NAME_MIN = 2;
export const GUILD_RANK_MAX = 15;
export const GUILD_TEXT_MAX = 160;
export const guildCapacity = (level: number) => 10 + (level - 1) * 2;

/** Extra emblem choices unlock permanently with guild level. Atlas order is 2×2. */
export const GUILD_LEVEL_EMBLEMS = [
  { id: "eagle", name: "อินทรีทอง", level: 3 },
  { id: "laurel-star", name: "ดาวแห่งชัยชนะ", level: 3 },
  { id: "phoenix", name: "ฟีนิกซ์ทอง", level: 10 },
  { id: "honor-crown", name: "มงกุฎเกียรติยศ", level: 10 },
] as const;
/** One existing bound EXP scroll per account, at guild Lv. 5. */
export const GUILD_LEVEL_GIFT = { level: 5, itemTypeId: "use.boost-base-bound", qty: 1 } as const;

// ---------- Guild quests (G11.79 G11.87 G11.88) ----------
/**
 * Every number of the guild quests is here, so the owner can change them in one place.
 * How they were worked out, and the table for levels 1-10: coord/guild-quest-balance.md.
 */
export const GUILD_QUEST = {
  /** Weekly cards are enabled after the owner accepted G11.78. */
  weeklyOpen: true,
  /** (G11.107) Unfinished cards a guild may hold at a time, daily and weekly together. A finished one frees its place. */
  activeMax: 3,
  /** Monsters on the total-hunt card of a level 1 guild; every guild level multiplies it by `growth`. */
  firstGoal: 1200,
  growth: 1.4,
  /** Goal of each daily kind compared with the total-hunt card of the same level. */
  share: { hunt: 1, map: 0.6, species: 0.25 },
  /** Guild EXP of one finished daily card. */
  exp: { daily: 100 },
  /**
   * (G11.112) Weekly cards have numbers of their own: days of hunting for a guild, not one evening.
   * goal: level 1; every guild level multiplies it by `growth`. exp: `first` at level 1, `perLevel` more each level.
   * A card already taken keeps the goal and the EXP it was taken with.
   */
  weekly: {
    goal: { pack: 22_000, high: 24_000, together: 22_000 },
    growth: 1.2,
    exp: { first: 300, perLevel: 100 },
  },
  /** Daily-card equivalents for one guild level, with weekly quests open. */
  cardsPerLevel: 4,
  /** One boss counts as this many monsters on the total-hunt card (1 on the others). */
  bossKills: 100,
  /** A species is only asked for when the open maps have at least this many of it. */
  speciesSpawns: 24,
  /** "High level": at most this far below the hunter, and always from `highAlways` up. */
  highBelow: 2,
  highAlways: 40,
} as const;
export type GuildPeriod = "daily" | "weekly";
export type GuildQuestKind = "hunt" | "map" | "species" | "pack" | "high" | "together";
/** One card of each kind, in this order. */
export const GUILD_CARDS: Readonly<Record<GuildPeriod, readonly GuildQuestKind[]>> = {
  daily: ["hunt", "map", "species"],
  weekly: ["pack", "high", "together"],
};
/** (G11.107) Unfinished cards the guild holds now. */
export const guildActiveCards = (cards: readonly { state: GuildQuestCard["state"] }[]) =>
  cards.filter((c) => c.state === "active").length;
/** (G11.107) Who takes and gives up cards. The server decides with it; the game only words its page with it. */
export const guildMayTake = (role: GuildRole | undefined) => role === "leader" || role === "officer";
export const guildPeriodOf = (kind: GuildQuestKind): GuildPeriod =>
  GUILD_CARDS.daily.includes(kind) ? "daily" : "weekly";
/** Goals are round numbers: to 50 below 1,000, to 100 below 5,000, to 500 below 20,000, then to 1,000. */
const roundGoal = (n: number) => {
  const step = n < 1000 ? 50 : n < 5000 ? 100 : n < 20_000 ? 500 : 1000;
  return Math.max(step, Math.round(n / step) * step);
};
export const guildQuestGoal = (kind: GuildQuestKind, level: number): number => {
  const { firstGoal, growth, share, weekly } = GUILD_QUEST;
  return kind === "hunt" || kind === "map" || kind === "species"
    ? roundGoal(roundGoal(firstGoal * growth ** (level - 1)) * share[kind])
    : roundGoal(weekly.goal[kind] * weekly.growth ** (level - 1));
};
/** Guild EXP of one finished card, taken at this guild level. */
export const guildQuestExp = (kind: GuildQuestKind, level: number): number =>
  guildPeriodOf(kind) === "daily"
    ? GUILD_QUEST.exp.daily
    : GUILD_QUEST.weekly.exp.first + GUILD_QUEST.weekly.exp.perLevel * (level - 1);
export const guildRequiredExp = (level: number) =>
  level * GUILD_QUEST.cardsPerLevel * GUILD_QUEST.exp.daily;
const DAY_MS = 86_400_000,
  THAI_MS = 7 * 3600_000;
/** First day of the running period in Thai time, as days since 1970: today, or this week's Monday. */
const firstDay = (period: GuildPeriod, now: number) => {
  const day = Math.floor((now + THAI_MS) / DAY_MS);
  return period === "daily" ? day : day - ((day + 3) % 7);
};
/** The running period, named by its first day ("2026-12-31"). */
export const guildPeriodStart = (period: GuildPeriod, now: number) =>
  new Date(firstDay(period, now) * DAY_MS).toISOString().slice(0, 10);
/** When the running period ends: midnight in Thailand, for the week the one before Monday. */
export const guildPeriodEnd = (period: GuildPeriod, now: number) =>
  (firstDay(period, now) + (period === "daily" ? 1 : 7)) * DAY_MS - THAI_MS;
export interface GuildQuestCard {
  /** Names this exact card (period, kind, target, goal), so a late press never takes another one. */
  id: string;
  period: GuildPeriod;
  kind: GuildQuestKind;
  /** "map": where to hunt. "species": where most of them are; every map counts. */
  mapId?: string;
  /** "species" only: one type id of it, for the name. The same monster at other levels counts as well. */
  typeId?: string;
  count: number;
  goal: number;
  exp: number;
  /** offered: on the board, nothing counts yet. active: taken, kept until it is done. done: until the next period. */
  state: "offered" | "active" | "done";
  /** Name of the member who took it. */
  takenBy?: string;
}
export interface GuildQuests {
  cards: GuildQuestCard[];
  /** Server time (ms) of the next new cards. weeklyEndsAt only while weekly cards are on. */
  dailyEndsAt: number;
  weeklyEndsAt?: number;
}
export const GUILD_ACTION = "guildAction";
export const GUILD_STATE = "guildState";
export const GUILD_RESULT = "guildResult";
/** Quest counts and guild EXP only, for players who have the guild window or the guild board open. */
export const GUILD_PROGRESS = "guildProgress";
/** To every online member: someone took a card. Shown as a line of guild chat. */
export const GUILD_NOTICE = "guildNotice";
export interface GuildNotice {
  id: string;
  at: number;
  by: string;
  card: GuildQuestCard;
}
export interface GuildIdentity {
  id: string;
  name: string;
  description: string;
  emblem: string;
  color: string;
  level: number;
  exp: number;
  totalExp: number;
  officerName: string;
  memberName: string;
}
/** (G11.111) What any page shows of a guild, ours or another: the ranking today, other lists later. Filled in by the server. */
export interface GuildSummary extends GuildIdentity {
  /** What was really added to the guild's cards, ever. Its own total: nobody leaving takes any of it away. */
  points: number;
  members: number;
  capacity: number;
}
export interface GuildMember {
  playerId: string;
  name: string;
  level: number;
  role: GuildRole;
  avatar?: string;
  online: boolean;
  mapId?: string;
  lastSeenAt: number;
  /** (G11.106) When they joined this guild: the earlier one is ahead at equal points. */
  joinedAt?: number;
}
/**
 * (G11.106) How much a member helped: what was really added to the guild's cards by monsters they killed or shared
 * the EXP of. By player id, [since they joined, this week (from Monday 00:00 in Thailand)]; nobody with 0 is listed.
 */
export type GuildHelp = Record<string, [total: number, week: number]>;
export interface GuildInvite {
  guildId: string;
  name: string;
  emblem: string;
  color: string;
  fromName: string;
  expiresAt: number;
}
export interface GuildSnapshot {
  selfId: string;
  guild?: GuildIdentity;
  members: GuildMember[];
  invites: GuildInvite[];
  /** In the server's order: level, then points, then who had that many first. */
  ranking: GuildSummary[];
  recruitment?: GuildRecruitmentView;
  quests?: GuildQuests;
  capacity?: number;
  levelGiftClaimed?: boolean;
  /** Only while the guild window or board is open. */
  help?: GuildHelp;
}
export interface GuildProgress {
  level: number;
  exp: number;
  totalExp: number;
  capacity: number;
  quests?: GuildQuests;
  help?: GuildHelp;
  /** (G11.111) Points of the guilds of the last block's `ranking`, in the same order. */
  rankPoints?: number[];
}
export type GuildAction =
  /** The whole block again · watch: the guild window or board is open, keep it up to date until "unwatch". */
  | { action: "sync"; watch?: boolean }
  | { action: "unwatch" }
  | {
      action: "create";
      name: string;
      description: string;
      emblem: string;
      color: string;
    }
  | { action: "invite"; name: string }
  | { action: "answer"; guildId: string; accept: boolean }
  | { action: "role"; playerId: string; role: "officer" | "member" }
  | { action: "transfer" | "kick"; playerId: string }
  | { action: "leave" }
  | { action: "claimLevelGift" }
  | { action: "emblem"; emblem: string }
  /** At the town's quest board, leader and officers only. take: up to GUILD_QUEST.activeMax at a time. drop: the count is lost. */
  | { action: "takeQuest" | "dropQuest"; id: string }
  | { action: "roles"; officerName: string; memberName: string }
  | GuildRecruitmentAction;
export interface GuildResult {
  ok: boolean;
  reason?: string;
}

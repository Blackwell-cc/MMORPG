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
export const GUILD_TEXT_MAX = 160;
/** (G11.124) The guild's own words about itself (its vision). Applications and the joining condition keep GUILD_TEXT_MAX. */
export const GUILD_ABOUT_MAX = 300;
/** (G11.126) Every guild uses these two names; the ones a guild once wrote stay in the save, unused. */
export const GUILD_ROLE_NAMES = { officer: "รองหัวหน้า", member: "สมาชิก" } as const;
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
  /**
   * (G11.122) Every day and every week the board draws `offers` cards and the guild picks `picks` of them, daily and
   * weekly apart. An unfinished card of an earlier day keeps its place, a finished one keeps it until the period ends.
   */
  offers: 5,
  picks: 3,
  /** Monsters on the total-hunt card of a level 1 guild; every guild level multiplies it by `growth`. */
  firstGoal: 1200,
  growth: 1.4,
  /**
   * (G11.123) Goal of each daily kind compared with the total-hunt card of the same level: the part of a guild's
   * hunting that fits the card, so that every card of a board takes about the same time (tools/guild-hunt-sim.mts).
   */
  share: { hunt: 1, map: 0.9, species: 0.65, element: 0.8, dayPack: 0.8, dayHigh: 0.9, dayTogether: 0.8 },
  /** Guild EXP of one finished daily card. */
  exp: { daily: 100 },
  /**
   * (G11.112) Weekly cards have numbers of their own: days of hunting for a guild, not one evening.
   * goal: level 1; every guild level multiplies it by `growth`. exp: `first` at level 1, `perLevel` more each level.
   * A card already taken keeps the goal and the EXP it was taken with.
   */
  weekly: {
    goal: { pack: 22_000, high: 24_000, together: 22_000, weekElement: 22_000, weekMaps: 24_000, weekSpecies: 18_000 },
    growth: 1.2,
    exp: { first: 300, perLevel: 100 },
  },
  /** Daily-card equivalents for one guild level, with weekly quests open. */
  cardsPerLevel: 4,
  /**
   * (G11.123) Field bosses to beat, by period: level 1, multiplied per guild level like the other goals. One boss an
   * hour comes back on a clock, so this is a card of clock time: as many bosses as five people hunt hours for the others.
   */
  boss: { daily: 0.2, weekly: 5 },
  /**
   * (G11.123) "Members help": `part` of the members who hunted in the last 7 days have to reach their own count.
   * All of them together: `total` at level 1, grown like the weekly goals. Needs at least `least` such members.
   */
  members: { part: 0.7, total: 24_000, least: 3 },
  /** One boss counts as this many monsters on the total-hunt card and in the points of a boss card (1 on the others). */
  bossKills: 100,
  /** A species (an element) is only asked for when the open maps have at least this many of it. */
  speciesSpawns: 40,
  elementSpawns: 60,
  /** "High level": at most this far below the hunter, and always from `highAlways` up. */
  highBelow: 2,
  highAlways: 40,
} as const;
export type GuildPeriod = "daily" | "weekly";
export type GuildDailyKind = "hunt" | "map" | "species" | "element" | "dayPack" | "dayHigh" | "dayTogether" | "dayBoss";
export type GuildWeeklyKind = "pack" | "high" | "together" | "weekElement" | "weekMaps" | "weekSpecies" | "weekBoss" | "members";
/** A kind belongs to one period. The first three of each are in saves from before G11.123 and keep their names. */
export type GuildQuestKind = GuildDailyKind | GuildWeeklyKind;
/** (G11.123) Every kind the board can draw, in the order a board shows them. */
export const GUILD_CARDS: Readonly<Record<GuildPeriod, readonly GuildQuestKind[]>> = {
  daily: ["hunt", "map", "species", "element", "dayPack", "dayHigh", "dayTogether", "dayBoss"],
  weekly: ["pack", "high", "together", "weekElement", "weekMaps", "weekSpecies", "weekBoss", "members"],
};
/** What fills a card, the same for its daily and its weekly kind. */
export type GuildQuestRule = "hunt" | "map" | "species" | "element" | "pack" | "high" | "together" | "boss" | "members";
const RULES: Readonly<Record<GuildQuestKind, GuildQuestRule>> = {
  hunt: "hunt", map: "map", species: "species", element: "element", dayPack: "pack", dayHigh: "high", dayTogether: "together", dayBoss: "boss",
  pack: "pack", high: "high", together: "together", weekElement: "element", weekMaps: "map", weekSpecies: "species", weekBoss: "boss", members: "members",
};
export const guildQuestRule = (kind: GuildQuestKind): GuildQuestRule => RULES[kind];
export const isGuildQuestKind = (kind: string): kind is GuildQuestKind => Object.hasOwn(RULES, kind);
/** (G11.122) Cards the guild picked that still hold a place of this period: unfinished ones, and those finished in it. */
export const guildPicked = (cards: readonly Pick<GuildQuestCard, "state" | "period">[], period: GuildPeriod) =>
  cards.filter((c) => c.period === period && c.state !== "offered").length;
/** (G11.107) Who takes and gives up cards. The server decides with it; the game only words its page with it. */
export const guildMayTake = (role: GuildRole | undefined) => role === "leader" || role === "officer";
export const guildPeriodOf = (kind: GuildQuestKind): GuildPeriod =>
  GUILD_CARDS.daily.includes(kind) ? "daily" : "weekly";
/** Goals are round numbers: to 50 below 1,000, to 100 below 5,000, to 500 below 20,000, then to 1,000. */
const roundGoal = (n: number) => {
  const step = n < 1000 ? 50 : n < 5000 ? 100 : n < 20_000 ? 500 : 1000;
  return Math.max(step, Math.round(n / step) * step);
};
/** Monsters to kill · bosses to beat (boss) · people who have to reach `guildMemberGoal` each (members, of `hunters`). */
export const guildQuestGoal = (kind: GuildQuestKind, level: number, hunters = 0): number => {
  const { firstGoal, growth, share, weekly, boss, members } = GUILD_QUEST;
  if (kind === "members") return Math.max(1, Math.floor(hunters * members.part));
  if (kind === "dayBoss") return Math.max(1, Math.round(boss.daily * growth ** (level - 1)));
  if (kind === "weekBoss") return Math.round(boss.weekly * weekly.growth ** (level - 1));
  return kind in share
    ? roundGoal(roundGoal(firstGoal * growth ** (level - 1)) * share[kind as keyof typeof share])
    : roundGoal(weekly.goal[kind as keyof typeof weekly.goal] * weekly.growth ** (level - 1));
};
/** (G11.123) "Members help": what each of them has to hunt. */
export const guildMemberGoal = (level: number, hunters: number): number =>
  roundGoal((GUILD_QUEST.members.total * GUILD_QUEST.weekly.growth ** (level - 1)) / Math.max(1, hunters));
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
  /** Map cards: where to hunt. Species cards: where most of them are; every map counts. */
  mapId?: string;
  /** (G11.123) "weekMaps": the second map. */
  mapId2?: string;
  /** Species cards: one type id of it, for the name. The same monster at other levels counts as well. */
  typeId?: string;
  /** (G11.123) Element cards. */
  element?: GuildQuestElement;
  /** (G11.123) "members": what each member has to hunt; `count` and `goal` are people. */
  each?: number;
  /** (G11.123) "members", once taken: how much of `each` the viewer has. */
  mine?: number;
  count: number;
  goal: number;
  exp: number;
  /** offered: on the board, nothing counts yet. active: taken, kept until it is done. done: until the next period. */
  state: "offered" | "active" | "done";
  /** Name of the member who took it. */
  takenBy?: string;
}
/** Elements the board asks for. Most monsters without one are left out: a card needs something to look for. */
export const GUILD_ELEMENTS = ["fire", "water", "wind", "plant", "earth"] as const;
export type GuildQuestElement = (typeof GUILD_ELEMENTS)[number];
export interface GuildQuests {
  /** (G11.121) Offered cards only for the leader and officers; the server leaves them out for everyone else. */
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
  /** (G11.126) While a level emblem is worn: the one chosen when the guild was made, to go back to. */
  firstEmblem?: string;
  /** (G11.127) The name broke the name rules: `name` is GUILD_NAME_WAITING for everyone until the leader sends "rename". */
  mustRename?: true;
}
/** (G11.127) Shown in place of a guild name that is not allowed. No guild can be called this. */
export const GUILD_NAME_WAITING = "รอตั้งชื่อใหม่";
/** (G11.124) Our guild's place among all guilds, in the order of the ranking, also below the guilds the ranking lists. */
export interface GuildStanding {
  place: number;
  of: number;
  points: number;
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
  /** (G11.124) Only while the guild window or board is open. */
  standing?: GuildStanding;
}
/**
 * (G11.121) A new day (week) the guild has not picked anything for yet, with a place left for it. Cards taken today are
 * named after today; one still held from an earlier day is not.
 */
export const guildRoundOpen = (quests: GuildQuests | undefined, period: GuildPeriod): boolean => {
  const end = period === "daily" ? quests?.dailyEndsAt : quests?.weeklyEndsAt;
  if (!quests || !end) return false;
  const start = guildPeriodStart(period, end - 1);
  return guildPicked(quests.cards, period) < GUILD_QUEST.picks &&
    !quests.cards.some((c) => c.period === period && c.state !== "offered" && c.id.startsWith(start));
};
export interface GuildProgress {
  level: number;
  exp: number;
  totalExp: number;
  capacity: number;
  quests?: GuildQuests;
  help?: GuildHelp;
  /** (G11.111) Points of the guilds of the last block's `ranking`, in the same order. */
  rankPoints?: number[];
  standing?: GuildStanding;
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
  /** (G11.127) Leader only, free, and only while the guild is `mustRename`. */
  | { action: "rename"; name: string }
  /** At the town's quest board, leader and officers only. take: GUILD_QUEST.picks of a period. drop: the count is lost. */
  | { action: "takeQuest" | "dropQuest"; id: string }
  /** (G11.126) Only sent by pages from before it; the server refuses. */
  | { action: "roles"; officerName: string; memberName: string }
  /** (G11.124 G11.125) Leader only: everything of the settings page at once. */
  | { action: "profile"; description: string; joinNote: string; minLevel: number; open: boolean }
  | GuildRecruitmentAction;
export interface GuildResult {
  ok: boolean;
  reason?: string;
}

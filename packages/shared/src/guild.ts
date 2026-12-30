/** G11.7 · Shared guild cosmetics, progression, and protocol. All mutations are server-authoritative. */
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
export const guildQuestGoal = (level: number) => 30 + (level - 1) * 10;
export const guildQuestExp = 100;
export const guildRequiredExp = (level: number) => level * 100;
export const guildDay = (now: number) =>
  new Date(now + 7 * 3600_000).toISOString().slice(0, 10);
export const GUILD_ACTION = "guildAction";
export const GUILD_STATE = "guildState";
export const GUILD_RESULT = "guildResult";
/** Hunt count and guild EXP only, for players who have the guild window open. */
export const GUILD_PROGRESS = "guildProgress";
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
export interface GuildMember {
  playerId: string;
  name: string;
  level: number;
  role: GuildRole;
  avatar?: string;
  online: boolean;
  mapId?: string;
  lastSeenAt: number;
}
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
  ranking: GuildIdentity[];
  quest?: { day: string; count: number; goal: number; exp: number };
  capacity?: number;
}
export interface GuildProgress {
  level: number;
  exp: number;
  totalExp: number;
  capacity: number;
  quest?: GuildSnapshot["quest"];
}
export type GuildAction =
  /** The whole block again · watch: the guild window is open, keep it up to date until "unwatch". */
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
  | { action: "roles"; officerName: string; memberName: string };
export interface GuildResult {
  ok: boolean;
  reason?: string;
}

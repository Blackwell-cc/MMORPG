import type { GuildIdentity } from "./guild.ts";

export const GUILD_DIRECTORY_PAGE_SIZE = 20;
export interface GuildDirectoryFilter { query: string; page: number }
export const DEFAULT_GUILD_DIRECTORY: GuildDirectoryFilter = { query: "", page: 1 };
export interface GuildDirectoryEntry extends Pick<GuildIdentity, "id" | "name" | "description" | "emblem" | "color" | "level"> {
  members: number;
  capacity: number;
  /** (G11.125) Whom the guild looks for, in the leader's words, and the lowest level that may apply (1 = anyone). */
  joinNote: string;
  minLevel: number;
}
export interface GuildDirectory {
  filter: GuildDirectoryFilter;
  total: number;
  pages: number;
  guilds: GuildDirectoryEntry[];
}
export interface GuildApplication {
  guildId: string;
  guildName: string;
  emblem: string;
  color: string;
  message: string;
  status: "pending" | "declined";
  createdAt: number;
}
export interface GuildApplicant {
  playerId: string;
  name: string;
  level: number;
  message: string;
  createdAt: number;
}
export interface GuildRecruitmentView {
  directory?: GuildDirectory;
  outgoing?: GuildApplication[];
  incoming?: GuildApplicant[];
  open?: boolean;
  pendingCount: number;
  /** (G11.125) Leader and officers: what their guild asks of applicants. */
  joinNote?: string;
  minLevel?: number;
  /** (G11.125) Without a guild: the level the server will check an application with. */
  selfLevel?: number;
}
export type GuildRecruitmentAction =
  | { action: "browse"; filter: GuildDirectoryFilter }
  | { action: "apply"; guildId: string; message: string }
  | { action: "withdrawApplication"; guildId: string }
  | { action: "reviewApplication"; playerId: string; accept: boolean }
  | { action: "recruiting"; open: boolean };

export function normalizeGuildDirectoryFilter(raw: unknown): GuildDirectoryFilter {
  const v = (raw && typeof raw === "object" ? raw : {}) as Partial<GuildDirectoryFilter>;
  return {
    query: typeof v.query === "string" ? v.query.trim().slice(0, 80) : "",
    page: typeof v.page === "number" && Number.isSafeInteger(v.page) ? Math.max(1, Math.min(100_000, v.page)) : 1,
  };
}

// (G11.106) The member ranking of the guild window: most points first, at equal points whoever joined first.
import type { GuildHelp, GuildMember } from "@upclass/shared/guild.ts";

export type GuildHelpSpan = "total" | "week";
export interface GuildHelpRow {
  member: GuildMember;
  points: number;
  /** Undefined = no points yet, so no place. */
  place?: number;
}
export function guildHelpRows(members: readonly GuildMember[], help: GuildHelp | undefined, span: GuildHelpSpan): GuildHelpRow[] {
  const at = span === "total" ? 0 : 1;
  return members
    .map((member) => ({ member, points: help?.[member.playerId]?.[at] ?? 0 }))
    .sort((a, b) => b.points - a.points || (a.member.joinedAt ?? 0) - (b.member.joinedAt ?? 0) || a.member.name.localeCompare(b.member.name))
    .map((row, i) => (row.points > 0 ? { ...row, place: i + 1 } : row));
}

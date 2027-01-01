// (G11.7 review, 30 Dec 2026) Guild names and the guild description follow the character name rules:
// no swearing, no staff or NPC names, no invisible or stacked marks (shared rules/player-name.ts + naming/bad-names.ts).
import { normalizePlayerName, playerNameLength, playerNameLookKey, type PlayerNameProblem } from "@upclass/shared/rules/player-name.ts";
import { GUILD_NAME_MIN, GUILD_TEXT_MAX } from "@upclass/shared/guild.ts";
import { isBadName, newNameProblem } from "../naming/bad-names.ts";

export type GuildTextProblem = PlayerNameProblem | "too-short";

export function guildNameProblem(raw: unknown): GuildTextProblem | undefined {
  if (typeof raw !== "string" || raw.length > 200) return "too-long";
  const problem = newNameProblem(raw);
  return problem ?? (playerNameLength(raw) < GUILD_NAME_MIN ? "too-short" : undefined);
}

export const guildName = normalizePlayerName;
/** Names that look the same on screen share one key, so a copy of a known guild cannot be made. */
export const guildNameKey = playerNameLookKey;

/** One line of plain text, without control or invisible characters. */
export function guildDescription(raw: string): string {
  return raw.normalize("NFC").replace(/[\p{Cc}\p{Zl}\p{Zp}\s]+/gu, " ").replace(/[\p{Cf}\p{Co}\p{Cn}]/gu, "").trim();
}

export function guildDescriptionProblem(raw: unknown, max = GUILD_TEXT_MAX): "too-long" | "not-allowed" | undefined {
  if (typeof raw !== "string" || raw.length > max) return "too-long";
  // Word by word: the name rule joins short pieces across spaces, which a sentence would trip over.
  return guildDescription(raw).split(" ").some((word) => word !== "" && isBadName(word)) ? "not-allowed" : undefined;
}

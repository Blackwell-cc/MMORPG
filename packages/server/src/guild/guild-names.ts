// (G11.7 review, 30 Dec 2026) Guild names and the guild description follow the character name rules:
// no swearing, no staff or NPC names, no invisible or stacked marks (shared rules/player-name.ts + naming/bad-names.ts).
import { normalizePlayerName, playerNameLength, playerNameLookKey, type PlayerNameProblem } from "@upclass/shared/rules/player-name.ts";
import { GUILD_NAME_MIN, GUILD_NAME_WAITING, GUILD_TEXT_MAX } from "@upclass/shared/guild.ts";
import { isBadName, newNameProblem } from "../naming/bad-names.ts";
import type { NameMemory } from "../naming/name-memory.ts";

export type GuildTextProblem = PlayerNameProblem | "too-short";
/** (G1.46) The words staff taught the game while it runs. Without it only the built-in list counts. */
type Words = Pick<NameMemory, "problem" | "badWord">;
const BUILT_IN: Words = { problem: (raw) => newNameProblem(raw), badWord: (raw) => isBadName(raw) };

export function guildNameProblem(raw: unknown, words: Words = BUILT_IN): GuildTextProblem | undefined {
  if (typeof raw !== "string" || raw.length > 200) return "too-long";
  const problem = words.problem(raw) ?? (guildNameKey(raw) === guildNameKey(GUILD_NAME_WAITING) ? "not-allowed" : undefined);
  return problem ?? (playerNameLength(raw) < GUILD_NAME_MIN ? "too-short" : undefined);
}

export const guildName = normalizePlayerName;
/** Names that look the same on screen share one key, so a copy of a known guild cannot be made. */
export const guildNameKey = playerNameLookKey;

/** One line of plain text, without control or invisible characters. */
export function guildDescription(raw: string): string {
  return raw.normalize("NFC").replace(/[\p{Cc}\p{Zl}\p{Zp}\s]+/gu, " ").replace(/[\p{Cf}\p{Co}\p{Cn}]/gu, "").trim();
}

export function guildDescriptionProblem(raw: unknown, max = GUILD_TEXT_MAX, words: Words = BUILT_IN): "too-long" | "not-allowed" | undefined {
  if (typeof raw !== "string" || raw.length > max) return "too-long";
  // Word by word: the name rule joins short pieces across spaces, which a sentence would trip over.
  return guildDescription(raw).split(" ").some((word) => word !== "" && words.badWord(word)) ? "not-allowed" : undefined;
}

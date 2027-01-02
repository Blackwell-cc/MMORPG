/** Official community invite is configured outside the public repository. */
export const DISCORD_PATH = "/community/discord";
export function discordInvite(raw: unknown): string | undefined {
  if (typeof raw !== "string") return undefined;
  const match = /^https:\/\/(?:discord\.gg\/|discord\.com\/invite\/)([A-Za-z0-9-]{2,64})\/?$/.exec(raw.trim());
  return match ? `https://discord.gg/${match[1]}` : undefined;
}

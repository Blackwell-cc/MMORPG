import { DISCORD_PATH, discordInvite } from "@upclass/shared/discord-community.ts";
export const DISCORD_ICON = `${import.meta.env?.BASE_URL ?? "/"}art/v71/ui/discord.webp`;
export function openDiscord(): void {
  const devInvite = import.meta.env?.DEV ? discordInvite(import.meta.env.VITE_UPCLASS_DISCORD_INVITE) : undefined;
  window.open(devInvite ?? DISCORD_PATH, "_blank", "noopener,noreferrer");
}

// Kills and cards for the guild tests.
import assert from "node:assert/strict";
import type { GuildQuestCard, GuildQuestKind } from "@upclass/shared/guild.ts";
import type { GuildKill, GuildStore } from "../../src/guild/guild-store.ts";

/** A single Lv 5 monster killed by a Lv 5 hunter. */
export const kill = (id: string, over: Partial<GuildKill> = {}): GuildKill => ({
  id, typeId: "slime.leaf", mapId: "meadow-01", level: 5, hunterLevel: 5, ...over,
});
export const cardOf = (g: GuildStore, guildId: string, kind: GuildQuestKind, now: number): GuildQuestCard =>
  g.quests(guildId, now)!.cards.find((c) => c.kind === kind)!;
/** Takes today's card of this kind. */
export function take(g: GuildStore, playerId: string, kind: GuildQuestKind, now: number): GuildQuestCard {
  const taken = g.takeCard(playerId, cardOf(g, g.membership(playerId)!.id, kind, now).id, now);
  assert.equal(taken.ok, true, `${kind}: ${taken.reason}`);
  return taken.card!;
}
let n = 0;
/** Takes the card and kills all it asks for. */
export function finish(g: GuildStore, playerId: string, kind: GuildQuestKind, now: number): void {
  const card = take(g, playerId, kind, now);
  const target = { ...(card.mapId && { mapId: card.mapId }), ...(card.typeId && { typeId: card.typeId }), pack: true, together: () => true };
  for (let i = 0; i < card.goal; i++) assert.equal(g.recordKill(playerId, kill(`finish-${n++}`, target), now), true);
}

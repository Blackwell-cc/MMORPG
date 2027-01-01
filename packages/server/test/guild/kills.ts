// Kills and cards for the guild tests.
import assert from "node:assert/strict";
import { GUILD_CARDS, GUILD_QUEST, guildPeriodOf, guildPeriodStart, type GuildPeriod, type GuildQuestCard, type GuildQuestKind } from "@upclass/shared/guild.ts";
import { guildOffers, type GuildOffer } from "../../src/guild/guild-offers.ts";
import type { GuildKill, GuildStore } from "../../src/guild/guild-store.ts";

/** A single Lv 5 monster killed by a Lv 5 hunter. */
export const kill = (id: string, over: Partial<GuildKill> = {}): GuildKill => ({
  id, typeId: "slime.leaf", mapId: "meadow-01", level: 5, hunterLevel: 5, ...over,
});
/** An offer of this kind, as some day would draw it. */
export function offerOf(kind: GuildQuestKind, guildId = "guild", hunters = 3): GuildOffer {
  for (let i = 0; i < 300; i++) {
    const found = guildOffers(guildPeriodOf(kind), `try-${i}`, guildId, { level: 5, hunters }).find((o) => o.kind === kind);
    if (found) return found;
  }
  throw new Error(`no ${kind} card at level 5`);
}
/** Puts these cards on today's (this week's) board instead of the drawn ones. */
export const setBoard = (g: GuildStore, guildId: string, now: number, kinds: readonly GuildQuestKind[]): void => {
  for (const period of ["daily", "weekly"] as GuildPeriod[]) {
    const list = kinds.filter((k) => GUILD_CARDS[period].includes(k));
    if (list.length) g.setOffers(guildId, period, guildPeriodStart(period, now), list.map((k) => offerOf(k, guildId)));
  }
};
/** The guild's card of this kind, or the one on offer. A kind the day did not draw is added to the board. */
export function cardOf(g: GuildStore, guildId: string, kind: GuildQuestKind, now: number): GuildQuestCard {
  const period = guildPeriodOf(kind),
    cards = g.quests(guildId, now)!.cards.filter((c) => c.period === period),
    found = cards.find((c) => c.kind === kind && c.state !== "offered") ?? cards.find((c) => c.kind === kind);
  if (found) return found;
  const offered = cards.filter((c) => c.state === "offered").slice(0, GUILD_QUEST.offers - 1)
    .map(({ kind, mapId, mapId2, typeId, element, each }) => ({ kind, ...(mapId && { mapId }), ...(mapId2 && { mapId2 }), ...(typeId && { typeId }), ...(element && { element }), ...(each && { hunters: 3 }) }));
  g.setOffers(guildId, period, guildPeriodStart(period, now), [...offered, offerOf(kind, guildId)]);
  return g.quests(guildId, now)!.cards.find((c) => c.kind === kind)!;
}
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

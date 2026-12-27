import { FOREST_ITEMS } from "@upclass/shared/data/field-catalog.ts";
import { ITEM, ITEM_TYPES, MEADOW_LOOT_ITEM_IDS } from "@upclass/shared/data/items.ts";
import { TRADE_LINES, TRADE_QTY, type Line } from "@upclass/shared/player-interaction.ts";
import { getServices } from "../services.ts";

export type ExchangeLine = Line;

// G11.44: only fungible loot and medium/large potions. Free starter S potions
// share stacks with bought ones, so they can't safely be traded yet.
const allowed = new Set<string>([
  ITEM.slimeJelly, ...MEADOW_LOOT_ITEM_IDS,
  ...FOREST_ITEMS.filter(i => i.sell > 0).map(i => i.id),
  ITEM.hpPotionM, ITEM.hpPotionL, ITEM.mpPotionM, ITEM.mpPotionL,
]);

export function tradable(itemTypeId: string): boolean {
  return allowed.has(itemTypeId) && (ITEM_TYPES[itemTypeId]?.maxStack ?? 0) > 1;
}

export function validOffer(lines: readonly ExchangeLine[]): boolean {
  if (!Array.isArray(lines) || lines.length > TRADE_LINES) return false;
  const seen = new Set<string>();
  for (const line of lines) {
    if (!line || !tradable(line.itemTypeId) || seen.has(line.itemTypeId) ||
        !Number.isSafeInteger(line.qty) || line.qty < 1 || line.qty > TRADE_QTY) return false;
    seen.add(line.itemTypeId);
  }
  return true;
}

/** Only the server may call this, once per consumed, mutually confirmed session. */
export async function exchange(a: string, b: string, left: ExchangeLine[], right: ExchangeLine[], requestId: string): Promise<boolean> {
  const commit = getServices().exchange;
  return commit ? commit(a, b, left, right, requestId) : false;
}

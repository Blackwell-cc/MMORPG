import { boostOf } from "@upclass/shared/boosts.ts";
import { equipmentOf } from "@upclass/shared/data/equipment.ts";
import { sellPriceOf } from "@upclass/shared/data/shop.ts";
import { FOREST_ITEMS } from "@upclass/shared/data/field-catalog.ts";
import { ITEM, ITEM_TYPES, MEADOW_LOOT_ITEM_IDS, isCharacterBound } from "@upclass/shared/data/items.ts";
import { TRADE_LINES, TRADE_QTY, type Line } from "@upclass/shared/player-interaction.ts";
import { getServices } from "../services.ts";

export type ExchangeLine = Line;

// Free starter S potions
// share stacks with bought ones, so they can't safely be traded yet.
const allowed = new Set<string>([
  ITEM.slimeJelly,
  ...MEADOW_LOOT_ITEM_IDS,
  ...FOREST_ITEMS.filter((i) => i.sell > 0).map((i) => i.id),
  ITEM.hpPotionM,
  ITEM.hpPotionL,
  ITEM.mpPotionM,
  ITEM.mpPotionL,
]);

export function tradeGear(id: string): boolean {
  return (id === ITEM.amberRing || !!equipmentOf(id)) && (sellPriceOf(id) ?? 0) > 0 && ITEM_TYPES[id]?.maxStack === 1;
}

export function validCoins(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

export function tradable(itemTypeId: string): boolean {
  if(itemTypeId==="wtfb-shard"||itemTypeId==="fsq-shard"||itemTypeId==="guardian-core"||itemTypeId==="oakheart-fragment"||isCharacterBound(itemTypeId))return false;
  return boostOf(itemTypeId)?.bound === false || tradeGear(itemTypeId) || (allowed.has(itemTypeId) && (ITEM_TYPES[itemTypeId]?.maxStack ?? 0) > 1);
}

export function validOffer(lines: readonly ExchangeLine[]): boolean {
  if (!Array.isArray(lines) || lines.length > TRADE_LINES) return false;
  const seen = new Set<string>();
  for (const line of lines) {
    if (
      !line ||
      typeof line.itemTypeId !== "string" ||
      !tradable(line.itemTypeId) ||
      !Number.isSafeInteger(line.qty) ||
      line.qty < 1 ||
      line.qty > TRADE_QTY
    )
      return false;
    const gear = tradeGear(line.itemTypeId);
    if (
      gear
        ? line.qty !== 1 || typeof line.stackId !== "string" || !line.stackId
        : line.stackId !== undefined || line.quality !== undefined || line.forgeLevel !== undefined
    )
      return false;
    const key = gear ? "gear:" + line.stackId : "stack:" + line.itemTypeId;
    if (seen.has(key)) return false;
    seen.add(key);
  }
  return true;
}

/** Only the server may call this, once per consumed, mutually confirmed session. */
export async function exchange(
  a: string,
  b: string,
  left: ExchangeLine[],
  right: ExchangeLine[],
  requestId: string,
  coins: [number, number] = [0, 0],
): Promise<boolean> {
  const commit = getServices().exchange;
  return commit ? commit(a, b, left, right, requestId, coins) : false;
}

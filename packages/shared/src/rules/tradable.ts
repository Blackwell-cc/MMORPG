import { boostOf } from "../boosts.ts";
import { equipmentOf } from "../data/equipment.ts";
import { sellPriceOf } from "../data/shop.ts";
import { FOREST_ITEMS } from "../data/field-catalog.ts";
import { ITEM, ITEM_TYPES, MEADOW_LOOT_ITEM_IDS, isCharacterBound } from "../data/items.ts";

// Free starter small potions share stacks with purchased ones; they cannot be traded safely yet.
const allowed = new Set<string>([
  ITEM.slimeJelly, ...MEADOW_LOOT_ITEM_IDS,
  ...FOREST_ITEMS.filter(i => i.sell > 0).map(i => i.id),
  ITEM.hpPotionM, ITEM.hpPotionL, ITEM.mpPotionM, ITEM.mpPotionL,
]);
export function tradeGear(id: string): boolean {
  return (id === ITEM.amberRing || !!equipmentOf(id)) && (sellPriceOf(id) ?? 0) > 0 && ITEM_TYPES[id]?.maxStack === 1;
}
export function tradable(itemTypeId: string): boolean {
  if (itemTypeId === "wtfb-shard" || itemTypeId === "fsq-shard" || itemTypeId === "guardian-core" || itemTypeId === "oakheart-fragment" || isCharacterBound(itemTypeId)) return false;
  return boostOf(itemTypeId)?.bound === false || tradeGear(itemTypeId) || (allowed.has(itemTypeId) && (ITEM_TYPES[itemTypeId]?.maxStack ?? 0) > 1);
}

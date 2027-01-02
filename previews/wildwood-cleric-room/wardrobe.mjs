// Only loaded by the isolated W-01 playtest processes. The normal game catalogue is unchanged.
import { EQUIPMENT } from '@upclass/shared/data/equipment.ts';
import { ITEM_TYPES, CLASS_KITS } from '@upclass/shared/data/items.ts';
import draft from '../../coord/wildwood-monsters-v3/drops.json' with { type: 'json' };
export const stock = Object.fromEntries(CLASS_KITS.cleric);
export function wardrobe(style) {
  const items = draft.gear.filter((g) => g.branch === (style === 'dawn' ? 'Dawn Bishop' : 'Apostate'));
  if (items.length !== 5 || new Set(items.map((g) => g.slot)).size !== 5) throw Error('Invalid W-01 kit');
  for (const { slot, id: itemTypeId, name } of items) {
    const hand = slot === 'right-hand' ? 'staff' : slot === 'left-hand' ? 'spellbook' : undefined;
    EQUIPMENT[itemTypeId] = { itemTypeId, slot, hand, minLevel: 20, status: 'experimental' };
    ITEM_TYPES[itemTypeId] = { itemTypeId, name, maxStack: 1 };
  }
  return Object.fromEntries(items.map((g) => [g.slot, g.id]));
}

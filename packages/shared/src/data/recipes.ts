import { ITEM } from "./items.ts";

/** ทุ่งใบอ่อน · ผลผลิตหนึ่งขวดต่อสูตร ตาม data/Monster/loot/recipes.json */
export interface PotionRecipe {
  readonly itemTypeId: string;
  readonly ingredients: readonly { readonly itemTypeId: string; readonly qty: number }[];
}

export const BREW_MAX_QTY = 999;

export const POTION_RECIPES: readonly PotionRecipe[] = [
  {
    itemTypeId: ITEM.hpPotionS,
    ingredients: [{ itemTypeId: ITEM.hibiscus, qty: 2 }, { itemTypeId: ITEM.slimeJelly, qty: 1 }],
  },
  {
    itemTypeId: ITEM.hpPotionM,
    ingredients: [{ itemTypeId: ITEM.hibiscus, qty: 5 }, { itemTypeId: ITEM.slimeJelly, qty: 3 }],
  },
  {
    itemTypeId: ITEM.mpPotionM,
    ingredients: [{ itemTypeId: ITEM.bluebell, qty: 5 }, { itemTypeId: ITEM.purpleMushroom, qty: 3 }],
  },
];

import { POTION_RECIPES, type PotionRecipe } from "./recipes.ts";
import { TOWER_RECIPES } from "./tower.generated.ts";
import { WEST_OPEN } from "./west-access.ts";

// Use the existing inventory transaction and replay key. Fees never come from clients.
export type WorkshopRecipe = PotionRecipe & { readonly fee?:number };
export const WORKSHOP:readonly WorkshopRecipe[] = [
  ...POTION_RECIPES,
  ...(WEST_OPEN ? TOWER_RECIPES.map(r=>({
    itemTypeId:r.output, fee:r.fee,
    ingredients:r.ingredients.map(m=>({itemTypeId:m.id,qty:m.qty})),
  })) : []),
];

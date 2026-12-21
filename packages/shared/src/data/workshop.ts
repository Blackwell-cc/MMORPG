import { AMBER_RECIPES } from "./amber.generated.ts";
import { MILL_RECIPES } from "./windmill.generated.ts";
import { POTION_RECIPES, type PotionRecipe } from "./recipes.ts";
import { TOWER_RECIPES } from "./tower.generated.ts";
import { CAMP_RECIPES } from "./camp.generated.ts";
import { AMBER_OPEN, MILL_OPEN, CAMP_OPEN, WEST_OPEN } from "./west-access.ts";

export const GEAR_RECIPES = [...(WEST_OPEN ? TOWER_RECIPES : []), ...(CAMP_OPEN ? CAMP_RECIPES : []), ...(MILL_OPEN ? MILL_RECIPES : []), ...(AMBER_OPEN ? AMBER_RECIPES : [])];

// Use the existing inventory transaction and replay key. Fees never come from clients.
export type WorkshopRecipe = PotionRecipe & { readonly fee?:number };
export const WORKSHOP:readonly WorkshopRecipe[] = [
  ...POTION_RECIPES,
  ...GEAR_RECIPES.map(r=>({
    itemTypeId:r.output, fee:r.fee,
    ingredients:r.ingredients.map(m=>({itemTypeId:m.id,qty:m.qty})),
  })),
];

/** (G7.30) NPC ที่ทำของตาม WORKSHOP · เซิร์ฟเวอร์ (item-service runBrew · TownRoom answerBrew) และแผงที่มาของไอเทมอ่านค่านี้ */
export const WORKSHOP_NPC = "potion-seller";

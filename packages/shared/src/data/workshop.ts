import { FURNACE_RECIPES } from "./furnace-gear.ts";
import { QUEEN_RECIPES } from "./queen.ts";
import { GUARDIAN_RECIPES } from "./guardian.ts";
import { OAK_RECIPES } from "./oakheart.ts";
import { AMBER_RECIPES } from "./amber.generated.ts";
import { MILL_RECIPES } from "./windmill.generated.ts";
import { POTION_RECIPES, type PotionRecipe } from "./recipes.ts";
import { TOWER_RECIPES } from "./tower.generated.ts";
import { CAMP_RECIPES } from "./camp.generated.ts";
import { AMBER_OPEN, MILL_OPEN, CAMP_OPEN, QUEEN_OPEN, WEST_OPEN } from "./west-access.ts";

const mapRecipes = [...FURNACE_RECIPES,...(QUEEN_OPEN ? QUEEN_RECIPES : []),...OAK_RECIPES,...GUARDIAN_RECIPES, ...(WEST_OPEN ? TOWER_RECIPES : []), ...(CAMP_OPEN ? CAMP_RECIPES : []), ...(MILL_OPEN ? MILL_RECIPES : []), ...(AMBER_OPEN ? AMBER_RECIPES : [])];

// G7.138: inherit the existing unlock, material quantities and fee per hand.
const knivesBySword:Readonly<Record<string,string>> = {
  "oakheart-sword":"oakheart-dagger","wt-saber":"wt-dagger","cc-saber":"cc-dagger",
  "wb-saber":"wb-dagger","ag-saber":"ag-dagger",
};
export const GEAR_RECIPES = [...mapRecipes,...mapRecipes.flatMap(recipe=>{
  const id=knivesBySword[recipe.output];
  return id?[{...recipe,output:id},{...recipe,output:id+"-off"}]:[];
})];

// Use the existing inventory transaction and replay key. Fees never come from clients.
export type WorkshopRecipe = PotionRecipe & { readonly key?:string; readonly fee?:number };
export const WORKSHOP:readonly WorkshopRecipe[] = [
  ...POTION_RECIPES,
  {key:"wtfb-hp",itemTypeId:"potion.hp-m",ingredients:[{itemTypeId:"wtfb-leaf",qty:1}]},
  {key:"wtfb-mp",itemTypeId:"potion.mp-m",ingredients:[{itemTypeId:"wtfb-dew",qty:1}]},
  ...(QUEEN_OPEN ? [
    {key:"fsq-hp",itemTypeId:"potion.hp-m",ingredients:[{itemTypeId:"fsq-seed",qty:1}]},
    {key:"fsq-mp",itemTypeId:"potion.mp-m",ingredients:[{itemTypeId:"fsq-dew",qty:1}]},
  ] : []),
  {key:"guardian-hp",itemTypeId:"potion.hp-m",ingredients:[{itemTypeId:"guardian-fungus",qty:1}]},
  {key:"guardian-mp",itemTypeId:"potion.mp-m",ingredients:[{itemTypeId:"guardian-dew",qty:1}]},
  {key:"oakheart-hp",itemTypeId:"potion.hp-m",ingredients:[{itemTypeId:"oakheart-berry",qty:1}]},
  {key:"oakheart-mp",itemTypeId:"potion.mp-m",ingredients:[{itemTypeId:"oakheart-bell",qty:1}]},
  ...GEAR_RECIPES.map(r=>({
    itemTypeId:r.output, fee:r.fee,
    ingredients:r.ingredients.map(m=>({itemTypeId:m.id,qty:m.qty})),
  })),
];

/** (G6.112) รหัสที่ใช้สั่งสูตรนี้ · ยาเดียวกันมีหลายสูตรได้ จึงใช้ key ก่อน */
export const recipeKey = (r: WorkshopRecipe): string => r.key ?? r.itemTypeId;
/** (G6.112) สูตรอุปกรณ์ (มีค่าแรง แม้เป็น 0) ไม่ใช่ยา */
export const isGearRecipe = (r: WorkshopRecipe): boolean => r.fee !== undefined;
/** (G6.112) ทำได้กี่ชิ้นจากเหรียญและวัตถุดิบที่มี · อุปกรณ์ทีละ 1 ชิ้นและเหรียญต้องพอ */
export function craftable(r: WorkshopRecipe, wallet: number, have: (itemTypeId: string) => number, maxQty: number): number {
  const cap = r.fee === undefined ? maxQty : wallet >= r.fee ? 1 : 0;
  return Math.min(cap, ...r.ingredients.map((m) => Math.floor(have(m.itemTypeId) / m.qty)));
}

/** (G7.30) NPC ที่ทำของตาม WORKSHOP · เซิร์ฟเวอร์ (item-service runBrew · TownRoom answerBrew) และแผงที่มาของไอเทมอ่านค่านี้ */
export const WORKSHOP_NPC = "potion-seller";

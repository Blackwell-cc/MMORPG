// G8.44 · Existing drops only. Groups are disjoint; mixed unlocked stacks may satisfy a group.
export interface ForgeMaterialNeed { id:string;qty:number;alternatives?:readonly string[];label?:string }
export const FORGE_L10_ORES=["cv-moss-scarab-material","cv-geode-crab-material"] as const;
export const FORGE_L10_COMMON=["hw-thorn-chestnut-material","hw-longwing-hornet-material","hw-bank-finskip-material",
 "cv-prism-bloom-material","cv-lantern-mimic-material","pb-spiral-pod-material","pb-goldwind-material","pb-pollen-gulper-material"] as const;
export const FORGE_L10_COMMON_COST=[8,12,18,24,32,44,60,80,104,140] as const;
// Assassin's class-training pair keeps its original equip Lv5; class access is Lv10.
export const classTrainingBlade=(id:string)=>id==="training-dagger"||id==="training-dagger-off";
export function forgeMaterialIds(need:ForgeMaterialNeed):readonly string[]{return [need.id,...need.alternatives??[]];}
export function forgeMaterialCount(need:ForgeMaterialNeed,stacks:Iterable<{itemTypeId:string;qty:number;locked?:boolean}>):number{
 const ids=forgeMaterialIds(need);let total=0;for(const s of stacks)if(!s.locked&&ids.includes(s.itemTypeId))total+=s.qty;return total;
}
export function level10ForgeMaterials(equipmentLevel:number|undefined,level:number,oreQty:number):ForgeMaterialNeed[]|undefined{
 if(equipmentLevel===undefined||equipmentLevel<10||equipmentLevel>=15)return;
 const common=FORGE_L10_COMMON_COST[level];if(common===undefined)return;
 return [{id:FORGE_L10_ORES[0],alternatives:FORGE_L10_ORES.slice(1),qty:oreQty,label:"แร่ถ้ำผลึก (ใช้ปนกันได้)"},
  {id:FORGE_L10_COMMON[0],alternatives:FORGE_L10_COMMON.slice(1),qty:common,label:"วัสดุเสริมช่วง Lv.10 (ใช้ปนกันได้)"}];
}

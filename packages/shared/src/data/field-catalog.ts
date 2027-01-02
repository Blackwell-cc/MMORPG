import {PB40_GEAR} from "./pb40-gear.ts";
import {SUN_GEAR} from "./sun-gear.ts";
import { SOUL_GEAR, SOUL_FAMILIES } from "./soul-gear.ts";
import {WHITECROWN_ITEMS,WHITECROWN_GEAR,WHITECROWN_SETS,WHITECROWN_FAMILIES} from "./whitecrown-gear.ts";
import {EMBERCLIFF_ITEMS,EMBERCLIFF_GEAR,EMBERCLIFF_SET,EMBERCLIFF_FAMILIES} from "./embercliff-gear.ts";
import {RING_ITEMS,RING_GEAR,RING_SETS,RING_SET_BY_ID} from "./moon-storm-gear.ts";
import {PLUM_GEAR_ITEMS,PLUM_GEAR,PLUM_SETS,PLUM_SET_BY_ID} from "./plum-gear.ts";
import { PLUM_ITEMS } from "./plum-ridge-monsters.ts";
import {PINE_ITEMS,PINE_GEAR,PINE_SETS,PINE_SET_BY_ID} from "./pine-gear.ts";
import {FURNACE_GEAR,FURNACE_ITEMS,FURNACE_SET} from "./furnace-gear.ts";
import {QUEEN_ITEMS,QUEEN_GEAR,QUEEN_SET} from "./queen.ts";
import { WIND_ITEMS,WIND_SETS,WIND_GEAR,WIND_SET_BY_ID } from "./windward-gear.ts";
import {GUARDIAN_ITEMS,GUARDIAN_GEAR,GUARDIAN_SET} from "./guardian.ts";
import { KNIVES, KNIFE_ITEMS, PAIRS } from "./assassin-pairs.ts";
import {OAK_GEAR,OAK_ITEMS,OAK_SET} from "./oakheart.ts";
import {WARDEN_GEAR,WARDEN_ITEMS,WARDEN_SET} from "./crystal-warden.ts";
import {POLLEN_ITEMS,POLLEN_GEAR,POLLEN_SETS,POLLEN_SET_BY_ID} from "./pollen-gear.ts";
import { AMBER_ITEMS,AMBER_GEAR,AMBER_SETS,AMBER_SET_BY_ID } from "./amber.generated.ts";
import { MILL_ITEMS,MILL_GEAR,MILL_SETS,MILL_SET_BY_ID } from "./windmill.generated.ts";
import {CAMP_ITEMS,CAMP_GEAR,CAMP_SETS,CAMP_SET_BY_ID} from "./camp.generated.ts";
import {TOWER_ITEMS,TOWER_GEAR,TOWER_SETS,TOWER_SET_BY_ID} from "./tower.generated.ts";
import * as stairs from "./stairs.generated.ts";
import { ACCESSORY_SETS, NEW_ACCESSORIES, accessorySellPrices, type SetTier } from "./accessories.ts";
import {CRYSTAL_ITEMS,CRYSTAL_GEAR,CRYSTAL_SETS,CRYSTAL_SET_BY_ID} from "./crystal-gear.generated.ts";
// Shared clothes retain their original behavior without a matching Assassin blade.
function knifeSet(name:string,legacy:string[],hp:number,crit:number){
  return {name,legacy,tiers:[{count:2,bonus:{hp}},{count:3,bonus:{crit}}]};
}
export const KNIFE_SETS = {
  traveler:knifeSet("นักเดินทางใบโอ๊ก",["top.traveler-outfit","bottom.traveler-pants"],4,25),
  tracker:knifeSet("พรานป่า",["top.tracker-outfit","bottom.tracker-pants"],6,35),
  training:knifeSet("ฝึกหัด",["top.training-shirt","bottom.training-pants"],6,35),
  wolf:knifeSet("หมาป่าคราม",["top.azure-wolf-outfit","bottom.azure-wolf-pants"],8,55),
  moon:knifeSet("จ่าฝูงจันทรา",["top.moon-alpha-outfit","bottom.moon-alpha-pants"],10,75),
  wasp:knifeSet("เหล็กในปีกใส",["hw-fin-collar","hw-burr-knees"],8,55),
};
const BASE_SETS={...KNIFE_SETS,...stairs.SETS,...TOWER_SETS,...CAMP_SETS,...MILL_SETS,...AMBER_SETS,...CRYSTAL_SETS,...POLLEN_SETS,...WIND_SETS,...RING_SETS,moltenfury:EMBERCLIFF_SET,...WHITECROWN_SETS,...PINE_SETS,...PLUM_SETS,furnace:FURNACE_SET,sunscythe:QUEEN_SET,guardian:GUARDIAN_SET,oakheart:OAK_SET,warden:WARDEN_SET};
type SetId=keyof typeof BASE_SETS;
// (G7.193) Steps of a set come from the accepted register: 3/4 pieces, or 3/4/5 with its accessory. Rime Lion uses 4/5/6.
// The six old dagger sets have no matching head, so they keep 2/3 until one exists. Names still come from each set's own file.
const planned=new Map(ACCESSORY_SETS.filter(s=>!s.waitsForHead).map(s=>[s.id,s.tiers]));
export const SETS=Object.fromEntries(Object.entries(BASE_SETS).map(([id,set])=>[id,{...set,tiers:planned.get(id)??set.tiers}])) as
  unknown as {readonly [K in SetId]:Omit<typeof BASE_SETS[K],"tiers"> & {readonly tiers:readonly SetTier[]}};
export const SET_BY_ID:Readonly<Record<string,SetId>>={...SOUL_FAMILIES,...stairs.SET_BY_ID,
  ...Object.fromEntries(PAIRS.flatMap(({id,family})=>[[id,family],[id+"-off",family]] as const)),
  ...Object.fromEntries(hollow.HOLLOW_SET_ADDITIONS.map(id=>[id,id.startsWith("hw-maple-")?"maple" as const:"slate" as const])),
  ...TOWER_SET_BY_ID,...CAMP_SET_BY_ID,...MILL_SET_BY_ID,...AMBER_SET_BY_ID,...CRYSTAL_SET_BY_ID,...POLLEN_SET_BY_ID,...WIND_SET_BY_ID,...RING_SET_BY_ID,...EMBERCLIFF_FAMILIES,...WHITECROWN_FAMILIES,...PINE_SET_BY_ID,...PLUM_SET_BY_ID,
  ...Object.fromEntries(FURNACE_GEAR.filter(i=>i.slot!=="accessory-1" && i.slot!=="left-hand").map(i=>[i.id,"furnace" as const])),
  ...Object.fromEntries(QUEEN_GEAR.filter(i=>i.slot!=="accessory-1" && i.slot!=="left-hand").map(i=>[i.id,"sunscythe" as const])),
  ...Object.fromEntries(GUARDIAN_GEAR.filter(i=>i.slot!=="accessory-1").map(i=>[i.id,"guardian" as const])),
  ...Object.fromEntries(OAK_GEAR.filter(g=>g.slot!=="accessory-1").map(g=>[g.id,"oakheart" as const])),
  ...Object.fromEntries(WARDEN_GEAR.map(g=>[g.id,"warden" as const])),
  // (G7.193) The accessory of a set is its final piece, old boss rings included.
  ...Object.fromEntries(ACCESSORY_SETS.flatMap(s=>s.accessoryId?[[s.accessoryId,s.id as SetId]]:[]))};
export const ASSASSIN_SET_BY_ID:typeof SET_BY_ID={...SET_BY_ID,
  ...Object.fromEntries(Object.entries(KNIFE_SETS).flatMap(([key,set])=>set.legacy.map(id=>[id,key as keyof typeof KNIFE_SETS]))),
};
import * as hollow from "./forest-loot.generated.ts";
import {STAIRS_GEAR, STAIRS_ITEMS} from "./stairs.generated.ts";
const DROPPED_GEAR = [...hollow.FOREST_GEAR,...STAIRS_GEAR,...TOWER_GEAR,...CAMP_GEAR,...MILL_GEAR,...AMBER_GEAR,...CRYSTAL_GEAR,...POLLEN_GEAR,...WARDEN_GEAR,...OAK_GEAR,...KNIVES,...GUARDIAN_GEAR,...WIND_GEAR,...PINE_GEAR,...PLUM_GEAR,...QUEEN_GEAR,...FURNACE_GEAR,...RING_GEAR,...EMBERCLIFF_GEAR,...WHITECROWN_GEAR,...PB40_GEAR,...SUN_GEAR] as const;
export const FIELD_GEAR = [...DROPPED_GEAR,...SOUL_GEAR,...NEW_ACCESSORIES.map(({id,level,stats,bonus})=>({id,slot:"accessory-1" as const,kind:null,level,stats,bonus}))] as const;
// Only worn pieces with a visible sprite occupy appearance digits.
export const FOREST_GEAR = FIELD_GEAR.filter(i=>!i.id.startsWith("sb-gear-") && i.slot!=="accessory-1");
const DROPPED_ITEMS = [...hollow.FOREST_ITEMS,...STAIRS_ITEMS,...TOWER_ITEMS,...CAMP_ITEMS,...MILL_ITEMS,...AMBER_ITEMS,...CRYSTAL_ITEMS,...POLLEN_ITEMS,...WARDEN_ITEMS,...OAK_ITEMS,...KNIFE_ITEMS,...GUARDIAN_ITEMS,...WIND_ITEMS,...PINE_ITEMS,...PLUM_ITEMS,...PLUM_GEAR_ITEMS,...QUEEN_ITEMS,...FURNACE_ITEMS,...RING_ITEMS,...EMBERCLIFF_ITEMS,...WHITECROWN_ITEMS] as const;
// Whitecrown has its own approved accessory price; its class-II sword must not set prices for other unreleased maps.
const accessorySell = accessorySellPrices(DROPPED_ITEMS, DROPPED_GEAR.filter(g=>!g.id.startsWith("wc-")&&!g.id.startsWith("sr-")));
/** sell 0 = no price yet: an accessory of a map that is not open, above every level with a price to follow. */
export const FOREST_ITEMS = [...DROPPED_ITEMS,...SOUL_GEAR,...NEW_ACCESSORIES.map(({id,name,level,description})=>
  ({id,name,maxStack:1,pool:"mapRare",sell:id==="acc-whitecrown"?2288:(id==="acc-shadow-veil"||id==="acc-ember-core")?1760:accessorySell(level),grade:"common" as const,description}))] as const;

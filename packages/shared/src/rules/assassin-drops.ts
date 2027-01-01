import { PAIRS } from "../data/assassin-pairs.ts";
import type { DropChance, MonsterTypeDef } from "../data/slime.ts";
import { KNIFE_SETS } from "../data/field-catalog.ts";
import { accessoryDrops, accessoryOf } from "../data/accessories.ts";
import { pickOdds } from "./combat.ts";

type Blade = typeof PAIRS[number]["art"];
// Map matters: several outer regions borrow a species from an inner map.
// Oakheart has its own personal-loot table. Only use live monsters for other pairs.
export const BLADE_HUNTS: Record<string,Record<string,readonly Blade[]>> = {
  "meadow-01":{
    "leaf-slime":["traveler"],puffcap:["training"],"sprout-bun":["tracker"],
    "pebble-crab":["tracker","wolf"],"acorn-beetle":["young"],"rookie-goblin":["young","wolf"],
  },
  "hollowwood-01":{
    "longwing-hornet":["wasp"],"log-grub":["moon"],"slate-pangolin":["slate"],
    "maple-fang":["maple","ring"],
  },
  "crystal-cavern-01":{"cave-geode-crab":["crystal"],"cave-lantern-mimic":["crystal"],"cave-amber-seed":["warden"]},
  "pollen-bells-01":{"pb-petal-fox":["pollen"],"pb-pollen-gulper":["pollen"]},
  "forest-stairs-01":{"stairs-ringtail-civet":["ember"],"stairs-ember-squirrel":["ember"],
    "stairs-gale-hawk":["solar"],"stairs-sunhorn-ram":["solar"]},
  "watchtower-01":{"tower-blossom-mantis":["tower"],"tower-hearth-boar":["tower"]},
  "caravan-camp-01":{"camp-coal-pot":["camp"],"camp-red-bluff-bison":["camp"]},
  "windmill-bluff-01":{"mill-samara-scorpion":["mill"],"mill-mill-fist":["mill"]},
  "amber-root-01":{"grove-timber-sawyer":["amber"],"grove-heartroot-wraith":["amber"]},
};
const byArt=new Map(PAIRS.map(p=>[p.art,p.id]));
const cached=new WeakMap<readonly DropChance[], Map<string,readonly DropChance[]>>();
type Source=Pick<MonsterTypeDef,"codexKey"|"drops"|"typeId">;
/** The drop table of this monster on this map: its own table, then paired blades, then the accessories of the map. */
export function fieldDrops(map:string,monster:Source):readonly DropChance[]{
  return accessoryRows(map,monster.typeId,bladeDrops(map,monster));
}

const withAccessories=new WeakMap<readonly DropChance[], Map<string,readonly DropChance[]>>();
/**
 * (G7.193) Accessories of the register use only the share where nothing dropped, so every other row keeps its odds.
 * An accessory belongs to one map: the amber ring leaves every table outside the first meadow, borrowed monsters included.
 */
function accessoryRows(map:string,typeId:string,base:readonly DropChance[]):readonly DropChance[]{
  const add=accessoryDrops(map,typeId);
  const away=(d:DropChance)=>(accessoryOf(d.itemTypeId)?.mapId??map)!==map;
  const retire=base.some(away);
  if(!add.length && !retire)return base;
  const cache=withAccessories.get(base)??new Map<string,readonly DropChance[]>();
  const tag=map+"/"+typeId;
  const known=cache.get(tag);
  if(known)return known;
  // Taking a row out of independent draws would raise the others. Fix their winner odds first, then the share becomes no drop.
  const odds=pickOdds(base);
  const rows:DropChance[]=retire
    ? base.filter(d=>!away(d)).map(d=>({...d,selection:"exclusive",chance:odds.get(d)??0,winnerChance:odds.get(d)??0}))
    : [...base];
  for(const [itemTypeId,ppm] of add)rows.push({itemTypeId,chance:ppm/1e6,winnerChance:ppm/1e6,
    selection:"spare",min:1,max:1,pool:"mapRare"});
  cache.set(tag,rows);
  withAccessories.set(base,cache);
  return rows;
}

function bladeDrops(map:string,monster:Source):readonly DropChance[]{
  const {codexKey:key,drops}=monster;
  if(!key)return drops;
  const designs=BLADE_HUNTS[map]?.[key];
  if(!designs?.length)return drops;
  const cache=cached.get(drops)??new Map<string,readonly DropChance[]>();
  const tag=map+"/"+key;
  const known=cache.get(tag);
  if(known)return known;
  // Reserve one fifth of existing equipment odds. Convert independent draws to
  // exclusive winner weights before splitting, retaining all non-equipment odds.
  const weights=pickOdds(drops);
  const rows:DropChance[]=[];
  let budget=0;
  for(const d of drops){
    const p=weights.get(d)??0;
    const share=d.pool==="equipment"?p*.20:0;
    budget+=share;
    rows.push({...d,selection:"exclusive",chance:p-share,winnerChance:p-share});
  }
  if(!budget)return drops;
  for(const design of designs){
    const id=byArt.get(design)!;
    const part=design==="ring" ? .2 : designs.includes("ring") ? .8 : 1/designs.length;
    // Wolf and Moon clothing previously had no live source. Share the same allocation.
    const parts=[id,id+"-off"];
    if(design==="moon"||design==="wolf")parts.push(...KNIFE_SETS[design].legacy);
    const chance=budget*part/parts.length;
    for(const itemTypeId of parts)rows.push({itemTypeId,chance,winnerChance:chance,
      selection:"exclusive",min:1,max:1,pool:"equipment"});
  }
  cache.set(tag,rows);
  cached.set(drops,cache);
  return rows;
}

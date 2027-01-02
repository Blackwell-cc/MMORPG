import { equipmentOf, activeEquipment, fitsSlot, type GearRole } from "../data/equipment.ts";
import { KNIFE_SETS, ASSASSIN_SET_BY_ID, SETS } from "../data/field-catalog.ts";
import { CAPS, type Quality } from "../data/meadow-quality.ts";

export type SetKey = keyof typeof SETS;
/** Rime Lion and Mirror Fang count their hands separately; every other set counts both hands as one piece. */
export const handsApart = (family: SetKey): boolean => family === "rimelion" || family === "solarlion" || family === "mirrorfang" || family === "whitecrownlion" || family === "whitecrowndrake";
type Bonuses = Partial<Record<Quality["options"][number]["id"],number>>;
// Caller has already resolved class restrictions and reduced equipment to one instance per slot.
export function gearSets(worn:readonly {slot:string;itemTypeId:string}[], prefer:SetKey="maple", role?:GearRole){
  const keys=["maple","slate","pennant","caravan","windmill","amber","crystal","pollen","windward","pine","plum","eclipse","stormseal","coilguard","spiritguide","rimelion","mirrorfang","mistbell","amberspear","solarscribe","solarlion","jadeseal","moltenfury","whitecrownlion","whitecrowndrake","warden","oakheart","guardian","sunscythe","furnace",...Object.keys(KNIFE_SETS)] as SetKey[];
  const groups=Object.fromEntries(keys.map(key=>[key,new Set<string>()])) as Record<SetKey,Set<string>>;
  for(const {itemTypeId:id,slot} of worn){
    const family=Object.hasOwn(ASSASSIN_SET_BY_ID,id)?ASSASSIN_SET_BY_ID[id]:undefined;
    if(!fitsSlot(equipmentOf(id),slot) || (role && !activeEquipment(slot,id,role)))continue;
    // Duplicate slots never count twice.
    if(family)groups[family].add(!handsApart(family as SetKey) && slot.endsWith("-hand")?"hand":slot.startsWith("accessory-")?"accessory":slot);
  }
  const counts=Object.fromEntries(keys.map(k=>[k,
    Object.hasOwn(KNIFE_SETS,k)&&!groups[k].has("hand")?0:groups[k].size
  ])) as Record<SetKey,number>;
  // (G7.193) A set is on from its own first step: 3 pieces, or 2 for the old dagger sets. Most pieces wins, then the preferred one.
  const on=keys.filter(k=>counts[k]>=SETS[k].tiers[0]!.count);
  const best=Math.max(0,...on.map(k=>counts[k]));
  const active=!on.length?null:on.includes(prefer)&&counts[prefer]>=best?prefer:on.find(k=>counts[k]>=best)!;
  const bonus:Bonuses={};
  if(active)for(const tier of SETS[active].tiers){
    if(counts[active]<tier.count)continue;
    for(const [k,n] of Object.entries(tier.bonus) as [keyof Bonuses,number][])bonus[k]=(bonus[k]??0)+n;
  }
  return {active,counts,bonus};
}
export function combineSetOptions(rolled:Bonuses,extra:Bonuses){
  const total={...rolled};
  for(const key of Object.keys(extra) as (keyof Bonuses)[]){
    total[key]=Math.min(CAPS[key],(total[key]??0)+(extra[key]??0));
  }
  return total;
}

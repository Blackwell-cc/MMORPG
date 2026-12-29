import { equipmentOf, activeEquipment, type EquipmentClass } from "../data/equipment.ts";
import { SET_BY_ID, SETS } from "../data/field-catalog.ts";
import { CAPS, type Quality } from "../data/meadow-quality.ts";

export type SetKey = keyof typeof SETS;
type Bonuses = Partial<Record<Quality["options"][number]["id"],number>>;
// Caller has already resolved class restrictions and reduced equipment to one instance per slot.
export function gearSets(worn:readonly {slot:string;itemTypeId:string}[], prefer:SetKey="maple", role?:EquipmentClass){
  const groups={guardian:new Set<string>(),oakheart:new Set<string>(),amber:new Set<string>(),windmill:new Set<string>(),caravan:new Set<string>(),pennant:new Set<string>(),maple:new Set<string>(),slate:new Set<string>(),crystal:new Set<string>(),pollen:new Set<string>(),warden:new Set<string>()};
  for(const {itemTypeId:id,slot} of worn){
    const family=Object.hasOwn(SET_BY_ID,id)?SET_BY_ID[id]:undefined;
    if(equipmentOf(id)?.slot!==slot || (role && !activeEquipment(slot,id,role)))continue;
    if(family)groups[family].add(slot.endsWith("-hand")?"hand":slot);
  }
  const counts={guardian:groups.guardian.size,oakheart:groups.oakheart.size,amber:groups.amber.size,windmill:groups.windmill.size,caravan:groups.caravan.size,pennant:groups.pennant.size,maple:groups.maple.size,slate:groups.slate.size,crystal:groups.crystal.size,pollen:groups.pollen.size,warden:groups.warden.size};
  const keys:SetKey[]=["maple","slate","pennant","caravan","windmill","amber","crystal","pollen","warden","oakheart","guardian"];
  const best=Math.max(...Object.values(counts));
  const active=best<2?null:counts[prefer]>=best?prefer:keys.find(k=>counts[k]>=best)!;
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

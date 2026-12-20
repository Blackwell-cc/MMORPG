import { FOREST_TYPES, STAIRS_TYPES, TOWER_TYPES, CAMP_TYPES } from "@upclass/shared/data/forest-monsters.ts";
import { meadowVariants } from "@upclass/shared/data/meadow-levels.ts";
import type { MonsterTypeDef } from "@upclass/shared/data/slime.ts";

// Use the same level bands as the beta with main quests enabled. Repeated homes are not new species.
function indexField(types: readonly MonsterTypeDef[]) {
  const groups = new Map<string, MonsterTypeDef[]>();
  for (const m of types) {
    const key=m.codexKey ?? m.typeId;
    if (!groups.has(key)) groups.set(key,[]);
    groups.get(key)!.push(m);
  }
  const species = [...groups.values()].map(rows=>{
    const levels=rows.map(m=>m.level!);
    const low=Math.min(...levels),high=Math.max(...levels);
    return { ...rows[0]!, low, high };
  });
  const items = new Map<string, {monster:string; chance:number; pool:string}[]>();
  for(const m of species) for(const d of m.drops){
    if(!items.has(d.itemTypeId))items.set(d.itemTypeId,[]);
    items.get(d.itemTypeId)!.push({monster:m.name,chance:d.winnerChance??d.chance,pool:d.pool??""});
  }
  const range=[Math.min(...species.map(m=>m.low)),Math.max(...species.map(m=>m.high))] as const;
  return {species,items,range};
}
export const hunts = new Map([
  ["meadow-01",indexField(meadowVariants().map(s=>s.def))],
  ["hollowwood-01",indexField(FOREST_TYPES)],
  ["forest-stairs-01",indexField(STAIRS_TYPES)],
  ["watchtower-01",indexField(TOWER_TYPES)],
  ["caravan-camp-01",indexField(CAMP_TYPES)]
]);
export const rateText=(chance:number)=>Number((chance*100).toFixed(5))+"%";

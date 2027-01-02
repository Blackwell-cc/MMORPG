import {JADECRAG_TYPES} from "./jadecrag-monsters.ts";
import {withLevelBreak,type MonsterTypeDef} from "./slime.ts";
import {FARM_BASE_RULES,FARM_PACK_WANDER,looseDef} from "./farm-crowd.ts";
import {JADECRAG_GROUPS} from "./jadecrag-groups.generated.ts";
import type {CrowdRules} from "./field-crowd.ts";

/** N-06 native roster. No borrowed species and no spawns in safe areas. */
export const JADECRAG_CROWD_RULES:CrowdRules={
 ...FARM_BASE_RULES,edge:{top:310,bottom:260,side:230},
 clearance:76,spawnSafe:480,gateSafe:380,
 canopy:{minHeight:200,halfWidth:.45,up:1,down:45},
 avoid:[
  {x0:1191,y0:581,x1:2631,y1:1631}, // hamlet and its roof silhouettes
  {x0:5171,y0:2582,x1:7371,y1:3782}, // reserve the entire boss arena
  {x0:4712,y0:597,x1:6312,y1:2102}, // tall jade cliff, visible sprite and base
 ],
};
type SpawnPlan={id:string;def:MonsterTypeDef;home:{x:number;y:number};groupId:string;kind:"pack"|"solo"|"pair"};
let plans:SpawnPlan[]|undefined;
export function jadecragPopulation():SpawnPlan[]{
 if(plans)return plans;
 const byProfile=new Map(JADECRAG_TYPES.map(def=>[def.codexKey+"."+def.level,def] as const));
 plans=JADECRAG_GROUPS.flatMap(group=>{
  const base=byProfile.get(group.key+"."+group.level);
  if(!base)throw Error("Missing Jadecrag spawn profile "+group.key+"."+group.level);
  const def=withLevelBreak(group.kind==="pack"
    ? {...base,wanderRadius:Math.min(base.wanderRadius,FARM_PACK_WANDER)}
    : looseDef(base));
  return group.members.map(site=>({
    id:def.typeId+"-jc"+site.n,def,home:{x:site.x,y:site.y},groupId:group.id,kind:group.kind
  }));
 });
 return plans;
}

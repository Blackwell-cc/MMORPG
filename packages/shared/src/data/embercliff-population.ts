import {EMBERCLIFF_TYPES} from './embercliff-monsters.ts';
import {withLevelBreak,type MonsterTypeDef} from './slime.ts';
import {FARM_BASE_RULES,FARM_PACK_WANDER,FARM_CROWD_RESPAWN_MS,looseDef} from './farm-crowd.ts';
import {EMBERCLIFF_GROUPS} from './embercliff-groups.generated.ts';
import type {CrowdRules} from './field-crowd.ts';
export const EMBERCLIFF_CROWD_RULES:CrowdRules={...FARM_BASE_RULES,edge:{top:330,bottom:380,side:350},clearance:76,spawnSafe:480,gateSafe:380,canopy:{minHeight:200,halfWidth:.45,up:1,down:45}};
type SpawnPlan={id:string,def:MonsterTypeDef,home:{x:number,y:number},kind:'pack'|'solo'|'pair',groupId:string};
let plans:SpawnPlan[]|undefined;
export function embercliffPopulation():SpawnPlan[]{
 if(plans)return plans;
 const byProfile=new Map(EMBERCLIFF_TYPES.map(d=>[d.codexKey+'.'+d.level,d] as const));
 plans=EMBERCLIFF_GROUPS.flatMap(g=>{
  const base=byProfile.get(g.key+'.'+g.level);
  if(!base)throw Error('Missing Embercliff profile '+g.key+'.'+g.level);
  const local={...base,respawnMs:FARM_CROWD_RESPAWN_MS};
  const def=withLevelBreak(g.kind==='pack'?{...local,wanderRadius:Math.min(local.wanderRadius,FARM_PACK_WANDER)}:looseDef(local));
  return g.members.map(p=>({id:def.typeId+'-ec'+p.n,def,home:{x:p.x,y:p.y},kind:g.kind,groupId:g.id}));
 });return plans;
}

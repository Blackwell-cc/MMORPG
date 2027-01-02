import {CLOUDWING_TYPES} from './cloudwing-monsters.ts';
import {withLevelBreak,type MonsterTypeDef} from './slime.ts';
import {FARM_PACK_WANDER,FARM_CROWD_RESPAWN_MS,looseDef} from './farm-crowd.ts';
import {CLOUDWING_GROUPS} from './cloudwing-groups.generated.ts';
export {CLOUDWING_CROWD_RULES} from './cloudwing-spawn-rules.ts';
type SpawnPlan={id:string,def:MonsterTypeDef,home:{x:number,y:number},kind:'pack'|'solo'|'pair',groupId:string};
let plans:SpawnPlan[]|undefined;
export function cloudwingPopulation():SpawnPlan[]{
 if(plans)return plans.map(p=>({...p,home:{...p.home}}));
 const byProfile=new Map(CLOUDWING_TYPES.map(d=>[d.codexKey+'.'+d.level,d] as const));
 plans=CLOUDWING_GROUPS.flatMap(g=>{
  const base=byProfile.get(g.key+'.'+g.level);
  if(!base)throw Error('Missing Cloudwing profile '+g.key+'.'+g.level);
  const local={...base,respawnMs:FARM_CROWD_RESPAWN_MS};
  const def=withLevelBreak(g.kind==='pack'?{...local,wanderRadius:Math.min(local.wanderRadius,FARM_PACK_WANDER)}:looseDef(local));
  return g.members.map(p=>({id:def.typeId+'-cw'+p.n,def,home:{x:p.x,y:p.y},kind:g.kind,groupId:g.id}));
 });return plans.map(p=>({...p,home:{...p.home}}));
}

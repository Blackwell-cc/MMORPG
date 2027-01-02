import {WHITECROWN_TYPES} from './whitecrown-monsters.ts';
import {withLevelBreak,type MonsterTypeDef} from './slime.ts';
import {FARM_PACK_WANDER,FARM_CROWD_RESPAWN_MS,looseDef} from './farm-crowd.ts';
import {WHITECROWN_GROUPS} from './whitecrown-groups.generated.ts';
export {WHITECROWN_CROWD_RULES} from './whitecrown-spawn-rules.ts';
type SpawnPlan={id:string,def:MonsterTypeDef,home:{x:number,y:number},kind:'pack'|'solo'|'pair',groupId:string};
let plans:SpawnPlan[]|undefined;
export function whitecrownPopulation():SpawnPlan[]{
 if(plans)return plans.map(p=>({...p,home:{...p.home}}));
 const byProfile=new Map(WHITECROWN_TYPES.map(d=>[d.codexKey+'.'+d.level,d] as const));
 plans=WHITECROWN_GROUPS.flatMap(g=>{
  const base=byProfile.get(g.key+'.'+g.level);
  if(!base)throw Error('Missing Whitecrown profile '+g.key+'.'+g.level);
  const local={...base,respawnMs:FARM_CROWD_RESPAWN_MS};
  const def=withLevelBreak(g.kind==='pack'?{...local,wanderRadius:Math.min(local.wanderRadius,FARM_PACK_WANDER)}:looseDef(local));
  return g.members.map(p=>({id:def.typeId+'-wc'+p.n,def,home:{x:p.x,y:p.y},kind:g.kind,groupId:g.id}));
 });return plans.map(p=>({...p,home:{...p.home}}));
}

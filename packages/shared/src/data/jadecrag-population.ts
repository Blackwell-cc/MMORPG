import {JADECRAG_BASE} from "./jadecrag-valley.generated.ts";
import {JADECRAG_SPECIES,JADECRAG_TYPES} from "./jadecrag-monsters.ts";
import {compileCollision} from "../rules/collision.ts";
import {withLevelBreak,type MonsterTypeDef} from "./slime.ts";
import {FARM_BASE_RULES} from "./farm-crowd.ts";
import {openGround,type CrowdRules} from "./field-crowd.ts";

/** N-06 native roster. No borrowed species and no spawns in safe areas. */
const world=compileCollision(JADECRAG_BASE);
const habitatCount=36;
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
const open=openGround(JADECRAG_BASE,world,JADECRAG_CROWD_RULES,JADECRAG_BASE.spawn);
type Site={x:number;y:number;habitat:number;rank:number};
const hash=(a:number,b:number)=>((Math.imul(a+17,73856093)^Math.imul(b+51,19349663))>>>0)/4294967296;
const candidates:Site[]=[];
for(let row=1;row*245<world.height-245;row++){
  for(let col=1;col*245<world.width-245;col++){
    const x=Math.round(col*245+(hash(col,row)-.5)*64),y=Math.round(row*245+(hash(row,col)-.5)*64);
    if(!open({x,y}))continue;
    const nearest=JADECRAG_SPECIES.map((m,i)=>({i,distance:Math.hypot(x-m.xy[0],y-m.xy[1])}))
      .sort((a,b)=>a.distance-b.distance)[0]!;
    candidates.push({x,y,habitat:nearest.i,rank:hash(col+row,row*3+col)});
  }
}
type SpawnPlan={id:string;def:MonsterTypeDef;home:{x:number;y:number}};
let plans:SpawnPlan[]|undefined;
export function jadecragPopulation(){
  if(plans)return plans;
  const used=new Set<Site>();
  const result:SpawnPlan[]=[];
  for(const [i,species] of JADECRAG_SPECIES.entries()){
    const profiles=JADECRAG_TYPES.filter(m=>m.codexKey===species.key);
    const local=candidates.filter(p=>p.habitat===i).sort((a,b)=>a.rank-b.rank);
    const fallback=candidates.filter(p=>p.habitat!==i).sort((a,b)=>
      Math.hypot(a.x-species.xy[0],a.y-species.xy[1])-Math.hypot(b.x-species.xy[0],b.y-species.xy[1]));
    const sites=[...local,...fallback].filter(p=>!used.has(p)).slice(0,habitatCount);
    for(const [n,site] of sites.entries()){
      used.add(site);
      const base=profiles[n%profiles.length]!;
      const def=withLevelBreak(base);
      result.push({id:def.typeId+"-jc"+(n+1),def,home:{x:site.x,y:site.y}});
    }
  }
  // Each species has a separate typeId range and each site is reserved once.
  plans=result;
  return result;
}

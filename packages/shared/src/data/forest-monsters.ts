import { FOREST_SPECIES } from "./forest-loot.generated.ts";
import type { MoveDef } from "./moves.ts";
import type { MonsterTypeDef, MonsterAttackStep } from "./slime.ts";
import type { YoungleafSite } from "./youngleaf.ts";

export const FOREST_TYPES: MonsterTypeDef[] = [];
export const FOREST_SITES: YoungleafSite[] = [];
export const FOREST_MOVES: MoveDef[] = [];
export const forestArt = new Map<string, typeof FOREST_SPECIES[number]>();
for (const s of FOREST_SPECIES) {
  s.profiles.forEach(([level,maxHp,maxShield,damage,followup,exp],index)=>{
    const typeId = `hollow.${s.key}.${level}`;
    const targeting = s.area==="circle"?"circle":s.area==="leap"?"cone":"rect";
    const move: MoveDef = {
      moveId:typeId+"."+s.move, name:s.moveName, actor:"monster", targeting,
      telegraphed:true, durationMs:s.wind+320, cooldownMs:s.period,
      ...(targeting==="circle"?{radius:s.reach}:targeting==="cone"?{spread:1.7}:{width:s.width}),
      beats:[{atMs:s.wind,damage,reach:s.reach,push:0,hitStopMs:40,lunge:0}]
    };
    const attack: MonsterAttackStep = {move, triggerRange:s.reach*.9};
    if(s.area==="roll"||s.area==="dash")attack.motion={kind:"charge",distance:s.reach*.82,ms:s.area==="roll"?440:250};
    FOREST_MOVES.push(move);
    const extra: MoveDef = {...move,moveId:typeId+".root-sweep",name:"ตวัดราก",targeting:"cone",spread:112*Math.PI/180,
      durationMs:730,cooldownMs:s.period,beats:[{...move.beats[0]!,atMs:385,reach:130,damage:followup}]};
    if(followup)FOREST_MOVES.push(extra);
    FOREST_TYPES.push({
      typeId,name:s.name,level,element:s.element,codexKey:s.key,bodyRadius:Math.round(s.ratio*32),
      maxHp,exp,wanderSpeed:Math.round(s.speed*.4),wanderRadius:100,idleMinMs:1800,idleMaxMs:3900,
      chaseSpeed:s.speed,aggroRadius:s.aggro,loseInterestDistance:850,leashRadius:720,respawnMs:s.respawn,
      shield:{max:maxShield,stunMs:s.stun,bonusPct:s.bonus},attackCycle:[attack],drops:s.drops,
      ...(followup?{followup:{move:extra,triggerRange:130}}:{}),
    });
    forestArt.set(typeId,s);
    // Enter from the eastern meadow gate. Two staggered groups per habitat.
    for(const side of [-1,1]){
      FOREST_SITES.push({typeId,dx:s.x-3860+(1-index)*280+side*50,dy:s.y-2160+side*184+(index===1?62:0)});
    }
  });
}

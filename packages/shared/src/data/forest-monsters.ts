import {RING_ART,RING_MOVES} from "./moon-storm.ts";
import { PLUM_ART, PLUM_MOVES } from "./plum-ridge-monsters.ts";
import {PINE_ART,PINE_MOVES} from "./pine-monsters.ts";
import { WIND_ART,WIND_MOVES } from "./windward-monsters.ts";
import { POLLEN_ART,POLLEN_MOVES } from "./pollen-monsters.generated.ts";
import { AMBER_SPECIES } from "./amber.generated.ts";
import { MILL_SPECIES } from "./windmill.generated.ts";
import {CAMP_SPECIES} from "./camp.generated.ts";
import {TOWER_SPECIES} from "./tower.generated.ts";
import {STAIRS_SPECIES} from "./stairs.generated.ts";
import { FOREST_SPECIES } from "./forest-loot.generated.ts";
import { CRYSTAL_ART,CRYSTAL_MOVES } from "./crystal-monsters.generated.ts";
import type { MoveDef } from "./moves.ts";
import type { MonsterTypeDef, MonsterAttackStep } from "./slime.ts";
import type { YoungleafSite } from "./youngleaf.ts";

export const FOREST_TYPES: MonsterTypeDef[] = [];
export const FOREST_SITES: YoungleafSite[] = [];
export const FOREST_MOVES: MoveDef[] = [...CRYSTAL_MOVES,...POLLEN_MOVES,...WIND_MOVES,...RING_MOVES,...PINE_MOVES,...PLUM_MOVES];
export const forestArt = new Map<string, typeof FOREST_SPECIES[number]|typeof STAIRS_SPECIES[number]|typeof TOWER_SPECIES[number]|typeof AMBER_SPECIES[number]|typeof MILL_SPECIES[number]|typeof CAMP_SPECIES[number]|typeof CRYSTAL_ART[number]|typeof POLLEN_ART[number]|typeof WIND_ART[number]|typeof RING_ART[number]|typeof PINE_ART[number]|typeof PLUM_ART[number]>();
for(const art of [...CRYSTAL_ART,...POLLEN_ART,...WIND_ART,...RING_ART,...PINE_ART,...PLUM_ART])forestArt.set(art.typeId,art);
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

// Keep the two fields' spawn tables separate. Positions relative to Forest Stairs spawn.
export const STAIRS_TYPES: MonsterTypeDef[]=[];
export const STAIRS_SITES: YoungleafSite[]=[];
export const TOWER_TYPES: MonsterTypeDef[]=[];
export const TOWER_SITES: YoungleafSite[]=[];
export const CAMP_TYPES: MonsterTypeDef[]=[];
export const CAMP_SITES: YoungleafSite[]=[];
export const AMBER_TYPES: MonsterTypeDef[]=[];
export const AMBER_SITES: YoungleafSite[]=[];
export const MILL_TYPES: MonsterTypeDef[]=[];
export const MILL_SITES: YoungleafSite[]=[];
for(const s of [...STAIRS_SPECIES,...TOWER_SPECIES,...CAMP_SPECIES,...MILL_SPECIES,...AMBER_SPECIES]){
  s.profiles.forEach(([level,maxHp,maxShield,damage,followup,exp],index)=>{
    const typeId="hollow."+s.key+"."+level;
    const move:MoveDef={
      moveId:typeId+"."+s.move,name:s.moveName,actor:"monster",targeting:s.area,telegraphed:true,
      durationMs:s.wind+320,cooldownMs:s.period,
      ...(s.area==="cone"?{spread:s.spread}:{width:s.width}),
      beats:[{atMs:s.wind,damage,reach:s.reach,push:0,hitStopMs:40,lunge:0}]
    };
    const attack:MonsterAttackStep={move,triggerRange:s.reach*.9};
    if("chargeDistance" in s.ability)attack.motion={kind:"charge",distance:s.ability.chargeDistance,ms:s.ability.chargeMs};
    FOREST_MOVES.push(move);
    const def:MonsterTypeDef={typeId,name:s.name,level,element:s.element,codexKey:s.key,bodyRadius:Math.round(s.ratio*32),
      maxHp,exp,wanderSpeed:Math.round(s.speed*.4),wanderRadius:90,idleMinMs:1800,idleMaxMs:3900,
      chaseSpeed:s.speed,aggroRadius:s.aggro,loseInterestDistance:850,leashRadius:620,respawnMs:s.respawn,
      shield:{max:maxShield,stunMs:s.stun,bonusPct:s.bonus},attackCycle:[attack],drops:s.drops};
    if(followup && "followupAfterMs" in s.ability){
      const ms=s.ability.followupAfterMs;
      const extra:MoveDef={...move,moveId:typeId+".echo",name:s.key==="grove-heartroot-wraith"?"รากหนามกวาดซ้ำ":s.key==="mill-dew-lynx"?"หยดน้ำซ้ำ":s.key==="camp-undertow"?"หมัดคลื่นตาม":s.key==="tower-sheaf-reaper"?"เกี่ยวรวงซ้ำ":s.element==="fire"?"ไฟสนวาบ":"คลื่นซ้ำ",
        durationMs:ms+235,cooldownMs:s.period-s.wind,beats:[{...move.beats[0]!,atMs:ms,damage:followup}]};
      def.followup={move:extra,triggerRange:s.reach};
      FOREST_MOVES.push(extra);
    }
    const tower=s.key.startsWith("tower-");
    const camp=s.key.startsWith("camp-");
    const amber=s.key.startsWith("grove-");
    const mill=s.key.startsWith("mill-");
    (amber?AMBER_TYPES:mill?MILL_TYPES:camp?CAMP_TYPES:tower?TOWER_TYPES:STAIRS_TYPES).push(def);
    forestArt.set(typeId,s);
    for(const side of [-1,1]){
      if(amber) AMBER_SITES.push({typeId,dx:s.x-4243+(index-(s.profiles.length-1)/2)*170+side*38,dy:s.y-2772+side*110});
      else if(mill) MILL_SITES.push({typeId,dx:s.x-2414+(s.key==="mill-flour-mimic"?65:0)+(index-(s.profiles.length-1)/2)*170+side*38,dy:s.y-1468+side*110});
      else if(camp) CAMP_SITES.push({typeId,dx:s.x-4025+(index-(s.profiles.length-1)/2)*170+side*38,dy:s.y-2213+side*110});
      else if(tower) TOWER_SITES.push({typeId,dx:s.x-1958+(index-(s.profiles.length-1)/2)*154+side*36,dy:s.y-1481+side*104});
      else STAIRS_SITES.push({typeId,dx:s.x-2907+(index-1)*170+side*36,dy:s.y-1700+side*112});
    }
  });
}

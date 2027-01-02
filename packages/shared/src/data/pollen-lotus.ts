import type {AreaShape} from "../protocol.ts";
import { POLLEN_OPEN } from "./west-access.ts";

export const LOTUS_ID="pollen-lotus";
export const LOTUS_OPEN=POLLEN_OPEN && process.env.UPCLASS_POLLEN_MINI!=="0";
export const LOTUS_HOME={x:1500,y:2550};
export const LOTUS_START={x:1860,y:2550};
// G6.168: match the current field (8–12), re-tune if the entire area moves to 35–44.
export const LOTUS_COMBAT={
  level:12,maxHp:16200,maxShield:1920,defense:18,chaseSpeed:122,
  openingMs:12000,respawnMs:3600000,leash:720
} as const;
export function lotusBudget(fighters:number){
  const scale=1+.15*Math.min(4,Math.max(0,fighters-1));
  return {maxHp:Math.round(LOTUS_COMBAT.maxHp*scale),shieldMax:Math.round(LOTUS_COMBAT.maxShield*scale)};
}

// Range includes +30%. Apply the field damage multiplier only in hitFromMonster.
export const LOTUS_MOVES=[
  {id:"tusk",name:"เขี้ยวงัด",shape:"cone",reach:156,spread:1.52,windupMs:820,recoveryMs:450,cooldownMs:840,damage:24},
  {id:"jets",name:"แก้มปืนธารา",shape:"rect",reach:520,width:260,travelMs:600,windupMs:1480,recoveryMs:790,cooldownMs:6600,damage:86},
  {id:"bloom",name:"บัวถล่มบึง",shape:"circle",reach:390,radius:143,petalLength:312,petalWidth:65,airMs:520,windupMs:1880,recoveryMs:980,cooldownMs:7800,damage:108}
] as const;
export const JETS=LOTUS_MOVES[1],BLOOM=LOTUS_MOVES[2];
type Rect=Extract<AreaShape,{shape:"rect"}>;
type Circle=Extract<AreaShape,{shape:"circle"}>;
// Both jets cover the original line of aim. Damage is shared between the two impacts.
export function cheekLanes(area:Rect){
  const side=(sign:number):Rect=>{
    const off=sign*area.width*.2;
    return {...area,x:area.x-Math.sin(area.angle)*off,y:area.y+Math.cos(area.angle)*off,width:area.width*.6};
  };
  return [side(-1),side(1)] as const;
}
export function lotusPetals(area:Circle){
  return Array.from({length:6},(_,i):Rect=>({
    shape:"rect",x:area.x,y:area.y,angle:i*Math.PI/3,length:BLOOM.petalLength,width:BLOOM.petalWidth
  }));
}
export const LOTUS_HANDS=[
  ...["pb-petal-longsword","pb-bloom-staff","pb-goldwind-bow","pb-dagger"].map(id=>({id,chancePct:4,qty:1})),
  ...["pb-sunbell-shield","pb-bloom-tome","pb-goldwind-quiver","pb-dagger-off"].map(id=>({id,chancePct:2,qty:1}))
];
export const LOTUS_LOOT=[
  ...LOTUS_HANDS,
  {id:"pb-meadow-coat",chancePct:.5,qty:1},
  {id:"pb-pondfin-treasure",chancePct:12,qty:1},
  {id:"pb-pondfin-collectible",chancePct:30,qty:1},
  {id:"pb-pondfin-trade",chancePct:65,qty:1},
  {id:"pb-pondfin-material",chancePct:100,qty:3}
];

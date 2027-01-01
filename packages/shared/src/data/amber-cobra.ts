import { AMBER_OPEN } from "./west-access.ts";

export const COBRA_ID="amber-cobra";
export const COBRA_OPEN=AMBER_OPEN && process.env.UPCLASS_AMBER_MINI!=="0";
export const COBRA_HOME={x:5150,y:2150};
export const COBRA_START={x:5510,y:2150};
export const COBRA_COMBAT={
  level:42,maxHp:102000,maxShield:13000,defense:64,chaseSpeed:196,
  openingMs:12000,respawnMs:3600000,leash:720
} as const;
export function cobraBudget(fighters:number){
  const scale=1+.15*Math.min(4,Math.max(0,fighters-1));
  return {maxHp:Math.round(COBRA_COMBAT.maxHp*scale),shieldMax:Math.round(COBRA_COMBAT.maxShield*scale)};
}

type Cone = Extract<import("../protocol.ts").AreaShape,{shape:"cone"}>;
// The 30% range increase is already included. Hit strength comes from the hourly registry.
export const COBRA_MOVES=[
  {id:"bite",name:"เขี้ยวเจาะแก่น",shape:"cone",reach:234,spread:1.28,windupMs:890,recoveryMs:390,cooldownMs:780,damage:82},
  {id:"fan",name:"พายุใบมีดชาด",shape:"cone",reach:650,spread:.38,windupMs:1520,recoveryMs:630,cooldownMs:5500,damage:190},
  {id:"roots",name:"พันธนาการรากหนาม",shape:"cone",reach:520,spread:2*Math.PI-1.24,inner:143,band:91,travelMs:1280,windupMs:2150,recoveryMs:760,cooldownMs:8200,damage:246}
] as const;
export const ROOTS=COBRA_MOVES[2];
export function leafFan(area:Cone){
  return [area,{...area,angle:area.angle-.8},{...area,angle:area.angle+.8}] as const;
}
// Sweep towards the trunk and leave the tail opening clear for the full cast.
export function rootBand(elapsed:number,previous=elapsed){
  const {inner,reach,band,travelMs}=ROOTS;
  const outer=(t:number)=>reach-(reach-inner-band)*Math.min(1,Math.max(0,t/travelMs));
  return {innerRadius:outer(elapsed)-band,radius:outer(previous)};
}
// This map has no off-hand quiver. Give the bow the combined 4% + 2%.
export const COBRA_HANDS=[
  ...["ag-saber","ag-staff","ag-dagger"].map(id=>({id,chancePct:4,qty:1})),
  {id:"ag-bow",chancePct:6,qty:1},
  ...["ag-wall","ag-book","ag-dagger-off"].map(id=>({id,chancePct:2,qty:1}))
];
export const COBRA_LOOT=[
  ...COBRA_HANDS,
  {id:"ag-coat",chancePct:.5,qty:1},
  {id:"ag-heartroot-wraith-treasure",chancePct:12,qty:1},
  {id:"ag-heartroot-wraith-collectible",chancePct:30,qty:1},
  {id:"ag-heartroot-wraith-trade",chancePct:65,qty:1},
  {id:"ag-heartroot-wraith-material",chancePct:100,qty:3}
];

import { MILL_OPEN } from "./west-access.ts";

export const MARSHAL_ID="mill-marshal";
export const MARSHAL_OPEN=MILL_OPEN && process.env.UPCLASS_MILL_MINI!=="0";
export const MARSHAL_HOME={x:3750,y:675};
export const MARSHAL_START={x:4110,y:675};
export const MARSHAL_COMBAT={
  level:37,maxHp:82500,maxShield:10500,defense:55,chaseSpeed:180,
  openingMs:12000,respawnMs:3600000,leash:720
} as const;
export function marshalBudget(fighters:number){
  const scale=1+.15*Math.min(4,Math.max(0,fighters-1));
  return {maxHp:Math.round(MARSHAL_COMBAT.maxHp*scale),shieldMax:Math.round(MARSHAL_COMBAT.maxShield*scale)};
}
// Before the shared 150% hourly multiplier. Wind lanes 520×140 and wave
// radius 360 include the 30% increase once, at the source of the geometry.
export const MARSHAL_MOVES=[
  {id:"jab",name:"หมัดเฟืองไม้",shape:"cone",reach:208,spread:1.26,windupMs:960,recoveryMs:330,cooldownMs:720,damage:68},
  {id:"left",name:"หมัดวายุคู่ · ซ้าย",shape:"rect",reach:676,width:182,windupMs:1300,recoveryMs:310,cooldownMs:6650,damage:126},
  {id:"right",name:"หมัดวายุคู่ · ขวา",shape:"rect",reach:676,width:182,windupMs:1180,recoveryMs:520,cooldownMs:0,damage:142},
  {id:"mill",name:"พายุหินโม่",shape:"circle",reach:468,inner:156,band:78,travelMs:920,windupMs:1900,recoveryMs:680,cooldownMs:7500,damage:216}
] as const;
export const MILL_WAVE=MARSHAL_MOVES[3];
// The client draws the current band. The server also covers the elapsed
// part of its path since the last tick, deduplicating victims per attack.
export function waveBand(elapsedMs:number,previousMs=elapsedMs){
  const {inner,reach,band,travelMs}=MILL_WAVE;
  const edge=(t:number)=>inner+(reach-inner-band)*Math.max(0,Math.min(1,t/travelMs));
  return {innerRadius:edge(previousMs),radius:edge(elapsedMs)+band};
}
// This map has no off-hand quiver. Give the bow the combined 4% + 2%.
export const MARSHAL_HANDS=[
  ...["wb-saber","wb-staff","wb-dagger"].map(id=>({id,chancePct:4,qty:1})),
  {id:"wb-bow",chancePct:6,qty:1},
  ...["wb-wall","wb-book","wb-dagger-off"].map(id=>({id,chancePct:2,qty:1}))
];
export const MARSHAL_LOOT=[
  ...MARSHAL_HANDS,
  {id:"wb-coat",chancePct:.5,qty:1},
  {id:"wb-mill-fist-treasure",chancePct:12,qty:1},
  {id:"wb-mill-fist-collectible",chancePct:30,qty:1},
  {id:"wb-mill-fist-trade",chancePct:65,qty:1},
  {id:"wb-mill-fist-material",chancePct:100,qty:3}
];

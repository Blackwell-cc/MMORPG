import type {AreaShape} from "../protocol.ts";

export const WASP_TRIAL=process.env.UPCLASS_HORNET_TRIAL==="1";
export const WASP_OPEN=WASP_TRIAL || process.env.UPCLASS_HOLLOWWOOD_MINI!=="0";
export const WASP_ID="hollow-glasswing";
export const WASP_HOME={x:6915,y:2095};
export const WASP_COMBAT={
  level:15, maxHp:21600, maxShield:2450, defense:22, openingMs:12000, chaseSpeed:117,
  dashMs:440, dashOverrun:230, respawnMs:3600000,
} as const;
export function waspBudget(fighters:number){
  const scale=1+.15*Math.min(4,Math.max(0,fighters-1));
  return {maxHp:Math.round(WASP_COMBAT.maxHp*scale),shieldMax:Math.round(WASP_COMBAT.maxShield*scale)};
}

// The lance uses a new action and a fresh telegraph for each pass.
export const WASP_MOVES=[
  {id:"sting",name:"เหล็กในจิก",shape:"cone",reach:112,angleDeg:90,windupMs:950,recoveryMs:470,damage:23,cooldownMs:1060},
  {id:"cross",name:"ปีกผ่าลม",shape:"rect",reach:250,width:66,windupMs:1480,recoveryMs:960,damage:92,cooldownMs:6900},
  {id:"lance",name:"หอกลมเจาะ",shape:"rect",reach:345,width:84,windupMs:1260,recoveryMs:250,damage:66,cooldownMs:8400},
  {id:"return",name:"หอกลมเจาะ · ย้อนศร",shape:"rect",reach:345,width:84,windupMs:1080,recoveryMs:950,damage:74,cooldownMs:8400},
] as const;

type Lane=Extract<AreaShape,{shape:"rect"}>;
function centered(x:number,y:number,angle:number):Lane{
  const length=350;
  return {shape:"rect",angle,length,width:WASP_MOVES[1].width,
    x:x-Math.cos(angle)*length/2,y:y-Math.sin(angle)*length/2};
}
export function crossFirst(x:number,y:number,aim:number){
  return centered(x,y,aim+Math.PI/4);
}
// The network carries one ordinary locked lane. Derive the perpendicular lane
// from its midpoint for both the server hit test and the client warning.
export function crossOther(a:Lane):Lane{
  return centered(a.x+Math.cos(a.angle)*a.length/2,a.y+Math.sin(a.angle)*a.length/2,a.angle-Math.PI/2);
}
export const WASP_LOOT=[
  ...["hw-wasp-foil","hw-fin-staff","hw-amberwing-bow","hw-wasp-dagger"].map(id=>({id,chancePct:4,qty:1})),
  ...["hw-log-buckler","hw-mossring-book","hw-maple-quiver","hw-wasp-dagger-off"].map(id=>({id,chancePct:2,qty:1})),
  {id:"hw-gate-lantern",chancePct:.5,qty:1},
  {id:"hw-longwing-hornet-treasure",chancePct:12,qty:1},
  {id:"hw-longwing-hornet-collectible",chancePct:30,qty:1},
  {id:"hw-longwing-hornet-trade",chancePct:65,qty:1},
  {id:"hw-longwing-hornet-material",chancePct:100,qty:3},
];
export function rollWaspLoot(rng:()=>number,dropPct:number){
  return rollMiniLoot(WASP_LOOT,rng,dropPct);
}
// The leading handCount entries share one hand-equipment roll. Materials roll separately.
export function rollMiniLoot(loot:typeof WASP_LOOT,rng:()=>number,dropPct:number,handCount=8){
  let roll=rng()*100;
  const hand=loot.slice(0,handCount).find(row=>(roll-=row.chancePct*dropPct/100)<0);
  return [...(hand?[hand]:[]),...loot.slice(handCount).filter(row=>rng()*100<row.chancePct*dropPct/100)];
}

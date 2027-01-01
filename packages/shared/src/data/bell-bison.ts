import { CAMP_OPEN } from "./west-access.ts";
import type { AreaShape } from "../protocol.ts";

export const BELL_ID="camp-bell";
export const BELL_OPEN=CAMP_OPEN && process.env.UPCLASS_CAMP_MINI!=="0";
export const BELL_HOME={x:6400,y:3550};
export const BELL_START={x:6755,y:3550};
export const BELL_COMBAT={
  level:32,maxHp:64800,maxShield:8200,defense:47,chaseSpeed:188,
  openingMs:12000,respawnMs:3600000,leash:720
} as const;
export function bellBudget(fighters:number){
  const scale=1+.15*Math.min(4,Math.max(0,fighters-1));
  return {maxHp:Math.round(BELL_COMBAT.maxHp*scale),shieldMax:Math.round(BELL_COMBAT.maxShield*scale)};
}
// Damage of the move. A hit takes hitPct of its row in field-bosses.ts (this one 1.25x). Final sizes include the
// wider warning standard (280 * 1.30, 560 * 1.30, 120 * 1.30).
export const BELL_MOVES=[
  {id:"butt",name:"โขกหน้าผา",shape:"cone",reach:195,spread:1.12,windupMs:930,recoveryMs:330,cooldownMs:680,damage:59},
  {id:"sweep",name:"เขากวาดผาแดง",shape:"cone",reach:364,spread:Math.PI,windupMs:1650,recoveryMs:540,cooldownMs:5200,damage:182},
  {id:"rift",name:"กระทืบศิลาสามสาย",shape:"rect",reach:728,width:156,windupMs:1860,recoveryMs:680,cooldownMs:6800,damage:226}
] as const;
type Lane=Extract<AreaShape,{shape:"rect"}>;
// Only send the locked centre axis. All three lanes resolve as one impact.
export function bellLanes(axis:Lane):Lane[]{
  return [axis,{...axis,angle:axis.angle-.74},{...axis,angle:axis.angle+.74}];
}
export const BELL_LOOT=[
  ...["cc-saber","cc-staff","cc-bow","cc-dagger"].map(id=>({id,chancePct:4,qty:1})),
  ...["cc-wall","cc-book","cc-guard-quiver","cc-dagger-off"].map(id=>({id,chancePct:2,qty:1})),
  {id:"cc-coat",chancePct:.5,qty:1},
  {id:"cc-red-bluff-bison-treasure",chancePct:12,qty:1},
  {id:"cc-red-bluff-bison-collectible",chancePct:30,qty:1},
  {id:"cc-red-bluff-bison-trade",chancePct:65,qty:1},
  {id:"cc-red-bluff-bison-material",chancePct:100,qty:3}
];

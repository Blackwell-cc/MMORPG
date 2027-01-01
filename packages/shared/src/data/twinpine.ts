// G6.192 · Forest Stairs hourly encounter and isolated practice room.
export const PINE_TRIAL=process.env.UPCLASS_TWINPINE_TRIAL==="1";
export const PINE_OPEN=PINE_TRIAL || process.env.UPCLASS_STAIRS_MINI!=="0";
export const PINE_ID="stairs-twinpine";
export const PINE_HOME={x:1560,y:2020};
export const PINE_START={x:1840,y:2070};
export const PINE_COMBAT={respawnMs:3600000,level:20,maxHp:32400,maxShield:3600,defense:29,openingMs:12000,chaseSpeed:145};
export const PINE_NAME="กระรอกสนเพลิงสองหาง";
export function pineBudget(fighters:number){
  const scale=1+.15*Math.min(4,Math.max(0,fighters-1));
  return {maxHp:Math.round(PINE_COMBAT.maxHp*scale),shieldMax:Math.round(PINE_COMBAT.maxShield*scale)};
}
export const PINE_MOVES=[
  {id:"claw",name:"กรงเล็บสนไฟ",shape:"cone",reach:134,spread:1.68,windupMs:980,recoveryMs:480,damage:32,cooldownMs:1060},
  {id:"left",name:"สะบัดหางเพลิงคู่ · ซ้าย",shape:"cone",reach:295,spread:1.88,windupMs:1450,recoveryMs:410,damage:91,cooldownMs:7300},
  {id:"right",name:"สะบัดหางเพลิงคู่ · ขวา",shape:"cone",reach:295,spread:1.88,windupMs:1100,recoveryMs:890,damage:102,cooldownMs:0},
  {id:"seed",name:"ระเบิดลูกสน · ลูกแรก",shape:"circle",reach:540,radius:121,windupMs:1530,recoveryMs:410,damage:103,cooldownMs:8000},
  {id:"burst",name:"ระเบิดลูกสน · ลูกที่สอง",shape:"circle",reach:540,radius:135,windupMs:1300,recoveryMs:980,damage:117,cooldownMs:0},
] as const;
export const PINE_LOOT=[
  ...["fs-ember-blade","fs-ember-staff","fs-ember-bow","fs-ember-dagger"].map(id=>({id,chancePct:4,qty:1})),
  ...["fs-tide-wall","fs-tide-book","fs-ember-quiver","fs-ember-dagger-off"].map(id=>({id,chancePct:2,qty:1})),
  {id:"fs-noon-core",chancePct:.5,qty:1},
  {id:"fs-ember-squirrel-treasure",chancePct:12,qty:1},
  {id:"fs-ember-squirrel-collectible",chancePct:30,qty:1},
  {id:"fs-ember-squirrel-trade",chancePct:65,qty:1},
  {id:"fs-ember-squirrel-material",chancePct:100,qty:3},
];

import { CRYSTAL_OPEN } from "./west-access.ts";

export const GEODE_ID="crystal-geode";
export const GEODE_OPEN=CRYSTAL_OPEN && process.env.UPCLASS_CRYSTAL_MINI!=="0";
export const GEODE_HOME={x:1950,y:950};
export const GEODE_START={x:2310,y:950};
export const GEODE_COMBAT={
  level:17,maxHp:25920,maxShield:3600,defense:30,chaseSpeed:158,
  openingMs:12000,respawnMs:3600000,leash:720
} as const;
export function geodeBudget(fighters:number){
  const scale=1+.15*Math.min(4,Math.max(0,fighters-1));
  return {maxHp:Math.round(GEODE_COMBAT.maxHp*scale),shieldMax:Math.round(GEODE_COMBAT.maxShield*scale)};
}

// Range already includes +30%. The field registry applies the hourly damage bonus once.
const stepMs=430;
export const GEODE_MOVES=[
  {id:"pinch",name:"ก้ามเพลิงหนีบ",shape:"cone",reach:169,spread:1.32,windupMs:760,recoveryMs:370,cooldownMs:720,damage:32},
  {id:"crush",name:"ก้ามผ่าจีโอด",shape:"cone",reach:390,spread:1.98,windupMs:1560,recoveryMs:650,cooldownMs:5500,damage:118},
  {id:"ridges",name:"สันแร่ระเบิด",shape:"rect",reach:546,width:468,gap:160,stepMs,travelMs:2*stepMs,windupMs:1830,recoveryMs:760,cooldownMs:7100,damage:138}
] as const;
export const RIDGES=GEODE_MOVES[2];
type Rect=Extract<import("../protocol.ts").AreaShape,{shape:"rect"}>;
// Both the warning and the authoritative hit use these same three staggered plates.
export function ridgeRows(area:Rect){
  const length=area.length/3,c=Math.cos(area.angle),s=Math.sin(area.angle);
  const row=(i:number):Rect=>{
    const offset=(i===1?-1:1)*RIDGES.gap/2;
    return {...area,length,width:area.width-RIDGES.gap,
      x:area.x+c*i*length-s*offset,y:area.y+s*i*length+c*offset};
  };
  return [row(0),row(1),row(2)] as const;
}

export const GEODE_HANDS=[
  ...["sword","staff","bow","dagger"].map(k=>({id:"cv-warden-"+k,chancePct:4,qty:1})),
  ...["shield","book","quiver","dagger-off"].map(k=>({id:"cv-warden-"+k,chancePct:2,qty:1}))
];
export const GEODE_LOOT=[
  ...GEODE_HANDS,
  {id:"cv-warden-coat",chancePct:.5,qty:1},
  {id:"cv-geode-crab-treasure",chancePct:12,qty:1},
  {id:"cv-geode-crab-collectible",chancePct:30,qty:1},
  {id:"cv-geode-crab-trade",chancePct:65,qty:1},
  {id:"cv-geode-crab-material",chancePct:100,qty:3}
];

export const DEW_OPEN = process.env.UPCLASS_MEADOW_MINI !== "0";
export const DEW_ID = "meadow-dewdrop";
export const DEW_NAME = "อัศวินใบบัว";
export const DEW_HOME = { x: 5350, y: 3570 };
export const DEW_COMBAT = {
  level:10, maxHp:12500, defense:14, maxShield:1500, chaseSpeed:86, openingMs:12000,
  dashMs:480, dashOverrun:320, respawnMs:3600000,
} as const;

export function dewBudget(count:number) {
  const factor = 1 + .15 * Math.min(4, Math.max(0, count-1));
  return {maxHp: Math.round(DEW_COMBAT.maxHp*factor), shieldMax: Math.round(DEW_COMBAT.maxShield*factor)};
}

export const DEW_MOVES = [
  {id:"bump",name:"กระแทกตัว",shape:"cone",reach:105,angleDeg:100,damage:16,windupMs:950,recoveryMs:450,cooldownMs:1050},
  {id:"ripple",name:"บ่อวุ้นกระเพื่อม",shape:"circle",radius:155,damage:67,windupMs:1350,recoveryMs:900,cooldownMs:6500},
  {id:"dash",name:"พุ่งหยดน้ำ",shape:"rect",reach:320,width:88,damage:88,windupMs:1150,recoveryMs:920,cooldownMs:6500},
] as const;

const handPool = [
  ["weapon.tracker-sword",4],["weapon.leaf-staff",4],["weapon.acorn-bow",4],["yl-oak-dagger",4],
  ["offhand.tracker-shield",2],["offhand.puffcap-book",2],["offhand.oakwing-quiver",2],["yl-oak-dagger-off",2],
] as const;
const extras = [
  ["ring.amber",.5,1,1],["meadow.jelly-pearl",12,1,1],["meadow.dew",30,1,1],
  ["herb.hibiscus",65,1,2],["mat.slime-jelly",100,3,5],
] as const;
export const DEW_LOOT = [
  ...handPool.map(([id,chancePct])=>({id,chancePct,qty:1})),
  ...extras.map(([id,chancePct,qty])=>({id,chancePct,qty})),
];

// One mutually exclusive hand roll per eligible fighter, then independent materials.
export function rollDewLoot(rng:()=>number, dropPct:number) {
  const won:{id:string;qty:number}[]=[];
  let draw=rng()*100;
  for(const [id,pct] of handPool){
    draw-=pct*dropPct/100;
    if(draw<0){won.push({id,qty:1});break;}
  }
  for(const [id,pct,min,max] of extras){
    if(rng()*100<pct*dropPct/100)won.push({id,qty:min===max?min:min+Math.floor(rng()*(max-min+1))});
  }
  return won;
}

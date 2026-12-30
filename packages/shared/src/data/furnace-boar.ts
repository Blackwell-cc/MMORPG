// G6.141 · Watchtower field trial. Owner chose silhouette C. Tuning is provisional.
export const BOAR_ID="furnace-boar";
export const BOAR_NAME="ราชันสี่เขี้ยวเตาเพลิง";
export const BOAR_HOME={x:1100,y:2130};
export const BOAR_COMBAT={
  level:27,maxHp:350000,maxShield:54000,defense:86,chaseSpeed:148,bodyRadius:74,
  baseExp:9200,openingMs:12000,extraPct:16,maxFighters:10,
  dashMs:560,dashOverrun:145,afterburnMs:1100,afterburnDamage:88,
  initialChancePct:.30,lateChancePct:.90,
} as const;
export function boarBudget(fighters:number){
  const c=BOAR_COMBAT;
  const scale=1+(Math.max(1,Math.min(c.maxFighters,Math.floor(fighters)))-1)*c.extraPct/100;
  return {maxHp:Math.round(c.maxHp*scale),shieldMax:Math.round(c.maxShield*scale)};
}
export const BOAR_MOVES=[
  {id:"gore",name:"เสยสี่เขี้ยว",phase:1,shape:"cone",reach:228,angleDeg:108,damage:182,windupMs:1200,recoveryMs:780,cooldownMs:2150},
  {id:"stomp",name:"กีบสะเทือนลาน",phase:1,shape:"circle",radius:228,damage:258,windupMs:1750,recoveryMs:1080,cooldownMs:7300},
  {id:"breach",name:"พุ่งทะลวงเตาแตก",phase:1,shape:"rect",reach:650,width:172,damage:288,windupMs:1520,recoveryMs:1300,cooldownMs:8600},
  {id:"cinders",name:"สะเก็ดเตาคู่",phase:2,shape:"circles",radius:146,damage:292,windupMs:1750,recoveryMs:1060,cooldownMs:10200},
  {id:"caldera",name:"วงเพลิงผลาญลาน",phase:3,shape:"annulus",innerRadius:122,outerRadius:418,damage:432,windupMs:2350,recoveryMs:1900,cooldownMs:15500},
] as const;

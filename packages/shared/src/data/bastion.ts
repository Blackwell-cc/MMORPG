// G6.200 • Watchtower hourly encounter and private practice arena.
export const BASTION_TRIAL=process.env.UPCLASS_BASTION_TRIAL==="1";
export const BASTION_OPEN=BASTION_TRIAL || process.env.UPCLASS_WATCHTOWER_MINI!=="0";
export const BASTION_ID="tower-bastion";
export const BASTION_HOME={x:1920,y:1400};
export const BASTION_START={x:2265,y:1465};
export const BASTION_COMBAT={
  level:25,maxHp:46200,maxShield:5800,defense:38,chaseSpeed:175,
  openingMs:12000,respawnMs:3600000,leash:680
} as const;
export function bastionBudget(fighters:number){
  const scale=1+.15*Math.min(4,Math.max(0,fighters-1));
  return {maxHp:Math.round(BASTION_COMBAT.maxHp*scale),shieldMax:Math.round(BASTION_COMBAT.maxShield*scale)};
}
// Damage of the move. A hit takes hitPct of its row in field-bosses.ts (small hourly bosses 1.5x) before defense.
// +30% radius. Move part of recovery to the warning so a player at the
// center can still leave the circle at bossEscapeSpeed after reacting.
export const BASTION_MOVES=[
  {id:"rake",name:"ตะปบหินผา",shape:"cone",reach:186,spread:1.04,windupMs:900,recoveryMs:290,cooldownMs:590,damage:46},
  {id:"breach",name:"มุดดินถล่มป้อม",shape:"circle",reach:465,radius:218.4,windupMs:1600,recoveryMs:240,cooldownMs:5750,damage:145},
  {id:"tile",name:"กระเบื้องถล่ม · ระลอกแรก",shape:"circle",reach:680,radius:174.2,windupMs:1400,recoveryMs:180,cooldownMs:6400,damage:124},
  {id:"salvo",name:"กระเบื้องถล่ม · ระลอกสอง",shape:"circle",reach:680,radius:161.2,windupMs:1340,recoveryMs:400,cooldownMs:0,damage:139}
] as const;
export const BASTION_LOOT=[
  ...["wt-saber","wt-staff","wt-bow","wt-dagger"].map(id=>({id,chancePct:4,qty:1})),
  ...["wt-wall","wt-book","wt-guard-quiver","wt-dagger-off"].map(id=>({id,chancePct:2,qty:1})),
  {id:"wt-coat",chancePct:.5,qty:1},
  {id:"wt-roof-mole-treasure",chancePct:12,qty:1},
  {id:"wt-roof-mole-collectible",chancePct:30,qty:1},
  {id:"wt-roof-mole-trade",chancePct:65,qty:1},
  {id:"wt-roof-mole-material",chancePct:100,qty:3}
];

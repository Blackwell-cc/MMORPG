import assert from "node:assert/strict";
import queen from "./boss.json" with { type: "json" };
import guardian from "../hollowwood-01/boss.json" with { type: "json" };
import { FOREST_STAIRS } from "../../../../packages/shared/src/data/maps.ts";
import { STAIRS_SPECIES } from "../../../../packages/shared/src/data/stairs.generated.ts";
import { PLAYER } from "../../../../packages/shared/src/data/player.ts";
import { ASSASSIN_BASIC } from "../../../../packages/shared/src/data/moves.ts";
import { higherMonsterDamagePct } from "../../../../packages/shared/src/data/group-combat.ts";
import { WARRIOR_BASIC_COMBO } from "../../../../packages/shared/src/data/warrior.ts";
import { MAGE_BASIC } from "../../../../packages/shared/src/data/mage.ts";
import { ARCHER_BASIC } from "../../../../packages/shared/src/data/archer.ts";
import { noviceCombat, noviceOverspent, monsterArmorFactor, noviceDefenseFactor } from "../../../../packages/shared/src/rules/novice.ts";
import { gearStatTotals } from "../../../../packages/shared/src/rules/gear-stats.ts";
import { basicPower } from "../../../../packages/shared/src/rules/class-opening.ts";
import { attackRate } from "../../../../packages/shared/src/rules/attack-speed.ts";
import { rollPlayerDamage } from "../../../../packages/shared/src/rules/combat.ts";
import { applyShieldHit } from "../../../../packages/shared/src/rules/monster-shield.ts";
import { jobExpFromBaseExp } from "../../../../packages/shared/src/rules/growth.ts";
import { expToNextLevel } from "../../../../packages/shared/src/data/progression.ts";
import { elementMultiplier } from "../../../../packages/shared/src/rules/elements.ts";
import { compileCollision, isBlocked } from "../../../../packages/shared/src/rules/collision.ts";

import { RouteGrid, findRoute } from "../../../../packages/client/src/logic/route.ts";

const {combat:c,home}=queen;
assert.equal(queen.mapId, FOREST_STAIRS.id);
assert.equal(Math.max(...STAIRS_SPECIES.flatMap(s=>s.profiles.map(p=>p[0]))),queen.level);
assert.equal(c.jobExp,jobExpFromBaseExp(c.baseExp));
assert.deepEqual(["water","earth","fire","plant","normal","wind"].map(e=>elementMultiplier(e,queen.element)),[1.5,1.5,.75,.75,1,1]);
const world=compileCollision(FOREST_STAIRS);
const [hook,cross,glide,leaves,noon]=queen.moves;
assert.equal(queen.moves.filter(m=>m.kind==="skill").length,4);
assert(!isBlocked(world,home.x,home.y,home.clearRadius));
assert(isBlocked(world,1052,3000,home.clearRadius));
const grid=new RouteGrid(world,{radius:PLAYER.bodyRadius});
for(const link of FOREST_STAIRS.links){
 const dest=findRoute(grid,link.arrive,home)?.at(-1);
 assert(dest && Math.hypot(dest.x-home.x,dest.y-home.y)<32,link.id);
}
assert(noon.outerRadius+2*PLAYER.bodyRadius<=home.clearRadius);
for(let i=0;i<72;i++){
 const theta=i*Math.PI/36;
 for(let radius=0;radius<=280;radius+=4){
  assert(!isBlocked(world,home.x+Math.cos(theta)*radius,home.y+Math.sin(theta)*radius,PLAYER.bodyRadius));
 }
}
console.log("Arena checks",FOREST_STAIRS.links.length,"approaches, 72 rays, clear radius",home.clearRadius);
assert(noon.innerRadius>=c.bodyRadius+32);
assert(leaves.minSpacing>=2*(leaves.radius+16));
// Simple movement budgets on open ground, 0.5 s reaction and 16 units safety.
for (const [move,dist] of [[hook,hook.reach-c.bodyRadius+16],
  [cross,(cross.width/2+16)*Math.SQRT2],[glide,glide.width/2+16],
  [leaves,leaves.radius+16],[noon,(noon.outerRadius-noon.innerRadius)/2+16]]) {
  assert(dist<PLAYER.walkSpeed*(move.windupMs-500)/1000,move.id);
}
function calendar({spawn:s}){
 const p=s.initialChancePct/100, q=s.lateChancePct/100;
 assert(0<p&&p<q&&q<=1);
 const survive=n=>(1-p)**Math.min(n,s.firstRolls)*(1-q)**Math.max(n-s.firstRolls,0);
 const mean=(1-survive(s.firstRolls))/p+survive(s.firstRolls)/q;
 const minutes=[30,60,120,180,240,300];
 return {rolls:mean,minutesAfterEnd:s.cooldownMinutes+mean+s.warningSeconds/60,
   chancePct:Object.fromEntries(minutes.map(n=>[n,+(100*(1-survive(n))).toFixed(2)]))};
}
const builds=[
 ["warrior","str",WARRIOR_BASIC_COMBO,"saber","blade"],
 ["mage","int",[MAGE_BASIC],"staff","staff"],
 ["archer","dex",[ARCHER_BASIC],"bow","bow"],
 ["assassin","agi",[ASSASSIN_BASIC],"dagger","dagger"]
];
// Reproduce the previous trio with a single plain weapon per class. No sets or extras.
function player(boss,level,[job,key,moves,oldItem,item],armed) {
 const added={[key]:level+5,vit:5};
 assert(!noviceOverspent(level,added));
 const id=boss===guardian?"hw-maple-"+oldItem:"fs-ember-"+item;
 const gear=armed?gearStatTotals([{itemTypeId:id,quality:{instanceId:"sample",grade:"common",options:[]}}]):{};
 const stats=noviceCombat(level,job,added,gear);
 const defense=monsterArmorFactor(boss.level,stats.penetrationPct,boss.combat.defense);
 const gap=higherMonsterDamagePct(level,boss.level)/100;
 let ms=0,total=0;
 for(const m of moves){
   ms+=Math.max(m.cooldownMs,m.durationMs)/attackRate(stats);
   for(const b of m.beats){
     const crit=stats.critPct/100;
     const hit=rng=>Math.round(gap*Math.round(defense*rollPlayerDamage({
       baseDamage:basicPower(job,m.moveId,b.damage),level,rng,criticalChance:crit,
       criticalMultiplier:stats.critDamagePct/100,
       attackFactor:(job==="mage"?stats.matk:stats.atk)/10
     }).damage));
     total+=hit(()=>0)*crit+hit(()=>.99999)*(1-crit);
   }
 }
 return {job,dps:total*1000/ms,hp:stats.maxHp,
   damage:boss.moves.map(m=>Math.round(m.damage*noviceDefenseFactor(stats.def)))};
}
// Expected throughput in 100 ms slices. Includes all three shield bars and BREAK.
function seconds(boss,dps){
 const c=boss.combat, stages=[...c.shield.refillAtHpPct];
 let t={hp:c.maxHp,shield:c.shield.max,stunUntil:0},breaks=0;
 for(let i=1;i<=36000;i++){
   const damage=Math.floor(i*dps/10)-Math.floor((i-1)*dps/10);
   const r=applyShieldHit(t,c.shield,damage,i*100,0,c.shield.splitPct);
   if(r.broke)breaks++;
   if(r.killed){assert.equal(breaks,3);return i/10}
   t={hp:r.hpAfter,shield:r.shieldAfter,stunUntil:r.stunUntil};
   if(stages.length && t.hp<=c.maxHp*stages[0]/100){
     assert.equal(t.shield,0);
     t.shield=c.shield.max;
     stages.shift();
   }
 }
 return Infinity;
}
for(const boss of [guardian,queen]){
 console.log(boss.name,calendar(boss),"XP share",boss.combat.baseExp/expToNextLevel(boss.level));
 for(const level of boss===guardian?[17]:[20,22]){
  for(const armed of [true,false]){
   const team=builds.map(b=>player(boss,level,b,armed));
   const trio=team.slice(0,3).reduce((n,p)=>n+p.dps,0);
   const minSec=n=>seconds(boss,n*.65);
   const solo=seconds(boss,Math.max(...team.map(p=>p.dps))*.8);
   console.log(level,armed?"armed":"unarmed",team.map(p=>Math.round(p.dps)),
   {trio:minSec(trio),four:minSec(trio+team[3].dps),six:minSec(2*trio),solo});
   if(armed&&boss===queen&&level===22){
    console.log(team);
    console.log("Trio at 50/65/80%",[.5,.65,.8].map(u=>seconds(boss,trio*u)));
   }
   if(armed)assert(minSec(trio)<boss.spawn.combatSeconds);
   assert(Number.isFinite(solo)&&solo>boss.spawn.combatSeconds);
  }
 }
 let low=100,dps=boss.combat.maxHp;
 while(low<dps){
  const mid=Math.floor((low+dps)/2);
  if(seconds(boss,mid)>boss.spawn.combatSeconds)low=mid+1;
  else dps=mid;
 }
 assert(seconds(boss,dps-1)>boss.spawn.combatSeconds);
 assert(seconds(boss,dps)<=boss.spawn.combatSeconds);
 console.log("Minimum effective DPS",dps);
}

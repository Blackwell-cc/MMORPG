import assert from "node:assert/strict";
import boss from "./boss.json" with { type: "json" };
import { WARRIOR_BASIC_COMBO } from "../../../../packages/shared/src/data/warrior.ts";
import { MAGE_BASIC } from "../../../../packages/shared/src/data/mage.ts";
import { ARCHER_BASIC } from "../../../../packages/shared/src/data/archer.ts";
import { noviceCombat, noviceOverspent, monsterArmorFactor } from "../../../../packages/shared/src/rules/novice.ts";
import { gearStatTotals } from "../../../../packages/shared/src/rules/gear-stats.ts";
import { basicPower } from "../../../../packages/shared/src/rules/class-opening.ts";
import { attackRate } from "../../../../packages/shared/src/rules/attack-speed.ts";
import { rollPlayerDamage } from "../../../../packages/shared/src/rules/combat.ts";
import { applyShieldHit } from "../../../../packages/shared/src/rules/monster-shield.ts";
import { jobExpFromBaseExp } from "../../../../packages/shared/src/rules/growth.ts";
import { expAfterLevelGap } from "../../../../packages/shared/src/data/progression.ts";

import { noviceDefenseFactor } from "../../../../packages/shared/src/rules/novice.ts";
import { elementMultiplier } from "../../../../packages/shared/src/rules/elements.ts";
import { expToNextLevel } from "../../../../packages/shared/src/data/progression.ts";
import { FOREST_SPECIES } from "../../../../packages/shared/src/data/forest-loot.generated.ts";
import { HOLLOWWOOD_01 } from "../../../../packages/shared/src/data/hollowwood.generated.ts";
import { compileCollision,isBlocked } from "../../../../packages/shared/src/rules/collision.ts";
const {combat:c,spawn:s}=boss;
assert.equal(Math.max(...FOREST_SPECIES.flatMap(t=>t.profiles.map(p=>p[0]))),boss.level);
assert.equal(jobExpFromBaseExp(c.baseExp),c.jobExp);
assert.equal(boss.moves.filter(m=>m.kind==="skill").length,4);
const world=compileCollision(HOLLOWWOOD_01);
assert(!isBlocked(world,boss.home.x,boss.home.y,boss.home.clearRadius));
const ring=boss.moves.find(m=>m.id==="rings");
assert(ring.outerRadius+16 < boss.home.clearRadius);
assert(ring.innerRadius>c.bodyRadius+32);
const burst=boss.moves.find(m=>m.id==="uproot");
assert(burst.radius+32 < (burst.windupMs-500)*220/1000);
assert.equal(c.maxHp+c.shield.max*(1+c.shield.refillAtHpPct.length),306000);
assert.equal(elementMultiplier("fire",boss.element),1.5);
assert.equal(elementMultiplier("wind",boss.element),1.5);
console.log("Experience / next level",c.baseExp/expToNextLevel(boss.level));
const p = s.initialChancePct / 100, q = s.lateChancePct / 100;
const survival = n => (1-p)**Math.min(n,s.firstRolls) * (1-q)**Math.max(0,n-s.firstRolls);
const meanRolls = (1-survival(s.firstRolls))/p + survival(s.firstRolls)/q;
console.log("Mean minutes to appearance (continuous hunts after cooldown)",
  s.cooldownMinutes + meanRolls + s.warningSeconds/60);
for (const n of [15,30,60,120,180,240,300]) console.log("Eligible rolls, cumulative %", n, (1-survival(n))*100);
for (const percentile of [50,90,95]) {
  let n = 0;
  while (survival(n) > 1 - percentile/100) n++;
  console.log("Percentile, minutes incl. cooldown and warning",percentile,s.cooldownMinutes+n+s.warningSeconds/60);
}

// Expected basic damage per second while in range. No active skills. Optional common weapon without random options.
function output(job, level, added, weapon) {
  assert(!noviceOverspent(level, added));
  const gear = weapon ? gearStatTotals([{itemTypeId:weapon,quality:{instanceId:"sample",options:[]}}]) : {};
  const stats = noviceCombat(level, job, added, gear);
  const moves = {warrior:WARRIOR_BASIC_COMBO, mage:[MAGE_BASIC], archer:[ARCHER_BASIC]}[job];
  const armor = monsterArmorFactor(boss.level, stats.penetrationPct, c.defense);
  let ms = 0, expected = 0;
  for (const m of moves) {
    ms += Math.max(m.cooldownMs,m.durationMs)/attackRate(stats);
    for (const beat of m.beats) {
      const hit = rng => Math.round(armor * rollPlayerDamage({
        baseDamage:basicPower(job,m.moveId,beat.damage), level, rng,
        criticalChance:stats.critPct/100, criticalMultiplier:stats.critDamagePct/100,
        attackFactor:(job === "mage" ? stats.matk : stats.atk)/10,
      }).damage);
      expected += hit(()=>0)*stats.critPct/100 + hit(()=>0.999)*(1-stats.critPct/100);
    }
  }
  return expected*1000/ms;
}
// Aggregate expected DPS into 0.1s steps. This estimates damage checks, not survival.
function seconds(dps) {
  const shields = [...c.shield.refillAtHpPct];
  let target = {hp:c.maxHp,shield:c.shield.max,stunUntil:0};
  for (let i=1; i<=36000; i++) {
    const hit = Math.floor(i*dps/10) - Math.floor((i-1)*dps/10);
    const result = applyShieldHit(target,c.shield,hit,i*100,0,c.shield.splitPct);
    if (result.killed) {
      assert.equal(shields.length,0);
      return i/10;
    }
    target = {hp:result.hpAfter,shield:result.shieldAfter,stunUntil:result.stunUntil};
    if (shields.length && target.hp <= c.maxHp*shields[0]/100) {
      assert.equal(target.shield,0);
      target.shield = c.shield.max;
      shields.shift();
    }
  }
  throw Error("Longer than 1h");
}
const builds=[["warrior","str","hw-maple-saber"],["mage","int","hw-maple-staff"],["archer","dex","hw-maple-bow"]];
for(const level of [15,17]){
 const added=k=>({[k]:level+5,vit:5});
 for(const [job,k] of builds){
   const stats=noviceCombat(level,job,added(k));
   console.log(level,job,"HP",stats.maxHp,"DEF",stats.def,"incoming",boss.moves.map(m=>Math.round(m.damage*noviceDefenseFactor(stats.def))));
 }
 for(const armed of [false,true]){
   const dps=builds.map(([job,k,weapon])=>output(job,level,added(k),armed?weapon:undefined));
   const trio=dps.reduce((a,b)=>a+b,0);
   const time=sum=>[.5,.65,.8].map(u=>seconds(sum*u));
   console.log(level,armed?"Maple":"no equipment bonus", "dps",dps.map(Math.round),"trio",time(trio),"six",time(2*trio),"W+A",time(trio-dps[1]),"best solo",time(Math.max(...dps)));
   assert(seconds(trio*.65)<s.combatSeconds);
   assert(seconds(Math.max(...dps)*.8)>s.combatSeconds);
 }
}
let min=100,upper=c.maxHp;
while(min<upper){
  const mid=Math.floor((min+upper)/2);
  if(seconds(mid)>s.combatSeconds)min=mid+1;
  else upper=mid;
}
console.log("Minimum effective DPS",min,"XP", [17,20,22].map(level=>[level,expAfterLevelGap(c.baseExp,level,boss.level),expAfterLevelGap(c.jobExp,level,boss.level)]));

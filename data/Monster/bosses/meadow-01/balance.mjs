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

const { combat: c, spawn: s, reward: r } = boss;
assert(boss.moves.filter(m => m.kind === "skill" && m.phase === 1).length >= 2);
assert.equal(jobExpFromBaseExp(c.baseExp), c.jobExp);
assert(r.bonusRoll.every(item => item.chancePct > 0 && item.chancePct <= 100));
assert.equal(r.grades.reduce((s,g)=>s+g.pct,0),100);
const equipment=r.bonusRoll.filter(item=>item.slot);
console.log("At least one equipment %",100*(1-equipment.reduce((v,a)=>v*(1-a.chancePct/100),1)));
console.log("Average distinct drops",1+r.bonusRoll.reduce((v,a)=>v+a.chancePct/100,0));
const sale = r.guaranteed.sell * r.guaranteed.qty + r.bonusRoll.reduce(
  (sum, item) => sum + item.sell * item.qty * item.chancePct / 100, 0);
console.log("Expected sale (without exchange or grade premium)", sale);
for (const lv of [12, 17, 20, 23]) console.log("Lv, Base, Job", lv,
  ...[c.baseExp,c.jobExp].map(x => expAfterLevelGap(x, lv, boss.level)));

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
const party = [output("warrior",12,{str:17,vit:5}),output("mage",12,{int:17,vit:5}),output("archer",12,{dex:17,vit:5})];
const veteran = output("warrior",35,{str:36,vit:10},"cc-saber");
console.log("Basic DPS after armor W M A, veteran W",party,veteran);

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
const trio = party.reduce((a,b)=>a+b,0);
for (const [name,dps] of Object.entries({W:party[0],M:party[1],A:party[2],WA:party[0]+party[2],WMA:trio,
  WMAx2:2*trio,WMAx3:3*trio,veteran})) {
  console.log(name,"seconds at 50%, 65%, 80% uptime",...[.5,.65,.8].map(u=>seconds(dps*u)));
}
let low = 0, high = Math.ceil((c.maxHp + c.shield.max*(1+c.shield.refillAtHpPct.length))/s.combatSeconds);
while (high-low > 1) {
  const mid = Math.floor((low+high)/2);
  if (seconds(mid) > s.combatSeconds) low = mid;
  else high = mid;
}
assert(seconds(high) <= s.combatSeconds && seconds(high-1) > s.combatSeconds);
console.log("Min whole sustained DPS",high);
const cycle = s.cooldownMinutes + meanRolls + s.warningSeconds/60 + 6;
console.log("15 min random visit, % with new appearance under 6 min lifespan", 100*15/cycle);

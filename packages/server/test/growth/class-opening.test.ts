import { test } from "node:test";
import assert from "node:assert/strict";
import { freshGrowth, decideAllocate } from "@upclass/shared/rules/growth.ts";
import { OPENING, basicCycle, basicPower, openingFactor, openingJobExp, dodgePct, type OpeningClass } from "@upclass/shared/rules/class-opening.ts";
import { TRAINEE_JOB_ID } from "@upclass/shared/data/combat-stats.ts";
import { emptyGearTotals } from "@upclass/shared/rules/gear-stats.ts";
import { GrowthSeat } from "../../src/growth/room-growth.ts";
import { setGearEffects, setClassTrial } from "../../src/growth/combat-stats.ts";

function player(role: OpeningClass) {
  const seat = new GrowthSeat({jobId: TRAINEE_JOB_ID, jobLevel:1, jobExp:0, record:freshGrowth()},1);
  seat.configureTrial(role!=="warrior",role==="archer");
  return seat;
}
test("G4.25 equal starting budgets, persisted points and equipment are separate",()=>{
  const prior=setGearEffects(true);
  setClassTrial(true);
  try {
    const power:number[]=[];
    for(const role of ["warrior","mage","archer"] as const) {
      const seat=player(role);
      const snap=seat.snapshot(1);
      assert.deepEqual(snap.stats,OPENING[role]);
      assert.equal(Object.values(snap.stats).reduce((a,b)=>a+b,0),60);
      assert.equal(snap.statPoints,5);
      assert.equal(snap.combat!.openingClass,role);
      assert.equal(snap.maxMp,role==="mage"?152:120);
      const cycle=basicCycle(role);
      const damage=cycle.moves.reduce((n,m)=>n+basicPower(role,m.moveId,m.beats[0]!.damage),0);
      const scale=openingFactor(role,1,snap.combat!);
      assert.equal(scale,role==="archer"?1.02:1);
      // (G5.95) the owner approved 25% more Mage basic casts at the same damage each
      power.push(damage*scale*1000/cycle.period/(role==="mage"?1.25:1));
      const gear=emptyGearTotals();
      gear.stats.int=2;
      gear.mp=12;
      seat.setGear(gear);
      assert.equal(seat.snapshot(1).combat!.matk,snap.combat!.matk+4);
      assert.equal(seat.maxMp,snap.maxMp+12);
      assert.equal(seat.mp,snap.maxMp);
      seat.setGear(emptyGearTotals());
      assert.deepEqual(seat.snapshot(1).stats,snap.stats);
      assert.deepEqual(seat.record,freshGrowth());
    }
    assert.ok(Math.max(...power)/Math.min(...power)<1.08);
    assert.equal(basicPower("archer","archer.volley",7),7);
    assert.equal(dodgePct(99),15);
    assert.equal(decideAllocate(10,{...freshGrowth().statsAdded,dex:77},{dex:1},OPENING.archer).ok,false);
  } finally { setClassTrial(false);setGearEffects(prior); }
});
test("G4.25 no class override in the default beta, no Job EXP for a zero reward",()=>{
  assert.equal(player("mage").snapshot(1).combat!.openingClass,undefined);
  assert.equal(player("mage").maxMp,120);
  assert.deepEqual([0,12,16,31,43].map(openingJobExp),[0,7,9,17,24]);
});

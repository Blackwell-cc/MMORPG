import { test } from "node:test";
import assert from "node:assert/strict";
import { CLASS_PROFILES } from "../../src/data/novice.ts";
import { allocateNovice, noviceCombat, noviceDefenseFactor, novicePointsLeft, noviceStats } from "../../src/rules/novice.ts";
import { zeroStats } from "../../src/rules/growth.ts";

test("new Novice has five in all stats, HP80 MP30 power10 defenses5 and no unearned points", () => {
  assert.deepEqual(noviceStats({}, "novice"), {str:5,agi:5,vit:5,int:5,dex:5,luk:5});
  assert.deepEqual(noviceCombat(1, "novice", {}), {profile:"novice",atk:10,matk:10,def:5,mdef:5,maxHp:80,maxMp:30,critPct:5,live:true});
  assert.equal(novicePointsLeft(1, {}), 0);
  assert.equal(novicePointsLeft(2, {}), 3);
  assert.equal(novicePointsLeft(10, {}), 27);
});
test("spending belongs to the player, class bonus is separate and not charged as allocation", () => {
  const current = zeroStats();
  const r = allocateNovice(10, "novice", current, {str:15,vit:9,dex:3});
  assert.ok(r.ok);
  assert.equal(novicePointsLeft(10,r.statsAdded),0);
  assert.equal(noviceStats(r.statsAdded,"warrior").str,25);
  assert.equal(noviceStats(r.statsAdded,"warrior").vit,17);
  assert.deepEqual(current,zeroStats());
});
test("all three allocation examples preserve 27 points and grant equal bonus budget eight", () => {
  const rows = [
    {job:"warrior" as const,add:{str:15,vit:9,dex:3},hp:212,mp:53,atk:39,matk:19},
    {job:"mage" as const,add:{int:15,dex:9,vit:3},hp:156,mp:108,atk:19,matk:39},
    {job:"archer" as const,add:{dex:15,agi:9,vit:3},hp:166,mp:58,atk:39,matk:19},
  ];
  for (const r of rows) {
    const s=noviceStats(r.add,r.job), c=noviceCombat(10,r.job,r.add);
    assert.equal(Object.values(s).reduce((a,b)=>a+b),65);
    assert.equal(Object.values(CLASS_PROFILES[r.job].bonus).reduce((a,b)=>a+b,0),8);
    assert.equal(novicePointsLeft(10,r.add),0);
    assert.equal(c.maxHp,r.hp);assert.equal(c.maxMp,r.mp);assert.equal(c.atk,r.atk);assert.equal(c.matk,r.matk);
  }
});
test("equipment is a removable layer: VIT and INT affect HP/MP once, flat bonuses once", () => {
  const add={vit:3,int:2}, before=noviceCombat(5,"novice",add);
  const worn=noviceCombat(5,"novice",add,{stats:{vit:2,int:3},hp:7,mp:4,atk:5,def:3});
  assert.equal(worn.maxHp,before.maxHp+8+7);assert.equal(worn.maxMp,before.maxMp+6+4);
  assert.equal(worn.atk,before.atk+5);assert.equal(worn.def,before.def+2+3);
  assert.deepEqual(noviceCombat(5,"novice",add),before);
});
test("requests reject overspending, unknown fields, nonintegers and values beyond the stat cap", () => {
  assert.deepEqual(allocateNovice(1,"novice",zeroStats(),{str:1}),{ok:false,reason:"not-enough-points"});
  assert.deepEqual(allocateNovice(10,"novice",zeroStats(),{str:28}),{ok:false,reason:"not-enough-points"});
  assert.deepEqual(allocateNovice(10,"novice",zeroStats(),{hp:1}),{ok:false,reason:"unknown-stat"});
  for (const bad of [null,[],{str:-1},{str:1.5},{str:NaN},{str:Infinity}]) assert.equal(allocateNovice(10,"novice",zeroStats(),bad).ok,false);
  assert.deepEqual(allocateNovice(40,"warrior",zeroStats(),{str:90}),{ok:false,reason:"over-cap",stat:"str"});
  assert.equal(noviceDefenseFactor(5),100/105);
});

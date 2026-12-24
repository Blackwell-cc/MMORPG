import { test } from "node:test";
import assert from "node:assert/strict";
import { CLASS_PROFILES } from "../../src/data/novice.ts";
import {
  allocateNovice, monsterArmorFactor, noviceCombat, noviceDefenseFactor, noviceMpRegen, novicePlanCost, novicePointsEarned, novicePointsLeft,
  noviceRaiseCost, noviceStatCost, noviceStats,
} from "../../src/rules/novice.ts";
import { zeroStats } from "../../src/rules/growth.ts";

test("new Novice has five in all stats, HP80 MP30 power10 defenses5 and no unearned points", () => {
  assert.deepEqual(noviceStats({}, "novice"), {str:5,agi:5,vit:5,int:5,dex:5,luk:5});
  assert.deepEqual(noviceCombat(1, "novice", {}), {profile:"novice",atk:10,matk:10,def:5,mdef:5,maxHp:80,maxMp:30,critPct:5,critDamagePct:150,attackSpeedPct:75,dodgePct:1.5,penetrationPct:0,castSpeedPct:100,live:true});
  assert.equal(novicePointsLeft(1, {}), 0);
  assert.equal(novicePointsLeft(2, {}), 3);
  assert.equal(novicePointsLeft(10, {}), 34);
});
test("spending belongs to the player, class bonus is separate and not charged as allocation", () => {
  const current = zeroStats();
  const r = allocateNovice(10, "novice", current, {str:17,vit:11,dex:4});
  assert.ok(r.ok);
  assert.equal(r.spent,34);
  assert.equal(novicePointsLeft(10,r.statsAdded),0);
  assert.equal(noviceStats(r.statsAdded,"warrior").str,27);
  assert.equal(noviceStats(r.statsAdded,"warrior").vit,19);
  assert.deepEqual(current,zeroStats());
});
test("all three allocation examples spend exactly 34 points and grant equal bonus budget eight", () => {
  const rows = [
    {job:"warrior" as const,add:{str:17,vit:11,dex:4},hp:220,mp:71,atk:41,matk:19},
    {job:"mage" as const,add:{int:17,dex:11,vit:4},hp:160,mp:130,atk:19,matk:41},
    {job:"archer" as const,add:{dex:17,agi:11,vit:4},hp:170,mp:76,atk:41,matk:19},
  ];
  for (const r of rows) {
    const s=noviceStats(r.add,r.job), c=noviceCombat(10,r.job,r.add);
    assert.equal(Object.values(s).reduce((a,b)=>a+b),70);
    assert.equal(Object.values(CLASS_PROFILES[r.job].bonus).reduce((a,b)=>a+b,0),8);
    assert.equal(novicePlanCost(r.add),34);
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
  // One stat from 34 points: +24 costs 33, +25 costs 35.
  assert.equal(allocateNovice(10,"novice",zeroStats(),{str:24}).ok,true);
  assert.deepEqual(allocateNovice(10,"novice",zeroStats(),{str:25}),{ok:false,reason:"not-enough-points"});
  assert.deepEqual(allocateNovice(10,"novice",zeroStats(),{hp:1}),{ok:false,reason:"unknown-stat"});
  for (const bad of [null,[],{str:-1},{str:1.5},{str:NaN},{str:Infinity}]) assert.equal(allocateNovice(10,"novice",zeroStats(),bad).ok,false);
  // Level 60 has the points for either request, so only the cap can refuse: 5 + 5 class + 90 is over 99.
  assert.ok(novicePointsLeft(60,{}) >= novicePlanCost({str:90}));
  assert.equal(allocateNovice(60,"warrior",zeroStats(),{str:89}).ok,true);
  assert.deepEqual(allocateNovice(60,"warrior",zeroStats(),{str:90}),{ok:false,reason:"over-cap",stat:"str"});
  assert.deepEqual(allocateNovice(1,"novice",zeroStats(),{str:100}),{ok:false,reason:"over-cap",stat:"str"});
  assert.equal(noviceDefenseFactor(5),100/105);
});
test("G4.29 a raise costs floor(value / 10) points, at least 1, so the price steps up at 20 and 30", () => {
  assert.deepEqual([0,5,9,10,19,20,29,30,39,90,98].map(noviceStatCost),[1,1,1,1,1,2,2,3,3,9,9]);
  // The value is 5 + allocated points: 14 allocated = 19, 24 allocated = 29.
  assert.equal(noviceRaiseCost("str",14,1),1); // 19 → 20
  assert.equal(noviceRaiseCost("str",15,1),2); // 20 → 21
  assert.equal(noviceRaiseCost("str",14,2),3);
  assert.equal(noviceRaiseCost("str",24,1),2); // 29 → 30
  assert.equal(noviceRaiseCost("str",25,1),3); // 30 → 31
  assert.equal(noviceRaiseCost("str",24,2),5);
  assert.equal(noviceRaiseCost("str",24,0),0);
  assert.equal(novicePlanCost({str:2,vit:1},{str:14}),4);
  // The class bonus is free and does not raise the price: a Warrior shows 20 STR here, the price is that of 15.
  const r=allocateNovice(10,"warrior",{...zeroStats(),str:10},{str:1});
  assert.ok(r.ok);assert.equal(r.spent,1);
  // The charge follows the steps in one request too: 19 → 21 is 1 + 2.
  const two=allocateNovice(10,"novice",{...zeroStats(),str:14},{str:2});
  assert.ok(two.ok);assert.equal(two.spent,3);
});
test("G4.29 points earned: 3 a level plus 1 for every 5 levels reached", () => {
  assert.deepEqual([1,2,4,5,9,10,20].map(novicePointsEarned),[0,3,9,13,29,34,91]);
});
test("G4.29 a build saved before the new prices keeps its stats, shows 0 points and cannot add until the level catches up", () => {
  // 27 points in STR was a full Lv 10 build at one point each. It costs 41 now.
  const old={...zeroStats(),str:27};
  assert.equal(novicePlanCost(old),41);
  assert.equal(novicePointsLeft(10,old),0);
  assert.deepEqual(allocateNovice(10,"warrior",old,{vit:1}),{ok:false,reason:"not-enough-points"});
  assert.equal(noviceStats(old,"warrior").str,37);
  assert.equal(novicePointsLeft(11,old),0); // 39 earned
  assert.equal(novicePointsLeft(12,old),3); // 44 earned
  assert.equal(allocateNovice(12,"warrior",old,{vit:3}).ok,true);
});
test("G4.28 AGI, DEX and LUK percentages follow the table and stop at their caps", () => {
  const pick=(job:"novice"|"warrior"|"mage"|"archer",added:object,gear?:object)=>{
    const c=noviceCombat(1,job,added,gear);
    return [c.attackSpeedPct,c.dodgePct,c.critPct,c.critDamagePct,c.penetrationPct,c.castSpeedPct];
  };
  assert.deepEqual(pick("novice",{agi:20}),[87,7.5,5,150,0,100]);
  assert.deepEqual(pick("novice",{luk:20}),[75,1.5,13,170,0,100]);
  assert.deepEqual(pick("novice",{dex:20}),[75,1.5,5,150,10,100]);
  // Only the Mage casts faster. The class bonus counts: 5 + 3 + 20 = 28 DEX.
  assert.deepEqual(pick("mage",{dex:20}),[100,1.5,5,150,11.5,111.5]);
  assert.deepEqual(pick("archer",{dex:20}),[101.8,2.4,5,150,12.5,100]);
  // Dodge stops at 15 (50 AGI), attack speed at +40 (72 AGI). (G6.88) Novice starts at 75, every other class at 100.
  assert.deepEqual([44,45,46].map(agi=>pick("novice",{agi})[1]),[14.7,15,15]);
  assert.deepEqual([66,67,94].map(agi=>pick("novice",{agi})[0]),[114.6,115,115]);
  assert.deepEqual([66,67,94].map(agi=>pick("warrior",{agi})[0]),[139.6,140,140]);
  // Cast speed stops at +40 (85 DEX).
  assert.deepEqual([76,77,78].map(dex=>pick("mage",{dex})[5]),[139.5,140,140]);
  // Crit 60 and penetration 50 are past 99 in one stat, only gear reaches them. Crit damage has no cap.
  assert.deepEqual(pick("novice",{luk:94},{stats:{luk:43}}).slice(2,4),[59.8,287]);
  assert.deepEqual(pick("novice",{luk:94},{stats:{luk:60}}).slice(2,4),[60,304]);
  assert.deepEqual([5,6,30].map(dex=>pick("novice",{dex:94},{stats:{dex}})[4]),[49.5,50,50]);
});
test("G4.28 monster DEF: no penetration deals the listed damage, penetration adds, an armored monster takes less", () => {
  for (const level of [1,10,20]) assert.equal(monsterArmorFactor(level,0),1);
  assert.equal(monsterArmorFactor(20,50),120/110);
  assert.equal(monsterArmorFactor(20,100),120/100);
  assert.equal(monsterArmorFactor(20,0,60),120/160);
  assert.equal(monsterArmorFactor(20,50,60),120/130);
  // Out of range values are held at the ends.
  assert.equal(monsterArmorFactor(20,250),monsterArmorFactor(20,100));
  assert.equal(monsterArmorFactor(20,-10),1);
  assert.equal(monsterArmorFactor(20,0,-5),120/100);
});
test("G4.26 MP comes back as a percent of max MP a second: 1%, Archer 1.5%, three times that at peace", () => {
  const near=(a:number,b:number)=>assert.ok(Math.abs(a-b)<1e-9,a+" vs "+b);
  for (const job of ["novice","warrior","mage"] as const) { near(noviceMpRegen(job,200,false),2);near(noviceMpRegen(job,200,true),6); }
  near(noviceMpRegen("archer",200,false),3);near(noviceMpRegen("archer",200,true),9);
  near(noviceMpRegen("novice",30,false),.3);
  assert.equal(noviceMpRegen("mage",0,true),0);
});

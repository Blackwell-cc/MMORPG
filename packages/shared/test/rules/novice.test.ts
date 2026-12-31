import { test } from "node:test";
import assert from "node:assert/strict";
import { CLASS_PROFILES } from "../../src/data/novice.ts";
import {
  allocateNovice, monsterArmorFactor, noviceCombat, noviceDefenseFactor, noviceHpRegen, noviceMpRegen, noviceOverspent, novicePlanCost, novicePointsEarned, novicePointsLeft,
  noviceRaiseCost, noviceStatCost, noviceStats,
} from "../../src/rules/novice.ts";
import { zeroStats } from "../../src/rules/growth.ts";

test("new Novice has five in all stats, HP80 MP30 power10 defenses5 and no unearned points", () => {
  assert.deepEqual(noviceStats({}, "novice"), {str:5,agi:5,vit:5,int:5,dex:5,luk:5});
  assert.deepEqual(noviceCombat(1, "novice", {}), {profile:"novice",atk:10,matk:10,def:5,mdef:5,maxHp:80,maxMp:30,critPct:5,critDamagePct:150,attackSpeedPct:75,dodgePct:1.5,penetrationPct:0,magicPenetrationPct:0,castSpeedPct:100,hpRegen:.43,live:true});
  assert.equal(novicePointsLeft(1, {}), 0);
  assert.equal(novicePointsLeft(2, {}), 3);
  assert.equal(novicePointsLeft(10, {}), 28);
});
test("spending belongs to the player, class bonus is separate and not charged as allocation", () => {
  const current = zeroStats();
  const r = allocateNovice(10, "novice", current, {str:11,vit:6,dex:4});
  assert.ok(r.ok);
  assert.equal(r.spent,28);
  assert.equal(novicePointsLeft(10,r.statsAdded),0);
  assert.equal(noviceStats(r.statsAdded,"warrior").str,21);
  assert.equal(noviceStats(r.statsAdded,"warrior").vit,14);
  assert.deepEqual(current,zeroStats());
});
test("all three allocation examples spend exactly the 28 points of Lv 10 and grant equal bonus budget eight", () => {
  const rows = [
    {job:"warrior" as const,add:{str:11,vit:6,dex:4},hp:200,mp:71,atk:35,matk:19},
    {job:"mage" as const,add:{int:11,dex:6,vit:4},hp:160,mp:118,atk:19,matk:35},
    {job:"archer" as const,add:{dex:11,agi:6,vit:4},hp:170,mp:76,atk:35,matk:19},
  ];
  for (const r of rows) {
    const s=noviceStats(r.add,r.job), c=noviceCombat(10,r.job,r.add);
    assert.equal(Object.values(s).reduce((a,b)=>a+b),59);
    assert.equal(Object.values(CLASS_PROFILES[r.job].bonus).reduce((a,b)=>a+b,0),8);
    assert.equal(novicePlanCost(r.add),28);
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
  // One stat from 28 points: +16 costs 28, +17 costs 31.
  assert.equal(allocateNovice(10,"novice",zeroStats(),{str:16}).ok,true);
  assert.deepEqual(allocateNovice(10,"novice",zeroStats(),{str:17}),{ok:false,reason:"not-enough-points"});
  assert.deepEqual(allocateNovice(10,"novice",zeroStats(),{hp:1}),{ok:false,reason:"unknown-stat"});
  for (const bad of [null,[],{str:-1},{str:1.5},{str:NaN},{str:Infinity}]) assert.equal(allocateNovice(10,"novice",zeroStats(),bad).ok,false);
  // Level 80 has the points for either request, so only the cap can refuse: 5 + 5 class + 90 is over 99.
  assert.ok(novicePointsLeft(80,{}) >= novicePlanCost({str:90}));
  assert.equal(allocateNovice(80,"warrior",zeroStats(),{str:89}).ok,true);
  assert.deepEqual(allocateNovice(80,"warrior",zeroStats(),{str:90}),{ok:false,reason:"over-cap",stat:"str"});
  assert.deepEqual(allocateNovice(1,"novice",zeroStats(),{str:100}),{ok:false,reason:"over-cap",stat:"str"});
  assert.equal(noviceDefenseFactor(5),100/105);
});
test("G4.35 a raise costs 1 + floor(value / 10) points, so the price steps up at 10, 20 and 30", () => {
  assert.deepEqual([0,5,9,10,19,20,29,30,39,90,98].map(noviceStatCost),[1,1,1,2,2,3,3,4,4,10,10]);
  // The value is 5 + allocated points: 4 allocated = 9, 14 allocated = 19.
  assert.equal(noviceRaiseCost("str",4,1),1); // 9 → 10
  assert.equal(noviceRaiseCost("str",5,1),2); // 10 → 11
  assert.equal(noviceRaiseCost("str",14,1),2); // 19 → 20
  assert.equal(noviceRaiseCost("str",15,1),3); // 20 → 21
  assert.equal(noviceRaiseCost("str",14,2),5);
  assert.equal(noviceRaiseCost("str",24,1),3); // 29 → 30
  assert.equal(noviceRaiseCost("str",25,1),4); // 30 → 31
  assert.equal(noviceRaiseCost("str",24,2),7);
  assert.equal(noviceRaiseCost("str",24,0),0);
  assert.equal(novicePlanCost({str:2,vit:1},{str:14}),6);
  // The class bonus is free and does not raise the price: a Warrior shows 20 STR here, the price is that of 15.
  const r=allocateNovice(10,"warrior",{...zeroStats(),str:10},{str:1});
  assert.ok(r.ok);assert.equal(r.spent,2);
  // The charge follows the steps in one request too: 19 → 21 is 2 + 3.
  const two=allocateNovice(10,"novice",{...zeroStats(),str:14},{str:2});
  assert.ok(two.ok);assert.equal(two.spent,5);
});
test("G4.35 points earned: 3 a level plus 1 for every 10 levels reached", () => {
  assert.deepEqual([1,2,5,9,10,16,20,30,40,49].map(novicePointsEarned),[0,3,12,24,28,52,69,120,181,244]);
});
test("G4.35 a build saved under the older prices is overspent: 0 points until the server hands all of them back", () => {
  // 17 STR, 11 VIT, 4 DEX was a full Lv 10 build (34 points). It costs 31 + 17 + 4 now and Lv 10 earns 28.
  const old={...zeroStats(),str:17,vit:11,dex:4};
  assert.equal(novicePlanCost(old),52);
  assert.equal(noviceOverspent(10,old),true);
  assert.equal(novicePointsLeft(10,old),0);
  assert.deepEqual(allocateNovice(10,"warrior",old,{luk:1}),{ok:false,reason:"not-enough-points"});
  // Every point back = the build is empty, and all the points of the level can be spent again.
  assert.equal(noviceOverspent(10,zeroStats()),false);
  assert.equal(novicePointsLeft(10,zeroStats()),28);
  // Spending through the rules never becomes overspent again, down to the last point.
  for (const level of [1,2,5,10,20,49]) {
    let added=zeroStats();
    for (let i=0;i<400;i++) for (const id of ["str","vit","dex"] as const) { const r=allocateNovice(level,"warrior",added,{[id]:1}); if (r.ok) added=r.statsAdded; }
    assert.equal(noviceOverspent(level,added),false);
    assert.ok(novicePlanCost(added)<=novicePointsEarned(level));
  }
});
test("G4.36 HP comes back every second by level and VIT, three times faster at rest, about a minute to full at every level", () => {
  const near=(a:number,b:number)=>assert.ok(Math.abs(a-b)<1e-9,a+" vs "+b);
  near(noviceHpRegen(1,5,false),.43);
  near(noviceHpRegen(10,5,false),.7);near(noviceHpRegen(10,5,true),2.1);
  near(noviceHpRegen(10,15,false),1.1); // 10 VIT above 5
  near(noviceHpRegen(49,25,false),2.67);
  near(noviceHpRegen(10,0,false),.7); // below 5 VIT never slows it down
  // The character page shows the same number: class VIT, points and gear count, like max HP.
  assert.equal(noviceCombat(10,"warrior",{vit:6}).hpRegen,1.06); // 5 + 3 + 6 = 14 VIT
  assert.equal(noviceCombat(10,"warrior",{vit:6},{stats:{vit:2}}).hpRegen,1.14);
  // Seconds from empty to full at rest with a third of the points in VIT.
  for (const [level,vit] of [[5,3],[10,6],[20,11],[30,16],[40,21],[49,25]] as const) {
    const c=noviceCombat(level,"warrior",{vit}),secs=c.maxHp/(c.hpRegen*3);
    assert.ok(secs>45&&secs<75,"Lv "+level+": "+secs.toFixed(0)+" s");
  }
});
test("G4.53 magic penetration: DEX as before, INT adds a fifth of a percent, one cap, gear counts, physical unchanged", () => {
  const pen=(job:"novice"|"warrior"|"mage"|"cleric"|"archer",added:object,gear?:object)=>{const c=noviceCombat(20,job,added,gear);return [c.penetrationPct,c.magicPenetrationPct];};
  assert.deepEqual(pen("novice",{}),[0,0]);
  assert.deepEqual(pen("novice",{dex:10}),[5,5]);
  assert.deepEqual(pen("novice",{int:10}),[0,2]);
  // Mage: +5 INT and +3 DEX from the class = 1 + 1.5
  assert.deepEqual(pen("mage",{}),[1.5,2.5]);
  assert.deepEqual(pen("cleric",{}),[0,1]);
  assert.deepEqual(pen("mage",{int:20,dex:10}),[6.5,11.5]);
  assert.deepEqual(pen("mage",{int:20,dex:10},{stats:{int:6,dex:4}}),[8.5,14.7]);
  assert.deepEqual(pen("mage",{int:89,dex:90}),[46.5,50],"one cap for both sources together");
  // nobody loses: a caster's magic penetration is never below what the same DEX gave before
  for (const job of ["mage","cleric"] as const) for (let int=0;int<=80;int+=8) for (let dex=0;dex<=80;dex+=8) {
    const [p,m]=pen(job,{int,dex}); assert.ok(m!>=p! && m!<=50, `${job} ${int} ${dex}`);
  }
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

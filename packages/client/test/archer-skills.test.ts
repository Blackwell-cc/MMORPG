import { PULSE, ARCHER_SKILL_BOOK, ARCHER_BRAND, ARCHER_VOLLEY, VOLLEY, BRAND } from "@upclass/shared/data/archer.ts";
import { classStartPoints, decideLearn } from "@upclass/shared/rules/growth.ts";
import { regenMp, skillMpCost } from "@upclass/shared/rules/mana.ts";
import { GROWTH } from "@upclass/shared/data/growth.ts";
import { buffTime } from "../src/logic/buff-time.ts";
import test from "node:test";
import assert from "node:assert/strict";
import {
  ARCHER_BASES, ARCHER_IDS, ARCHER_PATHS, ARCHER_SHARED, ARCHER_SKILLS,
  archerElement, available, initialPlan, planBlock, requirements, spent, type ArcherId, type ArcherPlan,
} from "../src/logic/archer-skills.ts";

test("Archer board • three starters open from 0 (G5.92), three shared passives and no Warrior skill", () => {
  assert.equal(new Set(ARCHER_IDS).size, 15);
  assert.deepEqual(ARCHER_SHARED.map(id => ARCHER_SKILLS[id].name), ["เนตรเวหา", "หมายหัว", "ชีพจรนักล่า"]);
  assert.equal(ARCHER_IDS.filter(id => ARCHER_SKILLS[id].kind === "ติดตัว").length, 5);
  const plan = initialPlan();
  assert.equal(spent(plan), 0);
  assert.deepEqual(ARCHER_IDS.filter(id => available(plan,id)), ARCHER_BASES);
  const max = {...plan};
  for (const id of ARCHER_IDS) {
    assert.ok(planBlock(plan,id,-1,12));
    max[id] = ARCHER_SKILLS[id].max;
    assert.ok(planBlock(max,id,1,100));
    for (let n=1; n<=max[id]; n++) assert.doesNotMatch(ARCHER_SKILLS[id].value(n), /undefined|NaN/);
  }
  assert.equal(spent(max), 91, "(G5.92) ไม่มีระดับฟรี: นับทุกระดับ");
  assert.ok(ARCHER_IDS.every(id => available(max,id)));
});

test("Archer board • both middle branches are required for the fourth skill", () => {
  for (const [base,area,passive,end] of ARCHER_PATHS) {
    const plan = {...initialPlan(), [base]:2};
    assert.ok(available(plan,area));
    assert.ok(available(plan,"sight"));
    assert.ok(!available(plan,passive));
    plan[base]++;
    assert.ok(available(plan,passive));
    plan[passive]++;
    assert.ok(!available(plan,end));
    plan[area]++;
    assert.ok(available(plan,end));
    plan[end]++;
    assert.ok(planBlock(plan,area,-1,49));
    assert.ok(planBlock(plan,passive,-1,49));
    assert.ok(planBlock(plan,base,-1,49));
    assert.equal(planBlock(plan,end,-1,49),"");
  }
});

test("หมายหัว • both paths cost 9 or 10 points from 0 (G5.92); a surviving alternative permits refund", () => {
  for (let a=1;a<=10;a++) for (let b=1;b<=10;b++) for (let c=1;c<=10;c++) for (let s=0;s<=5;s++) {
    const ranked = [a,b,c].sort((x,y)=>y-x);
    assert.equal(available({...initialPlan(), volley:a, brand:b, seed:c, sight:s},"mark"),
      s>=3 && (ranked[0]!>=5 || ranked[1]!>=3));
  }
  for (const [initial, cost] of [[{volley:5}, 9], [{volley:3,brand:3}, 10]] as const) {
    const plan = {...initialPlan(), ...initial, sight:3, mark:1};
    assert.equal(spent(plan),cost);
    assert.ok(planBlock(plan,"mark",1,8));
    assert.equal(planBlock(plan,"mark",1,12),"");
    assert.ok(planBlock(plan,"volley",-1,12));
    assert.ok(planBlock(plan,"sight",-1,12));
    assert.equal(planBlock({...plan,seed:5},"volley",-1,12),"");
  }
});

test("ชีพจรนักล่า • all nine pairs, mixing paths and retaining prerequisites on refund", () => {
  for (const [first,area] of ARCHER_PATHS) for (const [other,,passive] of ARCHER_PATHS) {
    const plan = {...initialPlan()};
    function add(id: ArcherId, n: number) {
      while (plan[id]<n) {
        assert.equal(planBlock(plan,id,1,12),"");
        plan[id]++;
      }
    }
    add(first,2); add(area,3); add(other,3); add(passive,1);
    assert.ok(!available(plan,"quiver"));
    add(passive,2); add("quiver",1);
    const ranks = Object.fromEntries(ARCHER_IDS.filter(id=>plan[id]>0).map(id=>["archer."+id,plan[id]]));
    assert.ok(decideLearn(10,{},ranks,ARCHER_SKILL_BOOK,classStartPoints(false)).ok);
    for (const [id,value] of [[area,2],[passive,1]] as const) {
      const bad = decideLearn(10,{},{...ranks,["archer."+id]:value},ARCHER_SKILL_BOOK,classStartPoints(false));
      assert.ok(!bad.ok && bad.reason==="needs-prerequisite" && bad.skillId===PULSE.id);
    }
    assert.equal(spent(plan), first === other ? 9 : 11, "(G5.92) ท่าหลักไม่มี Lv 1 ฟรี");
    assert.ok(planBlock(plan,passive,-1,12));
    assert.ok(planBlock(plan,area,-1,12));
  }
  const extra: ArcherPlan = {...initialPlan(),brand:2,rain:3,seed:3,thorns:3,dew:2,quiver:1};
  assert.equal(planBlock(extra,"rain",-1,12),"");
  assert.ok(planBlock(extra,"dew",-1,12));
});

test("Archer • badges identify all three paths and shared prerequisites use any path", () => {
  assert.deepEqual(ARCHER_SHARED.map(archerElement), ["shared", "shared", "shared"]);
  for (const [index,path] of ARCHER_PATHS.entries()) {
    assert.deepEqual(path.map(archerElement), Array(4).fill(["wind", "fire", "plant"][index]));
  }
  const plan = { ...initialPlan(), brand:3, rain:3, seed:3, dew:2, sight:3 };
  assert.deepEqual(requirements("mark",plan).map(rule => rule.met), [true,true]);
  assert.deepEqual(requirements("quiver",plan).map(rule => rule.candidates),
    [["pierce","rain","thorns"],["wing","ember","dew"]]);
  assert.deepEqual(requirements("burst",plan).map(rule => rule.met), [true,false]);
  assert.deepEqual(requirements("roots",plan).map(rule => rule.met), [false,true]);
});

test("Buff time fits a square, counts down and disappears on expiry",()=>{
  assert.deepEqual([7200000,3600000,3599999,120000,60000,59000,5100,1000,1,0,-10].map(buffTime),
    ["2H","1H","59M","2M","1M","59","6","1","1","",""]);
});

test("Archer MP • board follows server costs, passives and normal arrows stay free",()=>{
  assert.equal(ARCHER_SKILL_BOOK.size,ARCHER_IDS.length);
  assert.equal(ARCHER_SKILLS.quiver.name,PULSE.name);
  assert.deepEqual([1,2,3].map(ARCHER_SKILLS.quiver.value),[4,3,2].map(n=>"คืน 1 MP ทุก "+n+" ชุดที่เข้าเงื่อนไข"));
  for(const skill of ARCHER_SKILL_BOOK.values()){
    const id=skill.codexId as ArcherId;
    assert.equal(ARCHER_SKILLS[id].cost, skillMpCost(skill.id));
  }
  for(const skill of Object.values(ARCHER_SKILLS)){
    assert.equal(skill.cost===0,skill.kind==="ติดตัว");
  }
  assert.equal(skillMpCost("archer.basic"),0);
  assert.equal(ARCHER_SKILLS.brand.cooldown,ARCHER_BRAND.cooldownMs/1000);
  // (G5.109) shown as "2 วินาที" · Seed still has none
  assert.equal(ARCHER_SKILLS.volley.cooldown,2);
  assert.equal(ARCHER_SKILLS.seed.cooldown,0);
});

test("Archer MP • sustained shooting outpaces regeneration from a full starting pool",()=>{
  // (G5.109) One Volley every 2 seconds: the pool lasts far longer than the 14 seconds of non-stop casting before.
  for(const [id,period,min,max] of [[BRAND.id,ARCHER_BRAND.cooldownMs,18000,30000],[VOLLEY.id,ARCHER_VOLLEY.cooldownMs,50000,200000]] as const){
    const cost=skillMpCost(id);
    let pool={mp:Number(GROWTH.mp.max),carry:0}, casts=0;
    while(pool.mp>=cost && casts<100){
      pool=regenMp(pool.mp-cost,GROWTH.mp.max,pool.carry,period);
      casts++;
    }
    assert.ok(casts*period>=min && casts*period<=max,id+" "+casts*period+" ms");
    assert.ok(pool.mp<cost);
  }
});

test("Rain shows three strikes and the combined arrow multiplier on the skill board",()=>{
  const rain=ARCHER_SKILLS.rain;
  assert.match(rain.effect,/3 ระลอก.*0\.38 วิ.*180 หน่วย.*4 ตัว.*ศรปกติ/);
  assert.match(rain.value(2),/3 × 30%.*90%/);
  assert.match(rain.value(10),/3 × 46%.*138%/);
});

test("Ember matches the live skill book and requires the third Brand rank",()=>{
  const ember=ARCHER_SKILL_BOOK.get("archer.ember")!;
  assert.equal(ember.kind,"passive");
  assert.equal(ember.mpCost,0);
  assert.equal(ember.maxRank,3);
  assert.deepEqual(ember.needs,{skillId:BRAND.id,rank:3});
  assert.equal(available({...initialPlan(),brand:2},"ember"),false);
  assert.equal(available({...initialPlan(),brand:3},"ember"),true);
  assert.deepEqual([1,2,3].map(ARCHER_SKILLS.ember.value),["บวก 5% ของศรปกติ","บวก 10% ของศรปกติ","บวก 15% ของศรปกติ"]);
});

test("Burst uses both fire prerequisites, five durations and the shared explosion curve",()=>{
  const def=ARCHER_SKILL_BOOK.get("archer.burst")!;
  assert.equal(def.kind,"buff");
  assert.equal(def.maxRank,5);
  assert.equal(def.mpCost,8);
  assert.equal(ARCHER_SKILLS.burst.cooldown,16);
  assert.equal(ARCHER_SKILLS.wing.cooldown,60);
  const plan={...initialPlan(),brand:3,rain:1,ember:1};
  assert.equal(available(plan,"burst"),true);
  assert.equal(available({...plan,rain:0},"burst"),false);
  assert.equal(available({...plan,ember:0},"burst"),false);
  assert.match(ARCHER_SKILLS.burst.effect,/ยิงปกติแรงขึ้น 10%.*ท่าใดก็ได้/);
  assert.deepEqual([1,2,3,4,5].map(ARCHER_SKILLS.burst.value),
    ["5 วิ · ระเบิด 35%","6 วิ · ระเบิด 50%","7 วิ · ระเบิด 65%","8 วิ · ระเบิด 65%","10 วิ · ระเบิด 65%"]);
});

test("Thorns matches the live prerequisite, cooldown and both damage curves",()=>{
  const skill=ARCHER_SKILLS.thorns;
  assert.equal(available(initialPlan(),"thorns"),false);
  assert.equal(available({...initialPlan(),seed:2},"thorns"),true);
  assert.equal(skill.cooldown,1.2);
  assert.equal(skill.cost,10);
  assert.match(skill.value(1),/63%.*98%/);
  assert.match(skill.value(10),/90%.*125%/);
});

test("Dew requires Seed 3, costs no MP and restores more often at each rank",()=>{
  const passive=ARCHER_SKILL_BOOK.get("archer.dew")!;
  assert.equal(passive.kind,"passive");
  assert.equal(passive.mpCost,0);
  assert.equal(passive.maxRank,3);
  assert.deepEqual(passive.needs,{skillId:"archer.seed",rank:3});
  assert.equal(available({...initialPlan(),seed:2},"dew"),false);
  assert.equal(available({...initialPlan(),seed:3},"dew"),true);
  assert.deepEqual([1,2,3].map(ARCHER_SKILLS.dew.value),["ฟื้นทุก 9 ชุดที่โดน","ฟื้นทุก 7 ชุดที่โดน","ฟื้นทุก 5 ชุดที่โดน"]);
});

test("Roots has two plant prerequisites and the same shield and timing as the field",()=>{
  const plan={...initialPlan(),seed:3,thorns:1,dew:1};
  assert.equal(available(plan,"roots"),true);
  assert.equal(available({...plan,thorns:0},"roots"),false);
  assert.equal(available({...plan,dew:0},"roots"),false);
  const def=ARCHER_SKILLS.roots;
  assert.equal(def.max,3);
  assert.equal(def.cooldown,10);
  assert.equal(def.cost,8);
  assert.deepEqual([1,2,3].map(def.value),["โล่ 4% ของ HP สูงสุด","โล่ 6% ของ HP สูงสุด","โล่ 8% ของ HP สูงสุด"]);
});

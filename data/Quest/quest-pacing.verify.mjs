import fs from "node:fs";import assert from "node:assert/strict";
const read=p=>JSON.parse(fs.readFileSync(new URL(p,import.meta.url),"utf8"));
const p=read("quest-pacing-revision.json"),old=read("main-story/progression-revision.json"),forest=read("hollowwood-story/quests.json"),base=read("main-story/quests.json"),approved=read("../../previews/first-quest-starter/approved-quest.json");
assert.equal(p.runtimeEnabled,false);assert.match(p.status,/owner-approved/);assert.equal(forest.runtimeEnabled,false);assert.equal(base.status.runtimeEnabled,true);assert.equal(p.quests.length,12);
const quantities=[5,10,10,15,15,20,10,15,20,10,10,10];assert.deepEqual(p.quests.map(q=>q.proposedQuantity),quantities);
assert.equal(p.quests.reduce((n,q)=>n+q.previousQuantity,0),47);assert.equal(quantities.reduce((a,b)=>a+b),150);assert.equal(quantities.slice(0,6).reduce((a,b)=>a+b),75);assert.equal(quantities.slice(6).reduce((a,b)=>a+b),75);
let lo=0,hi=0;for(const[i,q]of old.quests.entries()){const v=read("../Monster/"+q.key+".json").design.levelProfiles.filter(v=>v.level>=q.target.minLevel&&v.level<=q.target.maxLevel),qty=quantities[i];assert.equal(p.quests[i].previousQuantity,q.count);lo+=qty*Math.min(...v.map(v=>v.exp));hi+=qty*Math.max(...v.map(v=>v.exp));}
assert.deepEqual([lo,hi],p.expBudget.mainMonsterBaseExp);assert.deepEqual([lo+800,hi+800],p.expBudget.mainWithCompletionBaseExp);
for(const[i,q]of base.quests.entries()){const goal=i?base.parameters[q.objectives.find(o=>o.kind==="kill").goalParameter]:q.external.approvedGoals.defeatSlime;assert.equal(goal,quantities[i]);}
for(const[i,q]of forest.quests.entries()){assert.equal(q.objectives[0].target.quantity,quantities[i+6]);assert.equal(p.quests[i+6].previousQuantity,old.forestFollowUps.quests[i].count);}
for(const q of p.quests){assert.equal(q.timingStatus,"design-target-not-measured");assert.ok(q.targetMinutes[0]>0&&q.targetMinutes[1]>=q.targetMinutes[0]);}
assert.deepEqual(p.preserve.starterReward,approved.reward);assert.equal(p.preserve.jellyGuaranteeWithinFirstCreditedKills,3);assert.equal(p.classTrial.targets.reduce((n,q)=>n+q.proposedQuantity,0),10);
console.log("ผ่านสัดส่วนที่รับแล้ว12ตอน/150ตัว runtimeตรงcanonical เยลลี่ตัวที่3/เป้าสไลม์5และรางวัลเดิม EXPจากprofileตรง");

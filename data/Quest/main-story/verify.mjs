// Canonical data checks. Runtime/network/collision checks are separate server tests.
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const read = p => JSON.parse(readFileSync(new URL(p, import.meta.url), "utf8"));
const pack=read("quests.json"), dialogue=read("dialogue.json"), pacing=read("../quest-pacing-revision.json");
const forest=read("../hollowwood-story/quests.json"), archive=read("reward-proposal.json"), starter=read("starter-reward-revision.json");
const source=readFileSync(new URL("../main-quest-dialogue.md",import.meta.url),"utf8").split(/\r?\n/);
const id=n=>"main-return-"+String(n).padStart(2,"0");
// The established return-route point belongs to Kai; keep point identity distinct from dialogue identity.
const actorForPoint=ref=>ref==="kai-return"?"kai":ref;
assert.equal(pack.formatVersion,3);
assert.equal(pack.status.runtimeEnabled,true);
assert.equal(pack.status.integration,"implemented-pending-review");
assert.equal(pack.quests.length,12);
assert.equal(dialogue.cues.length,243);
const cues=new Map(dialogue.cues.map(c=>[c.id,c])),actors=new Set(Object.values(pack.entities).map(e=>e.ref));
assert.equal(cues.size,243);
for(const c of cues.values()){
 assert.ok(actors.has(c.speaker),c.id);
 const row=source[c.source.line-1].split("|").slice(1,-1).map(v=>v.trim()), repeat=c.kind==="repeat";
 assert.equal(row[0],c.id);assert.equal(row[repeat?2:1],c.speakerName,c.id);assert.equal(row[repeat?3:2],c.text,c.id);
}
const knownFacts=new Set(pack.quests.flatMap(q=>(q.scenes??[]).flatMap(s=>s.factKey?[s.factKey]:[]))),used=new Set();
for(const[i,q]of pack.quests.entries()){
 const n=i+1;assert.equal(q.id,id(n));assert.deepEqual(q.prerequisites,i?[id(i)]:[]);
 assert.equal(q.recommendedLevelIsGate,false);assert.ok(actors.has(actorForPoint(q.acceptor))&&actors.has(actorForPoint(q.submitTo)));
 if(n>6){assert.equal(actorForPoint(q.acceptor),forest.quests[i-6].acceptor);assert.equal(actorForPoint(q.submitTo),forest.quests[i-6].submitTo);}
 const seen=new Set(),objectives=new Set(q.objectives.map(o=>o.key));assert.equal(objectives.size,q.objectives.length);
 for(const o of q.objectives){
  for(const before of o.after??[])assert.ok(seen.has(before),q.id+" "+before);seen.add(o.key);
  if(o.kind==="kill"){
   assert.equal(o.target.mapId,n<=6?"meadow-01":"hollowwood-01");assert.ok(o.target.typeId);
   assert.ok(Number.isSafeInteger(o.target.minLevel)&&o.target.maxLevel>=o.target.minLevel);
   assert.equal(o.goal,null);assert.ok(Object.hasOwn(pack.parameters,o.goalParameter));
   assert.equal(pack.parameters[o.goalParameter],pacing.quests[i].proposedQuantity);
   assert.equal(o.target.quantity,pack.parameters[o.goalParameter]);
  }else if(n>1)assert.ok(Object.hasOwn(pack.points,o.target),q.id+" missing point "+o.target);
 }
 const scenes=q.scenes??[];assert.equal(new Set(scenes.map(s=>s.key)).size,scenes.length);
 for(const s of scenes){if(s.objective)assert.ok(objectives.has(s.objective));if(s.requiresFact)assert.ok(knownFacts.has(s.requiresFact));}
 const refs=[...q.acceptCues,...q.readyCues,...q.completedCues,...scenes.flatMap(s=>s.cues??[]),...scenes.flatMap(s=>s.alternativeWithoutKen??[]),...(q.repeatRules??[]).map(r=>r.cue),...scenes.flatMap(s=>s.fallbackCue?[s.fallbackCue]:[])];
 for(const ref of refs){assert.ok(cues.has(ref),q.id+" missing "+ref);assert.equal(cues.get(ref).episode,n,ref);used.add(ref);}
 const expected=n===1?starter.reward:n<=6?archive.completionRewards[i]:forest.quests[i-6].reward;
 assert.equal(q.reward.kind,"configured");assert.ok(["owner-approved","owner-approved-playtest"].includes(q.reward.approval.status));
 assert.equal(q.reward.experience,expected.baseExp);assert.equal(q.reward.jobExperience,expected.jobExp);assert.equal(q.reward.coins,expected.coins);assert.deepEqual(q.reward.items,expected.items);assert.equal(q.reward.grantOnceOnSubmit,true);
 assert.equal(q.completionEffect.unlock,n<12?id(n+1):null,q.id+" next id");
}
assert.deepEqual([...cues.keys()].filter(k=>!used.has(k)),[]);
const first=pack.quests[0];assert.equal(first.mode,"external-tutorial-adapter");assert.equal(first.external.questId,"guild-journey");assert.equal(first.external.neverGrantStarterItems,true);assert.equal(first.external.legacyDoneDoesNotCompleteEpisode,true);assert.equal(first.reward.additionalGrant,false);
assert.deepEqual(first.external.approvedGoals,{defeatSlime:5,collectJelly:1,sellJelly:1});assert.equal(first.external.starterGrant.enabled,false);assert.equal(first.external.starterGrant.coins,0);assert.deepEqual(first.external.starterGrant.items,[]);assert.equal(first.external.starterGrant.preserveExistingEquipment,true);
assert.deepEqual(first.objectives.map(o=>o.key),["join-guild","go-field","hunt-slime","collect-loot","return-town","sell-loot","report-guild"]);
assert.equal(first.reward.authority,"G10.2/tutorial-completion");assert.equal(first.external.completionRewardRef,"main-return-01.reward");assert.equal(first.reward.approval.task,"G10.53");
assert.equal(starter.completedSavePolicy,"preserve-complete-no-retroactive-grant");
assert.equal(pack.quests[5].completionEffect.changeClass,false);assert.equal(pack.quests[5].completionEffect.showTutorialFlag,false);assert.equal(pack.entities["เคน"].interactive,false);
function sum(qs){return qs.reduce((a,q)=>({base:a.base+q.reward.experience,job:a.job+q.reward.jobExperience,coins:a.coins+q.reward.coins,hp:a.hp+q.reward.items.filter(v=>v.itemTypeId==="potion.hp-s").reduce((n,v)=>n+v.qty,0),mp:a.mp+q.reward.items.filter(v=>v.itemTypeId==="potion.mp-s").reduce((n,v)=>n+v.qty,0)}),{base:0,job:0,coins:0,hp:0,mp:0});}
assert.deepEqual(sum(pack.quests.slice(0,6)),{base:800,job:400,coins:180,hp:20,mp:10});
assert.deepEqual(sum(pack.quests),{base:2140,job:1070,coins:284,hp:24,mp:13});
const g=pack.tutorialJellyGuarantee;assert.equal(g.withinFirstCreditedKills,3);assert.equal(g.minimumEligibleQty,1);assert.equal(g.topUpAtKill,3);
for(const flag of ["countOnlyUniqueCreditedKills","checkCurrentNaturalRollBeforeTopUp","persistentEntitlement","normalLootTableUnchanged"])assert.equal(g[flag],true);
assert.equal(first.external.lootGuaranteeRef,"tutorialJellyGuarantee");
console.log("ผ่าน canonical12ตอน/243คิว เป้า150ตัว รางวัลแรก10HP/10MP/60และเยลลี่3ตัวแรก ไม่มีauthorityจ่ายซ้ำ");

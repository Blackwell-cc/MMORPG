// The old proposal is retained to validate legacy save thresholds; runtime uses current canonical goals.
import {readFileSync} from "node:fs";import assert from "node:assert/strict";
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),"utf8"));
const legacy=read("progression-revision.json"),base=read("quests.json"),pacing=read("../quest-pacing-revision.json");
const sites=read("../../Monster/meadow-levels/sites.json").sites,dialogue=new Map(read("dialogue.json").cues.map(c=>[c.id,c]));
assert.equal(legacy.runtimeEnabled,false);assert.equal(base.quests.length,12);assert.equal(legacy.quests.length,6);assert.equal(base.status.runtimeEnabled,true);
let previous=0,legacyKills=0,newKills=0,minXp=0,maxXp=0;
for(const[i,q]of legacy.quests.entries()){
 const d=read("../../Monster/"+q.key+".json").design,selected=pacing.quests[i],current=base.quests[i];
 assert.ok(q.target.minLevel>previous);previous=q.target.maxLevel;
 const profiles=d.levelProfiles.filter(v=>v.level>=q.target.minLevel&&v.level<=q.target.maxLevel);assert.equal(profiles.length,q.target.maxLevel-q.target.minLevel+1);
 const found=sites.filter(s=>s.key===q.key&&s.level>=q.target.minLevel&&s.level<=q.target.maxLevel).map(s=>s.id);assert.deepEqual(q.navigationSiteIds,found);
 assert.equal(q.count,selected.previousQuantity);legacyKills+=q.count;newKills+=selected.proposedQuantity;
 minXp+=selected.proposedQuantity*Math.min(...profiles.map(v=>v.exp));maxXp+=selected.proposedQuantity*Math.max(...profiles.map(v=>v.exp));
 if(i){const hunt=current.objectives.find(o=>o.kind==="kill");assert.equal(hunt.target.typeId,q.typeId);assert.equal(hunt.target.minLevel,q.target.minLevel);assert.equal(hunt.target.maxLevel,q.target.maxLevel);assert.equal(base.parameters[hunt.goalParameter],selected.proposedQuantity);}
 else{assert.equal(q.target.enforceLevelFilter,false);assert.equal(current.external.approvedGoals.defeatSlime,5);}
}
assert.equal(legacyKills,27);assert.equal(newKills,75);assert.deepEqual([minXp,maxXp],[1910,1995]);
for(const change of legacy.dialogueReplacements){assert.ok(dialogue.has(change.id));assert.equal(dialogue.get(change.id).text,change.text);}
for(const s of legacy.sceneOverrides){assert.ok(base.quests.some(q=>q.id===s.questId));for(const c of s.cues??[])assert.ok(dialogue.has(c));}
const warning=legacy.dialogueReplacements.find(v=>v.id==="E4-15").text;assert.equal(legacy.sceneOverrides.find(s=>s.sceneKey==="sign-warning").text,warning);assert.ok(dialogue.get("E5-05").text.includes(warning));
for(const t of pacing.classTrial.targets){const d=read("../../Monster/"+t.monsterDataKey+".json").design;assert.ok(d.levelProfiles.some(v=>v.level===t.level));assert.equal(t.proposedQuantity,5);assert.ok(sites.some(s=>s.key===t.monsterDataKey&&s.level===t.level));}
for(const[i,q]of legacy.forestFollowUps.quests.entries()){const current=base.quests[i+6],hunt=current.objectives.find(o=>o.kind==="kill"),profile=read("../../Monster/hollowwood-levels/"+q.key+".json").design;assert.equal(pacing.quests[i+6].previousQuantity,q.count);assert.equal(hunt.target.monsterDataKey,q.key);assert.equal(hunt.target.minLevel,q.targetLevel);assert.equal(hunt.target.quantity,pacing.quests[i+6].proposedQuantity);assert.ok(profile.levelProfiles.some(v=>v.level===q.targetLevel));}
console.log("ผ่านประวัติเป้าเดิม27/20สำหรับmigration และเป้าruntime75/75 ชนิด/ระดับ/จุดเกิด/คำเตือนตรงsource");

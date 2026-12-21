import fs from "node:fs";import assert from "node:assert/strict";
const read=p=>JSON.parse(fs.readFileSync(new URL(p,import.meta.url),"utf8"));
const source=read("quests.json"),old=read("../main-story/progression-revision.json").forestFollowUps.quests,base=read("../main-story/quests.json"),pacing=read("../quest-pacing-revision.json");
assert.equal(source.runtimeEnabled,false);assert.equal(source.activation.featureEnabled,false);assert.equal(base.status.runtimeEnabled,true);assert.equal(source.quests.length,6);
const actors=new Set(Object.values(base.entities).map(v=>v.ref)),ids=new Set();let kills=0,cues=0;const total={base:0,job:0,coins:0,hp:0,mp:0};
for(const[i,q]of source.quests.entries()){
 const n=i+7,t=q.objectives[0].target,prior=old[i],current=base.quests[i+6],selected=pacing.quests[i+6],monster=read("../../Monster/hollowwood-levels/"+t.monsterDataKey+".json");
 assert.equal(q.id,"main-return-"+String(n).padStart(2,"0"));assert.equal(current.id,q.id);assert.deepEqual(q.prerequisites,["main-return-"+String(n-1).padStart(2,"0")]);assert.equal(t.monsterDataKey,prior.key);
 assert.equal(selected.previousQuantity,prior.count);assert.equal(t.quantity,selected.proposedQuantity);assert.equal(t.minLevel,prior.targetLevel);assert.equal(t.maxLevel,t.minLevel);assert.ok(monster.design.levelProfiles.some(v=>v.level===t.minLevel));assert.equal(t.mapId,monster.design.mapId);
 const binding=q.runtimeBinding;assert.ok(binding.typeId);assert.ok(binding.inspectionPoint);assert.ok(binding.interactionRadius>0&&binding.interactionRadius<=200);
 const point=base.points[binding.inspectionPoint.id];assert.ok(point,q.id+" point ref");for(const f of ["x","y","mapId"])assert.equal(point[f],binding.inspectionPoint[f]);assert.ok(Number.isFinite(point.x)&&Number.isFinite(point.y));assert.equal(point.mapId,"hollowwood-01");
 const hunt=current.objectives.find(o=>o.kind==="kill");assert.equal(hunt.target.typeId,binding.typeId);assert.equal(hunt.target.quantity,t.quantity);assert.equal(current.objectives.find(o=>o.kind==="inspect-confirm").target,binding.inspectionPoint.id);
 assert.ok(q.objectives[1].requiresSafeGround);assert.deepEqual(q.objectives[1].after,["hunt"]);assert.ok(actors.has(q.acceptor)&&actors.has(q.submitTo));
 assert.ok(q.reward.coins>0&&q.reward.coins<60);assert.equal(q.reward.jobExp,q.reward.baseExp/2);total.base+=q.reward.baseExp;total.job+=q.reward.jobExp;total.coins+=q.reward.coins;
 for(const it of q.reward.items){assert.ok(["potion.hp-s","potion.mp-s"].includes(it.itemTypeId));assert.equal(it.qty,1);total[it.itemTypeId==="potion.hp-s"?"hp":"mp"]+=it.qty;}
 assert.equal(q.dialogue.length,9);for(const c of q.dialogue){assert.ok(!ids.has(c.id));ids.add(c.id);assert.ok(actors.has(c.speaker));assert.ok(c.text);cues++;}
 const inspect=q.dialogue.find(c=>c.id==="E"+n+"-05");assert.equal(inspect.stage,"inspect");assert.equal(inspect.speaker,"system");
 kills+=t.quantity;
}
assert.equal(kills,75);assert.equal(cues,54);for(const s of source.optionalScenes){assert.equal(s.required,false);assert.equal(s.completionGate,false);for(const c of s.cues){assert.ok(!ids.has(c.id));ids.add(c.id);assert.ok(actors.has(c.speaker));}}
assert.equal(ids.size,56);assert.deepEqual(total,{base:1340,job:670,coins:104,hp:4,mp:3});
console.log("ผ่านบทป่า6ตอน/75ตัว 54คิวผูกruntime+2คิวเสริมที่ไม่บังคับ จุด/มอน/รางวัลตรงcanonical ตรวจrouteจริงในserver/browserแยก");

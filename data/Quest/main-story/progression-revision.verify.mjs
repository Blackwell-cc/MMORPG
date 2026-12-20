// Checks the revision against source monster profiles and spawn sites. No game writes.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const file=p=>new URL(p,import.meta.url)
const read=p=>JSON.parse(readFileSync(file(p),'utf8'))
const draft=read('progression-revision.json'),base=read('quests.json')
const sites=read('../../Monster/meadow-levels/sites.json').sites
const dialogue=new Map(read('dialogue.json').cues.map(c=>[c.id,c]))
assert.equal(draft.runtimeEnabled,false)
assert.equal(draft.status,'owner-approved-applied-to-canonical')
assert.equal(draft.baseFormatVersion,base.formatVersion)
assert.equal(draft.quests.length,6)
let previous=0,minXp=0,maxXp=0,kills=0
for(const [i,q] of draft.quests.entries()){
 assert.equal(q.id,'main-return-0'+(i+1))
 const d=read('../../Monster/'+q.key+'.json').design
 assert.ok(q.target.minLevel>previous)
 assert.ok(q.target.maxLevel>=q.target.minLevel)
 previous=q.target.maxLevel
 const profiles=d.levelProfiles.filter(p=>p.level>=q.target.minLevel&&p.level<=q.target.maxLevel)
 assert.equal(profiles.length,q.target.maxLevel-q.target.minLevel+1)
 const found=sites.filter(s=>s.key===q.key&&s.level>=q.target.minLevel&&s.level<=q.target.maxLevel).map(s=>s.id)
 assert.ok(found.length)
 assert.deepEqual(q.navigationSiteIds,found)
 assert.ok(Number.isSafeInteger(q.count)&&q.count>0)
 minXp+=q.count*Math.min(...profiles.map(p=>p.exp))
 maxXp+=q.count*Math.max(...profiles.map(p=>p.exp))
 kills+=q.count
 const seen=new Set()
 for(const o of q.objectives){
  assert.ok(!seen.has(o.key))
  for(const key of o.after)assert.ok(seen.has(key))
  seen.add(o.key)
 }
 if(i){assert.equal(q.objectives[0].key,'hunt');assert.deepEqual(q.objectives[0].target,q.target)}
 else {assert.equal(q.target.enforceLevelFilter,false);assert.equal(q.objectives.length,0);assert.equal(q.count,3)}
 assert.ok(!Object.hasOwn(q,'reward'))
}
assert.equal(kills,27)
assert.deepEqual([minXp,maxXp],[609,647])
assert.equal(new Set(draft.dialogueReplacements.map(p=>p.id)).size,draft.dialogueReplacements.length)
for(const p of draft.dialogueReplacements){assert.ok(dialogue.has(p.id));assert.equal(dialogue.get(p.id).text,p.text)}
for(const s of draft.sceneOverrides){
 assert.ok(base.quests.some(q=>q.id===s.questId))
 for(const c of s.cues||[])assert.ok(dialogue.has(c))
}
const warning=draft.dialogueReplacements.find(c=>c.id==='E4-15').text
assert.equal(draft.sceneOverrides.find(s=>s.sceneKey==='sign-warning').text,warning)
assert.ok(draft.dialogueReplacements.find(c=>c.id==='E5-05').text.includes(warning))
for(const t of draft.classQuestProposal.target){
 const source=draft.quests.find(q=>q.typeId===t.typeId)
 assert.ok(source)
 const d=read('../../Monster/'+source.key+'.json').design
 assert.ok(d.levelProfiles.some(p=>p.level===t.level))
 assert.ok(sites.some(s=>s.key===source.key&&s.level===t.level))
}
console.log('ผ่านเป้าหกตอนตามเลเวล/ชนิด/จุดเกิดจริงในผัง · 27 ตัว · EXP '+minXp+'–'+maxXp)
let lastForest=9
for(const q of draft.forestFollowUps.quests){
 const d=read('../../Monster/hollowwood-levels/'+q.key+'.json').design
 assert.ok(d.levelProfiles.some(p=>p.level===q.targetLevel))
 assert.ok(q.targetLevel>lastForest)
 assert.ok(Number.isSafeInteger(q.count)&&q.count>0)
 lastForest=q.targetLevel
}
assert.equal(draft.forestFollowUps.quests.length,6)
assert.equal(draft.forestFollowUps.rewardStatus,'designed-proposal-G10.54')
console.log('ผ่านแผนต่อป่า 6 ตอน ระดับเป้ามีในข้อมูลที่เลือกแล้ว บทและรางวัลข้อเสนออยู่G10.54 ยังไม่เปิดruntime')
for(const q of draft.quests.slice(1)){const applied=base.quests.find(b=>b.id===q.id);const hunt=applied.objectives.find(o=>o.kind==='kill');assert.deepEqual(hunt.target,q.target);assert.equal(base.parameters[hunt.goalParameter],q.count)}
console.log('คิวแก้ '+draft.dialogueReplacements.length+' คิวตรงต้นฉบับที่รับแล้ว เป้าถูกใช้ใน canonical แล้ว · รอผลเชื่อมเกม')

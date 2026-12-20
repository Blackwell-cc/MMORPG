// Data integrity only. Does not run quest transitions or contact the game.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const file=p=>new URL(p,import.meta.url)
const read=p=>JSON.parse(readFileSync(file(p),'utf8'))
const pack=read('quests.json'),dialogue=read('dialogue.json')
const source=readFileSync(file('../main-quest-dialogue.md'),'utf8').split(/\r?\n/)
assert.equal(pack.formatVersion,3)
assert.equal(pack.status.progression,"owner-approved")
assert.equal(pack.status.balance,"owner-approved")
assert.equal(pack.status.lootGuarantee,"owner-approved")
assert.equal(pack.status.runtimeEnabled,false)
assert.equal(pack.status.story,'owner-approved')
assert.equal(pack.status.dialogue,'owner-approved')
assert.equal(pack.quests.length,6)
const ids=new Set(pack.quests.map(q=>q.id)),cues=new Map(dialogue.cues.map(c=>[c.id,c]))
assert.equal(ids.size,6)
assert.equal(cues.size,189)
const actors=new Set(Object.values(pack.entities).map(a=>a.ref))
const used=new Set()
for(const c of cues.values()){
  assert.ok(actors.has(c.speaker),c.id)
  const row=source[c.source.line-1].split('|').slice(1,-1).map(s=>s.trim())
  const repeat=c.kind==='repeat'
  assert.equal(row[0],c.id)
  assert.equal(row[repeat?2:1],c.speakerName)
  assert.equal(row[repeat?3:2],c.text)
}
const knownFacts=new Set(pack.quests.flatMap(q=>q.scenes.flatMap(s=>s.factKey?[s.factKey]:[])))
for(const [i,q] of pack.quests.entries()){
  assert.equal(q.id,'main-return-0'+(i+1))
  assert.deepEqual(q.prerequisites,i?['main-return-0'+i]:[])
  assert.equal(q.recommendedLevelIsGate,false)
  const objectives=new Set(q.objectives.map(o=>o.key))
  assert.equal(objectives.size,q.objectives.length)
  assert.ok(actors.has(q.acceptor)&&actors.has(q.submitTo))
  const seenObjectives=new Set()
  for(const o of q.objectives){
    for(const before of o.after||[]) assert.ok(seenObjectives.has(before),q.id+' objective order '+before)
    seenObjectives.add(o.key)
    if(o.kind==='kill'){
      assert.ok(o.target.typeId && o.target.mapId==='meadow-01')
      assert.ok(Number.isSafeInteger(o.target.minLevel)&&o.target.maxLevel>=o.target.minLevel)
      assert.ok(Object.hasOwn(pack.parameters,o.goalParameter),q.id)
      assert.equal(o.goal,null)
      assert.ok(Number.isSafeInteger(pack.parameters[o.goalParameter]) && pack.parameters[o.goalParameter] > 0)
    }else if(q.episode>1) assert.ok(Object.hasOwn(pack.points,o.target),q.id+' '+o.target)
  }
  const scenes=new Set(q.scenes.map(s=>s.key))
  assert.equal(scenes.size,q.scenes.length)
  for(const s of q.scenes){
    if(s.objective)assert.ok(objectives.has(s.objective),q.id+' '+s.key)
    if(s.requiresFact)assert.ok(knownFacts.has(s.requiresFact),q.id+' '+s.requiresFact)
  }
  const references=[...q.acceptCues,...q.readyCues,...q.completedCues,...q.scenes.flatMap(s=>s.cues),
    ...q.scenes.flatMap(s=>s.alternativeWithoutKen||[]),...q.repeatRules.map(r=>r.cue),
    ...q.scenes.flatMap(s=>s.fallbackCue?[s.fallbackCue]:[])]
  for(const id of references){
    assert.ok(cues.has(id),q.id+' missing '+id)
    assert.equal(cues.get(id).episode,q.episode,id)
    used.add(id)
  }
  const accepted=i?read('reward-proposal.json').completionRewards[i]:read('starter-reward-revision.json').reward
  assert.equal(q.reward.kind,'configured')
  assert.equal(q.reward.approval.status,'owner-approved')
  assert.equal(q.reward.experience,accepted.baseExp)
  assert.equal(q.reward.jobExperience,accepted.jobExp)
  assert.equal(q.reward.coins,accepted.coins)
  assert.deepEqual(q.reward.items,accepted.items)
  assert.equal(q.reward.grantOnceOnSubmit,true)
}
assert.deepEqual([...cues.keys()].filter(id=>!used.has(id)),[])
const first=pack.quests[0],last=pack.quests[5]
assert.equal(first.mode,'external-tutorial-adapter')
assert.equal(first.external.questId,'guild-journey')
assert.equal(first.external.neverGrantStarterItems,true)
assert.equal(first.external.legacyDoneDoesNotCompleteEpisode,true)
assert.equal(first.reward.additionalGrant,false)
assert.equal(last.completionEffect.changeClass,false)
assert.equal(last.completionEffect.showTutorialFlag,false)
assert.equal(pack.entities['เคน'].interactive,false)
console.log('ผ่านข้อมูล 6 ตอน คิวตรงต้นฉบับ 189 คิว ไม่มีคีย์ขาดหรือลำดับอ้างอิงข้ามตอน')
assert.deepEqual(pack.parameters,{'episode02.monsterGoal':5,'episode03.monsterGoal':5,'episode04.monsterGoal':6,'episode05.monsterGoal':5,'episode06.monsterGoal':3})
assert.deepEqual(first.external.approvedGoals,{defeatSlime:3,collectJelly:1,sellJelly:1})
assert.equal(first.external.starterGrant.enabled,false)
assert.equal(first.external.starterGrant.coins,0)
assert.deepEqual(first.external.starterGrant.items,[])
assert.equal(first.external.starterGrant.onceOnJoin,false)
assert.equal(first.external.starterGrant.preserveExistingEquipment,true)
assert.deepEqual(first.objectives.map(o=>o.key),['join-guild','go-field','hunt-slime','collect-loot','return-town','sell-loot','report-guild'])
const revision=read('starter-reward-revision.json')
assert.equal(first.reward.approval.task,'G10.53')
assert.equal(revision.completedSavePolicy,'preserve-complete-no-retroactive-grant')
assert.equal(first.reward.authority,'G10.2/tutorial-completion')
assert.equal(first.external.completionRewardRef,'main-return-01.reward')
const totals=pack.quests.reduce((a,q)=>({
base:a.base+q.reward.experience,job:a.job+q.reward.jobExperience,coins:a.coins+q.reward.coins,
potions:a.potions+q.reward.items.filter(i=>i.itemTypeId==='potion.hp-s').reduce((n,i)=>n+i.qty,0),
mana:a.mana+q.reward.items.filter(i=>i.itemTypeId==='potion.mp-s').reduce((n,i)=>n+i.qty,0)
}),{base:0,job:0,coins:0,potions:0,mana:0})
assert.deepEqual(totals,{base:800,job:400,coins:180,potions:20,mana:10})
const g=pack.tutorialJellyGuarantee
assert.equal(g.approval.status,'owner-approved')
assert.equal(g.withinFirstCreditedKills,3)
assert.equal(g.minimumEligibleQty,1)
assert.equal(g.topUpAtKill,3)
assert.equal(g.countOnlyUniqueCreditedKills,true)
assert.equal(g.checkCurrentNaturalRollBeforeTopUp,true)
assert.equal(g.persistentEntitlement,true)
assert.equal(g.normalLootTableUnchanged,true)
assert.equal(first.external.lootGuaranteeRef,'tutorialJellyGuarantee')
for(const q of pack.quests)assert.ok(!q.blockers.includes('episode02.slimeGoal')&&!q.blockers.includes('episode04.slimeGoal'))
console.log('ผ่านตัวเลขที่อนุมัติ 3/5/5/6/5/3 และรางวัลรวม',totals)
console.log('ข้อมูลรับประกันเยลลี่ 1 ชิ้นใน 3 ตัวแรกครบ ยังต้องทดสอบ G10.2/G10.22 ในเกมจริง')

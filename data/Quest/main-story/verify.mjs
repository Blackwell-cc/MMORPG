// Data integrity only. Does not run quest transitions or contact the game.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const file=p=>new URL(p,import.meta.url)
const read=p=>JSON.parse(readFileSync(file(p),'utf8'))
const pack=read('quests.json'),dialogue=read('dialogue.json')
const source=readFileSync(file('../main-quest-dialogue.md'),'utf8').split(/\r?\n/)
assert.equal(pack.formatVersion,1)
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
      assert.equal(o.target,'slime.leaf')
      assert.ok(Object.hasOwn(pack.parameters,o.goalParameter),q.id)
      assert.equal(o.goal,null)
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
  if(i){
    assert.equal(q.reward.kind,'unconfigured')
    assert.equal(q.reward.coins,null)
    assert.equal(q.reward.experience,null)
    assert.equal(q.reward.items,null)
  }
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
console.log('เป็นชุดส่งต่อ ยังต้องกำหนดจำนวนล่า 2 ค่า รางวัล 5 ตอน รหัสคนและจุดโต้ตอบตาม README ก่อนเปิดเกม')

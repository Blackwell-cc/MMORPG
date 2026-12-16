// Offline editorial checks. The client's confirmed step is the only input to the copy table.
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { currentObjective } from '../../coord/quest-flow-v110/objective.mjs'

function rows(file) {
  const source = readFileSync(new URL('../../data/Town/' + file, import.meta.url), 'utf8')
  return source.split(/\r?\n/).filter(line => line.startsWith('| '))
    .map(line => line.slice(1,-1).split('|').map(s => s.trim()))
}
const quest = rows('first-quest.md')
const trainer = rows('trainer.md')
const cues = new Map()
for (const [id, when, who, text] of [...quest, ...trainer]) {
  if (!/^[ABC]\d\d$/.test(id)) continue
  assert.ok(when && who && text && !cues.has(id), id)
  cues.set(id, text)
}
for (const [group, count] of [['A',9],['B',8],['C',20]]) {
  for (let i=1; i<=count; ++i) assert.ok(cues.has(group + String(i).padStart(2,'0')))
}
assert.equal(cues.size, 37)
const route = new Map(quest.filter(([key]) => /^[a-z-]+$/.test(key))
  .map(([step, title, hint, ids]) => [step, {title, hint, ids: ids === '—' ? [] : ids.split(', ')}]))
const steps = {
  accept:'join-guild', equip:'equip-sword', buy:'buy-potion', depart:'go-field',
  hunt:'hunt-slime', collect:'collect-loot', return:'return-town', sell:'sell-loot', report:'report-guild'
}
assert.deepEqual([...route.keys()], [...Object.values(steps), 'done'])
for (const [step, {title,hint,ids}] of route) {
  assert.ok(title && hint, step)
  for (const id of ids) assert.ok(cues.has(id), id)
}
assert.doesNotMatch(route.get('buy-potion').title + route.get('buy-potion').hint, /ขวดเล็ก|ฟื้นพลัง|\d/)
assert.doesNotMatch(route.get('return-town').hint, /ครบ|ขาย|ส่งเควส/)
assert.doesNotMatch(route.get('go-field').hint, /ขาด|ครบ|พร้อม/)
assert.deepEqual(route.get('done'), { title:'—', hint:'—', ids:['A09'] })
assert.match(cues.get('A01'), /สมัคร/)
assert.doesNotMatch(cues.get('A07'), /รูป|วาด|ผักกาด/)
assert.match(cues.get('A08'), /วาด/)
assert.match(cues.get('A02'), /วาด/)
for (const [id, text] of cues) {
  if (/^C/.test(id) && /เมจ/.test(text)) assert.ok(['C08','C09','C12','C14'].includes(id))
  if (/^C/.test(id)) assert.doesNotMatch(text, /นาเดีย|ธาม|อาเรน|\d/)
}

// Synthetic goals exercise partial transactions. These are not proposed balance values.
const goals = {buy:2, defeat:3, sell:2}
const start = {accepted:false, equippedOnce:false, bought:0, defeats:0, available:0, sold:0, reported:false, where:'town'}
const joined = {...start, accepted:true}
const equipped = {...joined, equippedOnce:true}
const ready = {...equipped, bought:goals.buy}
const field = {...ready, where:'field'}
const hunted = {...field, defeats:goals.defeat}
const loot = {...hunted, available:goals.sell}
const town = {...loot, where:'town'}
const report = {...town, sold:goals.sell, available:0}
const done = {...report, reported:true}
const cases = [
  [start,'join-guild','A01'], [joined,'equip-sword','B03'],
  [equipped,'buy-potion','A03'], [{...equipped,bought:1},'buy-potion','B04'],
  [ready,'go-field','A04'], [field,'hunt-slime'], [hunted,'collect-loot'],
  [loot,'return-town'], [town,'sell-loot','A05'], [report,'report-guild','A07'],
  [done,'done','A09'], [null,null], [{...start, where:'field'},'return-town'],
  [{...joined, where:'field'},'return-town'], [{...equipped, where:'field'},'return-town'],
  [{...field, defeats:2, available:2},'hunt-slime'],
  [{...town, defeats:2},'go-field','B05'], [{...town,available:0},'go-field','B05'],
  [{...town,sold:1,available:1},'sell-loot','B06'],
  [{...town,sold:1,available:0},'go-field','B05'],
  [{...report,where:'field'},'return-town'], [report,'report-guild','B08'],
  [{...report,defeats:2},'go-field','B05'], [{...report,defeats:2,where:'field'},'hunt-slime']
]
for (const [snapshot, expected, cue] of cases) {
  for (const state of [snapshot, structuredClone(snapshot)]) {
    const objective = currentObjective(state, goals)
    const step = objective ? steps[objective.kind] : state?.reported ? 'done' : null
    assert.equal(step, expected, JSON.stringify(state))
    if (cue) assert.ok(route.get(step).ids.includes(cue), [step,cue].join(' '))
    if (step === 'sell-loot') assert.equal(objective.progress, state.sold)
    if (step === 'collect-loot') assert.equal(objective.goal, goals.sell-state.sold)
  }
}
console.log('ผ่าน ' + cases.length + ' กรณี ตรวจซ้ำจากสำเนาสถานะ · ' + route.size + ' สถานะรวมจบ · ' + cues.size + ' คิว')

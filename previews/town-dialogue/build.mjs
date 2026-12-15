// Turn the editable Markdown tables into a file://-friendly reader. Only book.js is generated.
import { readFileSync, writeFileSync, accessSync } from 'node:fs'
import assert from 'node:assert/strict'
const local = path => new URL(path, import.meta.url)
const read = path => readFileSync(local(path), 'utf8')
const md = read('../../data/Town/dialogue.md')
const markers = JSON.parse(read('../speakers-v72/routes.json'))
const village = JSON.parse(read('../../art/final/village-v69/manifest.json'))
const rows = md.split(/\r?\n/).filter(l => l.startsWith('| ')).map(l => l.split('|').slice(1,-1).map(t => t.trim()))
const people = rows.filter(r => /^\d+$/.test(r[0])).map(([order, name, role, place, voice, ref]) => {
  const index = Number(order)
  let actor
  if (ref.includes('guard-')) {
    const guild = ref.startsWith('gate-guard')
    const x = (guild ? [3610, 4070] : [5915, 6205])[ref.endsWith('west') ? 0 : 1]
    actor = village.actors.find(a => a.sprite === 'gate-guard' && a.x === x)
  } else {
    const label = ref === 'town-buyer' ? 'พ่อค้าตลาด' : role
    const point = markers.find(m => m.label === label)
    actor = village.actors.find(a => a.x === point.x && a.y === point.y && a.sprite === point.id)
  }
  assert.ok(actor, 'Check portrait for ' + name)
  accessSync(local('../../art/final/npc-lite-v81/portraits/' + actor.sprite + '.webp'))
  const status = index <= 5 ? 'มีจุดคุยในเกม' : index <= 9 ? 'จุดคุยในเดโม' : 'ยามประกอบฉาก'
  return {name, role, place, voice, ref, status, sprite: actor.sprite, flip: actor.flip}
})
const lines = rows.filter(r => /^[A-Z]\d{2}$/.test(r[0])).map(([id, when, name, channel, text]) =>
  ({id, when, name, channel, pages: text.split('<br>')}))
assert.equal(people.length, 13)
assert.equal(new Set(people.map(p => p.name)).size, people.length)
assert.equal(new Set(lines.map(l => l.id)).size, lines.length)
assert.equal(lines.filter(l => l.id.startsWith('Q')).length, 18)
const speakers = new Set([...people.map(p => p.name), 'ระบบ', 'กระดาน', 'ผู้เล่น'])
for (const {id, when, name, channel, pages} of lines) {
  assert(speakers.has(name) && when && channel && pages.length <= 2 && pages.every(Boolean), id)
}
for (const person of people) assert(lines.some(l => l.name === person.name), person.name)
const output = '// Generated from data/Town/dialogue.md by build.mjs\nconst book = ' +
  JSON.stringify({people, lines}, null, 2) + '\n'
if (process.argv.includes('--check')) assert.equal(read('book.js').replaceAll('\r\n','\n'), output)
else writeFileSync(local('book.js'), output)
console.log(people.length, 'people,', lines.length, 'cues,', lines.reduce((n,l) => n + l.pages.length, 0), 'lines or dialogue pages')

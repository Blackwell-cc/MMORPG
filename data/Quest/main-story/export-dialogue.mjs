// Export the owner's accepted Markdown without rewriting any spoken text.
// node data/Quest/main-story/export-dialogue.mjs [--check]
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const file=p=>new URL(p,import.meta.url)
const metadata=JSON.parse(readFileSync(file('quests.json'),'utf8'))
const source=readFileSync(file('../main-quest-dialogue.md'),'utf8')
const cues=[]
for(const [index,line] of source.split(/\r?\n/).entries()){
  const row=line.split('|').slice(1,-1).map(s=>s.trim())
  if(!/^[ER](?:[1-9]|1[0-2])-\d{2}$/.test(row[0]))continue
  const repeat=row[0].startsWith('R'),name=row[repeat?2:1],text=row[repeat?3:2]
  const actor=metadata.entities[name]
  assert.ok(actor&&text, row[0])
  cues.push({id:row[0],episode:Number(row[0].match(/^[ER](\d+)-/)[1]),kind:repeat?'repeat':'main',speaker:actor.ref,speakerName:name,text,
    ...(repeat?{sourceCondition:row[1]}:{}),source:{file:'../main-quest-dialogue.md',line:index+1}})
}
assert.equal(cues.length,243)
assert.equal(new Set(cues.map(c=>c.id)).size,cues.length)
const result=JSON.stringify({formatVersion:1,status:'owner-approved-dialogue',cues},null,2)+'\n'
if(process.argv.includes('--check')) assert.equal(readFileSync(file('dialogue.json'),'utf8').replaceAll('\r\n','\n'),result)
else writeFileSync(file('dialogue.json'),result)
console.log('บทตรงต้นฉบับ '+cues.filter(c=>c.kind==='main').length+' คิวหลัก และ '+cues.filter(c=>c.kind==='repeat').length+' คุยซ้ำ')

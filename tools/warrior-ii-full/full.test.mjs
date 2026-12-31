import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {transformSync} from 'esbuild'
import {profile,paths,address} from './profiles.mjs'
const read=p=>readFileSync(new URL('../../packages/'+p,import.meta.url),'utf8').replaceAll('\r','')
const wolf=['เขี้ยวขย้ำ','หมาป่าทะยาน','กงจักรคลั่ง','หอนปลุกคลั่ง','คมอัสนี','กลิ่นคาวเลือด','สัญชาตญาณอสูร','พิโรธหมาป่า']
const lion=['ดาบเขี้ยวสิงห์','โล่ทลายแนว','ราชสีห์กัมปนาท','ปราการราชสีห์','คมดาบพิพากษา','โล่สะท้อนศึก','หัวใจราชสีห์','ราชันผ่าปฐพี']
for(const [key,def] of Object.entries(paths)){
 const api=await profile(key)
 test(key+' uses the exact same eight skills, starting ranks and move definitions on both sides',()=>{
  for(const [name,build] of [['warrior',api.skills],['growth',api.growth]]){
   const path='shared/src/data/'+name+'.ts'
   const out=build(read(path))
   assert.equal(out,api.client.transform(read(path),'/'+path))
   transformSync(out,{loader:'ts'})
   if(name==='growth'){
    const table=out.match(/export const SKILLS:[\s\S]*?\];/)[0]
    const names=key==='berserker'?wolf:lion
    for(const skill of names)assert.ok(table.includes(skill),skill)
    for(const skill of key==='berserker'?lion:wolf)assert.ok(!table.includes(skill))
    assert.equal((table.match(/"?startRank"?:\s*[1-9]/g)??[]).length,8)
    assert.equal((table.match(/"?kind"?:\s*"passive"/g)??[]).length,3)
   }
  }
 })
 test(key+' preserves live world encounters, regeneration, MP and damage',()=>{
  const room=api.room(read('server/src/rooms/FieldRoom.ts'))
  transformSync(room,{loader:'ts'})
  assert.match(room,/SLIME_LEAF, home, this, giveUp, stream/)
  assert.doesNotMatch(room,/Fang\.primeFury|idleMinMs:3600000|bloodWaiting|rt\.growth\.maxMp=240|\.def\.maxHp===1830|m\.spawnSeq\+\+;m\.reset\(this\)/)
  if(key==='berserker'){
   assert.match(api.client.load('\0virtual:fang'),/receipt=\{n:0,at:performance.now\(\)\}/)
   assert.match(room,/powerAtStart\.n<50/)
  }else assert.match(room,/rt\.state\.rallyShield=Math\.ceil/)
 })
 test(key+' full UI binds the current career and links only to the other local save',()=>{
  for(const f of ['art/hud/art-hud.ts','scenes/FieldScene.ts','art/world/world.ts','ui/warrior-career.ts','ui/skill-window.ts','logic/skill-tree.ts']){
   const path='client/src/'+f
   const out=api.client.transform(read(path),'/'+path)
   transformSync(out,{loader:'ts'})
   if(f==='ui/warrior-career.ts'){
    assert.ok(out.includes('map(focus: ClassId = "'+key+'")'))
    assert.ok(out.includes(address(def.other)))
   }
  }
  assert.notEqual(def.slot,paths[def.other].slot)
  assert.notEqual(def.port,paths[def.other].port)
 })
}

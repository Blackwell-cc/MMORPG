import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {stripTypeScriptTypes} from 'node:module'
import {wheelId,wheelMove,wheelPct,wheelPack} from './wheel.mjs'
import {credit,fury} from './rules.mjs'
import {skillArea} from '../../packages/shared/src/rules/skill-area.ts'
import {isInArea} from '../../packages/shared/src/rules/geometry.ts'

process.env.UPCLASS_WOLF_LEAP='1'
process.env.UPCLASS_BERSERKER_WHEEL='1'
const {room,skills,growth}=await import('./patch.mjs?wheel')
const url=f=>new URL('../../packages/'+f,import.meta.url)
const source=f=>readFileSync(url(f),'utf8').replaceAll('\r\n','\n')
const code=skills(source('shared/src/data/warrior.ts')).replace('"./warrior-ii.ts"',JSON.stringify(url('shared/src/data/warrior-ii.ts').href))
const compiled=stripTypeScriptTypes(code,{mode:'transform'})
const data=await import('data:text/javascript;base64,'+Buffer.from(compiled).toString('base64'))

test('both hosts use the same four hits, cost, ranks and cooldown',()=>{
 const def=growth(source('shared/src/data/growth.ts'))
 assert.match(def,/กงจักรคลั่ง.*startRank: 1, maxRank: 10.*warrior.skill1.*rank: 3.*mpCost: 28/)
 assert.match(def,/เขี้ยวขย้ำ.*startRank: 3/)
 assert.deepEqual(data.WARRIOR_STORM,wheelMove)
 assert.equal(wheelMove.cooldownMs,3500)
 assert.deepEqual(wheelMove.beats.map(b=>b.atMs),[345,730,1115,1500])
 for(let rank=1;rank<=10;rank++){
  const base=data.WARRIOR_SKILL_DAMAGE_BASE
  assert.equal(data.warriorSkillDamage(wheelId,rank),Math.round(base.damage*wheelPct(rank)/base.pct))
 }
 assert.deepEqual([1,5,10].map(wheelPct),[60,80,105])
})
test('move at 70%, test all directions and re-select targets from the real moving ellipse',()=>{
 assert.equal(data.warriorMoveFactor(wheelId,.3,0),.70)
 assert.equal(data.warriorMoveFactor(wheelId,.3,10),.70)
 assert.equal(data.warriorMoveFactor('warrior.skill1',.3,0),.3)
 assert.equal(data.WARRIOR_COMBAT.maxTargetsPerBeat,8)
 const areaAt=x=>skillArea(wheelMove,{x,y:2160},0)
 const area=areaAt(3840)
 for(const [dx,dy] of [[155,0],[-155,0],[0,129],[0,-129]])assert.ok(isInArea(area,3840+dx,2160+dy))
 assert.equal(isInArea(area,4138,2160),false)
 assert.equal(isInArea(areaAt(4060),4138,2160),true)
 assert.equal(isInArea(areaAt(4060),3684,2160),false)
 assert.ok(wheelPack.filter(m=>isInArea(area,m.x,m.y)).length>=8)
 const field=room(source('server/src/rooms/FieldRoom.ts'))
 assert.match(field,/private resolveAreaHit[\s\S]*?skillArea\(h.move, p, h.angle\)[\s\S]*?lineOfSight[\s\S]*?maxTargetsPerBeat/)
 assert.ok(field.includes('h.move.moveId==="warrior.storm")?"wind"'))
})
test('32 hits count as one rage gain, including kill bonuses separately',()=>{
 const rt={sessionId:'wolf'},cast={}
 for(let i=0;i<32;i++)credit(rt,{cast,move:wheelMove},{damage:30,killed:i===7},1000+i,true)
 assert.equal(fury(rt,1050).n,18)
})

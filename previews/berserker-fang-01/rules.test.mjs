import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {move,percent,prepare,targets,credit,fury,valueAt} from './rules.mjs'
import {skills,room,growth} from './patch.mjs'

test('authored twin hit and resource cost follow the approved tree',()=>{
 const src=name=>readFileSync(new URL('../../packages/'+name,import.meta.url),'utf8').replaceAll('\r\n','\n')
 assert.match(room(src('server/src/rooms/FieldRoom.ts')), /Fang.targets/)
 const data=skills(src('shared/src/data/warrior.ts'))
 const ranks=growth(src('shared/src/data/growth.ts'))
 assert.match(ranks,/name: "เขี้ยวขย้ำ".*startRank: 1.*maxRank: 10.*mpCost: 16/)
 assert.ok(data.includes(JSON.stringify(move)))
 assert.match(data,/"warrior.skill1": \{ basePct: 91, stepPct: 6 \}/)
 assert.deepEqual([1,5,10].map(percent),[91,115,145])
 assert.equal(move.cooldownMs,1200)
 assert.deepEqual(move.beats.map(b=>b.atMs),[220,395])
})

test('both beats share a six-target limit and cannot hit a respawn as the same life',()=>{
 const cast={},m=Array.from({length:8},(_,id)=>({id,spawnSeq:1}))
 prepare({},cast,0)
 assert.deepEqual(targets(cast,m),m.slice(0,6))
 assert.deepEqual(targets(cast,[...m.slice(1),{id:0,spawnSeq:2}]),m.slice(1,6))
 const split={}
 prepare({},split,0)
 assert.equal(targets(split,m.slice(0,3)).length,3)
 assert.deepEqual(targets(split,m.slice(2)),m.slice(2,6))
})

test('rage is per cast, ignores dodges, awards kills, snapshots reach and decays',()=>{
 const player={sessionId:'wolf'},hit={damage:10}
 function use(){
  const cast={},a={move,cast},snapshot=prepare(player,cast,0)
  for(let i=0;i<12;i++)credit(player,a,hit,0)
  return snapshot
 }
 credit(player,{move,cast:{}},{damage:0,dodged:true},0)
 assert.equal(fury(player,0).n,0)
 for(let i=0;i<5;i++)assert.equal(use().beats[1].reach,210)
 assert.deepEqual(fury(player,0),{n:50,speed:1.05,atk:1.06,reach:273})
 assert.deepEqual(use().beats.map(b=>b.reach),[273,273])
 const basic={move:{moveId:'warrior.basic'},cast:{}}
 credit(player,basic,{damage:1,killed:true},0)
 assert.equal(fury(player,0).n,73)
 for(let i=0;i<4;i++)use()
 assert.deepEqual(fury(player,5000),{n:100,speed:1.12,atk:1.12,reach:273})
 assert.equal(fury(player,5100).n,99)
 assert.equal(fury({},0).n,0)
 assert.equal(valueAt(100,15200),0)
})

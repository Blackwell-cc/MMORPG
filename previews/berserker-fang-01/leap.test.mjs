import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {planLeap,firstCross,rewardLeap,leapMove,leapId,leapPct} from './leap.mjs'
import {credit,fury} from './rules.mjs'

function mob(id,x,y){return {alive:true,spawnSeq:1,id,state:{x,y}}}
const start={x:0,y:0},near=mob('near',100,5),end=mob('end',473,-110)
const free=()=>true
const actor=()=>({skillReadyAt:new Map([[leapId,3000]])})
test('nearest monster in the directed corridor takes priority, independently of iteration order',()=>{
 const cast={},behind=mob('rear',-17,0),side=mob('side',80,85),blocked=mob('wall',13,0)
 assert.equal(planLeap(cast,start,0,420,[behind,end,side,blocked,near],m=>m!==blocked),'near')
 assert.equal(planLeap({},start,Math.PI,420,[behind,end,near],free),'rear')
 assert.equal(planLeap({},start,0,420,[end],free),'end')
 assert.equal(planLeap({},start,0,48,[end],free),undefined)
})
test('each target hit once including the overlap and only a kill of the original primary refunds time',()=>{
 const player=actor(),cast={},hit={killed:true}
 planLeap(cast,start,0,420,[near,end],free)
 assert.equal(firstCross(cast,near),true)
 assert.equal(firstCross(cast,near),false)
 assert.equal(firstCross(cast,end),true)
 rewardLeap(player,cast,end,hit,350)
 rewardLeap(player,cast,{...near,spawnSeq:2},hit,360)
 rewardLeap(player,cast,near,{killed:false},370)
 assert.equal(player.skillReadyAt.get(leapId),3000)
 rewardLeap(player,cast,near,hit,400)
 assert.equal(hit.wolfReadyAt,1700)
 rewardLeap(player,cast,near,hit,440)
 assert.equal(player.skillReadyAt.get(leapId),1700)
})
test('both parts grant skill rage once, plus one kill bonus per monster',()=>{
 const player=actor(),cast={}
 for(const killed of [true,false,false,true])credit(player,{wolfLeap:true,cast,move:leapMove},{damage:90,killed},0)
 assert.equal(fury(player,0).n,26)
})
test('trial adapters preserve the previous launcher and use the approved rank table',async()=>{
 process.env.UPCLASS_WOLF_LEAP='1'
 const {skills,growth,room}=await import('./patch.mjs?leap')
 const src=file=>readFileSync(new URL('../../packages/'+file,import.meta.url),'utf8').replaceAll('\r\n','\n')
 assert.deepEqual([1,2,3,4,5].map(leapPct),[180,205,230,255,280])
 assert.equal(leapMove.cooldownMs,3000)
 assert.ok(skills(src('shared/src/data/warrior.ts')).includes(JSON.stringify(leapMove)))
 assert.match(growth(src('shared/src/data/growth.ts')), /หมาป่าทะยาน.*startRank: 1, maxRank: 5.*mpCost: 22/)
 assert.match(room(src('server/src/rooms/FieldRoom.ts')), /Wolf.rewardLeap/)
 delete process.env.UPCLASS_WOLF_LEAP
 const prev=await import('./patch.mjs?fang')
 assert.match(prev.skills(src('shared/src/data/warrior.ts')), /แทงเปิดทาง/)
 assert.doesNotMatch(prev.room(src('server/src/rooms/FieldRoom.ts')), /Wolf.rewardLeap/)
})

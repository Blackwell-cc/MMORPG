import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {startHowl,howlPower,howlWalk,howlDamage,howlMove} from './howl.mjs'
import {wheelMove} from './wheel.mjs'
process.env.UPCLASS_BERSERKER_HOWL=process.env.UPCLASS_BERSERKER_WHEEL=process.env.UPCLASS_WOLF_LEAP='1'
const {room,growth,skills}=await import('./patch.mjs')
const src=f=>readFileSync(new URL('../../packages/'+f,import.meta.url),'utf8').replaceAll('\r\n','\n')
test('howl lasts 12 s with a 13 s gap and has no attack of its own',()=>{
 assert.equal(howlMove.cooldownMs,25000)
 assert.equal(howlMove.beats[0].damage,0)
 assert.equal(wheelMove.cooldownMs-wheelMove.durationMs,5120)
 for(const rank of [1,2,3,4,5]){
  const h=startHowl(rank,3000)
  for(const t of [2999,3000,14999,15000]){
   const active=t>=3000&&t<15000
   assert.equal(howlPower(h,t),active?1+(5+rank*2)/100:1)
   assert.equal(howlWalk(h,t),active?1.1:1)
   assert.equal(howlDamage(h,t,100),active?108:100)
  }
 }
 assert.equal(startHowl(0,1),undefined)
 assert.equal(startHowl(6,1),undefined)
})
test('trial costs, unlocks and server hooks replace the party banner and clear on death',()=>{
 const data=growth(src('shared/src/data/growth.ts'))
 assert.match(data,/หมาป่าทะยาน.*startRank: 3/)
 assert.match(data,/หอนปลุกคลั่ง.*startRank: 1, maxRank: 5.*warrior.thrust.*rank: 3.*mpCost: 32/)
 assert.ok(skills(src('shared/src/data/warrior.ts')).includes(JSON.stringify(howlMove)))
 const server=room(src('server/src/rooms/FieldRoom.ts'))
 assert.equal(server.match(/Howl\.howlPower/g).length,2)
 assert.match(server,/rt.howl=undefined/)
 assert.doesNotMatch(server,/other.banners.set/)
})

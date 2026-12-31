import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { bloodKill, bloodStats, bloodWalk } from './blood.mjs'

const hero = (hp = 150) => ({ sessionId: 'wolf', state: { hp, maxHp: 228 } })
const kill = { killed: true, targetKind: 'monster', damage: 12 }
const origin = {x: 18, y: 65}

test('blood ranks follow the class board and only credit a living killer', () => {
 assert.deepEqual([1,2,3,4,5].map(rank => bloodStats(rank).healPct), [1,1.3,1.5,1.8,2])
 assert.deepEqual([1,2,3,4,5].map(rank => bloodStats(rank).speedPct), [7,9,11,13,15])
 const player = hero()
 for (const invalid of [{killed:false},{dodged:true},{targetKind:'player'},{damage:0}]) {
  assert.equal(bloodKill(player, 1, {...kill,...invalid}, 20, origin), undefined)
 }
 for (const rank of [0,6]) assert.equal(bloodKill(player, rank, kill, 20, origin), undefined)
 assert.equal(bloodKill(hero(0), 5, kill, 20, origin), undefined)
 assert.equal(player.state.hp,150)
 assert.equal(player.blood,undefined)
})

test('a multi-kill shares the healing interval while refreshing the speed duration', () => {
 const player = hero()
 const events = [500,500,501,1499,1500].map(t => bloodKill(player,1,kill,t,origin))
 assert.deepEqual(events.map(e=>e.healed), [3,0,0,0,3])
 assert.equal(events[0].until,3500)
 assert.equal(player.state.hp,156)
 assert.equal(bloodWalk(player.blood,4499),1.07)
 assert.equal(bloodWalk(player.blood,4500),1)
 assert.equal(bloodKill(hero(),5,kill,500,origin).healed,5)
})

test('recovery is capped at the exact missing HP and full HP still gets speed', () => {
 const player = hero(228)
 assert.equal(bloodKill(player,5,kill,500,origin).healed,0)
 assert.equal(bloodWalk(player.blood,501),1.15)
 player.state.hp -= 1
 assert.equal(bloodKill(player,5,kill,550,origin).healed,1)
 assert.equal(player.state.hp,228)
})

test('room replaces hunt MP, links level 3 spin, and clears speed on death',async()=>{
 for (const flag of ['BLOOD','BOLT','HOWL','WHEEL']) process.env['UPCLASS_BERSERKER_'+flag]='1'
 process.env.UPCLASS_WOLF_LEAP='1'
 const {room,growth}=await import('./patch.mjs?blood')
 const source=f=>readFileSync(new URL('../../packages/'+f,import.meta.url),'utf8').replaceAll('\r\n','\n')
 const data=growth(source('shared/src/data/growth.ts'))
 assert.match(data,/กลิ่นคาวเลือด.*startRank: 1, maxRank: 5.*warrior.storm.*rank: 3.*mpCost: 0/)
 assert.match(data,/กงจักรคลั่ง.*startRank: 3/)
 assert.match(data,/huntRefund: \{ enabled: false/)
 const server=room(source('server/src/rooms/FieldRoom.ts'))
 assert.match(server,/rt.blood=undefined/)
 assert.match(server,/Howl.howlWalk\(rt.howl,this.now\) \* Blood.bloodWalk/)
})

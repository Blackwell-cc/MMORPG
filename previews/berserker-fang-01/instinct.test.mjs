import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {instinctStats,awaken,instinctChance,instinctGuard} from './instinct.mjs'

const actor=(hp=69)=>({sessionId:'wolf',state:{hp,maxHp:200}})
const hit={targetKind:'player',targetId:'wolf',damage:6}

test('only a living, learned Berserker below 35% on an actual damaging hit',()=>{
 for(const hp of [0,70,71,200])assert.equal(awaken(actor(hp),1,hit,1000),undefined)
 for(const r of [0,1.5,6])assert.equal(awaken(actor(),r,hit,1000),undefined)
 for(const other of [{killed:true},{dodged:true},{damage:0},{targetId:'ally'},{targetKind:'monster'}]){
  assert.equal(awaken(actor(),1,{...hit,...other},1000),undefined)
 }
 const rt=actor(80)
 rt.state.maxHp=228
 assert.equal(awaken(rt,1,hit,1000),undefined)
 rt.state.hp=74
 assert.equal(awaken(rt,1,hit,1200).owner,'wolf')
})

test('all ranks grant percentage points, cap chance, and preserve zero and minimum damage',()=>{
 for(let i=0;i<5;i++){
  const b=awaken(actor(),i+1,hit,4000)
  assert.deepEqual(instinctStats(i+1),{crit:[4,6,8,10,12][i],reduction:[7,9,11,13,15][i]})
  assert.equal(instinctChance(b,4000,.99),1)
  assert.ok(Math.abs(instinctChance(b,4000,.1)-(.14+i*.02))<1e-9)
  assert.equal(instinctGuard(b,4000,100),93-i*2)
  assert.equal(instinctGuard(b,4000,1),1)
  assert.equal(instinctGuard(b,4000,0),0)
 }
})
test('six seconds active without refresh and thirty seconds between activations',()=>{
 const rt=actor()
 const b=awaken(rt,5,hit,1000)
 assert.equal(instinctGuard(b,999,100),100)
 assert.equal(instinctGuard(b,6999,100),85)
 assert.equal(instinctGuard(b,7000,100),100)
 assert.equal(instinctChance(b,7000,.08),.08)
 for(const t of [1000,5000,7000,30999])assert.equal(awaken(rt,5,hit,t),undefined)
 assert.equal(rt.instinct,b)
 assert.equal(awaken(rt,5,hit,31000).until,37000)
})

test('room uses existing damage roll, triggers after damage and drops active buff on death',async()=>{
 for(const flag of ['INSTINCT','BLOOD','BOLT','HOWL','WHEEL'])process.env['UPCLASS_BERSERKER_'+flag]='1'
 process.env.UPCLASS_WOLF_LEAP='1'
 const {room,growth}=await import('./patch.mjs?instinct')
 const source=f=>readFileSync(new URL('../../packages/'+f,import.meta.url),'utf8').replaceAll('\r\n','\n')
 const data=growth(source('shared/src/data/growth.ts'))
 assert.match(data,/สัญชาตญาณอสูร.*startRank: 1, maxRank: 5.*warrior.valor.*rank: 3.*mpCost: 0/)
 assert.match(data,/หอนปลุกคลั่ง.*startRank: 3/)
 const server=room(source('server/src/rooms/FieldRoom.ts'))
 assert.match(server,/criticalChance: Beast.instinctChance/)
 assert.match(server,/Beast.instinctGuard[\s\S]+p.hp -= dealt;[\s\S]+Beast.awaken[\s\S]+rt.instinct.until=this.now/)
 assert.match(server,/const breath = 0;/)
})

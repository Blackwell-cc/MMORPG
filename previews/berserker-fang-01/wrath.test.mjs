import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { transformSync } from 'esbuild'
import { primeFury, fury, spendFury, credit } from './rules.mjs'
import { wrathId, wrathMove, planWrath, wrathTargets } from './wrath.mjs'

test('both prerequisites and 50 fury required, full fury empowers only the eruption',()=>{
 for(const args of [[0,5,3,100],[1,4,3,100],[5,5,2,100],[1,5,3,49]])assert.equal(planWrath(...args),undefined)
 for(let i=0;i<5;i++){
  const base=planWrath(i+1,5,3,50)
  assert.deepEqual(base.percent,[300+i*50,210+i*35])
  assert.equal(base.cost,50)
  assert.deepEqual(planWrath(i+1,5,3,99),base)
  const full=planWrath(i+1,5,3,100)
  assert.equal(full.cost,100)
  assert.deepEqual(full.percent,[base.percent[0],base.percent[1]+150])
 }
 assert.deepEqual(wrathMove.beats.map(b=>b.atMs),[650,990])
 assert.equal(wrathMove.cooldownMs,30000)
})
test('initial grant survives load, costs once, credits 10 per hit cast plus 8 per kill',()=>{
 const rt={sessionId:'hero'}
 assert.equal(fury(rt,0).n,0)
 primeFury(rt)
 assert.equal(fury(rt,99999).n,100)
 assert.equal(spendFury(rt,99999,100).n,0)
 assert.throws(()=>spendFury(rt,99999,50))
 const h={cast:{},move:wrathMove}
 for(let i=0;i<20;i++)credit(rt,h,{damage:50,killed:i>=10},100000,true)
 assert.equal(fury(rt,100001).n,90)
 assert.equal(spendFury(rt,100002,50).n,40)
 assert.equal(fury(rt,106002).n,30)
})
test('a cast affects ten distinct spawns total, uses current survivors only',()=>{
 const pack=Array.from({length:13},(_,id)=>({id,spawnSeq:0}))
 const cast={}
 assert.equal(wrathTargets(cast,pack).length,10)
 assert.deepEqual(wrathTargets(cast,[{id:0,spawnSeq:1},...pack.slice(2)]),pack.slice(2,10))
 const another={}
 wrathTargets(another,pack.slice(0,3))
 assert.equal(wrathTargets(another,pack.slice(3)).length,7)
})
test('server bonuses and buff values cross the same breakpoints after five seconds',()=>{
 const rt={}
 primeFury(rt)
 credit(rt,{cast:{},move:{moveId:'warrior.basic'}},{damage:1},0)
 for(const [ms,n,atk,speed,reach] of [[5000,100,12,12,273],[7500,75,9,8,273],[10000,50,6,5,273],[10100,49,3,0,210],[15000,0,0,0,210]]){
  assert.deepEqual(fury(rt,ms),{n,atk:1+atk/100,speed:1+speed/100,reach})
 }
})
const source=f=>readFileSync(new URL('../../packages/'+f,import.meta.url),'utf8').replaceAll('\r\n','\n')
test('load all trial adapters on actual game files and verify room uses both impacts',async()=>{
 for(const key of ['WRATH','INSTINCT','BLOOD','BOLT','HOWL','WHEEL'])process.env['UPCLASS_BERSERKER_'+key]='1'
 process.env.UPCLASS_WOLF_LEAP='1'
 const {room,growth,skills}=await import('./patch.mjs')
 const server=room(source('server/src/rooms/FieldRoom.ts'))
 assert.match(server,/Wrath.planWrath[\s\S]+!this.spendMp[\s\S]+Fang.spendFury/)
 assert.match(server,/Wrath.wrathTargets/)
 assert.match(server,/wrath.percent\[hitIndex\]/)
 assert.match(growth(source('shared/src/data/growth.ts')),/พิโรธหมาป่า.*maxRank: 5.*warrior.storm.*rank: 5.*mpCost: 48/)
 assert.ok(skills(source('shared/src/data/warrior.ts')).includes(JSON.stringify(wrathMove)))
 const plugin=(await import('./client.mjs')).fangTrial()
 for(const f of ['art/hud/art-hud.ts','ui/skill-window.ts','logic/skill-details.ts','logic/skill-tree.ts','art/world/world.ts','art/world/warrior-ii/live.mjs','art/world/warrior-rig.ts','art/world/warrior-strikes.ts','scenes/FieldScene.ts','art/ui/v109-art.ts','art/world/warrior-ii/strike.mjs']){
  const path='client/src/'+f
  transformSync(plugin.transform(source(path),'/'+path),{loader:'ts'})
 }
 // Compare to the game's entire bar pass, including shield, stun and caster placement.
 const path='client/src/art/world/world.ts'
 const base=source(path)
 const world=plugin.transform(base,'/'+path)
 const bars=base.slice(base.indexOf('const lowered = new Set<SlimeView>();'),base.indexOf('this.drawDropForeground(ctx, now);'))
 assert.match(bars,/m\.drawBar\(ctx, now\)/)
 assert.ok(world.includes(bars),'all eight skills preserve the normal bar pass')
 for(const fx of ['drawBolts','bloodFlare','instinctFront','wrathFront']){
  const index=world.indexOf('Fang.'+fx+'(')
  assert.ok(index>=0 && index<world.indexOf(bars),fx+' should render under health bars')
 }
 assert.ok(world.indexOf('const inCut=')>world.indexOf(bars))
 transformSync(plugin.load('\0virtual:fang'),{loader:'js'})
 assert.equal(wrathId,wrathMove.moveId)
})

import { test } from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {boltPct,procs,chain,marker} from './bolt.mjs'
import {credit,fury} from './rules.mjs'
const mob=(id,x,y=0)=>({id,state:{x,y},alive:true})
const hit={damage:10,targetKind:'monster'}
const third={comboStep:2,hitIndex:0,move:{moveId:'warrior.basic'},cast:{}}
test('only the primary hit of the actual third chop can trigger, even across a combo reset',()=>{
 assert.deepEqual([0,1,2,3,4,5,6].map(boltPct),[0,30,40,50,60,70,0])
 assert.ok(procs(1,third,hit))
 assert.ok(!procs(0,third,hit))
 for(const diff of [{comboStep:0},{comboStep:1},{move:{moveId:'warrior.storm'}},{hitIndex:1},{hitIndex:200}]){
  assert.equal(procs(1,{...third,...diff},hit),false)
 }
 for(const diff of [{damage:0},{dodged:true},{targetKind:'player'}])
  assert.equal(procs(1,third,{...hit,...diff}),false)
})
test('chain picks up to three distinct neighbours in order and cannot pull the next pack',()=>{
 const origin=mob('origin',0)
 const pool=[mob('far',204),mob('b',-65),mob('a',65),mob('c',121),mob('d',185),origin]
 for(const list of [pool,pool.toReversed()]){
  const links=chain(origin,list,()=>true)
  assert.deepEqual(links.map(l=>[l.from.id,l.to.id,l.hop]),[['origin','a',1],['a','c',2],['c','d',3]])
 }
 assert.deepEqual(chain(origin,[origin],()=>true),[])
 assert.deepEqual(chain(origin,[mob('a',200),mob('b',201)],()=>true).map(l=>l.to.id),['a'])
})
test('no chaining through walls, blocked targets, dead monsters or an overlong hop',()=>{
 const m=mob('0',0),a=mob('a',99),b=mob('b',-132),c=mob('c',141)
 assert.deepEqual(chain(m,[a,b,c,{...mob('dead',5),alive:false},mob('immune',8)],
  (from,to)=>to.id!=='immune'&&!(from===a&&to===c)).map(x=>x.to.id),['a'])
 const pos=marker('abc',a,c,2)
 c.state.x=0
 assert.equal(pos.x,141)
})
test('all arcs share the initial cast credit, only kills add extra rage',()=>{
 const rt={sessionId:'test'}
 for(let i=0;i<4;i++)credit(rt,{...third,hitIndex:i},{...hit,killed:i===2},300)
 assert.equal(fury(rt,300).n,13)
})
test('trial alone overrides the legacy edge counter and marks lightning hits',async()=>{
 const source=f=>readFileSync(new URL('../../packages/'+f,import.meta.url),'utf8').replaceAll('\r\n','\n')
 process.env.UPCLASS_BERSERKER_BOLT=process.env.UPCLASS_BERSERKER_HOWL=process.env.UPCLASS_BERSERKER_WHEEL=process.env.UPCLASS_WOLF_LEAP='1'
 const {room,skills,growth}=await import('./patch.mjs?bolt')
 const r=room(source('server/src/rooms/FieldRoom.ts'))
 assert.match(r,/comboStep:index/)
 assert.doesNotMatch(r,/\+\+rt.swordHits/)
 assert.match(r,/h.bolt\?"lightning"/)
 assert.match(growth(source('shared/src/data/growth.ts')),/คมอัสนี.*startRank: 1, maxRank: 5.*warrior.skill1.*rank: 3.*mpCost: 0/)
 assert.match(skills(source('shared/src/data/warrior.ts')),/warrior.edge.*basePct: 30, stepPct: 10/)
})

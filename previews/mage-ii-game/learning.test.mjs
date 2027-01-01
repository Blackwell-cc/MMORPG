import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync,rmdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {plans,jobs,validate,setupLearning,learn,learned,effectAt,editPlan} from './learning.mjs'
import {Thunder} from './stone-server.mjs'
import {Mastery} from './mastery.mjs'
import {emptyCollisionWorld} from '@upclass/shared/rules/collision.ts'

const builds=[[5,4,5,3,3,3,2,5],[5,5,3,3,3,3,3,5]]
for(const [side,job] of jobs.entries()){
 test(job.name+' persists by player, survives reopening, and refuses stale edits',t=>{
  const dir=mkdtempSync(join(tmpdir(),'mage-skills-'))
  const file=join(dir,'save.sqlite')
  let db=plans(file,side)
  t.after(()=>{db.close();rmSync(file);rmdirSync(dir)})
  const original=db.load('a')
  const next={...original,b:builds[side]}
  assert.equal(db.save('a',next).plan.rev,1)
  assert.ok(db.save('a',original).error)
  db.close();db=plans(file,side)
  assert.deepEqual(db.load('a').b,next.b)
  assert.deepEqual(db.load('b'),original)
  const clear={...original,b:Array(8).fill(0),rev:1}
  assert.deepEqual(db.save('a',clear).plan.b,clear.b)
 })
 test(job.name+' checks both budgets, prerequisites, integer ranks and ultimate gates',t=>{
  const db=plans(':memory:',side)
  t.after(()=>db.close())
  const {a,b}=db.load('a')
  assert.equal(validate(job,a,builds[side]),'')
  const rank=(i,n)=>b.map((v,k)=>i===k?n:v)
  const early=side?[3,5,3,0,0,0,0,1]:[3,3,5,3,0,0,0,1]
  const baseWithoutUltimate=a.map((v,k)=>job.skills[7].base.includes(k)?0:v)
  for(const invalid of [rank(1,11),rank(0,.5),rank(1,-1),rank(4,1),rank(7,1),early,[],null,[...builds[side].slice(0,7),6],[10,10,5,5,1,0,0,0]])
   assert.ok(validate(job,a,invalid))
  assert.ok(validate(job,baseWithoutUltimate,builds[side]))
  assert.ok(validate(job,a.map(()=>0),b))
  assert.ok(validate(job,a.map(()=>5),b))
  assert.deepEqual(db.load('a').b,b)
 })
}
test('Mage II keeps the same player’s two builds separate in a shared save',t=>{
 const dir=mkdtempSync(join(tmpdir(),'mage-branches-'))
 const file=join(dir,'save.sqlite')
 const frost=plans(file,0),stone=plans(file,1)
 t.after(()=>{frost.close();stone.close();rmSync(file);rmdirSync(dir)})
 const a=frost.load('same'),b=stone.load('same')
 assert.notEqual(a.job,b.job)
 const edited=frost.save('same',{...a,b:builds[0]}).plan
 assert.deepEqual(stone.load('same'),b)
 const other=stone.save('same',{...b,b:builds[1]}).plan
 assert.deepEqual(frost.load('same'),edited)
 assert.deepEqual(other.b,builds[1])
 assert.deepEqual(frost.save('same',{...edited,b:Array(8).fill(0)}).plan.b,Array(8).fill(0))
 assert.deepEqual(stone.load('same'),other)
})
test('Thunderstone unlocks via server ranks, rejects early cast, resolves actual step distance',()=>{
 const close=setupLearning(':memory:',1)
 try{
  const p={x:500,y:400,hp:25,maxHp:200,facing:0}
  const rt={playerId:'test',state:p,growth:{mp:100,markDirty(){}},death:{}}
  const g=new Thunder({monsterBrains:new Map(),now:100,cfg:{collision:emptyCollisionWorld(1600,900)},newActionId:()=>1},rt)
  g.eligible=()=>true
  g.request({i:2,x:1400,y:400});g.protect()
  assert.equal(p.x,500);assert.equal(rt.growth.mp,100);assert.equal(g.core.hp,0)
  const client={send(ch,s){assert.ok(s.review.plan)}}
  editPlan(g,client,'stoneII',{plan:{...g.plan,b:builds[1]}})
  g.request({i:2,x:1400,y:400});g.protect()
  assert.equal(p.x,840);assert.equal(rt.growth.mp,75)
  assert.equal(g.core.hp,30)
  assert.equal(effectAt(g,2,3),2.4)
 }finally{close()}
})
test('Frostfire passives require ranks and scaling follows the selected plan',()=>{
 const close=setupLearning(':memory:',0)
 try{
  const g={rt:{playerId:'a',growth:{mp:0,maxMp:1000}},room:{restoreMp(rt,n){rt.growth.mp+=n}},hero:{hp:100,maxHp:100},time:10}
  learn(g)
  const m=new Mastery()
  m.reaction(g);assert.equal(g.hero.rootShield,undefined);assert.equal(g.rt.growth.mp,0)
  assert.equal(learned(g,4),false)
  editPlan(g,{send(){}},'frostII',{plan:{...g.plan,b:builds[0]}})
  m.reaction(g);assert.equal(g.hero.rootShield,6);assert.equal(g.rt.growth.mp,13)
  assert.equal(learned(g,4),true);assert.equal(effectAt(g,7,9),9)
 }finally{close()}
})

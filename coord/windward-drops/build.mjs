import fs from 'node:fs'
import assert from 'node:assert/strict'
import {dropOdds} from '../../packages/shared/src/rules/combat.ts'
import {sellPriceOf} from '../../packages/shared/src/data/shop.ts'
import {MONSTER_TYPES} from '../../packages/shared/src/data/slime.ts'
import {fieldDrops} from '../../packages/shared/src/rules/assassin-drops.ts'
import {KNIVES} from '../../packages/shared/src/data/assassin-pairs.ts'
const at=name=>new URL(name, import.meta.url)
const {monsters,gear}=JSON.parse(fs.readFileSync(at('plan.json')))
const mean=xs=>xs.reduce((a,b)=>a+b,0)/xs.length
const sum=xs=>xs.reduce((a,b)=>a+b,0)
const costs=Object.fromEntries([...monsters.flatMap(m=>m.loot.map(d=>[d.itemTypeId,d.sell])),...gear.map(g=>[g.id,g.sell])])
const expected=(odds,prices)=>sum([...odds].map(([id,p])=>p*prices(id)))
const amber=new Map()
for(const m of Object.values(MONSTER_TYPES).filter(m=>m.codexKey?.startsWith('grove-'))){
 const items=fieldDrops('amber-root-01',m)
 const arr=amber.get(m.codexKey)??[]
 arr.push(expected(dropOdds(items,m.level),sellPriceOf))
 amber.set(m.codexKey,arr)
}
assert.equal(amber.size,6)
const benchmark=mean([...amber.values()].map(mean))
assert.equal(gear.length,25)
assert.equal(new Set(gear.map(g=>g.id)).size,25)
for(const g of gear){
 if(g.roles.includes('Assassin')&&g.slot.endsWith('hand')){
  const k=KNIVES.find(k=>k.id===g.id)
  assert.equal(k.slot,g.slot)
  assert.equal(g.sell,sellPriceOf(g.id))
  for(const [key,v] of Object.entries({...k.stats,...k.bonus}))if(v)assert.ok((g.stats+' '+g.bonus).includes(key.toUpperCase()+' +'+v))
 }
 g.rates=[]
}
for(const [i,m] of monsters.entries()){
 const pool=m.loot.map(d=>({...d,min:1,max:1,selection:'exclusive'}))
 for(const [j,g] of gear.entries())for(const [index,units] of g.sources)if(index===i)pool.push({itemTypeId:g.id,pool:'equipment',selection:'exclusive',min:1,max:1,chance:units/100000,gear:j})
 assert.ok(sum(pool.map(d=>d.chance))<=1)
 const odds=dropOdds(pool,m.levels[0])
 for(const level of m.levels)assert.deepEqual(odds,dropOdds(pool,level))
 m.eq=0
 for(const d of pool){
  const p=odds.get(d.itemTypeId)
  assert.ok(p>0)
  if(d.pool==='equipment'){
   gear[d.gear].rates.push([i,p])
   m.eq+=p
  }else m.loot.find(l=>l.itemTypeId===d.itemTypeId).rate=p
 }
 m.expected=expected(odds,id=>costs[id])
 m.total=sum([...odds.values()])
 assert.ok(m.total<1&&m.eq<1/220)
}
const shared=['wr-fin-staff','wr-bell-scepter','wr-atlas','wr-hymnal']
assert.deepEqual(gear.filter(g=>g.roles.length>1).map(g=>g.id).sort(),shared.sort())
for(const g of gear){
 if(shared.includes(g.id))assert.deepEqual(g.roles,['Mage','Cleric'])
 const clothing=['body','legs'].includes(g.slot)
 assert.ok(Math.abs(sum(g.rates.map(x=>x[1]))-(clothing ? .00028 : .0008))<1e-10)
}
for(const slot of ['body','legs']){
 const items=gear.filter(g=>g.slot===slot)
 assert.equal(items.length,5)
 assert.equal(new Set(items.map(g=>g.sources[0][0])).size,1)
 assert.ok(Math.abs(sum(items.map(g=>g.rates[0][1]))-.0014)<1e-10)
}
for(const r of ['Warrior','Mage','Archer','Assassin','Cleric']){
 const options=gear.filter(g=>g.roles.includes(r))
 const choices=['head','body','legs','right-hand','left-hand'].map(slot=>options.filter(g=>g.slot===slot))
 const hands=['Mage','Cleric'].includes(r)?2:1
 assert.deepEqual(choices.map(c=>c.length),[1,1,1,hands,hands])
}
const value=mean(monsters.map(m=>m.expected))
console.log({benchmark,value,change:100*(value/benchmark-1),rates:monsters.map(m=>m.eq),loot:monsters[0].loot.map(l=>l.rate)})
assert.ok(Math.abs(value/benchmark-1)<.03)
const data={monsters,gear,benchmark,value}
fs.writeFileSync(at('review.html'),fs.readFileSync(at('template.html'),'utf8').replace('/*DATA*/null',JSON.stringify(data)))

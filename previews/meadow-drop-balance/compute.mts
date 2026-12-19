import {MEADOW_BASE_DROPS} from '../../packages/shared/src/data/youngleaf.ts'
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {MONSTER_TYPES,FIELD_MONSTER_TYPE_IDS,type DropChance} from '../../packages/shared/src/data/slime.ts'
import {EXP_TO_NEXT} from '../../packages/shared/src/data/progression.ts'
import {ITEM,ITEM_TYPES} from '../../packages/shared/src/data/items.ts'
import {SELL_PRICES} from '../../packages/shared/src/data/shop.ts'
import {splitKillExp,planKillDrops} from '../../packages/shared/src/rules/party.ts'
import {candidates} from '../meadow-class-drops/drops.ts'

type Rates=Record<string,number>
const mobs=FIELD_MONSTER_TYPE_IDS.map(key=>MONSTER_TYPES[key]!)
assert.deepEqual(mobs.map(m=>m.codexKey),['leaf-slime','puffcap','sprout-bun','pebble-crab','acorn-beetle','rookie-goblin'])
const shares=[{playerId:'solo',damage:1}],partyOf=()=>undefined
const exp=mobs.map(m=>splitKillExp(m.exp,shares,partyOf,'solo')[0]!.exp)
const tables=mobs.map(m=>candidates.find(c=>c.monster===m.codexKey)?.table??MEADOW_BASE_DROPS[m.codexKey!]!)
const catalog:{id:string,name:string,role:string,sell:number}[]=JSON.parse(
  readFileSync(new URL('../meadow-equip-levels/catalog.js',import.meta.url),'utf8').replace(/^const drops = /,''))
const ids=[...new Set(tables.flat().map(r=>r.itemTypeId))]
const weapons=[ITEM.trackerSword,'weapon.leaf-staff','weapon.acorn-bow']
const support=[ITEM.travelerShield,ITEM.trackerShield,'offhand.puffcap-book']
const clothes=catalog.filter(g=>g.role==='all').map(g=>g.id)
const sum=(v:number[])=>v.reduce((a,b)=>a+b,0)
const close=(a:number,b:number)=>assert.ok(Math.abs(a-b)<1e-10,a+' vs '+b)
const items=ids.map(id=>{
  const c=candidates.find(c=>c.item.itemTypeId===id)
  const g=catalog.find(g=>g.id===id)
  const name=c?.item.name??ITEM_TYPES[id]!.name
  const sell=c?.sell??SELL_PRICES[id]!
  const pool=tables.flat().find(r=>r.itemTypeId===id)!.pool!
  assert.ok(Number.isFinite(sell)&&name&&pool)
  if(g)assert.equal(g.sell,sell)
  return {id,name,sell,group:weapons.includes(id)?'main':support.includes(id)?'support':clothes.includes(id)?'clothes':pool}
})
assert.equal(ids.length,36)
assert.equal(items.filter(i=>i.group==='equipment').length,0)

// Integrate every possible combination with the actual single-winner resolver.
function resolve(table:readonly DropChance[]):Rates{
  const p:Rates=Object.fromEntries([...ids,'none'].map(k=>[k,0]))
  assert.ok(table.length<=12)
  for(let mask=0;mask<2**table.length;mask++){
    let j=0,mass=1
    const drops=planKillDrops({table,partyOf,shares,stackCap:()=>1,rng(){
      const t=table[j]!.chance,hit=(mask&(1<<j++))!==0
      assert.ok(t>0&&t<1)
      mass*=hit?t:1-t
      return hit?0:t
    }})
    assert.equal(j,table.length)
    assert.ok(drops.length<=1)
    if(drops.length)assert.equal(drops[0]!.qty,1)
    const id=drops[0]?.itemTypeId??'none'
    p[id]=p[id]!+mass
  }
  close(sum(Object.values(p)),1)
  close(p[ITEM.amberRing]!,.0005)
  return p
}
const base=tables.map(resolve)
const target=sum(EXP_TO_NEXT.slice(0,9))
assert.equal(target,2460)
const goal=.18

// G7.68 proposal: FINAL winner probabilities, never raw inputs to rollDrops.
// Only redistribute the mass of original main weapon wins and empty outcomes.
function balance(row:Rates,i:number,splitOnly:boolean):Rates{
  const old=sum(weapons.map(k=>row[k]!))
  const each=splitOnly?old/3:-Math.expm1(Math.log1p(-goal)*exp[i]!/target)
  const next:Rates={...row,none:row.none!+old-3*each}
  for(const id of weapons)next[id]=each
  assert.ok(Object.values(next).every(p=>p>=0&&p<=1))
  close(sum(Object.values(next)),1)
  for(const k of ids)if(!weapons.includes(k))assert.equal(next[k],row[k])
  if(splitOnly)close(next.none,row.none!)
  return next
}
const proposed=base.map((r,i)=>balance(r,i,false))
const split=base.map((r,i)=>balance(r,i,true))
const groups=Object.fromEntries([...new Set(items.map(i=>i.group))].map(k=>[k,items.filter(i=>i.group===k).map(i=>i.id)]))
// Optional: preserve the original probability of any offhand at each source.
// Divide it between the two classes with offhands, then divide shield weight 8:5.
const paired=proposed.map(row=>{
  const side=sum(support.map(k=>row[k]!))/2
  const r:Rates={...row,[ITEM.travelerShield]:side*8/13,[ITEM.trackerShield]:side*5/13,[support[2]!]:side}
  close(sum(Object.values(r)),1)
  for(const id of ids)if(!support.includes(id))assert.equal(r[id],row[id])
  close(r.none!,row.none!)
  close(r[ITEM.travelerShield]!+r[ITEM.trackerShield]!,r[support[2]!]!)
  return r
})
const policies={base,proposed,split,paired}
function stats(rows:Rates[],counts:number[]){
  const wins=(list:string[])=>rows.map(r=>sum(list.map(k=>r[k]!)))
  const mean=(v:number[])=>sum(v.map((x,i)=>x*counts[i]!))
  const chance=(list:string[])=>1-wins(list).reduce((v,x,i)=>v*(1-x)**counts[i]!,1)
  const coins=(list:string[])=>sum(items.filter(g=>list.includes(g.id)).map(g=>g.sell*mean(wins([g.id]))))
  const other=ids.filter(k=>!weapons.includes(k))
  return {primary:weapons.map(k=>chance([k])),anyMain:chance(weapons),clothes:chance(clothes),
    shield:chance(support.slice(0,2)),book:chance(support.slice(2)),anyGear:chance(catalog.map(g=>g.id)),
    classGear:['warrior','mage','archer'].map(role=>chance(catalog.filter(g=>g.role===role).map(g=>g.id))),
    generalCoins:coins(other),value:coins(ids),total:mean(wins(ids)),noDrop:mean(wins(['none'])),
    categories:Object.fromEntries(Object.entries(groups).map(([k,list])=>[k,{mean:mean(wins(list)),chance:chance(list),value:coins(list)}]))}
}
function path(label:string,lv:number,order:number[]){
  const counts=mobs.map(()=>0)
  let earned=0,n=0,limit=0
  for(let next=2;next<=lv;next++){
    limit+=EXP_TO_NEXT[next-2]!
    while(earned<limit){
      const i=order.length?order[n%order.length]!:[0,1,2,2,3,3,4,5,5][next-2]!
      earned+=exp[i]!
      counts[i]=counts[i]!+1
      n++
    }
  }
  const a=stats(base,counts),b=stats(proposed,counts),c=stats(split,counts),d=stats(paired,counts)
  close(d.shield,d.book)
  close(d.total,b.total)
  close(d.classGear[0]!,d.classGear[1]!)
  for(const k of b.primary)close(k,1-(1-goal)**(earned/target))
  close(a.generalCoins,b.generalCoins)
  close(a.total,c.total)
  close(a.total+a.noDrop,n)
  close(b.total+b.noDrop,n)
  return {label,lv,counts,earned,n,base:a,proposed:b,split:c,paired:d}
}
const paths=[path('ไล่ตามโซน',10,[]),path('วนทั้งหกชนิด',10,[0,1,2,3,4,5]),path('ไล่ตามโซน',5,[]),
  path('วนทั้งหกชนิด',5,[0,1,2,3,4,5]),...mobs.map((m,i)=>path(m.name,10,[i]))]
assert.deepEqual(paths[0]!.counts,[5,6,19,26,17,38])
assert.deepEqual(paths[1]!.counts,[22,22,21,21,21,21])
assert.equal(ids.filter(id=>!weapons.includes(id)&&!support.includes(id)).length,30)
const data={names:mobs.map(m=>m.name),exp,goal,target,items,weapons,policies,paths}
const file=new URL('./results.js',import.meta.url)
const content='const review = '+JSON.stringify(data)+'\n'
if(process.argv.includes('--write'))writeFileSync(file,content)
else assert.equal(readFileSync(file,'utf8').replaceAll('\r',''),content)
console.log(items.length,'items',tables.flat().length,'rows',paths.length,'scenarios')
for(const t of paths)console.log(t.label,t.lv,t.n,...[t.proposed.primary[0]!,t.split.primary[0]!,t.proposed.anyMain,
  t.proposed.shield,t.proposed.book,t.base.value,t.proposed.value,t.base.total,t.proposed.total].map(n=>n.toFixed(5)))
for(const t of paths.slice(0,2))console.log(t.paired.shield,t.paired.classGear,t.paired.value)

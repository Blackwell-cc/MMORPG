import fs from 'node:fs'
import assert from 'node:assert/strict'
import { FOREST_TYPES, FOREST_SITES } from '../../packages/shared/src/data/forest-monsters.ts'
import { farmCrowdPlans } from '../../packages/shared/src/data/farm-crowd.ts'
import { wildCrowdPlans } from '../../packages/shared/src/data/wild-crowd.ts'
import { SETS,SET_BY_ID,FOREST_GEAR } from '../../packages/shared/src/data/field-catalog.ts'
import { cave } from '../ring-two-balance/cave.mjs'

const file=name=>new URL(name,import.meta.url)
const forest=[...FOREST_SITES.map(s=>FOREST_TYPES.find(t=>t.typeId===s.typeId)),...farmCrowdPlans('hollowwood-01').map(x=>x.def)]
const actual=wildCrowdPlans('crystal-cavern-01')
const targets=cave[0].rows.filter(row=>row[2]>=15)
const sourceCounts={}
for(const [name,,,n] of targets)sourceCounts[name]=(sourceCounts[name]||0)+n
assert.deepEqual(sourceCounts,{'ภูตโคมเหมือง':7,'ตุ่นหน้าผลึก':10,'เมล็ดอำพันตื่น':33})
assert.equal(forest.length,221)
assert.equal(actual.length,126)
const classes=['Warrior','Mage','Archer','ใช้ร่วมกัน']
const groups=['หมวก','มือหลัก','มือรอง','เสื้อ','กางเกง']
const sources=[['ภูตโคมเหมือง','ตุ่นหน้าผลึก'],['เมล็ดอำพันตื่น']]
const perSlot=[[0,0.35,300],[1,0.16,400],[0,0.50,340],[1,0.30,375],[0,0.48,275]]
const items=[
 ['หมวกเกราะสันผลึก',{STR:1,VIT:2},'DEF +2',[213,192]],
 ['ดาบยาวผ่าแกนแร่',{STR:3,VIT:1,DEX:1},'ATK +12',[562,188]],
 ['โล่ผนึกจีโอด',{STR:1,VIT:2,DEX:1},'DEF +8',[896,198]],
 ['หมวกเวทพวงปริซึม',{INT:2,DEX:1},'MP +10',[221,553]],
 ['คทาจันทร์โอบแกน',{INT:4,DEX:1},'MATK +11',[574,553]],
 ['ตำรารอยแยก',{INT:1,VIT:2,DEX:1},'MP +21 · DEF +1',[901,553]],
 ['ฮู้ดพรานเงาแร่',{AGI:1,DEX:2},'HP +8',[207,913]],
 ['ธนูเขี้ยวอเมทิสต์',{DEX:4,AGI:3,VIT:2},'ATK +12',[551,911]],
 ['ซองลูกธนูขนผลึก',{},'HP +14 · DEF +1',[889,911]],
 ['เกราะอกผู้พิทักษ์แกนผลึก',{VIT:2,DEX:1,LUK:1},'DEF +1',[345,1265]],
 ['กางเกงสนับแกนผลึก',{AGI:1,VIT:1,DEX:1},'DEF +1',[737,1265]]
].map(([name,stats,bonus,center],i)=>{
 const role=classes[Math.floor(i/3)],slotIndex=i>=9?i-6:i%3
 const [src,rate,sell]=perSlot[slotIndex]
 const count=sources[src].reduce((s,n)=>s+sourceCounts[n],0)
 return {name,role,slot:groups[slotIndex],level:15,stats,bonus,sell,source:sources[src],rate,weighted:count*rate/actual.length,center}
})
const sum=values=>values.reduce((a,b)=>a+b,0)
const pct=v=>v.toFixed(3)+'%'
const benchmark={}
for(const family of ['maple','slate']){
 const rates={}
 for(const mob of forest)for(const d of mob.drops)if(SET_BY_ID[d.itemTypeId]===family){
  const g=FOREST_GEAR.find(x=>x.id===d.itemTypeId)
  if(g?.level===15)rates[g.id]=(rates[g.id]||0)+d.winnerChance*100/forest.length
 }
 assert.equal(Object.keys(rates).length,11)
 benchmark[family]={name:SETS[family].name,percent:sum(Object.values(rates)),tiers:SETS[family].tiers}
}
const total=sum(items.map(i=>i.weighted))
assert.ok(total>benchmark.maple.percent && total<benchmark.slate.percent)
const byClass=classes.slice(0,3).map(role=>{
 const kit=items.filter(i=>i.role===role||i.role===classes[3])
 const stats=sum(kit.map(i=>sum(Object.values(i.stats))))
 assert.equal(stats,19)
 assert.equal(new Set(kit.map(i=>i.slot)).size,5)
 return {role,stats,percent:sum(kit.map(i=>i.weighted))}
})
assert.equal(new Set(byClass.map(x=>x.percent)).size,1)
const encounters=Object.entries(sourceCounts).map(([name,count])=>{
 const rate=sum(items.filter(i=>i.source.includes(name)).map(i=>i.rate))
 const mobs=actual.filter(x=>x.def.name===name)
 assert.ok(mobs.length>=count)
 const max=Math.max(...mobs.map(m=>sum(m.def.drops.map(d=>d.winnerChance))*100))
 assert.ok(rate+max<=100)
 return {name,count,percent:rate,remaining:100-max-rate}
})
assert.ok(Math.abs(sum(encounters.map(r=>r.count*r.percent))/126-total)<1e-9)
const tiers=[{count:2,bonus:{hp:10,mp:8}},{count:3,bonus:{break:225}}]
const data={version:'0794579b',name:'ผู้พิทักษ์แกนผลึก',status:'proposal',unit:'percent per kill',items,tiers,encounters,total,byClass,benchmark}
fs.writeFileSync(file('catalog.json'),JSON.stringify(data,null,2)+'\n')
console.log({benchmark,total,byClass,encounters})
const card=(i,index)=>{
 const [x,y]=i.center
 const stats=Object.entries(i.stats).map(([key,value])=>key+' +'+value).join('　')
 const names=i.source.join(' / ')
 return `<div class="row"><svg viewBox="${x-177} ${y-177} 354 354" aria-label="${i.name}"><image href="icons.png" width="1086" height="1448"/></svg><div><b>${i.name}</b><div class="stats">${stats||'โบนัสจากซองลูกธนู'}</div><div class="bonus">${i.bonus}</div><div class="source">${names}</div><div class="rate">${i.rate.toFixed(2)}% ต่อตัว　·　ขาย ${i.sell}</div></div></div>`
}
const panels=classes.map((c,k)=>'<section><h2>'+c+'<span>'+['ดาบยาว + โล่','คทา + ตำราเวท','ธนู + ซองลูกธนู','เสื้อ + กางเกง'][k]+'</span></h2>'+items.filter(x=>x.role===c).map(card).join('')+'</section>').join('')
const html=fs.readFileSync(file('template.html'),'utf8').replace('%%PANELS%%',panels).replace('%%RATE%%',pct(total)).replace('%%CLASS%%',pct(byClass[0].percent))
fs.writeFileSync(file('review.html'),html)

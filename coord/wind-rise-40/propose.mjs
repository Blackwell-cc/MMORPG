// G6.48 • Review data only. Run with node --experimental-transform-types coord/wind-rise-40/propose.mjs
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {wildCrowdPlans} from '../../packages/shared/src/data/wild-crowd.ts'
import {dropOdds} from '../../packages/shared/src/rules/combat.ts'
import {jobExpFromBaseExp} from '../../packages/shared/src/rules/growth.ts'
import {lootPrice,sellPriceOf} from '../../packages/shared/src/data/shop.ts'
import {ELEMENT_TABLE,ELEMENT_NAME,ELEMENTS} from '../../packages/shared/src/rules/elements.ts'
const file=p=>new URL(p,import.meta.url)
const base=JSON.parse(fs.readFileSync(file('../wind-rise-review/catalog.json')))
const count=wildCrowdPlans(base.map).length
assert.equal(count,180)
// Previous art row, first level, group of combat values, tells and recovery. Numbers in ms.
const designs=[
 [0,36,72,[28,77],'เนินรวงทองฝั่งใต้','ลมเร่งล่า','เห็นผู้เล่นใน 360 พิกเซลแล้วล็อกทิศ 0.28 วิ ก่อนเร่งเข้าหาที่ 390 พิกเซลต่อวินาที หลบข้างแนวพุ่ง',280,2300,1250,40,[[1870,435,76,0,141],[1940,448,78,0,144],[2012,461,80,0,147]]],
 [4,37,78,[75,70],'โคนต้นว่าวฝั่งตะวันออก','บ่วงไหมหางว่าว','หางส้มสว่างแล้วพ่นไหมเป็นพัด ลดความเร็วเดิน 15% นาน 1.2 วิ ไม่ซ้อน อ้อมหลังได้',950,2700,1350,40,[[2018,495,81,0,148],[2091,509,83,0,151],[2165,523,85,0,154]]],
 [1,38,88,[22,70],'ลานเข็มทิศตะวันตก','ก้ามช็อก','เข็มหยุดที่แนวหนีบ โดนกลางก้ามติดสตัน 0.65 วิ โดนขอบเสีย HP อย่างเดียว',1050,2850,1500,45,[[2000,610,85,0,151],[2073,626,87,0,154],[2147,642,89,0,157]]],
 [2,39,86,[35,34],'ศิลากระดิ่งลม','เสียงกังวานย้อน','กระดิ่งสว่าง ส่งคลื่นตรงหนึ่งครั้ง อีก 0.55 วิสะท้อนซ้ำแนวเดิม ออกด้านข้างหลบได้ทั้งคู่',1000,2900,1350,40,[[2150,472,59,29,155],[2225,485,60,30,158],[2301,498,62,30,161]]],
 [5,40,108,[14,19],'แนวหินตะวันตกเฉียงเหนือ','เขางัดธรณี','ก้มเขาแล้วงัดหินสองแนวโค้งเข้าหาจุดที่ล็อก เปลี่ยนตำแหน่งก่อนหินบรรจบกัน',1200,3050,1550,45,[[2250,618,94,0,164],[2326,634,96,0,167],[2403,650,98,0,170]]],
 [3,40,114,[52,20],'สันเนินใต้ธงสุริยัน','รอยว่าวสะบั้น','ตัวมังกรพุ่งตามแนวหยก ทิ้งริบบิ้นแดงไว้บนพื้น คมลมเฉือนซ้ำแนวเดิมหลัง 0.65 วิ ออกด้านข้างแล้วรอให้ริบบิ้นหาย',1100,3100,1450,45,[[2265,565,64,30,165],[2341,580,65,31,168],[2418,595,66,32,171]]]
]
// One raw chance per 100,000, before global equipment adjustment.
const equip=[
 ['STR +3 · VIT +4 · DEX +1','DEF +7',740,[[4,220]]],
 ['STR +9 · AGI +2 · DEX +4','ATK +37',1140,[[2,180],[5,70]]],
 ['STR +1 · VIT +6 · DEX +2','DEF +24',940,[[2,250]]],
 ['INT +4 · DEX +3 · LUK +1','DEF +7',740,[[0,220]]],
 ['INT +12 · DEX +3','MATK +46',1140,[[3,180],[5,70]]],
 ['INT +1 · VIT +3 · DEX +4 · LUK +1','MP +48 · DEF +6 · MATK +11',940,[[3,250]]],
 ['AGI +3 · DEX +4 · LUK +1','DEF +7',740,[[1,220]]],
 ['AGI +7 · VIT +3 · DEX +14','ATK +33',1140,[[4,180],[5,70]]],
 ['—','HP +32 · DEF +3',940,[[0,250]]],
 ['AGI +3 · VIT +6 · LUK +1','DEF +13',940,[[5,290]]],
 ['AGI +5 · VIT +2 · DEX +3','DEF +7',780,[[1,290]]]
]
const gear=base.gear.map(({id,name,role,slot},i)=>({id,name,role,slot,level:40,stats:equip[i][0],bonus:equip[i][1],sell:equip[i][2],sources:equip[i][3]}))
const prices=[[19,16,44,245],[20,17,46,260],[20,17,48,275],[21,18,51,290],[22,19,54,305],[23,20,57,325]]
const monsters=designs.map(([row,level,size,xy,area,skill,tell,windup,period,stun,bonus,vals],i)=>{
 const {id,name,loot}=base.monsters[row]
 const element=i===0?'ลม':base.monsters[row].element
 xy=[[21.6,84.7],[73.2,86.1],[23.3,71.9],[35.4,45.2],[11.2,16.5],[51.3,20.5]][i]
 const counters=ELEMENTS.filter(e=>ELEMENT_TABLE[e][ELEMENTS.findIndex(x=>ELEMENT_NAME[x]===element)]>1).map(e=>ELEMENT_NAME[e])
 const profiles=vals.map(([hp,shield,hit,echo,exp],j)=>({level:level+j,hp,shield,hit,echo,exp,job:jobExpFromBaseExp(exp),count:10}))
 const herb=i%2?'hw-falls-orchid':'hw-starbloom'
 const drops=[]
 function add(itemTypeId,name,pool,units,sell,icon){drops.push({itemTypeId,name,pool,chance:units/100000,selection:'exclusive',min:1,max:1,sell,icon})}
 add(base.rare.id,base.rare.name,'mapRare',10,2700,'g11')
 gear.forEach((g,k)=>{for(const [src,n] of g.sources)if(src===i)add(g.id,g.name,'equipment',n,g.sell,'g'+k)})
 loot.forEach((name,j)=>{const pool=['material','trade','collectible','treasure'][j],key=id+'-'+pool;add(key,name,pool,[38000,14000,3000,300][j],lootPrice(key,pool,prices[i][j]),'l'+(row*4+j))})
 add(herb,i%2?'กล้วยไม้ม่านธาร':'ดอกดาวชาด','herb',30000,sellPriceOf(herb),null)
 const odds=dropOdds(drops,level)
 for(const d of drops)d.probability=odds.get(d.itemTypeId)
 const total=drops.reduce((s,x)=>s+x.probability,0)
 assert.ok(drops.reduce((s,x)=>s+x.chance,0)<1&&total>.38&&total<.43)
 assert.ok(drops.filter(d=>d.pool==='equipment').reduce((s,x)=>s+x.probability,0)<=1/220)
 assert.ok(profiles.every(p=>[...dropOdds(drops,p.level)].every(([k,v])=>odds.get(k)===v)))
 return {id,name,element,counters,size,xy,area,skill,tell,windup,period,stun,bonus,profiles,drops,total}
})
const profiles=monsters.flatMap(m=>m.profiles)
assert.equal(profiles.reduce((s,x)=>s+x.count,0),count)
assert.deepEqual([...new Set(profiles.map(p=>p.level))],[36,37,38,39,40,41,42])
for(const g of gear)assert.ok(monsters.some(m=>m.drops.some(d=>d.itemTypeId===g.id)))
for(const role of ['Warrior','Mage','Archer']){
 const chosen=gear.filter(g=>[role,'ทุกอาชีพ'].includes(g.role))
 assert.equal(new Set(chosen.map(g=>g.slot)).size,5)
 assert.equal(chosen.flatMap(g=>g.stats.match(/\d+/g)??[]).reduce((s,v)=>s+Number(v),0),52)
}
const meanSell=monsters.reduce((s,m)=>s+m.drops.reduce((a,d)=>a+d.sell*d.probability,0),0)/6
assert.ok(Math.abs(meanSell/15.86856666667-1)<.03)
console.log('Mean sell value',meanSell)
const output={meanSell,map:base.map,status:'proposal',count,monsters,gear,grade:base.grade,set:{name:base.set.name,level:40,groups:base.set.groups,tiers:[{count:2,hp:26,mp:15},{count:3,critPct:1.5,guardPct:1}]}}
fs.writeFileSync(file('catalog.json'),JSON.stringify(output,null,2)+'\n')
console.table(monsters.map(m=>[m.name,m.counters.join('/'),(100*m.total).toFixed(3),m.drops.filter(d=>d.pool==='equipment').map(d=>d.name+' '+(100*d.probability).toFixed(3)).join(', ')]))

const html=file('review.html')
const review=fs.readFileSync(html,'utf8').replace(/(<script id="catalog" type="application\/json">).*?(<\/script>)/s,(_,start,end)=>start+JSON.stringify(output)+end)
fs.writeFileSync(html,review)

// G6.105 Review only. Numbered cells are zero-based indices into the single concept sheet.
// All source probabilities are basis points BEFORE the server's keep rate.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {dropOdds} from '../../packages/shared/src/rules/combat.ts'
import {lootPrice,SELL_PRICES} from '../../packages/shared/src/data/shop.ts'
import {RING_SPECIES} from '../../packages/shared/src/data/moon-storm.ts'
import {RING_GEAR,RING_ITEMS} from '../../packages/shared/src/data/moon-storm-gear.ts'
import {gearCapOf} from '../../packages/shared/src/data/drop-rate.ts'
const file=f=>new URL(f,import.meta.url),read=f=>fs.readFileSync(file(f),'utf8'),save=(f,s)=>fs.writeFileSync(file(f),s)
const mobs=JSON.parse(read('profiles.json'))
const hints=['เชื้อไฟโคมคทา','พันขอบสมุดและเย็บสัน','ฝังหัวเข็มกลัด','ทอซับในเสื้อคลุม','ตีสนับเข่า','แกะหัวไม้คทา']
const materials=['ไฟพรายในขวด','ด้ายเรือทอง','ลูกตุ้มไข่มุกม่วง','แพรหวนวิญญาณ','แท่งเหล็กสมอ','เขี้ยวกระดูกงู']
const trades=['เศษแก้วโคมมรกต','ป่านขาด','ปากระฆังบิ่น','ริ้วผ้าพลบค่ำ','เงี่ยงสมอหัก','ไม้กราบเรือชาด']
const special=['เหรียญคลื่นหยก','ปมกระดิ่งแดง','เภตราในขวดแก้ว']
const gear=[
 ['หมวกโคมนำทาง',{int:5,dex:2,luk:2},2,6],
 ['เสื้อคลุมกระแสวิญญาณ',{vit:5,int:3,agi:2,luk:1},3,4.8],
 ['กางเกงสมอคราม',{agi:3,vit:3,int:2,dex:3},4,6],
 ['คทาประทีปข้ามภพ',{int:11,vit:2,dex:3},5,4.8],
 ['ตำราหางเสือหยก',{int:3,vit:3,dex:3,luk:1},1,7.2]
]
const sum=a=>a.reduce((s,v)=>s+v,0)
const set={name:'ผู้นำทางวิญญาณ',level:45,tiers:[{count:2,bonus:{hp:32,mp:20}},{count:3,bonus:{break:225,guard:90}}]}
const names={trade:'ของขาย',material:'วัตถุดิบ',collectible:'ของสะสม',mapRare:'สมบัติแมพ',equipment:'อุปกรณ์'}
const statText=m=>Object.entries({...m.stats,...m.bonus}).map(([k,v])=>k.toUpperCase()+' +'+v).join(' · ')
const pct=p=>+(p*100).toFixed(4)+'%'
const result=mobs.map(({name,profiles},i)=>{
 const lo=profiles[0].level,hi=profiles.at(-1).level
 const list=[]
 const add=(index,name,pool,bp,sell,extra={})=>{
  const itemTypeId='draft-sw-'+index
  list.push({index,name,pool,itemTypeId,bp,price:lootPrice(itemTypeId,pool,sell),sell,...extra})
 }
 add(i+5,trades[i],'trade',4400,[13,13,14,14,15,16][i])
 add(i+11,materials[i],'material',3900,[17,18,18,19,20,21][i],{use:hints[i]})
 const t=[0,1,1,1,0,0][i]
 add(t+17,special[t],'collectible',300,[66,68][t])
 if(i===5)add(19,special[2],'mapRare',1,3200)
 gear.forEach(([title,stats,source,bp],j)=>{
  if(source!==i)return
  const id='mm-eclipse-mage-'+j,base=RING_GEAR.find(x=>x.id===id)
  assert.equal(base.level,45)
  assert.equal(sum(Object.values(stats)),sum(Object.values(base.stats)))
  add(j,title,'equipment',bp,RING_ITEMS.find(x=>x.id===id).sell,{role:j>=3?'Mage / Cleric':'Mage',slot:base.slot,level:45,stats,bonus:base.bonus})
 })
 const rows=list.map(({itemTypeId,pool,bp})=>({itemTypeId,pool,chance:bp/10000,selection:'exclusive',min:1,max:1}))
 assert.ok(sum(rows.map(d=>d.chance))<=1)
 const odds=dropOdds(rows,lo)
 for(const {level} of profiles)assert.deepEqual(dropOdds(rows,level),odds)
 for(const m of list)m.rate=odds.get(m.itemTypeId)
 const gearRate=sum(list.filter(m=>m.pool==='equipment').map(m=>m.rate))
 assert.ok(gearRate<=gearCapOf(lo))
 return {name,lo,hi,list,gearRate,rate:sum([...odds.values()]),value:sum(list.map(m=>m.rate*m.price))}
})
const all=result.flatMap(m=>m.list.map(x=>({...x,source:m.name}))).sort((a,b)=>a.index-b.index)
assert.deepEqual([...new Set(all.map(x=>x.index))],Array.from({length:20},(_,i)=>i))
assert.equal(all.filter(x=>x.pool==='equipment').length,5)
const avg=ns=>sum(ns)/ns.length
const moon=avg(RING_SPECIES.filter(m=>m.key.startsWith('mm-')).map(m=>sum([...dropOdds(m.drops,m.profiles[0].level)].map(([id,p])=>p*SELL_PRICES[id]))))
const ship=avg(result.map(m=>m.value))
console.table(result.map(({name,gearRate,rate,value})=>[name,pct(gearRate),pct(rate),value.toFixed(3)]))
console.log({ship,moon,ratio:ship/moon})
assert.ok(Math.abs(ship/moon-1)<.05)
assert.ok(result.every(m=>m.rate>=.38&&m.rate<.41))
const rows=all.map(m=>[m.source,m.name,names[m.pool],m.role||'',m.slot||'',m.level||'',m.bp,pct(m.rate),m.price,m.use||statText(m)])
const cols=['มอนสเตอร์','ชื่อ','ประเภท','อาชีพ','ช่อง','Lv. สวม','ก่อนปรับ (ต่อ 10000)','สุทธิ','ขาย','ค่าสเตตัส / เสนอใช้คราฟต์']
save('drops.csv','\ufeff'+[cols,...rows].map(row=>row.map(x=>'"'+x+'"').join(',')).join('\r\n')+'\r\n')
save('drops.json',JSON.stringify({status:'proposal',set,result},null,2)+'\n')
const md=(h,data)=>[h,h.map(()=>'---'),...data].map(r=>'| '+r.join(' | ')+' |').join('\n')
save('drops.md',[
 '# G6.105 · สุสานเรือวิญญาณ · เสนอไอเทม 20 ชิ้น',
 '![ไอคอนของดรอป](drops.png)',
 '## ผู้นำทางวิญญาณ Lv.45',
 'ข้อเสนอภาพไอคอนและค่าไอเทม ยังไม่ใช่ชิ้นสวมจริง หมวก เสื้อ กางเกงเฉพาะ Mage คทาและตำราให้ Cleric ใช้ร่วมกันตามกติกาเดิม แยกมือได้ ทั้งสองมือนับหมวดเดียว',
 md(['อาชีพ','อุปกรณ์','สเตตัสฐาน','จาก','เรทสุทธิ','ขาย'],all.slice(0,5).map(x=>[x.role,x.name,statText(x),x.source,pct(x.rate),x.price])),
 'ครบ 2 หมวด HP +32 และ MP +20 ครบ 3 หมวดเพิ่มความเสียหายต่อเกจโล่ 2.25% และลดความเสียหายที่รับ 0.90% รวมขั้นก่อนหน้า ค่าตีเกจไม่เพิ่มโบนัสระหว่างสตัน ใช้เพดานเดิมของเกม',
 'เสนอความหายากตาม rollForestQuality ธรรมดา 60% ไม่มีออปชัน ดี 25% สุ่ม 1 หายาก 15% สุ่ม 2 ไม่ซ้ำตามชนิดอุปกรณ์',
 '## ของขาย วัตถุดิบและของสะสม',
 md(['ไอเทม','ประเภท','จาก','สุทธิ','ขาย','แนวทางใช้'],all.slice(5).map(x=>[x.name,names[x.pool],x.source,pct(x.rate),x.price,x.use||'—'])),
 '## ต่อการล้มมอนหนึ่งตัว',
 md(['มอน','เลเวล','โอกาสได้ของ','มูลค่าขายเฉลี่ย'],result.map(m=>[m.name,m.lo+'–'+m.hi,pct(m.rate),m.value.toFixed(2)])),
 'สุ่มแบบเลือกได้อย่างมากหนึ่งชิ้น ใช้ dropOdds ที่ทุกเลเวลก่อนบัฟ ปาร์ตี้ และผลต่างเลเวล อุปกรณ์เทียบงบสเตตัสกับชุดผู้พิทักษ์คราส Lv.45 รายได้เฉลี่ยเมื่อขายทุกชิ้นให้น้ำหนักเท่ากันต่อชนิด '+ship.toFixed(2)+' เหรียญ เทียบแอ่งจันทร์สะท้อน '+moon.toFixed(2)+' เหรียญ',
 '[CSV](drops.csv) · [ข้อมูล](drops.json) · [ค่าสมดุลมอน](balance.md)'
].join('\n\n')+'\n')

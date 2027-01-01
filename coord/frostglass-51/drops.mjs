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
import {accessoryOf} from '../../packages/shared/src/data/accessories.ts'
const hints=['หลอมตราหน้าผาก','ถักซับเกราะ','ชุบคมดาบ','ขัดเกราะหน้าแข้ง','ติดหัวโล่','ตีแกนดาบ']
const materials=['เปลวเกลือในขวด','ด้ายสนพันเงา','แก่นหยาดน้ำค้าง','ผงเกลือกลีบชาด','ลูกตุ้มระฆังหนาว','โลหะแกนสุญญะ']
const trades=['เศษเกลืออำพัน','รากสนหิมะ','สะเก็ดเกลียวคลื่น','ผลึกเกลือกุหลาบ','เศษระฆังสัมฤทธิ์','เศษหินรอยแยก']
const special=['ตราหิมะอำพัน','กระดิ่งลูกสน','ลูกแก้วเหมันต์นิรันดร์']
const gear=[
 ['หมวกแผงคอเกล็ดน้ำแข็ง',{str:3,vit:4,dex:2},2,6],
 ['เกราะราชสีห์คู่',{str:3,vit:6,agi:2},4,4.8],
 ['สนับขาผลึกหิมะ',{agi:3,vit:4,dex:2,str:2},1,6],
 ['ดาบเขี้ยวหิมะ',{str:10,vit:2,dex:4},5,4.8],
 ['โล่ราชสีห์เหมันต์',{str:2,vit:7,dex:1},3,7.2]
]
const sum=a=>a.reduce((s,v)=>s+v,0)
const set={name:'ราชสีห์เหมันต์',level:45,tiers:[{count:2,bonus:{hp:50,mp:8}},{count:3,bonus:{break:175,guard:115}}]}
const names={trade:'ของขาย',material:'วัตถุดิบ',collectible:'ของสะสม',mapRare:'สมบัติแมพ',equipment:'อุปกรณ์'}
const statText=m=>Object.entries({...m.stats,...m.bonus}).map(([k,v])=>k.toUpperCase()+' +'+v).join(' · ')
const pct=p=>+(p*100).toFixed(4)+'%'
const result=mobs.map(({name,profiles},i)=>{
 const lo=profiles[0].level,hi=profiles.at(-1).level
 const list=[]
 const add=(index,name,pool,bp,sell,extra={})=>{
  const itemTypeId='draft-fg-'+index
  list.push({index,name,pool,itemTypeId,bp,price:lootPrice(itemTypeId,pool,sell),sell,...extra})
 }
 add(i+5,trades[i],'trade',4400,[13,14,14,15,15,16][i])
 add(i+11,materials[i],'material',3900,[17,18,19,19,20,21][i],{use:hints[i]})
 const t=[0,1,1,1,0,0][i]
 add(t+17,special[t],'collectible',300,[66,68][t])
 if(i===5)add(19,special[2],'mapRare',1,3200)
 gear.forEach(([title,stats,source,bp],j)=>{
  if(source!==i)return
  const id='mm-eclipse-warrior-'+j,base=RING_GEAR.find(x=>x.id===id)
  assert.equal(base.level,45)
  assert.equal(sum(Object.values(stats)),sum(Object.values(base.stats)))
  add(j,title,'equipment',bp,RING_ITEMS.find(x=>x.id===id).sell,{role:'Warrior',slot:base.slot,level:45,stats,bonus:base.bonus})
 })
 const rows=list.map(({itemTypeId,pool,bp})=>({itemTypeId,pool,chance:bp/10000,selection:'exclusive',min:1,max:1}))
 assert.ok(sum(rows.map(d=>d.chance))<=1)
 const ear=accessoryOf('acc-frost-salt')
 assert.equal(ear.mapId,'frostglass-basin-01')
 const before=dropOdds(rows.slice(),lo)
 rows.push({itemTypeId:ear.id,chance:.0001,winnerChance:.0001,selection:'spare',pool:'mapRare',min:1,max:1})
 const odds=dropOdds(rows,lo)
 for(const [id,p] of before)assert.equal(odds.get(id),p)
 assert.equal(odds.get(ear.id),.0001)
 for(const {level} of profiles)assert.deepEqual(dropOdds(rows,level),odds)
 for(const m of list)m.rate=odds.get(m.itemTypeId)
 const gearRate=sum(list.filter(m=>m.pool==='equipment').map(m=>m.rate))
 assert.ok(gearRate<=gearCapOf(lo))
 return {name,lo,hi,list,earring:{id:ear.id,name:ear.name,rate:odds.get(ear.id)},gearRate,rate:sum([...odds.values()]),value:sum(list.map(m=>m.rate*m.price))}
})
const all=result.flatMap(m=>m.list.map(x=>({...x,source:m.name}))).sort((a,b)=>a.index-b.index)
assert.deepEqual([...new Set(all.map(x=>x.index))],Array.from({length:20},(_,i)=>i))
assert.equal(all.filter(x=>x.pool==='equipment').length,5)
const avg=ns=>sum(ns)/ns.length
const moon=avg(RING_SPECIES.filter(m=>m.key.startsWith('sw-')).map(m=>sum([...dropOdds(m.drops,m.profiles[0].level)].map(([id,p])=>p*SELL_PRICES[id]))))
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
 '# G6.105 · แอ่งเกลือเหมันต์ · เสนอไอเทม 20 ชิ้น',
 '![ไอคอนของดรอป](drops.png)',
 '## ราชสีห์เหมันต์ Lv.45',
 '[ภาพลองสวม](fit/party.png) · เฉพาะ Warrior ทั้ง 5 ชิ้น แยกมือ ดาบและโล่นับเป็นหมวดอาวุธเดียวกัน',
 md(['อาชีพ','อุปกรณ์','สเตตัสฐาน','จาก','เรทสุทธิ','ขาย'],all.slice(0,5).map(x=>[x.role,x.name,statText(x),x.source,pct(x.rate),x.price])),
 'ครบ 2 หมวด HP +50 และ MP +8 ครบ 3 หมวดเพิ่มความเสียหายต่อเกจโล่ 1.75% และลดความเสียหายที่รับ 1.15% รวมขั้นก่อนหน้า ค่าตีเกจไม่เพิ่มโบนัสระหว่างสตัน ใช้เพดานเดิมของเกม',
 'เสนอความหายากตาม rollForestQuality ธรรมดา 60% ไม่มีออปชัน ดี 25% สุ่ม 1 หายาก 15% สุ่ม 2 ไม่ซ้ำตามชนิดอุปกรณ์',
 'ต่างหูผลึกเกลือหนาว Lv.45 (acc-frost-salt) ใช้รายการเดิมจากทะเบียน G7.193 เสนอ 100 ppm หรือ 0.01% จากช่องไม่ตกของทั้ง 6 ตัว แยกจากชุดและไม่นับราคาขายต่างหูในค่าเฉลี่ย ไม่มีการสร้างชิ้นซ้ำ ยังไม่เปิดดรอปจริง\n\n## ของขาย วัตถุดิบและของสะสม',
 md(['ไอเทม','ประเภท','จาก','สุทธิ','ขาย','แนวทางใช้'],all.slice(5).map(x=>[x.name,names[x.pool],x.source,pct(x.rate),x.price,x.use||'—'])),
 '## ต่อการล้มมอนหนึ่งตัว',
 md(['มอน','เลเวล','โอกาสได้ของ','มูลค่าขายเฉลี่ย'],result.map(m=>[m.name,m.lo+'–'+m.hi,pct(m.rate),m.value.toFixed(2)])),
 'สุ่มแบบเลือกได้อย่างมากหนึ่งชิ้น ใช้ dropOdds ที่ทุกเลเวลก่อนบัฟ ปาร์ตี้ และผลต่างเลเวล อุปกรณ์เทียบงบสเตตัสกับชุดผู้พิทักษ์คราส Lv.45 รายได้เฉลี่ยเมื่อขายทุกชิ้นให้น้ำหนักเท่ากันต่อชนิด '+ship.toFixed(2)+' เหรียญ เทียบสุสานเรือวิญญาณ '+moon.toFixed(2)+' เหรียญ',
 '[CSV](drops.csv) · [ข้อมูล](drops.json) · [ค่าสมดุลมอน](balance.md)'
].join('\n\n')+'\n')

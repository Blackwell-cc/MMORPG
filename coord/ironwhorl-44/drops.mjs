// G6.105 Review only. Numbered cells are zero-based indices into the two concept sheets.
// All source probabilities are basis points BEFORE the server's keep rate.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {dropOdds} from '../../packages/shared/src/rules/combat.ts'
import {lootPrice,SELL_PRICES} from '../../packages/shared/src/data/shop.ts'
import {PINE_SPECIES} from '../../packages/shared/src/data/pine-monsters.ts'
import {PINE_GEAR} from '../../packages/shared/src/data/pine-gear.ts'
import {gearCapOf} from '../../packages/shared/src/data/drop-rate.ts'
const file=f=>new URL(f,import.meta.url),read=f=>fs.readFileSync(file(f),'utf8'),save=(f,s)=>fs.writeFileSync(file(f),s)
const mobs=JSON.parse(read('profiles.json'))
const hints=['ดึงเป็นลวดเย็บแผ่นเกราะ','หล่อขอบโล่และหัวเข็มขัด','ทำข้อต่อสนับเข่า','เจียระไนหัวคทาและหัวล็อกตำรา','ตีคมดาบและโครงเกราะ','กลึงแกนหมุนกลางโล่']
const materials=['ลวดกลึงเงิน','ก้อนแร่ทองดิบ','ตะขอทองหล่อ','ผลึกมรกตแร่','แท่งเหล็กเพลิง','แกนสลักเกลียว']
const trades=['เศษเหล็กม้วน','ล้อรถแร่ผุ','ข้อโซ่ขาด','สะเก็ดหินริ้วเขียว','เศษคมดาบร้าว','เกล็ดเกราะเกลียว']
const special=['อำพันพันเหล็ก','ลูกตารอกมรกต','ทับทิมแกนเตา','แก่นเกลียวบรรพกาล']
const gear=[
 ['หมวกเกราะเพลิงขด',{str:4,vit:3,dex:1},{def:7},1,16],
 ['เกราะเตาเกลียว',{str:2,vit:7,luk:1},{def:13},5,10],
 ['สนับขาข้อหมุน',{agi:3,vit:4,dex:3},{def:7},0,14],
 ['ดาบผ่าแกนเพลิง',{str:9,agi:2,vit:2,dex:2},{atk:37},4,12],
 ['โล่ก้นหอยเหล็ก',{str:1,vit:6,dex:2},{def:24},5,16],
 ['หมวกพิธีวงมรกต',{vit:3,int:4,dex:1},{def:7},2,16],
 ['เสื้อคลุมตราเตา',{vit:6,int:2,luk:2},{def:13},3,10],
 ['กางเกงชายผ้าทอง',{agi:3,vit:3,dex:4},{def:7},1,14],
 ['คทาวงโคจรมรกต',{vit:4,int:9,dex:2},{matk:42},3,12],
 ['ตำราผนึกเกลียว',{vit:4,int:2,dex:3},{mp:60,def:8,matk:8},2,16]
]
const sum=a=>a.reduce((s,v)=>s+v,0)
const set={name:'ผู้พิทักษ์เตาเกลียว',level:40,tiers:[{count:2,bonus:{hp:30,mp:12}},{count:3,bonus:{break:225,guard:75}}]}
const names={trade:'ของขาย',material:'วัตถุดิบ',collectible:'ของสะสม',mapRare:'สมบัติแมพ',equipment:'อุปกรณ์'}
const statText=m=>Object.entries({...m.stats,...m.bonus}).map(([k,v])=>k.toUpperCase()+' +'+v).join(' · ')
const pct=p=>+(p*100).toFixed(4)+'%'
const result=mobs.map(({name,profiles},i)=>{
 const lo=profiles[0].level,hi=profiles.at(-1).level
 const list=[]
 const add=(index,name,pool,bp,sell,extra={})=>{
  const itemTypeId='draft-iq-'+index
  list.push({index,name,pool,itemTypeId,bp,price:lootPrice(itemTypeId,pool,sell),sell,...extra})
 }
 add(i,trades[i],'trade',4400,[12,12,12,13,14,15][i])
 add(i+6,materials[i],'material',3900,[17,18,18,19,19,20][i],{use:hints[i]})
 const t=[0,0,1,2,2,2][i]
 add(t+12,special[t],'collectible',300,[54,59,66][t])
 if(i===5)add(15,special[3],'mapRare',1,2700)
 gear.forEach(([title,stats,bonus,source,bp],j)=>{
  if(source!==i)return
  const role=j<5?'Warrior':'Cleric',base=PINE_GEAR.find(x=>x.id==='bp-'+role.toLowerCase()+'-'+j%5)
  assert.equal(base.level,40)
  assert.equal(sum(Object.values(stats)),sum(Object.values(base.stats)))
  assert.deepEqual(bonus,base.bonus)
  add(16+j,title,'equipment',bp,[740,940,780,1140,940][j%5],{role:j>=8?'Cleric / Mage':role,slot:base.slot,level:40,stats,bonus})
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
assert.deepEqual([...new Set(all.map(x=>x.index))],Array.from({length:26},(_,i)=>i))
assert.equal(all.filter(x=>x.pool==='equipment').length,10)
const avg=ns=>sum(ns)/ns.length
const pine=avg(PINE_SPECIES.map(m=>sum([...dropOdds(m.drops,m.profiles[0].level)].map(([id,p])=>p*SELL_PRICES[id]))))
const mine=avg(result.map(m=>m.value))
console.table(result.map(({name,gearRate,rate,value})=>[name,pct(gearRate),pct(rate),value.toFixed(3)]))
console.log({mine,pine,ratio:mine/pine})
assert.ok(Math.abs(mine/pine-1)<.05)
const rows=all.map(m=>[m.source,m.name,names[m.pool],m.role||'',m.slot||'',m.level||'',m.bp,pct(m.rate),m.price,m.use||statText(m)])
const cols=['มอนสเตอร์','ชื่อ','ประเภท','อาชีพ','ช่อง','Lv. สวม','ก่อนปรับ (ต่อ 10000)','สุทธิ','ขาย','ค่าสเตตัส / เสนอใช้คราฟต์']
save('drops.csv','\ufeff'+[cols,...rows].map(row=>row.map(x=>'"'+x+'"').join(',')).join('\r\n')+'\r\n')
save('drops.json',JSON.stringify({status:'proposal',set,result},null,2)+'\n')
const template=read('drops-template.html')
save('drops.html',template.replace('%%DATA%%',JSON.stringify({result,all,gear:all.filter(x=>x.index>=16),mine,pine,names,set})))
const md=(h,data)=>[h,h.map(()=>'---'),...data].map(r=>'| '+r.join(' | ')+' |').join('\n')
save('drops.md',[
 '# G6.105 · เหมืองเกลียวเหล็ก · เสนอของดรอป 26 ชิ้น',
 'ภาพ สเตตัส และพาสซีฟมอนสเตอร์ผ่านแล้ว เจ้าของรับไอเทมทั้งหมดแล้ว · [ตรวจชุดสวม](fit/README.md) · [ดูแยกตามตัว](drops-review.png) · [CSV](drops.csv) · [ข้อมูล](drops.json)',
 '![อุปกรณ์](gear.png)',
 '## ผู้พิทักษ์เตาเกลียว Lv.40 · Warrior กับ Cleric',
 md(['อาชีพ','อุปกรณ์','สเตตัสฐาน','จาก','เรทสุทธิ','ขาย'],all.slice(-10).map(x=>[x.role,x.name,statText(x),x.source,pct(x.rate),x.price])),
 'เสนอให้ใช้หนึ่งครอบครัวเซ็ตตามระบบเดิม หมวก เสื้อ กางเกงประจำอาชีพ มือหลักและมือรองสวมแยกกัน คทาและตำราให้ Mage ใช้ด้วย นับสองมือรวมเป็นหมวดเดียว จึงใช้คทาคู่ตำราอย่างเดียวเพื่อเปิดโบนัสไม่ได้',
 '2 หมวด HP +30 และ MP +12 · 3 หมวดเพิ่มดาเมจต่อโล่มอนสเตอร์ 2.25% และลดดาเมจที่รับ 0.75% ได้ขั้นก่อนหน้าด้วย ไม่ซ้อนกับโบนัสเซ็ตอื่น รวมออปชันแล้วใช้เพดานเดิม',
 'หลังดรอป เสนอใช้ rollForestQuality ธรรมดา 60% ไม่มีออปชัน · ดี 25% สุ่ม 1 · หายาก 15% สุ่ม 2 ไม่ซ้ำ ตามช่องและตัวคูณ Lv.40 เดิม ค่าสเตตัสรวมต่อชิ้นก่อนสุ่มและค่าโบนัสฐานตรวจเทียบผู้เฝ้าระฆังสนแล้ว',
 '## ของขาย วัตถุดิบ และของสะสม',
 '![ของขายกับวัตถุดิบ](loot.png)',
 md(['จาก','ไอเทม','ประเภท','เรทสุทธิ','ขาย','แนวทางคราฟต์'],all.filter(x=>x.index<16).map(x=>[x.source,x.name,names[x.pool],pct(x.rate),x.price,x.use||'—'])),
 '## ผลจำลองต่อการล้มหนึ่งตัว',
 md(['มอนสเตอร์','Lv.','รวมอุปกรณ์','ได้ของใดก็ได้','ไม่ได้ของ','มูลค่าขายเฉลี่ย'],result.map(m=>[m.name,m.lo+'–'+m.hi,pct(m.gearRate),pct(m.rate),pct(1-m.rate),m.value.toFixed(2)])),
 'ใช้ dropOdds และ lootPrice ของเกม แถว exclusive ออกได้สูงสุด 1 ชิ้นต่อการสุ่มปกติ ไม่รวมโบนัสอื่น เรทใน CSV ก่อนปรับเป็นจำนวนต่อ 10,000 ของขายและวัตถุดิบคูณ 0.43 ราคาฐานคูณ 2.3 แล้วปัด อุปกรณ์คูณ 0.5 และเช็กเพดาน 1/220 ของสะสมกับสมบัติคงเดิม',
 'สมมติขายทุกชิ้นและล่าแต่ละชนิดเท่ากัน เฉลี่ย '+mine.toFixed(2)+' เหรียญต่อตัว เทียบหุบสนระฆังเก่า '+pine.toFixed(2)+' เหรียญ ไม่รวมความต่างของเวลาฆ่าหรือความหนาแน่นมอนสเตอร์ ไม่มีการตั้งสูตรคราฟต์หรือเพิ่มไอเทมในเซิร์ฟเวอร์',
 'ตรวจซ้ำด้วย Node 24 รัน node coord/ironwhorl-44/drops.mjs จากรากคลัง รหัส draft ใช้ในเอกสารเท่านั้น'
].join('\n\n')+'\n')

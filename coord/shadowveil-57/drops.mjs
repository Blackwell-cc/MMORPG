import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {dropOdds,rollDrops} from '../../packages/shared/src/rules/combat.ts'
import {gearCapOf} from '../../packages/shared/src/data/drop-rate.ts'
import {lootPrice} from '../../packages/shared/src/data/shop.ts'
import {ACCESSORY_GRADES,ACCESSORY_ROWS} from '../../packages/shared/src/data/accessories.generated.ts'

const file=f=>new URL(f,import.meta.url)
const bracelet=ACCESSORY_ROWS.find(x=>x.id==='acc-shadow-veil')
const reg=JSON.parse(readFileSync(file('../../data/Item/accessories-v1/catalog.json'))).items.find(x=>x.id===bracelet.id)
assert.equal(reg.level,50)
assert.equal(reg.dropPpm,100)
assert.deepEqual(ACCESSORY_GRADES.map(g=>g.weight),[59,25,11,3,2])
const names=['โคมกลืนแสง','ซุ้มศิลาเขมือบ','แพรคมธาร','ปมหนามเหมยราตรี','เงาอีกฟาก','ศาลาพันเขี้ยว']
const sizes=[62,86,82,88,96,108] // percent of Warrior height; keep the original aspect ratio
const levels=[[45,47],[47,49],[49,51],[50,53],[52,55],[54,57]]
const list=[
 ['กระดาษโคมขาด','ไส้ไฟในคนโท','เคลือบคมมีด',14,18],
 ['เศษศิลาตาเดียว','หยกอักขระ','ฝังหัวเข็มขัด',15,19],
 ['ชายแพรสนธยา','หลอดไหมธารเงา','ทอผ้าปิดหน้า',16,20],
 ['กิ่งหนามดอกเหมย','ยางเหมยเลือด','ย้อมสายรัดเกราะ',17,21],
 ['เศษกระจกจ้องมอง','แท่งผลึกเงาคู่','หลอมใบมีด',19,23],
 ['กระเบื้องชายคาทอง','แก่นเตาชายคา','ชุบเกราะไหล่',21,26]
]
// New common loot by monster. Split price budgets to keep expected common resale close to V1.
const extra=[
 ['โคมพู่รุ่ย','ด้ายไส้โคมทอง','ถักสายรัดข้อมือ',11,15],
 ['เขี้ยวศิลาตะไคร่','แร่รากหยก','หลอมแผ่นรองเกราะ',12,15],
 ['ซีกหน้ากากลายคราม','มุกธารใส','เคลือบด้ายไหม',13,17],
 ['ตะขอหนามชาด','เถาเหมยถัก','ร้อยสนับขา',14,17],
 ['กรอบกระจกบิ่น','ผงเงาสะท้อน','ขัดผิวใบมีด',15,18],
 ['เสาแดงหัก','โลหะเพลิงชาด','ตีหัวเข็มขัด',17,21]
]
const make=(id,name,pool,bp,value,icon)=>({id:'draft-shadowveil-'+id,name,pool,bp,price:lootPrice('draft-shadowveil-'+id,pool,value),icon})
const gear=[
 ['ผ้าปิดหน้าเขี้ยวหยก','head',2,8,935,{agi:5,dex:3,luk:2,def:9}],
 ['เสื้อเกราะอสรพิษม่านเงา','body',5,6,1177,{agi:4,vit:6,dex:1,luk:1,def:17}],
 ['สนับขาหนามราตรี','legs',3,8,979,{agi:5,vit:3,dex:3,luk:1,def:9}],
 ['มีดเขี้ยวกระจก · มือหลัก','right-hand',4,5,1430,{agi:8,luk:1,atk:30}],
 ['มีดเขี้ยวกระจก · มือรอง','left-hand',5,6,1177,{vit:2,luk:4,def:19}]
].map(([name,slot,source,bp,price,stats],i)=>({...make(slot,name,'equipment',bp,price,Math.min(i,3)),source,slot,stats,level:50,tier:2,job:'Shadow Fang'}))
const acc={...bracelet,pool:'mapRare',bp:reg.dropPpm/100,price:null,slot:reg.slot,icon:'acc-shadow-veil',setId:'draft-mirrorfang'}
const tiers=[{count:4,hp:45,mp:10},{count:5,crit:120,break:150},{count:6,damage:80,crit:30}]
const pct=x=>+(x*100).toFixed(5)+'%'
const stats=g=>Object.entries(g.stats).map(([k,v])=>k.toUpperCase()+' +'+v).join(' · ')
const groups=names.map((name,i)=>{
 const [lo,hi]=levels[i], [a,b,use,v,u]=list[i]
 const trade=make('trade-'+i,a,'trade',2700,v,4+i),mat={...make('mat-'+i,b,'material',2500,u,10+i),use}
 const [t2,m2,purpose,priceT,priceM]=extra[i]
 const moreTrade=make('trade-b-'+i,t2,'trade',2000,priceT,16+i)
 const moreMat={...make('mat-b-'+i,m2,'material',1800,priceM,22+i),use:purpose}
 const variants=[]
 for(let lv=lo;lv<=hi;lv++){
   const items=[trade,mat,moreTrade,moreMat,...(lv>=50?[...gear.filter(g=>g.source===i),acc]:[])]
   const table=items.map(({id,pool,bp})=>({itemTypeId:id,pool,chance:bp/10000,min:1,max:1,selection:'exclusive'}))
   const odds=dropOdds(table,lv)
   const rows=items.map(g=>({...g,rate:odds.get(g.id)}))
   const common=rows.filter(g=>g.pool==='trade'||g.pool==='material')
   assert.equal(common.length,4)
   assert.ok(Math.abs(common.reduce((v,g)=>v+g.rate,0)-.387)<1e-8)
   const v1=trade.price*.1892+mat.price*.1677
   const expected=common.reduce((v,g)=>v+g.rate*g.price,0)
   assert.ok(Math.abs(expected/v1-1)<.04)
   assert.ok(rows.every(g=>g.rate>0&&(!g.level||lv>=g.level)))
   assert.equal(rows.some(g=>g.id===acc.id),lv>=50)
   assert.equal(odds.get(acc.id),lv>=50?.0001:undefined)
   assert.ok(rows.slice(4).reduce((v,g)=>v+g.rate,0)<=gearCapOf(lv))
   assert.ok(rows.filter(g=>g.tier).every(g=>g.rate===g.bp/20000&&g.rate>.0001))
   if(variants.length&&variants.at(-1).rows.length===rows.length){assert.deepEqual(variants.at(-1).rows,rows);variants.at(-1).hi=lv}
   else variants.push({lo:lv,hi:lv,rows,table})
 }
 return {name,lo,hi,scalePct:sizes[i],variants}
})
const tests=[]
for(const group of groups)for(const v of group.variants){
 const n=1000000,counts={}
 let seed=0xe03ade+v.lo*31+v.hi
 const rng=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return(seed>>>0)/4294967296}
 for(let i=0;i<n;i++){
   const d=rollDrops(v.table,rng,v.lo)
   assert.ok(d.length<=1)
   if(d.length){const k=d[0].itemTypeId;assert.ok(v.rows.some(g=>g.id===k));counts[k]=(counts[k]||0)+1}
 }
 for(const {id,rate} of v.rows)assert.ok(Math.abs((counts[id]||0)-n*rate)<6*Math.sqrt(n*rate*(1-rate))+2)
 tests.push({name:group.name,lo:v.lo,hi:v.hi,n,counts})
}
const slots=[...gear,acc]
assert.equal(new Set(slots.map(g=>g.slot)).size,6)
for(let m=0;m<64;m++){
 const count=slots.filter((_,i)=>m&(1<<i)).length
 assert.equal(tiers.filter(t=>count>=t.count).length,Math.max(0,count-3))
}
assert.equal(tests.length,7)
const unique=new Set(groups.flatMap(g=>g.variants.flatMap(v=>v.rows.map(x=>x.name))))
assert.equal(unique.size,30)
assert.equal(groups.reduce((a,g)=>a+g.hi-g.lo+1,0),21)
console.log(groups.map(g=>{const [a,b,c,d]=g.variants[0].rows;return [g.name,(a.price*.1892+b.price*.1677).toFixed(3),[a,b,c,d].reduce((s,g)=>s+g.price*g.rate,0).toFixed(3)]}))
writeFileSync(file('drops.json'),JSON.stringify({status:'proposal',gear,tiers,grades:ACCESSORY_GRADES,groups,tests},null,2)+'\n')
const md=(head,rows)=>[head,head.map(()=>'---'),...rows].map(r=>'| '+r.join(' | ')+' |').join('\n')
writeFileSync(file('drops.md'),[
 '# E-03 · ข้อเสนอดรอปศาลาม่านเงา',
 'โอกาสสุทธิต่อการล้มหนึ่งตัวก่อนบัฟ ใช้กติกา dropOdds และ rollDrops ในเกม ได้สูงสุดหนึ่งชิ้น ราคาขายเป็นเหรียญต่อชิ้น การใช้วัตถุดิบเป็นแนวทางคราฟต์ ยังไม่มีสูตรในเกม',
 'ของทั่วไป 24 ชนิด มอนแต่ละตัวมีของขาย 2 และวัตถุดิบ 2 โอกาสรวม 38.70% จากเดิม 35.69% ไอเทมอุปกรณ์และกำไลยังคงเรทเดิม',
 md(['ชนิด','ของขายเดิม','ของขายเพิ่ม','วัตถุดิบเดิม','วัตถุดิบเพิ่ม'],groups.map(g=>{const [a,b,c,d]=g.variants[0].rows;return [g.name+' '+g.lo+'–'+g.hi,...[a,c,b,d].map(x=>x.name+' · '+x.price+' เหรียญ · '+pct(x.rate)+(x.use?' · '+x.use:''))]})),
 '![ไอคอนและเรท](loot.png)',
 '## เขี้ยวกระจกทมิฬ Lv.50 · Shadow Fang คลาส 2 เท่านั้น',
 'ไอเทม 5 ชิ้นล็อกสายตาม G7.196 ใช้มีดแบบเดียวแยกมือคนละชิ้น ผู้เล่นคลาส 1 และ Gale Dancer ไม่สวมของเฉพาะสายชุดนี้ กำไลใช้ได้ทุกสาย Lv.50 ขึ้นไป',
 md(['ชิ้น','สเตตัส','มอนต้นทาง','เรท','ขาย'],gear.map(g=>[g.name,stats(g),names[g.source]+' Lv.'+Math.max(50,levels[g.source][0])+'–'+levels[g.source][1],pct(g.bp/20000),g.price])),
 'กำไลม่านเงาเดิม acc-shadow-veil · AGI +5 DEX +3 LUK +4 HP +85 MP +52 · สีส้มคริติคอลเพิ่ม 0.80% · 0.01% จากทุกตัว Lv.50–57 ใน E-03 เท่านั้น รวมแพรคมธาร 50–51 ยกเว้น 49 เสนอเชื่อมเซ็ต 6 ชิ้นโดยคงระดับและเรทเดิม ทะเบียนปัจจุบันยังไม่มี setId',
 'โบนัสสะสม 4 ชิ้น HP +45 MP +10 · 5 ชิ้น โอกาสคริติคอล +1.20% ทำลายเกจโล่ +1.50% · 6 ชิ้น ดาเมจ +0.80% โอกาสคริติคอลเพิ่มอีก 0.30% รวม 1.50% จากเซ็ตก่อนเพดาน นับมีดคนละมือแยกกัน',
 'เกรดเมื่อดรอปอุปกรณ์ ขาว 59% เขียว 25% ฟ้า 11% ม่วง 3% ส้ม 2% สุ่มออปชันไม่ซ้ำ 0/1/2/3/3 ตามลำดับ ตามแนว E-05',
 '## ตรวจเรท',
 md(['มอน','เลเวล','โอกาสได้ของรวม','อุปกรณ์และกำไล'],groups.flatMap(g=>g.variants.map(v=>[g.name,v.lo===v.hi?v.lo:v.lo+'–'+v.hi,pct(v.rows.reduce((s,x)=>s+x.rate,0)),v.rows.slice(4).map(x=>x.name+' '+pct(x.rate)).join(' / ')||'—']))),
 'ทดสอบ 7 ตาราง ตารางละล้านครั้ง และตรวจสิทธิ์ตามระดับ 21 โปรไฟล์ ค่าสเตตัสอิงงบ Gale Dancer Lv.50 กับผู้พิทักษ์คราส Lv.45 รอทดสอบสมดุลคลาส 2 G4.58 ก่อนเปิดจริง [ข้อมูลและผลสุ่ม](drops.json) · [ภาพสวม](fit/party.png)\n'
].join('\n\n'))
console.log(tests.map(t=>[t.name,t.lo,t.hi,t.counts[acc.id]]))

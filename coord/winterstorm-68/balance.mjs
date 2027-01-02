// G6.80 · E-01 design only. Run from the root with Node 24.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {RING_TYPES} from '../../packages/shared/src/data/moon-storm.ts'
import {SHIELD_FLOW,higherMonsterDamagePct} from '../../packages/shared/src/data/group-combat.ts'
import {levelBreak,applyShieldHit,BREAK_CAP_PCT} from '../../packages/shared/src/rules/monster-shield.ts'
import {jobExpFromBaseExp} from '../../packages/shared/src/rules/growth.ts'
import {MAX_LEVEL,expAfterLevelGap} from '../../packages/shared/src/data/progression.ts'
import {monsterArmorFactor} from '../../packages/shared/src/rules/novice.ts'
import {ELEMENT_NAME,weakTo} from '../../packages/shared/src/rules/elements.ts'
const file=f=>new URL(f,import.meta.url)
const read=f=>JSON.parse(readFileSync(file(f),'utf8'))
const write=(f,s)=>writeFileSync(file(f),s)
const roster=read('../ring-two-roster/snapshot.json')
const area=roster.maps.find(m=>m.id==='winterstorm-pass-01')
const ring=read('../../data/Item/accessories-v1/catalog.json')
const jewel=ring.items.find(i=>i.id==='acc-winter-vortex')
assert.equal(jewel.mapId,area.id)
assert.equal(jewel.level,60)
assert.equal(jewel.dropPpm,100)
assert.equal(MAX_LEVEL,50)
assert.equal(higherMonsterDamagePct(50,55),34)
assert.equal(higherMonsterDamagePct(50,56),25)
const mobs=[
 {key:'petal',element:'wind',hp:.94,shield:.89,power:.98,period:3200,windup:530,reach:110,
  passive:'เคียววกกลับ',description:'ฟันเฉียง 60% แล้วกวาดกลับในแนวเดิมอีก 40% หลัง 0.35 วิ ก้าวข้ามแนวฟันเพื่อหลบฮิตหลังได้',parts:[60,40],gap:350},
 {key:'pine',element:'plant',hp:1.02,shield:1.04,power:.97,period:3930,windup:710,reach:128,
  passive:'รากยึดหิมะ',description:'ขณะง้างถ้ามีโล่ รากยึดพื้นลดระยะที่ถูกผลักครึ่งหนึ่ง แต่หันตามผู้เล่นไม่ได้ เดินอ้อมด้านข้างหรือทุบโล่เพื่อตัดจังหวะ',pushScale:.5},
 {key:'maw',element:'water',hp:.98,shield:1.03,power:1,period:4190,windup:800,reach:98,
  passive:'กัดลื่นไถล',description:'ถ้ากัดพลาดจะไถลเลยจุดเดิม 55 หน่วยแล้วชะงัก 0.65 วิ เปิดช่องให้สวน หยุดเมื่อเจอสิ่งกีดขวางและไม่ทำดาเมจระหว่างไถล',slide:55,recovery:650},
 {key:'cloud',element:'wind',hp:.94,shield:.91,power:.99,period:3670,windup:760,reach:215,
  passive:'เขาคู่ชักสายฟ้า',description:'ทุกการโจมตีครั้งที่ 3 ที่โดน จะส่งกระแสไปหาอีกหนึ่งเป้าหมายในระยะ 90 หน่วยหลัง 0.4 วิ ดาเมจ 30% ของฮิตแรก ไม่ย้อนเข้าคนเดิม แยกยืนเพื่อตัดสายได้',every:3,chainPct:30,chainRadius:90,gap:400},
 {key:'crag',element:'earth',hp:1.06,shield:1.1,power:.96,period:4610,windup:970,reach:140,
  passive:'สันผาปริ',description:'หมัดแรกลงด้านหน้า 70% แล้วสะเทือนพื้นเป็นแนวต่อออกไป 30% หลัง 0.55 วิ มีพื้นที่ซ้อนเฉพาะขอบหมัด ถอยเฉียงออกข้างเพื่อหลบทั้งสองจังหวะ',parts:[70,30],gap:550},
 {key:'naga',element:'water',hp:1.04,shield:1.03,power:1.03,period:4330,windup:820,reach:172,
  passive:'เกล็ดสวนลม',description:'เมื่อ HP เหลือครึ่งหนึ่ง ครั้งถัดไปที่เริ่มง้างจะเปลี่ยนจากกัดตรงเป็นกวาดหางครึ่งวงหน้าสลับกัดทุกครั้ง ดาเมจเท่าเดิม ไม่เพิ่มความถี่ อ้อมหลังช่วงชูหงอน',threshold:50,arc:180}
]
const gear=[
 ['พรานม่านหิมะ','Nightstalker',55,0,'ฮู้ดม่านเหมย',400],
 ['พรานม่านหิมะ','Nightstalker',55,0,'ซองลูกดอกเคียวคู่',300],
 ['พรานม่านหิมะ','Nightstalker',55,1,'เกราะหนังสนบิด',300],
 ['พรานม่านหิมะ','Nightstalker',55,1,'หน้าไม้รากขย้ำ',250],
 ['พรานม่านหิมะ','Nightstalker',55,2,'สนับขาคมไถล',400],
 ['เพลิงใต้ธาร','Frostfire Mage',60,3,'หมวกผลึกเพลิงเย็น',400],
 ['เพลิงใต้ธาร','Frostfire Mage',60,3,'ตำราเมฆาสองฤดู',300],
 ['เพลิงใต้ธาร','Frostfire Mage',60,4,'สนับขาสันผาเยือก',400],
 ['เพลิงใต้ธาร','Frostfire Mage',60,4,'เสื้อคลุมเพลิงใต้ธาร',300],
 ['เพลิงใต้ธาร','Frostfire Mage',60,5,'คทานาคเพลิงเหมันต์',250]
].map(([set,branch,level,source,name,ppm])=>({set,branch,level,source,name,ppm}))
const ref=lv=>{
 const peers=RING_TYPES.filter(t=>t.level===lv&&t.codexKey.startsWith('sv-'))
 const avg=f=>peers.reduce((n,m)=>n+f(m),0)/peers.length
 if(lv<=57){
  assert(peers.length)
  return {hp:avg(m=>m.maxHp),shield:avg(m=>m.shield.max),dps:avg(m=>{
   const a=m.attackCycle[0].move
   // Hall pillars cannot hit the same target twice.
   return a.beats[0].damage*1000/a.cooldownMs
  }),source:'E-03'}
 }
 const n=lv-58
 return {hp:4500+115*n,shield:1270+30*n,dps:45.7+.95*n,source:lv===58?'S-01 baseline':'estimate'}
}
function trial(p,damage,interval,player=p.level){
 let state={hp:p.hp,shield:p.shield,stunUntil:0},reset=Infinity,first=0,breaks=0
 const scaled=Math.max(1,Math.floor(damage*monsterArmorFactor(p.level,0,p.armor)*higherMonsterDamagePct(player,p.level)/100))
 for(let hits=1;hits<1000;hits++){
  const now=(hits-1)*interval
  if(now>=reset){state.shield=p.shield;reset=Infinity}
  const h=applyShieldHit(state,{max:p.shield,...levelBreak(p.level)},scaled,now)
  if(h.broke&&!h.killed){
   assert.equal(h.bonusPct,0)
   first ||= hits;breaks++
   reset=h.stunUntil+SHIELD_FLOW.refillAfterStunMs
  }
  if(h.killed)return {hits,seconds:now/1000,first,breaks}
  state={hp:h.hpAfter,shield:h.shieldAfter,stunUntil:h.stunUntil}
 }
 throw Error('simulation did not end')
}
const rows=[]
for(const [i,m] of mobs.entries()){
 const [name,start,end]=area.species[i]
 Object.assign(m,{name,start,end,weak:weakTo(m.element)})
 for(let level=start;level<=end;level++){
  const a=ref(level),hit=Math.round(a.dps*m.power*m.period/1000)
  const lead=Math.round(hit*(m.parts?.[0]??100)/100)
  const exp=Math.round(210+5.5*(level-49)),job=jobExpFromBaseExp(exp)
  const p={key:m.key,name,level,hp:Math.round(a.hp*m.hp/5)*5,armor:level,shield:Math.round(a.shield*m.shield/5)*5,
    hit,parts:m.parts?[lead,hit-lead]:[hit],chain:m.chainPct?Math.round(hit*m.chainPct/100):0,
    dps:hit*1000/m.period,exp,job,net:expAfterLevelGap(exp,level,level),netJob:expAfterLevelGap(job,level,level),
    ...levelBreak(level),baseline:a}
  p.trials=[[100,500],[160,550],[245,700]].map(([d,t])=>trial(p,d,t))
  p.atCap=trial(p,160,550,MAX_LEVEL)
  p.drops=gear.filter(x=>x.source===i&&x.level<=level).map(({name,ppm})=>({name,ppm}))
  if(level>=jewel.level)p.drops.push({name:jewel.name,ppm:jewel.dropPpm})
  assert(p.drops.length&&p.drops.length<=3&&p.drops.reduce((s,x)=>s+x.ppm,0)<=800)
  assert.equal(p.parts.reduce((s,x)=>s+x),hit)
  assert(p.trials.every(x=>x.first>0&&x.first<x.hits))
  const sumDps=(hit+p.chain/(m.every??1))*1000/m.period
  assert(Math.abs(p.dps/a.dps-1)<.05&&sumDps/a.dps<1.1)
  assert(p.bonusPct<=15&&p.stunMs<=518&&p.stunMs>=400)
  if(level>start)for(const k of ['hp','shield','hit','exp'])assert(p[k]>rows.at(-1)[k])
  const broken={hp:10000,shield:0,stunUntil:p.stunMs},def={max:p.shield,stunMs:p.stunMs,bonusPct:99}
  assert.equal(applyShieldHit(broken,def,100,p.stunMs-1).bonusPct,BREAK_CAP_PCT)
  assert.equal(applyShieldHit(broken,def,100,p.stunMs).bonusPct,0)
  rows.push(p)
 }
}
assert.deepEqual([...new Set(rows.map(p=>p.level))],Array.from({length:14},(_,i)=>i+55))
for(const x of gear)assert(rows.some(p=>p.drops.some(d=>d.name===x.name)))
assert.equal(new Set(gear.map(x=>x.branch)).size,2)
assert.equal(rows.length,21)
for(const p of rows){
  assert.equal(p.drops.some(x=>x.name===jewel.name),p.level>=60)
  assert.equal(p.bonusPct,14)
  for(const g of gear)assert.equal(p.drops.some(x=>x.name===g.name),mobs[g.source].key===p.key && p.level>=g.level)
}
assert.equal(BREAK_CAP_PCT,30)
assert.equal(SHIELD_FLOW.splitPct,65)
assert.equal(SHIELD_FLOW.refillAfterStunMs,5000)
write('balance.json',JSON.stringify({status:'proposal',reference:roster.release,map:area.id,mobs,gear,ring:jewel,rows},null,2)+'\n')
console.log(rows.length,'profiles',rows.map(x=>[x.level,x.hp,x.shield,x.hit,x.exp,x.trials[1].seconds]))

const pct=ppm=>(ppm/10000).toFixed(3).replace(/0+$/,'')+'%'
const table=(head,arr)=>[head,head.map(()=> '---'),...arr].map(t=>'| '+t.join(' | ')+' |').join('\n')
const rowsFor=m=>rows.filter(p=>p.key===m.key)
const headings=['มอนสเตอร์','Lv.','HP','DEF/MDEF','Shield','ดาเมจ/รอบ','EXP','Job','EXP สุทธิ','Job สุทธิ','สตัน ms','เพิ่มดาเมจ','DPS','แตกฮิตที่','ล้ม (วิ)']
const values=p=>[p.name,p.level,p.hp,p.armor,p.shield,p.hit,p.exp,p.job,p.net,p.netJob,p.stunMs,p.bonusPct+'%',p.dps.toFixed(1),p.trials[1].first,p.trials[1].seconds]
const drops=p=>p.drops.map(d=>d.name+' '+pct(d.ppm)).join(' · ')
const csv=[headings.concat('ธาตุ','แยกฮิต','โบนัสไฟฟ้าเป้าที่สอง','ง้าง ms','รอบ ms','ผู้เล่น Lv.50 (วิ)','ไอเทมและโอกาสต่อการล่า'),
 ...rows.map(p=>{const m=mobs.find(m=>m.key===p.key);return values(p).concat(ELEMENT_NAME[m.element],p.parts.join(' + '),p.chain,m.windup,m.period,p.atCap.seconds,drops(p))})]
write('balance.csv','\uFEFF'+csv.map(row=>row.map(a=>JSON.stringify(a)).join(',')).join('\r\n')+'\r\n')
const rules='เกจรับดาเมจ 65% และ HP รับ 35% ส่วนที่เกินเกจเข้า HP ทันที ฮิตที่ทำให้แตกยังไม่ได้โบนัส ฮิตที่ตามทันช่วงสตันได้เพิ่ม 14% เพดานรวม 30% เกจกลับเต็มหลังหายสตัน 5 วินาที การแตกตัดฮิตที่ยังไม่ออกและล้างท่าค้าง'
const trialText='จำลองโจมตีเป้าหมายเดี่ยวต่อเนื่อง ดาเมจ 160 ทุก 0.55 วินาที เริ่มที่วินาที 0 ไม่คิดคริ ธาตุ บัฟ การหลบ การเดิน หรือเวลารอเกิดใหม่ ความเร็วนี้ช้ากว่าช่วงสตัน จึงไม่ได้โบนัสจากฮิตถัดไปตามปกติ สกิลที่ตีซ้ำเร็วพอจึงใช้ประโยชน์ได้'
const warning='เพดานปัจจุบัน Lv.50 ผู้เล่น Lv.50 ทำดาเมจได้ 34% ที่ Lv.55 และ 25% ที่ Lv.56 ขึ้นไปตามกฎต่างเลเวล จึงควรทดสอบกับตัวละครคลาส 2 จริงตาม G4.58 ก่อนเปิดพื้นที่'
const doc=[
 '# ช่องผาพายุเหมันต์ E-01 · Lv.55–68',
 'G6.80 → G4.58 / G7.196 · [ภาพที่รับแล้ว](concept-v1.png) · [ตารางสำหรับ Excel](balance.csv) · [ข้อมูลคำนวณ](balance.json) · [เปิดหน้าตรวจในเครื่อง](review.html)',
 'ภาพและช่วงเลเวลผ่านแล้ว ค่าสู้ พาสซีฟ และของดรอปเป็นข้อเสนอ 21 โปรไฟล์ ยังไม่เปิดใช้ในเกม',
 '## ค่าต่อระดับ',
 'DEF และ MDEF เท่ากับเลเวลตามสูตรเกม ดาเมจรวมทุกฮิตที่โดนเป้าเดียวได้ก่อนหักเกราะ EXP กับ Job เป็นค่าฐาน คอลัมน์สุทธิใช้ตัวคูณล่าปัจจุบันเมื่อเลเวลเท่ากันก่อนจำกัดเพดานตัวละคร',
 table(headings,rows.map(values)),
 rules,trialText,warning,
 '## ท่าและพาสซีฟ',
 'ธาตุในตารางใช้ธาตุรับความเสียหายที่เกมรองรับ น้ำแข็งใช้ธาตุน้ำ เมฆพายุใช้ลม การโจมตีแต่ละครั้งล็อกทิศตอนเริ่มง้าง นับรอบจากเริ่มท่าถึงเริ่มครั้งถัดไป',
 ...mobs.map(m=>'### '+m.name+' · '+m.passive+'\n\n'+ELEMENT_NAME[m.element]+' · แพ้'+m.weak.map(k=>ELEMENT_NAME[k]).join('/')+' · ระยะ '+m.reach+' · ง้าง '+m.windup+' ms · รอบ '+m.period+' ms\n\n'+m.description),
 '## แหล่งดรอปคลาส 2 ที่เสนอ',
 'กำหนดสิทธิ์เฉพาะสายตาม [G7.196](../class2-weapons/equip-rules.md) คทาและตำราชุดนี้เสนอเป็นของประจำสาย จึงไม่เปิดให้สายที่ใช้คทากลาง หน้าไม้แยกจากธนูและใช้ซองลูกดอกที่หลัง ทุกชิ้นแยกช่องสวม ผู้เล่นคลาสแรกไม่มีสิทธิ์สวมแม้เลเวลถึง',
 table(['ชุด','สาย','Lv. สวม','ชิ้น','มอนต้นทาง','Lv. ดรอป','เรทสุทธิ'],gear.map(g=>{const m=mobs[g.source];return [g.set,g.branch,g.level,g.name,m.name,Math.max(g.level,m.start)+'–'+m.end,pct(g.ppm)]})),
 'ใช้แหวนวังวนเหมันต์เดิม acc-winter-vortex Lv.60 ทุกอาชีพ เสนอให้มอนในพื้นที่ตั้งแต่ Lv.60 ดรอป 0.01% ตามทะเบียน จึงมีแหล่งดรอปเฉพาะ 4 ชนิดท้าย ปากเหวน้ำแข็ง Lv.59 ยังไม่ดรอปแหวน สถานะ future-map ไม่มี setId · STR INT LUK อย่างละ 5 HP 100 MP 65 สีส้มเพิ่มพลังทำลายเกจ 1.45%',
 'เรทก่อนบัฟต่อการล่าหนึ่งตัว เลือกของรางวัลสูงสุดหนึ่งชิ้น อุปกรณ์และแหวนรวมสูงสุด 0.08% ก่อนรวมของทั่วไป เสนอเกรดขาว/เขียว/ฟ้า/ม่วง/ส้ม 59/25/11/3/2% ตาม E-03 ดรอปแหวนสีส้มสุทธิ 0.0002% ยังไม่จองรหัสใหม่ ภาพไอเทม ออปชัน โบนัสชุด และของขายกับวัตถุดิบเป็นขั้นต่อไป',
 '## เกณฑ์ตรวจ',
 'อิง '+roster.release+' · Lv.55–57 ใช้ค่าเฉลี่ยต่อชนิดจาก E-03 รวมดาเมจเสาศาลาได้เพียงครั้งเดียวต่อผู้เล่น Lv.58 ใช้ฐาน S-01 4,500 HP โล่ 1,270 และ 45.7 ดาเมจต่อวินาที Lv.59–68 ประมาณโดยเพิ่ม 115 HP โล่ 30 และ 0.95 ดาเมจต่อวินาทีต่อระดับก่อนปรับรายชนิด EXP ตาม E-03 ปัด 210 + 5.5 × (Lv. − 49) และ Job ใช้สูตรกลาง',
 'ประเมินแรงกดดันจากดาเมจหารด้วยรอบโจมตีต่อเป้าให้ต่างจากฐานไม่เกิน 5% เมฆาเขาอัสนีมีฮิตส่งต่อเฉพาะเป้าที่สอง เมื่อเฉลี่ยรวมทั้งสองเป้าต้องไม่เกินฐาน 110% การชะงักจากท่าพลาดเป็นเวลาภายในรอบเดิม',
 table(['มอน','Lv.','ดาเมจแต่ละฮิต','เป้าที่สองทุก 3 ครั้ง','100 ทุก 500 ms','160 ทุก 550 ms','245 ทุก 700 ms','Lv.50 ที่ 160 ทุก 550 ms'],rows.map(p=>[p.name,p.level,p.parts.join(' + '),p.chain||'—',...p.trials.map(t=>t.seconds+' วิ'),p.atCap.seconds+' วิ'])),
 'สร้างซ้ำด้วย Node 24 จากรากคลัง รัน node coord/winterstorm-68/balance.mjs ตรวจคู่เทียบ เกราะ เกจ โบนัส สัดส่วนดาเมจและเงื่อนไขดรอป การจำลองนี้ใช้สูตรเกมจริงกับเป้านิ่ง ยังไม่ได้วัดเวลาเก็บเลเวลจริงด้วยปาร์ตี้หรือ AI'
]
write('balance.md',doc.join('\n\n')+'\n')
const model=mobs.map(m=>({...m,element: ELEMENT_NAME[m.element],weak:m.weak.map(e=>ELEMENT_NAME[e]).join(' / '),profiles:rowsFor(m)}))
write('review.html',readFileSync(file('template.html'),'utf8').replace('%%DATA%%',JSON.stringify({model,rules,trialText,warning,gear})))

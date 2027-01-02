// W-02 design workbook. Run with Node 24 from the repository root.
import assert from 'node:assert/strict'
import {readFileSync, writeFileSync} from 'node:fs'
import {RING_TYPES} from '../../packages/shared/src/data/moon-storm.ts'
import {PLUM_TYPES} from '../../packages/shared/src/data/plum-ridge-monsters.ts'
import {PINE_TYPES} from '../../packages/shared/src/data/pine-monsters.ts'
import {WIND_TYPES} from '../../packages/shared/src/data/windward-monsters.ts'
import {SHIELD_FLOW, higherMonsterDamagePct} from '../../packages/shared/src/data/group-combat.ts'
import {MAX_LEVEL, expAfterLevelGap, huntExpPct} from '../../packages/shared/src/data/progression.ts'
import {jobExpFromBaseExp} from '../../packages/shared/src/rules/growth.ts'
import {monsterArmorFactor} from '../../packages/shared/src/rules/novice.ts'
import {weakTo, ELEMENT_NAME} from '../../packages/shared/src/rules/elements.ts'
import {levelBreak, applyShieldHit, BREAK_CAP_PCT} from '../../packages/shared/src/rules/monster-shield.ts'

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8')
const save=(p,content)=>writeFileSync(new URL(p,import.meta.url),content)
const area=JSON.parse(read('../ring-two-roster/snapshot.json')).maps.find(a=>a.id==='sun-ruins-01')
const mobs=[
 {key:'seal',element:'fire',role:'จู่โจมเร็ว',hpFactor:.95,shieldFactor:.91,power:.98,expFactor:.98,
  period:2790,windup:460,reach:83,passive:'ผนึกทะลวง',mechanic:{dash:145,speedFactor:1.65,lockMs:8000},
  effect:'เมื่อเริ่มไล่จากนอกระยะกัด พุ่งตรงไปยังจุดที่เห็นเป้าหมายด้วยความเร็ว 1.65 เท่า สูงสุด 145 หน่วย หยุดเมื่อถึงระยะกัดหรือชนฉาก พุ่งได้ครั้งเดียวต่อการไล่และเว้นอย่างน้อย 8 วิ',
  counter:'หลบข้างเมื่อผนึกแยก พุ่งไม่ทำดาเมจ ยังต้องง้างกัดตามปกติ'},
 {key:'column',element:'earth',role:'รับแนวหน้า',hpFactor:1.055,shieldFactor:1.10,power:.97,expFactor:1.02,
  period:4040,windup:900,reach:117,passive:'ตั้งฐานศิลา',mechanic:{pushScale:.4,arc:100},
  effect:'ขณะง้างหมัดและยังมีโล่ ลดระยะที่ถูกผลัก 60% ล็อกทิศตั้งแต่ยกหมัด ทุบเป็นพัดด้านหน้า 100° ไม่มีการลดดาเมจเพิ่ม',
  counter:'เดินอ้อมหลังหรือทุบโล่ให้แตกก่อนหมัดลง'},
 {key:'vine',element:'plant',role:'คุมระยะ',hpFactor:.985,shieldFactor:.96,power:.98,expFactor:1,
  period:3310,windup:680,reach:164,passive:'เถาเกี่ยวข้อเท้า',mechanic:{tip:110,slowPct:18,slowMs:1300,lockMs:6000},
  effect:'กัดโดนช่วงปลายเถา ระยะ 110–164 หน่วย ลดความเร็วเดิน 18% นาน 1.3 วิ เว้น 6 วิต่อเป้าหมาย ไม่ซ้อนหรือยืดเวลาเดิม',
  counter:'ประชิดให้ใกล้กว่า 110 หน่วยเพื่อเลี่ยงสโลว์ หรือก้าวพ้นแนวงับ'},
 {key:'codex',element:'normal',role:'ซุ่มดึง',hpFactor:1.02,shieldFactor:1.035,power:.99,expFactor:1.01,
  period:3740,windup:620,reach:151,passive:'หมึกกระชาก',mechanic:{lead:35,gap:520,pull:38,followReach:115},
  effect:'ตวัดลิ้น 35% หากโดนจะดึงเข้าไม่เกิน 38 หน่วยโดยไม่ข้ามสิ่งกีดขวาง จากนั้นอีก 0.52 วิงับ 65% ในทิศเดิม ระยะ 115 หน่วย ตรวจโดนแยกสองครั้ง',
  counter:'หลังโดนลิ้นยังเดินหนีด้านข้างได้ การดึงไม่สตันและไม่ทำดาเมจเพิ่ม'},
 {key:'lotus',element:'water',role:'ปาดคลื่นระยะกลาง',hpFactor:.97,shieldFactor:.945,power:.98,expFactor:.99,
  period:3540,windup:730,reach:198,passive:'กระแสเลียบฝั่ง',mechanic:{sideStep:62,stepMs:340,arc:85},
  effect:'หลังปาดคลื่นเป็นพัด 85° ลื่นออกด้านข้าง 62 หน่วยใน 0.34 วิ สลับซ้ายขวาตามรอบ หยุดตรงขอบทางเดิน ไม่เกิดฮิตเพิ่มและยังถูกตีได้',
  counter:'ดักตำแหน่งถัดไปหรือบีบให้ชิดสิ่งกีดขวาง'},
 {key:'dial',element:'wind',role:'คุมลานสุริยัน',hpFactor:1.03,shieldFactor:1.055,power:1.025,expFactor:1,
  period:4110,windup:820,reach:157,passive:'คราสสองคม',mechanic:{lead:55,gap:480,arc:110,offset:35},
  effect:'กวาดคมคู่ 55% และ 45% ห่างกัน 0.48 วิ พัดละ 110° เอียงซ้ายและขวาจากแนวเล็งข้างละ 35° สลับด้านเริ่มทุกรอบ ล็อกแนวตอนง้าง',
  counter:'อ้อมหลังหรือออกจากแนวกลางที่ซ้อนกัน 40° จะหลบอย่างน้อยหนึ่งคม'}
]
const median=list=>{
 const a=[...list].sort((x,y)=>x-y)
 return (a[Math.floor((a.length-1)/2)]+a[Math.floor(a.length/2)])/2
}
const round5=x=>Math.round(x/5)*5
const round=(x,n=2)=>Number(x.toFixed(n))
const peers=[...RING_TYPES,...PLUM_TYPES,...PINE_TYPES,...WIND_TYPES]
 .filter(m=>m.level>=42&&m.level<=52&&/^(pr|wr|bp|iq|sw|mm|tp|fg|sv|jc|ec)-/.test(m.codexKey))
assert.equal(new Set(peers.map(p=>p.typeId)).size,peers.length)
assert.equal(peers.length,117)
const baselines=[]
for(let level=42;level<=52;level++){
 const same=peers.filter(p=>p.level===level)
 const mid=fn=>median(same.map(fn))
 assert(same.length>=5)
 const dps=mid(t=>{
  assert.equal(t.attackCycle.length,1)
  const m=t.attackCycle[0].move
  return m.beats.reduce((s,b)=>s+b.damage,0)*1000/m.cooldownMs
 })
 baselines.push({level,count:same.length,hp:mid(t=>t.maxHp),shield:mid(t=>t.shield.max),dps:round(dps,4),exp:mid(t=>t.exp)})
}
assert.equal(MAX_LEVEL,50)
assert.equal(BREAK_CAP_PCT,30)
assert.deepEqual(SHIELD_FLOW,{splitPct:65,refillAfterStunMs:5000})
// Compare fixed neutral hit streams only. This is not a full class/AI simulation.
function hunt(p,raw,interval,player=Math.min(MAX_LEVEL,p.level)){
 const amt=Math.max(1,Math.round(raw*monsterArmorFactor(p.level,0)*higherMonsterDamagePct(player,p.level)/100))
 const def={max:p.shield,...levelBreak(p.level)}
 let target={hp:p.hp,shield:p.shield,stunUntil:0},refill=Infinity,first=0,breaks=0
 for(let hit=1;hit<=500;hit++){
  const now=(hit-1)*interval
  if(now>=refill){target.shield=p.shield;refill=Infinity}
  const result=applyShieldHit(target,def,amt,now)
  if(result.killed)return {hit,first,breaks,seconds:now/1000}
  if(result.broke){
   assert.equal(result.bonusPct,0)
   first ||= hit;breaks++;refill=result.stunUntil+SHIELD_FLOW.refillAfterStunMs
  }
  target={hp:result.hpAfter,shield:result.shieldAfter,stunUntil:result.stunUntil}
 }
 throw Error('unbounded fight')
}
function testBreak(p){
 const def={max:p.shield,...levelBreak(p.level)}
 const t={hp:p.hp,shield:65,stunUntil:0}
 const b=applyShieldHit(t,def,100,1000)
 assert(b.broke&&b.dealt===35&&b.bonusPct===0&&b.stunUntil===1000+p.stunMs)
 const broken={...t,shield:0,stunUntil:b.stunUntil}
 assert.equal(applyShieldHit(broken,def,100,b.stunUntil-1).dealt,100+p.bonusPct)
 assert.equal(applyShieldHit(broken,def,100,b.stunUntil).dealt,100)
 assert.equal(applyShieldHit(broken,{...def,bonusPct:99},100,b.stunUntil-1).dealt,130)
}
const streams=[[100,500],[160,550],[245,700]]
const rows=[]
for(const [i,m] of mobs.entries()){
 const [name,min,max]=area.species[i]
 Object.assign(m,{name,min,max,elementTH:ELEMENT_NAME[m.element],weak:weakTo(m.element).map(e=>ELEMENT_NAME[e])})
 const k=m.mechanic
 assert(m.windup+(k.gap||0)+(k.stepMs||0)<m.period)
 for(let level=min;level<=max;level++){
  const b=baselines[level-42],exp=Math.round(b.exp*(level>=50?1:m.expFactor)),job=jobExpFromBaseExp(exp)
  const damage=Math.round(b.dps*m.power*m.period/1000),lead=Math.round(damage*(k.lead??100)/100)
  const beats=k.lead?[lead,damage-lead]:[lead]
  const player=Math.min(level,MAX_LEVEL-1)
  const p={key:m.key,name,level,hp:round5(b.hp*m.hpFactor),armor:level,shield:round5(b.shield*m.shieldFactor),
   damage,beats,dps:round(1000*damage/m.period),exp,job,player,
   net:expAfterLevelGap(exp,player,level),netJob:expAfterLevelGap(job,player,level),...levelBreak(level)}
  p.trials=streams.map(([hit,interval])=>hunt(p,hit,interval))
  p.reference=hunt({...b,hp:Math.round(b.hp),shield:Math.round(b.shield)},160,550)
  assert.equal(huntExpPct(player),75)
  assert.equal(monsterArmorFactor(level,0,p.armor),1)
  assert.equal(beats.reduce((s,n)=>s+n),p.damage)
  assert(p.trials.every(t=>t.first>0&&t.first<t.hit))
  assert(Math.abs(p.dps/b.dps-1)<.04&&Math.abs(p.exp/b.exp-1)<.025)
  assert(Math.abs(p.trials[1].hit/p.reference.hit-1)<.15)
  if(level>min)for(const key of ['hp','damage','shield','exp'])assert(p[key]>rows.at(-1)[key],m.key+" "+level+" "+key+" "+p[key]+" previous "+rows.at(-1)[key])
  testBreak(p);rows.push(p)
 }
}
assert.equal(rows.length,18)
assert.equal(new Set(rows.map(p=>p.level)).size,11)
const data={map:area.id,designOnly:true,source:'57cfe5dd8',mobs,baselines,rows,streams}
save('balance.json',JSON.stringify(data,null,2)+'\n')
const ordered=rows.slice().sort((a,b)=>a.level-b.level)
const mob=p=>mobs.find(m=>m.key===p.key)
const table=(headers,body)=>[headers,headers.map(()=>'---'),...body].map(row=>'| '+row.join(' | ')+' |').join('\n')
const fields=['Lv.','มอนสเตอร์','HP','เกราะ','โล่','ดาเมจรายฮิต','รวม','DPS','Base EXP','Job EXP','สตัน ms','โบนัส %']
const values=p=>[p.level,p.name,p.hp,p.armor,p.shield,p.beats.join(' + '),p.damage,p.dps,p.exp,p.job,p.stunMs,p.bonusPct]
const csv=[[...fields,'เลเวลผู้ล่าตัวอย่าง','Base หลังคูณ','Job หลังคูณ','ธาตุ','แพ้ธาตุ','ง้าง ms','รอบ ms','ระยะ','พาสซีฟ','เงื่อนไข','วิธีรับมือ'],
 ...ordered.map(p=>{
  const m=mob(p)
  return [...values(p),p.player,p.net,p.netJob,m.elementTH,m.weak.join(' / ')||'–',m.windup,m.period,m.reach,m.passive,m.effect,m.counter]
 })]
assert(csv.every(a=>a.length===csv[0].length))
save('balance.csv','\uFEFF'+csv.map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n')+'\r\n')
const notes=[
 '# ซากนครสุริยศิลา · W-02 · Lv.42–52',
 'G6.104 · ภาพ V4 ผ่านแล้ว · เสนอค่าสู้สำหรับมอนปกติ 6 ตัว 18 แบบ รอเจ้าของตรวจ ยังไม่เปิดในเกม',
 '[ดูภาพและถิ่น](README.md) · [ตาราง CSV](balance.csv) · [หน้าเลือกมอนในเครื่อง](balance.html) · [ข้อมูลคำนวณ](balance.json)',
 '## ค่าสู้ตามเลเวล',
 'ดาเมจก่อนหักการป้องกันของผู้เล่น DPS คิดเมื่อโดนครบทุกฮิตต่อรอบโดยไม่มีการหยุดโจมตี เกราะเป็นค่าที่ใช้คำนวณเจาะเกราะตามเลเวล ไม่หักดาเมจตรง ๆ ซ้ำกับโล่ EXP สองช่องแรกเป็นค่าฐานก่อนคูณ',
 table(fields,ordered.map(values)),
 '## พาสซีฟและจังหวะหลบ',
 'อ่านท่าจากการขยับส่วนของร่างกายตามภาพ V4 ใช้ดาเมจภายในงบต่อรอบ ทุกท่ายกเลิกเมื่อโล่แตก รวมถึงฮิตที่ยังไม่ออก ตรวจการชนแยกแต่ละฮิต',
 ...mobs.flatMap(m=>['### '+m.name+' · Lv.'+m.min+'–'+m.max+' · '+m.role,
 'ธาตุ'+m.elementTH+' · จุดอ่อน '+(m.weak.join(' / ')||'ไม่มีธาตุได้เปรียบ')+' · ง้าง '+m.windup+' ms · รอบ '+m.period+' ms · ระยะ '+m.reach+' หน่วย',
 '**'+m.passive+'** '+m.effect,'**วิธีรับมือ** '+m.counter]),
 '## Shield Break',
 'ระหว่างมีโล่ โจมตีปกติคิดเข้าโล่ 65% เข้า HP 35% ส่วนที่เกินโล่เข้า HP ฮิตที่ทำให้แตกไม่ได้โบนัส ฮิตถัดไปก่อนสิ้นสตันได้โบนัสตามตาราง รวมตัวเสริมแล้วสูงสุด 30% เมื่อสิ้นสตันไม่มีโบนัสอีก แม้โล่จะยังไม่ฟื้น โล่กลับเต็มหลังสิ้นสตัน 5 วินาทีถ้ายังมีชีวิต',
 'สตันลดลงเลเวลละ 8 ms จาก 622 ถึง 542 ms ที่จังหวะตีทุก 550 ms การตีครั้งต่อไปทันช่วงโบนัสถึง Lv.50 ส่วน Lv.51–52 ต้องตีเร็วขึ้นหรือจับจังหวะกับเพื่อน',
 '## EXP ที่คาดเมื่อออกล่าคนเดียว',
 'ตัวอย่างก่อนเพดาน ไม่มีบัฟหรือปาร์ตี้ ใช้ผู้เล่นเลเวลเท่ามอนจนถึง 49 แล้วคงผู้เล่นที่ 49 อัตราล่า 75% ปัดลงแยก Base และ Job ผู้เล่น Base Lv.50 ชนเพดานปัจจุบันแล้ว ค่าตารางนี้ไม่ทำให้ขึ้น Lv.51',
 table(['มอนสเตอร์','Lv.','Lv. ผู้ล่า','Base หลังคูณ','Job หลังคูณ'],ordered.map(p=>[p.name,p.level,p.player,p.net,p.netJob])),
 '## วิธีเทียบวงสอง',
 'ฐาน 57cfe5dd8 ใช้มัธยฐานรายเลเวลจาก 117 โปรไฟล์ 11 แมพใน moon-storm, plum-ridge-monsters, pine-monsters และ windward-monsters ปรับ HP และโล่ตามบทบาทปัดทีละ 5 ปรับ DPS จากเวลาต่อรอบ ค่าฐาน EXP ตั้งแต่ Lv.50 ใช้ค่ากลางร่วมกันเพื่อลดแรงจูงใจให้ฟาร์มเฉพาะตัวท้าย',
 table(['Lv.','จำนวน','HP กลาง','โล่กลาง','DPS กลาง','EXP กลาง'],baselines.map(b=>[b.level,b.count,b.hp,b.shield,round(b.dps),b.exp])),
 '## ตรวจจำนวนฮิตจนล้ม',
 'ทดสอบเป้านิ่งโดยใช้สูตรโล่ การฟื้นโล่ และผลต่างเลเวล ผู้เล่นเลเวลเท่ามอนสูงสุด 50 ใช้การโจมตีธาตุปกติ ไม่มีคริติคอล เจาะเกราะหรือสกิล นับฮิตแรกที่เวลา 0 ตัวเลขหัวคอลัมน์คือดาเมจต่อฮิตและช่วงห่างเป็น ms คอลัมน์เทียบกลางใช้ 160 ทุก 550 ms เหมือนกัน ยังไม่รวมการเดินหลบ AI และการโจมตีสวน',
 table(['มอนสเตอร์','Lv.','100/500','160/550','245/700','เทียบกลาง','แตกครั้งแรกที่ฮิต (160)','เวลาล้ม วินาที (160)'],ordered.map(p=>[p.name,p.level,...p.trials.map(t=>t.hit),p.reference.hit,p.trials[1].first,p.trials[1].seconds])),
 'ตรวจซ้ำด้วย Node 24 จากรากโครงการ รัน `node coord/sun-ruins-52/balance.mjs` จะตรวจช่วงโบนัสก่อนและตรงเวลาสิ้นสตัน เพดานโบนัส งบ DPS และ EXP พร้อมสร้างตารางใหม่ ตรวจการเล่นจริงและการใช้พาสซีฟบนเซิร์ฟเวอร์ใน G4.58 หลังรับข้อเสนอ'
]
save('balance.md',notes.join('\n\n')+'\n')
save('balance.html',read('balance.template.html').replace('%%DATA%%',JSON.stringify(data)))
console.log('PASS',rows.length,'rows',rows.length*streams.length,'trials. Max delta hits, DPS %, EXP %',
 ...[p=>p.trials[1].hit-p.reference.hit,p=>100*(p.dps/baselines[p.level-42].dps-1),p=>100*(p.exp/baselines[p.level-42].exp-1)].map(fn=>round(Math.max(...rows.map(p=>Math.abs(fn(p)))))))

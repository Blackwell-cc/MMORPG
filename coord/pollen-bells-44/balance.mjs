// W-05 design workbook. Run with Node 24 from the repository root.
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
const median=list=>{
 const a=[...list].sort((x,y)=>x-y)
 return (a[Math.floor((a.length-1)/2)]+a[Math.floor(a.length/2)])/2
}
const round5=x=>Math.round(x/5)*5
const round=(x,n=2)=>Number(x.toFixed(n))
const peers=[...RING_TYPES,...PLUM_TYPES,...PINE_TYPES,...WIND_TYPES]
 .filter(m=>m.level>=35&&m.level<=44&&/^(pr|wr|bp|iq|sw|mm|tp|fg|jc)-/.test(m.codexKey))
assert.equal(new Set(peers.map(p=>p.typeId)).size,peers.length)

const medians=[]
for(let level=35;level<=44;level++){
 const same=peers.filter(p=>p.level===level)
 const mid=fn=>median(same.map(fn))
 if(!same.length)continue;
 const dps=mid(t=>{
  assert.equal(t.attackCycle.length,1)
  const m=t.attackCycle[0].move
  return m.beats.reduce((s,b)=>s+b.damage,0)*1000/m.cooldownMs
 })
 medians.push({level,count:same.length,hp:mid(t=>t.maxHp),shield:mid(t=>t.shield.max),dps:round(dps,4),exp:mid(t=>t.exp)})
}
// Equal weight per level. Suppress spikes when the local species mix changes.
const trend=k=>{
 const avg=medians.reduce((s,m)=>s+m[k],0)/medians.length
 const slope=medians.reduce((s,m)=>s+(m.level-40)*m[k],0)/60
 return level=>round(avg+slope*(level-40),4)
}
assert.deepEqual(medians.map(m=>m.level),[36,37,38,39,40,41,42,43,44])
const baselines=Array.from({length:10},(_,i)=>({level:i+35,...Object.fromEntries(
 ['hp','shield','dps','exp'].map(k=>[k,trend(k)(i+35)]))}))
const area={id:'pollen-bells-01',species:[
 ['กระดิ่งเขี้ยวทอง',35,36],['เคียวหมอกม่วง',36,38],['บัวงับหยาดลวง',38,39],
 ['ศิลารากหนาม',39,41],['หอกเกสรอำพัน',41,43],['อสูรแตรกลืนเสียง',43,44]
]}
// One damage budget per cycle, including follow-ups. Distances are in world units.
const mobs=[
 {key:'clapper',element:'plant',role:'ทางเข้าทุ่ง',hpFactor:.96,shieldFactor:.92,power:.975,expFactor:.98,
  period:2540,windup:480,reach:98,passive:'ลูกตุ้มสะบัด',mechanic:{arc:100,tip:70,push:24,lockMs:5000},
  effect:'เอนดอกก่อนเหวี่ยงเกสรเป็นพัด 100° เฉพาะปลายวงระยะ 70–98 ผลักออก 24 หน่วย ซ้ำเป้าเดิมได้ทุก 5 วิ',
  counter:'ขยับชิดเพื่อกันแรงผลัก หรือเดินอ้อมหลังเพื่อหลบทั้งฮิต'},
 {key:'shears',element:'wind',role:'แนวลาเวนเดอร์',hpFactor:.987,shieldFactor:.96,power:1.01,expFactor:.99,
  period:2990,windup:530,reach:122,passive:'กลีบเคียวไขว้',mechanic:{lead:45,gap:420,arc:100,offset:30},
  effect:'กลีบซ้ายและขวากวาดห่างกัน 420 ms พัดข้างละ 100° เอียงจากแนวเดิมข้างละ 30° ตรงกลางโดนได้สองฮิต 45% และ 55%',
  counter:'ออกด้านที่เคียวแรกกวาดผ่าน หรือทำโล่แตกระหว่างสองจังหวะ'},
 {key:'lotus',element:'water',role:'ริมบ่อบัว',hpFactor:1,shieldFactor:.98,power:.99,expFactor:1,
  period:3160,windup:640,reach:146,passive:'หยาดเหนียว',mechanic:{arc:74,tip:96,slowPct:20,slowMs:1200,lockMs:6000},
  effect:'ยื่นหยดน้ำก่อนหุบกลีบ 74° ผู้ถูกงับในระยะ 96–146 เดินช้าลง 20% นาน 1.2 วิ ซ้ำเป้าเดิมได้ทุก 6 วิ',
  counter:'เลี่ยงออกข้างตอนหยดน้ำยืด เข้าชิดจะโดนดาเมจแต่ไม่ติดช้า'},
 {key:'root',element:'earth',role:'แนวหินริมทาง',hpFactor:1.018,shieldFactor:1.063,power:.98,expFactor:1.02,
  period:3580,windup:830,reach:112,passive:'หยั่งรากค้ำศิลา',mechanic:{arc:112,pushScale:.35,requiresShield:true},
  effect:'ปักรากระหว่างง้างกระแทกพื้นเป็นพัด 112° ขณะมีโล่ระยะถูกผลักเหลือ 35% เฉพาะตอนง้าง ยังรับดาเมจและเสียโล่เต็ม',
  counter:'เดินอ้อมขณะรากตรึงตัว หรือทุบโล่ให้แตกเพื่อถอนรากและหยุดท่า'},
 {key:'lance',element:'wind',role:'ทุ่งเกสรหนา',hpFactor:.99,shieldFactor:.99,power:1.025,expFactor:1,
  period:3250,windup:780,reach:225,passive:'ปักเงาเกสร',mechanic:{lockAt:220,radius:46},
  effect:'ผลึกรวมปลายเป็นหอก ล็อกจุดที่ผู้เล่นยืนหลังเริ่มง้าง 220 ms แล้วตกใส่จุดนั้นครั้งเดียวในรัศมี 46 หน่วย ไม่ตามเป้าหลังล็อก',
  counter:'เมื่อปลายหอกหุบ ให้เดินพ้นจุดเดิมใน 560 ms แล้วสวนกลับ'},
 {key:'horn',element:'plant',role:'ดงกระดิ่งชั้นใน',hpFactor:1.022,shieldFactor:1.021,power:1.015,expFactor:1.02,
  period:3820,windup:710,reach:150,passive:'เสียงเรียกเข้าปากแตร',mechanic:{arc:92,lead:30,gap:600,pull:32,followReach:118,followArc:65,lockMs:7000},
  effect:'กระดิ่งคู่สั่นเป็นพัด 92° ฮิตแรก 30% ดึง 32 หน่วยได้ทุก 7 วิ ต่อเป้า อีก 600 ms งับ 70% ในพัด 65° ระยะ 118 แนวเดิม',
  counter:'หลังถูกดึงยังเดินได้ ให้ถอยหรือหลบข้างก่อนปากแตรงับ ฮิตสองตรวจตำแหน่งใหม่'}
]
assert.equal(MAX_LEVEL,50)
assert.equal(BREAK_CAP_PCT,30)
assert.deepEqual(SHIELD_FLOW,{splitPct:65,refillAfterStunMs:5000})
// Compare fixed neutral hit streams only. This is not a full class/AI simulation.
function hunt(p,raw,interval,player=Math.min(MAX_LEVEL,p.level)){
 const amt=Math.max(1,Math.round(raw*monsterArmorFactor(p.level,0,p.armor)*higherMonsterDamagePct(player,p.level)/100))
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
  const b=baselines[level-35],exp=Math.round(b.exp*(m.expFactor)),job=jobExpFromBaseExp(exp)
  const damage=Math.round(b.dps*m.power*m.period/1000),lead=Math.round(damage*(k.lead??100)/100)
  const beats=k.lead?[lead,damage-lead]:[lead]
  const player=level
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
assert.equal(rows.length,15)
assert.equal(new Set(rows.map(p=>p.level)).size,10)
const comparisons=rows.map(p=>{
 const ref=medians.find(m=>m.level===p.level)??baselines[0]
 const hits=streams.map(([damage,ms])=>hunt({...ref,hp:Math.round(ref.hp),shield:Math.round(ref.shield)},damage,ms).hit)
 return {key:p.key,level:p.level,hits,delta:p.trials.map((t,i)=>t.hit-hits[i]),dps:round((p.dps/ref.dps-1)*100),xp:round((p.exp/ref.exp-1)*100)}
})
assert.equal(peers.length,102)
assert.equal(new Set(peers.map(p=>p.codexKey.split('-')[0])).size,9)
for(const c of comparisons){
 assert(c.delta.every(v=>Math.abs(v)<=1))
 assert(Math.abs(c.dps)<5&&Math.abs(c.xp)<3)
}
const data={comparisons,map:area.id,designOnly:true,source:'92000dc1d',medians,mobs,baselines,rows,streams}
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
save('balance.csv','\uFEFF'+csv.map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\n')+'\n')
const notes=[
 '# W-05 · ทุ่งกระดิ่งเกสร Lv.35–44 · G6.168',
 'เจ้าของรับภาพทั้งหกแล้ว ตัวเลขและพาสซีฟด้านล่างเป็นข้อเสนอสำหรับมอนปกติ ไม่มีบอส ยังไม่เปลี่ยนข้อมูลออนไลน์',
 '[ดูภาพ](concept-v1.png) · [ตารางโต้ตอบเมื่อเปิดในเครื่อง](balance.html) · [CSV](balance.csv) · [JSON](balance.json)',
 '## ค่าสู้รายเลเวล',
 'เกราะเท่ากับเลเวล ใช้ในสูตรเจาะเกราะของเกม ดาเมจเป็นค่าก่อนผู้เล่นป้องกัน รวมทุกฮิตต่อหนึ่งรอบ DPS คิดเมื่อโดนครบทุกฮิต Base และ Job เป็นค่าฐานก่อนปรับอัตราล่า สองช่องท้ายคือตัวอย่างล่าคนเดียวเลเวลเท่ากัน อัตรา 75% ปัดลงแยกกัน',
 table([...fields,'Base สุทธิ','Job สุทธิ'],ordered.map(p=>[...values(p),p.net,p.netJob])),
 '## Shield Break',
 'แบ่งดาเมจ 65% เข้าโล่ 35% เข้า HP ส่วนที่เกินโล่เข้า HP ฮิตที่ทำให้แตกหยุดท่าและยกเลิกฮิตค้าง แต่ยังไม่ได้โบนัส ฮิตถัดไปก่อนหมดสตันแรงขึ้น 17% ที่ Lv.35–39 และ 16% ที่ Lv.40–44 รวมบัฟไม่เกิน 30% สตันลดลง 8 ms ต่อเลเวล หลังหมดสตันอีก 5 วินาทีจึงคืนโล่เต็ม',
 'ตัวอย่างโจมตี 100 เมื่อโล่เหลือ 65 ฮิตนั้นหัก HP 35 ถ้าตี 100 ซ้ำขณะสตันจะเข้า HP 117 หรือ 116 ตามช่วงเลเวล เมื่อถึงเวลาสิ้นสตันจะเข้า 100 ทันที',
 '## พาสซีฟประจำตัว',
 'เวลาเป็นมิลลิวินาที ระยะเป็นหน่วยในโลกเกม รอบนับระหว่างการเริ่มง้างแต่ละครั้ง แต่ละท่าแสดงผ่านการขยับอวัยวะ ล็อกแนวเมื่อเริ่มง้างยกเว้นหอก ตรวจการโดนแยกทุกฮิต ใช้ดาเมจตามตารางเท่านั้น ดึงและผลักหยุดที่สิ่งกีดขวาง นับเวลาห้ามซ้ำต่อเป้าต่อพาสซีฟร่วมกันทั้งฝูง ช้าไม่ทบกัน ใช้ผลแรงสุด ทุกท่าที่โดน Break ต้องหยุดและไม่ปล่อยฮิตที่เหลือ',
 table(['ชนิด','ธาตุ','แพ้','ง้าง','รอบ','ระยะ','พาสซีฟ','การทำงาน','รับมือ'],mobs.map(m=>[m.name,m.elementTH,m.weak.join(' / '),m.windup,m.period,m.reach,m.passive,m.effect,m.counter])),
 '## เทียบกับวงสอง',
 'ใช้ข้อมูลที่ 92000dc1d จากเนินรวงลม หุบสนระฆังเก่า เหมืองเกลียวเหล็ก แอ่งจันทร์สะท้อน สุสานเรือวิญญาณ ที่ราบอัสนีบาต เนินเหมยชายสน แอ่งเกลือเหมันต์ และหุบเขาศิลาหยก รวม 102 โปรไฟล์ หาเส้นแนวโน้มเชิงเส้นของค่ามัธยฐานรายเลเวลโดยให้น้ำหนักเท่ากัน แล้วปรับตามบทบาทของมอน Lv.35 ไม่มีตัวเทียบตรง จึงต่อแนวโน้มลงมาหนึ่งเลเวล',
 table(['Lv.','จำนวน','HP กลาง','โล่กลาง','DPS กลาง','EXP กลาง'],medians.map(m=>[m.level,m.count,m.hp,m.shield,m.dps,m.exp])),
 'ใช้กติกาโล่และเกราะจริงกับเป้านิ่ง ผู้ล่าเลเวลเท่ามอน เริ่มตีที่วินาที 0 ไม่มีคริติคอล เจาะเกราะหรือธาตุ ไม่รวมการหลบ สกิลหรือ AI แต่ละช่องแสดงฮิตจนล้มของตัวเสนอ / เป้าเทียบที่ใช้ HP และโล่มัธยฐานรายเลเวลปัดเป็นจำนวนเต็ม ที่ Lv.35 ใช้ค่าประมาณ ผลต่างไม่เกินหนึ่งฮิตทั้ง 45 กรณี',
 table(['ชนิด','Lv.',...streams.map(([hit,ms])=>hit+' ทุก '+ms+' ms'),'แตกครั้งแรกฮิตที่ (160)','เวลาล้ม วินาที (160)','DPS ต่าง %','Base ต่าง %'],rows.map((p,i)=>[p.name,p.level,...p.trials.map((t,j)=>t.hit+' / '+comparisons[i].hits[j]),p.trials[1].first,p.trials[1].seconds,comparisons[i].dps,comparisons[i].xp])),
 'รัน node coord/pollen-bells-44/balance.mjs ด้วย Node 24 จากรากโปรเจกต์เพื่อสร้างไฟล์และตรวจค่าซ้ำ หลังรับข้อเสนอ ให้ทดสอบการง้าง การหลบ การหยุดท่าด้วย Break เวลาห้ามซ้ำและขอบพื้นที่กับเซิร์ฟเวอร์ก่อนเปิดตาม G6.168 และ G17.3'
]
save('balance.md',notes.join('\n\n')+'\n')
save('balance.html',read('balance.template.html').replace('%%DATA%%',JSON.stringify(data)))
console.log('PASS',rows.length,'profiles',rows.length*streams.length,'combat trials',peers.length,'references')

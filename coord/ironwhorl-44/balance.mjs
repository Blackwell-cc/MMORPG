import {WIND_TYPES as wind} from '../../packages/shared/src/data/windward-monsters.ts';
import {PINE_TYPES as pine} from '../../packages/shared/src/data/pine-monsters.ts';
import {PLUM_TYPES as plum} from '../../packages/shared/src/data/plum-ridge-monsters.ts';
import {RING_TYPES as ring} from '../../packages/shared/src/data/moon-storm.ts';
import assert from 'node:assert/strict'
import {writeFileSync,readFileSync} from 'node:fs'
import {SHIELD_FLOW} from '../../packages/shared/src/data/group-combat.ts'
import {jobExpFromBaseExp} from '../../packages/shared/src/rules/growth.ts'
import {expAfterLevelGap} from '../../packages/shared/src/data/progression.ts'
import {monsterArmorFactor} from '../../packages/shared/src/rules/novice.ts'
import {applyShieldHit} from '../../packages/shared/src/rules/monster-shield.ts'

const dir=n=>new URL(n,import.meta.url), save=(n,s)=>writeFileSync(dir(n),s)
const roster=JSON.parse(readFileSync(dir('../ring-two-roster/snapshot.json'))).maps.find(m=>m.id==='ironwhorl-quarry-01').species
// Raw rows are [HP, shield, single attack, Base EXP]. A successful hit is the only source of damage.
const traits=[
 ['turn','ดีดกลับเฉือน',2450,470,1200,40,'ดีดเฉียง 36 หน่วยแล้ววกเฉือนตำแหน่งเดิมครั้งเดียว ระหว่างดีดยังโดนตีได้ ไม่มีช่วงอมตะ','ขยับออกจากจุดที่ยืนตอนมันย่อตัว',[[1830,425,76,142],[1902,440,78,146]]],
 ['cart','ล้องับราง',2850,650,1200,40,'ง้างฝา 0.40 วิ แล้วพุ่งตรงไม่เกิน 180 หน่วย ใช้เวลา 0.25 วิ หยุดที่สิ่งกีดขวางหรือเป้าแรก งับได้ครั้งเดียว ไม่มีดาเมจตอนถอย','หลบข้างตอนฝาเปิด รถจะหยุด 0.55 วิหลังพุ่ง',[[1980,510,84,150],[2052,525,86,153],[2126,540,88,157]]],
 ['hook','โซ่เกี่ยวแร่',2800,560,1200,40,'ตะขอเส้นตรงระยะ 180 หน่วย ถ้าโดนจะดึงเข้าไม่เกิน 48 หน่วยใน 0.20 วิ ไม่ดึงทะลุฉาก ไม่สตัน ดึงซ้ำจากรอกทุกตัวไม่ได้ 3 วิ','เดินตัดแนวโซ่ พลาดแล้วไม่ดึง ไม่มีฮิตซ้ำ',[[2060,490,81,152],[2134,506,83,156],[2210,522,86,160]]],
 ['bloom','กลีบเหล็กหุบ',3050,720,1150,45,'หุบกลีบกันด้านหน้า 120° นาน 0.55 วิ ลดดาเมจเข้า 25% ขณะมีโล่ แล้วกางกลีบฟันประชิดครั้งเดียว','ตีหลังหรือรอให้กลีบเปิด ทำลายโล่แล้วการ์ดยกเลิกทันที',[[2080,590,88,158],[2156,606,91,162],[2260,622,94,166]]],
 ['blade','คมดาบกวาดย้อน',3150,670,1150,45,'เอียงด้ามล็อกทิศแล้วกวาดด้านเดียว 140° ระยะ 132 หน่วย โดนได้หนึ่งครั้งต่อคน ไม่มีดาเมจจากเปลวไฟ','ขยับอ้อมด้านหลัง โจมตีสวนช่วงดึงดาบกลับ 0.60 วิ',[[2220,530,96,163],[2324,546,99,167],[2404,562,102,171],[2484,578,105,176]]],
 ['spiral','ขบเกลียวเหล็ก',3600,870,1150,45,'หดเข้าเกราะ 0.60 วิ ลดดาเมจเข้า 20% ขณะมีโล่ จากนั้นอ้าปากแล้วงับด้านหน้าระยะ 110 หน่วย 1 ครั้ง ไม่มีสตันผู้เล่น','ถอยตอนหดเกราะ หลังงับหยุดนิ่ง 0.90 วิทั้งเมื่อโดนและพลาด ช่วงนี้ไม่บวกดาเมจซ้อนกับ BREAK',[[2360,666,108,174],[2440,684,111,179],[2520,704,114,185]]]
]
const groups=traits.map(([id,skill,period,delay,stun,bonus,details,counter,stats],i)=>{
 const [name,lo,hi]=roster[i]
 assert.equal(stats.length,hi-lo+1)
 const profiles=stats.map(([hp,shield,hit,exp],j)=>{
  const level=lo+j,job=jobExpFromBaseExp(exp),net=v=>expAfterLevelGap(v,level,level)
  return {level,hp,armor:level,shield,hit,exp,job,net:net(exp),netJob:net(job)}
 })
 return {key:'iq-'+id,name,skill,period,delay,stun,bonus,details,counter,profiles}
})
const rows=groups.flatMap(({profiles,...g})=>profiles.map(p=>({...g,...p})))
const peers=[...wind,...pine,...plum,...ring].filter(t=>t.level>=36&&t.level<=44).map(t=>{
 const move=t.attackCycle[0].move
 return {level:t.level,hp:t.maxHp,shield:t.shield.max,stun:t.shield.stunMs,bonus:t.shield.bonusPct,exp:t.exp,net:expAfterLevelGap(t.exp,t.level,t.level),hit:move.beats.reduce((s,b)=>s+b.damage,0),period:move.cooldownMs}
})
// Time starts with the first player hit. No travel, misses, skills, crits, extra break or party modifiers.
function simulate(m,power,interval,front=false){
 const def={max:m.shield,stunMs:m.stun,bonusPct:m.bonus}
 let t={hp:m.hp,shield:m.shield,stunUntil:0},start=0,refill=Infinity,first=0,breaks=0,bonusHits=0
 for(let n=1;n<=500;n++){
  const now=(n-1)*interval
  if(now>=refill){t.shield=def.max;refill=Infinity}
  // Optional guard stress case: every hit faces the front; guard cycle starts at t=0 or when stun ends.
  let scale=1
  if(front&&t.shield>0){
    const phase=(now-start)%m.period
    if(m.key==='iq-bloom'&&phase<550)scale=.75
    if(m.key==='iq-spiral'&&phase<600)scale=.8
  }
  const h=applyShieldHit(t,def,Math.round(power*scale),now)
  if(h.broke){if(!first)first=n;breaks++;start=h.stunUntil;refill=h.stunUntil+SHIELD_FLOW.refillAfterStunMs}
  if(h.bonusPct)bonusHits++
  if(!h.hpAfter)return {first,breaks,hits:n,ms:now,bonusHits}
  t={hp:h.hpAfter,shield:h.shieldAfter,stunUntil:h.stunUntil}
 }
 throw Error('target not defeated')
}
const trials=[[100,500],[160,550],[245,700]]
const avg=(a,f)=>a.reduce((s,x)=>s+f(x),0)/a.length
const diff=(a,b)=>+(100*(a/b-1)).toFixed(1)
const comparison=Array.from({length:9},(_,i)=>{
 const level=36+i,here=rows.filter(x=>x.level===level),there=peers.filter(x=>x.level===level)
 assert.ok(here.length&&there.length)
 const delta=f=>diff(avg(here,f),avg(there,f))
 return [level,there.length,delta(m=>m.hp),delta(m=>m.shield),delta(m=>m.hit*1000/m.period),delta(m=>m.exp),...trials.map(([d,i])=>delta(m=>m.net*1000/simulate(m,d,i).ms))]
})
assert.equal(rows.length,18)
assert.deepEqual([SHIELD_FLOW.splitPct,SHIELD_FLOW.refillAfterStunMs],[65,5000])
for(const m of rows){
 assert.equal(monsterArmorFactor(m.level,0,m.armor),1)
 m.samples=trials.map(([p,i])=>simulate(m,p,i))
 m.front=simulate(m,160,550,true)
 assert.ok(m.samples.every(x=>x.first>0&&x.bonusHits>=1))
}
console.table(comparison)
console.log(rows.map(m=>[m.level,m.samples[1].first,m.samples[1].hits,m.front.hits,m.net,m.netJob].join('/')).join(' '))
save('profiles.json',JSON.stringify(groups,null,2)+'\n')

const cols=['มอนสเตอร์','Lv.','HP','เกราะ','Shield','ดาเมจ','EXP','Job','EXP สุทธิ','Job สุทธิ','เริ่มท่าถึงโจมตี (วิ)','รอบ (วิ)','สตัน (วิ)','โบนัส','ฮิตแรกที่ BREAK','ฮิตจนล้ม','ฮิตจนล้มเมื่อโจมตีด้านหน้า','พาสซีฟ','เงื่อนไข','วิธีรับมือ']
const table=rows.map(m=>[m.name,m.level,m.hp,m.armor,m.shield,m.hit,m.exp,m.job,m.net,m.netJob,m.delay/1000,m.period/1000,m.stun/1000,m.bonus+'%',m.samples[1].first,m.samples[1].hits,m.front.hits,m.skill,m.details,m.counter])
const toCSV=v=>`"${String(v).replaceAll('"','""')}"`
save('balance.csv','\ufeff'+[cols,...table].map(r=>r.map(toCSV).join(',')).join('\r\n')+'\r\n')
const md=(head,data)=>[head,head.map(()=>'---'),...data].map(r=>'| '+r.join(' | ')+' |').join('\n')
assert.equal(peers.length,63)
assert.ok(comparison.every(c=>c.slice(6).every(x=>Math.abs(x)<=7)))
assert.ok(rows.every(m=>m.front.hits>=m.samples[1].hits))
const text=`# เหมืองเกลียวเหล็ก S-03 · เสนอค่าสมดุล Lv.36–44

ภาพ 6 ตัวผ่านแล้ว · 18 แถวแยกตามชนิดและเลเวล · อิงระบบ b04609e44 · ยังไม่เชื่อมเข้าเกม

${md(cols.slice(0,10).concat(cols.slice(14,16)),table.map(r=>r.slice(0,10).concat(r.slice(14,16))))}

ดาเมจเป็นค่าก่อน DEF หนึ่งครั้งต่อรอบ เกราะพื้นฐานเท่าเลเวล ตัวคูณ 1 เมื่อไม่เจาะเกราะ ไม่มีการหัก DEF ซ้ำ EXP และ Job สองช่องแรกเป็นค่าฐาน สองช่องสุทธิใช้ผู้เล่นเดี่ยวเลเวลเท่ามอน อัตราล่า 75% ปัดลง ไม่รวมบัฟ ปาร์ตี้ หรือเพดานเลเวล ฮิตอ้างอิง 160 ทุก 0.55 วิ

## พาสซีฟและ Shield Break

${md(['มอน','พาสซีฟ','เริ่มโจมตีถึงโดน (วิ)','รอบขั้นต่ำ (วิ)','สตันมอน (วิ)','โบนัส','พฤติกรรม','การรับมือ'],groups.map(m=>[m.name,m.skill,m.delay/1000,m.period/1000,m.stun/1000,m.bonus+'%',m.details,m.counter]))}

ขณะมีโล่ ดาเมจ 65% ลง Shield ที่เหลือลง HP ส่วนเกินโล่เข้า HP ด้วย ฮิตที่ทำให้แตกยังไม่ได้โบนัส ฮิตถัดไประหว่างสตันจึงได้โบนัส โล่กลับมาเต็ม 5 วินาทีหลังพ้นสตันถ้ายังมีชีวิต เสนอให้การแตกยกเลิกท่าที่ค้างอยู่และท่าตั้งรับ ไม่มีสตันซ้ำจากการโจมตีพิเศษของมอน ใช้ท่าเป็นสัญญาณและหยุดการเคลื่อนที่ก่อนชนฉาก

## ค่าเฉลี่ยของเหมืองเทียบมอนเลเวลเดียวกันในวงสอง (%)

${md(['Lv.','แถวอ้างอิง','HP','Shield','ดาเมจ/วิ','EXP ฐาน','EXP/วิ 100','EXP/วิ 160','EXP/วิ 245'],comparison)}

เปรียบเทียบมอนปกติจากเนินรวงลม หุบสนระฆังเก่า เนินเหมยชายสน แอ่งจันทร์สะท้อน และที่ราบอัสนีบาต รวม ${peers.length} แถว ให้น้ำหนักเท่ากันต่อชนิดในเลเวลเดียวกัน ทุ่งกระดิ่งเกสรยังใช้มอน Lv.8–12 จึงไม่มีคู่เทียบ ดาเมจ/วิ รวมทุกจังหวะที่โดนหารด้วยคูลดาวน์ ใช้เป็นเพดานเชิงทฤษฎี

จำลองด้วย applyShieldHit และ expAfterLevelGap ของเกม ตีเข้าตัวหลังคำนวณเกราะ 100 ทุก 0.50 วิ, 160 ทุก 0.55 วิ และ 245 ทุก 0.70 วิ เริ่มฮิตแรกที่เวลา 0 จนล้ม ตีต่อเนื่อง ไม่คริติคอล ไม่เจาะโล่พิเศษ ไม่รวมการ์ด การเคลื่อนที่ การหลบ เวลาเดินระหว่างตัว และการรอเกิด เป็นการวัด EXP ต่อเวลาต่อสู้ล้วน ไม่ใช่รายได้จริงต่อชั่วโมง
คอลัมน์ฮิตจนล้มเมื่อโจมตีด้านหน้าจำลองเพิ่มเฉพาะด้านหน้า โดยให้มอนเริ่มหุบเกราะที่วินาทีแรกของรอบและเริ่มรอบใหม่หลังสตัน ใช้กรอบเวลาโดยประมาณ ไม่ได้รันการเคลื่อนที่หรือ AI จริง

[ภาพรวม](preview.png) · รันซ้ำจากรากคลังด้วย Node 24 \`node coord/ironwhorl-44/balance.mjs\` · [CSV](balance.csv) · [ภาพและตารางเลือกดู](balance.html)
`
save('balance.md',text)
save('balance.html',readFileSync(dir('template.html'),'utf8').replace('%%ART%%',readFileSync(dir('concept.png')).toString('base64')).replace('%%DATA%%',JSON.stringify({rows,comparison,groups,trials})))

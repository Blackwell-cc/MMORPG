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
import {applyShieldHit,levelBreak} from '../../packages/shared/src/rules/monster-shield.ts'

const dir=n=>new URL(n,import.meta.url), save=(n,s)=>writeFileSync(dir(n),s)
const roster=JSON.parse(readFileSync(dir('../ring-two-roster/snapshot.json'))).maps.find(m=>m.id==='spirit-wreck-01').species
// Raw rows are [HP, shield, single attack, Base EXP]. A successful hit is the only source of damage.
const traits=[
 ['lamp','ไฟตามลม',2540,410,1200,40,'เมื่อเห็นผู้เล่นครั้งแรก เพิ่มความเร็วเข้าหา 60% นานไม่เกิน 0.65 วิ หยุดเร่งในระยะ 60 หน่วยแล้ววาบกัด 1 ครั้ง ไม่โดนระหว่างวิ่ง เร่งใหม่เมื่อกลับจุดเกิดเท่านั้น','รอให้ไฟพุ่งมาหยุด แล้วก้าวหลบด้านข้าง',[[2090,505,76,155],[2175,522,79,160]]],
 ['knot','เงื่อนรัดข้อเท้า',3010,580,1200,40,'กัดระยะ 78 หน่วย ถ้าโดนจะลดความเร็วเดิน 20% นาน 1.20 วิ ไม่ลดความเร็วโจมตี ไม่ต่อเวลา และกันการรัดซ้ำจากทุกเงื่อน 4 วิหลังเริ่มติด','ถอยตอนปมคลายปาก พลาดแล้วหยุด 0.50 วิ',[[2240,590,91,164],[2330,608,95,169],[2395,618,99,174]]],
 ['bell','เสียงข้ามเงา',3200,720,1200,40,'ล็อกท่าตอนเริ่มรอบ ถ้าเป้าอยู่ใกล้กว่า 64 หน่วยจะคว่ำระฆังทุบเฉพาะวงใน มิฉะนั้นแกว่งลูกตุ้มส่งเสียงใส่วง 64–160 หน่วย โดนครั้งเดียว ไม่มีใบ้หรือสตัน','ลูกตุ้มแกว่งให้ชิดใต้ระฆัง ถ้าเห็นระฆังยกตัวตรงให้ถอยออก',[[2285,558,101,166],[2375,595,104,171],[2440,600,107,177]]],
 ['veil','ผ้าพลิกกระแส',2870,540,1150,45,'เมื่อเริ่มโจมตีจะพับตัวเลื่อนไปด้านข้างไม่เกิน 52 หน่วย แล้วตวัดผ้ากลับไปยังตำแหน่งเป้าเดิมในระยะ 126 หน่วย กว้าง 54 หน่วยครั้งเดียว ยังถูกตีได้ตลอด','ก้าวออกจากแนวชายผ้าตั้งแต่เห็นปมแดงส่าย ไม่ต้องไล่ตาม',[[2345,580,94,169],[2450,605,97,175],[2535,660,100,182]]],
 ['anchor','ปักสมอต้านคลื่น',3550,800,1150,45,'ก่อนฟาด สมอปักพื้น 0.55 วิแรกขณะมีโล่ ลดดาเมจจากด้านหน้า 120° ลง 20% แล้วถอนกวาดด้านหน้ารัศมี 136 หน่วยครั้งเดียว ป้องกันไม่ได้ระหว่างถอน','อ้อมด้านหลังหรือโจมตีหลังถอนสมอที่ 0.55 วิ เมื่อโล่แตกจะยกเลิกการตั้งรับ',[[2510,660,116,183],[2585,695,119,190],[2655,704,123,194],[2730,733,127,200]]],
 ['prow','ท้องเรือกลืนคลื่น',3900,960,1150,45,'เมื่ออ้าปาก ล็อกแนวหัวเรือแล้วสูบเป้าเข้ามาไม่เกิน 40 หน่วยใน 0.40 วิแรก เฉพาะด้านหน้า 70° ระยะ 188 หน่วย จากนั้นงับครั้งเดียวระยะ 148 หน่วยในแนวเดิม ไม่มีดาเมจตอนสูบ กันสูบซ้ำ 4 วิจากทุกลำ','ออกด้านข้างช่วงก่อนงับ 0.56 วิ หรืออ้อมท้ายเรือ หลังงับหยุด 0.90 วิทั้งโดนและพลาด',[[2650,703,130,194],[2735,730,136,201],[2815,735,142,206]]]
]
const groups=traits.map(([id,skill,period,delay,priorStun,priorBonus,details,counter,stats],i)=>{
 const [name,lo,hi]=roster[i]
 assert.equal(stats.length,hi-lo+1)
 const profiles=stats.map(([hp,shield,hit,exp],j)=>{
  const level=lo+j,job=jobExpFromBaseExp(exp),net=v=>expAfterLevelGap(v,level,level)
  const {stunMs:stun,bonusPct:bonus}=levelBreak(level)
  return {level,stun,bonus,hp,armor:level,shield,hit,exp,job,net:net(exp),netJob:net(job)}
 })
 return {key:'sw-'+id,name,skill,period,delay,priorStun,priorBonus,details,counter,profiles}
})
const rows=groups.flatMap(({profiles,...g})=>profiles.map(p=>({...g,...p})))
const peers=[...wind,...pine,...plum,...ring].filter(t=>t.level>=39&&t.level<=47).map(t=>{
 const move=t.attackCycle[0].move
 return {level:t.level,hp:t.maxHp,shield:t.shield.max,stun:levelBreak(t.level).stunMs,bonus:levelBreak(t.level).bonusPct,exp:t.exp,net:expAfterLevelGap(t.exp,t.level,t.level),hit:move.beats.reduce((s,b)=>s+b.damage,0),period:move.cooldownMs}
})
// Time starts with the first player hit. No travel, misses, skills, crits, extra break or party modifiers.
function simulate(m,power,interval,front=false,legacy=false){
 const def={max:m.shield,stunMs:m.stun,bonusPct:m.bonus}
 let t={hp:m.hp,shield:m.shield,stunUntil:0},start=0,refill=Infinity,first=0,breaks=0,bonusHits=0
 for(let n=1;n<=500;n++){
  const now=(n-1)*interval
  if(now>=refill){t.shield=def.max;refill=Infinity}
  // Optional guard stress case: every hit faces the front; guard cycle starts at t=0 or when stun ends.
  let scale=1
  if(front&&t.shield>0){
    const phase=(now-start)%m.period
    if(m.key==='sw-anchor'&&phase<550)scale=.8
  }
  const h=applyShieldHit(t,def,Math.round(power*scale),now)
  // Previous S-04 proposal used +40/45%, before the global cap. No HP multipliers outside BREAK.
  if(legacy && t.stunUntil>now){
    assert.equal(t.shield,0)
    h.hpAfter=Math.max(0,t.hp-Math.round(power*(100+m.bonus)/100))
  }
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
 const level=39+i,here=rows.filter(x=>x.level===level),there=peers.filter(x=>x.level===level)
 assert.ok(here.length&&there.length)
 const delta=f=>diff(avg(here,f),avg(there,f))
 return [level,there.length,delta(m=>m.hp),delta(m=>m.shield),delta(m=>m.hit*1000/m.period),delta(m=>m.exp),...trials.map(([d,i])=>delta(m=>m.net*1000/simulate(m,d,i).ms))]
})
assert.equal(rows.length,18)
assert.deepEqual([...new Set(rows.map(r=>r.level))],[39,40,41,42,43,44,45,46,47])
for(const g of groups){
 assert.ok(g.delay>0 && g.delay<g.period)
 for(let i=1;i<g.profiles.length;i++){
  for(const k of ['level','hp','shield','hit','exp','job'])assert.ok(g.profiles[i][k]>g.profiles[i-1][k],g.key+' '+k)
 }
 // The breaking hit cannot receive the vulnerability bonus; the end time is exclusive.
}
for(const g of rows){
 const def={max:104,stunMs:g.stun,bonusPct:g.bonus}
 const h=applyShieldHit({hp:800,shield:104,stunUntil:0},def,160,100)
 assert.equal(h.hpAfter,744)
 assert.equal(h.stunUntil,100+g.stun)
 const t={hp:h.hpAfter,shield:h.shieldAfter,stunUntil:h.stunUntil}
 assert.equal(applyShieldHit(t,def,160,h.stunUntil-1).hpAfter,744-Math.round(160*(1+g.bonus/100)))
 assert.equal(applyShieldHit(t,def,160,h.stunUntil).hpAfter,584)
}
assert.deepEqual([SHIELD_FLOW.splitPct,SHIELD_FLOW.refillAfterStunMs],[65,5000])
for(const m of rows){
 assert.equal(monsterArmorFactor(m.level,0,m.armor),1)
 m.samples=trials.map(([p,i])=>simulate(m,p,i))
 m.previous=trials.map(([p,i])=>simulate({...m,stun:m.priorStun,bonus:m.priorBonus},p,i,false,true))
 m.guarded=trials.map(([p,i])=>simulate(m,p,i,true))
 m.front=m.guarded[1]
 m.guarded.forEach((g,i)=>assert.ok(g.hits>=m.samples[i].hits))
 assert.ok(m.samples.every((s,i)=>s.hits>=m.previous[i].hits))
 assert.ok(m.samples.every(x=>x.first>0&&x.hits>x.first))
}
console.table(comparison)
console.log(rows.map(m=>[m.level,m.samples[1].first,m.samples[1].hits,m.front.hits,m.net,m.netJob].join('/')).join(' '))
save('profiles.json',JSON.stringify(groups.map(({priorStun,priorBonus,...g})=>g),null,2)+'\n')

const cols=['มอนสเตอร์','Lv.','HP','เกราะ','Shield','ดาเมจ','EXP','Job','EXP สุทธิ','Job สุทธิ','เริ่มท่าถึงโจมตี (วิ)','รอบ (วิ)','สตัน (วิ)','โบนัส','ฮิตแรกที่ BREAK','ฮิตจนล้ม','ฮิตจนล้มเมื่อโจมตีด้านหน้า','พาสซีฟ','เงื่อนไข','วิธีรับมือ']
const table=rows.map(m=>[m.name,m.level,m.hp,m.armor,m.shield,m.hit,m.exp,m.job,m.net,m.netJob,m.delay/1000,m.period/1000,m.stun/1000,m.bonus+'%',m.samples[1].first,m.samples[1].hits,m.front.hits,m.skill,m.details,m.counter])
const toCSV=v=>`"${String(v).replaceAll('"','""')}"`
save('balance.csv','\ufeff'+[cols,...table].map(r=>r.map(toCSV).join(',')).join('\r\n')+'\r\n')
const md=(head,data)=>[head,head.map(()=>'---'),...data].map(r=>'| '+r.join(' | ')+' |').join('\n')
assert.equal(peers.length,79)
assert.ok(comparison.every(c=>c.slice(2).every(x=>Math.abs(x)<=7)))

const text=`# สุสานเรือวิญญาณ S-04 · เสนอค่าสมดุล Lv.39–47

ภาพ 6 ตัวผ่านแล้ว · 18 แถวแยกตามชนิดและเลเวล · อิงระบบ ab75a84ef + G6.201 · ยังไม่เชื่อมเข้าเกม

${md(cols.slice(0,10).concat(cols.slice(12,16)),table.map(r=>r.slice(0,10).concat(r.slice(12,16))))}

ดาเมจเป็นค่าก่อน DEF หนึ่งครั้งต่อรอบ เกราะพื้นฐานเท่าเลเวล ตัวคูณ 1 เมื่อไม่เจาะเกราะ ไม่มีการหัก DEF ซ้ำ EXP และ Job สองช่องแรกเป็นค่าฐาน สองช่องสุทธิใช้ผู้เล่นเดี่ยวเลเวลเท่ามอน อัตราล่า 75% ปัดลง ไม่รวมบัฟ ปาร์ตี้ หรือเพดานเลเวล ฮิตอ้างอิง 160 ทุก 0.55 วิ

## ก่อนและหลังปรับ BREAK

${md(['มอน','Lv.',...trials.map(([d,t])=>d+' ทุก '+t/1000+' วิ')],rows.map(m=>[m.name,m.level,...m.samples.map((a,i)=>m.previous[i].hits+' → '+a.hits)]))}

ฮิตจนล้มแบบเดิม → ใหม่ ไม่ใส่แหวน ฮิตช้ากว่าช่วงสตันอาจไม่ได้โบนัสเลย ใช้สูตรตามเลเวลทั้งฝั่งสุสานและมอนวงสองที่นำมาเทียบ

[กติกา BREAK ทุกแมพ](break.md) · [ข้อเสนอดรอป](drops.md)

## พาสซีฟและ Shield Break

${md(['มอน','พาสซีฟ','เริ่มโจมตีถึงโดน (วิ)','รอบขั้นต่ำ (วิ)','สตันมอน (วิ)','โบนัส','พฤติกรรม','การรับมือ'],groups.map(m=>[m.name,m.skill,m.delay/1000,m.period/1000,m.profiles.map(p=>p.stun/1000).join(" / "),m.profiles.map(p=>p.bonus+"%").join(" / "),m.details,m.counter]))}

ขณะมีโล่ ดาเมจ 65% ลง Shield ที่เหลือลง HP ส่วนเกินโล่เข้า HP ด้วย ฮิตที่ทำให้แตกยังไม่ได้โบนัส ฮิตถัดไประหว่างสตันจึงได้โบนัส โล่กลับมาเต็ม 5 วินาทีหลังพ้นสตันถ้ายังมีชีวิต เสนอให้โล่แตกยกเลิกท่าที่ค้างอยู่รวมถึงการตั้งรับ การเคลื่อนที่และฮิตที่ยังไม่เกิด ไม่ต่อเวลาสตัน ไม่ล้างสถานะที่ติดไปแล้ว เมื่อฟื้นจึงเริ่มเตรียมท่าใหม่ ไม่มีพาสซีฟที่สตันผู้เล่น ใช้ท่าเป็นสัญญาณและหยุดการเคลื่อนที่ก่อนชนฉาก ทุกท่าตรวจแนวสิ่งกีดขวาง ไม่ตีหรือดูดทะลุผนัง ระยะและมุมวัดจากจุดกึ่งกลาง ไม่ใช้วงแสงบอกพื้นที่

### ตรวจการ์ดสมอฉีกภพ

จำนวนฮิตจนล้มในแต่ละช่องเรียงจากอ้อมหลัง / ตีด้านหน้าตลอด วัดที่มอนเริ่มตั้งรับพร้อมฮิตแรก

${md(['Lv.',...trials.map(([d,t])=>d+' ทุก '+t/1000+' วิ')],rows.filter(m=>m.key==='sw-anchor').map(m=>[m.level,...m.samples.map((a,i)=>a.hits+' / '+m.guarded[i].hits)]))}

## ค่าเฉลี่ยของสุสานเรือเทียบมอนเลเวลเดียวกันในวงสอง (%)

${md(['Lv.','แถวอ้างอิง','HP','Shield','ดาเมจ/วิ','EXP ฐาน','EXP/วิ 100','EXP/วิ 160','EXP/วิ 245'],comparison)}

เปรียบเทียบมอนปกติจากเนินรวงลม หุบสนระฆังเก่า เนินเหมยชายสน แอ่งจันทร์สะท้อน ที่ราบอัสนีบาต และเหมืองเกลียวเหล็ก รวม ${peers.length} แถว ให้น้ำหนักเท่ากันต่อชนิดในเลเวลเดียวกัน ทุ่งกระดิ่งเกสรยังใช้มอน Lv.8–12 จึงไม่มีคู่เทียบ ดาเมจ/วิ รวมทุกจังหวะที่โดนหารด้วยคูลดาวน์ ใช้เป็นเพดานเชิงทฤษฎี

จำลองด้วย applyShieldHit และ expAfterLevelGap ของเกม ตีเข้าตัวหลังคำนวณเกราะ 100 ทุก 0.50 วิ, 160 ทุก 0.55 วิ และ 245 ทุก 0.70 วิ เริ่มฮิตแรกที่เวลา 0 จนล้ม ตีต่อเนื่อง ไม่คริติคอล ไม่เจาะโล่พิเศษ ไม่รวมการ์ด การเคลื่อนที่ การหลบ เวลาเดินระหว่างตัว และการรอเกิด เป็นการวัด EXP ต่อเวลาต่อสู้ล้วน ไม่ใช่รายได้จริงต่อชั่วโมง
คอลัมน์ฮิตจนล้มเมื่อโจมตีด้านหน้าจำลองเพิ่มเฉพาะด้านหน้า โดยให้สมอฉีกภพเริ่มตั้งรับที่วินาทีแรกของรอบและเริ่มรอบใหม่หลังสตัน ใช้กรอบเวลาโดยประมาณ ไม่ได้รันการเคลื่อนที่หรือ AI จริง

รันซ้ำจากรากคลังด้วย Node 24 \`node coord/spirit-wreck-47/balance.mjs\` · [CSV](balance.csv) · [ภาพและตารางเลือกดู](balance.html)
`
save('balance.md',text)
save('balance.html',readFileSync(dir('template.html'),'utf8').replace('%%ART%%',readFileSync(dir('concept.png')).toString('base64')).replace('%%DATA%%',JSON.stringify({rows,comparison,groups,trials})))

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
const roster=JSON.parse(readFileSync(dir('../ring-two-roster/snapshot.json'))).maps.find(m=>m.id==='frostglass-basin-01').species
// Raw rows are [HP, shield, single attack, Base EXP]. A successful hit is the only source of damage.
const traits=[
 ['spark','ประกายไล่แสง',2800,410,'เห็นเป้าครั้งแรกพุ่ง 1.6 เท่านาน 0.6 วิ หยุดห่าง 55 หน่วยก่อนงับ ไม่ทำดาเมจระหว่างวิ่ง รีเซ็ตเมื่อกลับจุดเกิด','ถอยครึ่งก้าวตอนประกายหุบ',[[2360,585,89,169],[2390,592,90,176]]],
 ['pine','รากเกี่ยวเงา',3350,610,'ทุกรอบที่สองรากจะขดก่อนฟาดระยะ 90 หากโดนจะเดินช้าลง 20% นาน 1.2 วิ ไม่ทบ ไม่ต่อเวลา ภูมิคุ้มกันซ้ำ 4 วิ','อ้อมข้างเมื่อรากขด',[[2570,666,114,181],[2640,703,117,187],[2730,733,120,194]]],
 ['dew','ไหลย้อน',3170,530,'เมื่อโดนโจมตีประชิดครั้งแรกขณะมีโล่ ไหลถอยตามพื้นได้ 42 หน่วยโดยไม่ข้ามสิ่งกีดขวาง คูลดาวน์ 6 วิ ไม่หลบระหว่างง้างและไม่ยกเลิกดาเมจที่รับ','ต้อนเข้ามุมแล้วประชิด ระวังคลื่นแคบระยะ 146',[[2490,646,104,184],[2570,659,106,191],[2650,679,110,197]]],
 ['salt','ปากผลึกซ้อน',3600,690,'เมื่อศัตรูเข้าระยะ 78 กลีบปิดกัดสองครั้งที่ตำแหน่งเดิม ห่าง 0.32 วิ แบ่งดาเมจ 40 และ 60 เปอร์เซ็นต์ ถอยพ้นได้ การแตกโล่ยกเลิกคำกัดที่เหลือ','หลบทันทีที่กลีบตั้งแล้วสวนหลังคำที่สอง',[[2715,688,124,194],[2800,706,128,199],[2890,735,132,204]]],
 ['chime','กังวานสองชั้น',3800,790,'สลับทุบใกล้รัศมีต่ำกว่า 74 กับเสียงระฆังวงนอก 74–166 หน่วย ลูกตุ้มชี้ลงคือวงใน กางออกคือวงนอก หนึ่งฮิตต่อรอบ ไม่มีสตัน','เข้าใต้ปากระฆังขณะลูกตุ้มกาง',[[2770,741,137,203],[2910,785,144,207],[3040,833,148,211]]],
 ['rift','แกนผนึกเหมันต์',4160,950,'ขณะมีโล่และผลึกหุบใน 0.55 วิแรกของการง้าง ลดดาเมจที่มาจากด้านหน้า 20% พอแกนเปิดล็อกแนวแทงไกล 178 กว้าง 48 หน่วย ฮิตเดียว เมื่อ BREAK ยกเลิกท่าและการ์ด','อ้อมข้างหรือขยับออกแนวหลังแกนเปิด',[[3100,845,155,212],[3340,935,158,216],[3460,962,163,221]]]
]
const groups=traits.map(([id,skill,period,delay,details,counter,stats],i)=>{
 const [name,lo,hi]=roster[i]
 assert.equal(stats.length,hi-lo+1)
 const profiles=stats.map(([hp,shield,hit,exp],j)=>{
  const level=lo+j,job=jobExpFromBaseExp(exp),net=v=>expAfterLevelGap(v,level,level)
  const {stunMs:stun,bonusPct:bonus}=levelBreak(level)
  return {beats:id==="salt"?[Math.round(hit*.4),hit-Math.round(hit*.4)]:[hit],level,stun,bonus,hp,armor:level,shield,hit,exp,job,net:net(exp),netJob:net(job)}
 })
 return {key:'fg-'+id,name,skill,period,delay,details,counter,profiles}
})
const rows=groups.flatMap(({profiles,...g})=>profiles.map(p=>({...g,...p})))
const live=[...wind,...pine,...plum,...ring].filter(t=>t.level>=42&&t.level<=49).map(t=>{
 const move=t.attackCycle[0].move
 return {level:t.level,hp:t.maxHp,shield:t.shield.max,stun:levelBreak(t.level).stunMs,bonus:levelBreak(t.level).bonusPct,exp:t.exp,net:expAfterLevelGap(t.exp,t.level,t.level),hit:move.beats.reduce((s,b)=>s+b.damage,0),period:move.cooldownMs}
})
const jade=JSON.parse(readFileSync(dir('../jadecrag-monsters/profiles.json'))).models.flatMap(m=>m.profiles).filter(x=>x.level>=50&&x.level<=51).map(x=>({...x,stun:levelBreak(x.level).stunMs,bonus:levelBreak(x.level).bonusPct}))
const peers=[...live,...jade]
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
    if(m.key==='fg-rift'&&phase<550)scale=.8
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
const comparison=Array.from({length:10},(_,i)=>{
 const level=42+i,here=rows.filter(x=>x.level===level),there=peers.filter(x=>x.level===level)
 assert.ok(here.length&&there.length)
 const delta=f=>diff(avg(here,f),avg(there,f))
 return [level,there.length,delta(m=>m.hp),delta(m=>m.shield),delta(m=>m.hit*1000/m.period),delta(m=>m.exp),...trials.map(([d,i])=>delta(m=>m.net*1000/simulate(m,d,i).ms))]
})
assert.equal(rows.length,17)
assert.deepEqual([...new Set(rows.map(r=>r.level))],[42,43,44,45,46,47,48,49,50,51])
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
 assert.equal(m.beats.reduce((a,b)=>a+b,0),m.hit)
 m.samples=trials.map(([p,i])=>simulate(m,p,i))
 m.guarded=trials.map(([p,i])=>simulate(m,p,i,true))
 m.front=m.guarded[1]
 m.guarded.forEach((g,i)=>assert.ok(g.hits>=m.samples[i].hits))
 assert.ok(m.samples.every(x=>x.first>0&&x.hits>x.first))
}
assert.ok(comparison.every(row=>row.slice(2).every(x=>Math.abs(x)<6)))
for (const row of rows) groups.find(m=>m.key===row.key).profiles.find(p=>p.level===row.level).samples=row.samples
console.table(comparison)
console.log(rows.map(m=>[m.level,m.samples[1].first,m.samples[1].hits,m.front.hits,m.net,m.netJob].join('/')).join(' '))
save('profiles.json',JSON.stringify(groups.map(({...g})=>g),null,2)+'\n')

const cols=['มอนสเตอร์','Lv.','HP','เกราะ','Shield','ดาเมจ','EXP','Job','EXP สุทธิ','Job สุทธิ','เริ่มท่าถึงโจมตี (วิ)','รอบ (วิ)','สตัน (วิ)','โบนัส','ฮิตแรกที่ BREAK','ฮิตจนล้ม','ฮิตจนล้มเมื่อโจมตีด้านหน้า','พาสซีฟ','เงื่อนไข','วิธีรับมือ']
const table=rows.map(m=>[m.name,m.level,m.hp,m.armor,m.shield,m.hit,m.exp,m.job,m.net,m.netJob,m.delay/1000,m.period/1000,m.stun/1000,m.bonus+'%',m.samples[1].first,m.samples[1].hits,m.front.hits,m.skill,m.details,m.counter])
const toCSV=v=>`"${String(v).replaceAll('"','""')}"`
save('balance.csv','\ufeff'+[cols,...table].map(r=>r.map(toCSV).join(',')).join('\r\n')+'\r\n')
const md=(head,data)=>[head,head.map(()=>'---'),...data].map(r=>'| '+r.join(' | ')+' |').join('\n')
save('balance.md',[
 '# แอ่งเกลือเหมันต์ Lv.42–51 · ค่าที่รับแล้ว',
 'เกราะใช้เลเวลจริง ดาเมจต่อรอบก่อนเกราะผู้เล่น EXP และ Job เป็นค่าฐาน ช่องสุทธิแสดงเมื่อเลเวลตรงกันก่อนผลจากปาร์ตี้และบัฟ การตีที่ทำให้โล่แตกยังไม่ได้โบนัส สตันสั้นลง 8 มิลลิวินาทีต่อเลเวล โบนัสรวมอุปกรณ์ไม่เกิน 30% เกจฟื้นหลังจบสตัน 5 วินาที',
 md(cols.slice(0,17),table.map(a=>a.slice(0,17))),
 md(['มอนสเตอร์','พาสซีฟ','กลไก','รับมือ'],groups.map(x=>[x.name,x.skill,x.details,x.counter])),
 '## ส่วนต่างจากค่าเฉลี่ยรายเลเวล (%)',
 'เทียบ '+live.length+' โปรไฟล์ในเกมจากวงสอง Lv.42–49 และ '+jade.length+' โปรไฟล์ที่เจ้าของรับในหุบเขาศิลาหยก Lv.50–51 แยกจากข้อมูลเปิดจริง คิดฮิตหลังเกราะแบบยืนตีเท่ากันทุกตัว จำลองการตีปกติ ไม่รวมสกิล คริ การไล่เป้า และการ์ด เว้นคอลัมน์ตีด้านหน้าที่ทดสอบช่วงลดดาเมจของแกนผนึกด้วย รอบกลาง 160 ทุก 550 มิลลิวินาที ไม่ใช่ผลเล่นจริง',
 md(['Lv.','จำนวนอ้างอิง','HP','เกจโล่','ดาเมจต่อวินาที','EXP','EXP/วิ 100 ทุก 500ms','160 ทุก 550ms','245 ทุก 700ms'],comparison),
 '[CSV](balance.csv) · [ของดรอป](drops.md) · รันซ้ำด้วย node coord/frostglass-51/balance.mjs'
].join('\n\n')+'\n')

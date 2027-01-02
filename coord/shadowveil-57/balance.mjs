import { writeFileSync, readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { levelBreak, applyShieldHit } from '../../packages/shared/src/rules/monster-shield.ts'
import { jobExpFromBaseExp } from '../../packages/shared/src/rules/growth.ts'
import { expAfterLevelGap } from '../../packages/shared/src/data/progression.ts'
import { SHIELD_FLOW } from '../../packages/shared/src/data/group-combat.ts'

const file = path => new URL(path, import.meta.url)
// ป้ายชื่อ, Lv. เริ่ม, เวลาง้าง, รอบโจมตี (ms), [HP, Shield, ดาเมจต่อรอบก่อนเกราะ]
const design = [
  ['โคมกลืนแสง',45,430,2970,[[2530,634,103],[2620,656,106],[2710,690,110]]],
  ['ซุ้มศิลาเขมือบ',47,820,3980,[[2860,783,140],[2950,812,145],[3090,865,149]]],
  ['แพรคมธาร',49,540,3420,[[2950,762,129],[3220,880,133],[3320,910,137]]],
  ['ปมหนามเหมยราตรี',50,670,3860,[[3460,974,147],[3560,1006,152],[3660,1038,156],[3760,1070,160]]],
  ['เงาอีกฟาก',52,760,4090,[[3540,938,163],[3650,965,168],[3760,992,173],[3870,1019,178]]],
  ['ศาลาพันเขี้ยว',54,960,4620,[[3980,1110,191],[4110,1150,196],[4240,1190,201],[4370,1230,206]]]
]
function strikeCount(m,damage,interval){
  const def={max:m.shield,...levelBreak(m.level)}
  let state={hp:m.hp,shield:m.shield,stunUntil:0},refill=Infinity,first=0
  for(let n=1;n<=500;n++){
    const time=(n-1)*interval
    if(time>=refill){state.shield=def.max;refill=Infinity}
    const hit=applyShieldHit(state,def,damage,time)
    if(hit.broke){
      assert.equal(hit.bonusPct,0)
      if(!first)first=n
      refill=hit.stunUntil+SHIELD_FLOW.refillAfterStunMs
    }
    if(!hit.hpAfter){assert.ok(first&&first<n);return [first,n]}
    state={hp:hit.hpAfter,shield:hit.shieldAfter,stunUntil:hit.stunUntil}
  }
  throw Error(m.name)
}
const rows=design.flatMap(([name,start,delay,period,stats])=>stats.map(([hp,shield,hit],i)=>{
  const level=start+i,exp=level<50?[193,198,202,207,210][level-45]:Math.round(210+5.5*(level-49))
  const job=jobExpFromBaseExp(exp),net=expAfterLevelGap(exp,level,level)
  return {name,level,hp,armor:level,shield,hit,delay,period,exp,job,net,...levelBreak(level)}
}))
assert.deepEqual([...new Set(rows.map(m=>m.level))],Array.from({length:13},(_,i)=>45+i))
const ref=JSON.parse(readFileSync(file('../frostglass-51/profiles.json'),'utf8')).flatMap(g=>g.profiles.map(p=>({...p,period:g.period})))
for(const m of rows){
  assert.ok(m.period>m.delay && m.bonusPct<=15 && m.stunMs<=598)
  m.trials=[[100,500],[160,550],[245,700]].map(([d,t])=>strikeCount(m,d,t))
}
const avg=(a,f)=>a.reduce((sum,x)=>sum+f(x),0)/a.length
for(let lv=45;lv<=51;lv++){
  const delta=[m=>m.hp,m=>m.shield,m=>m.hit/m.period,m=>m.exp].map(f=>Math.round(100*(avg(rows.filter(m=>m.level===lv),f)/avg(ref.filter(m=>m.level===lv),f)-1)))
  console.log(lv,delta)
  assert.ok(delta.every(n=>Number.isFinite(n)&&Math.abs(n)<=12))
}
const detail=rows.map(m=>[m.name,m.level,m.hp,m.armor,m.shield,m.hit,m.delay,m.period,m.exp,m.job,m.net,m.stunMs,m.bonusPct+'%',...m.trials[1]])
const headings=['ชนิด','Lv.','HP','เกราะ','โล่','ดาเมจ','ง้าง ms','รอบ ms','EXP','Job','EXP สุทธิ','สตัน ms','โบนัส','แตกฮิตที่','ล้มฮิตที่']
const table=[headings,headings.map(()=>'---'),...detail].map(a=>'| '+a.join(' | ')+' |').join('\n')
writeFileSync(file('balance.md'),[
  '# ข้อเสนอค่าสู้ศาลาม่านเงา · 21 โปรไฟล์',
  'ดาเมจรวมต่อรอบก่อนหักเกราะ ค่า EXP และ Job ฐานก่อนตัวคูณ EXP สุทธิคำนวณเมื่อเลเวลเท่ากัน เกราะใช้เลเวลมอน ตามสูตรกลาง G6.190 ฮิตทำลายโล่ยังไม่รับโบนัส เกจกลับหลังสตันจบ 5 วินาที',
  table,
  'ทดสอบเวลาตีคงที่ 100 ทุก 500 ms, 160 ทุก 550 ms และ 245 ทุก 700 ms ตารางแสดงกรณีกลาง ยังไม่รวมพาสซีฟ การเดิน คลาส บัฟ คริ หรือการหลบ ค่าหลัง Lv.51 ใช้แนวโน้มจาก E-05 และ N-06 กับแผน EXP G4.56 ต้องตรวจการล่าอีกครั้งตาม G4.58 ไม่เปลี่ยนเพดานตัวละคร',
  '[กลับไปดูภาพและพาสซีฟ](README.md)\n'
].join('\n\n'))
console.log(rows.length,rows.length*3)

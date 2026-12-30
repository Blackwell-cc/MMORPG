// Run from the repo root with Node 24. No server, account or storage access.
import assert from "node:assert/strict";
import {readFileSync,writeFileSync} from "node:fs";
import {WIND_SPECIES} from "../../packages/shared/src/data/windward-monsters.ts";
import {applyShieldHit} from "../../packages/shared/src/rules/monster-shield.ts";
import {jobExpFromBaseExp} from "../../packages/shared/src/rules/growth.ts";
import {monsterArmorFactor} from "../../packages/shared/src/rules/novice.ts";
import {SHIELD_FLOW} from "../../packages/shared/src/data/group-combat.ts";
import {expAfterLevelGap} from "../../packages/shared/src/data/progression.ts";
const file=name=>new URL(name,import.meta.url);
const pine=JSON.parse(readFileSync(file("profiles.json"),"utf8"));
const types={plant:"พืช",wind:"ลม",water:"น้ำ",earth:"ดิน"};
const flatten=L=>L.flatMap(m=>m.profiles.map(p=>({
  key:m.key,name:m.name,element:m.element,ratio:m.ratio,skill:m.skill,period:m.period,windup:m.windup,
  first:m.params?.firstHitReductionPct??0,stun:m.stun,bonus:m.bonus,
  ...p,armor:p.level,job:jobExpFromBaseExp(p.exp),attack:p.hit+(p.echo||0)
})));
const candidates=flatten(pine),base=flatten(WIND_SPECIES);
assert.deepEqual(pine.map(m=>m.ratio),[.56,.69,.62,.65,1.04,1.16]);
assert.deepEqual(pine.map(m=>m.profiles.map(p=>p.level)),[[36,37],[37,38],[38,39],[39,40],[40,41,42],[42,43]]);
assert.deepEqual([SHIELD_FLOW.splitPct,SHIELD_FLOW.refillAfterStunMs],[65,5000]);
assert.equal(new Set(pine.map(m=>m.key)).size,6);
for(const row of candidates){
 assert.equal(monsterArmorFactor(row.level,0),1);
 assert.equal(expAfterLevelGap(row.exp,row.level,row.level),row.exp);
 for(const f of ["hp","hit","shield","exp","period","stun","bonus"])assert.ok(Number.isInteger(row[f])&&row[f]>0);
}
for(const m of pine) for(let i=1;i<m.profiles.length;i++) for(const k of ["hp","hit","shield","exp"])
 assert.ok(m.profiles[i][k]>m.profiles[i-1][k]);
for(const r of base)assert.equal(r.job,WIND_SPECIES.find(m=>m.key===r.key).profiles.find(p=>p.level===r.level).job);
function duel(m,power,interval){
 let state={hp:m.hp,shield:m.shield,stunUntil:0},refill=Infinity,firstBreak=0,breaks=0;
 const def={max:m.shield,stunMs:m.stun,bonusPct:m.bonus};
 for(let n=1;n<=300;n++){
  const now=(n-1)*interval;
  if(now>=refill){state.shield=def.max;refill=Infinity}
  const hit=Math.round(power*(n===1?1-m.first/100:1));
  const next=applyShieldHit(state,def,hit,now);
  if(next.broke&&!next.killed){
   firstBreak ||= n;breaks++;
   assert.equal(next.bonusPct,0);
   refill=next.stunUntil+SHIELD_FLOW.refillAfterStunMs;
  }
  if(next.killed)return {firstBreak,breaks,hits:n,seconds:now/1000,xpPerSec:m.exp/(n*interval/1000)};
  state={hp:next.hpAfter,shield:next.shieldAfter,stunUntil:next.stunUntil};
 }
 throw Error('No kill '+m.key)
}
// A hit at the exact stun deadline no longer receives the bonus.
for(const r of candidates){
 const def={max:r.shield,stunMs:r.stun,bonusPct:r.bonus};
 assert.equal(r.stun,r.bonus===45?1150:1200);
 const first=applyShieldHit({hp:r.hp,shield:1,stunUntil:0},def,100,1000);
 assert.equal(first.broke,true);
 assert.equal(first.bonusPct,0);
 const stunned={hp:first.hpAfter,shield:0,stunUntil:first.stunUntil};
 const bonusAt=t=>applyShieldHit(stunned,def,100,1000+t).bonusPct;
 assert.equal(bonusAt(r.stun-1),r.bonus);
 assert.equal(bonusAt(r.stun),0);
 assert.deepEqual([550,1100,1650].map(bonusAt),[r.bonus,r.bonus,0]);
 assert.deepEqual([700,1400].map(bonusAt),[r.bonus,0]);
}
const trials=[[100,500],[160,550],[245,700]];
const run=r=>({...r,samples:trials.map(t=>duel(r,...t))});
const all=candidates.map(run),wind=base.map(run);
const avg=(a,f)=>a.reduce((s,r)=>s+f(r),0)/a.length;
const stats=(list,fn)=>Array.from({length:7},(_,j)=>avg(list.filter(r=>r.level===36+j),fn));
function delta(fn){
 const a=stats(all,fn),b=stats(wind,fn);
 return (avg(a,(v)=>v)/avg(b,v=>v)-1)*100
}
const pct=x=>(x>0?"+":"")+x.toFixed(1)+"%";
const comparisons=trials.map(([hit,ms],i)=>[hit,ms,delta(m=>m.samples[i].hits),delta(m=>m.samples[i].xpPerSec)]);
const baseline=[delta(m=>m.hp),delta(m=>m.shield),delta(m=>m.exp),delta(m=>1000*m.attack/m.period)];
console.log("HP/Shield/EXP/attack per second",baseline.map(pct));
console.log("power, interval, hit count change, XP/s change",comparisons.map(([a,b,c,d])=>[a,b,pct(c),pct(d)]));
for(const r of all)console.log(r.key,r.level,r.hp,r.shield,r.hit,r.exp,r.job,r.samples[1].firstBreak,r.samples[1].hits,r.samples[1].seconds);
for(const [i,t] of trials.entries())console.log(t,stats(all,m=>m.samples[i].xpPerSec).map((a,j)=>pct((a/stats(wind,m=>m.samples[i].xpPerSec)[j]-1)*100)));

// Keep measured results separate from content data and ability tuning.
assert.equal(all.length*trials.length,39);
assert.equal(wind.length*trials.length,54);
assert.ok([...all,...wind].every(r=>r.samples.every(s=>s.firstBreak>0&&s.firstBreak<s.hits)));
const fmt=n=>Number(n.toFixed(2));
const fields=['ชื่อ','ธาตุ','Lv.','HP','เกราะอ้างอิง','Shield','ดาเมจต่อครั้ง','Base EXP','Job EXP','สตันมอน (วินาที)','โบนัสระหว่าง BREAK (%)','รอบโจมตี (วินาที)','พาสซีฟ','ฮิตแรกที่ BREAK (160 ทุก 550 ms)','ฮิตจนล้ม (160 ทุก 550 ms)'];
const rows=all.map(r=>[r.name,types[r.element],r.level,r.hp,r.armor,r.shield,r.hit,r.exp,r.job,r.stun/1000,r.bonus,r.period/1000,r.skill,r.samples[1].firstBreak,r.samples[1].hits]);
writeFileSync(file('balance.csv'),'\ufeff'+[fields,...rows].map(row=>row.join(',')).join('\r\n')+'\r\n');
const table=(heads,body)=>[heads,heads.map(()=>'---'),...body].map(r=>'| '+r.join(' | ')+' |').join('\n');
const md=[
 '# หุบสนระฆังเก่า · ค่าสู้ Lv.36–43',
 'G6.103 · เจ้าของรับค่าสู้อื่นแล้ว ลดเฉพาะเวลาสตันมอนสเตอร์หลัง BREAK ใช้แยกจากคลิปสาธิตที่ตั้ง HP 100 ยังไม่เปิดแมพหรือเปลี่ยนข้อมูลเกม',
 '[ตารางโต้ตอบ](balance.html) · [เปิดใน Excel](balance.csv) · [ข้อมูลต้นทาง](profiles.json) · [วิดีโอพาสซีฟ](passives.mp4)',
 'โบนัส +40% ใช้ 1.20 วิ และ +45% ใช้ 1.15 วิ ตีทุก 550 ms จึงได้สองฮิตโบนัสทั้งสองกลุ่ม หากตีทุก 700 ms ได้หนึ่งฮิต การสะเทือนของเต่ายังทำให้ผู้เล่นเสียหลัก 0.76 วิเท่าเดิม',
 '## ค่าต่อมอนสเตอร์หนึ่งตัว',
 'ดาเมจต่อการโจมตีโดนหนึ่งครั้งก่อน DEF ของผู้เล่น การโจมตีพิเศษใช้ดาเมจเดียวกัน ไม่มีฮิตแฝง EXP เต็มก่อนแบ่งปาร์ตี้ ตัวคูณ และส่วนต่างเลเวล Job EXP ปัดลงจากครึ่งหนึ่งของ Base EXP',
 table(['มอนสเตอร์','Lv.','HP','เกราะ','Shield','ดาเมจ','Base EXP','Job EXP','BREAK ฮิตที่','ล้มฮิตที่'],rows.map(r=>[r[0],...r.slice(2,9),r[13],r[14]])),
 'สองคอลัมน์ท้ายทดสอบดาเมจ 160 ทุก 550 มิลลิวินาที โล่ฟื้นได้ระหว่างการต่อสู้',
 '## พาสซีฟและจังหวะเปิดช่อง',
 table(['ตัว','ธาตุ','ขนาด','รอบโจมตี','เตรียมท่า','สตันมอน','ดาเมจเข้า HP เพิ่ม','พาสซีฟ'],pine.map(m=>[m.name,types[m.element],Math.round(m.ratio*100)+'%',m.period/1000+' วิ',m.windup/1000+' วิ',m.stun/1000+' วิ','+'+m.bonus+'%',m.skill+' · '+m.details])),
 'ขนาดร้อยละเทียบกับ Warrior รอบโจมตีนับจากเริ่มท่าถึงเริ่มท่าถัดไปเมื่ออยู่ในระยะตลอด เตรียมท่าคือเวลาก่อนออกท่า ไม่รวมช่วงพุ่งหรือกระโดด ผลต่อผู้เล่นต้องตีโดนเท่านั้น ถ้า BREAK ก่อนฮิต ให้ยกเลิกท่าที่ค้างอยู่ ดาเมจและผลที่ยังไม่เกิด พาสซีฟหอยลดฮิตแรกตามลำดับเซิร์ฟเวอร์ครั้งเดียวต่อชีวิต ใช้ร่วมกันทุกคนที่โจมตีตัวนั้น',
 'เกราะเป็นค่าอ้างอิงตามเลเวลใน monsterArmorFactor สำหรับระบบเจาะเกราะที่รองรับ ถ้าไม่เจาะ ตัวคูณเท่ากับ 1 ไม่มีการหัก DEF ซ้ำ เกจ Shield เป็นอีกส่วน ขณะมีโล่แบ่ง 65% ลงเกจ ปัดใกล้สุด ที่เหลือลง HP ส่วนที่เกินเกจลง HP โล่แตกและมอนยังรอดจึงสตัน โบนัสเริ่มที่ฮิตถัดไประหว่างสตัน ฟื้นเกจเต็ม 5 วินาทีหลังหมดสตันจาก BREAK ถ้าติดสตันอื่นอยู่ให้รอจนจบ',
 '## ทดสอบเทียบเนินรวงลม',
 'ใช้โค้ดร่วมของเกมที่ตรวจตรงกับ main 9e2d0e4a [เนินรวงลม](../../packages/shared/src/data/windward-monsters.ts) · [แบ่งดาเมจ](../../packages/shared/src/data/group-combat.ts) · [BREAK](../../packages/shared/src/rules/monster-shield.ts) · [เกราะ](../../packages/shared/src/rules/novice.ts) · [EXP](../../packages/shared/src/rules/growth.ts)',
 'เฉลี่ยชนิดมอนในเลเวลเดียวกันก่อน แล้วให้น้ำหนักแต่ละเลเวล 36–42 เท่ากัน นำค่าเฉลี่ยของสองแมพมาเทียบกัน ไม่มีเนินรวงลม 43 จึงต่อจากแมวป่า 42 โดยตรง',
 'เทียบเนินรวงลม HP '+pct(baseline[0])+' · Shield '+pct(baseline[1])+' · Base EXP ต่อตัว '+pct(baseline[2])+' · ดาเมจมอนตามรอบต่อวินาที '+pct(baseline[3])+' (คิดฮิตซ้ำของวาฬกับมังกรด้วย สมมติทุกฮิตโดน ไม่มีช่วงสตันหรือเดิน)',
 table(['ดาเมจต่อฮิต','ระยะห่างฮิต','จำนวนฮิตจนล้ม','Base EXP ต่อเวลา'],comparisons.map(([a,b,c,d])=>[a,b+' ms',pct(c),pct(d)])),
 'ทดสอบ 13 โปรไฟล์หุบสน และ 18 โปรไฟล์เนินรวงลม อย่างละ 3 แบบ รวม 93 กรณี ดาเมจคงที่หลังตัวคูณทั่วไปก่อนพาสซีฟหอย ไม่มีโบนัสเจาะโล่ ใช้ applyShieldHit และเงื่อนไขฟื้นเกจตามห้องเกม คิดเวลาเป็นจำนวนฮิตคูณรอบตีสำหรับการล่าต่อเนื่อง ไม่รวมเดินหาเป้าหมาย หลบ ผลัก สโลว์ การหยุดตี ปาร์ตี้ และอัตราเกิด จึงไม่ใช่ผลล่าจริงต่อชั่วโมง',
 table(['Lv.','ฮิตล้มเฉลี่ย เนิน / หุบ','EXP ต่อวินาที เนิน / หุบ','ส่วนต่าง EXP ต่อเวลา'],Array.from({length:7},(_,j)=>{
 const pair=fn=>[wind,all].map(list=>stats(list,fn)[j]);
 const [a,b]=pair(m=>m.samples[1].xpPerSec);
 return [j+36,pair(m=>m.samples[1].hits).map(fmt).join(' / '),[a,b].map(fmt).join(' / '),pct(100*(b/a-1))]})),
 'รันใหม่ด้วย Node 24 ที่รากคลัง `node coord/bell-pines-43/balance.mjs` ตัวสร้างและทดสอบอ่านข้อมูลเสนอเท่านั้น ชื่อ key เป็นชื่อภายในแบบร่าง งานต่อ G6.80 ให้เซิร์ฟเวอร์คำนวณและทดสอบกับผู้เล่นจริงในห้องทดสอบ G7.15 ดรอป G9.122 ตรวจสิทธิ์เข้าแมพ G17.3 ตรวจข้ามเครื่อง'
].join('\n\n')+'\n';
writeFileSync(file('balance.md'),md);
const html=readFileSync(file('balance-template.html'),'utf8').replace('/*INPUT*/',()=>JSON.stringify({all,wind,pine,trials,types,comparisons})).replace('/*ART*/',()=>readFileSync(file('scale.jpg')).toString('base64'));
writeFileSync(file('balance.html'),html);

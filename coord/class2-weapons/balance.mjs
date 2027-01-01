import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { PLUM_TYPES } from '../../packages/shared/src/data/plum-ridge-monsters.ts';
import { RING_TYPES } from '../../packages/shared/src/data/moon-storm.ts';
import { SHIELD_FLOW } from '../../packages/shared/src/data/group-combat.ts';
import { PART2_EXP_TO_NEXT } from '../../packages/shared/src/data/progression-part2.ts';
import { expAfterLevelGap } from '../../packages/shared/src/data/progression.ts';
import { jobExpFromBaseExp } from '../../packages/shared/src/rules/growth.ts';
import { applyShieldHit } from '../../packages/shared/src/rules/monster-shield.ts';
import { monsterArmorFactor } from '../../packages/shared/src/rules/novice.ts';
const save = (name, value) => writeFileSync(new URL(name, import.meta.url), value);
const average = (rows, read) => rows.reduce((sum, row) => sum + read(row), 0) / rows.length;
const rounded = v => Math.round(v);
const peers = [...PLUM_TYPES, ...RING_TYPES].filter(m => m.level >= 43 && m.level <= 49);
const reference = Array.from({length:7}, (_,i) => {
  const level=43+i, rows=peers.filter(m=>m.level===level);
  assert.ok(rows.length);
  return { level, count:rows.length, hp:rounded(average(rows,m=>m.maxHp)), shield:rounded(average(rows,m=>m.shield.max)), hit:rounded(average(rows,m=>m.attackCycle[0].move.beats.reduce((sum,b)=>sum+b.damage,0))), exp:rounded(average(rows,m=>m.exp)) };
});
const last = reference.at(-1);
for(let level=50;level<=64;level++) {
  const d=level-49;
  // Owner approved G4.56: Lv.49 base EXP 210, +5.5/level; no actual Lv.50+ peers yet.
  reference.push({level,count:0,hp:last.hp+95*d,shield:last.shield+22*d,hit:last.hit+4*d,exp:rounded(210+5.5*d)});
}
const species = [
  {name:'ภูตเขี้ยวหมอก',lo:50,hi:52,element:'ลม',role:'จู่โจมเร็ว',hp:.92,shield:.83,hit:.90,period:2700,windup:540,reach:145,move:'เขี้ยวลมฉีก',passive:'กระแสหมอก · เร่งไล่ 30% ใน 0.65 วิแรกเมื่อพบเป้า หยุดเมื่อเริ่มง้างหรือ BREAK ไม่ล่องหน',details:'ขนเงินบีบเข้าหาหน้ากากก่อนพุ่งเส้นตรงระยะ 145 หน่วย กว้าง 56 หน่วย ล็อกแนวตอนเริ่มง้าง ฮิตเดียว พัก 0.50 วิ',counter:'หลบด้านข้างก่อนพุ่ง แล้วสวนเมื่อหยุด'},
  {name:'ศิลากลืนลม',lo:52,hi:54,element:'ดิน',role:'เกราะหนัก',hp:1.06,shield:1.15,hit:1.06,period:3900,windup:900,reach:135,move:'ปากเกราะบดผา',passive:'เปลือกศิลา · ขณะชูเกราะง้างและมีโล่ ลดดาเมจเข้าด้านหน้า 20% นาน 0.6 วิ โล่แตกยกเลิก',details:'ชูปากเกราะสว่างเป็นสัญญาณแล้วงับในกรวย 100° ระยะ 135 หน่วย ฮิตเดียว พัก 0.75 วิ',counter:'อ้อมข้างหรือทำ BREAK ก่อนกรามงับ',guard:.8},
  {name:'อสูรกรงปีก',lo:54,hi:56,element:'ลม',role:'โจมตีสองจังหวะ',hp:.99,shield:.94,hit:1.08,period:3550,windup:690,reach:165,move:'คมขนไขว้',passive:'ท่าก้าวสันเขา · หลังฟันคู่จบถอยเฉียงไม่เกิน 35 หน่วยในช่วงพัก หยุดเมื่อชนและห้ามข้ามสิ่งกีดขวาง ยังคงรับดาเมจได้',details:'ชูคมขนแขนขวาแล้วฟันกรวย 90° ไขว้ซ้ายที่แนวเดิม ฮิตแรก 45% ฮิตสอง 55% หลังครั้งแรก 0.48 วิ ล็อกแนวตั้งแต่ง้าง พัก 0.65 วิ',counter:'หลบออกด้านข้างและรอฮิตสองจบก่อนสวน',split:[.45,.55]},
  {name:'อสรพิษผลึกเวหา',lo:56,hi:59,element:'น้ำ',role:'โจมตีระยะไกล',hp:.96,shield:.98,hit:1.08,period:3750,windup:820,reach:245,move:'หนามเยือกเวหา',passive:'ผลึกเย็น · ฮิตโดนลดความเร็วเดิน 20% นาน 0.65 วิ ไม่สะสม ไม่ตรึงเท้า',details:'ข้อต่อผลึกกางแล้วปล่อยคมผลึกเส้นตรง 245 หน่วย กว้าง 56 หน่วย แนวล็อกตั้งแต่ง้าง ฮิตเดียว ไม่มีดาเมจค้าง พัก 0.60 วิ',counter:'ออกจากแนวเส้นก่อนปล่อยผลึกหรือทำ BREAK'},
  {name:'ระฆังยักษ์พายุ',lo:59,hi:62,element:'ดิน',role:'ผู้พิทักษ์พื้นที่',hp:1.12,shield:1.17,hit:1.15,period:4450,windup:1000,reach:175,move:'เสียงระฆังสะเทือนผา',passive:'ร่างระฆังหนัก · ขณะโล่ยังอยู่เสนอให้ลดแรงผลัก 20% ยกเลิกเมื่อ BREAK (รอระบบรองรับ)',details:'มือศิลายกขึ้นและระฆังสว่างก่อนทุบวง 115 หน่วย ฮิตแรก 40% แล้วกระแทกวงกว้าง 175 หน่วย 60% หลัง 0.70 วิ ตำแหน่งศูนย์กลางล็อกตั้งแต่เริ่มง้าง พัก 0.90 วิ',counter:'ออกจากวงให้พ้นก่อนกระแทกครั้งที่สอง อย่ากลับทันทีหลังฮิตแรก',split:[.4,.6]},
  {name:'กริฟฟอนทัณฑ์เมฆา',lo:62,hi:64,element:'ลม',role:'ภัยคุกคามสูง',hp:1.14,shield:1.10,hit:1.17,period:4700,windup:900,reach:185,move:'กรงเล็บเมฆาทัณฑ์',passive:'กางปีกเจ้าเวหา · หลังลงกรงเล็บเสร็จ ถอยตั้งท่าไม่เกิน 55 หน่วยในช่วงพัก ยังคงถูกตีได้ มอนปกติระดับบนเสนอพบไม่บ่อย',details:'กางปีกส่งสัญญาณก่อนกระโจนระยะ 185 หน่วย แนวตรงกว้าง 95 หน่วย ล็อกปลายทางตอนง้าง ฮิตแรก 45% จากการลงเท้า ฮิตสอง 55% ตวัดกรงเล็บหลัง 0.60 วิที่จุดลง พัก 0.95 วิ',counter:'หลบออกจากแนวกระโจนและจุดลง รอกรงเล็บจบก่อนโจมตี',split:[.45,.55]},
];
function breakFor(level) {
  // G6.201 proposal from Monster Design (renumbered by lead): not merged into current main yet.
  return {stunMs:Math.max(400,950-8*(level-1)),bonusPct:Math.max(14,24-Math.floor(level/5))};
}
function simulate(m,damage,interval,front=false) {
  const shieldDef={max:m.shield,stunMs:m.stunMs,bonusPct:m.bonusPct};
  let state={hp:m.hp,shield:m.shield,stunUntil:0},refill=Infinity,firstBreak=0,breaks=0,start=0;
  for(let hits=1;hits<=500;hits++) {
    const now=(hits-1)*interval;
    if(now>=refill){state.shield=m.shield;refill=Infinity;}
    const guarded=front&&m.guard&&state.shield>0&&(now-start)%m.period<600;
    const hit=applyShieldHit(state,shieldDef,rounded(damage*(guarded?m.guard:1)),now);
    if(hit.broke&&!hit.killed){if(!firstBreak)firstBreak=hits;breaks++;start=hit.stunUntil;refill=hit.stunUntil+SHIELD_FLOW.refillAfterStunMs;}
    if(hit.killed)return {hits,ms:now,firstBreak,breaks};
    state={hp:hit.hpAfter,shield:hit.shieldAfter,stunUntil:hit.stunUntil};
  }
  throw Error('simulation did not finish');
}
const trials=[[100,500],[160,550],[245,700]];
const models=species.map(s => ({...s,profiles:Array.from({length:s.hi-s.lo+1},(_,i)=>{
  const level=s.lo+i,r=reference.find(x=>x.level===level),armor=level;
  const hp=rounded(r.hp*s.hp/5)*5,shield=rounded(r.shield*s.shield/5)*5,hit=rounded(r.hit*s.hit);
  const exp=level>=50?r.exp:rounded(r.exp*(s.role==='จู่โจมเร็ว'?.98:s.role==='เกราะหนัก'?1.02:1));
  const job=jobExpFromBaseExp(exp),net=expAfterLevelGap(exp,level,level),netJob=expAfterLevelGap(job,level,level);
  const split=s.split?[rounded(hit*s.split[0]),hit-rounded(hit*s.split[0])]:[hit];
  const m={level,hp,shield,armor,hit,split,exp,job,net,netJob,period:s.period,guard:s.guard,...breakFor(level)};
  const samples=trials.map(([d,t])=>simulate(m,d,t));
  const front=simulate(m,160,550,true);
  assert.equal(monsterArmorFactor(level,0,armor),1);
  assert.equal(split.reduce((sum,v)=>sum+v,0),hit);
  assert.ok(m.bonusPct+6<=30&&m.stunMs>0);
  assert.ok(samples.every(t=>t.hits>0&&t.ms>=0));
  assert.ok(front.hits>=samples[1].hits);
  return {...m,samples,front};
})}));
const rows=models.flatMap(s=>s.profiles.map(p=>({...p,name:s.name,element:s.element,role:s.role,move:s.move,windup:s.windup,reach:s.reach,details:s.details,counter:s.counter})));
assert.equal(rows.length,20);
assert.equal(Math.min(...rows.map(x=>x.level)),50);assert.equal(Math.max(...rows.map(x=>x.level)),64);
for(let level=50;level<=64;level++)assert.ok(rows.some(x=>x.level===level));
for(const s of models)for(let i=1;i<s.profiles.length;i++){const a=s.profiles[i-1],b=s.profiles[i];assert.ok(b.hp>=a.hp&&b.shield>=a.shield&&b.exp>=a.exp);}
const md=(head,body)=>[head,head.map(()=> '---'),...body].map(r=>'| '+r.join(' | ')+' |').join('\n');
const head=['มอนสเตอร์','Lv.','HP','เกราะ','Shield','ดาเมจรวม','EXP','Job','EXP สุทธิ','Job สุทธิ','BREAK (วิ)','โบนัส','ฮิตแรก BREAK','ฮิตจนล้ม','ฮิตด้านหน้า'];
const values=rows.map(m=>[m.name,m.level,m.hp,m.armor,m.shield,m.hit,m.exp,m.job,m.net,m.netJob,m.stunMs/1000,`${m.bonusPct}%`,m.samples[1].firstBreak,m.samples[1].hits,m.front.hits]);
const referenceTable=md(['Lv.','ตัวอย่างจริง','HP','Shield','ดาเมจรวม','EXP ฐาน'],reference.map(r=>[r.level,r.count||'ประมาณ',r.hp,r.shield,r.hit,r.exp]));
const profileTable=md(head,values);
const moveTable=md(['ชนิด','ธาตุเสนอ','บทบาท','พาสซีฟ','ท่าหลัก','ง้าง (วิ)','รอบ (วิ)','ระยะ','พฤติกรรม','วิธีรับมือ'],models.map(s=>[s.name,s.element,s.role,s.passive,s.move,s.windup/1000,s.period/1000,s.reach,s.details,s.counter]));
const expTable=md(['Lv.','EXP ฐาน','สุทธิต่อตัว','EXP ขึ้นขั้น','นาทีสมมติ 22 ตัว/นาที'],Array.from({length:15},(_,i)=>{const level=50+i,r=reference.find(x=>x.level===level),net=expAfterLevelGap(r.exp,level,level);return [level,r.exp,net,PART2_EXP_TO_NEXT[i],(PART2_EXP_TO_NEXT[i]/(22*net)).toFixed(1)];}));
const trialTable=md(['ชนิด','Lv.','100/0.5 วิ','160/0.55 วิ','245/0.7 วิ'],rows.map(m=>[m.name,m.level,...m.samples.map(t=>`${t.hits} ฮิต / ${(t.ms/1000).toFixed(2)} วิ`)]));
const csv=([head,...values].map(r=>r.map(v=>`"${String(v).replaceAll('"','""')}"`).join(',')).join('\r\n')+'\r\n');
save('balance.csv','\ufeff'+csv);
save('profiles.json',JSON.stringify({status:'proposed',source:'main d9c7561d0 + G6.201 proposal; Lv50–64 extrapolated',reference,models},null,2)+'\n');
save('balance.md',`# สันเขาวิหคเมฆา N-02 · เสนอค่าสู้ Lv.50–64\n\nภาพ V2 ผ่านเจ้าของและวางเทียบ Warrior แล้ว · ค่าชุดนี้ยังเป็นข้อเสนอ · 20 โปรไฟล์จากหกชนิด ใช้ข้อมูลมอนจริง main d9c7561d0 เทียบเนินเหมย แอ่งจันทร์ ที่ราบอัสนีบาตและเหมืองเกลียวเหล็ก ${peers.length} โปรไฟล์ · ระดับ 50–64 ไม่มีคู่เทียบจริง จึงประมาณ HP +95, Shield +22, ดาเมจ +4 ต่อเลเวลจากระดับ 49 และใช้ EXP ตาม G4.56 · ตรวจด้วย Node 24 \`node coord/jadecrag-monsters/balance.mjs\`\n\n## คู่เทียบ\n\n${referenceTable}\n\n## ค่าสู้รายเลเวล\n\n${profileTable}\n\nดาเมจเป็นผลรวมก่อน DEF ต่อหนึ่งรอบโจมตี เกราะเท่าระดับมอน EXP สุทธิเมื่อผู้เล่นเดี่ยวเลเวลเท่ากัน 75% ตาม G4.43 · เลเวล 50 ขึ้นไปเป็นการจำลองตามแผนหลังยกเพดาน G4.57 · ฮิตจากการโจมตี 160 ทุก 0.55 วิ ไม่รวมคริติคอล การหลบ สกิล อาชีพ หรือปาร์ตี้ · แบบด้านหน้าคิดโล่รับ 20% เฉพาะศิลากลืนลม · สูตร G6.201 (เลขหลังแก้งานชน ตาม G6-c14) รอหัวหน้าตรวจรวม: สตันลดจาก 950 ms ลง 8 ms ต่อเลเวล ต่ำสุด 400, โบนัส 24% ลบหนึ่งต่อ 5 เลเวล ต่ำสุด 14% และเผื่อแหวน +6 ไม่เกิน 30% · ไม่แก้สูตรร่วมในงานนี้\n\n## ท่าและพฤติกรรม\n\n${moveTable}\n\nท่าเวทและพาสซีฟเป็นข้อเสนอภาพและพฤติกรรม ระหว่างรอการตัดสินชนิดความเสียหายเวท G4.30 ยังไม่กำหนดให้ MDEF มีผลจริง · โล่แตกต้องตัดท่าง้างและการ์ด · ฮิตสองครั้งมีช่วงเตือนและแยกการตรวจโดน ไม่ทำดาเมจต่อเนื่องหรือ CC เกินที่ระบุ\n\n## เทียบแผน EXP Lv.50–64\n\n${expTable}\n\nใช้สมมติฐาน 22 ตัวต่อนาทีจากแผน 60 ชั่วโมง G4.56 เท่านั้น เป็นอัตราฆ่าจากการเล่นช่วงเดิมที่รวมการตีหมู่และสกิล ไม่ใช่ผลจากการจำลองตีเป้าเดี่ยวด้านล่าง ต้องวัดจริงทุกสายคลาส 2 เมื่อ G5.11/G4.58 พร้อม\n\n## ผลจำลองโจมตีต่อเนื่อง\n\n${trialTable}\n\nตรวจครบช่วง Lv.50–64 และ 60 การจำลอง (20 × 3) รวมกรณีโจมตีด้านหน้าอีก 20 การจำลอง สูตร EXP/Job/เกราะ/โล่อ่านจาก main โดยตรง ส่วน BREAK ใช้ค่าที่ทีม Monster Design เสนอ G6.201 ยังไม่ได้ผูก AI, จุดเกิด, ดรอป หรือทดสอบเกมออนไลน์ · ค่าพฤติกรรมรอรับก่อนทำภาพเคลื่อนไหวและระบบจริง\n`);
console.log(`Verified ${rows.length} profiles, ${peers.length} live peer profiles, ${rows.length*4} shield simulations and all levels 50–64.`);
console.table(models.map(s=>({name:s.name,levels:`${s.lo}–${s.hi}`,hp:`${s.profiles[0].hp}–${s.profiles.at(-1).hp}`,shield:`${s.profiles[0].shield}–${s.profiles.at(-1).shield}`,exp:`${s.profiles[0].exp}–${s.profiles.at(-1).exp}`})));

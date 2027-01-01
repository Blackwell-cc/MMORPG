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
for(let level=50;level<=53;level++) {
  const d=level-49;
  // Owner approved G4.56: Lv.49 base EXP 210, +5.5/level; no actual Lv.50+ peers yet.
  reference.push({level,count:0,hp:last.hp+95*d,shield:last.shield+22*d,hit:last.hit+4*d,exp:rounded(210+5.5*d)});
}
const species = [
  {name:'เศษศิลาเขี้ยวทมิฬ',lo:43,hi:44,element:'ดิน',role:'จู่โจมเร็ว',hp:.95,shield:.84,hit:.88,period:2700,windup:540,reach:150,move:'เขี้ยวลอยวาบ',passive:'แรงผลึกสะสม · เริ่มไล่เร็วขึ้น 35% ไม่เกิน 0.75 วิเมื่อพบเป้าครั้งแรก ยุติเมื่อเริ่มง้างหรือ BREAK',details:'เศษหินล้อมกรามก่อนล็อกเส้นพุ่ง 150 หน่วย โดนครั้งเดียว ไม่ติดตามเป้าระหว่างพุ่ง',counter:'หลบออกด้านข้างก่อนกรามพุ่ง มีช่วงหยุดหลังพุ่ง 0.50 วิ'},
  {name:'รากมารฉีกผา',lo:44,hi:46,element:'พืช',role:'คุมพื้นที่',hp:1,shield:.96,hit:1,period:3250,windup:700,reach:130,move:'รากไขว้ฉีกศิลา',passive:'ยางรากคำสาป · เดินช้าลง 30% 0.7 วิเมื่อฮิตโดน ไม่สะสม',details:'ยกรากคมขึ้นก่อนกวาดรูปกรวย 130 หน่วย ถ้าโดนเดินช้าลง 30% เป็นเวลา 0.7 วิ ไม่ซ้อนกับตัวเดียวกัน',counter:'เดินออกจากแนวกวาดตอนรากยกขึ้นหรือโจมตีจากด้านข้าง'},
  {name:'เนตรผนึกบรรพกาล',lo:45,hi:47,element:'ปกติ',role:'โจมตีระยะไกล',hp:.96,shield:1.02,hit:1.06,period:3550,windup:850,reach:250,move:'เนตรผนึกส่องคำสาป',passive:'วงผนึกตั้งระยะ · เมื่อเป้าอยู่ชิด ถอยไม่เกิน 60 หน่วยก่อนเริ่มรอบโจมตี หยุดที่ขอบชน',details:'แผ่นผนึกหมุนเข้าหาดวงตาแล้วฉายลำแสงเส้นตรง 250 หน่วย ล็อกแนวตั้งแต่เริ่มง้าง โดนครั้งเดียว',counter:'เดินพ้นเส้นก่อนตาประกบผนึกเต็ม ห้ามลำแสงหมุนตามผู้เล่น'},
  {name:'อสูรวังวนหยก',lo:46,hi:48,element:'น้ำ',role:'โจมตีสองจังหวะ',hp:.98,shield:.94,hit:1.08,period:3750,windup:700,reach:190,move:'กระแสย้อนผนึก',passive:'ร่างน้ำไหล · หลังคลื่นย้อนจบ ลอยเฉียงไม่เกิน 45 หน่วยในช่วงพัก หยุดเมื่อชนวัตถุ และยังถูกตีได้',details:'คลื่นพุ่งออกแล้วไหลย้อนตามเส้นเดิม แยกฮิต 45% และ 55% ของดาเมจรวม ฮิตย้อนช้ากว่าฮิตแรก 0.65 วิ',counter:'หลบแนวคลื่นขาไปและอย่ากลับเข้าทางเดิมจนคลื่นย้อนผ่าน',split:[.45,.55]},
  {name:'เพชฌฆาตศิลาหยก',lo:48,hi:51,element:'ดิน',role:'เกราะหนัก',hp:1.05,shield:1.13,hit:1.12,period:4050,windup:930,reach:145,move:'คมผาศิลา',passive:'เกราะคมหยก · ลดดาเมจด้านหน้า 20% นาน 0.6 วิขณะชูแขนและมีโล่',details:'ยกแขนคมหยกกันด้านหน้า 120° ลดดาเมจเข้า 20% ขณะมีโล่ 0.6 วิ แล้วฟันกรวยกว้าง ฮิตเดียว โล่แตกยกเลิกการ์ดและท่าที่ค้างทันที',counter:'อ้อมหลังช่วงยกแขน หรือหยุดโล่เพื่อเปิดช่องก่อนฟัน มีช่วงพักหลังฟัน 0.8 วิ',guard:.8},
  {name:'มฤตยูรอยแยกหยก',lo:50,hi:53,element:'ปกติ',role:'ภัยคุกคามสูง',hp:1.10,shield:1.12,hit:1.18,period:4400,windup:800,reach:175,move:'รอยแยกกรงเล็บคู่',passive:'แรงดันรอยแยก · ขณะมีโล่เคลื่อนที่เข้าประชิดแล้วล็อกแขนโจมตีสองแนว เมื่อโล่แตกยกเลิกกรงเล็บที่ยังไม่โดน',details:'ลิ่มศิลาด้านข้างกางออกแล้วแทงลงสองแนวที่ล็อกตั้งแต่เริ่มง้าง ฮิตแรก 40% ฮิตสอง 60% ตามหลัง 0.7 วิ ไม่มีดาเมจต่อเนื่องหรืออมตะ',counter:'หลบไปด้านข้างที่ลิ่มยังไม่กาง รอฮิตสองก่อนสวน มีช่วงพัก 0.9 วิ',split:[.4,.6]},
];
function breakFor(level) {
  // G6.190 proposal from Monster Design: not merged into current main yet.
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
assert.equal(rows.length,19);
assert.equal(Math.min(...rows.map(x=>x.level)),43);assert.equal(Math.max(...rows.map(x=>x.level)),53);
for(let level=43;level<=53;level++)assert.ok(rows.some(x=>x.level===level));
for(const s of models)for(let i=1;i<s.profiles.length;i++){const a=s.profiles[i-1],b=s.profiles[i];assert.ok(b.hp>=a.hp&&b.shield>=a.shield&&b.exp>=a.exp);}
const md=(head,body)=>[head,head.map(()=> '---'),...body].map(r=>'| '+r.join(' | ')+' |').join('\n');
const head=['มอนสเตอร์','Lv.','HP','เกราะ','Shield','ดาเมจรวม','EXP','Job','EXP สุทธิ','Job สุทธิ','BREAK (วิ)','โบนัส','ฮิตแรก BREAK','ฮิตจนล้ม','ฮิตด้านหน้า'];
const values=rows.map(m=>[m.name,m.level,m.hp,m.armor,m.shield,m.hit,m.exp,m.job,m.net,m.netJob,m.stunMs/1000,`${m.bonusPct}%`,m.samples[1].firstBreak,m.samples[1].hits,m.front.hits]);
const referenceTable=md(['Lv.','ตัวอย่างจริง','HP','Shield','ดาเมจรวม','EXP ฐาน'],reference.map(r=>[r.level,r.count||'ประมาณ',r.hp,r.shield,r.hit,r.exp]));
const profileTable=md(head,values);
const moveTable=md(['ชนิด','ธาตุเสนอ','บทบาท','พาสซีฟ','ท่าหลัก','ง้าง (วิ)','รอบ (วิ)','ระยะ','พฤติกรรม','วิธีรับมือ'],models.map(s=>[s.name,s.element,s.role,s.passive,s.move,s.windup/1000,s.period/1000,s.reach,s.details,s.counter]));
const expTable=md(['Lv.','EXP ฐาน','สุทธิต่อตัว','EXP ขึ้นขั้น','นาทีสมมติ 22 ตัว/นาที'],Array.from({length:4},(_,i)=>{const level=50+i,r=reference.find(x=>x.level===level),net=expAfterLevelGap(r.exp,level,level);return [level,r.exp,net,PART2_EXP_TO_NEXT[i],(PART2_EXP_TO_NEXT[i]/(22*net)).toFixed(1)];}));
const trialTable=md(['ชนิด','Lv.','100/0.5 วิ','160/0.55 วิ','245/0.7 วิ'],rows.map(m=>[m.name,m.level,...m.samples.map(t=>`${t.hits} ฮิต / ${(t.ms/1000).toFixed(2)} วิ`)]));
const csv=([head,...values].map(r=>r.map(v=>`"${String(v).replaceAll('"','""')}"`).join(',')).join('\r\n')+'\r\n');
save('balance.csv','\ufeff'+csv);
save('profiles.json',JSON.stringify({status:'owner-accepted-design',source:'main 14fd07441 + G6.190 draft; Lv50–53 extrapolated',reference,models},null,2)+'\n');
save('balance.md',`# หุบเขาศิลาหยก N-06 · เสนอค่าสู้ Lv.43–53\n\nภาพ V2 ผ่านเจ้าของและวางเทียบ Warrior แล้ว · เจ้าของรับสเตตัสและพาสซีฟ 2 ม.ค. 2027 · 19 โปรไฟล์จากหกชนิด ใช้ข้อมูลมอนจริง main 14fd07441 เทียบเนินเหมย แอ่งจันทร์ ที่ราบอัสนีบาตและเหมืองเกลียวเหล็ก ${peers.length} โปรไฟล์ · ระดับ 50–53 ไม่มีคู่เทียบจริง จึงประมาณ HP +95, Shield +22, ดาเมจ +4 ต่อเลเวลจากระดับ 49 และใช้ EXP ตาม G4.56 · ตรวจด้วย Node 24 \`node coord/jadecrag-monsters/balance.mjs\`\n\n## คู่เทียบ\n\n${referenceTable}\n\n## ค่าสู้รายเลเวล\n\n${profileTable}\n\nดาเมจเป็นผลรวมก่อน DEF ต่อหนึ่งรอบโจมตี เกราะเท่าระดับมอน EXP สุทธิเมื่อผู้เล่นเดี่ยวเลเวลเท่ากัน 75% ตาม G4.43 · เลเวล 50 ขึ้นไปเป็นการจำลองตามแผนหลังยกเพดาน G4.57 · ฮิตจากการโจมตี 160 ทุก 0.55 วิ ไม่รวมคริติคอล การหลบ สกิล อาชีพ หรือปาร์ตี้ · แบบด้านหน้าคิดโล่รับ 20% เฉพาะเพชฌฆาต · สูตร G6.190 รอหัวหน้ารวม: สตันลดจาก 950 ms ลง 8 ms ต่อเลเวล ต่ำสุด 400, โบนัส 24% ลบหนึ่งต่อ 5 เลเวล ต่ำสุด 14% และเผื่อแหวน +6 ไม่เกิน 30% · ไม่แก้สูตรร่วมในงานนี้\n\n## ท่าและพฤติกรรม\n\n${moveTable}\n\nท่าเวทเป็นแนวคิดภาพและพฤติกรรม ระหว่างรอการตัดสินชนิดความเสียหายเวท G4.30 ยังไม่กำหนดให้ MDEF มีผลจริง · โล่แตกต้องตัดท่าง้างและการ์ด · ฮิตสองครั้งมีช่วงเตือนและแยกการตรวจโดน ไม่ทำดาเมจต่อเนื่องหรือ CC เกินที่ระบุ\n\n## เทียบแผน EXP Lv.50–53\n\n${expTable}\n\nใช้สมมติฐาน 22 ตัวต่อนาทีจากแผน 60 ชั่วโมง G4.56 เท่านั้น ความเร็วล่าจริงต้องวัดทั้งห้าอาชีพหลังคลาส 2 พร้อม G4.58\n\n## ผลจำลองโจมตีต่อเนื่อง\n\n${trialTable}\n\nตรวจครบช่วง Lv.43–53 และ 57 การจำลอง (19 × 3) รวมกรณีโจมตีด้านหน้าอีก 19 การจำลอง สูตร EXP/Job/เกราะ/โล่อ่านจาก main โดยตรง ส่วน BREAK ใช้ค่าที่ทีม Monster Design เสนอ G6.190 ยังไม่ได้ผูก AI, จุดเกิด, ดรอป หรือทดสอบเกมออนไลน์ · ค่าพฤติกรรมผ่านแล้ว รอทำภาพเคลื่อนไหวและระบบจริง\n`);
console.log(`Verified ${rows.length} profiles, ${peers.length} live peer profiles, ${rows.length*4} shield simulations and all levels 43–53.`);
console.table(models.map(s=>({name:s.name,levels:`${s.lo}–${s.hi}`,hp:`${s.profiles[0].hp}–${s.profiles.at(-1).hp}`,shield:`${s.profiles[0].shield}–${s.profiles.at(-1).shield}`,exp:`${s.profiles[0].exp}–${s.profiles.at(-1).exp}`})));

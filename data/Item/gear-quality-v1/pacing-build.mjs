import {readFileSync,writeFileSync} from 'node:fs';
import {EXP_TO_NEXT,MAX_LEVEL} from '@upclass/shared/data/progression.ts';
import {roster,trial} from '../../Monster/hollowwood-levels/encounter.mjs';
import './pacing.js';
import './book.js';
import assert from 'node:assert/strict';
const local=f=>new URL(f,import.meta.url);
const read=f=>JSON.parse(readFileSync(local(f),'utf8'));
const {items,rules}=globalThis.GearBook;
const {derive,evaluate,seen}=globalThis.Pacing;
const quest=read('../../Quest/main-story/quests.json');
const forest=read('../../Quest/main-story/progression-revision.json').forestFollowUps.quests;
const rows=[];
const cutoff=level=>EXP_TO_NEXT.slice(0,level-1).reduce((a,b)=>a+b,0);
assert.equal(MAX_LEVEL,10,'Review map transitions after cap changes');
assert.equal(quest.quests.length,6);
function equipment(m){
 return m.design.drops.filter(r=>r.pool==='equipment').map(r=>{
  const key=r.catalogKey??r.itemTypeId;
  const it=items.find(x=>x.catalogKey===key);
  assert.equal(it.chance,r.chance);
  return {key,name:r.name,base:r.chance,sell:r.sellPrice,level:it.minLevel,icon:it.icon};
 });
}
for(const [i,q] of quest.quests.entries()){
 const hunt=i?q.objectives.find(o=>o.kind==='kill').target:{monsterDataKey:'leaf-slime',minLevel:1,quantity:3};
 const m=read('../../Monster/'+hunt.monsterDataKey+'.json');
 const xp=m.design.levelProfiles.find(p=>p.level===hunt.minLevel).exp;
 const to=quest.quests[i+1]?.recommendedLevel[0]??10;
 rows.push({map:m.design.mapId,name:m.name,level:hunt.minLevel,required:hunt.quantity,
    xp,reward:q.reward.experience,threshold:cutoff(to),to,gear:equipment(m)});
}
for(const q of forest){
 const m=roster.find(m=>m.key===q.key);
 const runs=m.design.levelProfiles.map(p=>trial(m,p.level));
 assert.ok(runs.every(r=>r.won));
 const seconds=runs.reduce((n,r)=>n+r.ms,0)/runs.length/1000+8;
 rows.push({map:m.design.mapId,name:m.name,level:q.targetLevel,required:q.count,seconds,gear:equipment(m)});
}
const relics=items.filter(it=>rules.relics.includes(it.catalogKey));
const relicBlue=relics.reduce((a,it)=>a+it.chance*rules.relicWeights[2]/10000,0);
const model={maps:['meadow-01','hollowwood-01'],minutes:[30,70],huntShare:.60,relicBlue,rows};
const route=derive(model);
const pct=n=>+(n*100).toFixed(5)+'%';
const out=[0,1].map((i)=>evaluate(model,route,i,model.minutes[i]));
let doc='# G7.24 · โอกาสได้ของฟ้าก่อนออกจากแมพ\n\n17 ธ.ค. 2026 · [ทดลองปรับเวลา](pacing.html) · [เรทตั้งต้น G7.23](odds.md) · [วิธีคำนวณ](pacing.js)\n\n';
doc+='เจ้าของรับเรทสำหรับทดลอง G7.25 แล้ว ดู [ห้องลองอุปกรณ์](../../../previews/hollowwood-fitting/) และ [สมุดอุปกรณ์](index.html) เทียบกับ G7.23 ยังไม่เปลี่ยนค่าที่เซิร์ฟเวอร์ใช้ เรทต่อครั้งคงที่สำหรับทุกคน เวลาเป็นตัวกำหนดจำนวนครั้งที่ได้ลุ้น ไม่มีการันตีหรือแจกตามเวลา\n\n';
doc+='| พื้นที่ | นาที | ตัวที่ล่า | ฟ้าอย่างน้อยหนึ่งชิ้น เดิม | เสนอ | จำนวนฟ้าเฉลี่ย | ขายหมดได้เงินเพิ่ม |\n|---|---:|---:|---:|---:|---:|---:|\n';
for(const [i,x] of out.entries()){
 doc+='| '+[rules.maps[model.maps[i]].name,model.minutes[i],x.total,pct(x.old),pct(x.now),x.expected.toFixed(3),x.extra.toFixed(2)].join(' | ')+' |\n';
 console.log(model.maps[i],x.total,x.old,x.now,x.extra,x.rows.map(r=>r.n));
}
doc+='\n## ตารางทางเลือกต่อมอนหนึ่งตัว\n\nทุกสีรวมโอกาสได้ชิ้นแล้ว หากมอนมีอุปกรณ์สองชิ้นให้แบ่งเป้าหมายตามสัดส่วนดรอปเดิม สุ่มแต่ละชิ้นแยกกัน คอลัมน์ท้ายเป็นโอกาสของชิ้นในแถวนั้นตลอดช่วงที่ล่าชนิดนั้น\n\n';
doc+='| มอน | ชิ้น | จำนวนล่า | ดรอปใหม่ | ขาว | เขียว | ฟ้า | ฟ้าก่อนย้าย |\n|---|---|---:|---:|---:|---:|---:|---:|\n';
for(const x of out)for(const r of x.rows)for(const g of r.gear)doc+='| '+[r.name,g.name,r.n,pct(g.base),...r.grades.map(v=>pct(v*g.base)),pct(g.after)].join(' | ')+' |\n';
for(const g of relics)doc+='| ทุกตัวในป่า | '+[g.name,out[1].total,pct(g.chance),'0%',pct(g.chance*.9),pct(g.chance*.1),pct(seen(g.chance*.1,out[1].total))].join(' | ')+' |\n';
doc+='\n## ทุ่งใบอ่อน\n\n[EXP 1–10](../../../packages/shared/src/data/progression.ts) รวม '+cutoff(10)+' · [เควสหกตอน](../../Quest/main-story/approved-balance.md) จ่าย Base EXP รวม '+route.slice(0,6).reduce((s,r)=>s+r.reward,0)+' ครั้งเดียว คำนวณต่อเนื่องโดยเก็บ EXP ส่วนเกินจากตอนก่อน เลือกมอนระดับต่ำสุดในช่วงแนะนำ ล่าพอให้หลังส่งงานถึงเลเวลแนะนำตอนถัดไป ระดับแนะนำไม่ใช่ข้อบังคับ\n\n';
doc+='| เป้า | ขั้นต่ำ | EXP ต่อตัว | รางวัล | EXP สะสมก่อนล่า | เป้าสะสม | ล่าจริงในแบบจำลอง | EXP หลังส่งก่อนตัดเพดาน |\n|---|---:|---:|---:|---:|---:|---:|---:|\n';
for(const r of route.slice(0,6))doc+='| '+[r.name+' Lv.'+r.level,r.required,r.xp,r.reward,r.start,r.threshold,r.count,r.end].join(' | ')+' |\n';
doc+='\n## สมมติฐานสำหรับใช้ซ้ำ\n\n';
doc+='- ทุ่งใช้เป้า 30 นาทีจาก [แผนสเกล](../../../docs/design/03-2-growth-path.md) จำนวนมอนคำนวณจาก EXP ส่วนการเปลี่ยนเวลาในสมุดเป็นกรณีเพิ่มหรือลดจำนวนล่าที่ความเร็วเท่าเดิม ไม่ใช่เวลาที่วัดจากผู้เล่นจริง\n';
doc+='- ป่าใช้สมมติฐาน Lv.10 → 17 จำนวน 7 ขั้น ขั้นละ 10 นาที จากกรอบ 5–15 นาที ใช้ 60% ของเวลาวนล่าหกชนิดเท่า ๆ กัน หนึ่งรอบคือ [เวลาสู้เฉลี่ย Warrior Lv.10](../../Monster/hollowwood-levels/levels.md) บวก 8 วินาทีเผื่อเดิน เก็บของ และรอเป้าถัดไป ให้ถึงจำนวนขั้นต่ำ [ตอน 7–12](../../Quest/main-story/progression-revision.md) เลเวลผู้เล่นยังตันที่ 10 และรางวัล EXP ป่ายังไม่กำหนด ตัวเลขป่าต้องปรับเมื่อได้ข้อมูลจริง\n';
doc+='- เป้าหมายต่อชนิดตลอดช่วง เกรดฟ้าในทุ่ง 2% ยกเว้นดาบกอบลิน 10% เพราะเปลี่ยนพื้นที่เร็ว ป่า 5% ต่อชนิด เรทฟ้าต่อครั้ง = 1 − (1 − เป้าหมาย) ยกกำลัง (1 ÷ จำนวนครั้ง) หารด้วยสัดส่วนฟ้าเพื่อหาเรทได้ชิ้น จำกัดเรทได้ชิ้นรวมที่ 2.5%, 5%, 2% ตามลำดับ ปัดเรทชิ้นเป็นหน่วย 0.01%\n';
doc+='- ขาว/เขียว/ฟ้าหลังได้ชิ้นคือ 65/25/10 สำหรับทุ่ง 55/25/20 สำหรับดาบพรานป่า และ 60/25/15 สำหรับป่า ยกเว้นมงกุฎและคทาคงกติกาสุ่มร่วมและเกรดเดิม รวมโอกาสฟ้า 0.006% ต่อมอนป่าหนึ่งตัว ม่วงและตำนานยังล็อก แหวนอำพันยังไม่สวมจึงไม่รวม\n';
doc+='- ระวังเงินเฟ้อโดยเฉพาะกอบลิน ดาบราคา 75 จาก 0.5% เป็น 5% เพิ่มเฉลี่ย 3.375 เหรียญต่อกอบลิน เปรียบเทียบรายได้กรณีขายทุกชิ้นก่อนเปิดจริง หากคงราคาเดิมต้องตรวจการฟาร์มซ้ำกับ G14.1 อีกครั้ง ควรบันทึกเวลาที่ล่าแต่ละชนิดจริง จำนวนต่อคน และโอกาสก่อนเปลี่ยนอาวุธ แล้วปรับตามค่ากลางผู้เล่น\n';
doc+='- ทดสอบจากรากคลังด้วย node --import tsx data/Item/gear-quality-v1/pacing-build.mjs และ node --test data/Item/gear-quality-v1/pacing.test.mjs เติม --write หลังคำสั่งแรกเพื่ออัปเดตไฟล์สรุป\n';
for(const [file,body] of [['pacing.md',doc],['route.js','globalThis.LevelRoute = '+JSON.stringify(model,null,2)+';\n']]){
 if(process.argv.includes('--write'))writeFileSync(local(file),body);
 else assert.equal(readFileSync(local(file),'utf8').replaceAll('\r',''),body,file);
}

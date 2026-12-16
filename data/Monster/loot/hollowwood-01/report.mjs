import {readFileSync,writeFileSync} from 'node:fs';
import {roster,trial,goblin} from '../../hollowwood-levels/encounter.mjs';
import './loot.js';
const {economy} = globalThis.HollowLoot;
const file = f=>new URL(f,import.meta.url);
const recipes=JSON.parse(readFileSync(file('recipes.json'),'utf8')).recipes;
const items=new Map(roster.flatMap(m=>m.design.drops.map(r=>[r.catalogKey,r])));
const n=x=>+x.toFixed(2);
const groups=[goblin,...roster].map(m=>{
  const {drops,habitat,levelProfiles}=m.design;
  const levels=levelProfiles.filter(p=>p.level>=10).map(p=>p.level);
  const seconds=levels.reduce((s,l)=>s+trial(m,l).ms,0)/levels.length/1000;
  const {expected,regular,empty}=economy(drops);
  return {name:m.name,habitat,levels,drops,seconds:n(seconds),per100:n(expected*100),
    regular:n(regular*100),empty:n(empty*100),perMin:n(expected*60/seconds)};
});
const [baseline,...monsters]=groups;
const crafts=recipes.map(r=>{
  const output=items.get(r.output);
  const cost=r.ingredients.reduce((sum,i)=>sum+i.qty*items.get(i.catalogKey).sellPrice,0);
  return {name:output.name,level:output.minLevel,parts:r.ingredients.map(i=>items.get(i.catalogKey).name+' ×'+i.qty).join(' + '),cost,sale:output.sellPrice};
});
let doc='# ป่าโพรงไม้ · สมุดดรอป G6.38\n\n';
doc+='ข้อเสนอ 16 ธ.ค. 2026 สำหรับ [หกตัว G6.37](../../hollowwood-levels/) · [สมุดทดลองในเครื่อง](index.html) · [สูตรคราฟต์](recipes.json) · [ทุ่งใบอ่อน](../meadow-01.md)\n\n';
doc+='เจ้าของขอของขาย วัตถุดิบ อุปกรณ์โจมตีและชุดสวมใส่ที่หลากหลาย การเลือกของ เรท ราคาใหม่ สูตรและการใช้สองระดับแรร์พร้อมกันยังรอตรวจ ราคาขายคือเหรียญที่ NPC รับซื้อต่อชิ้น ใช้ค่าร้านเดิมเมื่อมีทะเบียนแล้ว\n\n';
doc+='## รายได้ก่อนหักต้นทุน\n\n';
doc+='| เป้าหมาย | เวลาสู้เฉลี่ย (วิ) | มือเปล่า | ไม่รวมอุปกรณ์และแรร์ / 100 | ขายหมด / 100 | เหรียญ / นาทีสู้ |\n|---|---:|---:|---:|---:|---:|\n';
for(const g of groups)doc+='| '+[g.name,g.seconds,g.empty+'%',g.regular,g.per100,g.perMin].join(' | ')+' |\n';
doc+='\nเทียบกอบลินช่วง Lv.10–12 กับแต่ละชนิดแบบกระจายเลเวลเท่ากัน ใช้ Warrior Lv.10 ตีปกติตาม G6.37 เวลาไม่นับเดิน เก็บของ รอเกิด ฟื้นพลัง หรือค่ายา รายได้เป็นค่าเฉลี่ยระยะยาวเมื่อขายหมด ไม่ใช่เงินการันตี ของทั้งหกชนิดให้โอกาสเท่ากันทุกระดับในชนิดเดียวกัน จึงยังต้องวัดการเลือกฟาร์มตัวเลเวลต่ำกับเวลาเดินจริง\n\n';
doc+='เฉลี่ยหกชนิดน้ำหนักเท่ากัน '+n(monsters.reduce((s,g)=>s+g.per100,0)/6)+' เหรียญต่อ 100 ตัว แรร์ทั้งคู่รวมเพียง 17 เหรียญต่อ 100 ตัวโดยเฉลี่ย\n\n';
doc+='## ของแรร์ร่วมทุกตัว\n\n';
doc+='- หมวกผู้เฝ้าโพรง Lv.10 · 0.05% · 250 เหรียญ หมวกเปลือกไม้ขอบมอสประดับเมล็ดเรืองแสง ชิ้นสะสมช่องศีรษะ\n';
doc+='- ดาบเขี้ยวพฤกษา Lv.15 · 0.01% · 450 เหรียญ อาวุธมือขวาธีมเขี้ยวเมเปิล ใช้รูปลักษณ์เฉพาะป่า เสนอให้พลังเท่าดาบจ่าฝูงจันทราเพื่อให้คนที่ไม่มีของแรร์ยังตามทัน\n\n';
doc+='ต่อการตายที่มีสิทธิ์ดรอปหนึ่งครั้ง สุ่มเลข 0–9999 เพียงครั้งเดียวสำหรับกลุ่ม forest-relic เลข 0–4 ได้หมวก 5 ได้ดาบ ที่เหลือไม่ได้แรร์ รวม 0.06% ไม่มีทางได้สองชิ้นในครั้งเดียว ห้ามสุ่มซ้ำระดับแมพ รายตัวผู้เล่น หรือแยกสองแถวอิสระ ทุกแถวอื่นสุ่มแยกกัน ครั้งละ 1 ชิ้น ไม่เพิ่มเงินตรง ยาสำเร็จ LUK หรือ BREAK\n\n';
doc+='| จำนวนที่ล่า | โอกาสได้หมวกอย่างน้อยหนึ่ง | ดาบอย่างน้อยหนึ่ง | แรร์ใดก็ได้ |\n|---:|---:|---:|---:|\n';
for(const k of [100,1000,2000,10000])doc+='| '+[k,...[.0005,.0001,.0006].map(p=>n((1-(1-p)**k)*100)+'%')].join(' | ')+' |\n';
doc+='\n## จุดฟาร์มและของเฉพาะตัว\n\nตารางแต่ละตัวบวกแรร์ร่วมสองชิ้นด้านบน อุปกรณ์ทุกชิ้นสวมได้ทุกอาชีพ เลเวลในช่องใช้งานคือเลเวลผู้สวม เก็บไว้ก่อนได้ ช่องมือขวา มือซ้าย ลำตัว ขา และศีรษะแยกจากกัน\n\n';
const labels={material:'คราฟต์',trade:'ขายทั่วไป',collectible:'ขายราคาดี',treasure:'ของสะสม',herb:'ปรุงยา',equipment:'สวมใส่'};
for(const [i,m] of monsters.entries()){
  doc+='### '+(i+1)+' · ['+m.name+'](../../hollowwood-levels/'+roster[i].key+'.json) Lv.'+m.levels[0]+'–'+m.levels.at(-1)+' · '+m.habitat+'\n\n';
  doc+='| ของ | ใช้งาน | โอกาส | ขาย |\n|---|---|---:|---:|\n';
  for(const r of m.drops.filter(r=>r.pool!=='mapRare'))doc+='| '+[r.name,labels[r.pool]+(r.slot?' Lv.'+r.minLevel:''),n(r.chance*100)+'%',r.sellPrice].join(' | ')+' |\n';
  doc+='\n';
}
doc+='## เก็บไว้คราฟต์หรือขาย\n\n';
doc+='สมุนไพรใช้ต่อกับ [สูตรเดิม](../recipes.json) กลีบชบาแดงกับเยลลี่สไลม์ทำยา HP ดอกระฆังฟ้ากับเห็ดม่วงทำยา MP คู่ผสมหาได้ที่ทุ่ง ของขายเฉพาะตัวทั้ง 18 ชิ้นไม่ใช้ในสูตร\n\n';
doc+='เสนอให้คราฟต์ของธรรมดาได้ชิ้นละหนึ่ง สำเร็จแน่นอน ไม่มีค่าธรรมเนียม มูลค่าวัตถุดิบที่เสียสูงกว่ารับซื้อและต่ำกว่าซื้อจากร้านทั้งแปดสูตร ของแรร์ทั้งสองไม่มีสูตร\n\n';
doc+='| ผลผลิต | วัตถุดิบ | มูลค่าที่เสีย | ขายคืน |\n|---|---|---:|---:|\n';
for(const c of crafts)doc+='| '+[c.name,c.parts,c.cost,c.sale].join(' | ')+' |\n';
doc+='\n## ตรวจและส่งต่อ\n\n';
doc+='ใช้ design.drops ใน JSON หกตัวเป็นต้นทาง คีย์ hw- เป็นคีย์ทดลอง 26 ชนิดที่ itemTypeId ยังเป็น null ห้ามออกของด้วยคีย์เหล่านี้ในเซฟจริง อีก 10 ชิ้นใช้รหัสเดิม ทดสอบจากรากคลังด้วยคำสั่งนี้\n\n';
doc+='~~~sh\nnode --import tsx --test data/Monster/loot/hollowwood-01/loot.test.mjs data/Monster/hollowwood-levels/balance.test.mjs\nnode --import tsx data/Monster/loot/hollowwood-01/report.mjs\n~~~\n\n';
doc+='ใช้ --write ต่อท้ายคำสั่งที่สองเพื่อสร้างตารางและข้อมูลสมุดใหม่ เปิด index.html จากเครื่องเพื่อเลือกตัวและสุ่มจำลองเฉพาะในหน้านี้\n\n';
doc+='หลังรับแบบ ดู [กระดาน](../../../../task-board.md) G6.25 และ G6.39 ให้เซิร์ฟเวอร์ตรวจสิทธิ์และสุ่มครั้งเดียวต่อการตาย ทดสอบสองผู้เล่น ตายซ้ำ เก็บพร้อมกัน กระเป๋าเต็ม ขาย คราฟต์และเข้าใหม่ ดู G7.10 G7.13 G14.1 และ G5.2 ก่อนยืนยันผลสวม ราคาและเพดานเลเวล เตรียมไอคอน 26 ชิ้นและภาพสองชิ้นแรร์ตาม S15 ก่อนทดสอบสลับข้ามคลาส ห้ามผูกเควสบังคับกับของสุ่มแรร์\n';
for(const [name,body] of [['README.md',doc],['data.js','globalThis.book = '+JSON.stringify({baseline:baseline.per100,monsters,crafts},null,2)+';\n']]){
  if(process.argv.includes('--write'))writeFileSync(file(name),body);
  else if(readFileSync(file(name),'utf8').replaceAll('\r','')!==body)throw Error('Stale '+name);
}
console.table(groups.map(({name,per100,regular,empty,perMin})=>({name,per100,regular,empty,perMin})));

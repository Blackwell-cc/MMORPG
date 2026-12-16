import {readFileSync,writeFileSync} from 'node:fs';
import {roster,trial,goblin} from '../../hollowwood-levels/encounter.mjs';
import './loot.js';
const {economy} = globalThis.HollowLoot;
const file = f=>new URL(f,import.meta.url);
const recipes=JSON.parse(readFileSync(file('recipes.json'),'utf8')).recipes;
const catalog=JSON.parse(readFileSync(file('catalog.json'),'utf8')).items;
const items=new Map(Object.entries(catalog));
const gear=Object.values(catalog).filter(r=>r.slot).sort((a,b)=>a.icon.localeCompare(b.icon));
const bonus=item=>Object.entries(item.stats).filter(([,n])=>n).map(([k,n])=>k.toUpperCase()+' +'+n).join(' · ');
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
let doc='# ป่าโพรงไม้ · สมุดดรอป ตามถิ่น G6.40\n\n';
doc+='**อัปเดต G7.25** สมุดดรอปใช้ [เรททดลอง G7.24](../../../Item/gear-quality-v1/pacing.md) ที่เจ้าของรับแล้ว เปิด [ภาพเมื่อลองสวม](../../../../previews/hollowwood-fitting/) ได้จากแต่ละชิ้น ตาราง G6.40 ด้านล่างเก็บเป็นฐานเปรียบเทียบ\n\nข้อเสนอ 17 ธ.ค. 2026 สำหรับ [หกตัว G6.37](../../hollowwood-levels/) · [สมุดทดลองในเครื่อง](index.html) · [สูตรคราฟต์](recipes.json) · [ทุ่งใบอ่อน](../meadow-01.md)\n\n';
doc+='เจ้าของให้พักชุดหมาป่าทั้งสองไว้ ใช้ของจากมอนและพื้นที่จริง ชื่อ ภาพ สเตตัสและสูตรใหม่ยังรอตรวจ คงเรทและราคาขายต่อชิ้นจาก G6.38 เพื่อเทียบรายได้บนฐานเดียวกัน\n\n';
doc+='[ทะเบียนใหม่ 36 ชิ้น](catalog.json) · [ไฟล์ไอคอนแยกชิ้น](art/icons/) · [ภาพต้นฉบับ](art/source/) · [พรอมป์ต์ ImageGen](art/prompts.json)\n\n![อุปกรณ์](equipment.jpg)\n\n![วัตถุดิบและของขาย](materials.jpg)\n\n';
doc+='## อุปกรณ์และโบนัสเมื่อสวม\n\n| ภาพ | ชิ้น | Lv. | ช่อง | โบนัส | ที่มา |\n|---|---|---:|---|---|---|\n';
for(const r of gear)doc+='| <img width="60" src="'+r.icon+'"> | '+[r.name,r.minLevel,r.slot,bonus(r),r.description].join(' | ')+' |\n';
doc+='\nบวกครั้งเดียวต่อช่องเมื่อสวมครบเงื่อนไข ค่าอื่นเป็นศูนย์ อาวุธมือขวาเลือกทีละชิ้น สวมได้ทุกอาชีพ ไม่มีโบนัสเซ็ต ของในกระเป๋าไม่เพิ่มพลัง อุปกรณ์ซ้อน 1 ชิ้น ของอื่น 99 ชิ้น สเตตัสแยกจากสิทธิ์ใช้สกิลและธาตุของผู้เล่น การแปลงแต้มเป็นดาเมจจริงรอ G7.10 และ G4.5 สูตรยังปิดอยู่\n\n';
doc+='## รายได้ก่อนหักต้นทุน\n\n';
doc+='| เป้าหมาย | เวลาสู้เฉลี่ย (วิ) | มือเปล่า | ไม่รวมอุปกรณ์และแรร์ / 100 | ขายหมด / 100 | เหรียญ / นาทีสู้ |\n|---|---:|---:|---:|---:|---:|\n';
for(const g of groups)doc+='| '+[g.name,g.seconds,g.empty+'%',g.regular,g.per100,g.perMin].join(' | ')+' |\n';
doc+='\nเทียบกอบลินช่วง Lv.10–12 กับแต่ละชนิดแบบกระจายเลเวลเท่ากัน ใช้ Warrior Lv.10 ตีปกติตาม G6.37 เวลาไม่นับเดิน เก็บของ รอเกิด ฟื้นพลัง หรือค่ายา รายได้เป็นค่าเฉลี่ยระยะยาวเมื่อขายหมด ไม่ใช่เงินการันตี ของทั้งหกชนิดให้โอกาสเท่ากันทุกระดับในชนิดเดียวกัน จึงยังต้องวัดการเลือกฟาร์มตัวเลเวลต่ำกับเวลาเดินจริง\n\n';
doc+='เฉลี่ยหกชนิดน้ำหนักเท่ากัน '+n(monsters.reduce((s,g)=>s+g.per100,0)/6)+' เหรียญต่อ 100 ตัว แรร์ทั้งคู่รวมเพียง 17 เหรียญต่อ 100 ตัวโดยเฉลี่ย\n\n';
doc+='## ของแรร์ร่วมทุกตัว\n\n';
for(const r of gear.filter(item=>item.pool==='mapRare'))doc+='- '+r.name+' Lv.'+r.minLevel+' · '+n(r.sources[0].chance*100)+'% · '+r.sellPrice+' เหรียญ · '+bonus(r)+'\n';
doc+='\nคทากับดาบเขี้ยวเมเปิลมีแต้มรวมเท่ากัน เลือกสายเวทหรือกายภาพ และพกไว้สลับได้\n\n';
doc+='ต่อการตายที่มีสิทธิ์ดรอปหนึ่งครั้ง สุ่มเลข 0–9999 เพียงครั้งเดียวสำหรับกลุ่ม forest-relic เลข 0–4 ได้มงกุฎ 5 ได้คทา ที่เหลือไม่ได้แรร์ รวม 0.06% ไม่มีทางได้สองชิ้นในครั้งเดียว ห้ามสุ่มซ้ำระดับแมพ รายตัวผู้เล่น หรือแยกสองแถวอิสระ ทุกแถวอื่นสุ่มแยกกัน ครั้งละ 1 ชิ้น ไม่เพิ่มเงินตรง ยาสำเร็จ LUK หรือ BREAK\n\n';
doc+='| จำนวนที่ล่า | โอกาสได้มงกุฎอย่างน้อยหนึ่ง | คทาอย่างน้อยหนึ่ง | แรร์ใดก็ได้ |\n|---:|---:|---:|---:|\n';
for(const k of [100,1000,2000,10000])doc+='| '+[k,...[.0005,.0001,.0006].map(p=>n((1-(1-p)**k)*100)+'%')].join(' | ')+' |\n';
doc+='\n## จุดฟาร์มและของเฉพาะตัว\n\nตารางแต่ละตัวบวกแรร์ร่วมสองชิ้นด้านบน อุปกรณ์ทุกชิ้นสวมได้ทุกอาชีพ เลเวลในช่องใช้งานคือเลเวลผู้สวม เก็บไว้ก่อนได้ ช่องมือขวา มือซ้าย ลำตัว ขา และศีรษะแยกจากกัน\n\n';
const labels={material:'คราฟต์',trade:'ขายทั่วไป',collectible:'ขายราคาดี',treasure:'ของสะสม',herb:'ปรุงยา',equipment:'สวมใส่'};
for(const [i,m] of monsters.entries()){
  doc+='### '+(i+1)+' · ['+m.name+'](../../hollowwood-levels/'+roster[i].key+'.json) Lv.'+m.levels[0]+'–'+m.levels.at(-1)+' · '+m.habitat+'\n\n';
  doc+='| ภาพ | ของ | ใช้งาน | โอกาส | ขาย |\n|---|---|---|---:|---:|\n';
  for(const r of m.drops.filter(r=>r.pool!=='mapRare'))doc+='| '+['<img width="52" src="'+catalog[r.catalogKey].icon+'">',r.name,labels[r.pool]+(r.slot?' Lv.'+r.minLevel:''),n(r.chance*100)+'%',r.sellPrice].join(' | ')+' |\n';
  doc+='\n';
}
doc+='## เก็บไว้คราฟต์หรือขาย\n\n';
doc+='เสนอให้ดอกดาวชาดแทนกลีบชบาแดง และกล้วยไม้ม่านธารแทนดอกระฆังฟ้าแบบ 1 ต่อ 1 ใน [สูตรยาเดิม](../recipes.json) ใช้ร่วมกับเยลลี่สไลม์และเห็ดม่วงตามสูตร ของขายเฉพาะตัวทั้ง 18 ชิ้นไม่ใช้ในสูตร\n\n';
doc+='เสนอให้คราฟต์ของธรรมดาได้ชิ้นละหนึ่ง สำเร็จแน่นอน ไม่มีค่าธรรมเนียม มูลค่าวัตถุดิบที่เสียสูงกว่ารับซื้อทั้งแปดสูตร ของแรร์ทั้งสองไม่มีสูตร ยังไม่เปิดขายอุปกรณ์ชุดนี้ที่ร้าน\n\n';
doc+='| ผลผลิต | วัตถุดิบ | มูลค่าที่เสีย | ขายคืน |\n|---|---|---:|---:|\n';
for(const c of crafts)doc+='| '+[c.name,c.parts,c.cost,c.sale].join(' | ')+' |\n';
doc+='\n## ตรวจและส่งต่อ\n\n';
doc+='ต้นทางของอัตรารายตัวอยู่ใน design.drops ของ JSON มอน ส่วนข้อมูลสวมและพิกัดภาพดู catalog.json และ [frames](art/frames.json) ใช้ ImageGen ในตัวสร้าง 3 แผ่น แยกช่องด้วย node data/Monster/loot/hollowwood-01/extract.mjs (Chrome และ Playwright) คีย์ hw- เป็นคีย์ทดลอง 36 ชนิดที่ itemTypeId ยังเป็น null ห้ามใช้เป็นรหัสเซฟจริง ทดสอบจากรากคลังด้วยคำสั่งนี้\n\n';
doc+='~~~sh\nnode --import tsx --test data/Monster/loot/hollowwood-01/loot.test.mjs data/Monster/hollowwood-levels/balance.test.mjs\nnode --import tsx data/Monster/loot/hollowwood-01/report.mjs\n~~~\n\n';
doc+='ใช้ --write ต่อท้ายคำสั่งที่สองเพื่อสร้างตารางและข้อมูลสมุดใหม่ เปิด index.html จากเครื่องเพื่อเลือกตัวและสุ่มจำลองเฉพาะในหน้านี้\n\n';
doc+='หลังรับแบบ ดู [กระดาน](../../../../task-board.md) G6.25 และ G6.39 ให้เซิร์ฟเวอร์ตรวจสิทธิ์และสุ่มครั้งเดียวต่อการตาย ทดสอบสองผู้เล่น ตายซ้ำ เก็บพร้อมกัน กระเป๋าเต็ม ขาย คราฟต์และเข้าใหม่ ดู G7.10 G7.13 G14.1 และ G5.2 ก่อนยืนยันผลสวม ราคาและเพดานเลเวล เตรียมไอคอน 26 ชิ้นและภาพสองชิ้นแรร์ตาม S15 ก่อนทดสอบสลับข้ามคลาส ห้ามผูกเควสบังคับกับของสุ่มแรร์\n';
for(const [name,body] of [['README.md',doc],['data.js','globalThis.book = '+JSON.stringify({baseline:baseline.per100,monsters,crafts,catalog},null,2)+';\n']]){
  if(process.argv.includes('--write'))writeFileSync(file(name),body);
  else if(readFileSync(file(name),'utf8').replaceAll('\r','')!==body)throw Error('Stale '+name);
}
console.table(groups.map(({name,per100,regular,empty,perMin})=>({name,per100,regular,empty,perMin})));

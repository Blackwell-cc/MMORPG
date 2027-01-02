import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {dropOdds,rollDrops} from '../../packages/shared/src/rules/combat.ts';
import {gearCapOf} from '../../packages/shared/src/data/drop-rate.ts';
import {lootPrice,sellPriceOf} from '../../packages/shared/src/data/shop.ts';
import {ACCESSORY_GRADES,accessoryOf} from '../../packages/shared/src/data/accessories.ts';
import {CAPS} from '../../packages/shared/src/data/meadow-quality.ts';
import {RING_TYPES} from '../../packages/shared/src/data/moon-storm.ts';
import {FROST_GEAR} from '../../packages/shared/src/data/frostglass-gear.ts';
const file=f=>new URL(f,import.meta.url);
const save=(f,o)=>writeFileSync(file(f),o);
const source='d43feb3bf';
const models=JSON.parse(readFileSync(file('profiles.json'),'utf8')).models;
assert.equal(models.length,6);
const reg=JSON.parse(readFileSync(file('../../data/Item/accessories-v1/catalog.json'),'utf8')).items.find(x=>x.id==='acc-ember-core');
const currentAcc=accessoryOf(reg.id);
assert.equal(reg.level,50);assert.equal(reg.dropPpm,100);assert.equal(reg.stage,'future-map');assert.equal(reg.setId,null);assert.deepEqual(ACCESSORY_GRADES.map(g=>g.weight),[59,25,11,3,2]);
assert.ok(currentAcc);
// Loot sheet: each column is a species, rows are trade A, trade B, material A and material B.
const design=[
 {names:['เปลือกเมล็ดถ่านแตก','ใบถ่านแห้ง','แกนเมล็ดเพลิง','เส้นใยรากทนไฟ'],values:[15,12,19,15],uses:['ฝังแกนไฟในหัวขวาน','ถักสายรัดทนความร้อน']},
 {names:['กลีบบุปผาเพลิง','ก้านเกสรไหม้','ยางบุปผาอัคนี','ถุงเกสรทอง'],values:[16,13,20,16],uses:['เคลือบโลหะกันความร้อน','แต้มและย้อมแผงหมวกเพลิง']},
 {names:['เศษปลอกหินปูน','ก้อนคราบแร่ไอร้อน','ไอพุร้อนบรรจุขวด','มุกธารอุ่น'],values:[17,14,21,17],uses:['ช่วยชุบโลหะหลังตี','บุสนับขากันความร้อน']},
 {names:['เศษเกราะบะซอลต์','เขี้ยวแก้วดำบิ่น','ผลึกเกราะลาวา','แผ่นบะซอลต์แกร่ง'],values:[19,15,23,18],uses:['ฝังผลึกเกราะไหล่','ตีแผ่นเกราะและสนับเข่า']},
 {names:['เศษคมขวานผลึก','สายรัดเขม่าไฟ','แท่งโลหะอัคนี','แผ่นหนังทนไฟ'],values:[20,16,25,20],uses:['หลอมใบขวาน','พันด้ามและสายรัดเกราะ']},
 {names:['ผลึกสันหลังหัก','เศษข้อกำปั้นหิน','แกนหินหลอม','แผ่นเกล็ดลาวา'],values:[22,18,27,21],uses:['เสริมแกนอาวุธและเกราะ','ตีแผ่นรองคมขวาน']}
];
const pools=['trade','trade','material','material'];
const rawBps=[2700,2000,2500,1800];
const gear=[
 {id:'draft-ember-helm',name:'หมวกเขี้ยวเพลิงคลั่ง',slot:'head',source:1,bp:8,price:935,stats:{str:4,vit:4,dex:2,def:9},icon:0},
 {id:'draft-ember-body',name:'เกราะบะซอลต์คลั่ง',slot:'body',source:3,bp:6,price:1177,stats:{str:4,vit:6,agi:2,def:17},icon:1},
 {id:'draft-ember-legs',name:'สนับขาเถ้าทมิฬ',slot:'legs',source:2,bp:8,price:979,stats:{str:3,agi:4,vit:3,dex:2,def:9},icon:2},
 {id:'draft-ember-axe-main',name:'ขวานเขี้ยวลาวา · มือหลัก',slot:'right-hand',source:4,bp:5,price:1430,stats:{str:10,agi:4,dex:3,atk:45},icon:3,kind:'axe',hand:'one-handed'},
 {id:'draft-ember-axe-off',name:'ขวานเขี้ยวลาวา · มือรอง',slot:'left-hand',source:5,bp:6,price:1177,stats:{str:4,agi:4,vit:3,atk:6,def:14},icon:3,kind:'axe',hand:'one-handed'}
].map(g=>({...g,level:50,job:'Berserker',tier:2,pool:'equipment',setId:'draft-molten-fury'}));
const acc={id:reg.id,name:reg.name,level:reg.level,job:'all',slot:reg.slot,bp:reg.dropPpm/100,pool:'mapRare',price:1760,stats:{...reg.stats,...reg.baseBonus},orange:reg.orangeEffect,gradeDropPpm:reg.gradeDropPpm,icon:reg.icon,setId:'draft-molten-fury',source:'map',existing:true,stage:'future-map',priceStatus:'proposed using existing Shadowveil Lv50 bracelet price'};
assert.equal(sellPriceOf('acc-shadow-veil'),acc.price);
const tiers=[{count:3,bonus:{hp:55,mp:10}},{count:4,bonus:{damage:85,break:175}},{count:5,bonus:{damage:45,crit:95}}];
const gearStats=Object.fromEntries(gear.map(g=>[g.slot,g.stats]));
for(const [i,slot] of ['head','body','legs'].entries()){
  const g=gearStats[slot],base=FROST_GEAR[i];
  const points=Object.entries(g).filter(([k])=>k!=='def').reduce((n,[,v])=>n+v,0);
  assert.equal(points,Object.values(base.stats).reduce((a,b)=>a+b,0)+1);
  assert.equal(g.def,Math.ceil(base.bonus.def*1.1));
}
assert.equal(gearStats['right-hand'].atk,Math.round(FROST_GEAR[3].bonus.atk*1.1));
assert.equal(gear[3].icon,gear[4].icon);assert.ok(gearStats['left-hand'].def<FROST_GEAR[4].bonus.def);
const tierTotal={};for(const t of tiers)for(const [k,v] of Object.entries(t.bonus))tierTotal[k]=(tierTotal[k]??0)+v;
for(const [k,v] of Object.entries(tierTotal))assert.ok(v<=CAPS[k]);
// Validate the proposed family count for all optional slots, including possible G7.205 duplicate bracelet.
const slots=[...gear.map(g=>g.slot),'accessory-1','accessory-2'];
for(let mask=0;mask<(1<<slots.length);mask++) {
  const selected=slots.filter((_,i)=>mask&(1<<i));
  const groups=new Set(selected.map(s=>s.endsWith('-hand')?'hand':s.startsWith('accessory-')?'accessory':s));
  assert.ok(groups.size<=5);
  assert.equal(tiers.filter(t=>groups.size>=t.count).length,Math.max(0,groups.size-2));
}
const range=(lo,hi)=>lo===hi?String(lo):`${lo}–${hi}`;
const pct=x=>`${+(x*100).toFixed(5)}%`;
const groups=models.map((m,i)=>{
 const common=design[i].names.map((name,r)=>{
   const id=`draft-ember-loot-${r*6+i+1}`,pool=pools[r],basePrice=design[i].values[r];
   return {id,name,pool,bp:rawBps[r],basePrice,price:lootPrice(id,pool,basePrice),icon:r*6+i,use:r>=2?design[i].uses[r-2]:null};
 });
 const variants=[];
 for(const p of m.profiles){
   const lv=p.level, items=[...common,...(lv>=50?[...gear.filter(g=>g.source===i),acc]:[])];
   const table=items.map(({id,pool,bp})=>({itemTypeId:id,pool,chance:bp/10000,min:1,max:1,selection:'exclusive'}));
   const odds=dropOdds(table,lv),rows=items.map(g=>({...g,rate:odds.get(g.id)}));
   assert.equal(rows.length,odds.size);assert.ok(rows.every(x=>x.rate>0&&(!x.level||lv>=x.level)));
   assert.ok(table.reduce((a,r)=>a+r.chance,0)<=1);
   assert.ok(Math.abs(rows.slice(0,4).reduce((a,x)=>a+x.rate,0)-.387)<1e-10);
   assert.equal(rows.some(x=>x.id===acc.id),lv>=50);
   assert.equal(odds.get(acc.id),lv>=50?.0001:undefined);
   assert.ok(rows.slice(4).reduce((a,x)=>a+x.rate,0)<=gearCapOf(lv));
   assert.ok(rows.filter(x=>x.pool==='equipment').every(x=>x.rate===x.bp/20000));
   const total=rows.reduce((a,x)=>a+x.rate,0), expectedCommon=rows.slice(0,4).reduce((a,x)=>a+x.rate*x.price,0);
   const expectedResale=rows.reduce((a,x)=>a+x.rate*x.price,0);
   if(variants.length&&JSON.stringify(variants.at(-1).rows)===JSON.stringify(rows))variants.at(-1).hi=lv;
   else variants.push({lo:lv,hi:lv,rows,table,total,expectedCommon,expectedResale});
 }
 return {name:m.name,key:m.key,lo:m.lo,hi:m.hi,common,variants};
});
assert.equal(groups.reduce((n,g)=>n+g.hi-g.lo+1,0),19);
assert.equal(new Set(groups.flatMap(g=>g.variants.flatMap(v=>v.rows.map(r=>r.id)))).size,30);
const refs=RING_TYPES.filter(m=>m.codexKey.startsWith('sv-')&&m.level>=47).map(m=>{
 const odds=dropOdds(m.drops,m.level);return {level:m.level,name:m.name,commonValue:m.drops.filter(r=>r.pool==='trade'||r.pool==='material').reduce((a,r)=>a+odds.get(r.itemTypeId)*(sellPriceOf(r.itemTypeId)??0),0)};
});
for(const g of groups) for(const v of g.variants) for(let lv=v.lo;lv<=v.hi;lv++){
 const match=refs.filter(r=>r.level===Math.min(lv,57));assert.ok(match.length);
 const avg=match.reduce((n,r)=>n+r.commonValue,0)/match.length;
 assert.ok(v.expectedCommon/avg>=.9 && v.expectedCommon/avg<=1.17,`${g.name} ${lv} ${v.expectedCommon/avg}`);
}
const tests=[];
for(const [i,g] of groups.entries())for(const v of g.variants){
 const n=1000000, counts={};let seed=0x4152ce+i*313+v.lo*31;
 const rng=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return(seed>>>0)/4294967296};
 const allowed=new Set(v.rows.map(r=>r.id));
 for(let k=0;k<n;k++){const draw=rollDrops(v.table,rng,v.lo);assert.ok(draw.length<=1);if(draw.length){const id=draw[0].itemTypeId;assert.ok(allowed.has(id));counts[id]=(counts[id]??0)+1;assert.equal(draw[0].qty,1);}}
 for(const r of v.rows)assert.ok(Math.abs((counts[r.id]??0)-n*r.rate)<6*Math.sqrt(n*r.rate*(1-r.rate))+2);
 tests.push({name:g.name,lo:v.lo,hi:v.hi,n,counts});
}
assert.equal(tests.length,7);
const totalRolls=tests.reduce((a,t)=>a+t.n,0);
const md=(headers,rows)=>[headers,headers.map(()=> '---'),...rows].map(r=>'| '+r.join(' | ')+' |').join('\n');
const stats=g=>Object.entries(g.stats).map(([k,v])=>`${k.toUpperCase()} +${v}`).join(' · ');
const label=['ของขาย 11.61%','ของขาย 8.60%','วัตถุดิบ 10.75%','วัตถุดิบ 7.74%'];
const commonTable=md(['มอนสเตอร์ Lv.',...label],groups.map(g=>[`${g.name} ${g.lo}–${g.hi}`,...g.common.map(r=>`${r.name} · ${r.price} เหรียญ${r.use?' · '+r.use:''}`)]));
const gearTable=md(['ชิ้น','ช่อง','ค่าสเตตัสฐาน','แหล่งดรอป','โอกาสสุทธิ','ราคา'],gear.map(g=>[g.name,g.slot,stats(g),`${groups[g.source].name} Lv.${range(Math.max(50,groups[g.source].lo),groups[g.source].hi)}`,pct(g.bp/20000),g.price]));
const rates=md(['มอนสเตอร์','Lv.','อุปกรณ์และกำไล','โอกาสได้ของรวม','ไม่ได้ของ','มูลค่าทั่วไป/ตัว'],groups.flatMap(g=>g.variants.map(v=>[g.name,range(v.lo,v.hi),v.rows.slice(4).map(r=>`${r.name} ${pct(r.rate)}`).join(' / ')||'—',pct(v.total),pct(1-v.total),v.expectedCommon.toFixed(2)])));
const maxGear=Math.max(...groups.flatMap(g=>g.variants.map(v=>v.rows.slice(4).reduce((a,r)=>a+r.rate,0))));
save('drops.json',JSON.stringify({status:'owner-accepted-drops-and-equipment',source,gear,accessory:acc,tiers,grades:ACCESSORY_GRADES,groups,tests,reference:refs},null,2)+'\n');
const csvRows=groups.flatMap(g=>g.variants.flatMap(v=>v.rows.map(r=>[g.name,v.lo,v.hi,r.id,r.name,r.pool,r.bp,r.rate*100,r.price])));
save('drops.csv','\ufeff'+[['มอนสเตอร์','Lv.ต่ำสุด','Lv.สูงสุด','รหัสร่าง','ชื่อ','Pool','Raw bp','เรทสุทธิ (%)','ราคา'],...csvRows].map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n')+'\r\n');
save('drop-checks.json',JSON.stringify({source,profiles:19,objects:30,variants:tests.length,rolls:totalRolls,setCombinations:1<<slots.length,maxGearAndAccessory:maxGear,cap:gearCapOf(50),status:'passed',tests},null,2)+'\n');
save('drops.md',`# G6.225 · ลานผาอัคนี S-01 · ข้อเสนอไอเทมดรอป Lv.47–58\n\nเจ้าของรับภาพ V3 และค่าสู้/พาสซีฟ 6 ตัวแล้ว · **เจ้าของรับภาพไอเทม ชุด และเรทดรอปแล้ว** · 24 ของทั่วไป, อุปกรณ์ Berserker 5 ชิ้น และกำไลเดิม 1 ชิ้น รวม 30 รหัสตามแผน · 28 ภาพใหม่ (24 + 4 แบบอุปกรณ์; ขวานสองรหัสใช้ต้นฉบับเดียวกัน) · รหัส draft ใช้คำนวณเท่านั้น ยังไม่จอง itemTypeId จริง\n\n[ดูภาพรวมไอเทมพร้อมแหล่งดรอป](drops-review.png) · [เปิดหน้าตรวจ](drops-review.html)\n\n## ของทั่วไปจากมอนทั้งหก\n\n![ไอคอนใหม่ 24 ชนิด](loot-v1.png)\n\nแต่ละคอลัมน์ซ้ายไปขวาตรงกับลำดับหกมอนตามตาราง แถว 1–4 ตรงกับของขายสองชนิดและวัตถุดิบสองชนิด · ของทุกชิ้นสัมพันธ์กับรูปร่างมอน V3 วัตถุดิบระบุแนวทางใช้ในงานคราฟต์ภายหลัง ราคาขายมาจาก lootPrice มาตรฐานเกม ยังไม่มีสูตรคราฟต์ใหม่\n\n${commonTable}\n\nของทั่วไปตกสุทธิรวม 38.70% ต่อตัว เลือกใช้เรทที่ศาลาม่านเงาออนไลน์แล้ว: ก่อนลดอัตรา 27/20/25/18% คูณ 0.43 ตาม G6.109 · เรทต่อการล้มหนึ่งตัว ก่อนบัฟและปาร์ตี้ · ราคาซื้อขายคิดหลังตัวคูณ 2.3 · เทียบมูลค่าขายทั่วไปต่อการฆ่ากับศาลาม่านเงารุ่น ${source} ตามเลเวล; Lv.58 เทียบ Lv.57 ล่าสุด (ยังไม่ใช้เป็นข้อสรุปเรื่องรายได้ต่อเวลา)\n\n## เซ็ตเพลิงคลั่งบะซอลต์ · Berserker Lv.50\n\n![ชุดและขวานต้นแบบ](equipment-v1.png)\n\nเลือกเสนอหนึ่งสายเพื่อสอดคล้อง G7.196 และธีมมอนผลึก/ขวาน · เฉพาะ Berserker ขั้น 2; คลาส 1 Warrior และ Lion Knight สวมชุดเฉพาะสายนี้ไม่ได้ · ช่อง head, body (รวมแขน/ไหล่), legs (รวมรองเท้า) และขวานมือหลัก/มือรอง ขวานใช้ต้นฉบับเดียวแต่รหัสและสเตตัสคนละชิ้น · เกราะเทียบราชสีห์เหมันต์ Lv.45 เพิ่มงบค่าสเตตัสชิ้นละ 1 และ DEF +10% ปัดขึ้น · ขวานมือหลัก ATK +45 มือรองเพิ่ม ATK เล็กน้อยกับ DEF ต่ำกว่าโล่ (บทบาทจู่โจมของ Berserker) · ค่าสู้คลาส 2 และการสวมจริงรอตรวจ G4.58/G5.11\n\n${gearTable}\n\nคงเพดานเลเวลตัวละคร 50 คลาส 2 ยังล็อก · ทุกชิ้นสวมต้องผ่านเงื่อนไขคลาสกับเลเวล · เสนอให้ตกจากมอน Lv.50+ เก็บรอได้ตามแบบที่เจ้าของรับของ Shadow Fang · แผนเกรดอุปกรณ์ห้าเกรด ขาว 59% เขียว 25% ฟ้า 11% ม่วง 3% ส้ม 2% และออปชัน 0/1/2/3/3 ไม่ซ้ำ ตามชุด E-03; ต้องให้หัวหน้าผูกเส้นทาง rollDropQuality และชนิดขวานเมื่อเชื่อมจริง ไม่เปลี่ยนระบบปัจจุบันในงานภาพ\n\n## เครื่องประดับและโบนัสเซ็ต\n\n![กำไลแก่นอัคนีจากทะเบียนเดิม](../../art/final/accessories-v1/icons/acc-ember-core.png)\n\n**กำไลแก่นอัคนี** (acc-ember-core) Lv.50 ทุกอาชีพ · STR +5 INT +4 VIT +3 HP +88 MP +52 · ส้มเพิ่มดาเมจ +0.85% ตามทะเบียนเดิม · โอกาสดรอป 0.01% จากมอนประจำถิ่นทุกชนิดที่ Lv.50–58 (เฉลี่ย 1 ใน 10,000 ตัว) · ราคาขาย 1,760 เสนอเทียบกำไล Lv.50 ของศาลาม่านเงา · หลังชนะดรอปใช้เกรดเดิม 59/25/11/3/2%; ส้มสุทธิ 0.0002% · เสนอผูกครอบครัวชุดเพลิงคลั่งบะซอลต์โดยทีม G7.193 จากสถานะ future-map เมื่อเชื่อมแหล่งมอนจริง\n\n| จำนวนหมวดที่สวม | โบนัสสะสมเพิ่ม |\n| --- | --- |\n| 3 | HP +55 MP +10 |\n| 4 | ดาเมจ +0.85% ทำลาย Shield +1.75% |\n| 5 | ดาเมจ +0.45% คริติคอล +0.95% |\n\nหมวก เสื้อ กางเกง กลุ่มมือ และกำไลคือ 5 หมวด · ขวานสองมือรวมหมวดเดียวตาม G7.193 · กำไลเกรดใดก็นับเท่ากันเมื่อสวมกับชุดที่มีสิทธิ์ · G7.205 ออนไลน์แล้วในรุ่น de3031257 กำไลซ้ำไม่เพิ่มจำนวนหมวดซ้ำ · โบนัสรวมเมื่อครบ 5 หมวด HP +55 MP +10 ดาเมจ +1.30% ทำลายโล่ +1.75% คริติคอล +0.95% ภายใต้เพดานปัจจุบัน\n\n## เรทสุทธิต่อเลเวล\n\n${rates}\n\nเรทอุปกรณ์รวมกับกำไลสูงสุด ${pct(maxGear)} ต่ำกว่าเพดาน ${pct(gearCapOf(50))} · มอนหนึ่งตัวให้ไอเทมไม่เกินหนึ่งชิ้นต่อการสุ่มก่อนบัฟ · ค่าเฉลี่ยขายไม่รวมอุปกรณ์หรือกำไลในตารางด้านบน\n\nตรวจเรทจริงจาก dropOdds และจำลอง rollDrops ${totalRolls.toLocaleString('en-US')} ครั้งผ่านทั้ง ${tests.length} รูปแบบตาราง ครบ 19 โปรไฟล์ · ตรวจการนับหมวด ${1<<slots.length} รูปแบบรวมกำไลซ้ำ · ภาพและเรทได้รับแล้ว ไม่มีอะไหล่สวม/อาวุธ runtime ใหม่หรือการเปิดคลาส 2 · [ภาพลองสวม](fit/party.png) บนโครง Berserker ตาม G7.198 และ G7.196 รอเจ้าของรับ\n\n[CSV รายเลเวล](drops.csv) · [ข้อมูลและผลสุ่ม](drops.json) · [สรุปทดสอบ](drop-checks.json) · [ภาพมอน V3 ที่ผ่าน](concept-v3.png)\n`);
console.log(`Validated 30 items, 19 profiles, ${tests.length} tables, ${totalRolls.toLocaleString('en-US')} rolls, ${1<<slots.length} category combinations.`);
console.table(groups.flatMap(g=>g.variants.map(v=>({name:g.name,level:`${v.lo}–${v.hi}`,total:pct(v.total),expected:v.expectedCommon.toFixed(2),equipment:pct(v.rows.slice(4).reduce((a,r)=>a+r.rate,0))}))));

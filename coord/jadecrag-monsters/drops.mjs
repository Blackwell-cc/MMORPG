import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { dropOdds, rollDrops } from '../../packages/shared/src/rules/combat.ts';
import { gearCapOf } from '../../packages/shared/src/data/drop-rate.ts';
import { lootPrice, SELL_PRICES } from '../../packages/shared/src/data/shop.ts';
import { RING_SPECIES } from '../../packages/shared/src/data/moon-storm.ts';
import { RING_GEAR, RING_ITEMS } from '../../packages/shared/src/data/moon-storm-gear.ts';
const base = name=>new URL(name,import.meta.url);
const read = name=>JSON.parse(readFileSync(base(name),'utf8'));
const save = (name,value)=>writeFileSync(base(name),value);
const mobs=read('profiles.json').models;
const ringCatalog=read('../../data/Item/accessories-v1/catalog.json').items.find(i=>i.id==='acc-jade-sky');
assert.equal(ringCatalog.mapId,'jadecrag-valley-01');assert.equal(ringCatalog.dropPpm,100);
assert.equal(ringCatalog.setId,null);
const sum=n=>n.reduce((a,b)=>a+b,0);
const pct=n=>`${+(n*100).toFixed(5)}%`;
const pools={trade:'ของขาย',material:'วัตถุดิบ',collectible:'ของสะสม',mapRare:'สมบัติแมพ / เครื่องประดับ',equipment:'อุปกรณ์'};
// Grid cell numbers are zero-based indices, row-major, on the concept-review sheet.
const tradeNames=['เขี้ยวหินบิ่น','รากมารแตกร้าว','เศษตราผนึก','หยดแก้วตาน้ำแตก','แผ่นเกราะศิลาร้าว','เศษลิ่มทมิฬ'];
const materialNames=['หยกเขี้ยวส่อง','เส้นใยรากคำสาป','เนตรผลึกอำพัน','ผลึกกระแสหยก','แผ่นหยกเพชฌฆาต','แกนรอยแยกทมิฬ'];
const hints=['เจียระไนผลึกบนหมวก','ทอเส้นใยและเย็บขอบผ้า','ฝังหัวคทาและกลไกผนึก','ฝังคลื่นน้ำบนปกคัมภีร์','เสริมชั้นเกราะสำหรับชุดระดับสูง','แกนพลังเครื่องประดับชุดระดับสูง / อาวุธคลาส 2'];
const collectibleNames=['ตราเขี้ยววัชรหยก','หยาดตาน้ำผนึก','ลิ่มพิธีหุบผา'];
const set45={name:'ผู้พิทักษ์ผนึกหยก',level:45,role:'Cleric',tiers:[{count:3,bonus:{hp:34,mp:24}},{count:4,bonus:{break:215,guard:95}}]};
const set50={name:'มหาปราชญ์รอยแยกหยก',level:50,role:'Cleric II (Dawn Bishop / Apostate — รอสิทธิ์สวม G5.11)',tiers:[{count:3,bonus:{hp:38,mp:27}},{count:4,bonus:{break:240,guard:105}}]};
const names45=['มงกุฎเนตรผนึก','จีวรพิทักษ์ศิลา','สนับขาผนึกธาร','คทาแสงผนึก','คัมภีร์ตาน้ำหยก'];
const stats45=[{vit:3,int:4,dex:2},{vit:6,int:2,agi:1,luk:2},{agi:3,vit:4,int:1,dex:3},{int:9,vit:5,dex:2},{vit:4,int:3,dex:2,luk:1}];
const names50=['มงกุฎอาคมรอยแยก','เสื้อคลุมแม่ตราหยก','สนับขาศิลาสุญญะ'];
const stats50=[{vit:4,int:4,dex:2},{vit:7,int:2,agi:1,luk:2},{agi:3,vit:5,int:1,dex:3}];
const refs=names45.map((_,i)=>RING_GEAR.find(g=>g.id===`mm-eclipse-cleric-${i}`));
const refPrices=refs.map(g=>RING_ITEMS.find(i=>i.id===g.id).sell);
assert.ok(refs.every(g=>g.level===45));
const make=(key,name,pool,bp,sell,extra={})=>({itemTypeId:key,name,pool,bp,sell,price:sell===null?null:lootPrice(key,pool,sell),...extra});
const gear45=names45.map((name,i)=>{
  assert.equal(sum(Object.values(stats45[i])),sum(Object.values(refs[i].stats)));
  return make(`draft-jc-seal45-${i}`,name,'equipment',[8,6,8,6,8][i],refPrices[i],{slot:refs[i].slot,kind:refs[i].kind,level:45,role:i>=3?'Cleric / Mage':'Cleric',set:set45.name,stats:stats45[i],bonus:refs[i].bonus,art:{file:'gear-v1.png',cell:i},source:[0,4,1,2,3][i],minMonster:43,status:'concept'});
});
const upgradedBonus=i=>Object.fromEntries(Object.entries(refs[i].bonus).map(([key,value])=>[key,Math.ceil(value*1.10)]));
const gear50=names50.map((name,i)=>{
  assert.equal(sum(Object.values(stats50[i])),sum(Object.values(refs[i].stats))+1);
  return make(`draft-jc-rift50-${i}`,name,'equipment',[7,5,7][i],Math.round(refPrices[i]*1.1),{slot:refs[i].slot,kind:null,level:50,role:set50.role,set:set50.name,stats:stats50[i],bonus:upgradedBonus(i),art:{file:'gear-v1.png',cell:5+i},source:[4,5,4][i],minMonster:50,status:'concept'});
});
// G7.196 owns the Class 2 weapon output. These keys are budget placeholders only,
// never runtime item ids. Preserve the reserved odds until the team agrees on final items.
const weaponBudgets=[
  make('draft-jc-budget-dawn','คทาแสงศิลาพิทักษ์ (บรีฟ G7.196)','equipment',4,Math.round(refPrices[3]*1.1),{slot:'right-hand',kind:'staff',level:50,role:'Dawn Bishop',set:set50.name,stats:{int:10,vit:5,dex:2},bonus:upgradedBonus(3),source:4,minMonster:50,status:'reserved-budget',brief:'แกนหยกของเพชฌฆาตกับแกนวงแหวนทองแสงอรุณ ด้ามคทาจับได้ตามโครงเดิม'}),
  make('draft-jc-budget-apostate','คทาเนตรรอยแยก (บรีฟ G7.196)','equipment',5,Math.round(refPrices[3]*1.1),{slot:'right-hand',kind:'staff',level:50,role:'Apostate',set:set50.name,stats:{int:11,vit:4,dex:2},bonus:upgradedBonus(3),source:5,minMonster:50,status:'reserved-budget',brief:'แกนสุญญะม่วงดำประคองเนตรหยกสีเขียว หัวคทาอ่านรูปเงาง่าย'}),
  make('draft-jc-budget-tome','คัมภีร์ผนึกรอยแยก (บรีฟ G7.196)','equipment',5,Math.round(refPrices[4]*1.1),{slot:'left-hand',kind:'spellbook',level:50,role:'Dawn Bishop / Apostate',set:set50.name,stats:{vit:4,int:4,dex:2,luk:1},bonus:upgradedBonus(4),source:5,minMonster:50,status:'reserved-budget',brief:'ปกหินผนึกม่วงเข้มล้อมแกนหยก สายรัดทองเปิดได้และมีจุดจับมือเดิม'}),
];
for(const item of weaponBudgets){const i=item.kind==='staff'?3:4;assert.equal(sum(Object.values(item.stats)),sum(Object.values(refs[i].stats))+1);}
const allGear=[...gear45,...gear50,...weaponBudgets];
const mainRing=make(ringCatalog.id,ringCatalog.name,'mapRare',ringCatalog.dropPpm/100,null,{level:ringCatalog.level,role:'ทุกอาชีพ',slot:ringCatalog.slot,stats:ringCatalog.stats,bonus:ringCatalog.baseBonus,orange:ringCatalog.orangeEffect,gradeDropPpm:ringCatalog.gradeDropPpm,art:{file:'../../art/final/accessories-v1/icons/acc-jade-sky.png'},status:'approved-accessory-existing'});
const groups=mobs.map((m,i)=>{
  const list=[
    make(`draft-jc-trade-${i}`,tradeNames[i],'trade',4400,[15,15,16,17,18,19][i],{art:{file:'loot-v1.png',cell:i}}),
    make(`draft-jc-material-${i}`,materialNames[i],'material',3900,[18,19,21,21,22,23][i],{art:{file:'loot-v1.png',cell:i+6},use:hints[i]}),
  ];
  const c=[0,0,1,1,2,2][i];list.push(make(`draft-jc-collect-${c}`,collectibleNames[c],'collectible',300,[68,72,78][c],{art:{file:'loot-v1.png',cell:12+c}}));
  list.push(mainRing);
  if(i===5)list.push(make('draft-jc-portal','ประตูหยกเก็บสุญญะ','mapRare',1,3500,{art:{file:'loot-v1.png',cell:15},use:'สมบัติหายากประจำแมพ; ไม่ใช่เครื่องประดับ'}));
  const variants=[];
  for(const profile of m.profiles){
    const level=profile.level;
    const items=[...list,...allGear.filter(g=>g.source===i&&level>=g.minMonster)];
    const table=items.map(({itemTypeId,pool,bp})=>({itemTypeId,pool,chance:bp/10000,selection:'exclusive',min:1,max:1}));
    assert.ok(sum(table.map(row=>row.chance))<=1);
    const odds=dropOdds(table,level);
    const rows=items.map(item=>({...item,rate:odds.get(item.itemTypeId)}));
    const gearRate=sum(rows.filter(r=>r.pool==='equipment').map(r=>r.rate));
    const total=sum(rows.map(r=>r.rate));
    const cash=sum(rows.map(r=>r.rate*(r.price??0)));
    assert.equal(rows.find(r=>r.itemTypeId===ringCatalog.id).rate,.0001);
    assert.ok(gearRate+.0001<=gearCapOf(level));
    assert.ok(total>=.38&&total<=.41);
    assert.ok(rows.filter(r=>r.status==='reserved-budget'||r.level===50&&r.pool==='equipment').every(()=>level>=50));
    const actual=rows.filter(r=>r.status!=='reserved-budget');
    const actualRate=sum(actual.map(r=>r.rate));
    // Keep placeholder draw spend separate: concept-only weapons net budget may be absent at launch.
    const signature=rows.map(r=>r.itemTypeId).join('|');
    const prev=variants.at(-1);
    if(prev?.signature===signature){assert.deepEqual(prev.rows,rows);prev.hi=level;}
    else variants.push({signature,lo:level,hi:level,table,rows,gearRate,total,actualRate,cash});
  }
  return {name:m.name,lo:m.lo,hi:m.hi,variants};
});
const unique=new Set(groups.flatMap(m=>m.variants.flatMap(v=>v.rows.map(r=>r.itemTypeId))));
assert.equal(unique.size,28);
assert.equal(allGear.length,11);
assert.ok(gear45.every(g=>g.level===45));
const referenceValues=RING_SPECIES.filter(m=>m.key.startsWith('mm-')||m.key.startsWith('tp-')).map(m=>sum([...dropOdds(m.drops,m.profiles[0].level)].map(([id,p])=>(SELL_PRICES[id]??0)*p)));
const averages=groups.flatMap(m=>m.variants.map(v=>v.cash));
const refAvg=sum(referenceValues)/referenceValues.length;
const avg=sum(averages)/averages.length;
assert.ok(avg/refAvg>=1&&avg/refAvg<=1.35);
const checks=[];
const samples=1_000_000;
function seeded(seed){return()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return (seed>>>0)/4294967296;};}
for(const [i,g] of groups.entries())for(const v of g.variants){
  const count=new Map(),rng=seeded(0x6f51ac19+i*377+v.lo),rowSet=new Set(v.rows.map(r=>r.itemTypeId));
  let dropped=0;
  for(let n=0;n<samples;n++){
    const result=rollDrops(v.table,rng,v.lo);
    assert.ok(result.length<=1);
    if(result.length){const {itemTypeId,qty}=result[0];assert.equal(qty,1);assert.ok(rowSet.has(itemTypeId));count.set(itemTypeId,(count.get(itemTypeId)||0)+1);dropped++;}
  }
  for(const row of v.rows){const mean=row.rate*samples,deviation=Math.sqrt(samples*row.rate*(1-row.rate));assert.ok(Math.abs((count.get(row.itemTypeId)||0)-mean)<=6*deviation+2,`${row.itemTypeId}: ${count.get(row.itemTypeId)} != ${mean}`);}
  checks.push({monster:g.name,lo:v.lo,hi:v.hi,samples,expected:v.total,actual:dropped/samples,byItem:v.rows.map(r=>({id:r.itemTypeId,expected:r.rate,count:count.get(r.itemTypeId)||0}))});
}
const statText=r=>Object.entries({...r.stats,...r.bonus}).map(([k,v])=>`${k.toUpperCase()} +${v}`).join(' · ');
const md=(h,body)=>[h,h.map(()=> '---'),...body].map(r=>'| '+r.join(' | ')+' |').join('\n');
const range=(lo,hi)=>lo===hi?String(lo):`${lo}–${hi}`;
const sourceName=r=>mobs[r.source].name;
const rateOf=r=>pct(r.bp/20000);
const gearTable=rows=>md(['อุปกรณ์','ช่อง / อาชีพ','สเตตัสฐาน','แหล่งดรอป','สุทธิ','ขาย'],rows.map(r=>[r.name,`${r.slot} · ${r.role}`,statText(r),sourceName(r)+(r.minMonster>=50?' Lv.50+':''),rateOf(r),r.price]));
const commonTable=md(['มอนสเตอร์','ของขาย (18.92%)','วัตถุดิบ (16.77%)','สะสม (3%)'],groups.map(g=>{const r=g.variants[0].rows;return [g.name,`${r[0].name} · ${r[0].price} เหรียญ`,`${r[1].name} · ${r[1].price} เหรียญ`,`${r[2].name} · ${r[2].price} เหรียญ`];}));
const variantTable=md(['มอนสเตอร์','Lv.','อุปกรณ์ที่มีแบบ (รวมเรท)','งบอาวุธคลาส 2','โอกาสของรวม*','ไม่ดรอป*','มูลค่าขาย/ตัว*'],groups.flatMap(g=>g.variants.map(v=>[g.name,range(v.lo,v.hi),pct(sum(v.rows.filter(r=>r.pool==='equipment'&&r.status!=='reserved-budget').map(r=>r.rate))),pct(sum(v.rows.filter(r=>r.status==='reserved-budget').map(r=>r.rate))),pct(v.total),pct(1-v.total),v.cash.toFixed(2)])));
const checkedTable=md(['มอน','Lv.','เรทคำนวณ','เรทจำลอง 1M'],checks.map(c=>[c.monster,range(c.lo,c.hi),pct(c.expected),pct(c.actual)]));
const rows=groups.flatMap(g=>g.variants.flatMap(v=>v.rows.map(r=>[g.name,range(v.lo,v.hi),r.name,pools[r.pool],r.role??'',r.slot??'',r.level??'',r.bp,pct(r.rate),r.price??'',r.status??'concept',r.use??statText(r)])));
const header=['มอนสเตอร์','Lv. มอน','ไอเทม','ประเภท','อาชีพ','ช่อง','Lv. สวม','ก่อนลดต่อ 10000','สุทธิ','ราคาขาย','สถานะ','ค่าสเตตัส / ใช้'];
save('drops.csv','\ufeff'+[header,...rows].map(r=>r.map(x=>'"'+String(x).replaceAll('"','""')+'"').join(',')).join('\r\n')+'\r\n');
save('drops.json',JSON.stringify({status:'owner-accepted-design',sets:[set45,set50],groups,weaponBudgets,ring:mainRing},null,2)+'\n');
save('drop-checks.json',JSON.stringify({samplesPerVariant:samples,variants:checks,totalSimulations:checks.length*samples,averageSale:avg,referenceSale:refAvg},null,2)+'\n');
save('drops.md',`# G6.191 · หุบเขาศิลาหยก · ไอเทมดรอป Lv.43–53\n\nเจ้าของรับภาพ V2 ค่าสู้และพาสซีฟ 6 ชนิด 2 ม.ค. 2027 · เจ้าของรับภาพและเรท V1 แล้ว 2 ม.ค. 2027 · ภาพใหม่ 24 ไอเทม (ของขาย/วัตถุดิบ/ของสะสม/สมบัติ 16 + อุปกรณ์ 8) แหวนที่มีแบบแล้ว 1 ชิ้น และงบอาวุธคลาส 2 อีก 3 รายการรอ G7.196 · ยังไม่มีการเพิ่มรหัสในเกม\n\n[ดูมอนพร้อมไอเทมและเรทแบบเลือกอ่าน](drops-review.html) · [ภาพรวม](drops-review.png)\n\n## ของขายและวัตถุดิบของทั้งหกชนิด\n\n![ไอคอนของดรอป 16 ชนิด](loot-v1.png)\n\nเรียงภาพ 4×4 จากซ้ายไปขวาบนลงล่าง: ของขาย 6 ช่อง วัตถุดิบ 6 ช่อง ของสะสม 3 ช่อง และสมบัติแมพช่องสุดท้าย · วัสดุ/สัญลักษณ์มาจากตัวมอนจริง · ราคาด้านล่างคือราคาขายหลัง lootPrice ตามระบบ G6.109\n\n${commonTable}\n\nสมบัติประตูหยกเก็บสุญญะ จากมฤตยูรอยแยกหยก Lv.50–53 สุทธิ 0.01% ขาย 3,500 เหรียญ · ไอเทมสำหรับสะสมหรือขายตามระบบเดิม ยังไม่เพิ่มสูตรคราฟต์\n\n## เซ็ตผู้พิทักษ์ผนึกหยก Lv.45\n\n![อุปกรณ์สองระดับ](gear-v1.png)\n\nแถวบน 5 ชิ้น Cleric Lv.45 จากธีมวงผนึกหินครีม โลหะทอง หยกสีเขียวและดวงตาอำพัน แยกสวมทุกช่อง มือหลักคทา มือรองคัมภีร์ใช้ร่วม Mage ได้ตามสิทธิ์เดิม · เลือกให้ Cleric มีแหล่งฟาร์มเฉพาะทางเพิ่มจากชุดผู้พิทักษ์คราส Lv.45 ขณะที่เนินเหมยเน้น Warrior อัสนีเน้น Archer/Assassin และสุสานเรือเสนอ Mage\n\n${gearTable(gear45)}\n\nโบนัส 3 หมวด HP +34 MP +24 · 4 หมวดเพิ่มดาเมจต่อเกจโล่ 2.15% ลดดาเมจที่รับ 0.95% รวมขั้นก่อนหน้า มือซ้ายและขวานับหมวดเดียว แหวนหยกเวหาเป็นอิสระตามทะเบียนเดิม · ผลของ BREAK หลังโล่แตกยังใช้เพดานของ G6.190 ไม่เพิ่มจากโบนัสตีเกจ\n\n## เซ็ตมหาปราชญ์รอยแยกหยก Lv.50 (เสนอ)\n\nแถวล่าง 3 ชิ้น: เกราะ Cleric II โทนม่วงออบซิเดียน สีทองและผลึกหยก พัฒนาจากเซ็ต Lv.45 โดยเพิ่มงบสเตตัส 1 จุดและค่าป้องกัน 10% (ปัดขึ้น) จากอุปกรณ์ฐานคู่เทียบ Lv.45 · จำกัดมอนดรอป Lv.50+ เท่านั้น · สิทธิ์สวมทั้ง Dawn Bishop / Apostate ต้องให้ทีมคลาส 2 ยืนยันก่อนเชื่อมจริง\n\n${gearTable(gear50)}\n\nโบนัส 3 หมวด HP +38 MP +27 · 4 หมวดเพิ่มดาเมจต่อเกจโล่ 2.40% ลดดาเมจที่รับ 1.05% รวมขั้นก่อนหน้า · เป็นคนละครอบครัวกับ Lv.45 และไม่รวมแหวนอิสระ · คงการนับมือร่วมเมื่อมีอาวุธคลาส 2 ที่ทีมรับแล้ว\n\n## บรีฟช่องดรอปอาวุธคลาส 2 (รอ G7.196)\n\n${gearTable(weaponBudgets)}\n\nค่าชื่อ งบสเตตัส และเรทเป็นข้อเสนอสำหรับประสานทีมอาวุธ ไม่ใช่อาวุธที่อนุมัติแล้ว · ภาพอาวุธ Lv.50 จะตามสกิล UPCLASS Class 2 Weapons ให้ไอคอน/ภาพถือมาจากต้นฉบับเดียวกัน ใช้โครงคทา/คัมภีร์ของสองสาย ตรวจมือและท่าที่ผ่านแล้ว · ไม่ออกแบบ asset ซ้ำกับเจ้าของ G7.196\n\n## เครื่องประดับหายากของแมพ\n\n![แหวนหยกเวหา](../../art/final/accessories-v1/icons/acc-jade-sky.png)\n\nใช้แหวนหยกเวหา acc-jade-sky ที่มีแบบและทะเบียน G7.193/G7.194 อยู่แล้ว Lv.45 ทุกอาชีพ ดรอปจากมอนประจำถิ่นทั้งหกทุกเลเวล 0.01% (เฉลี่ย 1 ใน 10,000 การฆ่า) · VIT +4 DEX +3 LUK +4 HP +85 MP +50 · อิสระจากเซ็ต · สีส้มลดดาเมจ +0.5% ตามทะเบียนเดิม · เกรดหลังชนะดรอป ขาว 59%, เขียว 25%, ฟ้า 11%, ม่วง 3%, ส้ม 2% (ส้มสุทธิ 0.0002%) · ไม่กำหนดราคาขายเพิ่ม · ให้ทีมเครื่องประดับผูกแหล่งมอนหลังจองรหัสจริง\n\n## ผลคำนวณเรทต่อมอน\n\n${variantTable}\n\n*รวมงบอาวุธคลาส 2 ที่เสนอไว้แล้ว เพื่อดูผลสูงสุดเมื่อทุกชิ้นพร้อม · แยกเรทอุปกรณ์ที่มีแบบและงบอาวุธคลาส 2 เพื่อให้ทีมรับช่วงต่อ · ราคาแหวนยังไม่รวมรายได้เฉลี่ย · ค่าเฉลี่ยแต่ละกลุ่มเลเวลเท่ากัน ${avg.toFixed(2)} เหรียญ/ตัว เทียบคู่เทียบแอ่งจันทร์/อัสนี ${refAvg.toFixed(2)} เหรียญ/ตัว (+${((avg/refAvg-1)*100).toFixed(1)}%) · ไม่ใช่ค่าเหรียญต่อเวลา เพราะความหนาแน่นและเวลาล่าจริงยังรอ G4.58\n\nตารางก่อนลดอัตรา: ของขาย 44%, วัตถุดิบ 39%, ของสะสม 3% · อุปกรณ์ตามรายชิ้นคูณ 0.5 · สมบัติแมพและเครื่องประดับคงเรท · โอกาสสุทธิอ่านจาก dropOdds โดยตรง และตรวจอุปกรณ์+แหวนต่ำกว่า 1/220 ทุกเลเวล · จำนวนหนึ่งชิ้นต่อการล้มหนึ่งตัวก่อนบัฟหรือปาร์ตี้ · อุปกรณ์ใหม่ใช้ความหายากมาตรฐานของอุปกรณ์ปกติ ธรรมดา 60% ดี 25% หายาก 15% (0/1/2 ออปชันสุ่ม) แยกจากเกรดเครื่องประดับ\n\n## ตรวจสุ่มจริงจากกติกาเกม\n\n${checkedTable}\n\nตรวจ ${checks.length*samples/1000000} ล้านครั้งกับ rollDrops ของเกมจริง (1 ล้านต่อชุดตารางที่ไม่ซ้ำ) พร้อมตรวจผล exact ของทุกเลเวล · หนึ่งชิ้นต่อการฆ่า · ตรวจความคลาดเคลื่อนของทุกชนิดในช่วง 6σ ของการสุ่มอิสระ · ไม่เปลี่ยน runtime หรือเซฟ\n\n[ตาราง CSV](drops.csv) · [ข้อมูล JSON](drops.json) · [ผลจำลอง](drop-checks.json) · [ค่าสู้มอน](balance.md) · [บรีฟอาวุธคลาส 2](class2-weapon-handoff.md)\n\nต้นฉบับภาพจาก Image Gen อ้าง concept-v2, loot/gear ของเหมืองเกลียวเหล็ก และภาพเมเปิลชาดที่เจ้าของรับ · loot-v1 PNG 1254×1254 16 ชิ้น, gear-v1 PNG 1536×1024 8 ชิ้น · ตรวจความครบและตำแหน่งทุกช่องแล้ว ยังเป็นภาพแนวคิดรอรับก่อนแยก PNG โปร่งใส/สวมจริงตามมาตรฐาน S15\n`);
console.log(`Verified ${unique.size} unique proposed/reused/budget rows, ${checks.length} tables, ${checks.length*samples} seeded rolls. Average sale ${avg.toFixed(2)}, reference ${refAvg.toFixed(2)}`);
console.table(checks.map(c=>({monster:c.monster,levels:range(c.lo,c.hi),expected:pct(c.expected),actual:pct(c.actual)})));

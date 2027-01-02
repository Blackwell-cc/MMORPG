import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { dropOdds, rollDrops } from '../../../packages/shared/src/rules/combat.ts';
import { gearCapOf } from '../../../packages/shared/src/data/drop-rate.ts';
import { lootPrice } from '../../../packages/shared/src/data/shop.ts';
import { RING_GEAR, RING_ITEMS } from '../../../packages/shared/src/data/moon-storm-gear.ts';

const read = rel => JSON.parse(readFileSync(new URL(rel,import.meta.url),'utf8'));
const save = (file,data) => writeFileSync(new URL(file,import.meta.url),data);
const {models} = read('../profiles.json');
const accessory = read('../../../data/Item/accessories-v1/catalog.json').items.find(i=>i.id==='acc-cloudwing');
assert.equal(accessory.mapId,'cloudwing-ridge-01');assert.equal(accessory.level,75);assert.equal(accessory.dropPpm,100);
const item = (key,name,pool,bp,sell,extra={})=>({itemTypeId:key,name,pool,bp,sell,price:sell===null?null:lootPrice(key,pool,sell),...extra});
const sum = rows=>rows.reduce((a,b)=>a+b,0);
const pct=rate=>`${+(rate*100).toFixed(5)}%`;
const trade=['ขนเงินบิ่น','เศษปากศิลา','เศษคมกรงปีก','เกล็ดผลึกร้าว','เศษระฆังโบราณ','กรงเล็บกริฟฟอนบิ่น'];
const materials=['ปอยหมอกอัดผลึก','แกนศิลากลืนลม','ขนคมเงินวายุ','แกนผลึกอสรพิษ','แกนระฆังพายุ','ขนปีกทัณฑ์เมฆา'];
const use=['เส้นใยผ้าวายุ','แกนจุดยึดรูน','คมมีดเงิน','ผลึกเวทและหมุดเกราะ','ฝังตราควบคุมศิลา','ประดับชิ้นอุปกรณ์และเครื่องประดับ'];
const collects=['ตราลมสลัก','ตราปักษาผลึก','ตราระฆังเมฆา'];

const sets=[
  {name:'ปักษาคมวายุ',role:'Gale Dancer',level:50,reference:'mm-eclipse-assassin',items:[
    ['crest','หน้ากากปักษาคมวายุ','head',null,{agi:5,dex:3,luk:2},{def:9},0,50,8,1],
    ['body','เสื้อคลุมปักษาคมวายุ','body',null,{agi:4,vit:6,dex:1,luk:1},{def:17},2,50,6,2],
    ['legs','สนับขาปักษาคมวายุ','legs',null,{agi:5,vit:3,dex:3,luk:1},{def:9},1,50,8,3],
    ['dagger-right','มีดขนนกตัดเมฆ (มือหลัก)','right-hand','dagger',{agi:9},{atk:30},2,50,5,4],
    ['dagger-left','มีดขนนกตัดเมฆ (มือรอง)','left-hand','offDagger',{agi:2,luk:4},{def:19},3,50,6,4],
  ]},
  {name:'ผนึกอัสนีเมฆา',role:'Thunderstone Mage',level:60,reference:'mm-eclipse-mage',items:[
    ['circlet','รัดเกล้าศิลาผนึกเมฆา','head',null,{int:6,dex:4,luk:2},{def:11},4,60,6,5],
    ['body','อาภรณ์ผนึกอัสนีเมฆา','body',null,{vit:7,int:3,agi:2,luk:2},{def:20},5,62,5,6],
    ['legs','สนับขาศิลาเมฆา','legs',null,{agi:5,vit:3,int:2,dex:4},{def:11},4,60,6,7],
    ['gauntlet','ถุงมืออัสนีศิลาทมิฬ','right-hand','magic-glove',{int:13,dex:5,vit:1},{matk:67},5,62,4,8],
    ['rune','ศิลารูนผนึกเมฆา','left-hand','rune-focus',{int:5,dex:4,vit:3,luk:1},{mp:69,def:10,matk:17},4,60,5,9],
  ]},
];
const gear=sets.flatMap((set,index)=>set.items.map(([key,name,slot,kind,stats,bonus,source,minMonster,bp,art],i)=>{
  const ref=RING_GEAR.find(g=>g.id===`${set.reference}-${i}`), refItem=RING_ITEMS.find(g=>g.id===ref.id);
  assert.ok(ref&&refItem&&ref.level===45);
  const price=Math.round(refItem.sell*(index===0?1.10:1.30));
  const artSpec={file:'equipment-v1.png',label:art,...(key==='gauntlet'?{icon:'../fit/icons/8.png'}:{})};
  return item(`draft-cw-${index===0?'gale':'thunder'}-${key}`,name,'equipment',bp,price,{level:set.level,requiredClassTier:2,allowedClasses:[set.role],slot,kind,stats,bonus,source,minMonster,designFamily:set.name,art:artSpec,status:'pending-design-review',reference:ref.id});
}));
assert.equal(gear.length,10);
assert.equal(new Set(gear.flatMap(g=>g.allowedClasses)).size,2);
const common=trade.map((name,i)=>item(`draft-cw-trade-${i+1}`,name,'trade',4400,[18,19,20,21,22,24][i],{art:{file:'loot-v1.png',label:i+1}}));
const mats=materials.map((name,i)=>item(`draft-cw-material-${i+1}`,name,'material',3900,[22,23,24,26,28,30][i],{use:use[i],art:{file:'loot-v1.png',label:i+7}}));
const marks=collects.map((name,i)=>item(`draft-cw-collect-${i+1}`,name,'collectible',300,[80,88,96][i],{art:{file:'loot-v1.png',label:i+13}}));
const treasure=item('draft-cw-griffin-relic','รูปสลักกริฟฟอนแห่งเมฆา','mapRare',1,4200,{use:'สมบัติสะสมหรือขาย',art:{file:'loot-v1.png',label:16}});
const earring=item(accessory.id,accessory.name,'mapRare',accessory.dropPpm/100,null,{level:60,oldLevel:75,role:'ทุกอาชีพ',slot:accessory.slot,category:accessory.category,stats:{agi:6,dex:5,luk:4},bonus:{hp:100,mp:65},orange:{...accessory.orangeEffect,crit:80},gradeDropPpm:accessory.gradeDropPpm,setId:null,art:{file:'../../../art/final/accessories-v1/icons/acc-cloudwing.png'},status:'existing-approved-icon; proposed-level-and-stat-adjustment'});
const groups=models.map((m,i)=>{
  const base=[common[i],mats[i],marks[Math.floor(i/2)],earring,...(i===5?[treasure]:[])];
  const variants=[];
  for(const p of m.profiles){
    const items=[...base,...gear.filter(g=>g.source===i&&p.level>=g.minMonster)];
    const table=items.map(({itemTypeId,pool,bp})=>({itemTypeId,pool,chance:bp/10000,selection:'exclusive',min:1,max:1}));
    assert.ok(sum(table.map(r=>r.chance))<=1);
    const odds=dropOdds(table,p.level),rows=items.map(g=>({...g,rate:odds.get(g.itemTypeId)}));
    const gearRate=sum(rows.filter(r=>r.pool==='equipment').map(r=>r.rate));
    const total=sum(rows.map(r=>r.rate));
    assert.equal(rows.find(r=>r.itemTypeId===earring.itemTypeId).rate,.0001);
    assert.ok(gearRate+.0001<=gearCapOf(p.level));assert.ok(total>=.38&&total<=.41);
    assert.ok(rows.filter(r=>r.requiredClassTier).every(r=>p.level>=50&&p.level>=r.minMonster&&r.level<=p.level));
    const signature=rows.map(r=>r.itemTypeId).join('|'), previous=variants.at(-1);
    if(previous?.signature===signature){assert.deepEqual(previous.rows,rows);previous.hi=p.level;}
    else variants.push({signature,lo:p.level,hi:p.level,table,rows,gearRate,total,cash:sum(rows.map(r=>(r.price??0)*r.rate))});
  }
  return {name:m.name,lo:m.lo,hi:m.hi,variants};
});
const checks=[];
function seeded(seed){return()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return(seed>>>0)/4294967296;};}
const samples=1_000_000;
for(const [i,g] of groups.entries())for(const v of g.variants){
  const rng=seeded(0x6f51ac19+i*701+v.lo),counts=new Map(),expected=new Set(v.rows.map(r=>r.itemTypeId));let dropped=0;
  for(let n=0;n<samples;n++){const result=rollDrops(v.table,rng,v.lo);assert.ok(result.length<=1);if(result.length){const {itemTypeId,qty}=result[0];assert.equal(qty,1);assert.ok(expected.has(itemTypeId));counts.set(itemTypeId,(counts.get(itemTypeId)||0)+1);dropped++;}}
  for(const row of v.rows){const mean=row.rate*samples;const sd=Math.sqrt(mean*(1-row.rate));assert.ok(Math.abs((counts.get(row.itemTypeId)||0)-mean)<=6*sd+2,`${row.itemTypeId} rate mismatch`);}
  checks.push({monster:g.name,levels:[v.lo,v.hi],samples,dropped,expectedRate:v.total,actualRate:dropped/samples,counts:Object.fromEntries(counts)});
}
const unique=new Set(groups.flatMap(g=>g.variants.flatMap(v=>v.rows.map(r=>r.itemTypeId))));assert.equal(unique.size,27);
const lines=(head,body)=>[head,head.map(()=> '---'),...body].map(r=>'| '+r.join(' | ')+' |').join('\n');
const statText=(stats,bonus)=>[...Object.entries(stats),...Object.entries(bonus)].map(([k,v])=>`${k.toUpperCase()} +${v}`).join(' · ');
const gearRows=gear.map(g=>[g.name,g.level,g.allowedClasses[0],g.slot,statText(g.stats,g.bonus),`${groups[g.source].name} Lv.${g.minMonster}+`,pct(g.bp/20000),g.price]);
const lootRows=groups.map((g,i)=>[g.name,common[i].name+' · '+common[i].price+' เหรียญ',mats[i].name+' · '+mats[i].price+' เหรียญ',marks[Math.floor(i/2)].name,g.variants.map(v=>`Lv.${v.lo===v.hi?v.lo:`${v.lo}–${v.hi}`}: ${pct(v.total)}`).join(' / ')]);
const doc=`# สันเขาวิหคเมฆา N-02 · ข้อเสนอไอเทมดรอป 27 ชิ้น\n\nเจ้าของรับภาพ ขนาด ค่าสเตตัส แอนิเมชัน และ [มาตรฐานสิทธิ์สวมทั้ง 10 สาย](../equip-rules.md) แล้ว กำหนดอาวุธคลาส 2 ต่อแมพ 1–2 สายและเครื่องประดับให้เหมาะกับเลเวล · เลือก Gale Dancer Lv.50 และ Thunderstone Mage Lv.60 สองสายที่เชื่อมกับธีมลมและศิลารูนโดยตรง · ภาพ/ชื่อ/สเตตัส/เรทชุดนี้เป็นข้อเสนอ ยังไม่จองรหัสจริง\n\n[เปิดหน้าตรวจไอเทมแยกรายมอน](review.html) · [ภาพรวมพร้อมเรท](review.jpg) · ตรวจ Chrome จอคอมและจอมือถือครบ 6 การ์ด\n\nภาพใหม่สร้างด้วย Image Gen โดยใช้ภาพมอนสเตอร์ที่รับและเรฟไอคอน/ชุดหุบเขาศิลาหยก [Prompt ของดรอป](loot-v1-prompt.txt) · [Prompt อุปกรณ์](equipment-v1-prompt.txt)\n\n## ของขาย วัตถุดิบ และของสะสม\n\n![ไอคอนดรอป 16 แบบ](loot-v1.png)\n\nรูป 01–06 ของขาย, 07–12 วัตถุดิบ, 13–15 ของสะสม, 16 สมบัติหายาก · วัสดุมาจากภาพมอน V2 ที่รับแล้ว ราคาขายหลังตัวคูณ lootPrice ในระบบ G6.109 · เรทสุทธิของขาย 18.92%, วัตถุดิบ 16.77%, สะสม 3% · ไอเทมสมบัติรูปสลักกริฟฟอนแห่งเมฆา จากกริฟฟอน Lv.62–64 สุทธิ 0.01% ขาย 4,200 เหรียญ\n\n${lines(['มอนสเตอร์','ของขาย','วัตถุดิบ','สะสม','ของตกสุทธิรวม'],lootRows)}\n\n## ชุดและอาวุธคลาส 2\n\n![ภาพอุปกรณ์และไอคอน](equipment-v1.png)\n\nปักษาคมวายุ Lv.50 เป็นอุปกรณ์เฉพาะ Gale Dancer, ผนึกอัสนีเมฆา Lv.60 เฉพาะ Thunderstone Mage · 5 ชิ้นต่อสาย โดยมีดหลัก/รองใช้ icon เดียวกันตามมาตรฐานคู่แต่รหัสสวมและการดรอปแยกกัน · ภาพอุปกรณ์ 9 แบบสำหรับ 10 ชิ้น; เป็น canonical concept ก่อนภาพสวมและผูกมือจริง · ค่าสเตตัสเทียบของจริง Lv.45 ในชุดผู้พิทักษ์คราสแล้วขยับตามระดับ 50/60 · ชื่อชุดเป็นธีมงานภาพ ยังไม่ตั้ง setId หรือโบนัสเซ็ตจนกว่าจะจัดเรื่องนับส่วนอาวุธคู่และเครื่องประดับตาม G7.193\n\n${lines(['ชิ้น','Lv.','ผู้สวม','ช่อง','ค่าสเตตัสฐานเสนอ','ดรอปจาก','เรทสุทธิ','ขาย'],gearRows)}\n\n## เครื่องประดับตามเลเวลแมพ\n\n![ต่างหูขนเมฆาที่รับภาพแล้ว](../../../art/final/accessories-v1/icons/acc-cloudwing.png)\n\nใช้ต่างหูขนเมฆา \`acc-cloudwing\` ที่ทีมมีภาพอยู่แล้วจากทะเบียน G7.192–193 (เดิม Lv.75, สถานะ future-map) เสนอปรับระดับสวมเป็น **Lv.60** เหมาะกับแมพ 50–64 พร้อมปรับค่าตามงบเครื่องประดับ Lv.60 เดิม: AGI +6, DEX +5, LUK +4, HP +100, MP +65, เกรดส้มวิหคเหนือเมฆ คริติคอล +0.8% · ทุกอาชีพใช้ได้ตามระดับ · คงเรทหายาก 0.01% ของแมพและการกระจายห้าเกรด (59/25/11/3/2 ppm) ตามทะเบียนเดิม · เสนอให้มีสิทธิ์ดรอปจากมอนทั้งหกเฉพาะแมพ N-02 · ยังไม่ได้แก้ข้อมูลเครื่องประดับในเกม ต้องประสาน G7.193 หลังเจ้าของรับ\n\n## ตรวจเรทและข้อมูล\n\nใช้ dropOdds/rollDrops และ gearCapOf จาก main โดยตรง ไม่เปลี่ยนกติกาดรอปเกม · ${checks.length} ตาราง × ${samples.toLocaleString()} ครั้ง = ${sum(checks.map(c=>c.samples)).toLocaleString()} การสุ่มผ่าน · โอกาสได้ของรวม ${pct(Math.min(...groups.flatMap(g=>g.variants.map(v=>v.total))))}–${pct(Math.max(...groups.flatMap(g=>g.variants.map(v=>v.total))))}, ไม่มีเกินเพดานอุปกรณ์และไม่เกิดอาวุธคลาส 2 จากมอนต่ำกว่า Lv.50 หรือเลเวลต่ำกว่าของสวม · ตรวจทั้งหมด ${unique.size} ชิ้น (ไอคอนใหม่ 25 ภาพ: วัตถุ 16 + อุปกรณ์ 9; มีดคู่หนึ่งภาพใช้สอง ID; ต่างหูภาพเดิม 1)\n\n[ข้อมูลเสนอรายมอนและเลเวล](plan.json) · [ผลสุ่ม](drop-checks.json) · [สคริปต์](plan.mjs) · หลังรับภาพและเรท ให้เทียบไอคอน/ภาพสวมจริงบนสองสายตาม SOP จองรหัสไอเทมและจุดดรอป แล้วให้หัวหน้าตรวจ G5.11/G4.58/G7.196/G17.3 ก่อนเปิดเกมจริง\n`;
save('README.md',doc);save('plan.json',JSON.stringify({status:'proposed',map:'cloudwing-ridge-01',levelRange:[50,64],sets,gear,earring,groups},null,2)+'\n');save('drop-checks.json',JSON.stringify({unique:unique.size,checks,totalSamples:sum(checks.map(c=>c.samples))},null,2)+'\n');
console.log(`Verified ${unique.size} items, ${checks.length} tables, ${sum(checks.map(c=>c.samples)).toLocaleString()} simulated drops.`);

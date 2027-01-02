// Proposal only · G6.104 · generate tables from the approved Wildwood profiles.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {dropOdds,rollDrops} from '../../packages/shared/src/rules/combat.ts';
import {gearCapOf} from '../../packages/shared/src/data/drop-rate.ts';
import {lootPrice} from '../../packages/shared/src/data/shop.ts';
import {ACCESSORY_GRADES,accessoryOf} from '../../packages/shared/src/data/accessories.ts';
import {CAPS,MEADOW_GRADES} from '../../packages/shared/src/data/meadow-quality.ts';
import {JADECRAG_GEAR} from '../../packages/shared/src/data/jadecrag-gear.ts';
const file=f=>new URL(f,import.meta.url);
const read=f=>JSON.parse(fs.readFileSync(file(f),'utf8'));
const save=(f,s)=>fs.writeFileSync(file(f),s);
const {models,rows}=read('balance.json');
const {status}=read('balance.json');assert.equal(status,'owner-approved');
const registry=read('../../data/Item/accessories-v1/catalog.json');
const existing=registry.items.find(i=>i.id==='acc-wildwood-heart');
assert.equal(existing.mapId,'wildwood-01');assert.equal(existing.level,55);assert.equal(existing.dropPpm,100);
assert.equal(existing.setId,null);assert.equal(existing.stage,'future-map');assert.ok(accessoryOf(existing.id));
const grades=ACCESSORY_GRADES.map(g=>({...g,name:MEADOW_GRADES[g.id].name}));
assert.deepEqual(grades.map(g=>g.weight),[59,25,11,3,2]);assert.deepEqual(grades.map(g=>g.options),[0,1,2,3,3]);
assert.equal(models.length,6);assert.equal(rows.length,18);
const names=[
 {items:['เขี้ยวไม้หนามบิ่น','เปลือกเมล็ดร้าว','แผ่นใบเขี้ยวคม','ลูกแก้วยางอำพัน'],prices:[19,16,23,19],uses:['ตีขอบใบปกหมวกและปลายคทา','ฝังอัญมณีหรือประสานเครื่องราง']},
 {items:['เศษหมวกเห็ดแดง','เขี้ยวเห็ดโบราณ','ถุงสปอร์ชาด','หนังเส้นใยก้านเห็ด'],prices:[20,17,24,20],uses:['ทำหมึกอาคมสีเข้มและสารสกัด','ทำซับในเสื้อและขอบรองเท้า']},
 {items:['เศษศิลาจารึกร้าว','ข้อกำปั้นศิลามอส','แท่นรูนสุริยจารึก','แท่งศิลาเขียวอำพัน'],prices:[21,18,26,21],uses:['ฝังตราหนังคัมภีร์และอัญมณีหัวหมวก','หลอมฐานหัวคทาและเครื่องประดับ']},
 {items:['รากทองธาราขาด','ริ้วใบวารีฉีก','ขวดน้ำตาน้ำพฤกษา','ผลึกหยดธารพันราก'],prices:[23,19,28,23],uses:['ชุบวัสดุอาคมและขัดเส้นใย','ฝังยอดคทาและมุมคัมภีร์']},
 {items:['เศษเคียวใบหนาม','เถาวัลย์ม่วงแห้ง','แผ่นคมใบพฤกษา','มัดหนามม่วงถัก'],prices:[25,21,30,25],uses:['ทำขอบไหล่และผนึกสัญลักษณ์','ถักสายรัดคัมภีร์และขอบฮูด']},
 {items:['เศษกำปั้นรากแตก','แผ่นเปลือกอำพันบิ่น','แก่นพฤกษาอำพัน','เกราะเปลือกพฤกษาหนา'],prices:[27,23,33,27],uses:['ฝังแกนตะเกียงคำสาปและอัญมณี','ทำเกราะไหล่และขอบสนับรองเท้า']}
];
const rates=[.27,.20,.25,.18],net=[116100,86000,107500,77400];
const common=names.map((entry,i)=>rates.map((raw,j)=>{
 const id=`draft-wildwood-loot-${j*6+i+1}`,pool=j<2?'trade':'material';
 return {id,name:entry.items[j],pool,raw,ppm:net[j],source:i,icon:j*6+i,basePrice:entry.prices[j],price:lootPrice(id,pool,entry.prices[j]),use:j>=2?entry.uses[j-2]:'ขายร้าน'};
}));
const slots=['head','body','legs','right-hand','left-hand'];
const gear=[
 {name:'มงกุฎสุริยพฤกษา',source:2,ppm:400,stats:{vit:4,int:5,dex:2,def:10}},
 {name:'จีวรแสงพฤกษาศักดิ์สิทธิ์',source:4,ppm:300,stats:{vit:7,int:3,agi:1,luk:2,def:18}},
 {name:'สนับขาธารศักดิ์สิทธิ์',source:3,ppm:400,stats:{agi:4,vit:5,int:1,dex:3,def:10}},
 {name:'คทาตะวันแก่นพฤกษา',source:3,ppm:250,stats:{int:10,vit:6,dex:2,matk:57},kind:'staff'},
 {name:'คัมภีร์สุริยรากทอง',source:2,ppm:300,stats:{vit:5,int:4,dex:2,luk:1,mp:80,def:11,matk:11},kind:'spellbook'},
 {name:'ฮู้ดหนามเนตรทมิฬ',source:4,ppm:400,stats:{int:6,vit:3,dex:2,luk:1,def:11}},
 {name:'อาภรณ์รากต้องสาป',source:5,ppm:300,stats:{int:5,vit:5,agi:1,luk:3,def:20}},
 {name:'สนับขาอาคมหนามรัตติกาล',source:4,ppm:400,stats:{agi:4,vit:4,int:3,dex:3,def:11}},
 {name:'คทาตะเกียงแก่นพฤกษาผนึกมาร',source:5,ppm:250,stats:{int:14,vit:3,dex:2,matk:61},kind:'staff'},
 {name:'คัมภีร์เนตรรากต้องสาป',source:5,ppm:300,stats:{int:6,vit:3,dex:2,luk:2,mp:86,def:12,matk:12},kind:'spellbook'}
].map((g,i)=>{
 const set=i<5?'สุริยพฤกษาศักดิ์สิทธิ์':'พันธนาการรากทมิฬ',branch=i<5?'Dawn Bishop':'Apostate',level=i<5?55:60,slot=slots[i%5];
 const basePrice=[850,1070,890,1300,1070][i%5];
 return {...g,set,branch,level,classTier:2,slot,id:`draft-wildwood-${i<5?'dawn':'apostate'}-${slot}`,icon:i,pool:'equipment',raw:g.ppm/500000,price:Math.round(basePrice*(i<5?1.2:1.3))};
});
const acc={id:existing.id,name:existing.name,level:existing.level,branch:'all',slot:existing.slot,pool:'mapRare',raw:existing.dropPpm/1e6,ppm:existing.dropPpm,price:1936,priceStatus:'proposed from current Lv.50 bracelet price 1760 × 55/50',stats:{...existing.stats,...existing.baseBonus},orangeEffect:existing.orangeEffect,gradeDropPpm:existing.gradeDropPpm,icon:existing.icon,existing:true,setId:null};
const tiers=[
 [{hp:65,mp:15},{guard:100,break:140},{damage:100,guard:45}],
 [{hp:60,mp:22},{damage:110,break:170},{crit:100,damage:40}]
];
const sets=tiers.map((steps,i)=>{
 const pieces=gear.slice(i*5,i*5+5),{set,branch,level}=pieces[0];
 assert.deepEqual(pieces.map(p=>p.slot),slots);assert(pieces.every(p=>p.set===set&&p.branch===branch&&p.level===level));
 const total={};for(const bonus of steps)for(const [k,n] of Object.entries(bonus)){total[k]=(total[k]??0)+n;assert(total[k]<=CAPS[k]);}
 return {set,branch,level,handsApart:true,accessoryIndependent:true,tiers:steps.map((bonus,j)=>({count:3+j,bonus})),total};
});
// Each branch uses the real Jadecrag Cleric Lv45 set as its stat budget reference.
const pointKeys=['str','agi','vit','int','dex','luk'];const points=stats=>pointKeys.reduce((n,k)=>n+(stats[k]??0),0);
const base=JADECRAG_GEAR.filter(g=>g.id.startsWith('jc-seal45-'));assert.equal(base.length,5);
for(const [i,g] of gear.entries()){
 const source=base.find(x=>x.slot===g.slot);assert(source);assert.equal(g.kind??null,source.kind??null,g.name);
 assert.equal(points(g.stats)-points(source.stats),i<5?2:3,g.name);
}
let setChecks=0;
for(const s of sets){
 const own=gear.filter(g=>g.set===s.set),other=gear.filter(g=>g.set!==s.set);
 for(let mask=0;mask<32;mask++){
  const chosen=own.filter((g,i)=>mask&(1<<i));const mixed=[...chosen,...other.filter(g=>!chosen.some(p=>p.slot===g.slot)),acc,{...acc,slot:'accessory-2'}];
  const groups=(role)=>new Set(mixed.filter(g=>g.set===s.set&&g.branch===role).map(g=>g.slot)).size;
  assert.equal(groups(s.branch),chosen.length);assert.equal(groups('warrior'),0);assert.equal(groups('cleric'),0);assert.equal(groups(s.branch==='Dawn Bishop'?'Apostate':'Dawn Bishop'),0);
  assert.equal(s.tiers.filter(t=>groups(s.branch)>=t.count).length,Math.max(0,chosen.length-2));setChecks++;
 }
}
const profiles=rows.map(p=>{
 const i=models.findIndex(m=>m.key===p.key),lv=p.level;
 const items=[...common[i],...gear.filter(g=>g.source===i&&lv>=g.level),...(lv>=acc.level?[acc]:[])];
 const table=items.map(g=>({itemTypeId:g.id,pool:g.pool,chance:g.raw,min:1,max:1,selection:'exclusive'}));
 const odds=dropOdds(table,lv),results=items.map(g=>({id:g.id,rate:odds.get(g.id)}));assert.equal(odds.size,items.length);
 assert(table.reduce((a,t)=>a+t.chance,0)<=1);
 for(const [j,g] of items.entries()){
  assert(!g.level||lv>=g.level);assert(Math.abs(results[j].rate*1e6-g.ppm)<1e-6,g.name+' '+results[j].rate);
 }
 const rare=results.slice(4).reduce((s,t)=>s+t.rate,0);assert(rare<=gearCapOf(lv));
 assert(Math.abs(results.slice(0,4).reduce((s,t)=>s+t.rate,0)-.387)<1e-10);
 return {source:i,name:p.name,level:lv,table,results,rare,empty:1-.387-rare,commonCoins:+common[i].reduce((n,g)=>n+g.price*odds.get(g.id),0).toFixed(4)};
});
assert.equal(profiles.length,18);assert.equal(new Set(profiles.flatMap(p=>p.results.map(t=>t.id))).size,35);
for(const g of gear)assert(profiles.some(p=>p.results.some(d=>d.id===g.id)));
// Monte Carlo via the real game's rollDrops implementation. One million per unique exact drop table.
const tests=[];
for(const p of profiles){
 const key=p.results.map(r=>r.id+':'+r.rate).join('|');if(tests.some(t=>t.key===key))continue;
 let seed=171993+p.level*881+p.source;const rng=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return(seed>>>0)/4294967296};
 const n=1e6,counts=Object.fromEntries(p.results.map(t=>[t.id,0]));
 for(let j=0;j<n;j++){
  const hit=rollDrops(p.table,rng,p.level);assert(hit.length<=1);
  if(hit.length){const h=hit[0];assert(Object.hasOwn(counts,h.itemTypeId));assert.equal(h.qty,1);counts[h.itemTypeId]++;}
 }
 for(const {id,rate} of p.results)assert(Math.abs(counts[id]-n*rate)<6*Math.sqrt(n*rate*(1-rate))+2,id);
 tests.push({key,source:p.source,level:p.level,n,counts});
}
const totalRolls=tests.reduce((n,t)=>n+t.n,0),pct=p=>`${+(p*100).toFixed(6)}%`;
const plan={status:'owner-approved',source:'85fe841a5',map:'wildwood-01',common,gear,sets,acc,grades,profiles,tests,totalRolls,setChecks};
save('drops.json',JSON.stringify(plan,null,2)+'\n');
const statNames={str:'STR',agi:'AGI',vit:'VIT',int:'INT',dex:'DEX',luk:'LUK',atk:'ATK',def:'DEF',matk:'MATK',hp:'HP',mp:'MP',crit:'คริติคอล',damage:'ดาเมจ',guard:'ลดดาเมจ',break:'ทำลาย Shield'};
const showStats=(o,set=false)=>Object.entries(o).map(([k,v])=>`${statNames[k]} +${set&&['crit','damage','guard','break'].includes(k)?`${v/100}%`:v}`).join(' · ');
const range=(lo,hi)=>lo===hi?`${lo}`:`${lo}–${hi}`;
const table=(head,body)=>[head,head.map(()=> '---'),...body].map(t=>'| '+t.join(' | ')+' |').join('\n');
const all=[...common.flat(),...gear,acc];
const csv=[['มอน','Lv.','ไอเทม','ประเภท','Lv. สวม','เซ็ต/อาชีพ','เรทสุทธิ','ขายคืน','สเตตัสฐาน','แนวทางคราฟต์'],...profiles.flatMap(p=>p.results.map(r=>{const o=all.find(a=>a.id===r.id);return [p.name,p.level,o.name,o.pool,o.level??'',o.branch??'',pct(r.rate),o.price,o.stats?showStats(o.stats):'',o.use??''];}))].map(r=>r.map(c=>'"'+String(c).replaceAll('"','""')+'"').join(',')).join('\n');save('drops.csv','\ufeff'+csv+'\n');
const commonRows=models.map((m,i)=>[m.name+' Lv.'+range(m.lo,m.hi),...common[i].map(g=>g.name+' · '+g.price+' เหรียญ'+(g.pool==='material'?' · '+g.use:''))]);
const gsource=g=>{const m=models[g.source];return m.name+' Lv.'+range(Math.max(m.lo,g.level),m.hi);};
const setMd=sets.map(s=>`### เซ็ต${s.set} · ${s.branch} Lv.${s.level}\n\n${table(['ชิ้น','ช่อง','สเตตัสฐาน','แหล่งดรอป','สุทธิ','ขายคืน'],gear.filter(g=>g.set===s.set).map(g=>[g.name,g.slot,showStats(g.stats),gsource(g),pct(g.ppm/1e6),g.price]))}\n\n${s.tiers.map(t=>'- '+t.count+' ชิ้น '+showStats(t.bonus,true)).join('\n')}\n\nรวมครบชุด ${showStats(s.total,true)}`).join('\n\n');
const variantRows=[];for(const m of models){const own=profiles.filter(p=>p.name===m.name);let first=own[0],end=first.level,key=first.results.map(r=>r.id).join('|');const add=()=>variantRows.push([m.name+' Lv.'+range(first.level,end),first.results.slice(4).map(x=>all.find(a=>a.id===x.id).name+' '+pct(x.rate)).join(' · ')||'—',pct(.387+first.rare),pct(first.empty),first.commonCoins.toFixed(2)]);for(const p of own.slice(1)){const k=p.results.map(r=>r.id).join('|');if(k!==key){add();first=p;key=k;}end=p.level;}add();}
const md=`# G6.104 · ป่าพฤกษาบรรพกาล W-01 · ไอเทมดรอป V1\n\nเจ้าของรับภาพและค่าสู้/พาสซีฟครบ 18 โปรไฟล์แล้ว · เสนอ 35 รหัส (24 ของทั่วไป + 10 อุปกรณ์ + เครื่องประดับเดิม 1) · เจ้าของรับภาพและเรทแล้ว 2 ม.ค. 2027\n\n[เปิดหน้าตรวจรายมอน/ชุด](drops-review.html) · [CSV แยกรายระดับ](drops.csv) · [ข้อมูลและผลสุ่ม](drops.json)\n\n## ของขายและวัตถุดิบ\n\n![ของดรอป 24 ชนิด](loot-v1.png)\n\nคอลัมน์ตามลำดับมอนทั้งหก แถวบนลงล่างตรงกับของขายสองชนิดและวัตถุดิบสองชนิด · เรทต่อการล้มมอนหนึ่งตัวก่อนบัฟ · งานคราฟต์เป็นแนวทางเท่านั้น ราคาใช้ lootPrice ×2.3 ตาม G6.109\n\n${table(['มอน','ขาย 11.61%','ขาย 8.60%','วัตถุดิบ 10.75%','วัตถุดิบ 7.74%'],commonRows)}\n\nทั่วไปสุทธิรวม 38.70% ต่อตัว (ก่อนลด 27/20/25/18% และตัวคูณ 0.43) · คาดหวังรายได้ทั่วไป ${profiles[0].commonCoins.toFixed(2)}–${profiles.at(-1).commonCoins.toFixed(2)} เหรียญ/ตัว ไม่ใช่รายได้ต่อเวลา\n\n## ชุดอุปกรณ์คลาสสอง\n\n![ชุด Dawn Bishop และ Apostate](equipment-v1.png)\n\nแถวบน Dawn Bishop Lv.55 และแถวล่าง Apostate Lv.60 · 5 ช่อง หัว เสื้อพร้อมบ่าแขน กางเกงพร้อมรองเท้า คทา คัมภีร์ · ชุดสุริยพฤกษาใช้ใบไม้ขาวทอง/มรกตและตราสุริยะ รักษารูปคทาปีกและคัมภีร์ศักดิ์สิทธิ์ · ชุดรากทมิฬใช้หนามไม้แดงเข้ม/ม่วงและอำพันแดง รักษาฮูดและคทาตะเกียงแขวนกับคัมภีร์พันโซ่ตามโครง Apostate · เทียบชุด Cleric ผนึกหยก Lv.45 เพิ่มงบสเตตัสชิ้นละ 2 และ 3 จุดตามระดับ พร้อม DEF/MATK ตามขั้น\n\n${setMd}\n\nแต่ละเซ็ตนับ 5 ช่องแยกตามแบบ E-01: หัว ลำตัว ขา มือหลัก มือรอง · โบนัส 3/4/5 สะสม · ชิ้นข้ามเซ็ตและเครื่องประดับไม่นับแทนช่องของเซ็ต · สวมได้เฉพาะสายที่ระบุและเลเวลถึง · ทั้งสองสายถือคทามือหลักและคัมภีร์มือรองตาม G7.196 โดยชุดประจำสายใช้สิทธิ์สวมเฉพาะสายและระดับของชิ้น\n\n## เครื่องประดับเดิม · สร้อยชีพพฤกษา\n\n![สร้อยชีพพฤกษา](../../art/final/accessories-v1/icons/acc-wildwood-heart.png)\n\nLv.55 · ทุกอาชีพ · ${showStats(acc.stats)} · เกรดส้ม ชีพแห่งพฤกษา HP สูงสุด +22 · ดรอปสุทธิ 0.01% จากมอนประจำถิ่นทุกตัว Lv.55+ · เสนอราคาขายคืน ${acc.price.toLocaleString('en-US')} เหรียญ เทียบราคาเครื่องประดับ Lv.50 คูณ 55/50 · รหัสเดิม ${acc.id} · แยกจากทั้งสองเซ็ตตาม E-01 · ยังไม่แก้ทะเบียน\n\n## เรทดรอปรวมตามช่วงเลเวล\n\n${table(['มอน/ช่วงระดับ','ของหายากและเรทสุทธิ','รวมทุกชิ้น','ไม่ตก','เหรียญ/ตัวจากของทั่วไป'],variantRows)}\n\nเกรดเมื่อชนะดรอปอุปกรณ์หรือเครื่องประดับ: ${grades.map(g=>g.name+' '+g.weight+'% ('+g.options+' ออปชัน)').join(' · ')} · ตัวอย่างอาวุธส้ม 0.025% × 2% = 0.0005% ต่อครั้ง · สร้อยส้ม 0.0002% ต่อครั้ง\n\n## ตรวจความสอดคล้อง\n\n${profiles.length} โปรไฟล์ ใช้ dropOdds ของเกมจริง · ${tests.length} ตารางต่างกัน สุ่ม ${totalRolls.toLocaleString('en-US')} ครั้งด้วย rollDrops ผ่าน (ดรอปได้ไม่เกิน 1 ชิ้น) · ตรวจนับเซ็ต ${setChecks} กรณี · ตรวจหน้ารายมอน 18 เลเวลและชุด 10 ชิ้นบน 1440 และ 390 px รวม 36 การเลือก 20 การ์ดชุด พร้อมภาพอาชีพต้นแบบ · ทุกไอเทมมีแหล่งระดับถึงข้อกำหนด · อัตราอุปกรณ์ต่ำกว่าเพดาน G6.109 · รหัส draft ยังเป็นข้อเสนอ · เพดานผู้เล่นยัง 50 และสายคลาสสองยังล็อก G5.11/G4.58 · เจ้าของรับแล้ว อยู่ในขั้นตรวจสวมตาม G7.198 และเชื่อมระบบจริง\n`;
save('drops.md',md);
const payload=JSON.stringify({models,common,gear,sets,acc,grades,profiles,totalRolls,setChecks,statNames}).replaceAll('<','\\u003c');
const template=fs.readFileSync(file('drops-template.html'),'utf8');save('drops-review.html',template.replace('%%DATA%%',payload));
console.log(`PASS ${profiles.length} profiles, ${all.length} item IDs, ${setChecks} set checks, ${totalRolls.toLocaleString('en-US')} rolls; ${tests.length} unique tables.`);

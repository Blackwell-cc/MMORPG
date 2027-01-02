// Proposal only · G6.228 · generate tables from the approved Whitecrown profiles.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {dropOdds,rollDrops} from '../../packages/shared/src/rules/combat.ts';
import {gearCapOf} from '../../packages/shared/src/data/drop-rate.ts';
import {lootPrice} from '../../packages/shared/src/data/shop.ts';
import {ACCESSORY_GRADES,accessoryOf} from '../../packages/shared/src/data/accessories.ts';
import {CAPS,MEADOW_GRADES} from '../../packages/shared/src/data/meadow-quality.ts';
import {RING_GEAR} from '../../packages/shared/src/data/moon-storm-gear.ts';
const file=f=>new URL(f,import.meta.url);
const read=f=>JSON.parse(fs.readFileSync(file(f),'utf8'));
const save=(f,s)=>fs.writeFileSync(file(f),s);
const {models,rows}=read('balance.json');
const winter=read('../winterstorm-68/drops/plan.json');
const registry=read('../../data/Item/accessories-v1/catalog.json');
const existing=registry.items.find(i=>i.id==='acc-whitecrown');
assert.equal(existing.mapId,'whitecrown-glacier-01');assert.equal(existing.level,65);assert.equal(existing.dropPpm,100);
assert.equal(existing.setId,null);assert.equal(existing.stage,'future-map');assert.ok(accessoryOf(existing.id));
const grades=ACCESSORY_GRADES.map(g=>({...g,name:MEADOW_GRADES[g.id].name}));
assert.deepEqual(grades.map(g=>g.weight),[59,25,11,3,2]);assert.deepEqual(grades.map(g=>g.options),[0,1,2,3,3]);
assert.equal(models.length,6);assert.equal(rows.length,23);
const names=[
 {items:['ปลายเขี้ยวผลึกบิ่น','เศษเกล็ดไพลิน','คมผลึกขาว','แกนผลึกเขี้ยว'],prices:[24,20,29,23],uses:['เจียระไนคมดาบหรือปลายลูกธนู','ฝังแกนในหัวหมวก']},
 {items:['เศษเคียวจันทรา','ชิ้นหน้ากากจันทรา','ผลึกจันทร์เสี้ยว','มุกจันทร์เยือก'],prices:[25,21,31,24],uses:['ตีขอบโล่โค้ง','ฝังตราเกราะหรือเข็มขัด']},
 {items:['เศษแขนไอเยือก','เกล็ดม่านธาร','ขวดธารเยือก','แก่นหยดธาร'],prices:[27,22,32,26],uses:['ชุบโลหะผลึกให้คงรูป','ฝังแกนดาบและธนู']},
 {items:['แผ่นเกราะผาหิมะ','ข้อเกล็ดน้ำแข็งบิ่น','แท่งแร่ผลึกผา','แผ่นเกล็ดน้ำแข็งแน่น'],prices:[28,24,34,28],uses:['หล่อแผงอกและไหล่','ทำสนับเข่าและขอบรองเท้า']},
 {items:['เศษคมปลายหอก','สายรัดด้ามเหมันต์','แท่งเหล็กไพลิน','แผ่นหนังผลึกเยือก'],prices:[30,25,36,29],uses:['หลอมปลายคันธนูและหัวลูกธนู','ถักสายรัดซองลูกธนู']},
 {items:['ยอดมงกุฎหัก','ข้อกำปั้นร้าว','แกนมงกุฎนิรันดร์','เกล็ดมงกุฎหนา'],prices:[32,27,39,31],uses:['ฝังอัญมณีและแกนเกราะขั้นสูง','เสริมเปลือกเกราะเกล็ดมังกร']}
];
const rates=[.27,.20,.25,.18],net=[116100,86000,107500,77400];
const common=names.map((entry,i)=>rates.map((raw,j)=>{
 const id=`draft-wc-loot-${j*6+i+1}`,pool=j<2?'trade':'material';
 return {id,name:entry.items[j],pool,raw,ppm:net[j],source:i,icon:j*6+i,basePrice:entry.prices[j],price:lootPrice(id,pool,entry.prices[j]),use:j>=2?entry.uses[j-2]:'ขายร้าน'};
}));
const slots=['head','body','legs','right-hand','left-hand'];
const gear=[
 {name:'มงกุฎสิงห์เหมันต์',source:0,ppm:400,stats:{str:4,vit:6,dex:2,def:11}},
 {name:'เกราะราชสีห์ธารา',source:3,ppm:300,stats:{str:4,agi:2,vit:8,def:20}},
 {name:'สนับขาราชสีห์ขาว',source:0,ppm:400,stats:{str:3,agi:4,vit:5,dex:2,def:11}},
 {name:'ดาบราชันผลึกธาร',source:2,ppm:250,stats:{str:12,vit:3,dex:4,atk:55},kind:'sword'},
 {name:'โล่มงกุฎราชสีห์',source:1,ppm:300,stats:{vit:10,dex:3,def:36},kind:'shield'},
 {name:'ผ้าคาดมังกรเกล็ดเหมันต์',source:2,ppm:400,stats:{dex:7,agi:5,luk:2,def:12}},
 {name:'เกราะเกล็ดมังกรธารขาว',source:5,ppm:300,stats:{vit:7,agi:4,dex:4,def:22}},
 {name:'สนับขาเกล็ดธารเยือก',source:3,ppm:400,stats:{agi:7,vit:3,dex:5,def:12}},
 {name:'ธนูเขี้ยวมังกรผลึก',source:4,ppm:250,stats:{dex:18,agi:5,vit:2,atk:54},kind:'bow'},
 {name:'ซองลูกธนูมังกรธารา',source:4,ppm:300,stats:{dex:5,agi:4,luk:3,hp:55,def:7},kind:'quiver'}
].map((g,i)=>{
 const set=i<5?'ราชสีห์มงกุฎขาว':'มังกรเกล็ดธารขาว',branch=i<5?'Lion Knight':'Drake Ranger',level=i<5?60:65,slot=slots[i%5];
 const basePrice=[1105,1391,1157,1690,1391][i%5];
 return {...g,set,branch,level,classTier:2,slot,id:`draft-wc-${i<5?'lion':'drake'}-${slot}`,icon:i,pool:'equipment',raw:g.ppm/500000,price:i<5?basePrice:Math.round(basePrice*1.08)};
});
const acc={id:existing.id,name:existing.name,level:existing.level,branch:'all',slot:existing.slot,pool:'mapRare',raw:existing.dropPpm/1e6,ppm:existing.dropPpm,price:2288,priceStatus:'proposed from current Lv.50 bracelet price 1760 × 65/50',stats:{...existing.stats,...existing.baseBonus},orangeEffect:existing.orangeEffect,gradeDropPpm:existing.gradeDropPpm,icon:existing.icon,existing:true,setId:null};
const tiers=[
 [{hp:70,mp:10},{guard:95,break:175},{damage:120,guard:55}],
 [{hp:65,mp:15},{crit:115,break:165},{damage:150,crit:20}]
];
const sets=tiers.map((steps,i)=>{
 const pieces=gear.slice(i*5,i*5+5),{set,branch,level}=pieces[0];
 assert.deepEqual(pieces.map(p=>p.slot),slots);assert(pieces.every(p=>p.set===set&&p.branch===branch&&p.level===level));
 const total={};for(const bonus of steps)for(const [k,n] of Object.entries(bonus)){total[k]=(total[k]??0)+n;assert(total[k]<=CAPS[k]);}
 return {set,branch,level,handsApart:true,accessoryIndependent:true,tiers:steps.map((bonus,j)=>({count:3+j,bonus})),total};
});
// Strength budget: Lion +3 raw stats and 10% per 5 levels to each original Lv45 piece;
// Drake +2 raw stats from the approved Lv55 Nightstalker proposal, lighter ranged identity.
const pointKeys=['str','agi','vit','int','dex','luk'];const points=stats=>pointKeys.reduce((n,k)=>n+(stats[k]??0),0);
const lionBase=RING_GEAR.filter(g=>g.id.startsWith('fg-warrior-'));
const drakeBase=winter.gear.filter(g=>g.branch==='Nightstalker');assert.equal(lionBase.length,5);assert.equal(drakeBase.length,5);
for(const [i,g] of gear.entries()){
 const source=i<5?lionBase.find(x=>x.slot===g.slot):drakeBase.find(x=>x.slot===g.slot);
 assert(source);assert.equal(points(g.stats)-points(source.stats),i<5?3:2,g.name);
}
let setChecks=0;
for(const s of sets){
 const own=gear.filter(g=>g.set===s.set),other=gear.filter(g=>g.set!==s.set);
 for(let mask=0;mask<32;mask++){
  const chosen=own.filter((g,i)=>mask&(1<<i));const mixed=[...chosen,...other.filter(g=>!chosen.some(p=>p.slot===g.slot)),acc,{...acc,slot:'accessory-2'}];
  const groups=(role)=>new Set(mixed.filter(g=>g.set===s.set&&g.branch===role).map(g=>g.slot)).size;
  assert.equal(groups(s.branch),chosen.length);assert.equal(groups('warrior'),0);assert.equal(groups('archer'),0);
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
assert.equal(profiles.length,23);assert.equal(new Set(profiles.flatMap(p=>p.results.map(t=>t.id))).size,35);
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
const plan={status:'proposal-awaiting-owner',source:'646580993',map:'whitecrown-glacier-01',common,gear,sets,acc,grades,profiles,tests,totalRolls,setChecks};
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
const md=`# G6.228 · ธารน้ำแข็งมงกุฎขาว N-03 · ไอเทมดรอป V1\n\nเจ้าของรับภาพและค่าสู้/พาสซีฟครบ 23 โปรไฟล์แล้ว · เสนอ 35 รหัส (24 ของทั่วไป + 10 อุปกรณ์ + เครื่องประดับเดิม 1) · รอเจ้าของตรวจภาพและเรท\n\n[เปิดหน้าตรวจรายมอน/ชุด](drops-review.html) · [CSV แยกรายระดับ](drops.csv) · [ข้อมูลและผลสุ่ม](drops.json)\n\n## ของขายและวัตถุดิบ\n\n![ของดรอป 24 ชนิด](loot-v1.png)\n\nคอลัมน์ตามลำดับมอนทั้งหก แถวบนลงล่างตรงกับของขายสองชนิดและวัตถุดิบสองชนิด · เรทต่อการล้มมอนหนึ่งตัวก่อนบัฟ · งานคราฟต์เป็นแนวทางเท่านั้น ราคาใช้ lootPrice ×2.3 ตาม G6.109\n\n${table(['มอน','ขาย 11.61%','ขาย 8.60%','วัตถุดิบ 10.75%','วัตถุดิบ 7.74%'],commonRows)}\n\nทั่วไปสุทธิรวม 38.70% ต่อตัว (ก่อนลด 27/20/25/18% และตัวคูณ 0.43) · คาดหวังรายได้ทั่วไป ${profiles[0].commonCoins.toFixed(2)}–${profiles.at(-1).commonCoins.toFixed(2)} เหรียญ/ตัว ไม่ใช่รายได้ต่อเวลา\n\n## ชุดอุปกรณ์คลาสสอง\n\n![ชุด Lion Knight และ Drake Ranger](equipment-v1.png)\n\nแถวบน Lion Knight Lv.60 (หัว เสื้อพร้อมบ่าและแขน กางเกงพร้อมรองเท้า ดาบใหญ่ โล่) · แถวล่าง Drake Ranger Lv.65 (หัว เสื้อพร้อมไหล่และแขน กางเกงพร้อมรองเท้า ธนู ซองลูกธนู) · ใช้เอกลักษณ์ราชสีห์และเกล็ดมังกรจากคลาสต้นฉบับ ทั้งสองเซ็ตใช้ผลึกขาวในแมพเดียวกันและอิงสเกลค่าสู้ E-01 · Lion เทียบชุด Frostglass Lv.45 เพิ่มงบสเตตัสชิ้นละ 3 และ DEF/ATK ตามระดับ · Drake เทียบ Nightstalker Lv.55 เพิ่มงบชิ้นละ 2\n\n${setMd}\n\nแต่ละเซ็ตนับ 5 ช่องแยกตามแบบ E-01: หัว ลำตัว ขา มือหลัก มือรอง · โบนัส 3/4/5 สะสม · ชิ้นข้ามเซ็ตและเครื่องประดับไม่นับแทนช่องของเซ็ต · สวมได้เฉพาะสายที่ระบุและเลเวลถึง · ธนูใช้สองมือจริง ซองลูกธนูคือช่องมือรองตามมาตรฐาน G7.196\n\n## เครื่องประดับเดิม · สร้อยมงกุฎหิมะ\n\n![สร้อยมงกุฎหิมะ](../../art/final/accessories-v1/icons/acc-whitecrown.png)\n\nLv.65 · ทุกอาชีพ · ${showStats(acc.stats)} · เกรดส้ม มงกุฎแห่งหิมะ +0.65% ลดดาเมจ (guard) · ดรอปสุทธิ 0.01% จากมอนประจำถิ่นทุกตัว Lv.65+ · เสนอราคาขายคืน ${acc.price.toLocaleString('en-US')} เหรียญ เทียบราคาเครื่องประดับ Lv.50 คูณ 65/50 · รหัสเดิม ${acc.id} · แยกจากทั้งสองเซ็ตตาม E-01 · ยังไม่แก้ทะเบียน\n\n## เรทดรอปรวมตามช่วงเลเวล\n\n${table(['มอน/ช่วงระดับ','ของหายากและเรทสุทธิ','รวมทุกชิ้น','ไม่ตก','เหรียญ/ตัวจากของทั่วไป'],variantRows)}\n\nเกรดเมื่อชนะดรอปอุปกรณ์หรือเครื่องประดับ: ${grades.map(g=>g.name+' '+g.weight+'% ('+g.options+' ออปชัน)').join(' · ')} · ตัวอย่างอาวุธส้ม 0.025% × 2% = 0.0005% ต่อครั้ง · สร้อยส้ม 0.0002% ต่อครั้ง\n\n## ตรวจความสอดคล้อง\n\n${profiles.length} โปรไฟล์ ใช้ dropOdds ของเกมจริง · ${tests.length} ตารางต่างกัน สุ่ม ${totalRolls.toLocaleString('en-US')} ครั้งด้วย rollDrops ผ่าน (ดรอปได้ไม่เกิน 1 ชิ้น) · ตรวจนับเซ็ต ${setChecks} กรณี · ตรวจหน้าจอ 1440 และ 390 px ครบ 46 กรณีและแยกภาพชุดเป็นสิบช่องสำหรับหน้าตรวจ · ทุกไอเทมมีแหล่งระดับถึงข้อกำหนด · อัตราอุปกรณ์ต่ำกว่าเพดาน G6.109 · รหัส draft ยังเป็นข้อเสนอ · เพดานผู้เล่นยัง 50 และสายคลาสสองยังล็อก G5.11/G4.58 · รอเจ้าของรับภาพและเรทก่อนตรวจสวมตาม G7.198 และเชื่อมระบบจริง\n`;
save('drops.md',md);
const payload=JSON.stringify({models,common,gear,sets,acc,grades,profiles,totalRolls,setChecks,statNames}).replaceAll('<','\\u003c');
const template=fs.readFileSync(file('drops-template.html'),'utf8');save('drops-review.html',template.replace('%%DATA%%',payload));
console.log(`PASS ${profiles.length} profiles, ${all.length} item IDs, ${setChecks} set checks, ${totalRolls.toLocaleString('en-US')} rolls; ${tests.length} unique tables.`);

// Proposal only. Regenerate from the repo root with Node 24.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {dropOdds,rollDrops} from '../../../packages/shared/src/rules/combat.ts';
import {gearCapOf} from '../../../packages/shared/src/data/drop-rate.ts';
import {lootPrice} from '../../../packages/shared/src/data/shop.ts';
import {CAPS,MEADOW_GRADES} from '../../../packages/shared/src/data/meadow-quality.ts';
import {ACCESSORY_GRADES} from '../../../packages/shared/src/data/accessories.ts';
const file=f=>new URL(f,import.meta.url), save=(f,s)=>fs.writeFileSync(file(f),s+'\n');
const {mobs,gear:base,rows,ring}=JSON.parse(fs.readFileSync(file('../balance.json')));
const pct=p=>+(p*100).toFixed(6)+'%', rates=[.27,.20,.25,.18];
const loot=[
 ['กลีบเหมยคม','เกสรคู่สีทอง','เคียวไม้เหมย','ขวดน้ำหวานเหมยชาด',[21,17,26,20],'ทำเงี่ยงลูกดอก','ผสมน้ำยาเคลือบหนัง'],
 ['กิ่งสนหิมะ','เปลือกสนบิด','เชือกรากสน','อำพันเข็มสน',[22,18,27,21],'ถักสายหน้าไม้','อัดประสานคันหน้าไม้'],
 ['แผ่นน้ำแข็งร้าว','เศษกรามน้ำแข็ง','เขี้ยวน้ำแข็งคู่','ผลึกเนตรเหว',[23,19,28,22],'เสริมขอบสนับขา','ทำเลนส์เล็ง'],
 ['ปุยเมฆม่วง','ปลายเขาทองหัก','เขาจันทร์อัสนี','ผลึกสายฟ้าม่วง',[24,20,30,24],'ทำสันปกตำรา','ฝังยอดหมวกเวท'],
 ['สะเก็ดผาหิมะ','งาผาบิ่น','สันผลึกธารแข็ง','แท่งเหล็กเหมันต์',[26,22,32,26],'เสริมชายเสื้อคลุม','หล่อแกนคทา'],
 ['เกล็ดนาคขาว','หนวดนาคเงิน','เกล็ดคอสีฟ้า','แก่นเพลิงนาค',[28,23,34,28],'ทอผ้ากันไอเย็น','จุดแกนเพลิงคทา']
];
const common=loot.map((row,i)=>rates.map((raw,j)=>{
 const id='draft-ws-'+mobs[i].key+'-'+j,pool=j<2?'trade':'material';
 return {name:row[j],id,pool,raw,use:j>=2?row[j+3]:null,basePrice:row[4][j],price:lootPrice(id,pool,row[4][j])};
}));
const slots=['head','body','legs','right-hand','left-hand'];
const values=[
 {dex:6,agi:4,luk:2,def:10},{dex:4,agi:3,luk:3,hp:45,def:5},
 {vit:7,agi:3,dex:3,def:18},{dex:16,agi:5,vit:2,atk:48},{agi:6,vit:3,dex:4,def:10},
 {int:6,dex:4,luk:2,def:11},{int:5,dex:4,vit:3,luk:1,mp:69,def:10,matk:17},
 {agi:4,vit:4,int:2,dex:4,def:11},{vit:7,int:4,agi:2,luk:1,def:20},{int:13,dex:5,vit:1,matk:67}
];
const gear=base.map((g,i)=>{
 const icon=[0,4,1,3,2,5,9,7,6,8][i],slot=slots[icon%5];
 return {...g,icon,slot,id:'draft-ws-'+g.level+'-'+slot,classTier:2,stats:values[i],price:[1020,1284,1068,1560,1284,1105,1391,1157,1690,1391][icon],pool:'equipment',raw:g.ppm/500000};
}).sort((a,b)=>a.icon-b.icon);
const acc={...ring,pool:'mapRare',raw:ring.dropPpm/1e6};
const tiers=[
 [{hp:60,mp:12},{crit:100,break:150},{damage:135}],
 [{hp:45,mp:45},{damage:70,break:200},{damage:85,crit:75}]
];
const sets=tiers.map((steps,i)=>{
 const pieces=gear.slice(i*5,i*5+5),{set,branch,level}=pieces[0];
 assert.deepEqual(pieces.map(p=>p.slot),slots);
 assert(pieces.every(p=>p.set===set&&p.branch===branch&&p.level===level));
 const total={};
 steps.forEach(o=>Object.entries(o).forEach(([k,n])=>{total[k]=(total[k]??0)+n;assert(total[k]<=CAPS[k]);}));
 return {set,branch,level,handsApart:true,tiers:steps.map((bonus,j)=>({count:3+j,bonus})),total};
});
// Model proposed separate-slot counting without registering a family in the game.
for(const s of sets)for(let mask=0;mask<32;mask++){
 const chosen=gear.filter(g=>g.set===s.set && mask&(1<<(g.icon%5)));
 const mixed=[...chosen,...gear.filter(g=>g.set!==s.set&&!chosen.some(p=>p.slot===g.slot)),acc,acc];
 const count=new Set(mixed.filter(g=>g.set===s.set).map(g=>g.slot)).size;
 assert.equal(count,chosen.length);
 assert.equal(s.tiers.filter(t=>count>=t.count).length,Math.max(0,chosen.length-2));
}
const profiles=rows.map(row=>{
 const i=mobs.findIndex(m=>m.name===row.name),lv=row.level;
 const items=[...common[i],...base.map(g=>gear.find(x=>x.name===g.name)).filter(g=>g.source===i),...(lv>=acc.level?[acc]:[])];
 assert.deepEqual(items.slice(4).map(g=>({name:g.name,ppm:g.ppm??g.dropPpm})),row.drops);
 const table=items.map(g=>({itemTypeId:g.id,pool:g.pool,chance:g.raw,min:1,max:1,selection:'exclusive'}));
 const odds=dropOdds(table,lv),results=items.map(g=>({id:g.id,rate:odds.get(g.id)}));
 assert.equal(odds.size,items.length);
 assert.ok(table.reduce((a,t)=>a+t.chance,0)<=1);
 for(const [j,g] of items.entries()){
  assert(!g.level||lv>=g.level);
  const target=j<4?[116100,86000,107500,77400][j]:g.ppm??g.dropPpm;
  assert(Math.abs(results[j].rate*1e6-target)<1e-6,g.name+' '+results[j].rate);
 }
 const rare=results.slice(4).reduce((a,t)=>a+t.rate,0);
 assert(rare<=gearCapOf(lv));
 return {i,monster:row.name,level:lv,table,results,rare,empty:1-.387-rare,commonCoins:+common[i].reduce((a,g)=>a+g.price*odds.get(g.id),0).toFixed(4)};
});
assert.equal(profiles.length,21);
assert.equal(new Set(profiles.flatMap(p=>p.results.map(t=>t.id))).size,35);
const tests=[];
for(const p of profiles){
 if(tests.some(t=>t.i===p.i&&t.rare===p.rare))continue;
 let seed=171993+p.level*881+p.i;
 const rng=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return(seed>>>0)/4294967296};
 const counts=Object.fromEntries(p.results.map(t=>[t.id,0])),n=1e6;
 for(let j=0;j<n;j++){
  const hits=rollDrops(p.table,rng,p.level);
  assert(hits.length<=1);
  if(hits.length){const h=hits[0];assert(Object.hasOwn(counts,h.itemTypeId));assert.equal(h.qty,1);counts[h.itemTypeId]++;}
 }
 for(const {id,rate} of p.results)assert(Math.abs(counts[id]-n*rate)<6*Math.sqrt(n*rate*(1-rate))+2);
 tests.push({i:p.i,level:p.level,rare:p.rare,n,counts});
}
assert.equal(tests.length,7);
const grades=ACCESSORY_GRADES.map(g=>({...g,name:MEADOW_GRADES[g.id].name}));
assert.deepEqual(grades.map(g=>g.weight),[59,25,11,3,2]);
save('plan.json',JSON.stringify({status:'proposal',units:'probabilities 0..1, combat percentages bp',common,gear,sets,acc,grades,profiles,tests},null,2));
console.log(profiles.map(p=>[p.level,pct(p.rare),p.commonCoins]),tests.length);

const fmt=o=>Object.entries(o).map(([k,n])=>{
 const label={damage:'ดาเมจ',crit:'โอกาสคริติคอล',break:'ลดเกจโล่',guard:'ลดดาเมจรับ'}[k];
 return label?label+' +'+n/100+'%':k.toUpperCase()+' +'+n;
}).join(' · ');
const source=i=>mobs[i].name+' Lv.'+mobs[i].start+'–'+mobs[i].end;
const rate=g=>pct(g.ppm/1e6);
const ringLine='แหวนวังวนเหมันต์ Lv.60 · ทุกอาชีพ · 0.01% จากมอน Lv.60 ขึ้นไป · แยกจากสองเซ็ต';
const ringStats=fmt({...acc.stats,...acc.baseBonus})+' · เกรดส้ม ลดเกจโล่เพิ่ม 1.45%';
const gradeLine=grades.map(g=>g.name+' '+g.weight+'%').join(' · ');
const intro='เจ้าของรับภาพไอเทมและตัวเลขแล้ว • อุปกรณ์คลาส 2 จำกัดตามสาย เก็บไว้ก่อนได้ • ดรอปสูงสุด 1 ชิ้นต่อการล่าหนึ่งตัว ก่อนบัฟ';
const general='แต่ละตัวมีของขาย 2 ชนิดกับวัตถุดิบ 2 ชนิด รวม 38.70% ต่อครั้ง ราคาขายคืนเป็นเหรียญต่อชิ้น งานคราฟต์เป็นแนวทาง ยังไม่เปิดสูตร';
const lines=['# ช่องผาพายุเหมันต์ E-01 · ของดรอป Lv.55–68',intro,'[ภาพอุปกรณ์พร้อมค่า](sets.png) · [ภาพของทั่วไป](materials.png) · [เปิดหน้ารีวิวในเครื่อง](review.html) · [ข้อมูลและผลทดสอบ](plan.json) · [มอนและพาสซีฟที่ผ่านแล้ว](../balance.md)','![ชุดทั้งสอง](equipment-v1.png)'];
for(const s of sets){
 lines.push('## '+s.set+' Lv.'+s.level+' · '+s.branch,
 '| ชิ้น | สเตตัสพื้นฐาน | แหล่ง | โอกาสต่อครั้ง | ขายคืน |\n|---|---|---|---:|---:|\n'+gear.filter(g=>g.set===s.set).map(g=>'| '+[g.name,fmt(g.stats),source(g.source),rate(g),g.price].join(' | ')+' |').join('\n'),
 s.tiers.map(t=>'- '+t.count+' ชิ้น เพิ่ม '+fmt(t.bonus)).join('\n')+'\n- รวมเมื่อครบชุด '+fmt(s.total));
}
lines.push('โบนัสสะสมตามจำนวนช่อง หัว ลำตัว ขา มือหลัก มือรอง นับแยกตามแบบเขี้ยวกระจกทมิฬ ซองลูกดอกติดหลังจึงใช้หน้าไม้สองมือได้ คทาและตำรานี้เป็นของ Frostfire Mage โดยเฉพาะ',
 ringLine+'\n\n'+ringStats+' ใช้รหัสเดิม acc-winter-vortex ไม่มีแหวนใหม่',
 '### เกรดเมื่อสุ่มได้อุปกรณ์หรือแหวน',gradeLine+' ตามลำดับมี 0 / 1 / 2 / 3 / 3 ออปชัน สุ่มโดยไม่ซ้ำชนิดตามช่องและเพดานกลาง ค่าสเตตัสด้านบนยังไม่รวมออปชัน ตัวอย่างหน้าไม้ตำนาน 0.025% × 2% = 0.0005% ต่อครั้ง แหวนตำนาน 0.0002%',
 '## ของขายและวัตถุดิบ',general,'![ของขายและวัตถุดิบ](loot-v1.png)',
 '| แหล่ง | ประเภท | ชื่อ | ขายคืน | เรท | ใช้งาน |\n|---|---|---|---:|---:|---|\n'+common.flatMap((group,i)=>group.map((g,j)=>'| '+[source(i),j<2?'ของขาย':'คราฟต์',g.name,g.price,pct(profiles.find(p=>p.i===i).results[j].rate),g.use??'ขายร้าน'].join(' | ')+' |')).join('\n'),
 '### อัตรารวมต่อหนึ่งตัว',
 '| มอน | Lv. | ของทั่วไป | อุปกรณ์รวมแหวน | ไม่ดรอป | มูลค่าเฉลี่ยของทั่วไปต่อการล่า |\n|---|---:|---:|---:|---:|---:|\n'+profiles.map(p=>'| '+[p.monster,p.level,'38.70%',pct(p.rare),pct(p.empty),p.commonCoins.toFixed(2)].join(' | ')+' |').join('\n'),
 '### การตรวจและงานต่อ',
 'รัน `node coord/winterstorm-68/drops/plan.mjs` ด้วย Node 24 ตรวจ dropOdds เทียบตารางที่ผ่าน 21 โปรไฟล์ และ rollDrops 7 ตาราง × 1 ล้านครั้งแบบกำหนด seed ก่อนบัฟ ตรวจเพดานอุปกรณ์รวมแหวนและสลับช่อง 64 กรณีในแบบจำลอง งบค่าสวมเทียบอุปกรณ์วงสองและ G7.196 ราคาขายคืนอุปกรณ์เป็นข้อเสนอ',
 'G6.80 → G9.110 [รอตรวจภาพสวมชายหญิง](../fit/README.md) G7.196 / G7.193 ต้องลงทะเบียนอุปกรณ์ สิทธิ์สายอาชีพ handsApart และสุ่มห้าเกรดสำหรับทั้งสองชุดโดยเฉพาะก่อนใช้จริง ตารางนี้ทดสอบโอกาสตกไอเทม ยังไม่ได้ทดสอบการสุ่มเกรดหรือสวมจริง G4.58 ทดสอบการต่อสู้และเศรษฐกิจเมื่อเชื่อมเกม ไม่มีการเปลี่ยนเซฟหรือเบต้า');
save('README.md',lines.join('\n\n'));
const html=fs.readFileSync(file('template.html'),'utf8');
const header=(title,sub)=>'<header><div><small>UPCLASS ONLINE　 /　 E-01　 ·　 ช่องผาพายุเหมันต์</small><h1>'+title+'</h1></div><span>'+sub+'</span></header>';
const art=(name,w,h,x,y,right,bottom)=>'<div class="art" style="aspect-ratio:'+(right-x)+'/'+(bottom-y)+';background-image:url('+name+'-v1.png);background-size:'+w/(right-x)*100+'% '+h/(bottom-y)*100+'%;background-position:'+x/(w-right+x)*100+'% '+y/(h-bottom+y)*100+'%"></div>';
const cards=sets.map((s,i)=>{
 const xs=i?[0,440,835,1164,1587,1983]:[0,428,840,1165,1631,1983];
 return '<div class="set"><h2>'+s.set+'　<em>'+s.branch+'　/　Lv.'+s.level+'</em></h2><div class="gear">'+gear.slice(i*5,i*5+5).map((g,j)=>
 '<article><figure>'+art('equipment',1983,793,xs[j],i?391:0,xs[j+1],i?793:391)+'</figure><h3>'+g.name+'</h3><p>'+fmt(g.stats).split(' · ').map(x=>'<span>'+x+'</span>').join(' ')+'</p><aside>'+mobs[g.source].name+' <b>'+rate(g)+'</b></aside></article>').join('')+'</div><div class="tiers">'+s.tiers.map(t=>'<div><b>'+t.count+' ชิ้น</b>　'+fmt(t.bonus)+'</div>').join('')+'</div></div>';
}).join('');
const ys=[0,268,513,771,1019,1268,1536];
const goods=common.map((group,i)=>'<div class="goods"><div class="src"><strong>'+mobs[i].name+'</strong><small>Lv.'+mobs[i].start+'–'+mobs[i].end+'</small>'+gear.filter(g=>g.source===i).map(g=>'<div>'+g.name+' '+rate(g)+'</div>').join('')+(i>1?'<div>แหวน '+(i===2?'Lv.60+ ':'')+'0.01%</div>':'')+'</div>'+group.map((g,j)=>'<article><figure>'+art('loot',1024,1536,256*j,ys[i],256*(j+1),ys[i+1])+'</figure><div><h3>'+g.name+'</h3><b>'+pct(profiles.find(p=>p.i===i).results[j].rate)+'</b> · '+g.price+' เหรียญ<aside>'+(g.use??'ขายร้าน')+'</aside></div></article>').join('')+'</div>').join('');
save('review.html',html.replace('@sets',header('พรานม่านหิมะ　/　เพลิงใต้ธาร','อุปกรณ์คลาส 2　 ·　 โบนัสสะสม แยกนับสองมือ')+cards+'<footer><img src="../../../art/final/accessories-v1/icons/acc-winter-vortex.png" alt="แหวน"><div><b>'+ringLine+'</b><br>'+ringStats+'</div></footer><center>เกรดหลังดรอป　 '+gradeLine+'　 /　 ออปชันสุ่ม 0 · 1 · 2 · 3 · 3</center>').replace('@loot',header('ของขายและวัตถุดิบคราฟต์','24 ชนิด　 ·　 รวม 38.70% ต่อการล่า 1 ตัว')+'<div class="legend"><span>แหล่งและอุปกรณ์</span><span>ของขาย 01</span><span>ของขาย 02</span><span>วัตถุดิบ 01</span><span>วัตถุดิบ 02</span></div>'+goods+'<center>ราคาขายคืนต่อชิ้น　 /　 ดรอปได้สูงสุดหนึ่งชิ้นต่อครั้งก่อนบัฟ　 /　 การใช้งานคราฟต์เป็นข้อเสนอ</center>'));

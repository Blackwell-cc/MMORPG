// Proposal only. Regenerate from the repo root with Node 24.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {dropOdds,rollDrops} from '../../../packages/shared/src/rules/combat.ts';
import {gearCapOf} from '../../../packages/shared/src/data/drop-rate.ts';
import {lootPrice} from '../../../packages/shared/src/data/shop.ts';
import {CAPS,MEADOW_GRADES} from '../../../packages/shared/src/data/meadow-quality.ts';
import {ACCESSORY_GRADES,accessoryOf} from '../../../packages/shared/src/data/accessories.ts';
const file=f=>new URL(f,import.meta.url), save=(f,s)=>fs.writeFileSync(file(f),s+'\n');
const {mobs,rows}=JSON.parse(fs.readFileSync(file('../balance.json')))
const pct=p=>+(p*100).toFixed(6)+'%', rates=[.30,.24,.26,.10]
const loot=[
 ['กลีบกระดิ่งอรุณ','เถาเกสรขด','มัดเกสรทอง','ลูกกระพรวนหนาม',[12,10,16,24],'ปักชายแขนเสื้อเวท','หล่อแกนกระดิ่งคทา'],
 ['กลีบจันทร์แหว่ง','ไอหมอกม่วง','คมเคียวม่วง','แก้วเนตรหมอก',[13,11,17,25],'เสริมกลีบไหล่เสื้อเวท','ฝังหัวเข็มขัดเวท'],
 ['เขี้ยวบัวบิ่น','ใบบัวหยก','น้ำค้างบัวลวง','มุกเขี้ยวบัว',[13,12,18,26],'ย้อมผ้าฮู้ดพราน','ขัดเลนส์อัญมณีหมวก'],
 ['สะเก็ดศิลาวน','รากไม้แตกแขนง','หนามศิลาชาด','แก่นรูนรัดราก',[14,12,18,27],'เสริมสนับเข่าพราน','สลักตราปกตำรา'],
 ['เกล็ดอำพัน','เปลือกแร่รอยทอง','ผลึกปลายหอก','พัดเกสรอำพัน',[15,13,19,29],'เจียรปลายคันธนู','ประกอบเกราะไหล่พราน'],
 ['กลีบแตรชาด','ระฆังทองร้าว','เขาแตรกลวง','กระดิ่งแฝดกลืนเสียง',[16,14,20,31],'ทำปากซองลูกศร','หล่อจี้กระดิ่งหมวกเวท']
]
const common=loot.map((row,i)=>rates.map((raw,j)=>{
 const id='draft-pb40-'+mobs[i].key+'-'+j,pool=j<2?'trade':'material';
 return {name:row[j],id,pool,raw,use:j>=2?row[j+3]:null,basePrice:row[4][j],price:lootPrice(id,pool,row[4][j])};
}));
const slots=['head','body','legs','right-hand','left-hand'];

const meta=[
 ['ผู้ขานระฆังหมอก','Mage',40,[{hp:20,mp:12},{break:120,mp:8},{damage:75,break:60}]],
 ['พรานหอกอำพัน','Archer',40,[{hp:26,mp:6},{crit:65,hp:6},{break:180,damage:45}]]
]
const items=[
 ['หมวกระฆังสนธยา',5,350,740,{int:4,dex:2,luk:2,def:7}],
 ['เสื้อคลุมเคียวหมอก',3,280,940,{int:3,vit:5,agi:2,def:13}],
 ['กางเกงม่านราตรี',3,360,780,{vit:3,agi:3,int:2,dex:2,def:7}],
 ['คทาจันทร์สั่นพ้อง',5,240,1140,{int:10,dex:3,vit:2,matk:46}],
 ['ตำราเสียงเร้น',4,320,940,{int:3,dex:3,vit:2,luk:1,mp:48,def:6,matk:11}],
 ['ฮู้ดหงอนอำพัน',4,350,740,{dex:4,agi:3,luk:1,def:7}],
 ['เสื้อเกราะพัดเกสร',4,280,940,{vit:5,agi:3,dex:2,def:13}],
 ['สนับขารากศิลา',3,360,780,{agi:4,vit:3,dex:3,def:7}],
 ['ธนูคมเกสร',4,240,1140,{dex:13,agi:7,vit:4,atk:33}],
 ['ซองศรแตรทอง',5,320,940,{hp:32,def:3}]
]
const gear=items.map(([name,source,ppm,price,stats],icon)=>{
 const j=Number(icon>=5),[set,branch,level]=meta[j],slot=slots[icon%5]
 const allow=j?(icon<8?['Archer','Drake Ranger','Nightstalker']:['Archer','Drake Ranger']):icon<3?['Mage','Frostfire Mage','Thunderstone Mage']:['Mage','Cleric','Frostfire Mage','Dawn Bishop','Apostate']
 return {name,source,ppm,price,stats,icon,slot,set,branch,level,allow,id:'draft-pb40-'+branch+'-'+level+'-'+slot,classTier:1,pool:'equipment',raw:ppm/500000}
})
const ring=accessoryOf('acc-pollen-bell')
assert(ring.mapId==='pollen-bells-01'&&ring.setId===null&&ring.level===40&&ring.orange.power.mp===12)
const acc={...ring,pool:'mapRare',raw:.0001,dropPpm:100}
const sets=meta.map(([set,branch,level,steps],i)=>{
 const pieces=gear.slice(i*5,i*5+5)
 assert.deepEqual(pieces.map(g=>g.slot),slots)
 const first=2
 const total={};
 steps.forEach(o=>Object.entries(o).forEach(([k,n])=>{total[k]=(total[k]??0)+n;assert(total[k]<=CAPS[k]);}));
 return {set,branch,level,handsApart:false,tiers:steps.map((bonus,j)=>({count:first+j,bonus})),total};
});
// Model proposed separate-slot counting without registering a family in the game.
for(const s of sets)for(let mask=0;mask<32;mask++){
 const chosen=gear.filter(g=>g.set===s.set && mask&(1<<(g.icon%5)));
 const mixed=[...chosen,...gear.filter(g=>g.set!==s.set&&!chosen.some(p=>p.slot===g.slot)),acc,acc];
 const count=new Set(mixed.filter(g=>g.set===s.set).map(g=>!s.handsApart&&g.slot.endsWith('-hand')?'hand':g.slot)).size;
 assert.equal(count,chosen.length-Number(!s.handsApart&&(mask&24)===24));
 assert.equal(s.tiers.filter(t=>count>=t.count).length,Math.max(0,count-(s.handsApart?2:1)));
}
const profiles=rows.map(row=>{
 const i=mobs.findIndex(m=>m.name===row.name),lv=row.level;
 const items=[...common[i],...gear.filter(g=>g.source===i&&lv>=g.level),...(lv>=acc.level?[acc]:[])];
 assert.equal(items.some(g=>g.classTier),lv>=40)
 assert.equal(items.includes(acc),lv>=40)
 assert(items.filter(g=>g.classTier).length<=4)
 const table=items.map(g=>({itemTypeId:g.id,pool:g.pool,chance:g.raw,min:1,max:1,selection:'exclusive'}));
 const odds=dropOdds(table,lv),results=items.map(g=>({id:g.id,rate:odds.get(g.id)}));
 assert.equal(odds.size,items.length);
 assert.ok(table.reduce((a,t)=>a+t.chance,0)<=1);
 for(const [j,g] of items.entries()){
  assert(!g.level||lv>=g.level);
  const target=j<4?[129000,103200,111800,43000][j]:g.ppm??g.dropPpm;
  assert(Math.abs(results[j].rate*1e6-target)<1e-6,g.name+' '+results[j].rate);
 }
 const rare=results.slice(4).reduce((a,t)=>a+t.rate,0);
 assert(rare<=gearCapOf(lv));
 return {i,monster:row.name,level:lv,table,results,rare,empty:1-.387-rare,commonCoins:+common[i].reduce((a,g)=>a+g.price*odds.get(g.id),0).toFixed(4)};
});
assert.equal(profiles.length,15);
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
assert(gear.every(g=>g.ppm>acc.dropPpm))
assert.equal(new Set(gear.map(g=>g.id)).size,10)
assert.deepEqual(grades.map(g=>g.options),[0,1,2,3,3])
save('plan.json',JSON.stringify({status:'proposal',units:'probabilities 0..1, combat percentages bp',common,gear,sets,acc,grades,profiles,tests},null,2));
console.log(profiles.map(p=>[p.level,pct(p.rare),p.commonCoins]),tests.length);

const fmt=o=>Object.entries(o).map(([k,n])=>{
 const label={damage:'ดาเมจ',crit:'โอกาสคริติคอล',break:'ลดเกจโล่',guard:'ลดดาเมจรับ'}[k];
 return label?label+' +'+n/100+'%':k.toUpperCase()+' +'+n;
}).join(' · ');

const source=(i,lv=0)=>mobs[i].name+' Lv.'+levels(i,lv)
function levels(i,lv=0){
 const min=Math.max(mobs[i].min,lv), max=mobs[i].max
 assert(min<=max)
 return min+(min===max?'':'–'+max)
}
const rate=g=>pct(g.ppm/1e6)
const ringLine='สร้อยเกสรระฆัง Lv.40 · ทุกอาชีพ · 0.01% จากมอน Lv.40 ขึ้นไปใน W-05 · ไม่นับเป็นชิ้นเซ็ต'
const ringStats=fmt({...Object.fromEntries(Object.entries(acc.stats).filter(([,n])=>n)),...acc.bonus})+' · ตำนานเพิ่ม MP อีก 12'
const gradeLine=grades.map(g=>g.name+' '+g.weight+'%').join(' · ')
const intro='G6.168 · รับภาพมอน ค่าสู้และพาสซีฟแล้ว เสนอของดรอปให้ตรวจ เรทสุทธิก่อนบัฟต่อมอนหนึ่งตัว สูงสุดหนึ่งชิ้นต่อครั้ง ของเดิมและเกมจริงยังไม่เปลี่ยน'
const general='แต่ละตัวมีของขาย 2 ชนิดกับวัตถุดิบ 2 ชนิด รวม 38.70% ต่อครั้ง ราคาขายคืนเป็นเหรียญต่อชิ้น งานคราฟต์เป็นแนวทาง ยังไม่เปิดสูตร';
const lines=['# ทุ่งกระดิ่งเกสร W-05 · ของดรอป Lv.35–44',intro,'[ภาพอุปกรณ์พร้อมค่า](gear-review.png) · [ภาพของทั่วไป](materials.png) · [เปิดหน้ารีวิวในเครื่อง](review.html) · [ข้อมูลและผลทดสอบ](plan.json) · [มอนและพาสซีฟที่ผ่านแล้ว](../balance.md)','![ชุดทั้งสอง](sets.png)'];
for(const s of sets){
 lines.push('## '+s.set+' Lv.'+s.level+' · '+s.branch,
 '| ชิ้น | สเตตัสพื้นฐาน | แหล่ง | โอกาสต่อครั้ง | ขายคืน |\n|---|---|---|---:|---:|\n'+gear.filter(g=>g.set===s.set).map(g=>'| '+[g.name,fmt(g.stats),source(g.source,g.level),rate(g),g.price].join(' | ')+' |').join('\n'),
 s.tiers.map(t=>'- '+t.count+(s.handsApart?' ชิ้น ':' หมวด ')+fmt(t.bonus)).join('\n')+'\n- รวมเมื่อครบชุด '+fmt(s.total));
}
lines.push('โบนัสสะสมของแต่ละชุดแยกกัน นับ 4 หมวด คือ หัว เสื้อ ขา และอาวุธ สวมมือใดมือหนึ่งก็ได้หมวดอาวุธ ใส่ครบทั้งคู่ได้ค่าสเตตัสทั้งสองชิ้น ไม่มีการนับหมวดซ้ำ',
 'เสื้อผ้าแยกสาย Mage กับ Archer รวมสายต่อยอด คทาและตำราใช้ร่วมกับ Cleric และสายต่อยอดที่ใช้อาวุธชนิดเดิม ธนูและซองลูกศรใช้กับ Archer และ Drake Ranger ตาม [G7.196](../../class2-weapons/equip-rules.md)',
 ringLine+'\n\n'+ringStats+' ใช้รหัส acc-pollen-bell เดิม เปลี่ยนแหล่งเฉพาะเมื่อเปิดแผนใหม่ ต้องสุ่มสร้อยครั้งเดียวผ่านทางประดับ G7.193',
 '### เกรดหลังดรอปอุปกรณ์หรือสร้อย',gradeLine+' ได้ออปชันสุ่ม 0 / 1 / 2 / 3 / 3 ตามลำดับ ไม่ซ้ำชนิดในชิ้นเดียว ค่าด้านบนเป็นฐาน เป้าหมายเรทอาวุธหลักตำนาน 0.00048% และสร้อยตำนาน 0.0002% ต่อการล่าตัวที่ดรอปได้',
 '## ของขายและวัตถุดิบ',general,'ภาพเรียงคอลัมน์ตามมอน 01–06 สองแถวบนเป็นของขาย สองแถวล่างเป็นวัตถุดิบ\n\n![ของขายและวัตถุดิบ](loot.png)',
 '| แหล่ง | ประเภท | ชื่อ | ขายคืน | เรท | ใช้งาน |\n|---|---|---|---:|---:|---|\n'+common.flatMap((group,i)=>group.map((g,j)=>'| '+[source(i),j<2?'ของขาย':'คราฟต์',g.name,g.price,pct(profiles.find(p=>p.i===i).results[j].rate),g.use??'ขายร้าน'].join(' | ')+' |')).join('\n'),
 '### อัตรารวมต่อหนึ่งตัว',
 '| มอน | Lv. | ของทั่วไป | อุปกรณ์รวมสร้อย | ไม่ดรอป | มูลค่าเฉลี่ยของทั่วไปต่อการล่า |\n|---|---:|---:|---:|---:|---:|\n'+profiles.map(p=>'| '+[p.monster,p.level,'38.70%',pct(p.rare),pct(p.empty),p.commonCoins.toFixed(2)].join(' | ')+' |').join('\n'),
 '### การตรวจและงานต่อ',
 'ตรวจด้วย Node 24 จากรากโครงการ รัน node coord/pollen-bells-44/drops/plan.mjs ใช้ dropOdds และ rollDrops กับตารางเสนอ 15 โปรไฟล์ 7 ตารางไม่ซ้ำ ตารางละล้านครั้ง และตรวจแบบจำลองนับหมวดโบนัส 64 กรณี รวมสร้อยในตารางทดลองเพื่อคิดเรทสุทธิ ยังต้องทดสอบทางดรอปจริงหลังเชื่อมเกม',
 'G6.168 หลังรับภาพให้ตรวจสวมแยกชิ้นและสลับชุดทั้งชายหญิง G7.15/G7.86 เก็บไอเทมเดิม Lv.10 และเซฟ G10.78 ตรวจของเควส G9.113 ตรวจป้ายและ G17.3 ทดสอบการล่าก่อนเปิดจริง')
save('README.md',lines.join('\n\n'))
const html=fs.readFileSync(file('template.html'),'utf8');
const header=(title,sub)=>'<header><div><small>UPCLASS ONLINE　 /　 W-05　 ·　 ทุ่งกระดิ่งเกสร</small><h1>'+title+'</h1></div><span>'+sub+'</span></header>';
const art=(name,w,h,x,y,right,bottom)=>'<div class="art" style="aspect-ratio:'+(right-x)+'/'+(bottom-y)+';background-image:url('+name+'.png);background-size:'+w/(right-x)*100+'% '+h/(bottom-y)*100+'%;background-position:'+x/(w-right+x)*100+'% '+y/(h-bottom+y)*100+'%"></div>';
const cards=sets.map((s,i)=>{
 const xs=i?[0,404,824,1140,1610,1959]:[0,420,844,1160,1585,1959];
 return '<div class="set"><h2>'+s.set+'　<em>'+s.branch+'　/　Lv.'+s.level+'</em></h2><div class="gear">'+gear.slice(i*5,i*5+5).map((g,j)=>
 '<article><figure>'+art('sets',1959,803,xs[j],i?400:0,xs[j+1],i?803:400)+'</figure><h3>'+g.name+'</h3><p>'+fmt(g.stats).split(' · ').map(x=>'<span>'+x+'</span>').join(' ')+'</p><aside>'+mobs[g.source].name+' '+levels(g.source,g.level)+' <b>'+rate(g)+'</b></aside></article>').join('')+'</div><div class="tiers">'+s.tiers.map(t=>'<div><b>'+t.count+' หมวด'+'</b>　'+fmt(t.bonus)+'</div>').join('')+'</div></div>';
}).join('');
const ys=[0,257,518,750,1024],bounds=[[0,265,525,761,1026,1260,1536],[0,267,499,760,1026,1260,1536],[0,254,493,765,1010,1258,1536],[0,250,489,741,1000,1263,1536]];
const goods=common.map((group,i)=>'<div class="goods"><div class="src"><strong>'+mobs[i].name+'</strong><small>Lv.'+levels(i)+'</small>'+gear.filter(g=>g.source===i).map(g=>'<div>'+g.name+' '+(g.level>mobs[i].min?'Lv.'+g.level+' ':'')+rate(g)+'</div>').join('')+(i>=3?'<div>สร้อย '+(i===3?'Lv.40+ ':'')+'0.01%</div>':'')+'</div>'+group.map((g,j)=>'<article><figure>'+art('loot',1536,1024,bounds[j][i],ys[j],bounds[j][i+1],ys[j+1])+'</figure><div><h3>'+g.name+'</h3><b>'+pct(profiles.find(p=>p.i===i).results[j].rate)+'</b> · '+g.price+' เหรียญ<aside>'+(g.use??'ขายร้าน')+'</aside></div></article>').join('')+'</div>').join('');
save('review.html',html.replace('@sets',header('เสียงระฆังกลางทุ่ง','ข้อเสนอ Lv.40　 ·　 โบนัสสะสม 2 / 3 / 4 หมวด')+cards+'<center>คทาและตำราใช้ร่วมกับ Cleric ได้　 ·　 นับหัว เสื้อ ขา และอาวุธ สองมือรวมหนึ่งหมวดต่อชุด</center><footer><img src="../../../art/final/accessories-v1/icons/acc-pollen-bell.png" alt="สร้อย"><div><b>'+ringLine+'</b><br>'+ringStats+'</div></footer><center>เกรดหลังดรอป　 '+gradeLine+'　 /　 ออปชันสุ่ม 0 · 1 · 2 · 3 · 3</center>').replace('@loot',header('ของขายและวัตถุดิบคราฟต์','24 ชนิด　 ·　 รวม 38.70% ต่อการล่า 1 ตัว')+'<div class="legend"><span>แหล่งและอุปกรณ์</span><span>ของขาย 01</span><span>ของขาย 02</span><span>วัตถุดิบ 01</span><span>วัตถุดิบ 02</span></div>'+goods+'<center>ราคาขายคืนต่อชิ้น　 /　 ดรอปได้สูงสุดหนึ่งชิ้นต่อครั้งก่อนบัฟ　 /　 การใช้งานคราฟต์เป็นข้อเสนอ</center>'));

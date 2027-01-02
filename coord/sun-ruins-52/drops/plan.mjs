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
 ['เศษผนึกอัคนี','เถ้าถ่านแดง','แร่เพลิงร้าว','แก่นไฟผนึก',[16,13,18,29],'หลอมขอบเกราะ','ตีร่องไฟบนดาบ'],
 ['เศษเสาหิน','รากมอสเก่า','หินสายแร่คราม','ตรารากศิลา',[17,14,19,30],'เสริมสนับขา','เสริมแกนโล่'],
 ['หน้าคัมภีร์ขาด','กลีบแดงแต้มทอง','เถาหนามพันเกลียว','เมล็ดทับทิม',[18,15,20,31],'ถักสายรัดหมวก','ย้อมพู่เวท'],
 ['เขี้ยวเปื้อนหมึก','มุมปกชำรุด','หมึกเงามีมิค','ตาเล่มต้องห้าม',[18,15,21,32],'จารอักขระ','ทำตัวล็อกตำรา'],
 ['เศษโมเสกบัว','ครีบธารา','น้ำค้างบัวแก้ว','ไข่มุกเกลียวคลื่น',[19,16,22,33],'ชุบด้ายเสื้อคลุม','เจียรเลนส์คทา'],
 ['คมจักรบิ่น','นาฬิกาแดดเก่า','ทองแท่งสุริยะ','หัวใจจักรสุริยะ',[20,17,23,35],'หล่อแผงคอเกราะ','ฝังตราราชสีห์']
]
const common=loot.map((row,i)=>rates.map((raw,j)=>{
 const id='draft-sr-'+mobs[i].key+'-'+j,pool=j<2?'trade':'material';
 return {name:row[j],id,pool,raw,use:j>=2?row[j+3]:null,basePrice:row[4][j],price:lootPrice(id,pool,row[4][j])};
}));
const slots=['head','body','legs','right-hand','left-hand'];

const meta=[
 ['ผู้จารึกเนตรสุริย์','Mage',45,[{hp:30,mp:22},{crit:75,break:175},{damage:85,mp:12}]],
 ['ราชสีห์จักรตะวัน','Lion Knight',50,[{hp:55,mp:10},{guard:110,break:160},{damage:90,guard:35}]]
]
const items=[
 ['หมวกเนตรผู้จารึก',2,300,850,{int:5,dex:3,luk:1,def:8}],
 ['เสื้อคลุมม้วนสุริย์',1,240,1070,{int:4,vit:5,agi:2,def:15}],
 ['กางเกงผนึกชาด',2,300,890,{agi:3,vit:3,int:3,dex:2,def:8}],
 ['คทาวงโคจร',4,240,1300,{int:10,dex:4,vit:2,matk:51}],
 ['ตำราเนตรสุริย์',3,360,1070,{int:4,vit:2,dex:3,luk:1,mp:50,def:7,matk:13}],
 ['หมวกแผงคอตะวัน',4,400,935,{str:4,vit:4,dex:2,def:9}],
 ['เกราะราชสีห์ทอแสง',5,300,1177,{str:4,vit:6,agi:2,def:17}],
 ['สนับเขี้ยวทวิ',5,400,979,{agi:3,vit:5,dex:2,str:2,def:9}],
 ['ดาบใหญ่คมอรุณ',5,250,1430,{str:12,vit:3,dex:4,atk:46}],
 ['โล่สุริยราช',4,300,1177,{str:3,vit:8,dex:1,def:30}]
]
const gear=items.map(([name,source,ppm,price,stats],icon)=>{
 const j=Number(icon>=5),[set,branch,level]=meta[j],slot=slots[icon%5]
 const allow=j?['Lion Knight']:icon<3?['Mage','Frostfire Mage','Thunderstone Mage']:['Mage','Cleric','Frostfire Mage','Dawn Bishop','Apostate']
 return {name,source,ppm,price,stats,icon,slot,set,branch,level,allow,id:'draft-sr-'+level+'-'+slot,classTier:1+j,pool:'equipment',raw:ppm/500000}
})
const ring=accessoryOf('acc-sun-stone')
assert(ring.mapId==='sun-ruins-01'&&ring.setId===null&&ring.level===45&&ring.orange.power.damage===75)
const acc={...ring,pool:'mapRare',raw:.0001,dropPpm:100}
const sets=meta.map(([set,branch,level,steps],i)=>{
 const pieces=gear.slice(i*5,i*5+5)
 assert.deepEqual(pieces.map(g=>g.slot),slots)
 const first=i?3:2
 const total={};
 steps.forEach(o=>Object.entries(o).forEach(([k,n])=>{total[k]=(total[k]??0)+n;assert(total[k]<=CAPS[k]);}));
 return {set,branch,level,handsApart:!!i,tiers:steps.map((bonus,j)=>({count:first+j,bonus})),total};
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
 assert.equal(items.some(g=>g.classTier===2),lv>=50)
 assert(items.filter(g=>g.classTier).length<=3)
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
assert.equal(profiles.length,18);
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
assert.equal(tests.length,8);
const grades=ACCESSORY_GRADES.map(g=>({...g,name:MEADOW_GRADES[g.id].name}));
assert.deepEqual(grades.map(g=>g.weight),[59,25,11,3,2]);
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
const ringLine='แหวนสุริยศิลา Lv.45 · ทุกอาชีพ · 0.01% จากมอน Lv.45 ขึ้นไปใน W-02 · ไม่นับเป็นชิ้นเซ็ต'
const ringStats=fmt({...Object.fromEntries(Object.entries(acc.stats).filter(([,n])=>n)),...acc.bonus})+' · สีส้มเพิ่มดาเมจ 0.75%'
const gradeLine=grades.map(g=>g.name+' '+g.weight+'%').join(' · ')
const intro='G6.104 · ภาพมอน ค่าสู้และพาสซีฟผ่านแล้ว เจ้าของรับไอเทมแล้ว [ภาพสวมรอตรวจ](../fit/README.md) ยังไม่เปิดจริง คิดเรทสุทธิก่อนบัฟ ต่อมอนหนึ่งตัวได้ไม่เกินหนึ่งชิ้น'
const general='แต่ละตัวมีของขาย 2 ชนิดกับวัตถุดิบ 2 ชนิด รวม 38.70% ต่อครั้ง ราคาขายคืนเป็นเหรียญต่อชิ้น งานคราฟต์เป็นแนวทาง ยังไม่เปิดสูตร';
const lines=['# ซากนครสุริยศิลา W-02 · ของดรอป Lv.42–52',intro,'[ภาพอุปกรณ์พร้อมค่า](gear-review.png) · [ภาพของทั่วไป](materials.png) · [เปิดหน้ารีวิวในเครื่อง](review.html) · [ข้อมูลและผลทดสอบ](plan.json) · [มอนและพาสซีฟที่ผ่านแล้ว](../balance.md)','![ชุดทั้งสอง](sets.png)'];
for(const s of sets){
 lines.push('## '+s.set+' Lv.'+s.level+' · '+s.branch,
 '| ชิ้น | สเตตัสพื้นฐาน | แหล่ง | โอกาสต่อครั้ง | ขายคืน |\n|---|---|---|---:|---:|\n'+gear.filter(g=>g.set===s.set).map(g=>'| '+[g.name,fmt(g.stats),source(g.source,g.level),rate(g),g.price].join(' | ')+' |').join('\n'),
 s.tiers.map(t=>'- '+t.count+(s.handsApart?' ชิ้น ':' หมวด ')+fmt(t.bonus)).join('\n')+'\n- รวมเมื่อครบชุด '+fmt(s.total));
}
lines.push('Mage นับ 4 หมวด หัว เสื้อ ขา และอาวุธ คทากับตำราใส่แยกกันแต่รวมหนึ่งหมวดตามของแมพสุสานเรือวิญญาณ ชุดสวมจำกัดสาย Mage รวมสายต่อยอด คทาและตำราใช้ร่วม Mage กับ Cleric รวมสายต่อยอดที่ใช้อาวุธชนิดเดิมตาม [G7.196](../../class2-weapons/equip-rules.md) จึงไม่รวม Thunderstone',
 'Lion Knight นับครบ 5 ช่อง ดาบใหญ่ใช้คู่โล่ได้ เก็บของล่วงหน้าได้ แต่สวมทั้งห้าชิ้นได้เฉพาะผู้เปลี่ยนสาย Lion Knight แล้วเท่านั้น โบนัสสะสมแยกแต่ละชุด ไม่มีการนับของข้ามเซ็ต',
 ringLine+'\n\n'+ringStats+' ใช้รหัสเดิม acc-sun-stone จาก [ทะเบียนเดิม](../../../data/Item/accessories-v1/README.md) ยังต้องเชื่อมแหล่งดรอป',
 '### เกรดเมื่อสุ่มได้อุปกรณ์หรือแหวน',gradeLine+' ตามลำดับมี 0 / 1 / 2 / 3 / 3 ออปชัน สุ่มโดยไม่ซ้ำชนิดตามช่องและเพดานกลาง ค่าสเตตัสด้านบนยังไม่รวมออปชัน ตัวอย่างดาบใหญ่ตำนาน 0.025% × 2% = 0.0005% ต่อครั้ง แหวนตำนาน 0.0002%',
 '## ของขายและวัตถุดิบ',general,'ภาพเรียงคอลัมน์ตามมอน 01–06 สองแถวบนเป็นของขาย สองแถวล่างเป็นวัตถุดิบ\n\n![ของขายและวัตถุดิบ](loot.png)',
 '| แหล่ง | ประเภท | ชื่อ | ขายคืน | เรท | ใช้งาน |\n|---|---|---|---:|---:|---|\n'+common.flatMap((group,i)=>group.map((g,j)=>'| '+[source(i),j<2?'ของขาย':'คราฟต์',g.name,g.price,pct(profiles.find(p=>p.i===i).results[j].rate),g.use??'ขายร้าน'].join(' | ')+' |')).join('\n'),
 '### อัตรารวมต่อหนึ่งตัว',
 '| มอน | Lv. | ของทั่วไป | อุปกรณ์รวมแหวน | ไม่ดรอป | มูลค่าเฉลี่ยของทั่วไปต่อการล่า |\n|---|---:|---:|---:|---:|---:|\n'+profiles.map(p=>'| '+[p.monster,p.level,'38.70%',pct(p.rare),pct(p.empty),p.commonCoins.toFixed(2)].join(' | ')+' |').join('\n'),
 '### การตรวจและงานต่อ',
 'ตรวจด้วย Node 24 จากรากโครงการ รัน node coord/sun-ruins-52/drops/plan.mjs ใช้ dropOdds และ rollDrops กับข้อมูลเสนอ 18 โปรไฟล์ 8 ตารางเฉพาะ ตารางละล้านครั้ง รวมถึงแบบจำลองสลับชิ้น 64 กรณี ค่าทั้งหมดก่อนบัฟ แหวนใช้เรททะเบียน ในเกมจริงต่อผ่านส่วนว่าง G7.193 เพียงครั้งเดียว',
 'G7.198 ส่งภาพสวมชายหญิงแล้ว งานต่อหลังรับภาพ G7.196 ตรวจชนิดอาวุธและสิทธิ์ G7.193 ผูกแหวน G7.199 เพิ่มการสุ่มห้าเกรดทั้งสองชุดและแยกนับมือเฉพาะ Lion Knight ก่อนเข้าเกม G4.58 ตรวจการล่าจริงและเศรษฐกิจ ยังไม่จองรหัสหรือเปลี่ยนเซฟ')
save('README.md',lines.join('\n\n'))
const html=fs.readFileSync(file('template.html'),'utf8');
const header=(title,sub)=>'<header><div><small>UPCLASS ONLINE　 /　 W-02　 ·　 ซากนครสุริยศิลา</small><h1>'+title+'</h1></div><span>'+sub+'</span></header>';
const art=(name,w,h,x,y,right,bottom)=>'<div class="art" style="aspect-ratio:'+(right-x)+'/'+(bottom-y)+';background-image:url('+name+'.png);background-size:'+w/(right-x)*100+'% '+h/(bottom-y)*100+'%;background-position:'+x/(w-right+x)*100+'% '+y/(h-bottom+y)*100+'%"></div>';
const cards=sets.map((s,i)=>{
 const xs=i?[0,393,843,1177,1612,1983]:[0,429,813,1185,1611,1983];
 return '<div class="set"><h2>'+s.set+'　<em>'+s.branch+'　/　Lv.'+s.level+'</em></h2><div class="gear">'+gear.slice(i*5,i*5+5).map((g,j)=>
 '<article><figure>'+art('sets',1983,793,xs[j],i?391:0,xs[j+1],i?793:391)+'</figure><h3>'+g.name+'</h3><p>'+fmt(g.stats).split(' · ').map(x=>'<span>'+x+'</span>').join(' ')+'</p><aside>'+mobs[g.source].name+' '+levels(g.source,g.level)+' <b>'+rate(g)+'</b></aside></article>').join('')+'</div><div class="tiers">'+s.tiers.map(t=>'<div><b>'+t.count+(i?' ชิ้น':' หมวด')+'</b>　'+fmt(t.bonus)+'</div>').join('')+'</div></div>';
}).join('');
const ys=[0,261,515,763,1024];
const goods=common.map((group,i)=>'<div class="goods"><div class="src"><strong>'+mobs[i].name+'</strong><small>Lv.'+levels(i)+'</small>'+gear.filter(g=>g.source===i).map(g=>'<div>'+g.name+' '+(g.level>mobs[i].min?'Lv.'+g.level+' ':'')+rate(g)+'</div>').join('')+(i>0?'<div>แหวน '+(i===1?'Lv.45+ ':'')+'0.01%</div>':'')+'</div>'+group.map((g,j)=>'<article><figure>'+art('loot',1536,1024,256*i,ys[j],256*(i+1),ys[j+1])+'</figure><div><h3>'+g.name+'</h3><b>'+pct(profiles.find(p=>p.i===i).results[j].rate)+'</b> · '+g.price+' เหรียญ<aside>'+(g.use??'ขายร้าน')+'</aside></div></article>').join('')+'</div>').join('');
save('review.html',html.replace('@sets',header('สมบัติแห่งซากนคร','แบบที่รับ　 ·　 Mage นับสองมือรวมหนึ่งหมวด　 /　 Lion Knight แยกมือ')+cards+'<center>คทาและตำราใช้ร่วมกับ Cleric ได้　 ·　 ชุดราชสีห์จักรตะวันสงวนให้ Lion Knight เท่านั้น</center><footer><img src="../../../art/final/accessories-v1/icons/acc-sun-stone.png" alt="แหวน"><div><b>'+ringLine+'</b><br>'+ringStats+'</div></footer><center>เกรดหลังดรอป　 '+gradeLine+'　 /　 ออปชันสุ่ม 0 · 1 · 2 · 3 · 3</center>').replace('@loot',header('ของขายและวัตถุดิบคราฟต์','24 ชนิด　 ·　 รวม 38.70% ต่อการล่า 1 ตัว')+'<div class="legend"><span>แหล่งและอุปกรณ์</span><span>ของขาย 01</span><span>ของขาย 02</span><span>วัตถุดิบ 01</span><span>วัตถุดิบ 02</span></div>'+goods+'<center>ราคาขายคืนต่อชิ้น　 /　 ดรอปได้สูงสุดหนึ่งชิ้นต่อครั้งก่อนบัฟ　 /　 การใช้งานคราฟต์เป็นข้อเสนอ</center>'));

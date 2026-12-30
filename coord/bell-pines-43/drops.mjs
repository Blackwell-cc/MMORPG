// Proposal only. No registration in game inventory or maps.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {WIND_SPECIES} from '../../packages/shared/src/data/windward-monsters.ts';
import {FIELD_GEAR} from '../../packages/shared/src/data/field-catalog.ts';
import {dropOdds} from '../../packages/shared/src/rules/combat.ts';
import {lootPrice,sellPriceOf} from '../../packages/shared/src/data/shop.ts';
import {gearCapOf} from '../../packages/shared/src/data/drop-rate.ts';
const file=x=>new URL(x,import.meta.url);
const mobs=JSON.parse(readFileSync(file('profiles.json'),'utf8'));
const classes=['Warrior','Mage','Archer','Assassin','Cleric'];
const labels=['ศีรษะ','เสื้อ','กางเกง','มือหลัก','มือรอง'];
const names=[
 ['เกล็ดสนเคลือบยาง','เข็มสนแห้ง','เปลือกก้นหอยมอส','ไข่มุกเกลียวสน'],
 ['ขนหงอนชาด','เศษไม้สน','ขนปีกลายคู่','นกหวีดไม้ก้องไพร'],
 ['ครีบเข็มฟ้า','เกล็ดเงิน','น้ำบ่อสนเอน','มุกธารแก้ว'],
 ['ด้ายใยอำพัน','เขี้ยวแมงมุม','หยดยางสน','อำพันกักกิ่งสน'],
 ['แผ่นสำริดเก่า','มอสหิน','ลูกตุ้มระฆัง','ระฆังสนโบราณ'],
 ['กรงเล็บรากสน','ขนลายเพลิง','เขี้ยวคมงา','เขี้ยวราชันลายชาด']
];
const pools=['material','trade','collectible','treasure'];
const artifacts=[
 ['หมวกเกราะหูพยัคฆ์','เกราะเขี้ยวผู้พิทักษ์','กางเกงเกราะสนสำริด','ดาบยาวสันอำพัน','โล่ระฆังไพร'],
 ['หมวกเวทลูกสน','เสื้อคลุมกิ่งอำพัน','กางเกงชายปักสน','คทารากอำพัน','ตำราเรซินโบราณ'],
 ['ฮู้ดเข็มสน','เสื้อพรานคอขน','กางเกงพรานไพร','ธนูรากสนโค้ง','ซองลูกธนูหงอนชาด'],
 ['หน้ากากผ้าเงาชาด','เสื้อกรงเล็บเงา','กางเกงเงาสน','มีดเขี้ยวสน','มีดเขี้ยวสน (รอง)'],
 ['หมวกพิธีรวงสน','เสื้อคลุมพิธีระฆัง','กางเกงชายผ้าพิธี','คทาระฆังสำริด','ตำราเสียงกังวาน']
];
const bases=[
 ['wr-ram-helm','wr-needle-sword','wr-compass-shield'],
 ['wr-oat-hat','wr-fin-staff','wr-atlas'],
 ['wr-kite-hood','wr-horn-bow','wr-oat-quiver'],
 ['wr-wind-mask','wind-compass-dagger','wind-compass-dagger-off'],
 ['wr-choral-cap','wr-bell-scepter','wr-hymnal']
];
// 0 snail, 1 woodpecker, 2 fish, 3 spider, 4 tortoise, 5 lynx.
const sources=[[4,4,4],[0,3,3],[1,1,1],[3,2,2],[0,0,4]];
const gear=[],id=(r,c)=>'bp-'+classes[r].toLowerCase()+'-'+c;
const rare={id:'bp-heart',name:'หัวใจระฆังสน',pool:'mapRare',sell:2700};
const goods=[rare];
const recipes=mobs.map((m,i)=>{
 const rows=[];
 const add=(item,chance)=>rows.push({itemTypeId:item.id,chance,pool:item.pool,selection:'exclusive',min:1,max:1});
 add(rare,.0001);
 for(const [j,pool] of pools.entries()){
  const ref=WIND_SPECIES[i].drops.find(d=>d.pool===pool);
  const item={id:'bp-'+m.key+'-'+pool,name:names[i][j],pool,sell:sellPriceOf(ref.itemTypeId)};
  // Recover a valid base price, then use the same shop rule as the existing zone.
  item.basePrice=Array.from({length:item.sell+1},(_,p)=>p).find(p=>lootPrice(item.id,pool,p)===item.sell);
  assert.ok(item.basePrice);goods.push(item);add(item,ref.chance);
 }
 const herb=WIND_SPECIES[i].drops.find(d=>d.pool==='herb');
 add({id:herb.itemTypeId,pool:'herb'},herb.chance);
 return {name:m.name,levels:m.profiles.map(p=>p.level),rows};
});
const herbs=['hw-starbloom','hw-falls-orchid'].map((id,i)=>({id,name:['ดอกดาวชาด','กล้วยไม้ม่านธาร'][i],sell:sellPriceOf(id),pool:'herb'}));
for(const [r,role] of classes.entries()){
 const [hat,main,off]=bases[r],job=role.toLowerCase();
 [hat,'wr-jacket-'+job,'wr-trousers-'+job,main,off].forEach((ref,c)=>{
  const b=FIELD_GEAR.find(g=>g.id===ref);assert.equal(b.level,40);
  const stats={...b.stats};
  // Build around the existing level 40 stat budget. Exchange one point for survivability.
  const swap=(a,b)=>{assert.ok(stats[a]>0);stats[a]--;stats[b]++};
  if(c===1)swap('agi','vit');
  if(c===2)swap('agi','dex');
  if(c===3&&r!==3)swap(['dex','int','agi','','int'][r],'vit');
  assert.equal(Object.values(stats).reduce((a,b)=>a+b),Object.values(b.stats).reduce((a,b)=>a+b));
  const roles=c>=3&&[1,4].includes(r)?['Mage','Cleric']:[role];
  const g={id:id(r,c),name:artifacts[r][c],roles,slot:b.slot,kind:b.kind,level:40,pool:'equipment',stats,bonus:b.bonus,sell:sellPriceOf(ref)};
  assert.ok(g.sell);gear.push(g);
  const src=c===1?5:c===2?3:sources[r][c===0?0:c-2];
  recipes[src].rows.push({itemTypeId:g.id,pool:g.pool,selection:'exclusive',min:1,max:1,chance:c===3?.0012:c===1||c===2?.00056:.0016});
  if(c===3)recipes[5].rows.push({itemTypeId:g.id,pool:g.pool,selection:'exclusive',min:1,max:1,chance:.0004});
 });
}
const itemById=new Map([...gear,...goods,...herbs].map(r=>[r.id,r]));
assert.equal(itemById.size,52);
const pct=x=>Number((x*100).toFixed(5))+'%';
const total=a=>a.reduce((s,p)=>s+p,0);
for(const [i,r] of recipes.entries()){
 const m=WIND_SPECIES[i];
 const odds=dropOdds(r.rows,r.levels[0]);
 const old=dropOdds(m.drops.map(d=>({...d,selection:'exclusive'})),m.profiles[0].level);
 assert.equal(odds.size,r.rows.length);
 assert.ok(total(r.rows.map(d=>d.chance))<=1);
 const rates=[],prices=[];
 for(const d of r.rows){
  d.net=odds.get(d.itemTypeId);
  const item=itemById.get(d.itemTypeId);
  assert.ok(item.sell&&d.net>0);
  rates.push(d.net);prices.push(item.sell*d.net);
  if(item.pool==='equipment')(item.from??=[]).push([r.name,pct(d.net)]);
 }
 r.gear=total(r.rows.filter(d=>d.pool==='equipment').map(d=>d.net));
 assert.ok(r.gear<=gearCapOf(r.levels[0]));
 r.chance=total(rates);r.gold=total(prices);
 r.windGold=total([...old].map(([key,p])=>p*sellPriceOf(key)));
 assert.ok(Math.abs(r.gold/r.windGold-1)<.15);
 console.log(r.name,pct(r.chance),pct(r.gear),r.gold.toFixed(2),r.windGold.toFixed(2));
}
assert.ok(gear.every(g=>g.from?.length));
for(const job of classes)assert.equal(new Set(gear.filter(g=>g.roles.includes(job)).map(g=>g.slot)).size,5);
const tiers=[{count:2,bonus:{hp:32,mp:10}},{count:3,bonus:{break:200,guard:100}}];
const report={status:'proposed',name:'ผู้เฝ้าระฆังสน',tiers,gear,goods,herbs,recipes};
writeFileSync(file('drops.json'),JSON.stringify(report,null,2)+'\n');
const table=(heads,body)=>[heads,heads.map(()=>'---'),...body].map(r=>'| '+r.join(' | ')+' |').join('\n');
const stats=g=>Object.entries({...g.stats,...g.bonus}).filter(([,v])=>v).map(([k,v])=>k.toUpperCase()+' +'+v).join(' · ');
const rows=gear.map((g,i)=>[g.roles.join(' / '),labels[i%5],g.name,stats(g),g.from.map(r=>r.join(' ')).join(' / '),g.sell]);
const headings=['อาชีพ','ช่อง','อุปกรณ์','สเตตัส','แหล่งและเรทสุทธิ','ขาย'];
const sum=f=>total(recipes.map(r=>r[f]))/6;
const md=[
 '# ผู้เฝ้าระฆังสน · หุบสนระฆังเก่า Lv.40',
 'G6.103 · แบบเสนอสำหรับตรวจภาพและค่าดรอป รหัสภายในใช้ในตัวอย่างเท่านั้น',
 '![ชุดห้าอาชีพ](keepers.png)',
 'เกราะสำริดขึ้นสนิมเขียวจากกระดองเต่า เขี้ยวแมวป่าที่หัวไหล่ Warrior ขนหงอนชาดที่ซองธนู และอำพันจากใยแมงมุมที่ปลายคทา เน้นสีและทรงต่างกันในแต่ละสาย',
 '## โบนัสเซ็ตสะสม',
 '2 ส่วน HP +32 และ MP +10 · 3 ส่วน เพิ่มความเสียหายต่อเกจโล่ 2% และลดดาเมจที่ได้รับ 1% ตามเพดานเกม ไม่เพิ่มดาเมจเข้า HP จากโบนัสเจาะโล่',
 'นับหัว เสื้อ ขา และอาวุธ มือหลักกับมือรองนับรวมเป็นหนึ่งส่วน แม้ใส่ต่างรุ่น คทาและตำราจับคู่ข้ามรุ่นได้ทั้ง Mage และ Cleric มีดทรงเดียวกันแยกมือ ออปชันสุ่มแยกชิ้นตามแบบ Lv.40 ขาว 60% เขียว 25% ฟ้า 15% ได้ 0 / 1 / 2 ออปชันตามช่อง',
 '![ไอคอนเรียงตามตาราง](gear.png)',table(headings,rows),
 '## ของดรอปตามถิ่น',
 '![ต้นทาง](monsters-v1.png)','![ไอคอนของดรอป](loot.png)',
 'เรียงมอนตามแถวไอคอนจากบนลงล่าง ตัวเลขหลังชื่อคือราคาขายต่อชิ้น หมวดวัตถุดิบเสนอให้ใช้คราฟต์ในอนาคต ยังไม่เพิ่มสูตร',
 table(['มอนสเตอร์','วัตถุดิบ 16.34%','ของขาย 6.02%','สะสม 3%','สมบัติ 0.3%','สมุนไพร 12.9%','อุปกรณ์รวม','ของตกทั้งหมด'],recipes.map(r=>[r.name,...r.rows.filter(d=>!['equipment','mapRare'].includes(d.pool)).map(d=>{const item=itemById.get(d.itemTypeId);return item.name+' '+item.sell}),pct(r.gear),pct(r.chance)])),
 '### หัวใจระฆังสน · ของสะสมแรร์ประจำแมพ',
 'ดรอปทุกตัว 0.01% ต่อการล้มหนึ่งตัว ขาย 2,700 เหรียญ ไม่มีค่าสวมใส่ จำนวนเฉลี่ย 1 ต่อ 10,000 ตัว ไม่รับประกันจำนวนครั้ง',
 '<img src="heart.png" width="220" alt="หัวใจระฆังสน">',
 'ใช้ dropOdds และราคาหน้าร้านจากเกมก่อนบัฟ สุ่มหนึ่งครั้งต่อมอน เลือกได้ไม่เกินหนึ่งชิ้นรวมแรร์ ไม่สุ่มมีดซ้ำ ค่าเฉลี่ยขายทุกชิ้นหากล่าทั้งหกชนิดเท่ากัน '+sum('gold').toFixed(2)+' เหรียญต่อตัว เนินรวงลม '+sum('windGold').toFixed(2)+' เหรียญ',
 'ตรวจซ้ำด้วย `node coord/bell-pines-43/drops.mjs` · [ข้อมูล](drops.json) · [ปรับ BREAK](balance.md) · รอรับภาพก่อนแยกสวมและเชื่อมเกม G6.80/G7.15/G7.86/G9.122/G17.3'
].join('\n\n');
writeFileSync(file('drops.md'),md+'\n');
writeFileSync(file('equipment.csv'),'\ufeff'+[headings,...rows].map(r=>r.join(',')).join('\r\n')+'\r\n');
console.log('sale average',sum('gold'),sum('windGold'));
writeFileSync(file('review.html'),readFileSync(file('review-template.html'),'utf8').replace('/*DATA*/',()=>JSON.stringify(report)));

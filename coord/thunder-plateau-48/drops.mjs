// G6.104. Offline review only. Run with Node 24 from repository root.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {PINE_GEAR} from '../../packages/shared/src/data/pine-gear.ts';
import {PINE_SPECIES} from '../../packages/shared/src/data/pine-monsters.ts';
import {dropOdds} from '../../packages/shared/src/rules/combat.ts';
import {sellPriceOf,lootPrice} from '../../packages/shared/src/data/shop.ts';
import {gearCapOf} from '../../packages/shared/src/data/drop-rate.ts';
import {CAPS,OPTIONS,MEADOW_GRADES} from '../../packages/shared/src/data/meadow-quality.ts';
const file=n=>new URL(n,import.meta.url);
const read=n=>readFileSync(file(n),'utf8'),write=(n,s)=>writeFileSync(file(n),s);
const mobs=JSON.parse(read('profiles.json'));
const classes=['Warrior','Mage','Archer','Assassin','Cleric'];
const slotNames=['ศีรษะ','เสื้อ','กางเกง','มือหลัก','มือรอง'];
const pools=['material','trade','collectible','treasure'];
const labels=['วัตถุดิบ','ของขาย','ของสะสม','สมบัติ'];
const names=[
 ['ไหมธงฟ้าผ่า','เศษธงปลายขาด','ลูกตุ้มยอดธง','ตราปีกธงพราย'],
 ['ใบเคียวหยก','มัดรวงแห้ง','เมล็ดวายุ','พวงรวงกักลม'],
 ['ขดทองแดง','เศษลูกถ้วยเคลือบ','ขั้วล่อฟ้า','เนตรขดอัสนี'],
 ['เขี้ยวหินนิล','สะเก็ดผาแดง','กลุ่มผลึกอำพัน','กรามผาจันทร์ดับ'],
 ['แก่นไม้ผ่าซีก','เปลือกไม้ไหม้','ใบทองรอยอัสนี','ผลึกกลางราก'],
 ['เล็บเงาพายุ','เศษกระเบื้องซุ้ม','ศิลายอดซุ้ม','ทวารพายุย่อส่วน']
];
const uses=['ถักสายหน้ากากและชายผ้าหางคู่','ประกบปีกธนูและทำขอบฮู้ด','พันหัวคทาและทำห่วงแขนเสื้อเวท','ตีขอบโล่และโกร่งดาบ','ทำแกนธนูและด้ามมีดคู่','ฝังแกนคทาและสันตำราประตูพายุ'];
const tierNames=[
 [['หมวกเขาสายฟ้า','เกราะกรามผาแดง','สนับขาสลักอัสนี','ดาบฟ้าผ่าศิลา','โล่เขี้ยวผากักฟ้า'],
  ['หมวกเวทขดล่อฟ้า','เสื้อคลุมวงประจุ','กางเกงเมฆคราม','คทาเนตรล่อฟ้า','ตำราเนตรอัสนี'],
  ['ฮู้ดเคียวรวงทอง','เสื้อพรานรวงวายุ','กางเกงพรานผาแดง','ธนูเคียวแหวกพายุ','ซองลูกธนูรวงทอง'],
  ['หน้ากากธงพราย','เสื้อเงาหางคู่','กางเกงพริบสายฟ้า','มีดสายฟ้าแฝด · ขวา','มีดสายฟ้าแฝด · ซ้าย'],
  ['หมวกพิธีทวารพายุ','เสื้อคลุมผู้ผนึก','กางเกงผู้เฝ้าทวาร','คทาซุ้มผนึกพายุ','ตำราประตูพายุ']]
];
const sets=[
 {key:'stormseal',name:'ผู้ผนึกอัสนี',level:45,tiers:[{count:2,bonus:{hp:30,mp:22}},{count:3,bonus:{break:215,crit:95}}]}
];
// Equipment availability is separate from supported outfits. Never roll a reserved design.
const sources={Archer:[1,1,3,4,1],Assassin:[0,0,0,4,5]};
const localRoles=Object.keys(sources);
const prices=[[850,1070,890,1300,1070]];
const gear=[],items=[],pct=n=>Number((n*100).toFixed(5))+'%';
const sum=a=>a.reduce((n,x)=>n+x,0);
const rare={id:'tp-storm-medallion',name:'ตราผนึกใจพายุ',pool:'mapRare',sell:3200};
items.push(rare);
const herbs=['hw-starbloom','hw-falls-orchid'].map((id,i)=>({id,name:['ดอกดาวชาด','กล้วยไม้ม่านธาร'][i],pool:'herb',sell:sellPriceOf(id)}));
const entry=(item,chance)=>({itemTypeId:item.id,pool:item.pool,selection:'exclusive',min:1,max:1,chance});
const recipes=mobs.map((m,i)=>{
 const rows=i===5?[entry(rare,.0001)]:[];
 for(const [j,pool] of pools.entries()){
  const id=m.key+'-'+pool,basePrice=[[20,20,21,22,23,24],[17,17,18,19,20,21],[46,48,50,54,57,60],[265,280,295,315,340,365]][j][i];
  const item={id,name:names[i][j],pool,basePrice,sell:lootPrice(id,pool,basePrice),source:m.name,...(j===0?{use:uses[i]}:{})};
  items.push(item);rows.push(entry(item,[[.38,.38,.48,.47,.38,.47][i],.14,.03,.003][j]));
 }
 if([0,1,4].includes(i))rows.push(entry(herbs[i%2],.30));
 return {name:m.name,key:m.key,levels:m.profiles.map(p=>p.level),rows};
});
// Retain the stat budget of the Lv.40 pine set. Lv.45 follows the plum set's
// one stat / piece and ceil(110% of each combat bonus) rule. No stacked rounding.
const primary=['str','int','dex','agi','int'];
const statsText=g=>Object.entries({...g.stats,...g.bonus}).filter(([,v])=>v).map(([k,v])=>k.toUpperCase()+' +'+v).join(' · ');
for(const [s,set] of sets.entries())for(const [r,role] of classes.entries())for(const [c,name] of tierNames[s][r].entries()){
 const template=PINE_GEAR.find(g=>g.id==='bp-'+role.toLowerCase()+'-'+c);
 const {slot,kind}=template,stats={...template.stats};
 if(c===1){stats.vit-=3;stats[primary[r]]+=2;stats[r===4?'vit':'dex']++}
 if(c===2){stats.agi--;stats[['str','int','dex','luk','vit'][r]]++}
 stats[kind==='quiver'?'dex':kind==='offDagger'?'luk':c===1?'vit':primary[r]]++;
 assert.ok(Object.values(stats).every(v=>Number.isInteger(v)&&v>=0));
 assert.equal(sum(Object.values(stats)),sum(Object.values(template.stats))+1);
 const bonus=Object.fromEntries(Object.entries(template.bonus).map(([k,v])=>[k,Math.ceil(11*v/10)]));
 const source=sources[role]?.[c],roles=['staff','spellbook'].includes(kind)?['Mage','Cleric']:[role];
 const g={id:'tp-'+set.key+'-'+role.toLowerCase()+'-'+c,name,roles,slot,kind,level:set.level,set:set.key,pool:'equipment',stats,bonus,sell:prices[s][c],source:mobs[source]?.name??null,net:0,icon:[s,r,c]};
 gear.push(g);
 if(source!==undefined)recipes[source].rows.push(entry(g,[.0006,.00048,.00048,.00072,.0006][c]));
}
const byId=new Map([...items,...herbs,...gear].map(g=>[g.id,g]));
assert.equal(byId.size,52);
for(const [i,m] of recipes.entries()){
 const odds=dropOdds(m.rows,m.levels[0]);
 assert.equal(odds.size,m.rows.length);
 assert.ok(sum(m.rows.map(d=>d.chance))<=1);
 for(const d of m.rows){
  const g=byId.get(d.itemTypeId);
  assert.ok(g.sell>0);
  d.net=odds.get(g.id);
  assert.ok(d.net>0);
  if(g.net)assert.equal(g.net,d.net);
  g.net=d.net;
  if(g.pool==='equipment')assert.equal(g.level,45);
 }
 m.gear=sum(m.rows.filter(d=>d.pool==='equipment').map(d=>d.net));
 m.total=sum(m.rows.map(d=>d.net));
 assert.equal(m.gear>0,i!==2);
 assert.ok(Math.abs(m.total-([.3856,.3856,.2996,.2953,.3856,.2954][i]+m.gear))<1e-10);
 assert.ok(new Set(m.rows.map(d=>d.pool)).size<8);
 for(const level of m.levels){
  assert.deepEqual(dropOdds(m.rows,level),odds);
  assert.ok(m.gear+(odds.get(rare.id)??0)<gearCapOf(level));
 }
 m.gold=sum(m.rows.map(d=>d.net*byId.get(d.itemTypeId).sell));
 const ref=PINE_SPECIES[i];
 m.pineGold=sum([...dropOdds(ref.drops,ref.profiles[0].level)].map(([id,p])=>sellPriceOf(id)*p));
}
for(const set of sets){
 for(const {bonus} of set.tiers)for(const [key,value] of Object.entries(bonus))assert.ok(value<=CAPS[key]);
 for(const role of classes){
  const worn=gear.filter(g=>g.set===set.key&&g.roles.includes(role));
  assert.equal(worn.length,['Mage','Cleric'].includes(role)?7:5);
  assert.equal(new Set(worn.map(g=>g.slot)).size,5);
  assert.equal(new Set(worn.map(g=>g.slot.endsWith('-hand')?'hand':g.slot)).size,4);
  assert.ok(worn.every(g=>localRoles.includes(role)?g.net>0:g.net===0&&g.source===null));
 }
}
assert.deepEqual(sets.map(({key,level})=>[key,level]),[['stormseal',45]]);
assert.equal(gear.length,25);
assert.equal(items.length,25);
assert.equal(recipes.reduce((n,m)=>n+m.rows.filter(r=>r.pool==='equipment').length,0),10);
const mean=k=>sum(recipes.map(m=>m[k]))/6;
assert.ok(Math.abs(mean("gold")/mean("pineGold")-1)<.06);
assert.ok(Math.abs(mean('gear')-.00048)<1e-10);
const quality={grades:MEADOW_GRADES,weights:[60,25,15],tierWeights:[65,30,5],values:Object.fromEntries(Object.entries(OPTIONS).map(([k,v])=>[k,v.values.map(x=>Math.round(1.5*x))])),caps:CAPS};
const data={proposal:true,localRoles,classes,slotNames,labels,sets,gear,items,herbs,recipes,quality};
write('drops.json',JSON.stringify(data,null,2)+'\n');
const columns=['ชุด','Lv.','สวมได้','ช่อง','ชื่อ','ค่าสเตตัส','แหล่งดรอป','เรทสุทธิ','ขาย'];
const equipment=gear.map(g=>[sets[g.icon[0]].name,g.level,g.roles.join(' / '),slotNames[g.icon[2]],g.name,statsText(g),g.source??"รอจัดแมพอื่น",pct(g.net),g.sell]);
const loot=recipes.flatMap((m,i)=>m.rows.filter(d=>d.pool!=="equipment").map(d=>{
 const g=byId.get(d.itemTypeId);
 return [m.name,m.levels[0]+'–'+m.levels.at(-1),['แรร์ประจำแมพ',...labels,'สมุนไพร'][['mapRare',...pools,'herb'].indexOf(d.pool)],g.name,pct(g.net),g.sell,g.use||''];
}));
const csv=(name,rows)=>write(name,'\uFEFF'+rows.map(row=>row.join(',')).join('\r\n')+'\r\n');
csv('drops-equipment.csv',[columns,...equipment]);
csv('drops-loot.csv',[['มอนสเตอร์','เลเวล','ประเภท','ชื่อ','เรทสุทธิ','ขาย','เสนอใช้คราฟต์'],...loot]);
console.log('Checked',gear.length,'gear',items.length,'loot',mean('gold'),mean('pineGold'),recipes.map(m=>[m.name,pct(m.gear),pct(m.total),m.gold.toFixed(2)]));

const bonuses=sets.map(s=>s.tiers.map(t=>t.count+' ส่วน '+Object.entries(t.bonus).map(([k,v])=>({hp:'HP',mp:'MP',break:'ลดเกจโล่เพิ่ม',crit:'โอกาสคริติคอล'})[k]+' +'+(['crit','break'].includes(k)?(v/100).toFixed(2)+'%':v)).join(' · ')).join('　/　'));
const rules='โบนัสสะสมเมื่อใส่เซ็ตเดียวกัน นับศีรษะ เสื้อ กางเกง และอาวุธ โดยสองมือนับรวมเป็นหนึ่งส่วน ใช้โบนัสจากเซ็ตที่เข้าเกณฑ์สูงสุดเพียงเซ็ตเดียวตามระบบเดิม คทาและตำราทั้งสองแบบใช้สลับกันได้ระหว่าง Mage กับ Cleric มีด Assassin แยกชิ้นขวาและซ้าย ใบมีดชุดเดียวกันทรงตรงกัน';
const qualityText='อุปกรณ์แต่ละชิ้นสุ่มเกรดขาว 60% เขียว 25% ฟ้า 15% ได้ 0 / 1 / 2 ออปชันตามลำดับ เลือกชนิดไม่ซ้ำตามช่อง ระดับค่า 65 / 30 / 5% ตัวคูณ 1.5 ของเกรดพื้นที่ป่า ใช้เพดานร่วมกับโบนัสเซ็ต';
const oddsNote='เสนอให้ที่ราบอัสนีบาตดรอปเฉพาะ Archer กับ Assassin รวม 10 ชิ้น อีก 15 ชิ้นรอเลือกแมพอื่น มอนที่ไม่มีสมุนไพรให้วัตถุดิบเพิ่มเป็น 20.21–20.64% เรทสุทธิก่อนบูสต์และส่วนต่างเลเวล ล้มมอนสเตอร์หนึ่งตัวได้สูงสุดหนึ่งชิ้น หากล่าทั้งหกชนิดเท่ากัน โอกาสได้อุปกรณ์เฉลี่ย '+pct(mean('gear'))+' โอกาสได้ของทุกประเภทรวม '+pct(mean('total'))+' ขายทุกชิ้นเฉลี่ย '+mean('gold').toFixed(2)+' เหรียญต่อตัว เทียบหุบสน '+mean('pineGold').toFixed(2)+' เหรียญ';
const table=(a,rows)=>[a,a.map(()=>'---'),...rows].map(v=>'| '+v.join(' | ')+' |').join('\n');
const md=['# ที่ราบอัสนีบาต · ตารางดรอป G6.104',
'เจ้าของรับไอเทมและมอนแล้ว เลือกให้แมพหนึ่งมีอุปกรณ์เพียง 1–2 อาชีพ ส่วนคู่ Archer กับ Assassin และการกระจายด้านล่างรอตรวจ [เลือกดูตามอาชีพและแหล่ง](drops.html) · [อุปกรณ์](drops-equipment.csv) · [ของทั่วไป](drops-loot.csv)',
rules,qualityText,
...sets.flatMap((s,i)=>['## '+s.name+' Lv.'+s.level,bonuses[i],'![ไอคอน](drops-gear'+s.level+'.png)',table(columns.slice(2),equipment.slice(i*25,i*25+25).map(r=>r.slice(2)))]),
'## ของดรอปตามมอนสเตอร์',oddsNote,
table(['มอนสเตอร์','เลเวล','อุปกรณ์ที่ดรอป','รวมอุปกรณ์','รวมทุกประเภท','ไม่ดรอป'],recipes.map(m=>[m.name,m.levels[0]+'–'+m.levels.at(-1),gear.filter(g=>g.source===m.name).map(g=>g.name).join(' / ')||'ไม่มีอุปกรณ์',pct(m.gear),pct(m.total),pct(1-m.total)])),
'![มอนสเตอร์](concept.png)','![วัตถุดิบ ของขาย ของสะสม และสมบัติ](drops-loot.png)',
table(['มอนสเตอร์','Lv.','ประเภท','ไอเทม','เรทสุทธิ','ขาย','การใช้งาน'],loot),
'### ตราผนึกใจพายุ · ของสะสมแรร์จากทวารกลืนพายุเท่านั้น อัตรา 0.01% ขาย 3,200 เหรียญ',
'<img src="drops-seal.png" alt="ตราผนึกใจพายุ" width="200">',
'วัตถุดิบแสดงการใช้งานที่เสนอ ยังไม่มีสูตรคราฟต์หรือไอเทมในเกมจริง ตัวเลขราคาใช้หน่วยเหรียญต่อชิ้น เทียบงบหุบสนและเนินเหมยจาก ฐาน de5d445c0 ย้ายแต้ม VIT เสื้อ 2–3 แต้มและ AGI กางเกง 1 แต้มไปตามสาย โบนัส Lv.45 เพิ่มจากหุบสน ประมาณ 10% ปัดขึ้น ใช้ +1 แต้มต่อชิ้นตามเกณฑ์เนินเหมย',
'ทวนข้อมูลด้วย Node 24 จากรากโครงการ `node coord/thunder-plateau-48/drops.mjs` ตรวจ dropOdds ทุกระดับ ใช้ gearCapOf, lootPrice และ sellPriceOf ในรุ่นฐาน คอลัมน์ net ใน drops.json คิดตัวคูณดรอปแล้ว ตารางนี้ยังไม่ใช่ข้อมูลเกมออนไลน์',
'งานต่อ G6.80 / G6.104 เชื่อมเซิร์ฟเวอร์และดรอปหลังตรวจชุด G7.15 สร้างภาพแยกชิ้นและตรวจทั้งสองเพศทีละช่องและต่างเซ็ต G9.122 ตรวจประตู G17.3 ตรวจห้องทดสอบกับเซฟจำลองก่อนเปิดจริง'
].join('\n\n');
write('drops.md',md+'\n');
write('drops.html',read('drops-template.html').replace('/*DATA*/',()=>JSON.stringify({...data,bonuses,rules,qualityText,oddsNote})));

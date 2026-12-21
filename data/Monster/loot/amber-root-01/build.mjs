import {readFileSync,writeFileSync} from 'node:fs';
const url=f=>new URL(f,import.meta.url),read=f=>readFileSync(url(f),'utf8'),json=f=>JSON.parse(read(f)),save=(f,x)=>writeFileSync(url(f),x);
const c=json('catalog.json'),r=json('report.json'),craft=json('craft-checks.json'),base='../../amber-grove-v1/field-review/',z=json(base+'sizes.json');
const uri=(f,type='png')=>'data:image/'+type+';base64,'+readFileSync(url(f)).toString('base64');
const pics=Object.fromEntries(Object.values(c.items).map(i=>[i.id,uri(i.reuse?'../hollowwood-01/art/icons/gear-'+(i.id==='hw-starbloom'?11:12)+'.png':'icons/'+i.id+'.png')]));
const sites=z.map(s=>uri(base+'site-0'+s.id+'.jpg','jpeg'));
save('index.html',read('book.html.in').replace('/*DATA*/',()=>JSON.stringify({c,r,craft,pics,sites,z})));

const pct=(v,n=3)=>Number((100*v).toFixed(n))+'%',it=id=>c.items[id],a=r.current,b=r.prior;
const groups={material:'วัตถุดิบคราฟต์',trade:'ของขาย',collectible:'ของสะสม',treasure:'สมบัติ',herb:'สมุนไพร',mapRare:'แรร์ประจำแมพ',equipment:'อุปกรณ์'};
const label={all:'ทุกอาชีพ',warrior:'Warrior',mage:'Mage',archer:'Archer'};
const stats=i=>Object.entries(i.stats||{}).map(([k,v])=>k.toUpperCase()+' +'+v).join(' · ');
const roles=Object.keys(a.roles);
const md=['# ป่ารากอำพัน · ของดรอปและชุดผู้เฝ้ารากแก้ว G6.72',
'[ภาพ ขนาด และค่าสู้ที่ผ่านแล้ว](../../amber-grove-v1/levels.md) · รับของดรอปและไอคอนแล้ว · [ภาพสวม G6.73](fitting/) ผ่านแล้ว · [เปิดดรอปในเบต้า G6.74](../../../../coord/amber-root-live.md)',
'[ดาวน์โหลดสมุดแล้วเปิดในเบราว์เซอร์](index.html) · [ทุกแหล่งดรอป CSV](drops.csv) · [ข้อมูล JSON](catalog.json) · [ผลคำนวณ](report.json) · [ทดลองคราฟต์](craft-checks.json) · [กังหันกลางผา](../windmill-bluff-01/)',
'![อุปกรณ์](equipment.jpg)',
'## ผู้เฝ้ารากแก้ว Lv.40',
'ชุดเน้น HP และ MP สำหรับออกล่าต่อเนื่อง กังหันกลางผายังมีข้อดีด้านต้านดาเมจและเร่งทำลายโล่ตั้งแต่ 2 ส่วน',
'- 2 ส่วน HP +26 และ MP +15\n- 3 ส่วน คงขั้นแรก เพิ่มดาเมจ 2% และดาเมจต่อโล่ 1.5% โบนัสเฉพาะโล่ไม่ล้นเข้า HP\n- นับศีรษะ เสื้อ ขา และมือ 4 กลุ่ม มือหนึ่งหรือสองข้างนับรวมหนึ่งกลุ่ม ไม่มีขั้น 4 เลือกเซ็ตที่ได้ขั้นสูงสุดเพียงเซ็ตเดียว หากเสมอใช้ตัวเลือกของผู้เล่น\n- หน้ากากแทนฮู้ดได้ นับเข้าเซ็ตทุกเกรด เสื้อรวมเข็มขัด รองรับแยกชิ้นตาม S15 รองเท้าคงเดิม สวมใส่จริงรอผ่านแบบ ตาม G7.88 Novice ที่ถึง Lv.40 ใช้ดาบและโล่ได้ด้วย ส่วน hunter-trainee ใช้ดาบได้ตาม HAND_RULES ตัวเลขเทียบเฉพาะ 3 อาชีพหลัก',
'| ไอเทม | อาชีพ | ค่าพื้นฐาน | ขาย | ลักษณะ |\n|---|---|---|---:|---|\n'+Object.values(c.items).filter(i=>i.slot).map(i=>'| '+[i.name,label[i.classes[0]]||label[i.classes],stats(i),i.sellPrice,i.description].join(' | ')+' |').join('\n'),
'## วิธีสุ่ม',
'หนึ่งครั้งที่มีสิทธิ์ ได้ 0 หรือ 1 ชิ้น รวมแรร์ทั้งสองไว้ในตารางเดียวกัน ใช้เรทเดียวทุกเลเวลของชนิดนั้น ราคาเป็นเหรียญต่อชิ้น',
'อุปกรณ์รวมหน้ากากสุ่มเกรดเมื่อได้ชิ้นแล้ว ขาว 60% ไม่มีออปชัน เขียว 25% สุ่ม 1 แถว ฟ้า 15% สุ่ม 2 แถวไม่ซ้ำ ค่าพื้นฐานและราคาขายเท่าเดิม ม่วงและทองยังไม่เปิด',
'ใช้กลุ่มออปชันตามช่องใน affixes ของ catalog.json ธนูใช้กลุ่มอาวุธหลัก สุ่มขั้นค่าต่อแถว 65 / 30 / 5% คูณ 1.5 ปัดใกล้สุดตามสูตรเบต้า เพดานรวมโบนัสชุดกับออปชัน HP 100, MP 65, คริ 4%, ดาเมจ 5%, ดาเมจต่อโล่ 6.5%, ลดดาเมจ 3% ตัวเลขเปอร์เซ็นต์ในข้อมูลใช้หน่วย 0.01%',
'![ของขาย วัสดุและสมุนไพร](materials.jpg)',
'## แรร์ประจำแมพจากทั้ง 6 ชนิด',
...['ag-diadem','ag-leaf'].map((id,j)=>'**'+it(id).name+'** · '+pct(c.tables[0].rows.find(x=>x.itemTypeId===id).winnerChance)+' ต่อตัว · '+pct(j?a.relic:a.diadem,2)+' ต่อ 270 ตัว · ขาย '+it(id).sellPrice+' เหรียญ · '+it(id).description)];
const csv=[['มอนสเตอร์','Lv.','รหัส','ชื่อ','ประเภท','อาชีพ','Lv.สวม','เรทรวม (%)','ขาว (%)','เขียว (%)','ฟ้า (%)','ขาย (เหรียญ)','ค่าสวมพื้นฐาน']];
for(const [i,t] of c.tables.entries()){
 const rows=[];
 for(const x of [...t.rows].sort((u,v)=>v.units-u.units)){
  const g=it(x.itemTypeId),q=x.winnerChance;
  const rates=Object.values(c.grades).map(k=>g.slot?pct(q*k.probability,5):'');
  csv.push([t.name,z[i].level,g.id,g.name,groups[g.pool],Array.isArray(g.classes)?g.classes.join(' / '):label[g.classes]||'',g.minLevel||'',pct(q),...rates,g.sellPrice,stats(g)]);
  rows.push('| '+[g.name,groups[g.pool],pct(q),...rates,g.sellPrice].join(' | ')+' |');
 }
 csv.push([t.name,z[i].level,'','ไม่ได้ของ','','','',pct(t.none),'','','','','']);
 md.push('## '+t.name+' · Lv.'+z[i].level+' · '+t.kills+' ตัวตามเส้นทาง',
 'ขายทั้งหมดเฉลี่ย '+r.zones[i].perKill.toFixed(2)+' เหรียญต่อตัว · ไม่ได้ของ '+pct(t.none),
 '| ไอเทม | ประเภท | รวม | ขาว | เขียว | ฟ้า | ขาย |\n|---|---|---:|---:|---:|---:|---:|\n'+rows.join('\n'));
}
save('drops.csv','\ufeff'+csv.map(row=>row.map(x=>typeof x==='number'?x:'"'+x.replaceAll('"','""')+'"').join(',')).join('\n')+'\n');
md.push('## ทางเลือกคราฟต์',
'คราฟต์ได้ชิ้นขาวครั้งละ 1 ชิ้น ไม่มีออปชัน นับเข้าเซ็ต แรร์ทั้งสองหาได้จากมอนสเตอร์เท่านั้น',
'| ผลลัพธ์ | ส่วนผสม | ค่าทำ |\n|---|---|---:|\n'+c.recipes.map(v=>'| '+it(v.output).name+' | '+v.ingredients.map(x=>it(x.id).name+' ×'+x.qty).join(' · ')+' | '+v.fee+' |').join('\n'),
'## ตรวจเศรษฐกิจ',
'ใช้จำนวนตัวของแต่ละแมพจากสมุดค่าสู้ เริ่ม Lv.37 EXP 0 วนล่าตัวเลเวลเดียวกับผู้เล่นจนถึง 42 ยก EXP ที่เหลือไปขั้นถัดไป ใช้ชุดผู้พิทักษ์ช่องผาเกรดขาว เผื่อเปลี่ยนเป้า 5 วินาที ไม่มีเควสต์ บูสต์หรือปาร์ตี้ คำนวณโอกาสได้อย่างน้อย 1 จาก 1 ลบผลคูณของโอกาสพลาดทุกครั้ง',
'| ต่อเส้นทาง | กังหันกลางผา | ป่ารากอำพัน |\n|---|---:|---:|\n'+[['จำนวนตัว','kills'],['นาที','minutes'],['ขายทั้งหมด','coins'],['ขายเฉลี่ยต่อตัว','perKill'],['ขายทั้งหมดต่อนาที','coinsPerMinute'],['ขายเฉพาะของทั่วไปต่อนาที','nonGearPerMinute'],['อุปกรณ์เฉลี่ย (ชิ้น)','gear'],['ได้อุปกรณ์ ≥ 1','anyGear'],['ได้เกรดฟ้า ≥ 1','anyBlue'],['ได้แรร์ประจำแมพ ≥ 1','anyRare']].map(([n,k])=>'| '+n+' | '+[b,a].map(o=>k.startsWith('any')?pct(o[k],2):+o[k].toFixed(2)).join(' | ')+' |').join('\n'),
'| อาชีพ | อาวุธหลัก | เฉพาะฟ้า | อาวุธหลักรวมคราฟต์ | มือรอง | 2 ส่วนดรอปตรง | 3 ส่วนดรอปตรง | เวลาสู้ชุด Lv.35 → 40 (วิ) |\n|---|---:|---:|---:|---:|---:|---:|---:|\n'+roles.map((k,j)=>'| '+label[k]+' | '+[a.roles[k].primary,a.roles[k].bluePrimary,craft.odds[k],a.roles[k].secondary,r.odds[k].two,r.odds[k].three].map(v=>pct(v,2)).join(' | ')+' | '+[r.times.prior[j],r.times.current[j]].map(n=>n.toFixed(2)).join(' → ')+' |').join('\n'),
'Archer ไม่มีมือรอง จึงได้โบนัสจากดรอปตรงยากกว่าเล็กน้อย ชุดขาวครบอาชีพให้ค่าสเตตัสหลักรวมจากของถือมือ 24 แต้มเท่ากัน วัดเวลาเฉลี่ยจากการตีปกติเป้าหมายเลเวลเท่ากัน 6 แถวที่ Lv.40–42 ไม่ลงแต้ม สกิล คริหรือหลบ ไม่ใช่ผลเล่นจริง',
'จำลองแยกเป้าหมาย 20,000 รอบ เริ่ม 0 เหรียญ ขายของที่เหลือเพื่อคราฟต์ รวมดรอปแล้วมีโอกาสได้ฮู้ดหรือหน้ากากพร้อมกางเกง '+pct(craft.odds.two,2)+' ถ้าต้องมีเสื้อด้วยได้ '+pct(craft.odds.three,2)+' ห้ามบวกผลของแต่ละเป้าหมายหรือรายได้ขายทั้งหมดเข้าด้วยกัน',
'## ตรวจซ้ำ',
'Node 24 จากโฟลเดอร์นี้ ตั้ง UPCLASS_GAME_ROOT ไปยังเบต้า bb3292c7 ที่ติดตั้ง dependencies แล้ว ใช้ node design.mjs, node test.mjs และ node craft.mjs ตามลำดับ สำหรับแยกไอคอนใช้ pngjs หรือกำหนด UPCLASS_PLAYWRIGHT ไปยังโฟลเดอร์แพ็กเกจ playwright ที่มี playwright-core/lib/utilsBundle.js อยู่ข้างกัน เรียก node pack.mjs แล้ว node build.mjs เปิด index.html ได้แบบออฟไลน์',
'ต้นฉบับ [อุปกรณ์และใบชาด](gear.png) · [วัตถุดิบและของขาย](mat.png) · [ไอคอนแยก](icons/) · ใช้สมุนไพรสองชิ้นเดิมจากป่าโพรงไม้');
save('README.md',md.join('\n\n')+'\n');

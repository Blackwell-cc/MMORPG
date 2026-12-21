import {readFileSync,writeFileSync} from 'node:fs';
const file=f=>new URL(f,import.meta.url);
const read=f=>JSON.parse(readFileSync(file(f),'utf8'));
const {species}=read('levels.json'),sites=read('field-review/sizes.json');
const {cases,results,farm,summary,pacing}=read('checks.json');
const total=farm.reduce((n,r)=>n+r.secondsWith5s,0);
const minutes=t=>Math.floor(Math.round(t)/60)+' นาที '+Math.round(t)%60+' วิ';
const timing=c=>'ง้าง '+c.windupMs/1000+' วิ · รอบโจมตี '+c.attackPeriodMs/1000+' วิ';
const stun=c=>'สตัน '+c.shield.stunMs/1000+' วิ · รับดาเมจเพิ่ม '+c.shield.bonusPct+'%';
const values=r=>[r.level,r.maxHp,r.maxShield,r.basicDamage+(r.followupDamage?' + '+r.followupDamage:''),r.exp,r.jobExp];
const note='เกราะคือหลอดโล่สีเทาใต้ HP เมื่อหมดจะขึ้น BREAK และยกเลิกท่าที่ค้าง ดาเมจปกติส่วนเกินเข้า HP ทันที แต่โบนัสทำลายโล่ไม่ล้นเข้า HP ฮิตที่ตามมาระหว่างสตันได้ดาเมจเพิ่ม โล่ไม่ฟื้นในไฟต์เดิม ค่าดาเมจในตารางเป็นค่าก่อนหักการป้องกันของผู้เล่น เครื่องหมาย + คือฮิตซ้ำที่หลบได้ Job EXP เท่ากับครึ่งหนึ่งของ EXP ปัดลงก่อนแบ่งและก่อนเพดาน';
const model='ใช้สูตรเบต้า a1563900 จำลองตัวต่อตัวที่เลเวลเท่ากัน เว้นแต่ระบุผู้เล่นคงที่ คิดสูตรต่อจากเพดานจริง Lv.37 เริ่มเต็ม HP ทุกไฟต์ ตีปกติต่อเนื่อง ไม่ลงแต้มเพิ่ม ไม่ใช้สกิล คริ หลบ ฟื้นเลือดหรือโบนัสธาตุ นับโบนัสเซ็ตเกรดธรรมดา มอนตีโดนทุกครั้งที่ไม่ถูก BREAK ขัด หากโดนพร้อมกันให้ผู้เล่นตีก่อน ไม่คิดเวลาเดินหรือวิถีกระสุน ผลผลัก เดินช้า และโบนัสเมื่อมอนตีพลาด ให้น้ำหนัก 19 แถวเท่ากัน รวม 513 กรณีในป่า และ 27 กรณีอ้างอิงจากแมพก่อน';
const pace='เริ่ม Lv.37 EXP 0 สลับล่าชนิดที่เลเวลเท่าผู้เล่น ยกยอด EXP ส่วนเกิน เฉลี่ยสามคลาสชุดผู้พิทักษ์ช่องผาแบบหมวก เผื่อเปลี่ยนเป้า 5 วินาทีต่อตัว ไม่รวมเควสต์ ปาร์ตี้ การตายหรือพัก ตัวเลขนี้คงที่เมื่อเปลี่ยนชุดในสมุด';
let md=['# ป่ารากอำพัน · สมุดมอนสเตอร์ G6.71','', 'เจ้าของรับภาพ ขนาดและค่าสู้แล้ว เปิดล่าในเบต้า G6.74 · [สมุดโต้ตอบ](stats.html) · [ตาราง CSV](levels.csv) · [ข้อมูล](levels.json) · [ผลจำลอง](checks.json) · [ภาพเทียบ](field-review/compare.jpg)','',note,'','ทุกตัวเริ่มสงบ เกิดใหม่หลัง 8 วินาที ท่าโจมตีล็อกทิศตอนเริ่มง้าง STR–LUK แสดงความถนัด ไม่คูณซ้ำกับค่าต่อสู้','', 'จุดต่อจากกังหันกลางผา · หุ่นกังหันหมัดไม้ Lv.37 มี HP 1,991 เกราะ 555 ดาเมจ 83 EXP 147 และ Job EXP 73',''];
let cards='';
for(const [i,s] of species.entries()){
 const area=s.move.shape==='cone'?'พัด '+s.move.spreadDeg+'° ระยะ '+s.move.reach:'แนวตรง '+s.move.reach+' × '+s.move.width;
 const t=sites[i],c=s.combat,img='field-review/site-0'+(i+1)+'.jpg';
 md.push('## '+s.name+' · '+t.element+' · '+s.move.name,'',s.lore,'',s.ability.description,'',area+' · '+timing(c)+' · '+stun(c),'','| Lv. | HP | เกราะ | ดาเมจ | EXP | Job EXP | STR | AGI | VIT | INT | DEX | LUK |','|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|');
 let rows='';
 for(const [j,r] of s.levels.entries()){
  const v=values(r);
  md.push('| '+[...v,...Object.values(r.stats)].join(' | ')+' |');
  rows+='<tr data-row="'+j+'"><th><button aria-label="'+s.name+' เลเวล '+r.level+'">'+v[0]+'</button></th>'+v.slice(1).map(x=>'<td>'+x+'</td>').join('')+'</tr>';
 }
 md.push('');
 cards+='<article style="--accent:'+t.color+'"><div class="scene"><img alt="'+s.name+' กับ Warrior" src="data:image/jpeg;base64,'+readFileSync(file(img)).toString('base64')+'"><span>0'+(i+1)+'　/　'+t.element+'</span></div><div class="info"><div class="title"><h2>'+s.name+'</h2><b>Lv.'+t.level+'</b></div><small>'+t.zone+'　·　สูง '+t.size+'% ของ Warrior</small>'+
 '<table><thead><tr><th>Lv.</th><th>HP</th><th>เกราะ</th><th>ดาเมจ</th><th>EXP</th><th>Job</th></tr></thead><tbody>'+rows+'</tbody></table>'+
 '<div class="move"><p class="lore">'+s.lore+'</p><b>'+s.move.name+'</b><br><small>'+area+' · '+timing(c)+'</small><p>'+s.ability.description+'</p><div class="break">BREAK　'+stun(c)+'</div></div><div class="details" aria-live="polite"></div></div></article>';
}
const farmRows=farm.map(f=>[f.from+' → '+(f.from+1),f.need,f.kills,minutes(f.secondsWith5s)]);
const overview='ล่า '+farm.reduce((s,f)=>s+f.kills,0)+' ตัว · '+minutes(total);
md.push('## ประมาณการเก็บเลเวล','',pace,'','| ระดับ | EXP ที่ใช้ | จำนวนตัว | เวลา |','|---|---:|---:|---|',...farmRows.map(v=>'| '+v.join(' | ')+' |'),'',overview,'','## ตรวจสมดุล '+cases+' กรณี','',model,'','เวลาเฉลี่ยต่อเป้าหมาย เฉพาะ 19 ระดับย่อยของป่ารากอำพัน หน่วยวินาที วัดจากเริ่มโจมตีถึงฮิตสังหาร','', '| ชุดที่ใช้ | Warrior | Mage | Archer |','|---|---:|---:|---:|',...Object.entries(summary).map(([k,v],i)=>'| '+['ผู้พิทักษ์ช่องผา หมวก','ผู้พิทักษ์ช่องผา หน้ากาก','ขบวนล้อทอง เลเวลเท่ากัน','ยามปีกชาด เลเวลเท่ากัน','เกล็ดศิลา เลเวลเท่ากัน','เมเปิลชาด เลเวลเท่ากัน','ไม่สวมของ เลเวลเท่ากัน','ผู้เล่น Lv.37 คงที่ ไม่สวมของ','ผู้เล่น Lv.37 คงที่ ผู้พิทักษ์ช่องผา'][i]+' | '+v.means.map(x=>x.toFixed(2)).join(' | ')+' |'),'','ตั้ง UPCLASS_GAME_ROOT เป็นโฟลเดอร์เกมเบต้า a1563900 ที่ติดตั้ง dependencies แล้ว ใช้ Node 24 รัน node data/Monster/amber-grove-v1/check.mjs จากรากสาขานี้ แล้วรัน node data/Monster/amber-grove-v1/build-book.mjs','');
md.push('## ตรวจรอยต่อกับกังหันกลางผา','', 'ตั้งเป้าเฉลี่ยสามคลาส 5.5–7.8 วิ ต่อชนิดและเลเวล ให้ตัวต้นทางเบากว่าหุ่นกังหันเล็กน้อย ตัวปลายทางคุ้มแรงขึ้น เกณฑ์ EXP ต่อนาทีเทียบกับหุ่นกังหันอยู่ที่ 92–116% และเวลาเฉลี่ยทั้งแมพของสามคลาสในชุดผู้พิทักษ์ช่องผาต้องห่างกันไม่ถึง 5%','', 'สวมชุดผู้พิทักษ์ช่องผา เลเวลเท่ากับเป้าหมาย ค่าเฉลี่ยสามคลาส EXP ต่อนาทีคิดเวลาเปลี่ยนเป้า 5 วิ ใช้เทียบความคุ้มก่อนจำกัดเพดานเลเวล','', '| มอนสเตอร์ | Lv. | เวลาสู้ (วิ) | EXP ต่อนาที |','|---|---:|---:|---:|',...pacing.map(p=>'| '+(species.find(s=>s.key===p.key)?.name??'หุ่นกังหันหมัดไม้')+' | '+p.level+' | '+p.meanSeconds.toFixed(2)+' | '+Math.round(p.expPerMinute)+' |'),'');
writeFileSync(file('levels.md'),md.join('\n'));
const bench='<p>เวลาเฉลี่ยจากมอนสเตอร์ 6 ชนิด รวม 19 ระดับย่อย · ชุดผู้พิทักษ์ช่องผาแบบหมวก เกรดธรรมดา · เลเวลเท่ากัน</p>'+summary.windmill.means.map((value,i)=>'<div>'+['Warrior','Mage','Archer'][i]+'<strong>'+value.toFixed(2)+' วินาที</strong><small>ตีช่วงสตัน '+[...new Set(results.slice(1).map(r=>r.windmill[i].boostedHits))].sort().join('–')+' ฮิต</small></div>').join('')+'<div>จาก Lv.37 ถึง 42<strong>'+farm.reduce((n,r)=>n+r.kills,0)+' ตัว</strong><small>'+minutes(total)+'</small></div>';
const html=readFileSync(file('book.html.in'),'utf8').replace('<!--BENCH-->',bench).replace('<!--CARDS-->',()=>cards).replace('<!--FARM-->',farmRows.map(row=>'<tr><td>'+row.join('</td><td>')+'</td></tr>').join('')).replace('<!--TOTAL-->',overview).replace('<!--NOTE-->',note).replace('<!--MODEL-->',model).replace('<!--PACE-->',pace).replace('/*DATA*/',JSON.stringify({species,results}));
writeFileSync(file('stats.html'),html);

const csv=[['มอนสเตอร์','ธาตุ','พื้นที่','สูงเทียบ Warrior (%)','Lv','HP','เกราะ','ดาเมจหลัก','ดาเมจซ้ำ','EXP','Job EXP','STR','AGI','VIT','INT','DEX','LUK','สตัน (ms)','ดาเมจเพิ่มช่วงสตัน (%)','ท่า','ง้าง (ms)','รอบ (ms)','ความสามารถ','รหัส']];
for(const [i,s] of species.entries()){
 const c=s.combat,t=sites[i];
 for(const r of s.levels)csv.push([s.name,t.element,t.zone,t.size,r.level,r.maxHp,r.maxShield,r.basicDamage,r.followupDamage,r.exp,r.jobExp,...Object.values(r.stats),c.shield.stunMs,c.shield.bonusPct,s.move.name,c.windupMs,c.attackPeriodMs,s.ability.description,s.key]);
}
const quote=x=>typeof x==='string'?'"'+x.replaceAll('"','""')+'"':x;
writeFileSync(file('levels.csv'),'\ufeff'+csv.map(row=>row.map(quote).join(',')).join('\n')+'\n');

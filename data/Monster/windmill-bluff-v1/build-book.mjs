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
const note='เกราะคือหลอดโล่สีเทาใต้ HP ไม่ฟื้นระหว่างต่อสู้ ทุกท่าล็อกแนวตอนเริ่มง้าง เมื่อโล่แตกจะขึ้น BREAK ยกเลิกท่าที่ค้างและหยุดมอนชั่วคราว ส่วนเกินจากการโจมตีปกติเข้า HP และทุกฮิตที่ตามมาระหว่างสตันได้โบนัส ฮิตที่ทำให้โล่แตกยังไม่ได้โบนัส ดาเมจในตารางเป็นค่าก่อนหักพลังป้องกัน เครื่องหมาย + คือจังหวะซ้ำที่หลบได้ Job EXP คิดจากครึ่งหนึ่งของ Base EXP ปัดลงก่อนแบ่งและก่อนเพดาน';
const model='จำลองตีปกติต่อเนื่องจากระยะถึงตัวด้วยสูตรเบต้า 6197fb2e ไม่ใช้สกิล ไม่ลงแต้มเพิ่ม ไม่มีคริติคอล การหลบ การฟื้นเลือด หรือโบนัสธาตุ มอนตีโดนทุกครั้งที่ไม่ถูก BREAK ขัดจังหวะ ไม่คิดการเคลื่อนที่ ผลเดินช้า หรือโบนัสเมื่อมอนโจมตีพลาด ชุดเกรดธรรมดานับโบนัสเซ็ตตามช่องจริง วัดแบบตัวต่อตัว เริ่มเต็ม HP ทุกครั้ง ค่าเฉลี่ยให้น้ำหนักทั้ง 19 แถวเท่ากัน ผลจำลอง 399 กรณีของกังหัน และ 21 กรณีอ้างอิงจากค่าย ใช้สูตรเดิมคำนวณต่อเกินเพดานจริง Lv.32 ถ้าเวลาโจมตีเท่ากันให้ผู้เล่นตีถึงก่อน';
const pace='เสนอเส้นทางถึง Lv.37 จากเบต้า Lv.32 เริ่มที่ Lv.32 EXP 0 ล่าสลับชนิดเลเวลเดียวกับผู้เล่น ยกยอด EXP ส่วนเกิน ใช้เวลาเฉลี่ยสามคลาสชุดขบวนล้อทอง บวกเวลาเปลี่ยนเป้า 5 วินาทีต่อตัว ไม่รวมเควสต์ การตาย การพักหรือปาร์ตี้';
let md=['# กังหันกลางผา · สมุดมอนสเตอร์ G6.66','', 'ภาพ ขนาดและค่าสู้ผ่านแล้ว [ดรอปอยู่ระหว่างตรวจ](../loot/windmill-bluff-01/) ยังไม่เปิดล่า · [สมุดโต้ตอบ](stats.html) · [ข้อมูล](levels.json) · [ผลจำลอง](checks.json) · [ภาพเทียบ](field-review/compare.jpg)','',note,'','ทุกตัวเริ่มสงบ เกิดใหม่หลัง 8 วินาที ค่าคุณลักษณะ STR–LUK แสดงความถนัด ไม่นำไปคูณซ้ำกับค่าต่อสู้','', 'จุดต่อจากค่ายกระโจม · กระทิงผาแดง Lv.32 มี HP 1,553 เกราะ 499 ดาเมจ 72 EXP 125 และ Job EXP 62',''];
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
 '<div class="move"><b>'+s.move.name+'</b><br><small>'+area+' · '+timing(c)+'</small><p>'+s.ability.description+'</p><div class="break">BREAK　'+stun(c)+'</div></div><div class="details" aria-live="polite"></div></div></article>';
}
const farmRows=farm.map(f=>[f.from+' → '+(f.from+1),f.need,f.kills,minutes(f.secondsWith5s)]);
const overview='ล่า '+farm.reduce((s,f)=>s+f.kills,0)+' ตัว · '+minutes(total);
md.push('## ประมาณการเก็บเลเวล','',pace,'','| ระดับ | EXP ที่ใช้ | จำนวนตัว | เวลา |','|---|---:|---:|---|',...farmRows.map(v=>'| '+v.join(' | ')+' |'),'',overview,'','## ตรวจสมดุล '+cases+' กรณี','',model,'','เวลาเฉลี่ยต่อเป้าหมาย เฉพาะ 19 แถวของกังหันกลางผา หน่วยวินาที วัดจากเริ่มโจมตีถึงฮิตสังหาร','', '| ชุดที่ใช้ | Warrior | Mage | Archer |','|---|---:|---:|---:|',...Object.entries(summary).map(([k,v],i)=>'| '+['ขบวนล้อทอง เลเวลเท่ากัน','ยามปีกชาด เลเวลเท่ากัน','เกล็ดศิลา เลเวลเท่ากัน','เมเปิลชาด เลเวลเท่ากัน','ไม่สวมของ เลเวลเท่ากัน','ผู้เล่น Lv.32 คงที่ ไม่สวมของ','ผู้เล่น Lv.32 คงที่ ขบวนล้อทอง'][i]+' | '+v.means.map(x=>x.toFixed(2)).join(' | ')+' |'),'','ตั้ง UPCLASS_GAME_ROOT เป็นโฟลเดอร์เกมเบต้า 6197fb2e ที่ติดตั้ง dependencies แล้ว ใช้ Node 24 รัน node data/Monster/windmill-bluff-v1/check.mjs จากรากสาขานี้ แล้วรัน node data/Monster/windmill-bluff-v1/build-book.mjs','');
md.push('## ตรวจรอยต่อกับค่ายกระโจม','', 'ตั้งเป้าเฉลี่ยสามคลาส 5.5–7 วิ ต่อชนิดและเลเวล ให้ตัวต้นทางเบากว่ากระทิงเล็กน้อย ตัวปลายทางคุ้มแรงขึ้น เกณฑ์ EXP ต่อนาทีเทียบกับกระทิงอยู่ที่ 92–116% และเวลาเฉลี่ยทั้งแมพของสามคลาสในชุดขบวนล้อทองต้องห่างกันไม่ถึง 5%','', 'สวมชุดขบวนล้อทอง เลเวลเท่ากับเป้าหมาย ค่าเฉลี่ยสามคลาส EXP ต่อนาทีคิดเวลาเปลี่ยนเป้า 5 วิ ใช้เทียบความคุ้มก่อนจำกัดเพดานเลเวล','', '| มอนสเตอร์ | Lv. | เวลาสู้ (วิ) | EXP ต่อนาที |','|---|---:|---:|---:|',...pacing.map(p=>'| '+(species.find(s=>s.key===p.key)?.name??'กระทิงผาแดง')+' | '+p.level+' | '+p.meanSeconds.toFixed(2)+' | '+Math.round(p.expPerMinute)+' |'),'');
writeFileSync(file('levels.md'),md.join('\n'));
const html=readFileSync(file('book.html.in'),'utf8').replace('<!--CARDS-->',()=>cards).replace('<!--FARM-->',farmRows.map(row=>'<tr><td>'+row.join('</td><td>')+'</td></tr>').join('')).replace('<!--TOTAL-->',overview).replace('<!--NOTE-->',note).replace('<!--MODEL-->',model).replace('<!--PACE-->',pace).replace('/*DATA*/',JSON.stringify({species,results}));
writeFileSync(file('stats.html'),html);
